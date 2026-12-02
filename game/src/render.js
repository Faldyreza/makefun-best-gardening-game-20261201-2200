// render.js — semua gambar KEBUN EMBUN digambar prosedural di canvas 2D:
// tanah, tanaman tiap tahap, pekebun memegang gembor, sumur, cuaca, HUD, modal.
import { CROPS, CROP_KEYS } from './crops.js';
import { SEASONS, seasonIndexOf, dayInSeason, WEATHERS, formatHour, TOTAL_DAYS } from './seasons.js';
import { BED_COLS, BED_ROWS } from './garden.js';
import { toolName, toolHint } from './tools.js';

export const W = 1280;
export const H = 720;
export const GARDEN_X = 48;
export const GARDEN_Y = 92;
export const BED_W = 196;
export const BED_H = 128;
export const BED_GAP = 14;

export function bedRect(i) {
  const col = i % BED_COLS;
  const row = Math.floor(i / BED_COLS);
  const x = GARDEN_X + col * (BED_W + BED_GAP);
  const y = GARDEN_Y + row * (BED_H + BED_GAP);
  return { x, y, w: BED_W, h: BED_H, cx: x + BED_W / 2, cy: y + BED_H / 2 };
}

export function bedAt(px, py) {
  for (let i = 0; i < BED_COLS * BED_ROWS; i++) {
    const r = bedRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function soilColor(moisture) {
  // Tanah kering coklat muda, basah coklat gelap.
  const t = moisture / 100;
  const r = Math.round(150 - 55 * t);
  const g = Math.round(104 - 38 * t);
  const b = Math.round(62 - 24 * t);
  return `rgb(${r},${g},${b})`;
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Satu tanaman, digambar sesuai crop + tahap. x,y = tengah petak, s = skala.
export function drawPlant(ctx, crop, stage, cx, cy, t) {
  const leaf = crop.leaf;
  const fruit = crop.fruit;
  ctx.save();
  ctx.translate(cx, cy);
  if (stage === 0) {
    // Benih: tiga titik di tanah.
    ctx.fillStyle = '#e8d9a8';
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.arc(dx, 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Kecambah: dua daun kecil.
    drawLeaf(ctx, -6, 8, 22, -0.5, leaf);
    drawLeaf(ctx, 6, 8, 22, 0.5, leaf);
    ctx.strokeStyle = '#3f7a33';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, 2);
    ctx.stroke();
  } else if (stage === 2) {
    // Muda: semak daun.
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.45;
      drawLeaf(ctx, Math.cos(a) * 10, 10 + Math.sin(a) * 8, 30, a + Math.PI / 2, leaf);
    }
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(0, 6, 12, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 3) {
    // Berbunga: daun + bunga warna crop.
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.4;
      drawLeaf(ctx, Math.cos(a) * 12, 12 + Math.sin(a) * 9, 32, a + Math.PI / 2, leaf);
    }
    for (const [fx, fy] of [[-14, -8], [12, -12], [0, -20]]) {
      ctx.fillStyle = '#fff';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * 5, fy + Math.sin(a) * 5, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 4) {
    drawFruit(ctx, crop, t);
  } else {
    // Layu: batang coklat terkulai.
    ctx.strokeStyle = '#8a6a3c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(-14, 0, -20, -8);
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(12, 2, 18, -6);
    ctx.stroke();
    ctx.fillStyle = '#a8874f';
    ctx.beginPath();
    ctx.ellipse(-20, -8, 9, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(18, -6, 9, 4, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFruit(ctx, crop, t) {
  const fruit = crop.fruit;
  const leaf = crop.leaf;
  const sway = Math.sin(t * 1.4) * 0.03;
  ctx.save();
  ctx.rotate(sway);
  if (crop.key === 'selada') {
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = leaf;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      drawLeaf(ctx, Math.cos(a) * 16, Math.sin(a) * 14 - 2, 20, a, leaf);
    }
    ctx.fillStyle = '#c9ec9e';
    ctx.beginPath();
    ctx.arc(0, -2, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.key === 'wortel') {
    for (let i = 0; i < 4; i++) drawLeaf(ctx, (i - 1.5) * 7, -14, 26, (i - 1.5) * 0.35, leaf);
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(12, -2);
    ctx.lineTo(0, 24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c96a22';
    ctx.lineWidth = 2;
    for (const yy of [4, 10, 16]) {
      ctx.beginPath();
      ctx.moveTo(-6 + yy * 0.2, yy);
      ctx.lineTo(6 - yy * 0.2, yy);
      ctx.stroke();
    }
  } else if (crop.key === 'tomat') {
    // Penyangga bambu + buah merah.
    ctx.strokeStyle = '#b08a4f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-16, 18);
    ctx.lineTo(-8, -26);
    ctx.moveTo(16, 18);
    ctx.lineTo(8, -26);
    ctx.moveTo(-12, -8);
    ctx.lineTo(12, -8);
    ctx.stroke();
    for (let i = 0; i < 5; i++) drawLeaf(ctx, (i - 2) * 9, 2, 26, (i - 2) * 0.3, leaf);
    for (const [fx, fy] of [[-12, -6], [10, -12], [0, 4], [-4, -18]]) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.arc(fx, fy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(fx - 2.5, fy - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.key === 'labu') {
    for (let i = 0; i < 4; i++) drawLeaf(ctx, (i - 1.5) * 12, -16, 28, (i - 1.5) * 0.3, leaf);
    ctx.fillStyle = fruit;
    ctx.beginPath();
    ctx.ellipse(0, 6, 34, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d67f14';
    ctx.lineWidth = 2;
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath();
      ctx.ellipse(dx, 6, 7, 22, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5d8a3c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(4, -26, 10, -26);
    ctx.stroke();
  } else if (crop.key === 'stroberi') {
    for (let i = 0; i < 5; i++) drawLeaf(ctx, (i - 2) * 9, 0, 26, (i - 2) * 0.3, leaf);
    for (const [fx, fy] of [[-14, 8], [12, 6], [0, 14], [-4, -4]]) {
      ctx.fillStyle = fruit;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 8);
      ctx.quadraticCurveTo(fx - 7, fy - 2, fx, fy - 6);
      ctx.quadraticCurveTo(fx + 7, fy - 2, fx, fy + 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(fx - 2, fy - 1, 1.2, 0, Math.PI * 2);
      ctx.arc(fx + 2, fy + 2, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.key === 'bunga') {
    ctx.strokeStyle = '#4d8a3f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, -22);
    ctx.stroke();
    drawLeaf(ctx, -8, -2, 26, -0.9, leaf);
    drawLeaf(ctx, 8, 4, 26, 0.9, leaf);
    ctx.fillStyle = fruit;
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 15, -28 + Math.sin(a) * 15, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(0, -28, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d3a18';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-5 + (i % 3) * 5, -31 + Math.floor(i / 3) * 6, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawBed(ctx, bed, i, state, t) {
  const r = bedRect(i);
  bed.cx = r.cx;
  bed.cy = r.cy;
  // Petak tanah + bingkai kayu.
  ctx.fillStyle = '#8a6a42';
  rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10);
  ctx.fill();
  ctx.fillStyle = soilColor(bed.moisture);
  rr(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Alur tanah.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let k = 1; k <= 3; k++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 10, r.y + (r.h / 4) * k);
    ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 4) * k);
    ctx.stroke();
  }
  // Indikator kelembapan: tetes biru bila kering.
  if (bed.moisture < 30 && bed.crop) {
    ctx.fillStyle = '#7fb8e8';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('💧', r.x + r.w - 26, r.y + 20);
  }
  if (bed.crop) {
    const crop = CROPS[bed.crop];
    drawPlant(ctx, crop, bed.stage, r.cx, r.cy + 6, t);
    // Label nama + tahap (nama pendek supaya muat di petak).
    const STAGE_SHORT = ['Benih', 'Kecambah', 'Muda', 'Berbunga', 'Panen', 'Layu'];
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    rr(ctx, r.x + 8, r.y + 8, r.w - 16, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#33511f';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name + ' · ' + STAGE_SHORT[bed.stage], r.x + 14, r.y + 22);
    // Bar kelembapan bawah petak.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(r.x + 10, r.y + r.h - 12, r.w - 20, 5);
    ctx.fillStyle = bed.moisture >= 30 ? '#5aa8e8' : '#e8a13c';
    ctx.fillRect(r.x + 10, r.y + r.h - 12, (r.w - 20) * (bed.moisture / 100), 5);
    // Kilau siap panen.
    if (bed.stage === 4) {
      const s = 0.6 + 0.4 * Math.sin(t * 4);
      ctx.strokeStyle = `rgba(255,235,120,${0.5 + 0.5 * s})`;
      ctx.lineWidth = 3;
      rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('petak kosong', r.cx, r.cy + 4);
  }
  // Hama di atas tanaman.
  if (bed.pest === 'ulat') {
    ctx.fillStyle = '#7ac74f';
    ctx.beginPath();
    ctx.arc(r.cx + 34, r.cy - 34, 9, 0, Math.PI * 2);
    ctx.arc(r.cx + 44, r.cy - 30, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(r.cx + 46, r.cy - 32, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ULAT! klik untuk usir', r.cx, r.y + r.h - 20);
  } else if (bed.pest === 'gulma') {
    ctx.strokeStyle = '#5da24a';
    ctx.lineWidth = 3;
    for (const dx of [-24, 0, 24]) {
      ctx.beginPath();
      ctx.moveTo(r.cx + dx, r.cy + 16);
      ctx.quadraticCurveTo(r.cx + dx - 8, r.cy - 6, r.cx + dx + 4, r.cy - 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GULMA! klik untuk cabut', r.cx, r.y + r.h - 20);
  } else if (bed.pest === 'gagak') {
    ctx.fillStyle = '#2b2b33';
    ctx.beginPath();
    ctx.ellipse(r.cx + 30, r.cy - 30, 16, 10, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(r.cx + 44, r.cy - 36);
    ctx.lineTo(r.cx + 56, r.cy - 32);
    ctx.lineTo(r.cx + 44, r.cy - 28);
    ctx.closePath();
    ctx.fillStyle = '#f2c14e';
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GAGAK! klik untuk usir', r.cx, r.y + r.h - 20);
  }
  // Hover: garis alat aktif.
  if (state.hoverBed === i) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawWell(ctx, state) {
  // Sumur di ruang kosong kanan-bawah kebun (di bawah pekebun, di atas bar bawah).
  const x = 915;
  const y = 560;
  ctx.fillStyle = '#9a9a92';
  ctx.beginPath();
  ctx.arc(x, y + 22, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f6d8e';
  ctx.beginPath();
  ctx.arc(x, y + 22, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - 7, y + 16, 8, 4, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Atap sumur.
  ctx.fillStyle = '#a5663a';
  ctx.beginPath();
  ctx.moveTo(x - 38, y - 6);
  ctx.lineTo(x, y - 34);
  ctx.lineTo(x + 38, y - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a4a28';
  ctx.fillRect(x - 34, y - 34, 4, 30);
  ctx.fillRect(x + 30, y - 34, 4, 30);
  ctx.fillStyle = '#33511f';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUMUR · klik: isi gembor', x, y + 56);
  if (state.hoverWell) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 8, 42, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGardener(ctx, state, t) {
  const x = 905;
  const y = 430;
  const bob = Math.sin(t * 2) * 1.5;
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath();
  ctx.ellipse(x, y + 52, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kaki + badan (baju hijau kebun).
  ctx.fillStyle = '#4a6b8a';
  ctx.fillRect(x - 12, y + 22, 9, 28);
  ctx.fillRect(x + 3, y + 22, 9, 28);
  ctx.fillStyle = '#5d8a4a';
  rr(ctx, x - 18, y - 12 + bob, 36, 36, 10);
  ctx.fill();
  // Celemek.
  ctx.fillStyle = '#e8d9a8';
  rr(ctx, x - 10, y + 2 + bob, 20, 20, 5);
  ctx.fill();
  // Kepala + topi jerami.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(x, y - 26 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 34 + bob, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 36 + bob, 11, Math.PI, 0);
  ctx.fill();
  // Lengan ke gembor (gembor di tangan, miring ke kebun).
  ctx.strokeStyle = '#5d8a4a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 10, y - 2 + bob);
  ctx.lineTo(x - 34, y + 6 + bob);
  ctx.stroke();
  // Gembor.
  ctx.save();
  ctx.translate(x - 44, y + 2 + bob);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#7a9ab0';
  rr(ctx, -16, -10, 30, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#5d7a90';
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.lineTo(30, -14);
  ctx.lineTo(32, -8);
  ctx.lineTo(14, 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d7a90';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-4, -10, 10, Math.PI, 0);
  ctx.stroke();
  // Air di dalam gembor terlihat dari level.
  const lvl = state.can.water / state.can.max;
  ctx.fillStyle = '#3f8fd2';
  ctx.fillRect(-13, 8 - 14 * lvl, 24, 14 * lvl);
  ctx.restore();
  // Tetesan saat menyiram.
  if (state.wateringAnim > 0) {
    ctx.fillStyle = '#5aa8e8';
    for (let i = 0; i < 5; i++) {
      const yy = y + 10 + ((t * 260 + i * 22) % 60);
      ctx.beginPath();
      ctx.arc(x - 16 - i * 3, yy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#33511f';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PEKEBUN', x, y + 66);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#5a6a4a';
  ctx.fillText('gembor di tangan', x, y + 80);
}

function drawTopBar(ctx, state) {
  const season = SEASONS[seasonIndexOf(state.day)];
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = season.color;
  rr(ctx, 12, 9, 250, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#22331a';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(season.name, 24, 26);
  ctx.font = '12px sans-serif';
  ctx.fillText('Hari ' + state.day + '/' + TOTAL_DAYS + ' · hari ke-' + dayInSeason(state.day) + ' dari 7', 24, 42);
  // Kalender mini: 28 kotak hari.
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const x = 280 + (d - 1) * 13;
    const sIdx = seasonIndexOf(d);
    ctx.fillStyle = d === state.day ? '#fff' : SEASONS[sIdx].color;
    ctx.fillRect(x, 18, 11, 22);
    if (d < state.day) {
      ctx.strokeStyle = 'rgba(0,0,0,0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 2, 20);
      ctx.lineTo(x + 9, 38);
      ctx.stroke();
    }
    if (d === TOTAL_DAYS) {
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(x + 5, 16, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '11px sans-serif';
  ctx.fillText('Festival Panen', 280 + 27 * 13 - 20, 54);
  // Jam + cuaca.
  const wx = 700;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🕕 ' + formatHour(state.hour), wx, 26);
  ctx.font = '12px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText(WEATHERS[state.weather].name + (state.weather === 'hujan' ? ' — tanah basah gratis' : ''), wx, 44);
  // Koin.
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(880, 29, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a6a1a';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K', 880, 34);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(state.coins), 902, 36);
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('koin', 902, 50);
  // Kecepatan + status kering.
  ctx.textAlign = 'right';
  ctx.fillStyle = state.speed === 2 ? '#ffd94d' : '#cfe8b8';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(state.speed === 2 ? '×2 cepat' : '×1 normal', 1268, 26);
  if (state.dryStreak >= 2) {
    ctx.fillStyle = '#ff9a7a';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('⚠ ' + state.dryStreak + ' hari tak disiram!', 1268, 44);
  } else {
    ctx.fillStyle = '#cfe8b8';
    ctx.font = '12px sans-serif';
    ctx.fillText('Alat: ' + toolName(state.tool), 1268, 44);
  }
  ctx.textAlign = 'left';
}

function drawSidePanel(ctx, state) {
  const x = 980;
  const y = 92;
  const w = 260;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  rr(ctx, x, y, w, 420, 12);
  ctx.fill();
  ctx.strokeStyle = '#b8c9a0';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, 420, 12);
  ctx.stroke();
  ctx.fillStyle = '#33511f';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('🌱 Benih (1–6)', x + 14, y + 26);
  let yy = y + 46;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const n = state.seeds[key] || 0;
    const sel = state.tool === 'seed:' + key;
    if (sel) {
      ctx.fillStyle = '#dcefb8';
      rr(ctx, x + 8, yy - 14, w - 16, 22, 6);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 22, yy - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33511f';
    ctx.font = (sel ? 'bold ' : '') + '13px sans-serif';
    ctx.fillText(crop.name + '  ×' + n, x + 36, yy);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7a6a3a';
    ctx.fillText(crop.seedPrice + ' koin', x + w - 14, yy);
    ctx.textAlign = 'left';
    yy += 24;
  }
  yy += 6;
  ctx.fillStyle = '#33511f';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('🧺 Panen (J = jual)', x + 14, yy);
  yy += 20;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const n = state.harvest[key] || 0;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(x + 22, yy - 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33511f';
    ctx.font = '13px sans-serif';
    ctx.fillText(crop.name + '  ×' + n, x + 36, yy);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7a6a3a';
    ctx.fillText((state.prices[key] ?? crop.sellPrice) + ' koin', x + w - 14, yy);
    ctx.textAlign = 'left';
    yy += 24;
  }
  // Gembor gauge.
  yy += 8;
  ctx.fillStyle = '#33511f';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('💧 Gembor ' + state.can.water + '/' + state.can.max, x + 14, yy);
  ctx.fillStyle = '#d8e8f0';
  rr(ctx, x + 14, yy + 8, w - 28, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#3f8fd2';
  rr(ctx, x + 14, yy + 8, (w - 28) * (state.can.water / state.can.max), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#5a6a4a';
  ctx.font = '11px sans-serif';
  ctx.fillText('Kompos ×' + state.compost + '  ·  Q gembor · E kompos', x + 14, yy + 36);
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(0, 640, W, 80);
  // Hint kontekstual.
  ctx.fillStyle = '#fff';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  const hint = state.message || toolHint(state.tool);
  ctx.fillText(hint, 16, 668);
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '12px sans-serif';
  ctx.fillText('Klik petak: tanam / siram / panen / usir hama · Klik sumur: isi gembor · 1–6 benih · Q gembor · E kompos · B toko · J pasar · T tidur', 16, 692);
  // Tombol (lebar cukup untuk teksnya).
  const buttons = [
    { label: 'Toko Benih [B]', id: 'shop', x: 850, w: 104 },
    { label: 'Pasar [J]', id: 'market', x: 964, w: 92 },
    { label: 'Tidur [T]', id: 'sleep', x: 1066, w: 88 },
    { label: state.speed === 2 ? '×1 [Spasi]' : '×2 [Spasi]', id: 'speed', x: 1164, w: 104 },
  ];
  for (const b of buttons) {
    ctx.fillStyle = '#f2c14e';
    rr(ctx, b.x, 652, b.w, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#4a3410';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, 674);
  }
  ctx.textAlign = 'left';
}

function drawWeatherFx(ctx, state, t) {
  if (state.weather === 'hujan') {
    ctx.strokeStyle = 'rgba(90,140,200,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) {
      const x = (i * 97 + t * 300) % W;
      const y = (i * 53 + t * 520) % H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 4, y + 14);
      ctx.stroke();
    }
  } else if (state.weather === 'berangin') {
    for (let i = 0; i < 16; i++) {
      const x = (i * 173 + t * 160) % (W + 60) - 30;
      const y = 90 + ((i * 67) % 420) + Math.sin(t * 2 + i) * 12;
      ctx.fillStyle = i % 3 === 0 ? '#e08a3c' : i % 3 === 1 ? '#c96a22' : '#f2c14e';
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (state.weather === 'mendung') {
    ctx.fillStyle = 'rgba(120,120,130,0.18)';
    for (let i = 0; i < 4; i++) {
      const x = 120 + i * 300 + Math.sin(t * 0.3 + i) * 20;
      ctx.beginPath();
      ctx.ellipse(x, 70 + (i % 2) * 26, 90, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Cerah: matahari di celah antara kebun dan panel kanan.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(925, 135, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.1;
      ctx.beginPath();
      ctx.moveTo(925 + Math.cos(a) * 30, 135 + Math.sin(a) * 30);
      ctx.lineTo(925 + Math.cos(a) * 39, 135 + Math.sin(a) * 39);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, state, dt) {
  // Tetesan statis mode screenshot (state.drops): tetap terlihat, bergoyang pelan.
  if (state.drops) {
    ctx.fillStyle = 'rgba(90,168,232,0.9)';
    state.drops.forEach((d, i) => {
      ctx.beginPath();
      ctx.arc(d.x, d.y + Math.sin(Date.now() / 300 + i) * 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    if (p.kind === 'drop') {
      p.y += p.vy * dt;
      ctx.fillStyle = 'rgba(90,168,232,0.85)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawModal(ctx, state) {
  if (state.shopOpen) return drawShop(ctx, state);
  if (state.marketOpen) return drawMarket(ctx, state);
  if (state.helpOpen) return drawHelp(ctx, state);
  if (state.summary) return drawSummary(ctx, state);
  if (state.festival) return drawFestival(ctx, state);
}

function modalShell(ctx, title, w, h) {
  const x = (W - w) / 2;
  const y = (H - h) / 2;
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff8e8';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#b8a06a';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.fillStyle = '#33511f';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(title, x + 22, y + 36);
  // Tombol tutup (X) — dicatat posisinya untuk klik.
  ctx.fillStyle = '#c94a3a';
  rr(ctx, x + w - 44, y + 12, 30, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✕', x + w - 29, y + 33);
  ctx.textAlign = 'left';
  return { x, y, w, h, close: { x: x + w - 44, y: y + 12, w: 30, h: 30 } };
}

function drawShop(ctx, state) {
  const m = modalShell(ctx, '🌻 Toko Benih — klik untuk membeli', 520, 430);
  let yy = m.y + 66;
  ctx.font = '13px sans-serif';
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(m.x + 36, yy - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33511f';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(crop.name + ' — ' + crop.desc, m.x + 54, yy);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#7a6a3a';
    ctx.fillText(crop.days + ' hari · musim ' + SEASONS[crop.season].short + ' (2×)', m.x + 54, yy + 16);
    ctx.textAlign = 'right';
    const afford = state.coins >= crop.seedPrice;
    ctx.fillStyle = afford ? '#2e7d32' : '#c94a3a';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(crop.seedPrice + ' koin', m.x + m.w - 24, yy);
    ctx.textAlign = 'left';
    yy += 44;
  }
  ctx.fillStyle = '#5a6a4a';
  ctx.font = '13px sans-serif';
  ctx.fillText('Koinmu: ' + state.coins + '  ·  B / Esc untuk menutup', m.x + 22, m.y + m.h - 20);
  state.modalRows = CROP_KEYS.map((key, i) => ({
    kind: 'shop', key, x: m.x + 16, y: m.y + 52 + i * 44, w: m.w - 32, h: 40,
  }));
  state.modalClose = m.close;
}

function drawMarket(ctx, state) {
  const m = modalShell(ctx, '🧺 Pasar Desa — harga hari ini', 520, 430);
  let yy = m.y + 66;
  for (const key of CROP_KEYS) {
    const crop = CROPS[key];
    const n = state.harvest[key] || 0;
    const price = state.prices[key] ?? crop.sellPrice;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(m.x + 36, yy - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#33511f';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(crop.name + '  ×' + n, m.x + 54, yy);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = price > crop.sellPrice ? '#2e7d32' : price < crop.sellPrice ? '#c94a3a' : '#7a6a3a';
    ctx.fillText('harga ' + price + ' koin' + (price > crop.sellPrice ? ' ▲ naik!' : price < crop.sellPrice ? ' ▼ turun' : ''), m.x + 54, yy + 16);
    ctx.textAlign = 'right';
    ctx.fillStyle = n > 0 ? '#2e7d32' : '#999';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(n > 0 ? 'Jual semua' : '—', m.x + m.w - 24, yy);
    ctx.textAlign = 'left';
    yy += 44;
  }
  ctx.fillStyle = '#5a6a4a';
  ctx.font = '13px sans-serif';
  ctx.fillText('Koinmu: ' + state.coins + '  ·  Harga berubah tiap hari  ·  J / Esc untuk menutup', m.x + 22, m.y + m.h - 20);
  state.modalRows = CROP_KEYS.map((key, i) => ({
    kind: 'market', key, x: m.x + 16, y: m.y + 52 + i * 44, w: m.w - 32, h: 40,
  }));
  state.modalClose = m.close;
}

function drawHelp(ctx, state) {
  const m = modalShell(ctx, '🌿 Cara Bermain — KEBUN EMBUN', 560, 470);
  const lines = [
    'Tanam benih (1–6), siram dengan gembor (Q), panen saat berkilau.',
    'Tanah yang kering memperlambat tumbuh; 2 hari kering = layu.',
    'Kompos (E) menyelamatkan tanaman layu dan menyuburkan tanah.',
    'Hujan menyiram semua petak gratis. Angin membawa hama.',
    'Ulat, gulma, dan gagak diusir dengan klik sebelum merusak.',
    'Beli benih di Toko (B), jual panen di Pasar (J) saat harga naik.',
    'Tiap tanaman punya musim favorit: tumbuh 2× di musimnya.',
    'Tidur (T) mengakhiri hari. 28 hari = Festival Panen (skor akhir).',
    'Gembor diisi ulang gratis di sumur. Stroberi panen 2×.',
    'Bunga Matahari tidak dimakan hama dan tahan musim dingin.',
  ];
  ctx.fillStyle = '#33511f';
  ctx.font = '14px sans-serif';
  let yy = m.y + 66;
  for (const line of lines) {
    ctx.fillText('•  ' + line, m.x + 24, yy);
    yy += 34;
  }
  ctx.fillStyle = '#5a6a4a';
  ctx.font = '13px sans-serif';
  ctx.fillText('H / Esc untuk menutup', m.x + 22, m.y + m.h - 20);
  state.modalRows = [];
  state.modalClose = m.close;
}

function drawSummary(ctx, state) {
  const s = state.summary;
  const m = modalShell(ctx, '🌙 Ringkasan Hari ke-' + s.day, 480, 380);
  ctx.fillStyle = '#33511f';
  ctx.font = '15px sans-serif';
  const lines = [
    'Tanaman tumbuh: ' + s.grew + ' petak',
    'Tanaman layu: ' + s.wilted,
    'Hama memakan: ' + s.eaten + ' tanaman',
    'Dipanen hari ini: ' + s.harvestedToday,
    'Koin: ' + state.coins + '  ·  Kompos: ' + state.compost,
    '',
    s.day >= 28 ? 'Besok: FESTIVAL PANEN!' : 'Besok: Hari ke-' + (s.day + 1) + ' — ' + SEASONS[seasonIndexOf(s.day + 1)].name + ', cuaca ' + WEATHERS[s.nextWeather].name,
  ];
  let yy = m.y + 70;
  for (const line of lines) {
    ctx.fillText(line, m.x + 24, yy);
    yy += 32;
  }
  ctx.fillStyle = '#2e7d32';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('Tekan T / klik untuk lanjut ke hari berikutnya', m.x + 24, m.y + m.h - 24);
  state.modalRows = [];
  state.modalClose = m.close;
}

function drawFestival(ctx, state) {
  const f = state.festival;
  const m = modalShell(ctx, '🎉 FESTIVAL PANEN — Hari ke-28!', 520, 420);
  ctx.fillStyle = '#33511f';
  ctx.font = '15px sans-serif';
  const lines = [
    'Koin akhir: ' + f.coins,
    'Nilai panen tersimpan: ' + f.harvestValue + ' koin',
    'Petak sehat: ' + f.healthy + ' × 5 = ' + f.healthy * 5,
    'Total dipanen setahun: ' + f.totalHarvested,
    'Total koin dihasilkan: ' + f.totalEarned,
    '',
    'SKOR AKHIR: ' + f.score,
  ];
  let yy = m.y + 70;
  for (const line of lines) {
    ctx.font = line.startsWith('SKOR') ? 'bold 20px sans-serif' : '15px sans-serif';
    ctx.fillStyle = line.startsWith('SKOR') ? '#b8860b' : '#33511f';
    ctx.fillText(line, m.x + 24, yy);
    yy += 34;
  }
  ctx.fillStyle = '#5a6a4a';
  ctx.font = '13px sans-serif';
  ctx.fillText('Terima kasih sudah merawat KEBUN EMBUN setahun penuh! (R = main lagi)', m.x + 24, m.y + m.h - 24);
  state.modalRows = [];
  state.modalClose = m.close;
}

function drawMenu(ctx, state, t) {
  ctx.fillStyle = '#2e4a22';
  ctx.fillRect(0, 0, W, H);
  // Kebun mini di latar menu: deret tanaman.
  for (let i = 0; i < 8; i++) {
    const keys = CROP_KEYS;
    const crop = CROPS[keys[i % keys.length]];
    drawPlant(ctx, crop, 4, 90 + i * 150, 560, t);
  }
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('KEBUN EMBUN', W / 2, 190);
  ctx.font = '22px sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('Rawat kebunmu melewati 4 musim — tanam, siram, panen, rayakan!', W / 2, 240);
  ctx.font = '16px sans-serif';
  ctx.fillText('12 petak · 6 tanaman · cuaca & hama · toko benih · pasar harian · Festival Panen hari ke-28', W / 2, 280);
  const pulse = 0.7 + 0.3 * Math.sin(t * 3);
  ctx.fillStyle = `rgba(242,193,78,${pulse})`;
  rr(ctx, W / 2 - 130, 330, 260, 56, 12);
  ctx.fill();
  ctx.fillStyle = '#4a3410';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  MULAI BERKEBUN', W / 2, 366);
  ctx.fillStyle = '#cfe8b8';
  ctx.font = '14px sans-serif';
  ctx.fillText('Mouse + keyboard · 1–6 benih · Q gembor · T tidur · H bantuan', W / 2, 440);
  ctx.textAlign = 'left';
}

export function render(ctx, state, dt, t) {
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'menu') {
    drawMenu(ctx, state, t);
    return;
  }
  const season = SEASONS[seasonIndexOf(state.day)];
  // Langit + tanah latar.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 58, W, 582);
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 84, W, 556);
  // Pagar kebun.
  ctx.fillStyle = '#a08050';
  for (let x = 40; x < 880; x += 42) ctx.fillRect(x, 500, 8, 22);
  ctx.fillRect(40, 506, 840, 6);
  drawWeatherFx(ctx, state, t);
  // Petak.
  for (let i = 0; i < state.beds.length; i++) drawBed(ctx, state.beds[i], i, state, t);
  drawWell(ctx, state);
  drawGardener(ctx, state, t);
  drawParticles(ctx, state, dt);
  drawSidePanel(ctx, state);
  drawTopBar(ctx, state);
  drawBottomBar(ctx, state);
  if (state.screen === 'festival' || state.summary || state.shopOpen || state.marketOpen || state.helpOpen) {
    drawModal(ctx, state);
  }
}
