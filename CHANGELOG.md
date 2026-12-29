# Changelog

[简体中文](CHANGELOG.zh-CN.md) · [Migration guide](docs/INSTALL.md#moving-from-01)

## 0.2.0 · 2026-12-29

- The [main workflow](workflows/agent-foundry/SKILL.md) handles delivery, debugging, review, research and handoff. Maintenance and release assessment are separate choices. A short [project template](examples/codex/AGENTS.md) works without installation.
- All 64 skill entry points now have English and Simplified Chinese guidance. Repaired incomplete Compose and memory descriptions. Split daily engineering from Git delivery and optional isolation tools. [Browse the 13 packs](docs/PACKS.md).
- **Layout change.** All five clients receive complete skill folders. The Codex destination is `.agents/skills`. Copilot retains uppercase `SKILL.md`. The exporter no longer creates slash commands, custom agent profiles, Cursor rules or a shared Gemini context file.
- **Rollback change.** Installation checks all targets first, skips identical content and creates a unique v3 receipt for each write. Rollback checks for edits and missing backups. Legacy receipts require manual reconciliation.
- Added a temporary demo, cross-platform installation tests and [12 bilingual scenarios](docs/BENCHMARKS.md). Retired simulated scorecards, archived session transcripts and release-report regeneration from the active tree.
- Retired the [discontinued Sora API](https://help.openai.com/en/articles/20001152-what-to-know-about-the-sora-discontinuation) helper. The separate `video-editing` skill covers work on supplied footage.

## 0.1.x history

[Initial public release](https://github.com/hebertzhu/agent-foundry/tree/v0.1.0) · [Last 0.1 main revision, including the June maintenance workflow](https://github.com/hebertzhu/agent-foundry/tree/1c54d6ab962904d516fa68ca3c5b73bdb1a92174) · [Original changelog](https://github.com/hebertzhu/agent-foundry/blob/1c54d6ab962904d516fa68ca3c5b73bdb1a92174/CHANGELOG.md)
