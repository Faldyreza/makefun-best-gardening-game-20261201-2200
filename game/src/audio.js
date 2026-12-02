// audio.js — suara prosedural via WebAudio: tetes air, petik, koin, usir.
// Tanpa file audio, tanpa network. AudioContext dibuat malas (lazy) saat
// interaksi pertama supaya tidak diblokir browser; semua bunyi dibungkus
// try/catch agar game tetap jalan di headless tanpa audio.

let ctx = null;

export function ensureAudio(muted) {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, vol, when) {
  const ac = ctx;
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol || 0.08, ac.currentTime + (when || 0));
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (when || 0) + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime + (when || 0));
    osc.stop(ac.currentTime + (when || 0) + dur + 0.02);
  } catch {
    // abaikan: suara tidak boleh mematikan game
  }
}

export function playSound(name, muted) {
  const ac = ensureAudio(muted);
  if (!ac) return;
  switch (name) {
    case 'water': // tetes air berurutan
      blip(620, 0.12, 'sine', 0.07, 0);
      blip(480, 0.12, 'sine', 0.06, 0.09);
      blip(380, 0.16, 'sine', 0.06, 0.18);
      break;
    case 'plant':
      blip(300, 0.1, 'triangle', 0.07, 0);
      blip(420, 0.12, 'triangle', 0.06, 0.08);
      break;
    case 'pick': // petik + koin kecil
      blip(520, 0.08, 'square', 0.04, 0);
      blip(780, 0.12, 'sine', 0.06, 0.07);
      break;
    case 'coin':
      blip(880, 0.09, 'sine', 0.07, 0);
      blip(1318, 0.16, 'sine', 0.06, 0.08);
      break;
    case 'chase':
      blip(240, 0.1, 'sawtooth', 0.04, 0);
      blip(180, 0.14, 'sawtooth', 0.04, 0.09);
      break;
    case 'deny':
      blip(160, 0.16, 'square', 0.05, 0);
      break;
    case 'sleep': // nada tidur turun
      blip(440, 0.2, 'sine', 0.05, 0);
      blip(330, 0.25, 'sine', 0.05, 0.18);
      break;
    case 'festival': // fanfare kecil
      blip(523, 0.14, 'triangle', 0.07, 0);
      blip(659, 0.14, 'triangle', 0.07, 0.13);
      blip(784, 0.22, 'triangle', 0.07, 0.26);
      break;
    default:
      break;
  }
}
