// Web Audio synthesized machine sounds. No asset files.

let ctx = null;
let muted = false;

const ac = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
};

export const setMuted = (v) => {
  muted = v;
};

const noiseBuffer = (c, seconds) => {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buf;
};

const noise = (dur, { type = "bandpass", freq = 1200, q = 1, gain = 0.2, sweepTo = null } = {}) => {
  const c = ac();
  if (!c || muted) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, dur);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  if (sweepTo) filter.frequency.linearRampToValueAtTime(sweepTo, c.currentTime + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(filter).connect(g).connect(c.destination);
  src.start();
  src.stop(c.currentTime + dur);
};

const tone = (freq, dur, { type = "square", gain = 0.06, to = null } = {}) => {
  const c = ac();
  if (!c || muted) return;
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (to) o.frequency.exponentialRampToValueAtTime(to, c.currentTime + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
};

export const sound = {
  unlock: () => ac(),
  key: () => noise(0.035, { freq: 2400, q: 0.8, gain: 0.12 }),
  keyMech: () => {
    noise(0.02, { freq: 3200, q: 0.6, gain: 0.16 });
    tone(180, 0.04, { type: "square", gain: 0.03 });
  },
  enter: () => tone(520, 0.06, { type: "square", gain: 0.05, to: 760 }),
  switchFlip: () => {
    noise(0.04, { freq: 900, q: 3, gain: 0.25 });
    tone(140, 0.06, { type: "square", gain: 0.05 });
  },
  print: (lines = 3) => {
    const c = ac();
    if (!c || muted) return;
    const dur = Math.min(0.35 + lines * 0.16, 2.2);
    // motor whir
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(58, c.currentTime);
    const lfo = c.createOscillator();
    lfo.frequency.value = 32;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 14;
    lfo.connect(lfoGain).connect(o.frequency);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.linearRampToValueAtTime(0.05, c.currentTime + 0.06);
    g.gain.setValueAtTime(0.05, c.currentTime + dur - 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    o.connect(lp).connect(g).connect(c.destination);
    o.start();
    lfo.start();
    o.stop(c.currentTime + dur);
    lfo.stop(c.currentTime + dur);
    // paper feed ticks
    for (let i = 0; i < lines; i += 1) {
      setTimeout(() => noise(0.05, { freq: 1800, q: 1.2, gain: 0.1 }), 120 + i * 150);
    }
  },
  pen: () => noise(0.16, { freq: 700, q: 0.7, gain: 0.14, sweepTo: 2600 }),
  penDone: () => {
    noise(0.1, { freq: 2200, q: 0.9, gain: 0.12 });
    tone(320, 0.09, { type: "triangle", gain: 0.05, to: 180 });
  },
  tear: () => noise(0.4, { freq: 2200, q: 0.4, gain: 0.16, sweepTo: 400 }),
  crumple: () => {
    noise(0.5, { freq: 2600, q: 0.35, gain: 0.14, sweepTo: 700 });
    setTimeout(() => noise(0.22, { freq: 1500, q: 0.5, gain: 0.1, sweepTo: 500 }), 150);
    setTimeout(() => tone(90, 0.09, { type: "sine", gain: 0.05, to: 60 }), 520);
  },
  drawer: () => noise(0.22, { freq: 500, q: 0.6, gain: 0.1, sweepTo: 180 }),
  undo: () => tone(300, 0.1, { type: "triangle", gain: 0.05, to: 520 }),
};
