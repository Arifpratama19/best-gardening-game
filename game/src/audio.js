// WebAudio synthesis only — no audio files. All sounds are made here.
let ctx = null;
let master = null;

export function audioInit() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  } catch (e) {
    ctx = null;
  }
}

export function audioResume() {
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type, vol, when, slideTo) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, vol, when, lowpass) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + (when || 0);
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const g = ctx.createGain();
  g.gain.value = vol || 0.15;
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.value = lowpass || 1200;
  src.connect(filt);
  filt.connect(g);
  g.connect(master);
  src.start(t0);
}

export const sfx = {
  plant() { tone(420, 0.12, 'triangle', 0.25, 0, 180); tone(660, 0.1, 'sine', 0.15, 0.05); },
  water() { noise(0.35, 0.18, 0, 900); noise(0.25, 0.1, 0.08, 600); },
  harvest() { tone(523, 0.12, 'sine', 0.22); tone(659, 0.12, 'sine', 0.22, 0.08); tone(784, 0.2, 'sine', 0.25, 0.16); },
  coin() { tone(988, 0.09, 'square', 0.12); tone(1319, 0.16, 'square', 0.12, 0.07); },
  error() { tone(160, 0.18, 'sawtooth', 0.12, 0, 110); },
  click() { tone(700, 0.05, 'triangle', 0.12); },
  shoo() { tone(900, 0.1, 'sine', 0.18, 0, 300); noise(0.12, 0.12, 0, 2500); },
  weed() { noise(0.18, 0.2, 0, 500); tone(220, 0.12, 'triangle', 0.15, 0.02, 90); },
  buy() { tone(392, 0.1, 'triangle', 0.2); tone(523, 0.1, 'triangle', 0.2, 0.07); tone(659, 0.18, 'triangle', 0.22, 0.14); },
  day() { tone(262, 0.14, 'sine', 0.2); tone(330, 0.14, 'sine', 0.2, 0.12); tone(392, 0.14, 'sine', 0.2, 0.24); tone(523, 0.3, 'sine', 0.22, 0.36); },
  night() { tone(330, 0.25, 'sine', 0.15, 0, 220); tone(220, 0.4, 'sine', 0.15, 0.2, 165); },
};
