@echo off
setlocal
cd /d "%~dp0"
node scripts\qa-local.mjs db
set "exit_code=%errorlevel%"
echo.
pause
exit /b %exit_code%
