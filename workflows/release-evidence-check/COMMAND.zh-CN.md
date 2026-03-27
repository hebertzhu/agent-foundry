# Release Evidence Check

## 什么时候用

- 某个公开仓改动准备被宣称为“ready”
- pack 的安装路径发生变化
- release notes 需要新的证据，而不是复用旧说法

## 推荐流程

```bash
python scripts/release_doctor.py
python scripts/benchmark_doctor.py
python scripts/install_pack.py --host codex --pack engineering-workflow --target . --dry-run
python scripts/install_pack.py --host cursor --pack product-design --target . --dry-run
python scripts/install_pack.py --host gemini-cli --pack skill-authoring --target . --dry-run
```

## 输出标准

至少要总结：

- release doctor 状态
- benchmark doctor 状态
- 各宿主 install / export dry-run 状态
- 这次改动里是否同步刷新了 benchmark 报告
