// boot.js — keadaan awal, jam permainan, tidur, festival, HUD, dan autoplay.
// Satu-satunya modul yang menyentuh DOM; modul lain hanya mengubah state.

import { newPlots, tickDay, healthyPlots, plantSeed, waterPlot, harvestPlot, weedPlot, scarePlot, compostPlot } from './plots.js';
import { spawnDaily } from './creatures.js';
import { buySeed, sellHarvest, harvestValue, buyCompost, buyBigCan, buyFence } from './trade.js';
import { CROPS, CROP_MAP, stageOf } from './plants.js';
import {
  SEASONS,
  seasonOf,
  dayInSeason,
  weatherFor,
  marketFor,
  clockLabel,
  seasonLabel,
  FESTIVAL_DAY,
  YEAR_DAYS,
} from './weather.js';
import { drawGarden, CANVAS_W, CANVAS_H } from './paint.js';
import { bindInput } from './keys.js';
import { applyShot } from './frames.js';
import { sfx } from './sound.js';
import { refillCan } from './gear.js';

const DAY_MINUTES = 720; // 06:00–18:00
const DAY_SECONDS = 90; // satu hari = 90 detik waktu nyata

/** Keadaan awal permainan baru. */
export function createState() {
  return {
    day: 1,
    minutes: 360,
    speed: 1,
    paused: false,
    coins: 40,
    seeds: { selada: 3, wortel: 2, stroberi: 1, tomat: 0, labu: 0, bunga: 0 },
    harvest: {},
    compost: 1,
    canCap: 10,
    canWater: 10,
    fence: false,
    plots: newPlots(),
    weather: weatherFor(1),
    market: marketFor(1),
    tool: 'can',
    selectedSeed: 'selada',
    focusPlot: 5,
    notice: 'Selamat pagi! Pilih benih (1–6), klik petak kosong untuk menanam.',
    log: ['Hari 1 — Musim Semi. Tanam benih pertamamu!'],
    stats: {
      planted: 0,
      watered: 0,
      harvested: 0,
      sold: 0,
      earned: 0,
      spent: 0,
      weeded: 0,
      scared: 0,
      revived: 0,
      cropTypes: new Set(),
    },
    fx: { drops: [] },
    showShop: false,
    showMarket: false,
    showHelp: false,
    showFestival: false,
    showSummary: false,
    summary: null,
    festival: null,
    yearEnd: null,
    over: false,
  };
}

/** Skor festival: koin + nilai panen + petak sehat + bonus keragaman. */
export function scoreFestival(G) {
  const coins = G.coins;
  const harvestVal = harvestValue(G);
  const healthy = healthyPlots(G);
  const bonus = G.stats.cropTypes.size >= 4 ? 25 : 0;
  return { coins, harvestVal, healthy, bonus, score: coins + harvestVal + healthy * 5 + bonus };
}

function pushLog(G, msg) {
  G.log.unshift(msg);
  if (G.log.length > 6) G.log.length = 6;
}

/**
 * Logika satu malam berlalu (tanpa modal): tumbuh, cuaca baru, hama baru.
 * Mengembalikan ringkasan untuk layar ringkasan hari.
 */
export function advanceDay(G) {
  const sleptDay = G.day;
  const tick = tickDay(G);
  G.day += 1;
  G.minutes = 360;
  if (G.day > YEAR_DAYS) {
    G.day = YEAR_DAYS;
    G.over = true;
    return { sleptDay, tick, done: true };
  }
  G.weather = weatherFor(G.day);
  G.market = marketFor(G.day);
  spawnDaily(G);
  return { sleptDay, tick, done: false };
}

/** Tidur: akhiri hari, tampilkan ringkasan; festival di hari 21, akhir tahun di hari 28. */
export function sleep(G) {
  if (G.over) return;
  const res = advanceDay(G);
  sfx.sleep();
  if (res.sleptDay === FESTIVAL_DAY) {
    G.festival = scoreFestival(G);
    G.showFestival = true;
    sfx.festival();
    pushLog(G, `Festival Panen! Skor ${G.festival.score}.`);
  } else if (res.done || res.sleptDay === YEAR_DAYS) {
    const fest = G.festival || scoreFestival(G);
    G.yearEnd = {
      festivalScore: fest.score,
      coins: G.coins,
      harvested: G.stats.harvested,
      types: G.stats.cropTypes.size,
      finalScore: fest.score + Math.max(0, G.coins - fest.coins) + harvestValue(G),
    };
    G.over = true;
    G.showFestival = true;
    pushLog(G, `Tahun selesai — skor akhir ${G.yearEnd.finalScore}.`);
  } else {
    G.summary = {
      day: res.sleptDay,
      grew: res.tick.grew,
      wilted: res.tick.wiltedNow,
      eaten: res.tick.eaten,
      rained: res.tick.rained,
      weather: G.weather,
    };
    G.showSummary = true;
    pushLog(
      G,
      `Hari ${res.sleptDay} selesai: ${res.tick.grew} tanaman tumbuh` +
        (res.tick.wiltedNow ? `, ${res.tick.wiltedNow} layu` : '') +
        (res.tick.eaten ? `, ${res.tick.eaten} dimakan hama` : '') +
        '.',
    );
  }
  G.refreshHud();
}

// ---------------------------------------------------------------- HUD (DOM)

function el(id) {
  return document.getElementById(id);
}

function seedRows(G) {
  return CROPS.map((c, k) => {
    const n = G.seeds[c.id] || 0;
    const active = G.tool === `seed:${c.id}` ? ' class="active"' : '';
    return `<button data-seed="${c.id}"${active}>${k + 1} · ${c.name} ×${n} <span>benih ${c.seedPrice} · jual ${c.sellPrice}</span></button>`;
  }).join('');
}

function harvestRows(G) {
  const items = CROPS.filter((c) => (G.harvest[c.id] || 0) > 0);
  if (items.length === 0) return '<p class="empty">Belum ada panen — tanaman siap panen berkilau di kebun.</p>';
  return items
    .map((c) => `<div class="hrow"><span>${c.name} ×${G.harvest[c.id]}</span><button data-sell="${c.id}">Jual</button><button data-sellall="${c.id}">Jual semua</button></div>`)
    .join('');
}

function shopRows(G) {
  return CROPS.map((c) => {
    const fav = c.season === seasonOf(G.day) ? ' ★ musim ini' : '';
    return `<div class="srow"><span><b>${c.name}</b> — ${c.blurb}${fav}</span><span>${c.seedPrice} koin</span><button data-buy="${c.id}">Beli</button></div>`;
  }).join('') +
    `<div class="srow"><span><b>Kompos</b> — pulihkan tanah lelah</span><span>5 koin</span><button data-buy-compost="1">Beli</button></div>` +
    (G.canCap < 20
      ? `<div class="srow"><span><b>Gembor Besar</b> — kapasitas air 20</span><span>30 koin</span><button data-buy-can="1">Beli</button></div>`
      : '') +
    (!G.fence
      ? `<div class="srow"><span><b>Pagar</b> — gagak tidak berani datang</span><span>40 koin</span><button data-buy-fence="1">Beli</button></div>`
      : '');
}

function marketRows(G) {
  const items = CROPS.filter((c) => (G.harvest[c.id] || 0) > 0);
  if (items.length === 0) return '<p class="empty">Keranjang panen kosong — panen dulu, lalu jual di sini.</p>';
  return items
    .map((c) => {
      const each = Math.max(1, Math.round(c.sellPrice * G.market));
      return `<div class="srow"><span><b>${c.name}</b> ×${G.harvest[c.id]} @ ${each} koin</span><span>= ${each * G.harvest[c.id]} koin</span><button data-sellall="${c.id}">Jual semua</button></div>`;
    })
    .join('');
}

/** Gambar ulang seluruh HUD + modal dari state. */
export function refreshHud(G) {
  const season = SEASONS[seasonOf(G.day)];
  el('day-label').textContent = `Hari ${G.day}/28 · ${seasonLabel(G.day)}`;
  el('weather-label').textContent = `${G.weather === 'hujan' ? '🌧' : G.weather === 'berangin' ? '🍃' : G.weather === 'mendung' ? '☁' : '☀'} ${G.weather}`;
  el('clock-label').textContent = clockLabel(G.minutes);
  el('coins-label').textContent = `🪙 ${G.coins} koin`;
  el('can-label').textContent = `💧 Gembor ${G.canWater}/${G.canCap}`;
  const toolName =
    G.tool === 'can' ? 'Gembor (Q)' : G.tool === 'hoe' ? 'Cangkul (E)' : G.tool === 'compost' ? 'Kompos (C)' : `Benih ${CROP_MAP[G.tool.slice(5)].name}`;
  el('tool-label').textContent = `Alat: ${toolName}`;
  el('notice').textContent = G.notice || '';
  // Strip kalender 28 hari.
  const strip = el('cal-strip');
  strip.innerHTML = Array.from({ length: YEAR_DAYS }, (_, k) => {
    const d = k + 1;
    const s = SEASONS[seasonOf(d)];
    const cls = d === G.day ? 'today' : d < G.day ? 'past' : '';
    return `<span class="calday ${cls}" style="--sc:${s.leaf}" title="Hari ${d} · ${s.name}">${d}</span>`;
  }).join('');
  el('seed-list').innerHTML = seedRows(G);
  el('harvest-list').innerHTML = harvestRows(G);
  el('log-list').innerHTML = G.log.map((m) => `<li>${m}</li>`).join('');
  // Modal toko / pasar.
  el('shop-body').innerHTML = shopRows(G);
  el('market-body').innerHTML =
    `<p>Harga pasar hari ini ×${G.market.toFixed(2)} — panen saat harga naik!</p>` + marketRows(G);
  el('shop-modal').style.display = G.showShop ? 'flex' : 'none';
  el('market-modal').style.display = G.showMarket ? 'flex' : 'none';
  el('help-modal').style.display = G.showHelp ? 'flex' : 'none';
  // Ringkasan hari.
  el('summary-modal').style.display = G.showSummary ? 'flex' : 'none';
  if (G.showSummary && G.summary) {
    const s = G.summary;
    el('summary-body').innerHTML =
      `<p>Hari ${s.day} selesai. Cuaca besok: ${s.weather}.</p>` +
      `<p>🌱 ${s.grew} tanaman tumbuh · 🥀 ${s.wilted} layu · 🐛 ${s.eaten} dimakan hama${s.rained ? ' · 🌧 hujan menyiram semua petak' : ''}.</p>` +
      `<p>Koin: <b>${G.coins}</b> · Panen di keranjang: <b>${harvestValue(G)} koin</b>.</p>`;
  }
  // Festival / akhir tahun.
  el('festival-modal').style.display = G.showFestival ? 'flex' : 'none';
  if (G.showFestival) {
    if (G.yearEnd) {
      const y = G.yearEnd;
      el('festival-title').textContent = '❄ Akhir Tahun — Kebun Embun';
      el('festival-body').innerHTML =
        `<p>Setahun sudah berlalu. Festival Panen musim gugur memberimu skor <b>${y.festivalScore}</b>.</p>` +
        `<p>Koin akhir: <b>${y.coins}</b> · Total panen: <b>${y.harvested}</b> · Jenis tanaman: <b>${y.types}/6</b>.</p>` +
        `<p class="big">SKOR AKHIR: ${y.finalScore}</p>`;
    } else if (G.festival) {
      const f = G.festival;
      el('festival-title').textContent = '🎃 Festival Panen — Musim Gugur, Hari 21';
      el('festival-body').innerHTML =
        `<p>Desa merayakan panen musim gugur! Labu dan bunga matahari memenuhi kebun.</p>` +
        `<p>Koin: <b>${f.coins}</b> · Nilai panen: <b>${f.harvestVal}</b> · Petak sehat: <b>${f.healthy} × 5 = ${f.healthy * 5}</b> · Bonus 4+ jenis tanaman: <b>${f.bonus}</b></p>` +
        `<p class="big">SKOR FESTIVAL: ${f.score}</p>` +
        `<p>Musim dingin masih menanti — lanjutkan merawat kebun sampai hari 28.</p>`;
    }
  }
  // Tombol.
  el('btn-speed').textContent = G.speed === 2 ? '⏩ ×2' : '▶ ×1';
  el('btn-sleep').disabled = G.over;
}

// ---------------------------------------------------------------- autoplay (pengukur ekonomi 28 hari)

function bestSeedToPlant(G) {
  const season = seasonOf(G.day);
  const affordable = CROPS.filter((c) => (G.seeds[c.id] || 0) > 0);
  if (affordable.length === 0) return null;
  // Utamakan musim favorit, lalu rasio jual per poin tumbuh.
  affordable.sort((a, b) => {
    const fa = a.season === season ? 0 : 1;
    const fb = b.season === season ? 0 : 1;
    if (fa !== fb) return fa - fb;
    return b.sellPrice / b.need - a.sellPrice / a.need;
  });
  return affordable[0];
}

function restockSeeds(G) {
  // Beli benih termurah yang musimnya cocok selama koin cukup (sisakan 5 koin).
  const season = seasonOf(G.day);
  const order = [...CROPS].sort((a, b) => a.seedPrice - b.seedPrice);
  for (const c of order) {
    if (c.season !== season) continue;
    while (G.coins - c.seedPrice >= 5 && (G.seeds[c.id] || 0) < 4) {
      buySeed(G, c.id);
    }
  }
  // Sediakan kompos bila koin longgar.
  if (G.coins > 40 && (G.compost || 0) < 2) buyCompost(G);
}

/**
 * Mainkan N hari penuh dengan strategi tetap (tanam → siram → panen → jual → tidur),
 * memakai fungsi permainan yang sama dengan pemain manusia. Mengembalikan
 * catatan per hari untuk menilai apakah ekonomi terasa adil.
 */
export function autoplay(G, days) {
  const log = [];
  for (let d = 0; d < days && !G.over; d++) {
    const before = G.coins; // koin di awal hari, sebelum belanja benih
    const slept = G.day;
    const sleptWeather = G.weather;
    restockSeeds(G);
    // Bersihkan kebun dulu: cabut gulma, usir hama, pulihkan tanah lelah.
    for (let i = 0; i < G.plots.length; i++) {
      const p = G.plots[i];
      if (p.weed) weedPlot(G, i);
      if (p.pest) scarePlot(G, i);
      if (!p.crop && p.fertility < 0.7 && (G.compost || 0) > 0) compostPlot(G, i);
    }
    // Tanam di petak kosong.
    for (let i = 0; i < G.plots.length; i++) {
      const p = G.plots[i];
      if (p.crop || p.weed) continue;
      const pick = bestSeedToPlant(G);
      if (!pick) break;
      plantSeed(G, i, pick.id);
    }
    // Siram semua yang ditanam (isi gembor bila perlu).
    for (let i = 0; i < G.plots.length; i++) {
      const p = G.plots[i];
      if (!p.crop) continue;
      if (G.canWater <= 0) refillCan(G);
      waterPlot(G, i);
    }
    // Panen yang siap, lalu jual semua.
    for (let i = 0; i < G.plots.length; i++) {
      const p = G.plots[i];
      if (!p.crop) continue;
      if (stageOf(CROP_MAP[p.crop], p.pts) >= 4) harvestPlot(G, i);
    }
    for (const c of CROPS) {
      if ((G.harvest[c.id] || 0) > 0) sellHarvest(G, c.id, true);
    }
    const res = advanceDay(G);
    if (res.sleptDay === FESTIVAL_DAY) {
      G.festival = scoreFestival(G);
    }
    log.push({
      day: slept,
      season: SEASONS[seasonOf(slept)].short,
      weather: sleptWeather,
      coins: G.coins,
      coinsDelta: G.coins - before,
      planted: G.plots.filter((p) => p.crop).length,
      harvestedTotal: G.stats.harvested,
      grew: res.tick.grew,
      wilted: res.tick.wiltedNow,
      eaten: res.tick.eaten,
      festivalScore: G.festival ? G.festival.score : null,
    });
    if (res.done) break;
  }
  return log;
}

// ---------------------------------------------------------------- boot

export function start() {
  const G = createState();
  G.refreshHud = () => refreshHud(G);
  G.sleep = () => sleep(G);
  const canvas = el('game-canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  const els = { canvas, notice: el('notice') };
  bindInput(G, els);

  // Tombol-tombol HUD.
  el('btn-sleep').addEventListener('click', () => {
    G.showSummary = false;
    sleep(G);
  });
  el('btn-speed').addEventListener('click', () => {
    G.speed = G.speed === 1 ? 2 : 1;
    G.refreshHud();
  });
  el('btn-shop').addEventListener('click', () => {
    G.showShop = true;
    G.showMarket = false;
    G.refreshHud();
  });
  el('btn-market').addEventListener('click', () => {
    G.showMarket = true;
    G.showShop = false;
    G.refreshHud();
  });
  el('btn-help').addEventListener('click', () => {
    G.showHelp = true;
    G.refreshHud();
  });
  el('btn-well').addEventListener('click', () => {
    G.notice = refillCan(G);
    sfx.water();
    G.refreshHud();
  });
  // Delegasi klik untuk tombol dinamis (benih, jual, beli).
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const seed = t.dataset.seed;
    const sell = t.dataset.sell;
    const sellAll = t.dataset.sellall;
    const buy = t.dataset.buy;
    if (seed) {
      G.tool = `seed:${seed}`;
      G.selectedSeed = seed;
      G.notice = `Memegang benih ${CROP_MAP[seed].name} — klik petak kosong.`;
    } else if (sell) {
      const r = sellHarvest(G, sell, false);
      G.notice = r.msg;
      if (r.coins > 0) sfx.coin();
    } else if (sellAll) {
      const r = sellHarvest(G, sellAll, true);
      G.notice = r.msg;
      if (r.coins > 0) sfx.coin();
    } else if (buy) {
      G.notice = buySeed(G, buy);
      if (G.notice.startsWith('Membeli')) sfx.coin();
    } else if (t.dataset.buyCompost) {
      G.notice = buyCompost(G);
      if (G.notice.startsWith('Membeli')) sfx.coin();
    } else if (t.dataset.buyCan) {
      G.notice = buyBigCan(G);
      if (G.notice.startsWith('Gembor')) sfx.coin();
    } else if (t.dataset.buyFence) {
      G.notice = buyFence(G);
      if (G.notice.startsWith('Pagar')) sfx.coin();
    }
    G.refreshHud();
  });
  // Tutup modal.
  document.querySelectorAll('[data-close]').forEach((b) => {
    b.addEventListener('click', () => {
      G.showShop = false;
      G.showMarket = false;
      G.showHelp = false;
      G.showSummary = false;
      G.showFestival = false;
      G.refreshHud();
    });
  });

  // Mode screenshot deterministik (?shot=1..4).
  const params = new URLSearchParams(window.location.search);
  const shot = Number(params.get('shot') || 0);
  if (shot >= 1 && shot <= 4) {
    document.title = applyShot(G, shot);
    G.refreshHud();
  } else {
    G.refreshHud();
  }

  // Loop utama: jam berjalan, lalu gambar.
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(100, now - last);
    last = now;
    if (!G.paused && !G.over) {
      G.minutes += (dt / 1000) * (DAY_MINUTES / DAY_SECONDS) * G.speed;
      if (G.minutes >= 360 + DAY_MINUTES) G.minutes = 360 + DAY_MINUTES;
    }
    drawGarden(ctx, G, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Hook untuk playtest + pengukur ekonomi (dipakai script verifikasi).
  window.KEBUN = {
    state: G,
    advanceDay: () => advanceDay(G),
    autoplay: (days) => autoplay(G, days),
    scoreFestival: () => scoreFestival(G),
    sleep: () => sleep(G),
    refreshHud: () => refreshHud(G),
  };
  return G;
}

start();
