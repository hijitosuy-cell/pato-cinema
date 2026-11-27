// Crea «compartir/Pato Cinema.zip»: la app lista para pasarle a cualquiera con Windows.
// No necesita instalar nada: trae un mini servidor en PowerShell (incluido en Windows) y abre la app en Edge/Chrome.
// Uso: npm run build && node scripts/package.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const out = path.resolve('compartir');
const dir = path.join(out, 'Pato Cinema');
if (!fs.existsSync('dist/index.html')) { console.error('Primero ejecuta: npm run build'); process.exit(1); }
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });
fs.cpSync('dist', path.join(dir, 'app'), { recursive: true });
fs.rmSync(path.join(dir, 'app', 'mascot', 'pato-taquillero.png'), { force: true });

const ps = fs.readFileSync('scripts/portable/servidor.ps1', 'utf8');
fs.writeFileSync(path.join(dir, 'servidor.ps1'), '﻿' + ps.replace(/\n/g, '\r\n'));
fs.writeFileSync(path.join(dir, 'Abrir Pato Cinema.vbs'), [
  'Set sh = CreateObject("WScript.Shell")',
  'Set fso = CreateObject("Scripting.FileSystemObject")',
  'dir = fso.GetParentFolderName(WScript.ScriptFullName)',
  'sh.Run "powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File """ & dir & "\\servidor.ps1""", 0, False',
].join('\r\n'));
fs.copyFileSync('public/icons/pato.ico', path.join(dir, 'pato.ico'));
// Crea el acceso directo del escritorio con el icono redondeado de la app
fs.writeFileSync(path.join(dir, 'Crear icono en el escritorio.vbs'), [
  'Set sh = CreateObject("WScript.Shell")',
  'Set fso = CreateObject("Scripting.FileSystemObject")',
  'dir = fso.GetParentFolderName(WScript.ScriptFullName)',
  'Set lnk = sh.CreateShortcut(sh.SpecialFolders("Desktop") & "\\Pato Cinema.lnk")',
  'lnk.TargetPath = "wscript.exe"',
  'lnk.Arguments = Chr(34) & dir & "\\Abrir Pato Cinema.vbs" & Chr(34)',
  'lnk.WorkingDirectory = dir',
  'lnk.IconLocation = dir & "\\pato.ico,0"',
  'lnk.Description = "Pato Cinema, tu videoclub"',
  'lnk.Save',
  'MsgBox "Listo: Pato Cinema ya está en tu escritorio.", 64, "Pato Cinema"',
].join('\r\n'), 'latin1');
fs.writeFileSync(path.join(dir, 'LEEME.txt'), `PATO CINEMA — tu videoclub
==========================

EN UN PC CON WINDOWS
1. Descomprime esta carpeta donde quieras (por ejemplo, en Documentos).
2. Haz doble clic en «Abrir Pato Cinema.vbs».
   Se abre como una app, sin instalar nada.
   Si Windows avisa de que el archivo viene de internet, pulsa «Más información» > «Ejecutar de todas formas».
3. Para tenerla en el escritorio con su icono: doble clic en «Crear icono en el escritorio.vbs».

EN EL CELULAR O TABLET (cuando Pato Cinema esté publicada en internet)
Abre el enlace web de Pato Cinema que te pasaron y:
- iPhone / iPad: en Safari, botón Compartir > «Añadir a pantalla de inicio».
- Android: en Chrome, menú ⋮ > «Instalar app».
Queda con su icono, como cualquier app.

SIN INTERNET
Lo que «te lleves a casa» (botón «Llevar a casa») se guarda en el equipo y se ve sin conexión.
Para explorar el catálogo y las portadas sí hace falta internet.

Pato Cinema solo reproduce contenido legal: películas de dominio público del Internet Archive,
tus propios archivos y enlaces, y los tráilers oficiales.
`.replace(/\n/g, '\r\n'));

const zip = path.join(out, 'Pato Cinema.zip');
execFileSync('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${dir}' -DestinationPath '${zip}' -Force`], { stdio: 'inherit' });
console.log(`Listo: ${zip} (${(fs.statSync(zip).size / 1048576).toFixed(1)} MB)`);
