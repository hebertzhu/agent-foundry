# Contributing to Agent Foundry

[简体中文](./CONTRIBUTING.zh-CN.md)

## Principles

Contributions should make Agent Foundry:

- easier to install
- easier to benchmark
- easier to maintain
- more portable across hosts
- more reusable for teams

## Good contributions

- add benchmark cases with clear expected routing
- improve host adapters without overclaiming support
- improve public-ready skills with reusable wording
- add maintenance tooling or validation checks
- improve bilingual docs
- improve community-facing templates and contribution flow

## Avoid

- private habits or personal prompt fragments
- hardcoded local paths
- host-specific hacks presented as universal behavior
- vague “better wording” changes without a measurable reason

## Pull request checklist

- [ ] updated docs if public behavior changed
- [ ] updated benchmark assets if routing changed
- [ ] updated manifests if pack membership changed
- [ ] updated `VERSION` / `CHANGELOG.md` if this is a release-facing change
- [ ] validated JSON and scripts
- [ ] kept examples generic and privacy-safe
