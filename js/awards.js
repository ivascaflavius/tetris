// awards.js
// What can be earned, and what it unlocks. Each test looks at the game (s), its
// counts (c) and the records (r), and may run in the middle of a game. Tests
// that only make sense at the end check s.won or s.phase.

import { MODES, beats, resultOf } from './rules.js';

const mode = (name, test) => (s, c, r) => s.mode === name && test(s, c, r);
const won = (name, test = () => true) => mode(name, (s, c, r) => s.won && test(s, c, r));

export const AWARDS = {
  line: (s) => s.lines > 0,
  quad: (s, c) => c.quads > 0,
  spin: (s, c) => c.spins > 0,
  b2b: (s, c) => c.b2b > 0,
  combo4: (s, c) => c.combo >= 4,
  combo8: (s, c) => c.combo >= 8,
  perfect: (s, c) => c.perfect > 0,
  level5: mode('marathon', (s) => s.level >= 5 && s.level > s.startLevel),
  level10: mode('marathon', (s) => s.level >= 10 && s.level > s.startLevel),
  level15: mode('marathon', (s) => s.level >= 15 && s.startLevel <= 10),
  marathon50: mode('marathon', (s) => s.score >= 50000),
  sprint: won('sprint'),
  sprint2: won('sprint', (s) => s.time < 120000),
  sprint1: won('sprint', (s) => s.time < 60000),
  sprintNoHold: won('sprint', (s, c) => !c.holds),
  blitz: mode('blitz', (s) => s.score >= 20000),
  dig: won('dig'),
  dig90: won('dig', (s) => s.time < 90000),
  tide2: mode('tide', (s) => s.time >= 120000),
  tide4: mode('tide', (s) => s.time >= 240000),
  chain3: (s, c) => c.chain >= 3,
  sparks: (s, c) => c.sparks >= 25,
  zen: mode('zen', (s) => s.lines >= 100),
  daily: won('daily'),
  streak: (s, c, r) => r.daily.streak >= 3,
  everything: (s, c, r) => r.played.length === Object.keys(MODES).length,
  thousand: (s, c, r) => r.totals.lines >= 1000,
  challenge: (s) => s.phase === 'over' && !!s.beat && beats(s.mode, resultOf(s), s.beat),
};
export const AWARD_IDS = Object.keys(AWARDS);

// Tile styles, and how many awards each one takes.
export const STYLES = { glaze: 0, flat: 3, original: 6, pixel: 10, glass: 15, neon: 20 };

export const openAwards = (saved) => Object.fromEntries(AWARD_IDS.filter((id) => typeof saved?.[id] === 'string').map((id) => [id, saved[id]]));
export const newAwards = (state, records, earned) => AWARD_IDS.filter((id) => !earned[id] && AWARDS[id](state, state.counts, records));
export const unlocked = (earned) => Object.keys(STYLES).filter((id) => Object.keys(earned).length >= STYLES[id]);
