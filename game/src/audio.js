// WebAudio synth sound effects — no audio files, everything is an
// oscillator envelope. Created lazily on first user gesture.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", gain = 0.12, slideTo = null) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export function playCardSound() {
  tone(620, 0.12, "triangle", 0.1, 880);
}

export function playHitSound() {
  tone(180, 0.16, "sawtooth", 0.09, 90);
}

export function playBlockSound() {
  tone(340, 0.14, "square", 0.05, 260);
}

export function playCoinSound() {
  tone(990, 0.1, "sine", 0.1);
  setTimeout(() => tone(1320, 0.16, "sine", 0.1), 80);
}

export function playVictorySound() {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, "triangle", 0.11), i * 130));
}

export function playDefeatSound() {
  [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, "sine", 0.11), i * 170));
}

export function playTurnSound() {
  tone(440, 0.1, "triangle", 0.07, 330);
}
