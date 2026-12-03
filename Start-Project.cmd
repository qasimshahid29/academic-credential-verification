@echo off
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 20 or 22 to start this project.
  pause
  exit /b 1
)
node scripts\serve.cjs
pause
