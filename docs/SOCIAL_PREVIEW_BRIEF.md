# GitHub Social Preview Brief

[简体中文](./SOCIAL_PREVIEW_BRIEF.zh-CN.md)

## Goal

Create a GitHub social preview image that makes `Agent Foundry` feel:

- credible
- reusable
- cross-host
- measurable

The image should read clearly at small sizes and match the public product story in `README.md`.

## Recommended direction

Choose an **industrial system** look, not a noisy “AI neon poster”.

The repo is strongest when it presents itself as:

- a productized skill system
- a reusable workflow foundation
- a benchmark-aware engineering asset

That means the image should feel like **software infrastructure with taste**, not concept art.

## Primary copy

### Eyebrow

`Cross-host · Installable · Benchmarkable`

### Title

`Agent Foundry`

### Subtitle

`Build better agents with reusable skills, workflow glue, install packs, and benchmarks.`

### Proof chips

- `Reusable skills`
- `Workflow glue`
- `Install packs`
- `Benchmarks`

## Alternative copy sets

Use these only if you want a different emphasis.

### Option A — Product-first

- Title: `Agent Foundry`
- Subtitle: `A cross-host, benchmarkable skill system for AI IDEs and CLIs.`

### Option B — Outcome-first

- Title: `Build better agents`
- Subtitle: `Reusable skills, workflow glue, install packs, and benchmarks for AI IDEs and CLIs.`

### Option C — Proof-first

- Title: `Benchmarkable agent workflows`
- Subtitle: `Reusable skills and installable packs for AI IDEs and CLIs.`

## Recommended composition

Canvas:

- `1280 × 640`
- keep all important content inside a `96px` safe area

Use a **60 / 40 split**:

- left `60%`: brand and value message
- right `40%`: system modules / visual proof

```text
┌──────────────────────────────────────────────────────────────────────────────┐
│ Eyebrow                                                                      │
│ Agent Foundry                     ┌──────────────┐   ┌──────────────┐        │
│ Subtitle                          │   Skills     │──▶│ Workflows    │        │
│                                   └──────────────┘   └──────────────┘        │
│ [Reusable skills] [Workflow glue] ┌──────────────┐   ┌──────────────┐        │
│ [Install packs]   [Benchmarks]    │    Packs     │──▶│ Benchmarks   │        │
│                                   └──────────────┘   └──────────────┘        │
└──────────────────────────────────────────────────────────────────────────────┘
```

## Visual system

### Background

- dark graphite or midnight gradient
- subtle grid / blueprint texture is good
- avoid busy particle fields

Suggested palette:

- background: `#0B1020` to `#111827`
- primary text: `#F8FAFC`
- secondary text: `#94A3B8`
- accent 1: `#F59E0B`
- accent 2: `#38BDF8`

### Typography

- large bold title
- compact subtitle with high contrast
- chips and cards should be short and scannable
- total visible words should stay low

### Motif

Use **modular system cards** and **connector lines**.

This is better than random AI imagery because it visually reinforces:

- reusable building blocks
- workflow glue
- pack-based installation
- benchmarkable structure

## What to avoid

- too many host logos on the cover
- long paragraphs
- “glow everywhere” AI poster aesthetics
- fake 3D machinery that does not map to the product
- tiny unreadable benchmark details

If you want host presence, use small text chips such as:

- `Codex`
- `Copilot`
- `Cursor`
- `Gemini CLI`

Prefer text chips over third-party logos in the first public version.

## Export checklist

- export at `1280 × 640`
- verify readability at GitHub card size
- keep title and subtitle in the left safe area
- make sure the image still works when slightly center-cropped on social sites
- keep file size lightweight

## Included source asset

Starter source file:

- `docs/assets/social-preview-template.svg`

Recommended workflow:

1. open the SVG in Figma, Illustrator, or a browser
2. tweak colors or typography if needed
3. export a PNG
4. upload it in the GitHub repository social preview settings
