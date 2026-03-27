# Workflow Evidence Playbook

[English](./WORKFLOW_EVIDENCE_PLAYBOOK.md)

## 这页是干什么的

这页说明如何把当前的 **workflow packaging smoke evidence**，诚实地推进成 **已提交的真实 session 级 workflow run**。

它适合在你想补强 workflow glue 证据时使用，尤其是你不想把 dry-run 导出硬说成真实任务执行的时候。

## 规则

在 workflow 结果文件还没有反映真实宿主行为之前，**不要**把 run 放进 `workflows/runs/`。

草稿放在 `workflows/drafts/`。

已提交的真实 session 证据放在 `workflows/runs/`。

## 最短路径

当 workflow evidence 页面还缺少你下一步真正想证明的 **宿主 / workflow / 证据类型** 时，就走这条路径。

例如：

- 某个已支持宿主还没有真实 run
- 某个 workflow 只有 smoke evidence，没有 committed real-session proof
- 你想把某个宿主从 `manual-transcript-review` 升级成 `semi-automated-host-run`

那么最低摩擦的推进路径就是：

1. 搭一条 workflow session draft
2. 用真实宿主行为回填
3. 用 draft doctor 校验
4. 提升到 `workflows/runs/`
5. 重生成 `WORKFLOW_GLUE_EVIDENCE`

## 搭一条草稿 run

### 例子：Codex 单工作流草稿

```bash
python scripts/scaffold_workflow_session_run.py \
  --run-id codex-workflow-session-demo \
  --host codex \
  --workflow benchmark-refresh
```

### 例子：Cursor 全工作流半自动草稿

```bash
python scripts/scaffold_workflow_session_run.py \
  --run-id cursor-workflow-session-v1 \
  --host cursor \
  --evidence-type semi-automated-host-run \
  --all-workflows
```

这会生成：

- `workflows/drafts/<run-id>/manifest.json`
- 每个 workflow 一份结果文件
- `workflows/drafts/<run-id>/RUN_NOTES.md`

## 诚实回填

对每个 workflow 结果，都要补：

- 真实任务 prompt 的节选
- workflow 到底有没有帮上忙
- 实际使用的是哪种 surface（`SKILL.md`、slash command、rule、agent 或 context file）
- 实际观察到的步骤和输出路径
- 在提交公开证据前，把本机绝对路径、用户名和机器专属目录脱敏掉
- 如果 raw host log 含有机器专属元数据，就只本地保留；公开仓里保留脱敏后的 transcript 即可
- 任何不确定性都写进中英双语 notes，而不是偷偷“向上取整”

不要因为结构搭好了，就把草稿提升成 committed evidence。

### 可选 helper：不手改 JSON，直接更新一条 workflow 结果

```bash
python scripts/update_workflow_session_result.py \
  --run-dir workflows/drafts/codex-workflow-session-demo \
  --workflow-id benchmark-refresh \
  --result passed \
  --baseline-result failed \
  --task-prompt-excerpt-en "Refresh the benchmark evidence before release." \
  --task-prompt-excerpt-zh "发版前刷新 benchmark 证据。" \
  --asset-type generated-workflow-skill \
  --entry-path .codex/skills/agent-foundry-workflow-benchmark-refresh \
  --observed-step "Read workflow skill" \
  --observed-step "Run benchmark_doctor.py" \
  --output-path benchmarks/results/sample-manual-codex-scorecard.json \
  --notes-en "Codex used the generated workflow skill before refreshing evidence." \
  --notes-zh "Codex 在刷新证据前正确使用了生成式 workflow skill。"
```

## 校验与提升

```bash
python scripts/draft_workflow_session_doctor.py \
  --draft-dir workflows/drafts/<run-id>

python scripts/draft_workflow_session_doctor.py \
  --draft-dir workflows/drafts/<run-id> \
  --promote-target workflows/runs
```

## 重生成公开 workflow evidence 页面

```bash
python scripts/workflow_glue_doctor.py
python scripts/build_workflow_glue_evidence_report.py
```

## 宣称进展前的校验

```bash
python scripts/release_doctor.py
python scripts/maintenance_doctor.py --changed-host codex
```

## 推荐顺序

1. 先补一条 **Codex** 真实 session run
2. 再补一条 **first-class** 非 Codex 宿主 run（`claude` 或 `copilot`）
3. 再补一条 **generated** 宿主 run（`cursor` 或 `gemini-cli`）
4. 再把其中一条从 `manual-transcript-review` 升级到 `semi-automated-host-run`

这通常是从“可导出、可 smoke test”走向“workflow glue 公开可证明”的最干净路径。
