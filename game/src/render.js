// render.js — gambar kebun di canvas 880x520, 100% prosedural.
// Petak 4x3 sebagai hero; tanaman digambar berbeda di tiap tahap tumbuh;
// pekebun memegang gembor + sumur di strip bawah; hujan & daun gugur
// sebagai partikel. Tanpa aset luar, tanpa network.

import { cropById, stageOf } from './crops.js';
import { SEASONS, seasonOf } from './seasons.js';
import { ripeBed } from './pests.js';

export const CV_W = 880;
export const CV_H = 520;
const BED_W = 196;
const BED_H = 128;
const GAP_X = 12;
const GAP_Y = 14;
const ORG_X = 30;
const ORG_Y = 16;

export function bedRect(i) {
  const col = i % 4;
  const row = Math.floor(i / 4);
  return {
    x: ORG_X + col * (BED_W + GAP_X),
    y: ORG_Y + row * (BED_H + GAP_Y),
    w: BED_W,
    h: BED_H,
  };
}

export function bedAtPoint(x, y) {
  for (let i = 0; i < 12; i++) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export const WELL_RECT = { x: 700, y: 436, w: 150, h: 76 };

export function makeFx() {
  return { drops: [], leaves: [], rain: [] };
}

export function addSplash(fx, x, y) {
  for (let i = 0; i < 10; i++) {
    fx.drops.push({ x: x - 14 + Math.random() * 28, y, vy: 1 + Math.random() * 2, life: 22 + Math.random() * 10 });
  }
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

function drawPlant(ctx, crop, stage, cx, baseY, ripe, wilted) {
  ctx.save();
  ctx.translate(cx, baseY);
  if (wilted) {
    ctx.strokeStyle = '#8a6a3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14, -8, -22, 2);
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(12, -6, 20, 4);
    ctx.stroke();
    ctx.restore();
    return;
  }
  const s = stage;
  if (s === 0) {
    // benih: tiga titik terang di tanah
    ctx.fillStyle = '#f5e6c4';
    for (const dx of [-16, 0, 16]) {
      ctx.beginPath(); ctx.arc(dx, -4, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (s === 1) {
    // kecambah: dua daun kecil
    ctx.fillStyle = '#69b455';
    ctx.beginPath(); ctx.ellipse(-8, -8, 9, 5, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8, -8, 9, 5, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    // batang + daun
    const h = s === 2 ? 26 : s === 3 ? 38 : 44;
    ctx.strokeStyle = '#3e8e41';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h); ctx.stroke();
    ctx.fillStyle = '#4da34d';
    ctx.beginPath(); ctx.ellipse(-13, -h + 10, 13, 6, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, -h + 12, 13, 6, 0.6, 0, Math.PI * 2); ctx.fill();
    if (s >= 3) {
      // buah / bunga khas tiap tanaman
      ctx.fillStyle = crop.fruit;
      if (crop.id === 'bunga') {
        ctx.beginPath(); ctx.arc(0, -h - 8, 15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7a4a12';
        ctx.beginPath(); ctx.arc(0, -h - 8, 7, 0, Math.PI * 2); ctx.fill();
      } else if (crop.id === 'labu') {
        ctx.beginPath(); ctx.ellipse(0, -8, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c96a1e'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, -24); ctx.quadraticCurveTo(4, -30, 8, -32); ctx.stroke();
      } else if (crop.id === 'selada') {
        ctx.fillStyle = crop.color;
        ctx.beginPath(); ctx.arc(-10, -10, 12, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(10, -10, 12, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -16, 13, 0, Math.PI * 2); ctx.fill();
      } else {
        const spots = s === 4 ? 5 : 3;
        for (let k = 0; k < spots; k++) {
          const dx = [-18, -6, 8, 16, 0][k];
          const dy = -h - 4 + (k % 2) * 10;
          ctx.beginPath(); ctx.arc(dx, dy, s === 4 ? 8 : 6, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
  }
  if (ripe) {
    // kilau siap panen: cincin kuning berdenyut (pakai waktu untuk denyut)
    const pulse = 3 + Math.sin(Date.now() / 280) * 1.5;
    ctx.strokeStyle = '#ffd94a';
    ctx.lineWidth = pulse;
    ctx.beginPath(); ctx.arc(0, -22, 34, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawGardener(ctx, x, y, canWater, canCap) {
  ctx.save();
  ctx.translate(x, y);
  // bayangan
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(0, 2, 30, 7, 0, 0, Math.PI * 2); ctx.fill();
  // badan (rompi hijau) + kepala + topi jerami
  ctx.fillStyle = '#4a7c3a';
  roundRect(ctx, -13, -46, 26, 46, 8); ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath(); ctx.arc(0, -56, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.beginPath(); ctx.ellipse(0, -64, 19, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.fillRect(-9, -76, 18, 12);
  // lengan memegang gembor ke kanan
  ctx.strokeStyle = '#4a7c3a';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(10, -38); ctx.lineTo(26, -30); ctx.stroke();
  // gembor biru
  ctx.fillStyle = '#3f7fd0';
  roundRect(ctx, 24, -40, 26, 16, 5); ctx.fill();
  ctx.fillStyle = '#2f66ad';
  ctx.fillRect(48, -36, 12, 5); // moncong
  ctx.fillStyle = '#9ecfff';
  ctx.fillRect(26, -42, 22, 3); // pegangan
  // isi air gembor
  ctx.fillStyle = '#123';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('💧 ' + canWater + '/' + canCap, 24, -48);
  ctx.fillStyle = '#2c4a22';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PEKEBUN', 8, 18);
  ctx.restore();
}

function drawWell(ctx, r) {
  ctx.save();
  ctx.fillStyle = '#9a9a9a';
  ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h - 12, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5b7fa6';
  ctx.beginPath(); ctx.ellipse(r.x + r.w / 2, r.y + r.h - 14, 40, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(r.x + 18, r.y, 6, 44);
  ctx.fillRect(r.x + r.w - 24, r.y, 6, 44);
  ctx.fillStyle = '#b0492f';
  ctx.beginPath();
  ctx.moveTo(r.x + 6, r.y + 8); ctx.lineTo(r.x + r.w / 2, r.y - 14); ctx.lineTo(r.x + r.w - 6, r.y + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2c4a22';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUMUR · klik isi gembor', r.x + r.w / 2, r.y + r.h - 2);
  ctx.restore();
}

export function drawGarden(ctx, state, fx) {
  const season = SEASONS[seasonOf(state.day)];
  // langit rumput musim
  ctx.fillStyle = season.ground;
  ctx.fillRect(0, 0, CV_W, CV_H);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % CV_W;
    const gy = (i * 97) % CV_H;
    ctx.beginPath(); ctx.arc(gx, gy, 3, 0, Math.PI * 2); ctx.fill();
  }

  // petak
  state.beds.forEach((bed, i) => {
    const r = bedRect(i);
    const wetShade = bed.wet > 60 ? '#5d3f22' : bed.wet > 25 ? '#7a5230' : '#9c6f42';
    ctx.fillStyle = wetShade;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.stroke();
    // alur tanah
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    for (const fy of [r.y + 34, r.y + 66, r.y + 98]) {
      ctx.beginPath(); ctx.moveTo(r.x + 10, fy); ctx.lineTo(r.x + r.w - 10, fy); ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 26;
    if (bed.crop) {
      const crop = cropById(bed.crop);
      drawPlant(ctx, crop, stageOf(crop, bed.age), cx, baseY, ripeBed(bed), bed.wilted);
    }
    if (bed.weed) {
      ctx.fillStyle = '#3f7a2e';
      for (const dx of [-40, -12, 18, 44]) {
        ctx.beginPath();
        ctx.moveTo(cx + dx, baseY);
        ctx.lineTo(cx + dx - 6, baseY - 22);
        ctx.lineTo(cx + dx + 6, baseY - 22);
        ctx.closePath(); ctx.fill();
      }
    }
    if (bed.bug) {
      ctx.fillStyle = '#7ed957';
      ctx.beginPath(); ctx.arc(cx - 52, r.y + 26, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx - 40, r.y + 26, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(cx - 34, r.y + 24, 2, 0, Math.PI * 2); ctx.fill();
    }
    // label petak
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    const label = bed.crop
      ? cropById(bed.crop).name + (bed.wilted ? ' · LAYU' : ripeBed(bed) ? ' · PANEN!' : ' · ' + ['benih', 'kecambah', 'muda', 'berbunga'][stageOf(cropById(bed.crop), bed.age)])
      : bed.weed ? 'Gulma — klik cabut' : 'Kosong';
    ctx.fillText((i + 1) + '. ' + label, r.x + 10, r.y + 18);
    // meter kelembapan kecil
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(r.x + 10, r.y + r.h - 12, 60, 5);
    ctx.fillStyle = '#4db2ff';
    ctx.fillRect(r.x + 10, r.y + r.h - 12, 60 * (bed.wet / 100), 5);
    // kesuburan
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(r.x + 78, r.y + r.h - 12, 60, 5);
    ctx.fillStyle = '#c98a2e';
    ctx.fillRect(r.x + 78, r.y + r.h - 12, 60 * (bed.fert / 100), 5);
  });

  // strip bawah: pekebun + sumur
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(0, 432, CV_W, 88);
  drawGardener(ctx, 90, 496, state.canWater, state.canCap);
  drawWell(ctx, WELL_RECT);
  ctx.fillStyle = '#2c4a22';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.weather === 'hujan' ? '☔ Hujan menyiram semua petak gratis hari ini' : 'Klik petak: tanam · siram · panen · cabut · usir', 440, 508);

  // tetesan siram (transien)
  for (const d of fx.drops) {
    ctx.fillStyle = 'rgba(80,170,255,0.9)';
    ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  // hujan
  if (state.weather === 'hujan') {
    ctx.strokeStyle = 'rgba(160,200,255,0.7)';
    ctx.lineWidth = 2;
    for (let k = 0; k < 24; k++) {
      const rx = (k * 97 + Date.now() / 9) % CV_W;
      const ry = (k * 53 + Date.now() / 5) % CV_H;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12); ctx.stroke();
    }
  }
  // daun gugur di musim gugur
  if (seasonOf(state.day) === 2) {
    ctx.fillStyle = 'rgba(224,138,60,0.85)';
    for (let k = 0; k < 10; k++) {
      const lx = (k * 211 + Date.now() / 40) % CV_W;
      const ly = (k * 89 + Date.now() / 90) % CV_H;
      ctx.beginPath(); ctx.ellipse(lx, ly, 6, 3, 0.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function tickFx(fx) {
  for (const d of fx.drops) {
    d.y += d.vy;
    d.life--;
  }
  fx.drops = fx.drops.filter((d) => d.life > 0);
}
