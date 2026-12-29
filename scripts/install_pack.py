"""Export only selected Agent Foundry packages into a project."""
from __future__ import annotations

import argparse
import sys

import catalog
from project import AD_HOC, install, plan_install, project


def select(pack: str | None, skills: list[str], flows: list[str], include_all: bool) -> list[tuple[str, str]]:
    packs = catalog.packs()
    available = catalog.skill_dirs("skills")
    workflows = catalog.workflows()
    aliases = {alias: name for name, item in workflows.items() for alias in item["aliases"]}
    if pack is not None and pack not in packs:
        raise ValueError(f"Unknown pack: {pack}. See --list-packs.")
    names = (packs[pack]["skills"] if pack else []) + skills
    requested = (list(workflows) if include_all else []) + flows
    selection = []
    for name in dict.fromkeys(names):
        if name not in available:
            raise ValueError(f"Unknown skill: {name}. See --list-skills.")
        selection.append(("skills", name))
    for name in dict.fromkeys(aliases.get(key, key) for key in requested):
        if name not in workflows:
            raise ValueError(f"Unknown workflow: {name}. See --list-workflows.")
        selection.append(("workflows", name))
    if not selection:
        raise ValueError("Choose --workflow agent-foundry, --pack NAME or --skill NAME.")
    return selection


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--version", action="version", version=catalog.VERSION)
    parser.add_argument("--host", choices=list(catalog.hosts()))
    parser.add_argument("--target", help="Project directory. Never inferred from the current working directory.")
    parser.add_argument("--pack", help="One pack from --list-packs.")
    parser.add_argument("--skill", action="append", default=[], help="One skill. Repeat to combine.")
    parser.add_argument("--workflow", action="append", default=[], help="One workflow. Repeat to combine.")
    parser.add_argument("--include-workflows", action="store_true", help="Include all published workflows.")
    parser.add_argument("--force", action="store_true", help="Back up and replace selected skill directories.")
    parser.add_argument("--dry-run", action="store_true", help="Inspect the complete plan without writing.")
    listing = parser.add_mutually_exclusive_group()
    for kind in ("hosts", "packs", "skills", "workflows"):
        listing.add_argument("--list-" + kind, dest="listing", action="store_const", const=kind)
    args = parser.parse_args()
    if args.listing:
        options = {
            "hosts": lambda: list(catalog.hosts().values()),
            "packs": lambda: list(catalog.packs().values()),
            "skills": lambda: [catalog.metadata(d) for d in catalog.skill_dirs("skills").values()],
            "workflows": lambda: list(catalog.workflows().values()),
        }
        print(catalog.encode({"repo_version": catalog.VERSION, args.listing: options[args.listing]()}), end="")
        return 0
    if not args.host or not args.target:
        parser.error("--host and --target are required for an export")
    selection = select(args.pack, args.skill, args.workflow, args.include_workflows)
    root = project(args.target)
    actions = plan_install(root, args.host, selection, args.force)
    receipt = None if args.dry_run else install(root, args.host, args.pack or AD_HOC, actions)
    print(catalog.encode({
        "repo_version": catalog.VERSION,
        "dry_run": args.dry_run,
        "host": args.host,
        "target": str(root),
        "actions": [{"path": a["path"], "action": a["action"]} for a in actions],
        "receipt": str(receipt) if receipt else None,
    }), end="")
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8", errors="backslashreplace")
    try:
        raise SystemExit(main())
    except (ValueError, OSError, KeyError, RuntimeError) as exc:
        sys.exit(f"Install failed: {exc}")
