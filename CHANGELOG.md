# Changelog

All notable changes to Agent Foundry are documented here.

[简体中文](./CHANGELOG.zh-CN.md)

## Unreleased

### Changed — New-era workflow

- Replace the default gate chain with direct implementation and task-specific capabilities.
- Add a bilingual workflow contract and neutral project instruction examples.
- Reduce the everyday engineering pack and narrow skill triggers; keep advanced capabilities available separately.
- Simplify maintenance, contribution templates, and manually scoped GitHub validation.
- Keep historical evidence distinct from this unmeasured revision. No user configuration is imported or updated.

### Added

- Added a portable agent harness maintenance workflow for public root instructions, skills/rules, hooks/guards, tool configuration, workflow glue, and evidence.
- Added bilingual `AGENT_HARNESS` docs that explain how to convert local agent workflow practices into neutral public assets without private-context leakage.

## 0.1.0 - 2026-03-25

First public release of Agent Foundry.

### Added

- A public-ready core with `64` reusable skills
- Installable stable packs across engineering, product design, context systems, release quality, platform apps, backend / AI apps, docs / data, deploy / ops, knowledge / ops, security, and skill authoring
- A cross-host catalog and support model for Codex, Claude Code, GitHub Copilot, Cursor, and Gemini CLI
- Benchmark assets, scorecard/report generation, sample committed run manifests, and benchmark doctor validation
- Workflow glue assets, reusable workflow packaging, workflow validation, and workflow evidence playbooks
- Stable packs including `backend-ai-apps`, `docs-data-core`, `docs-media`, `automation-and-testing`, `deploy-ops`, and `knowledge-ops`
- Comparison docs and rubric for public repo-to-repo evaluation
- Release-oriented tooling including `maintenance_doctor.py`, `release_doctor.py`, install receipts, and rollback support
- Community-facing docs and GitHub launch assets for the first public release

### Changed

- Public docs now distinguish first-class install hosts, generated adapter hosts, and planned hosts more consistently across README, install docs, support matrix, and evidence pages
- README, launch kit, and release docs now align on the same public product narrative: reusable skills, workflow glue, install packs, and benchmark evidence
- Workflow evidence transcripts now use sanitized `<repo-root>` wording for public publication instead of machine-specific absolute paths
- Raw local install state and host session traces are now treated as local-only artifacts unless intentionally sanitized for release
- Freshly generated benchmark and workflow evidence outputs now use dynamic UTC generation timestamps instead of fixed scaffold dates

### Evidence

- Committed real-session workflow evidence exists for Codex and Cursor
- Real blocked workflow evidence exists for Copilot and is kept honest as blocked, not rounded into success
- The current example benchmark scorecard remains illustrative rather than fully automated host-side benchmark proof

### Release notes

- This public release is intentionally stripped of private prompts, personal habits, private project conventions, and machine-specific path leakage
- Upgrade safety depends on versioned manifests plus install receipts
