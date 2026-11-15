# Comparison Framework

> Historical scope: this document describes the earlier workflow revision. Its scores, support claims, and launch copy have not been revalidated for the new-era refactor. See [the current workflow](../workflows/new-era/COMMAND.md).

[简体中文](./COMPARISON.zh-CN.md)

## Scope

This document defines how to compare Agent Foundry against other public skill collections such as `superpowers` **on product quality**, not on community momentum alone.

Use the committed rubric in `benchmarks/comparison/product-rubric.json`.

## Product quality vs influence

Keep these separate:

- **Product quality**: benchmark evidence, installability, maintenance, coverage, portability, docs
- **Influence**: stars, social reach, community size, ecosystem mindshare

A repo can be stronger on product structure while still being weaker on community adoption.

## Current evidence reading

Based on the current public repo shape:

- Agent Foundry is already strong on reusable abstraction, bilingual docs, pack structure, install flow, benchmark intent, and generated workflow packaging across all currently implemented workflow hosts
- `superpowers` is still stronger on workflow-native narrative density, public momentum, and current community pull

That means Agent Foundry is already in the **confident product-quality lead tier** if influence is scored separately, but it still should not claim a community lead.

## Confidence threshold for saying “stronger overall”

To say this repo is stronger than another public collection with high confidence, all five of these should be true:

1. **Real benchmark runs exist**, not just illustrative scorecards
2. **Workflow glue is public and reusable**, not only skill descriptions
3. **Install and upgrade paths are reproducible** across the main implemented hosts
4. **Coverage stays broad without losing product structure**
5. **The evidence updates over time**, so quality claims do not freeze at one snapshot

## Practical use

When comparing against `superpowers` or another collection:

1. Score each axis in `benchmarks/comparison/product-rubric.json`
2. Attach file-path evidence for every score
3. Keep influence metrics separate from product metrics
4. Publish the rubric result together with benchmark reports

That keeps the comparison measurable instead of turning into repo-marketing vibes.

## Generate a report

```bash
python scripts/build_comparison_report.py \
  --rubric benchmarks/comparison/product-rubric.json \
  --input benchmarks/comparison/examples/agent-foundry-vs-superpowers.example.json \
  --output benchmarks/comparison/examples/agent-foundry-vs-superpowers.example.md
```

Treat the committed example as an illustrative snapshot, not a formal third-party audit.
