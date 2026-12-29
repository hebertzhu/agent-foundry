# Diagnose and regress · 复现与回归

**Example** — “The second package failed to install, but the first one was left behind.”

Use a disposable project. Pre-create the second destination with a recognizable file. Capture the exit status and the tree before and after installing both packages. Compare with a clean target. If the first write happens before the second conflict check, validate the whole plan before making changes.

Repeat the collision test, confirm the original file is intact and that no partial install or misleading receipt exists. Also test the successful pair. If an environment is missing, name the observation that would confirm the cause and keep the diagnosis tentative.

**示例** — “第二个包安装失败，第一个却留在了项目里。”

在临时项目预建第二个目标并放入可辨认的文件。对比一次安装两项前后的目录树、退出状态，再与干净目录对照。如果第一次写入早于第二次冲突检查，先检查完整计划再写入。

重复冲突用例，确认原文件不变、没有残留安装和错误回执，再验证正常安装两项。缺少环境时，说明哪些观察能证实原因，把推测标清。
