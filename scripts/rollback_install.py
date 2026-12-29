"""Undo an Agent Foundry export after checking current files and saved originals."""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

from catalog import encode, hosts
from project import AD_HOC, latest, project, receipt_plan, rollback


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--receipt", type=Path, help="Exact receipt printed by install_pack.py.")
    parser.add_argument("--target", help="Project directory for latest-receipt lookup.")
    parser.add_argument("--host", choices=list(hosts()))
    parser.add_argument("--pack", help="Pack name. Omit for the latest ad-hoc export.")
    parser.add_argument("--dry-run", action="store_true", help="Validate the restore plan without writing.")
    args = parser.parse_args()
    if args.receipt:
        if args.host or args.pack or args.target:
            parser.error("Pass --receipt alone or use --target with --host and optional --pack.")
        path = args.receipt
    elif args.host and args.target:
        path = latest(project(args.target), args.host, args.pack or AD_HOC)
    else:
        parser.error("Provide --receipt or --target and --host.")
    _, data = receipt_plan(path)
    plan = [{"path": a["path"], "action": "restore" if a["before"] else "remove"}
            for a in reversed(data["actions"])]
    if not args.dry_run:
        rollback(path)
    print(encode({"dry_run": args.dry_run, "receipt": str(path), "rollback_plan": plan}), end="")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    try:
        raise SystemExit(main())
    except (ValueError, OSError, KeyError, TypeError, AttributeError, RuntimeError) as exc:
        sys.exit(f"Rollback failed: {exc}")
