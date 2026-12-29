"""Project-scoped folder swaps shared by installation and rollback."""
from __future__ import annotations

import hashlib
import os
import re
import shutil
import stat
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from catalog import ROOT, VERSION, check_name, encode, hosts, metadata, read_json

STATE = ".agent-foundry"
SCHEMA = 3
AD_HOC = "ad-hoc-export"
RUN = re.compile(r"[0-9]{8}T[0-9]{12}Z-[a-f0-9]{12}")


def now() -> datetime:
    return datetime.now(timezone.utc)


def project(path: str | Path) -> Path:
    root = Path(path).expanduser().resolve()
    if root == Path(root.anchor) or root == Path.home().resolve():
        raise ValueError("Choose a project directory, not a home or filesystem root.")
    if root.exists() and not root.is_dir():
        raise ValueError(f"Expected a project directory: {root}")
    return root


def check_entry(path: Path) -> None:
    info = path.lstat()
    attributes = getattr(info, "st_file_attributes", 0)
    if stat.S_ISLNK(info.st_mode) or (attributes and attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT):
        raise ValueError(f"Links and junctions are not supported in managed paths: {path}")
    if not (stat.S_ISREG(info.st_mode) or stat.S_ISDIR(info.st_mode)):
        raise ValueError(f"Unsupported file type: {path}")


def inside(root: Path, *parts: str) -> Path:
    """Reject redirection at every managed component, including broken links."""
    path = root
    for part in Path(*parts).parts:
        if part in {".", ".."} or Path(part).anchor or ":" in part:
            raise ValueError(f"Invalid project path: {part!r}")
        path = path / part
        try:
            check_entry(path)
        except FileNotFoundError:
            pass
    if not path.resolve().is_relative_to(root):
        raise ValueError(f"Path must stay in the project: {path}")
    return path


def source_ignores(_directory: str, names: list[str]) -> set[str]:
    """Leave local tool state out of exports, including any virtual environments."""
    return {name for name in names if name.startswith(".") or name in {"__pycache__", "node_modules"}
            or name.endswith((".pyc", ".pyo"))}


def digest(folder: Path, *, exporting: bool = False) -> str | None:
    """Fingerprint names and content, including empty directories, across platforms."""
    try:
        check_entry(folder)
    except FileNotFoundError:
        return None
    if not folder.is_dir():
        raise ValueError(f"Expected a skill folder: {folder}")
    result = hashlib.sha256()

    def visit(parent: Path) -> None:
        files = sorted(parent.iterdir(), key=lambda p: p.name)
        ignored = source_ignores(str(parent), [p.name for p in files]) if exporting else set()
        for path in files:
            if path.name in ignored:
                continue
            check_entry(path)
            result.update(path.relative_to(folder).as_posix().encode("utf-8") + b"\0")
            if path.is_dir():
                result.update(b"D")
                visit(path)
            else:
                with path.open("rb") as stream:
                    result.update(b"F" + hashlib.file_digest(stream, "sha256").digest())

    visit(folder)
    return result.hexdigest()


def destination(root: Path, host: str, name: str) -> Path:
    targets = hosts()
    if host not in targets:
        raise ValueError(f"Unknown host: {host}")
    return inside(root, targets[host]["target_root"], check_name(name))


def source(area: str, name: str) -> Path:
    if area not in ("skills", "workflows"):
        raise ValueError(f"Unknown source: {area}")
    return inside(ROOT, area, check_name(name))


def plan_install(root: Path, host: str, selection: list[tuple[str, str]], force: bool) -> list[dict]:
    actions = []
    conflicts = []
    inside(root, STATE, "receipts")
    inside(root, STATE, "transactions")
    for area, name in selection:
        src = source(area, name)
        dst = destination(root, host, name)
        if dst.is_relative_to(src) or src.is_relative_to(dst):
            raise ValueError(f"Source and destination overlap: {src}")
        after = digest(src, exporting=True)
        metadata(src)
        before = digest(dst)
        action = "create"
        if before == after:
            action = "unchanged"
        elif before is not None:
            if not force or not (dst / "SKILL.md").is_file():
                conflicts.append(dst.relative_to(root).as_posix())
            action = "replace"
        actions.append({"name": name, "area": area, "path": dst.relative_to(root).as_posix(),
                        "action": action, "before": before, "after": after})
    if conflicts:
        raise ValueError("Conflicting destinations: " + ", ".join(conflicts)
                         + ". Inspect first. --force replaces only existing skill folders containing SKILL.md.")
    return actions


@contextmanager
def exclusive(root: Path):
    state = inside(root, STATE)
    state.mkdir(parents=True, exist_ok=True)
    lock = inside(root, STATE, "operation.lock")
    try:
        with lock.open("x", encoding="utf-8") as stream:
            stream.write(f"pid={os.getpid()}\n")
    except FileExistsError:
        raise ValueError(f"Operation in progress or interrupted. Inspect {lock} before retrying.") from None
    try:
        ignore = inside(root, STATE, ".gitignore")
        if not ignore.exists():
            with ignore.open("x", encoding="utf-8") as stream:
                stream.write("*\n")
        yield
    finally:
        lock.unlink(missing_ok=True)


def write_receipt(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(".tmp-" + uuid4().hex)
    try:
        with temporary.open("x", encoding="utf-8", newline="\n") as stream:
            stream.write(encode(data))
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def _move(src: Path, dst: Path) -> None:
    if dst.exists() or dst.is_symlink():
        raise FileExistsError(f"Destination changed: {dst}")
    dst.parent.mkdir(parents=True, exist_ok=True)
    src.rename(dst)


def apply(root: Path, path: Path, data: dict, *, undo: bool) -> None:
    """Stage all inputs, journal each rename, then commit the receipt last."""
    run = data["run"]
    base = inside(root, STATE, "transactions", run)
    work = inside(base, "undo" if undo else "stage")
    if not undo and (path.exists() or base.exists()):
        raise ValueError("Transaction already exists.")
    moves: list[tuple[Path, Path]] = []
    keep_work = False
    work.mkdir(parents=True, exist_ok=False)
    try:
        changes = []
        for item in reversed(data["actions"]) if undo else data["actions"]:
            name = item["name"]
            dst = destination(root, data["host"], name)
            saved = inside(base, "before", name)
            staged = work / name
            if undo:
                if item["before"] is not None and digest(saved) != item["before"]:
                    raise ValueError(f"Backup missing or changed: {saved}")
                changes.append((dst, staged, saved if item["before"] else None, item["after"]))
            else:
                src = source(item["area"], name)
                shutil.copytree(src, staged, symlinks=True, ignore=source_ignores)
                if digest(staged) != item["after"]:
                    raise ValueError(f"Source changed while preparing {name}. Retry.")
                changes.append((dst, saved, staged, item["before"]))

        for dst, outgoing, incoming, expected in changes:
            inside(root, dst.relative_to(root).as_posix())
            if digest(dst) != expected:
                raise ValueError(f"Destination changed since planning: {dst}")
            if expected is not None:
                _move(dst, outgoing)
                moves.append((outgoing, dst))
            if incoming is not None:
                _move(incoming, dst)
                moves.append((dst, incoming))
        write_receipt(path, data)
    except BaseException:
        try:
            for src, dst in reversed(moves):
                _move(src, dst)
        except OSError as recovery_error:
            keep_work = True
            raise RuntimeError(f"Interrupted recovery. Preserve {base} for manual recovery.") from recovery_error
        raise
    finally:
        if not keep_work:
            # Only this operation's scratch folder. Old versions live in before/.
            shutil.rmtree(work, ignore_errors=True)
            for directory in (base / "before", base):
                try:
                    directory.rmdir()
                except OSError:
                    pass


def install(root: Path, host: str, pack: str, actions: list[dict]) -> Path | None:
    changed = [item for item in actions if item["action"] != "unchanged"]
    if not changed:
        return None
    run = now().strftime("%Y%m%dT%H%M%S%fZ") + "-" + uuid4().hex[:12]
    path = inside(root, STATE, "receipts", f"{host}-{check_name(pack)}-{run}.json")
    data = {
        "repo_name": "agent-foundry", "repo_version": VERSION, "receipt_schema_version": SCHEMA,
        "host": host, "pack": pack, "run": run, "installed_at": now().isoformat(),
        "rolled_back_at": None, "actions": changed,
    }
    with exclusive(root):
        apply(root, path, data, undo=False)
    return path


def latest(root: Path, host: str, pack: str) -> Path:
    folder = inside(root, STATE, "receipts")
    prefix = f"{check_name(host)}-{check_name(pack)}-"
    choices = sorted(p for p in folder.glob(prefix + "*.json") if RUN.fullmatch(p.stem[len(prefix):]))
    if not choices:
        raise ValueError(f"No v3 receipt for {host}/{pack}. Inspect older installations manually.")
    return choices[-1]


def receipt_plan(receipt: Path) -> tuple[Path, dict]:
    receipt = Path(os.path.abspath(receipt.expanduser()))
    if receipt.parent.name != "receipts" or receipt.parent.parent.name != STATE:
        raise ValueError("Expected a receipt under PROJECT/.agent-foundry/receipts/.")
    root = project(receipt.parents[2])
    path = inside(root, STATE, "receipts", receipt.name)
    data = read_json(path)
    if data.get("receipt_schema_version") != SCHEMA or data.get("repo_name") != "agent-foundry":
        raise ValueError("Only v3 receipts are supported. Inspect legacy exports and backups manually.")
    run = data["run"]
    host = check_name(data["host"])
    pack = check_name(data["pack"])
    if not RUN.fullmatch(run) or path.name != f"{host}-{pack}-{run}.json":
        raise ValueError("Receipt name or transaction id is invalid.")
    if data["rolled_back_at"] is not None:
        raise ValueError("This receipt has already been rolled back.")
    if not isinstance(data["actions"], list) or not data["actions"]:
        raise ValueError("Receipt contains no actions.")
    seen = set()
    for item in data["actions"]:
        name = check_name(item["name"])
        dst = destination(root, host, name)
        if name in seen or item["path"] != dst.relative_to(root).as_posix():
            raise ValueError(f"Unexpected receipt destination: {name}")
        seen.add(name)
        expected = "create" if item["before"] is None else "replace"
        if item["action"] != expected or not re.fullmatch("[a-f0-9]{64}", item["after"]):
            raise ValueError(f"Invalid receipt action: {name}")
        if digest(dst) != item["after"]:
            raise ValueError(f"Installed files changed or missing: {name}. Preserve edits before rollback.")
        if item["before"] is not None:
            saved = inside(root, STATE, "transactions", run, "before", name)
            if digest(saved) != item["before"]:
                raise ValueError(f"Backup missing or changed: {name}")
    return root, data


def rollback(receipt: Path) -> None:
    root, _ = receipt_plan(receipt)
    with exclusive(root):
        root, data = receipt_plan(receipt)
        data["rolled_back_at"] = now().isoformat()
        path = inside(root, STATE, "receipts", receipt.name)
        apply(root, path, data, undo=True)
