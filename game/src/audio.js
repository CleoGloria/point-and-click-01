// MUSEUM OF LOST HOURS — WebAudio synth: ticking ambience, clicks, chimes,
// the reversed lullaby. No audio files, no network. M mutes.

let ctx = null, master = null, muted = false, tickTimer = null, tickAlt = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbience();
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, t0, dur, type = 'sine', vol = 0.15, slideTo = null) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}
const now = () => (ctx ? ctx.currentTime : 0);

export const sfx = {
  click() { tone(880, now(), 0.07, 'triangle', 0.08); },
  step() { tone(140, now(), 0.05, 'sine', 0.03); },
  pickup() { tone(660, now(), 0.12, 'triangle', 0.12); tone(990, now() + 0.09, 0.16, 'triangle', 0.12); },
  unlock() { tone(220, now(), 0.1, 'square', 0.05); tone(440, now() + 0.1, 0.18, 'triangle', 0.12); },
  hour() { [523, 659, 784, 1047].forEach((f, i) => tone(f, now() + i * 0.13, 0.5, 'sine', 0.14)); },
  squeak() { tone(1560, now(), 0.16, 'sine', 0.1, 2100); tone(1560, now() + 0.2, 0.16, 'sine', 0.1, 2100); },
  snip() { tone(2400, now(), 0.05, 'square', 0.06, 900); },
  splash() { tone(420, now(), 0.35, 'sine', 0.1, 180); },
  lullaby() { // a lullaby played backwards: notes swell in reverse order
    [392, 330, 262, 330, 392, 523].forEach((f, i) => tone(f, now() + i * 0.32, 0.55, 'sine', 0.11));
  },
  dial() { tone(520, now(), 0.06, 'square', 0.05); },
  door() { tone(98, now(), 0.7, 'sawtooth', 0.05, 65); },
  dawn() { [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, now() + i * 0.22, 1.1, 'triangle', 0.13)); },
  denied() { tone(196, now(), 0.18, 'triangle', 0.09); },
};

function startAmbience() {
  // A soft, slightly irregular tick — the museum breathing — over a low pad.
  const pad = () => {
    if (!ctx) return;
    tone(110, now(), 6, 'sine', 0.035);
    tone(165, now(), 6, 'sine', 0.02);
    setTimeout(pad, 5800);
  };
  pad();
  tickTimer = setInterval(() => {
    if (!ctx || muted) return;
    tickAlt = !tickAlt;
    tone(tickAlt ? 1900 : 1500, now(), 0.03, 'square', 0.012);
  }, 1000);
}
