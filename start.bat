@echo off
title IOE manager
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or newer is required. Get it from https://nodejs.org
  pause
  exit /b 1
)
node "%~dp0src\server.js" --open
pause
