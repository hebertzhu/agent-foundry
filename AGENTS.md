# Public repo guidance

This repository is the public, reusable abstraction of a private multi-skill system.

## Core rules

1. Do not copy personal preferences, private project details, private prompts, or sensitive paths from any private repository.
2. Prefer reusable workflows, generic instructions, measurable evaluation assets, and neutral examples.
3. Keep all public-facing docs bilingual for English and Simplified Chinese when they are part of the main product surface.
4. When adding or changing a public skill, also review:
   - `catalog/skills-catalog.json`
   - `catalog/packs.json`
   - `docs/BENCHMARKS.md`
   - `docs/SUPPORT_MATRIX.md`
   - `README.md`
5. Do not claim an adapter is fully supported unless there is a concrete implementation or a clearly documented manual workflow.

## Product intent

This repo is meant to be:

- measurable
- installable
- upgradeable
- portable across AI IDEs and CLIs
- community-friendly

## Writing style

- Prefer concise, product-level language.
- Favor concrete checklists and repeatable workflows over abstract promises.
- When describing support for tools, separate:
  - first-class support
  - generated support
  - planned support
