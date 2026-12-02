// tools.js — alat pekebun & aksi kontekstual saat petak diklik.
//
// Alat: gembor (siram), cangkul (kompos / bersihkan layu), tangan (tanam).
// Klik petak selalu melakukan hal yang paling masuk akal saat itu:
//   gulma → cabut | ulat → usir | layu → bersihkan | kosong → tanam benih
//   terpilih | siap panen → panen | bertanaman → siram (bila gembor aktif).
// Jadi game sepenuhnya bisa dimainkan hanya dengan mouse.

import { cropById, stageOf } from './crops.js';
import { chaseBug, clearDead, harvestBed, plantSeed, pullWeed, spreadCompost, waterBed } from './garden.js';
import { ripeBed } from './pests.js';

export const TOOLS = [
  { id: 'can',  name: 'Gembor',  key: 'Q', hint: 'siram tanaman' },
  { id: 'hoe',  name: 'Cangkul', key: 'E', hint: 'kompos / bersihkan' },
  { id: 'hand', name: 'Tangan',  key: 'R', hint: 'tanam & panen' },
];

export function toolById(id) {
  return TOOLS.find((t) => t.id === id) || TOOLS[0];
}

// Satu klik pada petak. Mengembalikan { msg, sound } untuk HUD + audio.
export function actOnBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed) return { msg: null, sound: null };
  let msg = null;
  let sound = null;

  if (bed.weed) {
    msg = pullWeed(state, bedIndex);
    sound = 'pick';
  } else if (bed.bug) {
    msg = chaseBug(state, bedIndex);
    sound = 'chase';
  } else if (bed.wilted) {
    msg = state.tool === 'hoe' ? clearDead(state, bedIndex) : spreadCompost(state, bedIndex);
    sound = 'pick';
  } else if (!bed.crop) {
    msg = plantSeed(state, bedIndex, state.picked);
    sound = msg ? 'plant' : 'deny';
    if (!msg) msg = 'Tidak ada benih ' + cropById(state.picked).name + ' — beli di Toko (B)';
  } else if (ripeBed(bed)) {
    msg = harvestBed(state, bedIndex);
    sound = 'pick';
  } else if (state.tool === 'hoe') {
    msg = spreadCompost(state, bedIndex);
    sound = 'pick';
  } else {
    msg = waterBed(state, bedIndex);
    sound = msg ? 'water' : 'deny';
    if (!msg) msg = 'Gembor kosong — isi di sumur';
  }

  if (msg) pushLog(state, msg);
  return { msg, sound };
}

export function pushLog(state, msg) {
  state.log.unshift(msg);
  if (state.log.length > 5) state.log.length = 5;
}

export function stageNameOf(bed) {
  if (!bed || !bed.crop) return 'Kosong';
  const crop = cropById(bed.crop);
  if (bed.wilted) return 'Layu';
  const names = ['Benih', 'Kecambah', 'Muda', 'Berbunga', 'Siap panen'];
  return names[stageOf(crop, bed.age)];
}
