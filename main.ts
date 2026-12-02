// main.ts — KEBUN EMBUN hand-in: assemble /output from this repository.
// It copies the static game and the screenshots, then writes the dossier
// the kit library builds from them. No network, no installs, Node standard
// library only. Running it twice writes the same bytes.
//
// The grader invokes `node /bot/main.ts` with its working directory at `/`
// and the repository mounted read-only at /bot, so every location below is
// derived from this file itself. The output directory is left in place:
// only the entries inside it are cleared, and a read-only leftover from an
// earlier run is made writable before it is removed.
import { cpSync } from 'node:fs';
import { mkdirSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { rmSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { chmodSync } from 'node:fs';
import { lstatSync } from 'node:fs';
import { dirname } from 'node:path';
import { join } from 'node:path';
import { fileURLToPath as toPath } from 'node:url';
import { buildDossier as makeDossier } from './vendor/makefun-game.ts';

const here = dirname(toPath(import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function makeWritable(path) {
  const info = lstatSync(path);
  if (info.isDirectory()) {
    chmodSync(path, 0o755);
    for (const child of readdirSync(path)) makeWritable(join(path, child));
  } else {
    chmodSync(path, 0o644);
  }
}

function clearEntry(path) {
  try {
    rmSync(path, { recursive: true, force: true });
  } catch {
    makeWritable(path);
    rmSync(path, { recursive: true, force: true });
  }
}

function copyGame() {
  mkdirSync(target, { recursive: true });
  for (const name of readdirSync(target)) clearEntry(join(target, name));
  cpSync(join(here, 'game'), join(target, 'game'), { recursive: true });
  cpSync(join(here, 'screenshots'), join(target, 'screenshots'), { recursive: true });
}

const dossierOptions = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

copyGame();
const dossierText = makeDossier(target, dossierOptions);
writeFileSync(join(target, 'dossier.json'), dossierText);
console.log(`dossier written to ${target} (${dossierText.length} bytes)`);
