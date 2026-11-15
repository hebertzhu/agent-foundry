# Skill Pack 维护

[English](./COMMAND.md)

用于公开 skill 的触发条件、行为或 pack 成员关系变更。

读取 skill，以及 `catalog/skills-catalog.json`、`catalog/packs.json` 和受影响 `packs/*/manifest.json` 中的条目。只同步受影响的成员关系和双语描述，核对 README、支持矩阵及 benchmark 范围中过时的声明。

区分能力可用与实际调用。把 skill 移出日常包，不代表删除其独立能力，也不授权在其他任务中调用。

不因为一次修改就运行全部 doctors、重算分数或刷新发布证据。用户要求检查时，选择相关资产；旧运行结果作为历史记录保留，不重写为符合新预期的结果。

说明受影响的 skills、packs、路由变化及已跑或未跑的检查。
