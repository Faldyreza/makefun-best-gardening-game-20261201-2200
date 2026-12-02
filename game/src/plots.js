// plots.js — 12 petak kebun: tanah, air, kesuburan, tumbuh, layu, panen.
// plots.js hanya mengubah state; gambarnya di paint.js, hama di creatures.js.

import { CROP_MAP, stageOf } from './plants.js';
import { WEATHERS } from './weather.js';

export const PLOT_COUNT = 12;
export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;

/** Satu petak kosong. */
export function emptyPlot() {
  return {
    crop: null, // id tanaman atau null
    pts: 0, // poin tumbuh terkumpul
    water: 0, // 0 kering, 1 lembap, 2 basah
    dry: 0, // hari berturut-turut tanpa air
    wilted: false,
    fertility: 1, // 1.0 penuh; turun 0.2 tiap panen
    weed: false,
    pest: null, // 'ulat' | 'gagak' | null
    picksLeft: 0, // sisa panen ulang (stroberi)
  };
}

export function newPlots() {
  return Array.from({ length: PLOT_COUNT }, () => emptyPlot());
}

/** Tanam benih di petak kosong. Mengembalikan pesan hasil atau null bila gagal. */
export function plantSeed(G, i, cropId) {
  const p = G.plots[i];
  const crop = CROP_MAP[cropId];
  if (!crop) return 'Benih tidak dikenal.';
  if (p.crop) return 'Petak sudah ditanami.';
  if (p.weed) return 'Cabut dulu gulmanya.';
  if ((G.seeds[cropId] || 0) <= 0) return `Tidak punya benih ${crop.name}. Beli di toko.`;
  G.seeds[cropId] -= 1;
  p.crop = cropId;
  p.pts = 0;
  p.dry = 0;
  p.wilted = false;
  p.picksLeft = crop.regrow ? 2 : 1;
  G.stats.planted += 1;
  return `Menanam ${crop.name}.`;
}

/** Siram petak: pakai 1 air gembor, tanah jadi basah. */
export function waterPlot(G, i) {
  const p = G.plots[i];
  if (G.canWater <= 0) return 'Gembor kosong — isi di sumur.';
  if (p.water >= 2) return 'Tanah sudah basah.';
  G.canWater -= 1;
  p.water = 2;
  p.dry = 0;
  if (p.wilted) {
    p.wilted = false;
    G.stats.revived += 1;
    return 'Tanaman layu terselamatkan!';
  }
  G.stats.watered += 1;
  return 'Menyiram petak.';
}

/** Panen petak yang sudah siap. Stroberi tumbuh lagi sekali. */
export function harvestPlot(G, i) {
  const p = G.plots[i];
  if (!p.crop) return 'Petak kosong.';
  const crop = CROP_MAP[p.crop];
  if (stageOf(crop, p.pts) < 4) return `${crop.name} belum siap panen.`;
  G.harvest[p.crop] = (G.harvest[p.crop] || 0) + 1;
  G.stats.harvested += 1;
  G.stats.cropTypes.add(p.crop);
  p.fertility = Math.max(0.4, p.fertility - 0.2);
  p.picksLeft -= 1;
  if (p.picksLeft > 0 && crop.regrow) {
    p.pts = Math.floor(crop.need * 0.5);
    return `${crop.name} dipanen — akan tumbuh lagi.`;
  }
  p.crop = null;
  p.pts = 0;
  return `Memanen ${crop.name}.`;
}

/** Tabur kompos: pulihkan kesuburan petak yang sudah dipanen. */
export function compostPlot(G, i) {
  const p = G.plots[i];
  if ((G.compost || 0) <= 0) return 'Tidak punya kompos. Beli di toko.';
  if (p.fertility >= 1) return 'Tanah petak ini sudah subur.';
  G.compost -= 1;
  p.fertility = 1;
  return 'Kompos ditabur, tanah pulih.';
}

/** Cabut gulma di petak kosong: gulma jadi 1 kompos. */
export function weedPlot(G, i) {
  const p = G.plots[i];
  if (!p.weed) return 'Tidak ada gulma di sini.';
  p.weed = false;
  G.compost = (G.compost || 0) + 1;
  G.stats.weeded += 1;
  return 'Gulma dicabut, jadi kompos.';
}

/** Usir hama dari petak. */
export function scarePlot(G, i) {
  const p = G.plots[i];
  if (!p.pest) return 'Tidak ada hama di sini.';
  const name = p.pest === 'ulat' ? 'Ulat' : 'Gagak';
  p.pest = null;
  G.stats.scared += 1;
  return `${name} diusir!`;
}

/**
 * Satu malam berlalu: tanaman tumbuh menurut air + musim, tanah mengering,
 * hujan menyiram semua petak, hama yang dibiarkan merusak tanaman.
 * Mengembalikan ringkasan {grew, wiltedNow, eaten} untuk layar ringkasan hari.
 */
export function tickDay(G) {
  const season = Math.floor((G.day - 1) / 7);
  const weather = WEATHERS[G.weather];
  const out = { grew: 0, wiltedNow: 0, eaten: 0, rained: weather.rain };
  for (const p of G.plots) {
    if (!p.crop) {
      if (weather.rain) p.water = 2;
      continue;
    }
    const crop = CROP_MAP[p.crop];
    if (weather.rain) {
      p.water = 2;
      p.dry = 0;
    }
    if (p.pest === 'ulat') {
      // Ulat yang dibiarkan semalaman memakan daun: kehilangan separuh progres.
      p.pts = Math.max(0, p.pts - Math.ceil(crop.need / 2));
      out.eaten += 1;
      p.pest = null;
    } else if (p.pest === 'gagak' && stageOf(crop, p.pts) >= 4) {
      // Gagak mencuri buah yang sudah matang.
      p.crop = null;
      p.pts = 0;
      p.pest = null;
      out.eaten += 1;
      continue;
    } else {
      p.pest = null;
    }
    if (p.water > 0) {
      // Musim favorit tumbuh 2x, musim tetangga normal, musim berlawanan setengah.
      const diff = Math.abs(crop.season - season);
      const dist = Math.min(diff, 4 - diff);
      const gain = dist === 0 ? 2 : dist === 1 ? 1 : 0.5;
      p.pts = Math.min(crop.need, p.pts + gain * p.fertility);
      p.water -= 1;
      p.dry = 0;
      out.grew += 1;
    } else {
      p.dry += 1;
      if (p.dry >= 2 && !p.wilted) {
        p.wilted = true;
        out.wiltedNow += 1;
      }
    }
  }
  return out;
}

/** Jumlah petak sehat (ada tanaman, tidak layu) untuk skor festival. */
export function healthyPlots(G) {
  return G.plots.filter((p) => p.crop && !p.wilted).length;
}
