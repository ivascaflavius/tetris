import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../js/rules.js';
import { addRun, bestOf, openRecords } from '../js/records.js';

const run = (mode, change) => Object.assign(createGame({ mode }), { phase: 'over' }, change);

test('records keep the five best, the right way round', () => {
  let r = openRecords(null);
  for (const time of [90000, 70000, 80000, 60000, 95000, 99000]) r = addRun(r, run('sprint', { time, won: true }), '2026-12-24').records;
  assert.deepEqual(r.best.sprint.map((b) => b.value), [60000, 70000, 80000, 90000, 95000]);
  for (const score of [5, 9, 7]) r = addRun(r, run('marathon', { score }), '2026-12-24').records;
  assert.equal(bestOf(r, 'marathon'), 9);
  assert.equal(r.totals.games, 9);
});

test('only a better result is a new record, and a failed Sprint is none', () => {
  let r = openRecords(null);
  const first = addRun(r, run('blitz', { score: 100 }), 'x');
  assert.ok(first.first);
  assert.equal(addRun(first.records, run('blitz', { score: 100 }), 'x').first, false);
  const failed = addRun(r, run('sprint', { won: false }), 'x');
  assert.deepEqual([failed.value, failed.first, failed.records.best.sprint.length], [null, false, 0]);
});

test('damaged records are cleaned, not trusted', () => {
  const r = openRecords({ best: { sprint: 'x', blitz: [{ value: 'y' }, { value: 3, date: 'd' }] }, totals: { games: -4, lines: '7' }, played: ['zen', 'nope'] });
  assert.deepEqual([r.best.sprint, r.best.blitz.length, r.totals.games, r.totals.lines, r.played], [[], 1, 0, 0, ['zen']]);
});
