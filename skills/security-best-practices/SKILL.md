---
name: security-best-practices
description: "Apply secure configuration and least privilege to a requested implementation. 为指定实现配置安全默认值和最小权限。"
---

# Choose defensive defaults

Identify the intended users, protected data and required operations. Follow the project's supported framework and official configuration guidance. Use established access controls, vetted libraries and platform secret stores. Keep unnecessary privileges off by default and avoid sensitive data in logs.

Document the chosen settings and any environment assumptions. Confirm normal behavior and permission boundaries using the project's ordinary functional tests with synthetic data. Limit the conclusion to the controls actually checked.

## 简体中文

明确使用者、受保护数据和必需操作。遵循项目所用框架及官方配置说明，采用成熟的访问控制、可靠库和平台凭据存储。默认关闭不必要权限，避免日志记录敏感内容。

记录配置选择和环境假设。使用合成数据与项目常规功能测试核对正常行为和权限边界，只对实际检查的控制项作结论。
