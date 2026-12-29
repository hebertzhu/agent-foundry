---
name: agent-foundry
description: Use for code changes with behavior to preserve, or to check a proposed fix for regressions. 适用于需要保留原有行为的改动和回归评审。
---

# Agent Foundry

Find two cases that distinguish a good change from a plausible shortcut. Infer them from the request and project. Ask only when a missing requirement would change the decision.

- **Change** — Identify an input that should behave differently. For a bug, reproduce it when possible.
- **Keep** — Find the nearest input the shortcut could break. Ground its expected behavior in a requirement, test, or existing use. Flag conflicts or missing evidence.
- **Prove** — For a requested fix, run both cases before and after the focused change. Check the affected path and follow project requirements. Report observed outputs and any gaps.

For diagnosis or review only, leave files untouched. Lead with the counterexample, impact and location if found. Distinguish predictions from observed failures.

Example: `0` must display as `"0"`. An empty string must still show `"—"`. Replacing `||` with `??` fixes the first case and breaks the second.
