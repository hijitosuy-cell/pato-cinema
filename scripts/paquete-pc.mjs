// Arma «Pato Cinema para otra PC.zip» en el Escritorio: la versión de PC completa (con los canales solo de PC),
// lista para copiar a otra computadora con un pendrive o LocalSend. Adentro va un instalador que hace todo.
//   node scripts/paquete-pc.mjs        (antes: npx vite build, para que vaya lo último)
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = path.join(os.tmpdir(), 'pato-paquete');
const dest = path.join(tmp, 'Pato Cinema');
const zip = path.join(os.homedir(), 'Desktop', 'Pato Cinema para otra PC.zip');

if (!fs.existsSync(path.join(raiz, 'dist', 'seed', 'tv', 'solo-pc.json'))) throw new Error('Falta armar la app (npx vite build) con los canales solo de PC');
fs.rmSync(tmp, { recursive: true, force: true });
fs.mkdirSync(path.join(dest, 'scripts'), { recursive: true });
fs.cpSync(path.join(raiz, 'dist'), path.join(dest, 'dist'), { recursive: true });
for (const f of ['server.mjs', 'audio.mjs', 'pantalla.mjs', 'portero.mjs']) fs.copyFileSync(path.join(raiz, 'scripts', f), path.join(dest, 'scripts', f));
for (const f of ['Pato Cinema.vbs', 'Pato portero.vbs']) fs.copyFileSync(path.join(raiz, f), path.join(dest, f));
fs.copyFileSync(path.join(raiz, 'public', 'icons', 'pato.ico'), path.join(dest, 'pato.ico'));

fs.writeFileSync(path.join(dest, 'Instalar Pato Cinema.bat'), `@echo off
chcp 65001 >nul
title Instalar Pato Cinema
cd /d "%~dp0"
echo.
echo   ==== Instalando Pato Cinema ====
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo   Falta Node.js: lo instalo ahora. Si Windows pregunta, toca "Si".
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
)
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo   Instalo FFmpeg, para poder cambiar el idioma del audio.
  winget install -e --id Gyan.FFmpeg --accept-package-agreements --accept-source-agreements
)
echo   Creo el acceso directo en el Escritorio y el portero que prende Pato TV desde el celular...
powershell -NoProfile -Command "$s=New-Object -ComObject WScript.Shell; $d=(Get-Location).Path; $l=$s.CreateShortcut([Environment]::GetFolderPath('Desktop')+'\\Pato Cinema.lnk'); $l.TargetPath='wscript.exe'; $l.Arguments='\\"'+$d+'\\Pato Cinema.vbs\\"'; $l.WorkingDirectory=$d; $l.IconLocation=$d+'\\pato.ico,0'; $l.Save(); $p=$s.CreateShortcut([Environment]::GetFolderPath('Startup')+'\\Pato portero.lnk'); $p.TargetPath='wscript.exe'; $p.Arguments='\\"'+$d+'\\Pato portero.vbs\\"'; $p.WorkingDirectory=$d; $p.Save()"
start "" wscript.exe "%~dp0Pato portero.vbs"
echo.
echo   Listo. Abri Pato Cinema con el icono del pato en el Escritorio.
echo   (Si recien se instalo Node.js y no abre, reinicia la PC una vez.)
echo.
pause
`);

fs.writeFileSync(path.join(dest, 'LEEME - cómo instalar.txt'), `PATO CINEMA PARA OTRA PC
=========================

1. Copiá esta carpeta «Pato Cinema» a la otra PC (por ejemplo a Documentos).
   No la dejes adentro del .zip: primero «Extraer todo».
2. Abrí «Instalar Pato Cinema.bat» con doble clic.
   - Si falta Node.js o FFmpeg los instala solo (necesita internet).
   - Crea el icono del pato en el Escritorio.
   - Deja listo el «portero» para prender Pato TV desde el celular.
3. Abrí Pato Cinema con el icono del pato.

El control del celular: en Pato TV tocá «Control» y vinculá el celular con el código o el QR,
igual que en la otra PC (se hace una sola vez).

Para que tenga lo último: cuando haya novedades, en la PC principal se vuelve a armar este paquete
y se copia otra vez la carpeta, reemplazando la vieja.
`);

fs.rmSync(zip, { force: true });
const z7 = 'C:/Program Files/7-Zip/7z.exe';
if (fs.existsSync(z7)) execFileSync(z7, ['a', '-tzip', '-mx=1', zip, dest], { stdio: 'ignore' });
else execFileSync('powershell.exe', ['-NoProfile', '-Command', `Compress-Archive -Path '${dest}' -DestinationPath '${zip}' -Force`]);
fs.rmSync(tmp, { recursive: true, force: true });
console.log('Paquete listo:', zip, Math.round(fs.statSync(zip).size / 1e6), 'MB');
