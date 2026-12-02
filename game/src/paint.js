// paint.js — semua gambar kanvas: langit musim, petak tanah, tanaman per tahap,
// pekebun memegang gembor, sumur, cuaca (hujan/daun gugur), dan animasi tetesan.
// Tidak ada aset luar: semua digambar prosedural dengan canvas 2D.

import { CROP_MAP, STAGE_NAMES, stageOf } from './plants.js';
import { SEASONS, seasonOf, WEATHERS, mulberry32 } from './weather.js';
import { PLOT_COLS, PLOT_ROWS } from './plots.js';

export const CANVAS_W = 880;
export const CANVAS_H = 600;

// Tata letak petak di kanvas (grid berakhir y=480; strip bawah y=490..590 untuk sumur + pekebun).
const GRID_X = 70;
const GRID_Y = 100;
const CELL_W = 180;
const CELL_H = 120;
const GAP_X = 12;
const GAP_Y = 10;

/** Kotak petak ke-i di kanvas. */
export function plotRect(i) {
  const col = i % PLOT_COLS;
  const row = Math.floor(i / PLOT_COLS);
  return {
    x: GRID_X + col * (CELL_W + GAP_X),
    y: GRID_Y + row * (CELL_H + GAP_Y),
    w: CELL_W,
    h: CELL_H,
  };
}

/** Petak di koordinat kanvas (x, y), atau -1 bila tidak ada. */
export function plotAt(x, y) {
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Gambar satu tanaman menurut tahapnya. */
function drawPlant(ctx, crop, stage, cx, baseY, wilted, glow) {
  const s = stage;
  if (glow) {
    ctx.save();
    ctx.shadowColor = '#ffe66d';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(cx, baseY - 46, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = wilted ? '#8a7a4a' : '#3f7d2c';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (s >= 1) {
    // Batang.
    const top = baseY - (s >= 2 ? 34 : 16);
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(cx, top);
    ctx.stroke();
    // Daun.
    ctx.fillStyle = wilted ? '#a89a5e' : crop.dark;
    ctx.beginPath();
    ctx.ellipse(cx - 12, baseY - 12, 12, 6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 12, baseY - 18, 12, 6, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s === 0) {
    // Benih: tiga titik terang di tanah.
    ctx.fillStyle = '#e8d5a3';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(cx + dx, baseY - 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (s >= 3) {
    // Bunga di ujung batang.
    const fy = baseY - (s >= 4 ? 44 : 38);
    ctx.fillStyle = crop.id === 'bunga' ? '#ffd60a' : '#ffffff';
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 9, fy + Math.sin(a) * 9, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.id === 'bunga' ? '#7a4a00' : '#ffd60a';
    ctx.beginPath();
    ctx.arc(cx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  if (s >= 4) {
    // Buah/sayur siap panen.
    ctx.fillStyle = crop.color;
    if (crop.id === 'labu') {
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 14, 26, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = crop.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - 32);
      ctx.lineTo(cx, baseY - 38);
      ctx.stroke();
    } else if (crop.id === 'wortel') {
      ctx.beginPath();
      ctx.moveTo(cx - 10, baseY - 26);
      ctx.lineTo(cx + 10, baseY - 26);
      ctx.lineTo(cx, baseY - 6);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'bunga') {
      ctx.beginPath();
      ctx.arc(cx, baseY - 52, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a00';
      ctx.beginPath();
      ctx.arc(cx, baseY - 52, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      for (const dx of [-12, 10]) {
        ctx.beginPath();
        ctx.arc(cx + dx, baseY - 22, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

/** Gambar pekebun dengan gembor di tangan, berdiri di samping petak target. */
function drawGardener(ctx, x, y, holdingCan) {
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(x, y + 34, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Badan (baju hijau embun).
  ctx.fillStyle = '#2f7d4f';
  roundRect(ctx, x - 14, y - 6, 28, 34, 9);
  ctx.fill();
  // Kepala + topi jerami.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(x, y - 24, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(x, y - 26, 9, Math.PI, 0);
  ctx.fill();
  // Lengan memegang gembor.
  ctx.strokeStyle = '#2f7d4f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 10, y + 4);
  ctx.lineTo(x + 24, y + 12);
  ctx.stroke();
  if (holdingCan) {
    // Gembor biru dengan moncong.
    ctx.fillStyle = '#3a86ff';
    roundRect(ctx, x + 20, y + 2, 22, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#2f6fd0';
    ctx.beginPath();
    ctx.moveTo(x + 42, y + 8);
    ctx.lineTo(x + 56, y + 16);
    ctx.lineTo(x + 56, y + 20);
    ctx.lineTo(x + 42, y + 14);
    ctx.closePath();
    ctx.fill();
  }
}

/** Gambar utama: seluruh kebun untuk state G pada waktu animasi t (ms). */
export function drawGarden(ctx, G, t) {
  const season = SEASONS[seasonOf(G.day)];
  const weather = WEATHERS[G.weather];
  // Langit.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.55, '#fdf6e3');
  sky.addColorStop(1, season.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Matahari / bulan menurut jam.
  const sunX = 90 + ((G.minutes - 360) / 720) * 700;
  const sunY = 62 - Math.sin(((G.minutes - 360) / 720) * Math.PI) * 26;
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,10,0.5)';
  ctx.lineWidth = 4;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 32, sunY + Math.sin(a) * 32);
    ctx.lineTo(sunX + Math.cos(a) * 40, sunY + Math.sin(a) * 40);
    ctx.stroke();
  }
  // Tanah kebun.
  ctx.fillStyle = season.ground;
  roundRect(ctx, 40, 80, CANVAS_W - 80, 500, 18);
  ctx.fill();
  // Pagar bila sudah dibeli.
  if (G.fence) {
    ctx.strokeStyle = '#8b5e34';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(48, 96);
    ctx.lineTo(CANVAS_W - 48, 96);
    ctx.stroke();
    for (let x = 60; x < CANVAS_W - 48; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 88);
      ctx.lineTo(x, 104);
      ctx.stroke();
    }
  }
  // Sumur di strip bawah kebun (di bawah grid, tidak tertutup petak).
  ctx.fillStyle = '#9c6644';
  ctx.fillRect(52, 512, 64, 36);
  ctx.fillStyle = '#5b8dbf';
  ctx.beginPath();
  ctx.ellipse(84, 514, 32, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7f4f24';
  ctx.fillRect(48, 498, 8, 22);
  ctx.fillRect(112, 498, 8, 22);
  ctx.fillStyle = '#b08968';
  ctx.beginPath();
  ctx.moveTo(44, 500);
  ctx.lineTo(124, 500);
  ctx.lineTo(84, 482);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5b3a1e';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUMUR (isi gembor)', 84, 566);
  // Petak-petak.
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) {
    const p = G.plots[i];
    const r = plotRect(i);
    const soil = p.water === 2 ? '#4a2f18' : p.water === 1 ? '#6b4423' : '#8a5a33';
    ctx.fillStyle = soil;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    // Garis alur tanah.
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.lineWidth = 2;
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (k * r.h) / 4);
      ctx.lineTo(r.x + r.w - 10, r.y + (k * r.h) / 4);
      ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 18;
    if (p.crop) {
      const crop = CROP_MAP[p.crop];
      const stage = stageOf(crop, p.pts);
      drawPlant(ctx, crop, stage, cx, baseY, p.wilted, stage === 4);
      ctx.fillStyle = p.wilted ? '#ffb703' : 'rgba(255,255,255,0.85)';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        p.wilted ? `${crop.name} LAYU` : `${crop.name} · ${STAGE_NAMES[stage]}`,
        cx,
        r.y + 16,
      );
    } else if (p.weed) {
      ctx.fillStyle = '#6a994e';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🌿 Gulma — klik cabut', cx, r.y + 22);
      for (const dx of [-30, 0, 30]) {
        ctx.strokeStyle = '#386641';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx + dx, baseY);
        ctx.lineTo(cx + dx - 6, baseY - 26);
        ctx.moveTo(cx + dx, baseY);
        ctx.lineTo(cx + dx + 6, baseY - 24);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Petak kosong', cx, r.y + 20);
    }
    // Hama.
    if (p.pest === 'ulat') {
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐛', r.x + 26, r.y + 40);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('ULAT! klik usir', cx, r.y + r.h - 6);
    } else if (p.pest === 'gagak') {
      ctx.font = '28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🐦‍⬛', r.x + 26, r.y + 40);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('GAGAK! klik usir', cx, r.y + r.h - 6);
    }
    // Kesuburan rendah.
    if (p.fertility < 0.7 && p.crop) {
      ctx.fillStyle = '#ffe66d';
      ctx.font = 'bold 11px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('tanah lelah — kompos?', r.x + r.w - 8, r.y + r.h - 6);
    }
  }
  // Pekebun berdiri di strip bawah kebun, sejajar kolom petak aktif (tidak menutupi tanaman).
  const anchor = G.focusPlot >= 0 ? plotRect(G.focusPlot) : plotRect(5);
  const gardenerX = anchor.x + anchor.w / 2;
  const gardenerY = 545;
  drawGardener(ctx, gardenerX, gardenerY, G.tool === 'can');
  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PEKEBUN', gardenerX, gardenerY - 44);
  // Tetesan air (animasi siram).
  if (G.fx && G.fx.drops) {
    for (const d of G.fx.drops) {
      ctx.fillStyle = 'rgba(58,134,255,0.85)';
      ctx.beginPath();
      ctx.arc(d.x, d.y + ((t - d.born) / 14) % 46, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Cuaca: hujan atau daun gugur.
  const rnd = mulberry32(9000 + G.day * 31);
  if (weather.rain) {
    ctx.strokeStyle = 'rgba(120,160,220,0.7)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 40; k++) {
      const rx = rnd() * CANVAS_W;
      const ry = (rnd() * CANVAS_H + (t / 9 + k * 37)) % CANVAS_H;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 14);
      ctx.stroke();
    }
  } else if (season.id === 2) {
    // Daun gugur musim gugur.
    for (let k = 0; k < 14; k++) {
      const lx = (rnd() * CANVAS_W + (t / 60 + k * 53)) % CANVAS_W;
      const ly = (rnd() * CANVAS_H + (t / 90 + k * 29)) % CANVAS_H;
      ctx.fillStyle = k % 3 === 0 ? '#e07b39' : k % 3 === 1 ? '#ffd60a' : '#c96f00';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 6, 3, Math.sin(t / 300 + k) * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Label cuaca di kanvas.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${weather.icon} ${weather.label} · ${season.name}`, 52, GRID_Y - 6);
}
