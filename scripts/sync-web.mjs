// Copies the web app that lives at the repo root into www/, the folder Capacitor
// packages into the Android app. The root copy stays untouched: it is what GitHub
// Pages serves at https://ahmedeliwa0.github.io/yawmi/.
import { mkdirSync, copyFileSync, cpSync, rmSync } from 'node:fs';

const FILES = [
  'index.html',
  'app.js',
  'cinematic.css',
  'cinematic-controls.css',
  'config.js',
  'shim.js',
  'native.js',
  'map.js',
  'sw.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
];
// folders the page loads by relative path (fonts: the Tajawal faces cinematic.css asks for)
const DIRS = ['fonts'];

rmSync('www', { recursive: true, force: true });
mkdirSync('www', { recursive: true });
for (const f of FILES) copyFileSync(f, `www/${f}`);
for (const d of DIRS) cpSync(d, `www/${d}`, { recursive: true });
console.log(`www/ ready (${FILES.length} files, dirs: ${DIRS.join(', ')})`);
