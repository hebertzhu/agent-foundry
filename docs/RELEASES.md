# Releases & Upgrades

[简体中文](./RELEASES.zh-CN.md)

## Release model

- The repository uses a single top-level version in `VERSION`
- Stable installable packs currently follow the repo version
- Release metadata lives in `release/release-manifest.json`
- Human-readable release history lives in `CHANGELOG.md` with a Simplified Chinese mirror in `CHANGELOG.zh-CN.md`

## Upgrade contract

- Default behavior is safe: no overwrite without `--force`
- Native and generated installs can write a receipt under `.agent-foundry/receipts/`
- Legacy `.skills-public/receipts/` is still recognized for rollback compatibility
- Upgrade confidence should come from `scripts/release_doctor.py` plus benchmark evidence
- `.agent-foundry/` is local install state and should not be committed to a public repo unless intentionally sanitized

## Recommended release checklist

1. Update `VERSION`
2. Update `CHANGELOG.md`
3. Ensure stable pack manifests match the new version
4. Refresh benchmark assets or explicitly state why they remain unchanged
5. Run `python scripts/release_doctor.py`
6. Run representative install dry-runs for the main implemented hosts
7. Re-check `docs/SUPPORT_MATRIX.md` so implemented vs planned hosts are still accurate
8. Re-check `README.md` and `docs/GITHUB_LAUNCH_KIT.md` so release copy matches the actual product surface

## Suggested first public release copy

- Title: `v0.1.0 — First public release of Agent Foundry`
- One-line summary: `First public release of Agent Foundry: reusable skills, workflow glue, install packs, and benchmark evidence for AI IDEs and CLIs.`
- Ready-to-paste release notes: `release/v0.1.0-release-notes.md`
- Simplified Chinese release notes: `release/v0.1.0-release-notes.zh-CN.md`

## Install receipts

Successful non-dry-run installs write a receipt that records:

- repo version
- host
- target root
- pack name
- selected skills
- exported paths

This gives upgrades a machine-readable trail instead of relying on memory.

## Current limitation

The current example scorecard is illustrative. Real host-side benchmark automation should replace it in a later release.
