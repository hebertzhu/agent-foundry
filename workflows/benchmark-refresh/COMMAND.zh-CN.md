# Benchmark 刷新

[English](./COMMAND.md)

仅用于明确的 benchmark 或证据刷新请求，不作为修改 skill 或工作流的附带动作启动。

选择用户要求的 suite 和 run manifests，区分实测、手动记录、模拟示例和未执行草稿。只聚合选定的真实输入，只生成要求的报告。可用 helper 包括 `scripts/aggregate_benchmark_runs.py`、`scripts/build_benchmark_report.py` 和 `scripts/build_benchmark_evidence_report.py`。

不把预期结果写成观察结果，不重写旧会话，不把旧分数沿用为改版证明。新工作流在作性能声明前需要自己的评测。

说明输入运行、输出文件、实际检查和覆盖缺口。私有原始对话和配置不进入公开证据。
