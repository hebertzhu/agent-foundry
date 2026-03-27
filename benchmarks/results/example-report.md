# Benchmark Report

- Repo version: `0.1.0`
- Generated at: `2026-03-25T00:00:00Z`
- Status: `illustrative-example`

## Summary
- Cases passed: `67` / `71`
- Pass rate: `94.4%`
- Note: Example scorecard only. Replace with real benchmark runs once host-specific evaluation is wired in.
- 备注：当前是示例 scorecard。等接入宿主侧真实评测后，再替换成真实 benchmark 结果。

## Pack scores
| Pack | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |
|---|---:|---:|---:|---:|---:|---:|
| `automation-and-testing` | 4/4 | — | — | 100.0% | n/a | +0.190 |
| `backend-ai-apps` | 4/4 | — | — | 100.0% | n/a | +0.200 |
| `context-systems` | 4/4 | — | — | 100.0% | n/a | +0.250 |
| `deploy-ops` | 4/4 | — | — | 100.0% | n/a | +0.180 |
| `docs-data-core` | 6/6 | — | — | 100.0% | n/a | +0.170 |
| `docs-media` | 8/8 | — | — | 100.0% | n/a | +0.180 |
| `engineering-workflow` | 7/8 | — | — | 87.5% | n/a | +0.180 |
| `knowledge-ops` | 6/6 | — | — | 100.0% | n/a | +0.170 |
| `platform-apps` | 6/7 | — | — | 85.7% | n/a | +0.140 |
| `product-design` | 5/6 | — | — | 83.3% | n/a | +0.160 |
| `release-quality` | 3/4 | — | — | 75.0% | n/a | +0.110 |
| `security-quality` | 3/3 | — | — | 100.0% | n/a | +0.190 |
| `skill-authoring` | 3/3 | — | — | 100.0% | n/a | +0.220 |

## Suite scores
| Suite | Pack | Kind | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |
|---|---|---|---:|---:|---:|---:|---:|---:|
| `core-routing-bilingual` | `multi-pack` | `routing` | 7/8 | — | — | 87.5% | n/a | +0.170 |
| `engineering-workflow` | `engineering-workflow` | `workflow` | 4/4 | — | — | 100.0% | n/a | +0.210 |
| `product-design-bilingual` | `product-design` | `routing` | 5/6 | — | — | 83.3% | n/a | +0.160 |
| `context-systems-bilingual` | `context-systems` | `routing` | 4/4 | — | — | 100.0% | n/a | +0.250 |
| `release-quality-bilingual` | `release-quality` | `routing` | 3/4 | — | — | 75.0% | n/a | +0.110 |
| `platform-apps-bilingual` | `platform-apps` | `routing` | 6/7 | — | — | 85.7% | n/a | +0.140 |
| `backend-ai-apps-bilingual` | `backend-ai-apps` | `routing` | 4/4 | — | — | 100.0% | n/a | +0.200 |
| `automation-and-testing-bilingual` | `automation-and-testing` | `routing` | 4/4 | — | — | 100.0% | n/a | +0.190 |
| `docs-data-core-bilingual` | `docs-data-core` | `routing` | 6/6 | — | — | 100.0% | n/a | +0.170 |
| `docs-media-bilingual` | `docs-media` | `routing` | 8/8 | — | — | 100.0% | n/a | +0.180 |
| `deploy-ops-bilingual` | `deploy-ops` | `routing` | 4/4 | — | — | 100.0% | n/a | +0.180 |
| `knowledge-ops-bilingual` | `knowledge-ops` | `routing` | 6/6 | — | — | 100.0% | n/a | +0.170 |
| `security-quality-bilingual` | `security-quality` | `routing` | 3/3 | — | — | 100.0% | n/a | +0.190 |
| `skill-authoring-bilingual` | `skill-authoring` | `routing` | 3/3 | — | — | 100.0% | n/a | +0.220 |

## Host adapter status
| Host | Support level | Status | Notes |
|---|---|---|---|
| `codex` | first-class | adapter-implemented | Native pack copy flow implemented. |
| `claude` | first-class | adapter-implemented | Native pack copy flow implemented. |
| `copilot` | first-class | adapter-implemented | Skill folder export plus lowercase mirror implemented. |
| `cursor` | generated | adapter-implemented | Cursor rules export implemented. |
| `gemini-cli` | generated | adapter-implemented | Context export implemented. |
