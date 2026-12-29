"""Try a real install, repeat it and undo it inside a disposable project."""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from catalog import ROOT, VERSION


def run(command: str, *args: str) -> dict:
    proc = subprocess.run(
        [sys.executable, "-X", "utf8", str(ROOT / "scripts" / command), *args],
        capture_output=True, encoding="utf-8",
    )
    if proc.returncode:
        raise SystemExit(proc.stderr.strip())
    return json.loads(proc.stdout)


def main() -> None:
    print(f"Agent Foundry {VERSION} | Temporary project / 临时项目")
    with TemporaryDirectory(prefix="foundry-demo-") as tmp:
        project = Path(tmp)
        args = ("--host", "codex", "--target", tmp, "--workflow", "agent-foundry")
        entry = project / ".agents/skills/agent-foundry/SKILL.md"
        preview = run("install_pack.py", *args, "--dry-run")
        if any(project.iterdir()) or preview["receipt"]:
            raise SystemExit("Unexpected dry-run write")
        print("1. Preview / 预览    " + preview["actions"][0]["path"])
        first = run("install_pack.py", *args)
        if not all((entry.parent / file).is_file() for file in ("SKILL.md", "references/debug.md", "agents/openai.yaml")):
            raise SystemExit("Incomplete export")
        print("2. Install / 安装    SKILL.md + references + agents")
        again = run("install_pack.py", *args)
        if again["receipt"] or again["actions"][0]["action"] != "unchanged":
            raise SystemExit("Repeated installation changed the project")
        print("3. Repeat / 重复    unchanged / 无改动")
        run("rollback_install.py", "--receipt", first["receipt"])
        if entry.parent.exists():
            raise SystemExit("Unexpected files left after rollback")
        print("4. Rollback / 回滚  OK")
    print("Temporary project removed / 临时项目已清理")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    main()
