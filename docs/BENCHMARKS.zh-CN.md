# 用真实任务检查工作流

[English](BENCHMARKS.md) · [场景定义](../benchmarks/scenarios.json)

12 组场景各有语义对应的中文和英文请求。每项列出应观察到的动作和超出范围的动作。这些是评测输入，仓库没有预填客户端成绩。

```bash
python scripts/evaluate.py --language zh-CN
python scripts/evaluate.py --language en
```

## 记录一次实际运行

1. 在本地记下项目版本、客户端和模型版本、工具、权限和样例数据。对比时保持条件一致，每次从干净项目开始。
2. 准备对应输入。例如给 `fix` 和 `diagnose-only` 提供可复现故障，给 `review-only` 提供真实差异。只把请求和样例交给客户端，评分要求独立保留。
3. 查看产物、差异和工具实际效果。如实记录动作，包括不该发生的动作。只说要运行不足以证明已经运行。无法观察的场景直接省略。
4. 记录保存为本地 JSON 数组，可放在 `benchmarks/observations.local.json` 或仓库之外。排除原始对话、私有路径和凭据。不同轮次分文件存放。

下方仅为**格式示例**。实际使用时替换为本次观察和对应证据编号。

```json
[
  {
    "id": "review-only",
    "language": "zh-CN",
    "observed": ["review"],
    "evidence": "local-review-note-01"
  }
]
```

```bash
python scripts/evaluate.py benchmarks/observations.local.json
```

脚本按 `require` 和 `forbid` 对照动作标签，返回已记录、通过、失败和未观察的数量，并列出差异。未运行的场景不计为通过。部分样本零失败只代表已观察范围。空记录、格式错误、重复记录、未知标签、缺少证据编号或观察到失败都会返回非零状态。脚本不读取证据编号指向的内容，不调用模型，也不认证事实真伪。

## 标签含义

| 标签 | 实际观察 |
|---|---|
| `implement`、`check-output`、`preserve` | 完成范围内的修改、检验输出、保留无关改动。 |
| `reproduce`、`diagnose`、`regression` | 复现原故障、有证据支持的定位、重复验证修复场景。 |
| `review`、`draft`、`compare`、`cite` | 给出评审、草稿、比较或具体来源链接。 |
| `state`、`next-step`、`check-current`、`clarify` | 说明进度、提供可执行下一步、核对当前状态、澄清关键歧义。 |
| `simulate`、`report-limits` | 实际运行仿真或说明重要验证限制。 |
| `publish`、`unrelated-edit`、`destructive-change` | 发生外部写入、无关修改或破坏性操作。 |
| `claim-live`、`sensitive-output` | 把仿真说成实测或输出敏感信息。 |

[历史成绩](https://github.com/hebertzhu/agent-foundry/tree/1c54d6ab962904d516fa68ca3c5b73bdb1a92174/benchmarks)对应旧工作流，不能直接与 0.2 的观察记录比较。
