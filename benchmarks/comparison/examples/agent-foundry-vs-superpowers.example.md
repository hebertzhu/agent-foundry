# Comparison Report

- Status: `illustrative-example`
- Generated at: `2026-03-27T00:00:00Z`
- Rubric version: `0.1.0`

## Total weighted scores
| Repo | Weighted total / 100 | Influence note |
|---|---:|---|
| `agent-foundry` | 89.15 | Product quality currently outpaces community reach. |
| `superpowers` | 73.00 | Community momentum and visibility are currently stronger. |

## agent-foundry
| Axis | Weight | Score / 10 | Weighted | Evidence |
|---|---:|---:|---:|---|
| Benchmark evidence | 20 | 8.7 | 17.40 | `docs/BENCHMARK_RUNS.md`<br>`scripts/benchmark_doctor.py`<br>`benchmarks/runs/sample-manual-codex/manifest.json` |
| Community flywheel | 5 | 6.8 | 3.40 | `docs/COMMUNITY.md`<br>`docs/ROADMAP.md`<br>`.github/ISSUE_TEMPLATE` |
| Coverage depth | 15 | 9.3 | 13.95 | `catalog/packs.json`<br>`catalog/skills-catalog.json`<br>`skills/` |
| Cross-host portability | 10 | 8.6 | 8.60 | `catalog/hosts.json`<br>`docs/SUPPORT_MATRIX.md`<br>`scripts/install_pack.py`<br>`docs/WORKFLOW_GLUE_EVIDENCE.md` |
| Docs and onboarding | 10 | 9.2 | 9.20 | `README.md`<br>`README.zh-CN.md`<br>`CONTRIBUTING.md` |
| Install and upgrade system | 15 | 9.2 | 13.80 | `scripts/install_pack.py`<br>`release/release-manifest.json`<br>`docs/INSTALL.md` |
| Maintenance and self-checks | 10 | 9.0 | 9.00 | `scripts/maintenance_doctor.py`<br>`scripts/release_doctor.py`<br>`scripts/workflow_glue_doctor.py`<br>`.github/workflows/validate-agent-foundry.yml` |
| Workflow glue | 15 | 9.2 | 13.80 | `catalog/workflows.json`<br>`catalog/hosts.json`<br>`scripts/install_pack.py`<br>`scripts/workflow_glue_doctor.py`<br>`scripts/build_workflow_glue_evidence_report.py`<br>`docs/WORKFLOW_GLUE_EVIDENCE.md`<br>`workflows/benchmark-refresh/COMMAND.md`<br>`docs/WORKFLOW_GLUE.md`<br>`docs/SUPPORT_MATRIX.md` |

### Notes
- **Benchmark evidence**: The repo now has 14 benchmark suites, committed run manifests, aggregation, and report generation.
  - 当前仓库已经具备 14 套 benchmark suites、已提交 run manifests、聚合脚本和报告生成链路。
- **Community flywheel**: The repo has the scaffolding for community contribution, but not yet the same network effects.
  - 仓库已经有社区协作骨架，但外部网络效应还没有完全形成。
- **Coverage depth**: Coverage now spans engineering, product, context, platform, backend/AI apps, docs/media, automation/testing, deploy ops, knowledge ops, and security.
  - 当前覆盖已经横跨工程、产品、上下文、平台、后端/AI apps、文档/媒体、自动化/测试、部署、知识运营和安全。
- **Cross-host portability**: Cross-host support is explicit, with native or generated skill install and generated workflow packaging now covering all currently implemented workflow hosts.
  - 跨宿主支持已经显式分层；skills 安装和 workflow packaging 现在已经覆盖当前已实现的 workflow 宿主。
- **Docs and onboarding**: Bilingual product docs, install paths, support tiers, and benchmark docs are unusually complete for a public skills repo.
  - 对一个公开 skills 仓来说，中英双语产品文档、安装路径、支持分层和 benchmark 文档已经相当完整。
- **Install and upgrade system**: Pack installs, receipts, and upgrade-safe defaults now cover 13 stable packs with a consistent contract.
  - pack 安装、install receipt 和安全升级默认值已经覆盖 13 个 stable packs，并保持统一契约。
- **Maintenance and self-checks**: Repository doctors and CI checks now cover release, benchmark, workflow packaging smoke tests, and placeholder-text regression guardrails.
  - 仓库级 doctor 与 CI 现在已经覆盖 release、benchmark、workflow packaging smoke test，以及占位符/乱码回归护栏。
- **Workflow glue**: Workflow glue is now explicit, exportable, smoke-tested, and evidence-backed across Codex, Claude Code, Copilot, Cursor, and Gemini CLI.
  - workflow glue 现在已经覆盖 Codex、Claude Code、Copilot、Cursor 和 Gemini CLI，且具备导出、dry-run smoke test 与独立 evidence 页面。

## superpowers
| Axis | Weight | Score / 10 | Weighted | Evidence |
|---|---:|---:|---:|---|
| Benchmark evidence | 20 | 5.5 | 11.00 | n/a |
| Community flywheel | 5 | 8.5 | 4.25 | n/a |
| Coverage depth | 15 | 8.0 | 12.00 | n/a |
| Cross-host portability | 10 | 7.5 | 7.50 | n/a |
| Docs and onboarding | 10 | 8.0 | 8.00 | n/a |
| Install and upgrade system | 15 | 6.5 | 9.75 | n/a |
| Maintenance and self-checks | 10 | 7.0 | 7.00 | n/a |
| Workflow glue | 15 | 9.0 | 13.50 | n/a |

### Notes
- **Benchmark evidence**: The public shape is strong, but benchmark evidence is less explicit in the repo surface.
  - 公开形态很强，但 benchmark 证据在仓库表面没有那么显式。
- **Community flywheel**: Community awareness and momentum are currently stronger.
  - 当前社区认知和势能仍然更强。
- **Coverage depth**: Engineering and workflow coverage are broad and practical.
  - 工程和 workflow 覆盖面广，而且非常实战。
- **Cross-host portability**: The repo spans several host surfaces, but the portability contract is less explicitly tiered.
  - 它覆盖多个宿主面，但可迁移契约没有这么分层显式。
- **Docs and onboarding**: The public repo is approachable and strong on narrative onboarding.
  - 公开仓比较易上手，叙事式 onboarding 很强。
- **Install and upgrade system**: The workflow OS concept is strong, but the pack-style install and upgrade contract is less formalized.
  - workflow OS 的产品感很强，但 pack 式安装/升级契约没有这么显式。
- **Maintenance and self-checks**: Maintenance conventions exist, but the public doctor-style validation surface is less explicit.
  - 维护约定存在，但像 doctor 这种公开校验面没有这么显式。
- **Workflow glue**: Hooks, commands, agents, and workflow packaging are a clear strength.
  - hooks、commands、agents 和 workflow packaging 是它的明显强项。
