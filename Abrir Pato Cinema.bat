@echo off
title Pato Cinema
cd /d "%~dp0"
if not exist node_modules (
  echo Instalando dependencias por primera vez...
  call npm install
)
echo.
echo  Pato Cinema arrancando...
echo  - En este PC:        http://localhost:5173
echo  - En tu movil/tablet (misma WiFi): mira la direccion "Network" que aparece abajo
echo.
start "" http://localhost:5173
call npm run dev -- --port 5173
