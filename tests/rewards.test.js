import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, createGame } from '../js/rules.js';
import { addRun, dailySeed, openRecords, streakOn } from '../js/records.js';
import { AWARD_IDS, STYLES, newAwards, openAwards, unlocked } from '../js/awards.js';
import { challengeLink, readChallenge } from '../js/challenge.js';
import { STYLE_NAMES } from '../js/tiles.js';
import { TEXTS } from '../js/text.js';

const over = (mode, change, seed) => Object.assign(createGame({ mode, seed }), { phase: 'over', won: true }, change);

test('a challenge link brings back what went into it', () => {
  const given = { mode: 'marathon', seed: 'k3j9x', level: 7, value: 45210 };
  const link = challengeLink('https://ivascaflavius.github.io/teracota/?sw#x', given);
  assert.deepEqual(readChallenge(new URL(link).search), given);
  const daily = { mode: 'daily', seed: dailySeed('2026-12-24'), level: 1, value: 9 };
  assert.deepEqual(readChallenge(new URL(challengeLink('https://a.b/', daily)).search), daily);
});

test('a link that makes no sense is no challenge', () => {
  for (const bad of ['', '?play=toString&seed=a&beat=1', '?play=blitz&beat=5', '?play=blitz&seed=<b>&beat=5', '?play=blitz&seed=a&beat=-1', '?play=blitz&seed=a&beat=1e99', '?play=marathon&seed=a&beat=1&level=99']) assert.equal(readChallenge(bad), null, bad);
});

test('the Daily streak grows by the day, and a missed day ends it', () => {
  let r = openRecords(null);
  const finish = (date, score = 100) => { r = addRun(r, over('daily', { score }, dailySeed(date)), date).records; };
  finish('2026-12-30'); finish('2026-12-31'); finish('2026-12-31', 300); finish('2027-01-01');
  assert.equal(streakOn(r, '2027-01-01'), 3);
  assert.equal(streakOn(r, '2027-01-02'), 3, 'still alive the day after');
  assert.equal(streakOn(r, '2027-01-03'), 0);
  finish('2027-01-05');
  assert.equal(r.daily.streak, 1);
  r = addRun(r, over('daily', {}, dailySeed('2026-12-01')), '2027-01-06').records;
  assert.equal(r.daily.date, '2027-01-05', 'an old day from a link counts for nothing');
});

test('nothing is earned by starting, and achievements are earned once', () => {
  const none = openRecords(null);
  for (const mode of Object.keys(MODES)) assert.deepEqual(newAwards(createGame({ mode }), none, {}), [], mode);
  const s = over('sprint', { lines: 40, time: 59000 });
  assert.deepEqual(newAwards(s, none, {}), ['line', 'sprint', 'sprint2', 'sprint1', 'sprintNoHold']);
  assert.deepEqual(newAwards(s, none, { line: 'x', sprint: 'x', sprint2: 'x', sprint1: 'x' }), ['sprintNoHold']);
  assert.deepEqual(newAwards(over('sprint', { won: false }), none, {}), []);
});

test('a challenge is won only by doing better', () => {
  const won = (change) => newAwards(over('blitz', { beat: 500, ...change }), openRecords(null), {}).includes('challenge');
  assert.deepEqual([won({ score: 501 }), won({ score: 500 }), won({ score: 900, phase: 'fall' })], [true, false, false]);
});

test('every achievement and style has its words, and every style can be reached', () => {
  for (const [code, t] of Object.entries(TEXTS)) {
    assert.deepEqual(Object.keys(t.awards), AWARD_IDS, code);
    assert.deepEqual(Object.keys(t.styles), Object.keys(STYLES), code);
  }
  assert.deepEqual(STYLE_NAMES, Object.keys(STYLES), 'every style can be drawn');
  assert.ok(Math.max(...Object.values(STYLES)) <= AWARD_IDS.length);
  assert.deepEqual(unlocked({}), ['stove']);
  assert.deepEqual(openAwards({ line: '2026-12-24', nope: 'x', quad: 3 }), { line: '2026-12-24' });
});

test('a Daily that runs past midnight counts for the day it began', () => {
  let r = openRecords();
  const finish = (day, date, more = {}) => { r = addRun(r, over('daily', { score: 100, ...more }, dailySeed(day)), date).records; };
  finish('2026-12-30', '2026-12-30');
  finish('2026-12-31', '2027-01-01');
  assert.deepEqual(r.daily, { date: '2026-12-31', best: 100, streak: 2 });
  finish('2027-01-01', '2027-01-01');
  assert.equal(r.daily.streak, 3, 'and the new day still has its own');
  finish('2026-12-31', '2027-01-01', { score: 900 });
  assert.deepEqual(r.daily, { date: '2027-01-01', best: 100, streak: 3 }, 'an earlier day changes nothing after that');
});

test('a challenge from an earlier day cannot mend a streak', () => {
  let r = openRecords();
  const finish = (day, date, more = {}) => { r = addRun(r, over('daily', { score: 100, ...more }, dailySeed(day)), date).records; };
  finish('2026-12-22', '2026-12-22');
  finish('2026-12-23', '2026-12-24', { beat: 50 });
  assert.equal(streakOn(r, '2026-12-24'), 0);
  finish('2026-12-24', '2026-12-24', { beat: 50 });
  assert.equal(r.daily.streak, 1, "today's own still counts");
});
