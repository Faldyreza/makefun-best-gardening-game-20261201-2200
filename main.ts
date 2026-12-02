// main.ts — entrypoint KEBUN EMBUN: salin game/ + screenshots/ ke direktori
// output lalu tulis dossier.json dari vendor/makefun-game.ts. Tidak ada build
// step lain; jalankan dengan: MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const destDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? 'out');

const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

function wipeDir(path: string): void {
  rmSync(path, { recursive: true, force: true });
  mkdirSync(path, { recursive: true });
}

function mirrorTree(name: string): void {
  cpSync(join(repoDir, name), join(destDir, name), { recursive: true });
  console.log(`copied ${name}/ -> ${join(destDir, name)}`);
}

wipeDir(destDir);
mirrorTree('game');
mirrorTree('screenshots');

const dossier = buildDossier(destDir, dossierCaps);
writeFileSync(join(destDir, 'dossier.json'), dossier);
console.log(`dossier.json written: ${dossier.length} bytes -> ${join(destDir, 'dossier.json')}`);
console.log(`output ready in ${destDir}`);
