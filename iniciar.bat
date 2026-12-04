@echo off
chcp 65001 >nul
title SAlemanyReyes - Plataforma de Idiomas

set "NODE_CMD="
where node >nul 2>nul
if %errorlevel%==0 (
  set "NODE_CMD=node"
) else if exist "%APPDATA%\Antigravity\bin\agy-node.cmd" (
  set "NODE_CMD=%APPDATA%\Antigravity\bin\agy-node.cmd"
)

if "%NODE_CMD%"=="" (
  echo [ERRO] Node.js nao encontrado no sistema.
  echo Voce ainda pode abrir o arquivo public\index.html diretamente no navegador.
  pause
  exit /b 1
)

echo Iniciando SAlemanyReyes em http://localhost:3456 ...
start "" "http://localhost:3456"
"%NODE_CMD%" "%~dp0server.js"
pause
