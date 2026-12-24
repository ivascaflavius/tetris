// audio.js
// Effects and music, made in the browser, so there's nothing to download.
// Browsers allow sound only after a tap or a key, and the sound system sleeps
// whenever there's nothing to hear, or it keeps using the battery.

import { getSettings } from './settings.js';

const STEP = 0.3; // seconds between the beats of the music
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

const SOUNDS = {
  tap: () => tone(effects, 520, { to: 390, gain: 0.25, long: 0.09 }),
  good: () => [523, 659, 784].forEach((freq, i) => tone(effects, freq, { at: ctx.currentTime + i * 0.08, long: 0.3 })),
  bad: () => tone(effects, 240, { to: 110, long: 0.35 }),
};

export function playSound(name) {
  const { muted, sound } = getSettings();
  if (!touched || muted || !sound || document.hidden || !start()) return;
  if (ctx.currentTime - last[name] < REPEAT) return;
  last[name] = ctx.currentTime;
  effects.gain.value = sound / 100;
  SOUNDS[name]();
  if (!timer) sleepSoon();
}

// What sounds on each beat. Four chords, and a tune from notes that fit all of
// them. The tune's length doesn't divide the chords', so it takes a while to
// come round again. Pure, so it can be tested.
const BASS = [131, 98, 110, 87.3];
const TUNE = [523, 0, 659, 0, 784, 659, 0, 587, 0, 440, 0, 523, 0];
export function beat(n) {
  const notes = [];
  if (n % 4 === 0) notes.push({ freq: BASS[Math.floor(n / 8) % 4], long: 1.1, gain: 0.3 });
  if (TUNE[n % TUNE.length]) notes.push({ freq: TUNE[n % TUNE.length], long: 0.6, gain: 0.12 });
  return notes;
}

function plan() {
  if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
  for (; nextAt < ctx.currentTime + AHEAD; nextAt += STEP, step++) {
    beat(step).forEach(({ freq, long, gain }) => tone(music, freq, { at: nextAt, long, gain }));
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
