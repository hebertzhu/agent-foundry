# 发布与升级

[English](./RELEASES.md)

## 发布模型

- 仓库使用顶层版本文件 `VERSION`
- 当前稳定可安装 packs 先跟随仓库版本
- 发布元数据放在 `release/release-manifest.json`
- 面向人的发布历史写在 `CHANGELOG.md`，简体中文镜像见 `CHANGELOG.zh-CN.md`

## 升级约定

- 默认是安全行为：不加 `--force` 就不覆盖
- 原生安装和生成式导出都可以写入 `.agent-foundry/receipts/` 安装回执
- 旧的 `.skills-public/receipts/` 仍然支持回滚兼容
- 升级前的信心应来自 `scripts/release_doctor.py` 和 benchmark 证据
- `.agent-foundry/` 属于本地安装状态目录；除非你明确发布已脱敏样例，否则不要提交到公开仓

## 推荐发布检查清单

1. 更新 `VERSION`
2. 更新 `CHANGELOG.md`
3. 确认稳定 pack manifests 与新版本一致
4. 刷新 benchmark 资产，或明确说明为什么保持不变
5. 运行 `python scripts/release_doctor.py`
6. 对主要已实现宿主跑代表性的 install dry-run
7. 复查 `docs/SUPPORT_MATRIX.zh-CN.md`，确认 implemented / planned 边界没有写错
8. 复查 `README.zh-CN.md` 和 `docs/GITHUB_LAUNCH_KIT.zh-CN.md`，确认发布文案和当前产品面一致

## 首个公开 Release 建议文案

- 标题：`v0.1.0 — First public release of Agent Foundry`
- 一句话摘要：`First public release of Agent Foundry: reusable skills, workflow glue, install packs, and benchmark evidence for AI IDEs and CLIs.`
- 可直接粘贴的 Release 正文：`release/v0.1.0-release-notes.md`
- 简体中文 Release 正文：`release/v0.1.0-release-notes.zh-CN.md`

## 安装回执

成功的非 dry-run 安装会写入回执，记录：

- 仓库版本
- 宿主
- 目标根目录
- pack 名称
- 选中的 skills
- 导出路径

这样升级时就有机器可读的轨迹，而不是只靠记忆。

## 当前限制

现在的 example scorecard 仍是示例数据。后续版本应替换为真实宿主侧 benchmark 自动化结果。
