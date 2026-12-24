// records.js
// Best results and running totals. Pure: records in, records out. Saving is
// up to the caller.

import { MODES, beats, lowerIsBetter, resultOf } from './rules.js';

const KEEP = 5;
const TOTALS = ['games', 'lines', 'pieces', 'time', 'quads', 'spins', 'sparks'];
const number = (n) => (Number.isFinite(n) && n >= 0 ? n : 0);

export function openRecords(saved) {
  const r = saved && typeof saved === 'object' ? saved : {};
  const best = {};
  for (const mode of Object.keys(MODES)) {
    const list = Array.isArray(r.best?.[mode]) ? r.best[mode] : [];
    best[mode] = list.filter((b) => Number.isFinite(b?.value) && typeof b.date === 'string').slice(0, KEEP);
  }
  return {
    best,
    totals: Object.fromEntries(TOTALS.map((k) => [k, number(r.totals?.[k])])),
    played: Object.keys(MODES).filter((m) => Array.isArray(r.played) && r.played.includes(m)),
  };
}

export const bestOf = (records, mode) => records.best[mode][0]?.value ?? null;

// Adds a finished run. `first` says it beat everything before it.
export function addRun(records, state, date) {
  const value = resultOf(state);
  const { mode } = state;
  const first = !!value && beats(mode, value, bestOf(records, mode));
  let list = records.best[mode];
  if (value) {
    const sign = lowerIsBetter(mode) ? 1 : -1;
    list = [...list, { value, date }].sort((a, b) => (a.value - b.value) * sign).slice(0, KEEP);
  }
  const { counts } = state;
  const add = { games: 1, lines: state.lines, pieces: state.pieces, time: Math.round(state.time), quads: counts.quads, spins: counts.spins, sparks: counts.sparks };
  return {
    value, first,
    records: {
      ...records,
      best: { ...records.best, [mode]: list },
      totals: Object.fromEntries(TOTALS.map((k) => [k, records.totals[k] + add[k]])),
      played: records.played.includes(mode) ? records.played : [...records.played, mode],
    },
  };
}
