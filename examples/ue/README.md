# Driftglass

[Arcbolt](../../README.md) · [中文玩法](#中文版) · [实验记录](../../docs/product/4/16-driftglass.md)

![Sunrail, passing a halo at speed](sunrail.webp)

**Two playable games in a single Unreal Engine project.** Fly through 48 gates in Sunrail, then protect a tower against 31 drones in Nightwatch. Open the menu and press **V** for a live demonstration. Press **R** to take control from the start.

| Action | Keys |
| --- | --- |
| Select a game, start, return | 1 / 2, Enter, Esc |
| Switch lanes, boost with three charges | A / D or arrows, Space |
| Aim and shoot | Move the mouse and hold the left button, or use A / D and Space |
| Repel drones with four charges | E, Shift or right click |
| Pause, mute, restart, exit from menu | P, M, R, Esc |

### Build on Windows

You need Unreal Engine 5.9, its C++ toolchain and a DX12 / Shader Model 6 GPU. Run in PowerShell from this folder. Set `$ue` to your own installation. The editor uses the built-in Entry map, so the scenery arrives when play starts. Start a standalone game if you want Escape handled by the game. No account, extra MCP service, model key or downloaded asset pack is required to play an existing build.

```powershell
$ue = 'D:\Epic\UE_5.9'
$project = (Resolve-Path -LiteralPath '.\Driftglass\Driftglass.uproject').Path
& "$ue\Engine\Build\BatchFiles\Build.bat" DriftglassEditor Win64 Development "-Project=$project" -WaitMutex
if ($LASTEXITCODE) { throw 'Editor build failed' }
& "$ue\Engine\Binaries\Win64\UnrealEditor.exe" $project -game -windowed -ResX=1600 -ResY=900
```

To make your own **Development** package, set `$out` to a **new** folder outside the project. Keep the packaged directory together. No redistributable installer is bundled.

```powershell
$out = Join-Path $env:TEMP ('Driftglass-' + [guid]::NewGuid().ToString('N'))
& "$ue\Engine\Build\BatchFiles\RunUAT.bat" BuildCookRun "-project=$project" -platform=Win64 -clientconfig=Development -build -cook -stage -pak -nodebuginfo -archive "-archivedirectory=$out" -map=/Engine/Maps/Entry -noP4 -unattended
if ($LASTEXITCODE) { throw 'Packaging failed' }
& "$out\Windows\Driftglass.exe"
```

### Replay a build

With Node 22.19+ and the editor target compiled, `node tour.mjs --engine "$ue"` launches the game offscreen. To exercise the packaged executable, run `node tour.mjs --package "$out\Windows"`. Both commands check the event order, reset state, elapsed frames, score, lives and pickups or kills, including two defeats and two victories. A successful run reports 11 checks. First launch may compile shaders. The packaged command checks that specific build, so rebuild it after source changes.

Both [Sunrail.h](Driftglass/Source/Driftglass/Sunrail.h) and [Nightwatch.h](Driftglass/Source/Driftglass/Nightwatch.h) are portable gameplay code selected from real Arcbolt runs with DeepSeek Flash. The integration, rendering, camera, inputs, HUD, sound synthesis and evaluation are separate work. The optional editor script [materials.py](Driftglass/Tools/materials.py) recreates missing materials. The project includes original source and assets. Obtain the engine separately from Epic.

![Nightwatch, a rotating defense tower above the city](nightwatch.webp)

## 中文版

在同一个虚幻引擎工程里玩两款原创游戏。启动后按 **1 / 2** 切换，**Enter** 开始，**V** 看自动驾驶，**R** 从头亲自玩。**P** 暂停，**M** 静音，**Esc** 回菜单，再按一次退出。

- **日轨 Sunrail**　用 A / D 或方向键切换航道。瞄准蓝色光环连击得分，避开橙色障碍。收集三格能量后按空格加速冲破障碍。
- **守夜 Nightwatch**　鼠标瞄准，按住左键开火。也可以用 A / D 加空格。攒满四格能量后按 E 或鼠标右键击退近敌。最后一架重型无人机会直接摧毁防线。
- **自己改**　进入本目录，在 PowerShell 里把上方第一段的 `$ue` 改成本机 UE 5.9 路径，编译后启动。场景按运行状态生成，编辑器内直接查看 Entry 地图时为空白。第二段会打包到新目录。正式运行从 Windows 文件夹打开 Driftglass.exe。
- **自己验**　编译后执行 `node tour.mjs --engine "$ue"`，或打包后执行 `node tour.mjs --package "$out\Windows"`。命令启动引擎并以固定步长回放，检查两次失败、重开和两次通关。未通过时会指出首个不匹配的事件。只运行可信的本机程序。

[五个可以直接在浏览器玩的项目](../README.md) · [各模型都做了什么](../../docs/product/4/16-driftglass.md)
