---
name: "notion-spec-to-implementation"
description: "Use when the user wants to turn a Notion PRD or feature spec into an implementation plan, tasks, and progress tracking; read the spec first, capture assumptions, then create linked plan and task artifacts."
---

# Notion Spec To Implementation

## Intent
- Use for converting Notion specs into implementation plans, execution tasks, progress updates, and linked delivery artifacts.

## Default operating pattern
1. Fetch the target spec and identify requirements, acceptance criteria, dependencies, risks, and unresolved ambiguities.
2. Make assumptions explicit before task creation so the implementation plan stays traceable to the source spec.
3. Create a plan page sized to the change: quick plan for small work, phased plan for multi-step features or migrations.
4. Create linked tasks that are small enough to execute, verify, and assign cleanly.
5. Keep the spec, plan, and tasks connected so later status updates can be traced back to the original requirements.

## Pack fit
- Included in: `knowledge-ops`
- Best when the user wants execution structure, not just a verbal implementation suggestion.

## Boundary
- Do not turn an ambiguous spec into tasks without surfacing the missing assumptions.
- Do not create oversized, vague tasks that cannot be verified independently.
