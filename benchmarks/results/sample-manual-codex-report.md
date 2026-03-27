# Benchmark Report

- Repo version: `0.1.0`
- Generated at: `2026-03-25T00:00:00Z`
- Status: `manual-example`

## Summary
- Cases passed: `14` / `18`
- Pass rate: `77.8%`
- Cases failed: `3`
- Cases partial: `1`
- Cases not run: `0`
- Baseline pass rate: `55.6%`
- Delta vs baseline: `+0.222`
- Note: Aggregated from 1 benchmark manifest(s).
- 备注：由 1 个 benchmark manifest 聚合生成。

## Pack scores
| Pack | Host | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |
|---|---|---:|---:|---:|---:|---:|---:|
| `engineering-workflow` | `codex` | 2/4 | 1 | 1 | 50.0% | 25.0% | +0.250 |
| `product-design` | `codex` | 5/6 | 1 | 0 | 83.3% | 66.7% | +0.167 |

## Suite scores
| Suite | Host | Pack | Kind | Passed | Failed | Partial | Pass rate | Baseline pass rate | Delta vs baseline |
|---|---|---|---|---:|---:|---:|---:|---:|---:|
| `core-routing-bilingual` | `codex` | `multi-pack` | `routing` | 7/8 | 1 | 0 | 87.5% | 62.5% | +0.250 |
| `engineering-workflow` | `codex` | `engineering-workflow` | `workflow` | 2/4 | 1 | 1 | 50.0% | 25.0% | +0.250 |
| `product-design-bilingual` | `codex` | `product-design` | `routing` | 5/6 | 1 | 0 | 83.3% | 66.7% | +0.167 |

## Host adapter status
| Host | Support level | Status | Benchmark type | Notes |
|---|---|---|---|---|
| `codex` | first-class | manual-example | manual-transcript-review | Sample manual Codex run committed to verify the aggregation pipeline. |
