// records.js
// Best results and running totals. Pure: records in, records out. Saving is
// up to the caller.

import { MODES, beats, lowerIsBetter, resultOf } from './rules.js';

const KEEP = 5;
const TOTALS = ['games', 'lines', 'pieces', 'time', 'quads', 'spins', 'sparks'];
const dayBefore = (date) => new Date(Date.parse(`${date}T12:00:00Z`) - 864e5).toISOString().slice(0, 10);
export const dailySeed = (date) => `daily ${date}`;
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
    // The last day whose Daily was finished, its best score, and days in a row.
    daily: { date: typeof r.daily?.date === 'string' ? r.daily.date : '', best: number(r.daily?.best), streak: number(r.daily?.streak) },
  };
}

export const bestOf = (records, mode) => records.best[mode][0]?.value ?? null;

// Days in a row, still alive if today's or yesterday's was finished.
export const streakOn = ({ daily }, date) => (daily.date && (daily.date === date || daily.date === dayBefore(date)) ? daily.streak : 0);

// Counts for the day the game began, which its seed holds, so one that runs past
// midnight still counts. A challenge from an earlier day doesn't: it may have
// been opened today, and would mend a streak that was missed.
function addDaily(records, state, value, date) {
  const { daily } = records;
  if (state.mode !== 'daily' || !state.won) return daily;
  const day = state.seed.slice(dailySeed('').length);
  if (day !== date && (state.beat || day > date || day < daily.date)) return daily;
  if (daily.date === day) return { ...daily, best: Math.max(daily.best, value) };
  return { date: day, best: value, streak: streakOn(records, day) + 1 };
}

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
      daily: addDaily(records, state, value, date),
      played: records.played.includes(mode) ? records.played : [...records.played, mode],
    },
  };
}
