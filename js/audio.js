// audio.js
// Effects and music, made in the browser, so there's nothing to download.
// Browsers allow sound only after a tap or a key, and the sound system sleeps
// whenever there's nothing to hear, or it keeps using the battery.

import { getSettings } from './settings.js';

const AHEAD = 0.7; // how far ahead notes are planned, so a busy page never makes it stumble
const FADE = 0.4;
const REPEAT = 0.05; // the same effect again sooner than this only adds loudness
let ctx = null;
let effects = null;
let music = null;
let touched = false;
let wanted = false;
let timer = null;
let sleep = null;
let step = 0;
let nextAt = 0;
const last = {}; // when each effect was last heard

function start() {
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return false;
    ctx = new Context();
    // Where the browser allows it, play alongside the person's own music.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    const limiter = ctx.createDynamicsCompressor(); // keeps stacked sounds from clipping
    limiter.threshold.value = -14;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.connect(ctx.destination);
    effects = ctx.createGain();
    music = ctx.createGain();
    music.gain.value = 0;
    effects.connect(limiter);
    music.connect(limiter);
  }
  clearTimeout(sleep);
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  return true;
}

function tone(out, freq, { at = ctx.currentTime, to = freq, type = 'triangle', gain = 0.3, long = 0.2 } = {}) {
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + long);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(gain, at + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, at + long);
  osc.connect(env).connect(out);
  osc.start(at);
  osc.stop(at + long + 0.05);
}

// A short breath of noise, for knocks and bangs.
let hiss = null;
function noise({ gain = 0.3, long = 0.1, low = 900, to = 200 }) {
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const at = ctx.currentTime;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = hiss;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(low, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + long);
  env.gain.setValueAtTime(gain, at);
  env.gain.exponentialRampToValueAtTime(0.0001, at + long);
  src.connect(filter).connect(env).connect(effects);
  src.start(at, Math.random() * 0.2, long);
}

const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1047, 1175]; // no two of these clash
const note = (i) => SCALE[Math.min(SCALE.length - 1, Math.max(0, i))];
const vary = () => 0.95 + Math.random() * 0.1;

// A struck tile: a few tones that don't belong to one scale, the high ones gone
// first. Low and short is a clay knock, high and long a ceramic clink.
function clay(freq, { gain = 0.2, long = 0.12, at = ctx.currentTime } = {}) {
  [[1, 1, 1], [2.76, 0.5, 0.55], [5.4, 0.22, 0.3]].forEach(([up, loud, stay]) => tone(effects, freq * up, { at, gain: gain * loud, long: long * stay, type: 'sine' }));
}
const clinks = (notes, gap, props) => notes.forEach((i, n) => clay(note(i) * 2, { at: ctx.currentTime + n * gap, ...props }));

const SOUNDS = {
  tap: () => clay(620, { gain: 0.16, long: 0.09 }),
  move: () => clay(430 * vary(), { gain: 0.05, long: 0.04 }),
  rotate: () => clay(640 * vary(), { gain: 0.06, long: 0.06 }),
  land: () => clay(240, { gain: 0.1, long: 0.07 }),
  drop: () => { noise({ gain: 0.2, long: 0.06 }); clay(190 * vary(), { gain: 0.4, long: 0.15 }); },
  hold: () => clinks([2, 4], 0.05, { gain: 0.08, long: 0.14 }),
  // Longer and brighter for more lines, and a step higher for each in a combo.
  clear: ({ n = 1, combo = 0 } = {}) => {
    clinks([0, 2, 4, 5, 7].slice(0, Math.min(n, 4) + 1).map((i) => i + Math.min(combo, 5)), 0.055, { gain: 0.16, long: 0.45 });
    noise({ gain: 0.12 + n * 0.04, long: 0.14 + n * 0.05, low: 5200, to: 1200 });
    if (n >= 4) tone(effects, 98, { to: 49, gain: 0.4, long: 0.5, type: 'sine' });
  },
  spin: () => clinks([4, 6, 8], 0.05, { gain: 0.1, long: 0.25 }),
  blast: () => { noise({ gain: 0.45, long: 0.35, low: 2200, to: 90 }); tone(effects, 110, { to: 36, gain: 0.45, long: 0.4, type: 'sine' }); },
  tide: () => { noise({ gain: 0.18, long: 0.3, low: 500, to: 120 }); clay(150, { gain: 0.16, long: 0.2 }); },
  level: () => clinks([0, 3, 5, 8], 0.07, { gain: 0.14, long: 0.5 }),
  count: () => clay(520, { gain: 0.14, long: 0.12 }),
  good: () => clinks([5, 7, 8], 0.08, { gain: 0.15, long: 0.5 }),
  win: () => clinks([0, 2, 3, 5, 7, 8, 10], 0.085, { gain: 0.15, long: 0.7 }),
  bad: () => [230, 190, 150, 110].forEach((f, i) => clay(f, { at: ctx.currentTime + i * 0.12, gain: 0.25, long: 0.2 })),
};

export function playSound(name, detail) {
  const { muted, sound } = getSettings();
  if (!touched || muted || !sound || document.hidden || !start()) return;
  if (ctx.currentTime - last[name] < REPEAT) return;
  last[name] = ctx.currentTime;
  effects.gain.value = sound / 100;
  SOUNDS[name](detail);
  if (!timer) sleepSoon();
}

// What sounds on each beat. Four chords under a tune in the pentatonic scale of
// A minor, whose length doesn't divide the chords', so it takes minutes to come
// round again. `drive` (0 to 2) adds parts as a game heats up. Pure, so it can
// be tested.
const BASS = [110, 87.3, 130.8, 98];
const FIFTH = [164.8, 130.8, 196, 146.8];
const TUNE = [440, 0, 523, 587, 0, 659, 0, 523, 0, 0, 392, 440, 0, 587, 0, 523, 0, 440, 392, 0, 330, 0, 0, 392, 0, 440, 0];
export function beat(n, drive = 1) {
  const notes = [];
  const chord = Math.floor(n / 8) % 4;
  if (n % 4 === 0) notes.push({ freq: BASS[chord], long: 0.9, gain: 0.24 });
  if (drive > 0 && n % 4 === 2) notes.push({ freq: FIFTH[chord], long: 0.25, gain: 0.09 });
  if (drive > 1 && n % 2 === 1) notes.push({ freq: BASS[chord] * 2, long: 0.12, gain: 0.08 });
  if (TUNE[n % TUNE.length]) notes.push({ freq: TUNE[n % TUNE.length], long: 0.5, gain: 0.11 });
  return notes;
}

// Seconds per beat and how full it sounds, from the level.
let pace = 0.26;
let drive = 1;
export function setPace(level, calm = false) {
  pace = calm ? 0.36 : Math.max(0.15, 0.27 - level * 0.008);
  drive = calm ? 0 : level >= 6 ? 2 : 1;
}

function plan() {
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  for (; nextAt < ctx.currentTime + AHEAD; nextAt += pace, step++) {
    beat(step, drive).forEach(({ freq, long, gain }) => tone(music, freq, { at: nextAt, long, gain }));
  }
}

function fadeTo(level) {
  const now = ctx.currentTime;
  music.gain.cancelScheduledValues(now);
  music.gain.setValueAtTime(music.gain.value, now);
  music.gain.linearRampToValueAtTime(level, now + FADE);
}

function sleepSoon() {
  clearTimeout(sleep);
  sleep = setTimeout(() => { if (!timer) ctx.suspend().catch(() => {}); }, 1500);
}

// Call after anything that decides whether there's sound: a setting, or the
// page being hidden or shown.
export function updateSound() {
  const { muted, music: level } = getSettings();
  if (wanted && touched && !muted && level && !document.hidden) {
    if (!start()) return;
    fadeTo((level / 100) * 0.6);
    if (!timer) { plan(); timer = setInterval(plan, 200); }
  } else if (ctx) {
    clearInterval(timer);
    timer = null;
    fadeTo(0);
    sleepSoon();
  }
}

export function setMusic(on) {
  if (wanted === on) return;
  wanted = on;
  updateSound();
}

export function startAudio() {
  ['pointerup', 'keydown'].forEach((type) => document.addEventListener(type, () => { if (!touched) { touched = true; updateSound(); } }, { capture: true }));
  document.addEventListener('visibilitychange', updateSound);
}
