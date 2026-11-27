import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';

// Lista de archivos de la app para que el service worker los guarde y la app abra sin internet
const precache = () => ({
  name: 'pato-precache',
  apply: 'build',
  generateBundle(_, bundle) {
    const pub = ['manifest.webmanifest', ...fs.readdirSync('public/icons').map((f) => 'icons/' + f), 'mascot/pato-taquillero.webp'];
    const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'));
    this.emitFile({ type: 'asset', fileName: 'precache.json', source: JSON.stringify({ v: Date.now(), files: ['./', ...files, ...pub] }) });
  },
});

export default defineConfig({
  plugins: [react(), precache()],
  base: './',
  build: { chunkSizeWarningLimit: 1500 },
});
