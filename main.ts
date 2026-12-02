// KEBUN EMBUN v3 — entrypoint: salin game/ + screenshots/ ke direktori output
// lalu tulis dossier.json dari vendor/makefun-game.ts.
//
// Aturan keras grader (yang membuat v2 gagal): direktori output itu sendiri
// TIDAK PERNAH dihapus, dipindah, atau diubah modenya. Yang dibersihkan
// hanyalah ISI di dalamnya, satu entri demi satu entri. File disalin dengan
// menulis byte baru (bukan menyalin mode file sumber yang read-only).
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function clearInside(dir: string): void {
  // Hapus hanya isi direktori; direktori itu sendiri tetap utuh.
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(srcDir: string, dstDir: string): void {
  mkdirSync(dstDir, { recursive: true });
  chmodSync(dstDir, 0o755); // mode eksplisit: umask proses tidak boleh mengubahnya
  for (const name of readdirSync(srcDir)) {
    const from = join(srcDir, name);
    const to = join(dstDir, name);
    if (statSync(from).isDirectory()) {
      copyTree(from, to);
    } else {
      writeFileSync(to, readFileSync(from));
      chmodSync(to, 0o644);
    }
  }
}

mkdirSync(outDir, { recursive: true, mode: 0o777 });
clearInside(outDir);
copyTree(join(repoDir, 'game'), join(outDir, 'game'));
copyTree(join(repoDir, 'screenshots'), join(outDir, 'screenshots'));
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
chmodSync(join(outDir, 'dossier.json'), 0o644);
