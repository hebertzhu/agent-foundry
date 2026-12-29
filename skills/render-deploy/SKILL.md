---
name: render-deploy
description: "Prepare a Render Blueprint or verify an authorized service deployment. 编写 Render Blueprint 或验证服务部署。"
---

# Deploy on Render

Determine the service type, root directory, runtime, build and start commands, port, health check and required storage. Use the existing service or `render.yaml` when appropriate. Separate secret references from committed configuration and identify resources that incur costs.

Prepare a Blueprint independently of publication. For a requested deployment, verify the linked repository and revision, validate the configuration with an available tool, watch the service status and check its intended endpoint. Report any pending setup without treating a dashboard link as a live service.

## 简体中文

确认服务类型、根目录、运行时、构建与启动命令、端口、健康检查和存储。按需复用已有服务或 `render.yaml`，把密钥引用与提交配置分开，指出付费资源。

配置编写可以独立完成。要求部署时核对关联仓库和版本，使用现有工具验证配置，跟踪服务状态并检查目标端点。说明待处理的设置，区分控制台链接与实际可用服务。
