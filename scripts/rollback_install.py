from __future__ import annotations

import argparse
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

REPO_ID = "agent-foundry"
REPO_DISPLAY_NAME = "Agent Foundry"
LEGACY_REPO_IDS = ("skills-public",)


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, payload: dict) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def iso_now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def remove_path(path: Path) -> None:
    if not path.exists():
        return
    if path.is_dir():
        shutil.rmtree(path)
    else:
        path.unlink()


def restore_backup(backup_path: Path, destination: Path) -> None:
    destination.parent.mkdir(parents=True, exist_ok=True)
    if backup_path.is_dir():
        shutil.copytree(backup_path, destination)
    else:
        shutil.copy2(backup_path, destination)


def infer_receipt(target: Path, host: str, pack: str) -> Path:
    candidates = [target / f".{REPO_ID}" / "receipts" / f"{host}-{pack}.json"]
    candidates.extend(target / f".{legacy_repo_id}" / "receipts" / f"{host}-{pack}.json" for legacy_repo_id in LEGACY_REPO_IDS)
    for candidate in candidates:
        if candidate.exists():
            return candidate
    return candidates[0]


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Rollback a successful {REPO_DISPLAY_NAME} install from its receipt.")
    parser.add_argument("--receipt", help="Path to the install receipt JSON.")
    parser.add_argument("--target", help="Target workspace root, used with --host and --pack.")
    parser.add_argument("--host", help="Host name used during install.")
    parser.add_argument("--pack", help="Pack name used during install.")
    parser.add_argument("--dry-run", action="store_true", help="Print rollback plan without mutating files.")
    args = parser.parse_args()

    if args.receipt:
        receipt_path = Path(args.receipt)
        if not receipt_path.is_absolute():
            receipt_path = (Path.cwd() / receipt_path).resolve()
    else:
        if not args.target or not args.host or not args.pack:
            raise SystemExit("Use --receipt or provide --target, --host, and --pack together.")
        target = Path(args.target)
        if not target.is_absolute():
            target = (Path.cwd() / target).resolve()
        receipt_path = infer_receipt(target, args.host, args.pack)

    if not receipt_path.exists():
        raise SystemExit(f"Receipt not found: {receipt_path}")

    receipt = read_json(receipt_path)
    if receipt.get("rolled_back_at"):
        raise SystemExit(f"Receipt already rolled back at {receipt['rolled_back_at']}.")

    actions = receipt.get("actions", [])
    backup_root = Path(receipt["backup_root"]) if receipt.get("backup_root") else None
    rollback_plan = []

    for action in reversed(actions):
        rollback_plan.append(
            {
                "name": action.get("name"),
                "type": action.get("type"),
                "path": action.get("path"),
                "backup_path": action.get("backup_path"),
                "restore_backup": bool(action.get("backup_path")),
            }
        )

    if args.dry_run:
        print(json.dumps({"receipt": str(receipt_path), "rollback_plan": rollback_plan}, ensure_ascii=False, indent=2))
        return 0

    for action in reversed(actions):
        destination = Path(action["path"])
        backup_path = Path(action["backup_path"]) if action.get("backup_path") else None
        remove_path(destination)
        if backup_path and backup_path.exists():
            restore_backup(backup_path, destination)
        for legacy_entry in action.get("legacy_backups", []):
            legacy_destination = Path(legacy_entry["path"])
            legacy_backup_path = Path(legacy_entry["backup_path"])
            remove_path(legacy_destination)
            if legacy_backup_path.exists():
                restore_backup(legacy_backup_path, legacy_destination)

    if backup_root and backup_root.exists():
        shutil.rmtree(backup_root)

    receipt["rolled_back_at"] = iso_now()
    write_json(receipt_path, receipt)

    print(
        json.dumps(
            {
                "receipt": str(receipt_path),
                "rolled_back_at": receipt["rolled_back_at"],
                "actions_reversed": len(actions),
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
