# Benchmark 证据

> 历史范围：本文描述旧版工作流，其中的分数、支持声明和发布文案没有为新时代改版重新验证。当前行为见[新版工作流](../workflows/new-era/COMMAND.zh-CN.md)。

[English](./BENCHMARK_EVIDENCE.md)

- 仓库版本：`0.1.0`
- 生成时间：`2026-03-27T05:22:56Z`
- 当前成熟度：`bronze`
- 已提交 runs：`1`
- 模拟 bundles：`1`
- Suite 覆盖：`3` / `14`（21.4%）
- 有证据的已实现宿主：`1` / `5`（20.0%）
- 最强证据等级：`manual-transcript-review`

## 成熟度阶梯
| 等级 | 状态 | 要求 |
|---|---|---|
| `bronze` | passed | ✅ 至少有 1 个已提交的 benchmark run manifest。<br>✅ 至少有 1 个 first-class 宿主具备已提交 benchmark 证据。<br>✅ 至少有 2 套 suite 被已提交 run 覆盖。<br>✅ 至少提交了 1 份 scorecard 和 1 份可读报告。 |
| `silver` | pending | ⬜ 至少有 2 个已提交 benchmark runs。<br>⬜ 至少有 2 个已实现宿主具备已提交 benchmark 证据。<br>⬜ 至少有 4 套 suite 被已提交 run 覆盖。<br>✅ 至少有 1 套 workflow suite 被已提交 run 覆盖。<br>⬜ 最强的已提交证据至少达到 semi-automated host run。 |
| `gold` | pending | ⬜ 至少有 3 个已提交 benchmark runs。<br>⬜ 至少有 3 个已实现宿主具备已提交 benchmark 证据。<br>⬜ 至少有 8 套 suite 被已提交 run 覆盖。<br>⬜ 证据同时覆盖 first-class 与 generated 宿主。<br>⬜ 最强的已提交证据达到 automated adapter run。 |

## 已提交 runs
| Run | 宿主 | 证据等级 | Suites | Cases | Packs | Manifest |
|---|---|---|---:|---:|---|---|
| `sample-manual-codex` | `codex` | `manual-transcript-review` | 3 | 18 | `engineering-workflow`, `multi-pack`, `product-design` | `benchmarks/runs/sample-manual-codex/manifest.json` |

## 模拟 bundles
| Bundle | 证据等级 | Hosts | Suites | 计入成熟度 | Manifest |
|---|---|---|---:|---|---|
| `example-scorecard-bundle` | `illustrative-example` | `codex`, `claude`, `copilot`, `cursor`, `gemini-cli` | 14 | no | `benchmarks/simulated/example-scorecard-bundle/manifest.json` |

## 模拟 bundle 资产
- `example-scorecard-bundle` 资产：`../../results/example-scorecard.json` · `../../results/example-report.md` · `../../results/example-report.zh-CN.md`

## 模拟 benchmark 说明
- 模拟 bundles 会提升文档、报告结构和公开产品面的完整度，但不会推进 bronze / silver / gold 成熟度。

## 宿主覆盖
| 宿主 | 支持级别 | Runs | Suites | Cases | 最高证据等级 |
|---|---|---:|---:|---:|---|
| `claude` | `first-class` | 0 | 0 | 0 | `none` |
| `codex` | `first-class` | 1 | 3 | 18 | `manual-transcript-review` |
| `copilot` | `first-class` | 0 | 0 | 0 | `none` |
| `cursor` | `generated` | 0 | 0 | 0 | `none` |
| `gemini-cli` | `generated` | 0 | 0 | 0 | `none` |

## Suite 覆盖
| Suite | Pack | Kind | Hosts | 证据等级 |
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

## 下一步证据优先级
- 给另一个已实现宿主（如 `claude` 或 `copilot`）补第 2 个已提交 run。
- 把至少 1 个手工 run 提升为 `semi-automated-host-run`，让证据强度超过 transcript review。
- 给 `cursor` 或 `gemini-cli` 补 1 个 generated-host benchmark run，证明可迁移性。
