---
name: gh-fix-ci
description: "Use when a user asks to debug or fix failing GitHub PR checks that run in GitHub Actions; use `gh` to inspect checks and logs, summarize failure context, draft a fix plan, and implement only after explicit approval. Treat external providers (for example Buildkite) as out of scope and report only the details URL."
user-invocable: true
---

# gh-fix-ci

## Intent
- Use when a user asks to debug or fix failing GitHub PR checks that run in GitHub Actions; use `gh` to inspect checks and logs, summarize failure context, draft a fix plan, and implement only after explicit approval. Treat external providers (for example Buildkite) as out of scope and report only the details URL.

## Default operating pattern
1. Collect the current diff, review feedback, or readiness question.
2. Separate objective issues from style preferences and duplicated concerns.
3. Recommend concrete code changes, replies, or follow-up checks.
4. Verify the final state before marking the work ready.
5. Summarize remaining risks and ownership clearly.

## Pack fit
- Included in: `engineering-workflow`, `release-quality`
- Keep examples generic, privacy-safe, and portable across hosts.

## Boundary
- Do not claim CI support for non-GitHub providers without an adapter.
