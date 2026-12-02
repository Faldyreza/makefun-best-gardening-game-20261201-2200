// sound.js — bunyi prosedural via WebAudio: tetes air, petik, koin, burung.
// Tidak ada file suara; semua nada disintesis. Mute tersedia (tombol M).

let ctx = null;
let muted = false;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

/** Satu nada pendek: frekuensi, durasi detik, bentuk gelombang, volume. */
export function tone(freq, dur, type = 'sine', vol = 0.08) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    if (c.state === 'suspended') void c.resume();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch {
    // Audio tidak tersedia di lingkungan ini — game tetap jalan tanpa suara.
  }
}

export const sfx = {
  plant: () => tone(220, 0.12, 'triangle', 0.06),
  water: () => {
    tone(520, 0.1, 'sine', 0.05);
    setTimeout(() => tone(660, 0.1, 'sine', 0.05), 90);
  },
  harvest: () => {
    tone(880, 0.08, 'triangle', 0.07);
    setTimeout(() => tone(1174, 0.12, 'triangle', 0.07), 80);
  },
  coin: () => {
    tone(1318, 0.07, 'square', 0.04);
    setTimeout(() => tone(1760, 0.12, 'square', 0.04), 70);
  },
  scare: () => tone(180, 0.18, 'sawtooth', 0.05),
  sleep: () => {
    tone(392, 0.2, 'sine', 0.05);
    setTimeout(() => tone(330, 0.25, 'sine', 0.05), 180);
  },
  festival: () => {
    [523, 659, 784, 1046].forEach((f, k) => setTimeout(() => tone(f, 0.22, 'triangle', 0.07), k * 130));
  },
};
