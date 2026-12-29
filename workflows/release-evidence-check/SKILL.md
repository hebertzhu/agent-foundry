---
name: release-evidence-check
description: "Assess readiness of a named release or deliverable, separating observed results from untested claims. 评估指定版本或产物能否交付，区分实测与未测。"
---

# Assess a release · 交付评估

## English

Identify the exact revision or artifact and the claims that matter to its recipients. Reuse relevant evidence from that revision, then fill material gaps. Match each claim to an observation. A clean build, a successful installation and a real client invoking a skill are three separate observations.

For an upgrade, try the previous public layout in a disposable target. Check the conflict path, the expected retained files and a restore. For a new artifact, open it with an appropriate reader. Inspect generated files for private state before sharing.

Lead with blocking findings and the affected audience. Include the revision, checks performed, evidence location, known limits and recovery path. A readiness opinion does not grant permission to tag, publish, merge or deploy.

## 简体中文

先确定具体版本或产物，以及用户依赖的能力。复用同一版本的有效证据，补齐关键缺口。每项声明对应一次观察。构建成功、安装成功、真实客户端调用技能是三种不同的结果。

升级时在临时目标重现上一版布局，检查冲突、应保留的文件和恢复路径。新产物用对应阅读器打开。共享前检查生成文件是否夹带私有状态。

先报告阻塞问题和影响范围，再列版本、实际检查、证据位置、已知限制和恢复方式。评估通过不自动授权打标签、发布、合并或部署。
