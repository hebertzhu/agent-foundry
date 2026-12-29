---
name: screenshot
description: "Capture a selected application window, screen or region when visual evidence is needed. 截取指定应用窗口、屏幕或局部区域。"
---

# Capture a requested view

Prefer an available application-level capture for a page or document. Verify the intended screen, window and region. Exclude unrelated windows, credentials and notifications. Obtain necessary system permission through the normal host UI. If unavailable, describe the gap.

Windows includes `scripts/take_screenshot.ps1` with `-ActiveWindow`, `-Region` and `-Path`. macOS and Linux use `scripts/take_screenshot.py`. Check its `--help` for platform options. On macOS `scripts/ensure_macos_permissions.sh` may request screen-recording access. Open the saved result, verify its scope and return the requested file. Keep throwaway inspection captures separate.

## 简体中文

页面或文档优先使用应用自身截图能力。核对屏幕、窗口和范围，避开无关窗口、凭据与通知。所需权限通过宿主正规界面获取，无法获取时说明限制。

Windows 随附 `scripts/take_screenshot.ps1`，支持 `-ActiveWindow`、`-Region` 和 `-Path`。macOS 和 Linux 可查看 `scripts/take_screenshot.py --help`。macOS 的 `scripts/ensure_macos_permissions.sh` 可能请求录屏权限。打开成图核对范围，交付目标文件，临时检查图另行管理。
