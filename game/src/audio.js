// Every sound is synthesised live with WebAudio — no files, no network.
// A low tide drone under everything; short named cues for each event.

let ctx = null, master = null, muted = false, droneNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startTideDrone();
  } catch { ctx = null; }
}

export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export function isMuted() { return muted; }

function startTideDrone() {
  const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = 55;
  const osc2 = ctx.createOscillator(); osc2.type = 'triangle'; osc2.frequency.value = 82.5;
  const gain = ctx.createGain(); gain.gain.value = 0.035;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  osc.connect(gain); osc2.connect(gain); gain.connect(master);
  osc.start(); osc2.start(); lfo.start();
  droneNodes = { osc, osc2, gain };
}

function tone(freq, dur, type = 'sine', vol = 0.18, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  step() { tone(180 + Math.random() * 40, 0.05, 'triangle', 0.03); },
  splash() { tone(320, 0.12, 'sine', 0.06, 140); },
  coin() { tone(1180, 0.09, 'square', 0.05); tone(1560, 0.12, 'square', 0.04, null, 0.06); },
  key() { [660, 880, 1320].forEach((f, i) => tone(f, 0.16, 'triangle', 0.14, null, i * 0.09)); },
  relic() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', 0.14, null, i * 0.1)); },
  oil() { tone(440, 0.14, 'sine', 0.1, 660); },
  heart() { tone(392, 0.15, 'sine', 0.12); tone(587, 0.2, 'sine', 0.12, null, 0.1); },
  hurt() { tone(220, 0.25, 'sawtooth', 0.14, 90); },
  flare() { tone(300, 0.4, 'sine', 0.12, 1200); },
  compass() { tone(880, 0.3, 'sine', 0.1, 1760); },
  portal() { tone(1200, 0.35, 'sine', 0.12, 300); },
  bell() { tone(1046, 0.6, 'sine', 0.14); tone(1568, 0.5, 'sine', 0.07, null, 0.02); },
  crack() { tone(140, 0.2, 'square', 0.16, 60); },
  crumble() { tone(110, 0.3, 'triangle', 0.12, 55); },
  wardenNear() { tone(98, 0.4, 'sawtooth', 0.08, 130); },
  sluice() { tone(160, 0.35, 'square', 0.10, 90); tone(520, 0.25, 'triangle', 0.10, 780, 0.08); tone(1046, 0.4, 'sine', 0.08, null, 0.16); },
  gateLocked() { tone(196, 0.2, 'square', 0.1); tone(185, 0.3, 'square', 0.1, null, 0.14); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.35, 'triangle', 0.16, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.14, null, i * 0.18)); },
};
