---
name: gh-address-comments
description: "Help address review/issue comments on the open GitHub PR for the current branch using gh CLI; verify gh auth first and prompt the user to authenticate if not logged in."
user-invocable: true
---

# gh-address-comments

## Intent
- Help address review/issue comments on the open GitHub PR for the current branch using gh CLI; verify gh auth first and prompt the user to authenticate if not logged in.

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
- Do not use when there is no actual review feedback to process.
