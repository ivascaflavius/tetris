// settings.js
// Everything saved in the browser goes through here, under one prefix: other
// apps share this github.io address and its storage.

const PREFIX = 'tetris.';
const DEFAULTS = {
  theme: 'auto', language: null, sound: 80, music: 40, muted: false,
  mode: 'marathon', level: 1, // the last ones picked
  ghost: true, marks: false,
  buttons: !!globalThis.matchMedia?.('(pointer: coarse)').matches, // touch buttons under the well buzz: true, repeat: 'normal', style: 'glaze',
  seenHelp: false,
};

export function load(name) {
  try { return JSON.parse(localStorage.getItem(PREFIX + name)); } catch (err) { return null; } // blocked, or damaged
}
export function save(name, value) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + name);
    else localStorage.setItem(PREFIX + name, JSON.stringify(value));
  } catch (err) { /* full or blocked: it still works, it just isn't saved */ }
}

function read() {
  const saved = load('settings.v1');
  // Only what's known and of the right kind.
  return Object.fromEntries(Object.entries(saved && typeof saved === 'object' ? saved : {})
    .filter(([k, v]) => Object.hasOwn(DEFAULTS, k) && (k === 'language' ? v === null || typeof v === 'string' : typeof v === typeof DEFAULTS[k])));
}

let settings = { ...DEFAULTS, ...read() };
export const getSettings = () => settings;
export function saveSettings(change) {
  settings = { ...settings, ...change };
  save('settings.v1', settings);
}
