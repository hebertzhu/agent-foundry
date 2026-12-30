@echo off
setlocal
cd /d "%~dp0"
title Arcbolt
if exist "%~dp0runtime\node.exe" set "PATH=%~dp0runtime;%PATH%"
where git >nul 2>&1
if errorlevel 1 (
  echo Git is required. Get it at https://git-scm.com/download/win
  pause
  exit /b 1
)
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 LTS from https://nodejs.org
  pause
  exit /b 1
)
if not exist "web\editor.mjs" if not exist "node_modules\cross-spawn\package.json" (
  call npm ci --ignore-scripts --no-fund --no-audit
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
node bin\arcbolt.mjs %*
if errorlevel 1 pause
