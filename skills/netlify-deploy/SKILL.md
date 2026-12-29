---
name: netlify-deploy
description: "Set up, preview or publish a Netlify site in the requested environment. 按目标环境配置或部署 Netlify 站点。"
---

# Deploy to Netlify

Match the site and team to the repository. Inspect `netlify.toml`, base and publish directories, redirects, functions and build context. Distinguish a requested draft deploy from changing production. Avoid creating a second site if a valid link already exists.

Check the produced directory before an authorized upload. Inspect the resulting deploy state and test a top-level page, a nested route and a referenced asset when permitted. Return the specific deploy URL, any access limits and whether production changed.

## 简体中文

核对站点、团队和仓库。查看 `netlify.toml`、基准目录、发布目录、重定向、函数及构建环境。分清草稿预览与生产变更，已有有效关联时避免重复建站。

获准上传前检查产物目录。核对部署结果，按权限检查首页、嵌套路由和引用资源。返回具体部署链接、访问限制与生产环境是否发生变化。
