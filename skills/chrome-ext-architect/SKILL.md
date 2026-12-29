---
name: chrome-ext-architect
description: "Design a browser extension's manifest, background lifecycle, content scripts and UI messaging. 设计浏览器扩展的清单、后台生命周期与消息传递。"
---

# Browser extension architecture

Map each requested operation to the extension page, background worker or content script that owns it. Keep permissions scoped to the requested sites and actions. Define message types, response failures and a durable owner for state that must survive worker suspension.

Test with a clean profile where available. Check worker restart, reopening a popup, a rejected permission and navigation to an unrelated site. Keep account data out of examples and publish only within scope.

## 简体中文

按操作划分扩展页面、后台工作线程与内容脚本的职责。将权限限定于所需站点和动作。明确消息类型、失败响应和后台暂停后需保留的状态由谁保存。

条件允许时用干净的配置验证后台重启、重新打开弹窗、权限被拒和切换到无关网站。样例排除账号数据，发布遵守授权范围。
