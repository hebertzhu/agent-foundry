# 技能包

[English](PACKS.md) · [安装](INSTALL.zh-CN.md)

按任务选择。可点击包名查看清单，点击技能名查看具体做法。安装不会自动启动工作流。

```bash
python scripts/install_pack.py --host codex --target ../my-project --pack engineering-workflow --dry-run
```

从 0.1 迁移时，Git 与持续集成能力见 `release-quality`，计划、工作区隔离与委派见 `context-systems`。

## [engineering-workflow](../packs/engineering-workflow/manifest.json)

澄清需求、排错、评审和验收。Git 发布能力单独选择。

[brainstorming](../skills/brainstorming/SKILL.md) · [systematic-debugging](../skills/systematic-debugging/SKILL.md) · [requesting-code-review](../skills/requesting-code-review/SKILL.md) · [verification-before-completion](../skills/verification-before-completion/SKILL.md)

## [automation-and-testing](../packs/automation-and-testing/manifest.json)

面向 UI 流程与 Web 游戏的浏览器自动化与专项测试循环。

[playwright](../skills/playwright/SKILL.md) · [develop-web-game](../skills/develop-web-game/SKILL.md)

## [backend-ai-apps](../packs/backend-ai-apps/manifest.json)

基于官方文档与可复用脚手架的后端与 AI 应用框架工作流。

[aspnet-core](../skills/aspnet-core/SKILL.md) · [chatgpt-apps](../skills/chatgpt-apps/SKILL.md) · [openai-docs](../skills/openai-docs/SKILL.md)

## [context-systems](../packs/context-systems/manifest.json)

按需规划、隔离和委派工作，管理交接与长期记忆。

[context-fundamentals](../skills/context-fundamentals/SKILL.md) · [context-compression](../skills/context-compression/SKILL.md) · [planning-with-files](../skills/planning-with-files/SKILL.md) · [using-git-worktrees](../skills/using-git-worktrees/SKILL.md) · [subagent-driven-development](../skills/subagent-driven-development/SKILL.md) · [memory-systems](../skills/memory-systems/SKILL.md)

## [deploy-ops](../packs/deploy-ops/manifest.json)

按范围准备和核验 Vercel、Netlify 及 Render 部署。

[netlify-deploy](../skills/netlify-deploy/SKILL.md) · [render-deploy](../skills/render-deploy/SKILL.md) · [vercel-deploy](../skills/vercel-deploy/SKILL.md)

## [docs-data-core](../packs/docs-data-core/manifest.json)

面向文档、PDF、Notebook、幻灯片、表格与截图的核心生产力工作流。

[doc](../skills/doc/SKILL.md) · [pdf](../skills/pdf/SKILL.md) · [jupyter-notebook](../skills/jupyter-notebook/SKILL.md) · [slides](../skills/slides/SKILL.md) · [spreadsheet](../skills/spreadsheet/SKILL.md) · [screenshot](../skills/screenshot/SKILL.md)

## [docs-media](../packs/docs-media/manifest.json)

制作文档和图像，处理语音，剪辑已有视频。

[doc](../skills/doc/SKILL.md) · [pdf](../skills/pdf/SKILL.md) · [jupyter-notebook](../skills/jupyter-notebook/SKILL.md) · [slides](../skills/slides/SKILL.md) · [spreadsheet](../skills/spreadsheet/SKILL.md) · [screenshot](../skills/screenshot/SKILL.md) · [imagegen](../skills/imagegen/SKILL.md) · [speech](../skills/speech/SKILL.md) · [transcribe](../skills/transcribe/SKILL.md) · [video-editing](../skills/video-editing/SKILL.md)

## [knowledge-ops](../packs/knowledge-ops/manifest.json)

通过已授权的集成使用 Notion、Linear 和 Sentry。

[linear](../skills/linear/SKILL.md) · [notion-knowledge-capture](../skills/notion-knowledge-capture/SKILL.md) · [notion-meeting-intelligence](../skills/notion-meeting-intelligence/SKILL.md) · [notion-research-documentation](../skills/notion-research-documentation/SKILL.md) · [notion-spec-to-implementation](../skills/notion-spec-to-implementation/SKILL.md) · [sentry](../skills/sentry/SKILL.md)

## [platform-apps](../packs/platform-apps/manifest.json)

设计并实现移动端、桌面端和浏览器扩展功能。

[ios](../skills/ios/SKILL.md) · [macos](../skills/macos/SKILL.md) · [android](../skills/android/SKILL.md) · [swiftui-expert-skill](../skills/swiftui-expert-skill/SKILL.md) · [compose-skill](../skills/compose-skill/SKILL.md) · [winui-app](../skills/winui-app/SKILL.md) · [chrome-ext-architect](../skills/chrome-ext-architect/SKILL.md) · [ui-ux-pro-max](../skills/ui-ux-pro-max/SKILL.md)

## [product-design](../packs/product-design/manifest.json)

产品调研、界面设计和交互质量检查。

[saas-site-research](../skills/saas-site-research/SKILL.md) · [frontend-design](../skills/frontend-design/SKILL.md) · [react-best-practices](../skills/react-best-practices/SKILL.md) · [theme-factory](../skills/theme-factory/SKILL.md) · [fixing-accessibility](../skills/fixing-accessibility/SKILL.md) · [fixing-motion-performance](../skills/fixing-motion-performance/SKILL.md) · [better-icons](../skills/better-icons/SKILL.md) · [best-minds](../skills/best-minds/SKILL.md) · [ui-ux-pro-max](../skills/ui-ux-pro-max/SKILL.md)

## [release-quality](../packs/release-quality/manifest.json)

测试、评审、准备提交、处理 GitHub 拉取请求与持续集成。

[test-driven-development](../skills/test-driven-development/SKILL.md) · [verification-before-completion](../skills/verification-before-completion/SKILL.md) · [requesting-code-review](../skills/requesting-code-review/SKILL.md) · [receiving-code-review](../skills/receiving-code-review/SKILL.md) · [git-commit](../skills/git-commit/SKILL.md) · [github-pr-creation](../skills/github-pr-creation/SKILL.md) · [github-pr-review](../skills/github-pr-review/SKILL.md) · [gh-address-comments](../skills/gh-address-comments/SKILL.md) · [gh-fix-ci](../skills/gh-fix-ci/SKILL.md) · [github-pr-merge](../skills/github-pr-merge/SKILL.md)

## [security-quality](../packs/security-quality/manifest.json)

梳理信任边界、维护归属和防护默认值。

[security-best-practices](../skills/security-best-practices/SKILL.md) · [security-threat-model](../skills/security-threat-model/SKILL.md) · [security-ownership-map](../skills/security-ownership-map/SKILL.md)

## [skill-authoring](../packs/skill-authoring/manifest.json)

编写技能、测试触发边界并评估第三方包。

[creating-skills](../skills/creating-skills/SKILL.md) · [skill-creator](../skills/skill-creator/SKILL.md) · [find-skills](../skills/find-skills/SKILL.md)
