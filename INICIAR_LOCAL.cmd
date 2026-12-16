@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Instala Node.js 24 LTS y vuelve a abrir este archivo.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\vinext.cmd" (
  call npm.cmd run install:ci
  if errorlevel 1 goto error
)
call npm.cmd run build
if errorlevel 1 goto error
node scripts\qa-local.mjs serve
if errorlevel 1 goto error
exit /b 0

:error
echo.
echo El portal no se pudo iniciar. Revisa el mensaje de arriba.
pause
exit /b 1
