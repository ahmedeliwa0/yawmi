// Copies the web app that lives at the repo root into www/, the folder Capacitor
// packages into the Android app. The root copy stays untouched: it is what GitHub
// Pages serves at https://ahmedeliwa0.github.io/yawmi/.
import { mkdirSync, copyFileSync, rmSync, cpSync } from 'node:fs';

const FILES = [
  'index.html',
  'cinematic.css',
  'cinematic-controls.css',
  'app.js',
  'config.js',
  'shim.js',
  'native.js',
  'map.js',
  'sw.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
];

rmSync('www', { recursive: true, force: true });
mkdirSync('www', { recursive: true });
for (const f of FILES) copyFileSync(f, `www/${f}`);
cpSync('fonts', 'www/fonts', { recursive: true });
console.log(`www/ ready (${FILES.length} files): ${FILES.join(', ')}`);
