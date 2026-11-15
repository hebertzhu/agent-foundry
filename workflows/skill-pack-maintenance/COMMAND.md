# Skill Pack Maintenance

[简体中文](./COMMAND.zh-CN.md)

Use when a public skill's trigger, behavior, or pack membership changes.

Read the skill and its entries in `catalog/skills-catalog.json`, `catalog/packs.json`, and affected `packs/*/manifest.json` files. Update only the affected memberships and bilingual descriptions. Review the README, support matrix, and benchmark scope for claims made obsolete by the change.

Keep capability availability separate from invocation. Moving a skill out of the everyday pack does not remove the standalone skill or authorize it in another task.

Do not run all doctors, regenerate scores, or refresh release evidence after every edit. When checks are requested, select relevant assets; retain old run results as historical records rather than rewriting them to match new expectations.

Report affected skills and packs, changed routing, and checks run or skipped.
