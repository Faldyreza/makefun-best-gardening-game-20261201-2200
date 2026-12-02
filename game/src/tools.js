// tools.js — alat pekebun KEBUN EMBUN: gembor, benih, cangkul/kompos,
// dan aksi kontekstual saat petak diklik.
import { CROPS, CROP_KEYS } from './crops.js';
import { plantSeed, waterBed, harvestBed, applyCompost } from './garden.js';
import { clearPest } from './pests.js';

export const TOOLS = {
  can: { name: 'Gembor', key: 'Q', hint: 'Klik petak untuk menyiram.' },
  hoe: { name: 'Cangkul', key: 'E', hint: 'Klik petak kosong untuk menggemburkan (subur +10).' },
  compost: { name: 'Kompos', key: 'E', hint: 'Klik petak untuk menabur kompos / selamatkan tanaman layu.' },
};

// Alat aktif: 'can' | 'hoe' | 'compost' | 'seed:<key>'
export function toolName(tool) {
  if (tool.startsWith('seed:')) return 'Benih ' + CROPS[tool.slice(5)].name;
  return TOOLS[tool] ? TOOLS[tool].name : tool;
}

export function toolHint(tool) {
  if (tool.startsWith('seed:')) {
    const c = CROPS[tool.slice(5)];
    return 'Klik petak kosong untuk menanam ' + c.name + ' (' + c.days + ' hari).';
  }
  return TOOLS[tool] ? TOOLS[tool].hint : '';
}

// Satu klik pada petak: hama dulu, lalu aksi sesuai alat aktif.
export function clickBed(bed, state) {
  if (bed.pest) {
    const msg = clearPest(bed, state);
    state.audio?.play('pluck');
    return msg;
  }
  const tool = state.tool;
  if (tool === 'can') {
    if (!bed.crop) return 'Petak kosong — pilih benih (1–6) untuk menanam.';
    if (bed.stage === 4) return harvestBed(bed, state) || 'Dipanen!';
    if (bed.stage === 5) return 'Tanaman layu — tabur kompos (E) untuk menyelamatkannya.';
    const err = waterBed(bed, state);
    if (!err) {
      state.audio?.play('water');
      spawnDrops(state, bed);
    }
    return err;
  }
  if (tool.startsWith('seed:')) {
    const err = plantSeed(bed, tool.slice(5), state);
    if (!err) state.audio?.play('plant');
    return err;
  }
  if (tool === 'hoe') {
    if (bed.crop) return 'Petak sudah ditanami — cangkul hanya untuk tanah kosong.';
    bed.fertility = Math.min(100, bed.fertility + 10);
    bed.moisture = Math.max(bed.moisture, 40);
    state.audio?.play('dig');
    return 'Tanah digemburkan (subur +10).';
  }
  if (tool === 'compost') {
    const msg = applyCompost(bed, state);
    if (!msg.startsWith('Kompos habis')) state.audio?.play('compost');
    return msg;
  }
  return null;
}

// Tetesan air saat menyiram — partikel untuk render.
export function spawnDrops(state, bed) {
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      kind: 'drop', x: bed.cx + (Math.random() - 0.5) * 90, y: bed.cy - 70,
      vy: 180 + Math.random() * 80, life: 0.5, max: 0.5,
    });
  }
}

// Isi ulang gembor di sumur (gratis, 1 klik).
export function refillCan(state) {
  if (state.can.water >= state.can.max) return 'Gembor sudah penuh.';
  state.can.water = state.can.max;
  state.audio?.play('refill');
  return 'Gembor diisi penuh di sumur (' + state.can.max + '/' + state.can.max + ').';
}

export function cycleSeed(state, dir = 1) {
  const i = CROP_KEYS.indexOf(state.selectedSeed);
  const next = CROP_KEYS[(i + dir + CROP_KEYS.length) % CROP_KEYS.length];
  state.selectedSeed = next;
  state.tool = 'seed:' + next;
}
