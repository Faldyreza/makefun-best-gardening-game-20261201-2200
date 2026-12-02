// gear.js — alat di tangan pekebun dan aksi klik kontekstual di petak.
// Satu klik = satu aksi yang jelas: tanam, siram, panen, cabut, usir, atau kompos.

import { plantSeed, waterPlot, harvestPlot, compostPlot, weedPlot, scarePlot } from './plots.js';
import { CROP_MAP, stageOf } from './plants.js';

export const TOOLS = {
  can: { key: 'Q', label: 'Gembor', hint: 'Klik petak untuk menyiram' },
  hoe: { key: 'E', label: 'Cangkul', hint: 'Klik gulma untuk mencabut' },
  compost: { key: 'C', label: 'Kompos', hint: 'Klik petak untuk memulihkan tanah' },
};

/** Isi ulang gembor di sumur (gratis). */
export function refillCan(G) {
  G.canWater = G.canCap;
  return 'Gembor diisi penuh di sumur.';
}

/**
 * Klik pada petak: aksi tergantung alat aktif dan keadaan petak.
 * Panen selalu didahulukan bila tanaman sudah siap, apa pun alatnya.
 */
export function clickPlot(G, i) {
  const p = G.plots[i];
  if (p.pest) return scarePlot(G, i);
  if (p.crop) {
    const crop = CROP_MAP[p.crop];
    if (stageOf(crop, p.pts) >= 4) return harvestPlot(G, i);
    if (p.wilted) return waterPlot(G, i);
    if (G.tool === 'compost') return compostPlot(G, i);
    if (G.tool === 'can') return waterPlot(G, i);
    if (G.tool === 'hoe') return 'Tanaman ini sedang tumbuh — siram dengan gembor.';
    return waterPlot(G, i);
  }
  if (p.weed) return weedPlot(G, i);
  if (G.tool === 'compost') return compostPlot(G, i);
  if (G.tool === 'hoe') return 'Petak kosong — pilih benih untuk menanam.';
  if (G.tool && G.tool.startsWith('seed:')) {
    return plantSeed(G, i, G.tool.slice(5));
  }
  return 'Pilih benih (tombol 1–6) untuk menanam di petak kosong.';
}
