// challenge.js
// A challenge is only a link: the mode, the seed and the result to beat. The
// seed makes the other player's pieces the same, so no server is needed.

import { MODES } from './rules.js';

export function challengeLink(base, { mode, seed, level = 1, value }) {
  const url = new URL(base);
  url.search = '';
  url.hash = '';
  url.searchParams.set('play', mode);
  url.searchParams.set('seed', seed);
  if (level > 1) url.searchParams.set('level', level);
  url.searchParams.set('beat', value);
  return url.href;
}

// Anyone can write a link, so nothing in it is trusted. null if it isn't one.
export function readChallenge(search) {
  const q = new URLSearchParams(search);
  const mode = q.get('play');
  const seed = q.get('seed') || '';
  const value = Number(q.get('beat'));
  const level = Number(q.get('level') || 1);
  if (!Object.hasOwn(MODES, mode ?? '') || !/^[\w -]{1,40}$/.test(seed)) return null;
  if (!Number.isInteger(value) || value < 1 || value > 1e9) return null;
  if (!Number.isInteger(level) || level < 1 || level > 15) return null;
  return { mode, seed, level: mode === 'marathon' ? level : 1, value };
}
