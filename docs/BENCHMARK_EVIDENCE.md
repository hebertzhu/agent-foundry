# Benchmark Evidence

> Historical scope: this document describes the earlier workflow revision. Its scores, support claims, and launch copy have not been revalidated for the new-era refactor. See [the current workflow](../workflows/new-era/COMMAND.md).

[简体中文](./BENCHMARK_EVIDENCE.zh-CN.md)

- Repo version: `0.1.0`
- Generated at: `2026-03-27T05:22:56Z`
- Current maturity: `bronze`
- Committed runs: `1`
- Simulated bundles: `1`
- Suite coverage: `3` / `14` (21.4%)
- Implemented hosts with evidence: `1` / `5` (20.0%)
- Strongest evidence class: `manual-transcript-review`

## Maturity ladder
| Level | Status | Requirements |
|---|---|---|
| `bronze` | passed | ✅ At least 1 committed benchmark run manifest.<br>✅ At least 1 first-class host has committed benchmark evidence.<br>✅ At least 2 suites are covered by committed runs.<br>✅ At least 1 scorecard and 1 human-readable report are committed. |
| `silver` | pending | ⬜ At least 2 committed benchmark runs exist.<br>⬜ At least 2 implemented hosts have committed benchmark evidence.<br>⬜ At least 4 suites are covered by committed runs.<br>✅ At least 1 workflow suite is covered by committed runs.<br>⬜ Strongest committed evidence is semi-automated host run or better. |
| `gold` | pending | ⬜ At least 3 committed benchmark runs exist.<br>⬜ At least 3 implemented hosts have committed benchmark evidence.<br>⬜ At least 8 suites are covered by committed runs.<br>⬜ Evidence includes both first-class and generated hosts.<br>⬜ Strongest committed evidence is automated adapter run. |

## Committed runs
| Run | Host | Evidence class | Suites | Cases | Packs | Manifest |
|---|---|---|---:|---:|---|---|
| `sample-manual-codex` | `codex` | `manual-transcript-review` | 3 | 18 | `engineering-workflow`, `multi-pack`, `product-design` | `benchmarks/runs/sample-manual-codex/manifest.json` |

## Simulated bundles
| Bundle | Evidence class | Hosts | Suites | Counts toward maturity | Manifest |
|---|---|---|---:|---|---|
| `example-scorecard-bundle` | `illustrative-example` | `codex`, `claude`, `copilot`, `cursor`, `gemini-cli` | 14 | no | `benchmarks/simulated/example-scorecard-bundle/manifest.json` |

## Simulated bundle artifacts
- `example-scorecard-bundle` artifacts: `../../results/example-scorecard.json` · `../../results/example-report.md` · `../../results/example-report.zh-CN.md`

## Simulated benchmark note
- Simulated bundles improve documentation, report shape, and public product clarity, but do not advance bronze / silver / gold maturity.

## Host coverage
| Host | Support | Runs | Suites | Cases | Highest evidence |
|---|---|---:|---:|---:|---|
| `claude` | `first-class` | 0 | 0 | 0 | `none` |
| `codex` | `first-class` | 1 | 3 | 18 | `manual-transcript-review` |
| `copilot` | `first-class` | 0 | 0 | 0 | `none` |
| `cursor` | `generated` | 0 | 0 | 0 | `none` |
| `gemini-cli` | `generated` | 0 | 0 | 0 | `none` |

## Suite coverage
| Suite | Pack | Kind | Hosts | Evidence classes |
|---|---|---|---|---|
| `automation-and-testing-bilingual` | `automation-and-testing` | `routing` | — | — |
| `backend-ai-apps-bilingual` | `backend-ai-apps` | `routing` | — | — |
| `context-systems-bilingual` | `context-systems` | `routing` | — | — |
| `core-routing-bilingual` | `multi-pack` | `routing` | `codex` | `manual-transcript-review` |
| `deploy-ops-bilingual` | `deploy-ops` | `routing` | — | — |
| `docs-data-core-bilingual` | `docs-data-core` | `routing` | — | — |
| `docs-media-bilingual` | `docs-media` | `routing` | — | — |
| `engineering-workflow` | `engineering-workflow` | `workflow` | `codex` | `manual-transcript-review` |
| `knowledge-ops-bilingual` | `knowledge-ops` | `routing` | — | — |
| `platform-apps-bilingual` | `platform-apps` | `routing` | — | — |
| `product-design-bilingual` | `product-design` | `routing` | `codex` | `manual-transcript-review` |
| `release-quality-bilingual` | `release-quality` | `routing` | — | — |
| `security-quality-bilingual` | `security-quality` | `routing` | — | — |
| `skill-authoring-bilingual` | `skill-authoring` | `routing` | — | — |

## Next evidence priorities
- Add a second committed run for another implemented host such as `claude` or `copilot`.
- Promote one manual run to `semi-automated-host-run` so evidence is stronger than transcript review.
- Add one generated-host benchmark run for `cursor` or `gemini-cli` to prove portability.
