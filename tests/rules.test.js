import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../js/rules.js';
import { plan } from '../js/bot.js';
import { backAction } from '../js/navigation.js';

const { COLS, HEIGHT } = R;
// A board from its lowest rows, written with dots for gaps.
const boardOf = (...rows) => {
  const board = Array.from({ length: HEIGHT }, () => Array(COLS).fill(''));
  rows.forEach((row, i) => { board[HEIGHT - rows.length + i] = [...row].map((c) => (c === '.' ? '' : c)); });
  return board;
};
const game = (mode, board, piece) => {
  const s = R.createGame({ mode, seed: 'test' });
  if (board) s.board = board;
  if (piece) s.piece = { spark: -1, rot: 0, x: 3, y: 2, ...piece };
  R.takeEvents(s);
  return s;
};
const event = (s, type) => s.events.find((e) => e.type === type);
const turn = (s) => {
  const goal = plan(s);
  if (goal) {
    for (let i = 0; i < 4 && s.piece.rot !== goal.rot; i++) R.rotate(s, 1);
    while (s.piece.x !== goal.x && R.move(s, Math.sign(goal.x - s.piece.x)));
  }
  R.hardDrop(s);
  while (s.phase === 'blast' || s.phase === 'drop') R.tick(s, 50);
};

test('every seven pieces hold each kind once', () => {
  const s = game('marathon');
  const seen = [s.piece.type];
  while (seen.length < 70) { s.board = boardOf(); R.hardDrop(s); seen.push(s.piece.type); }
  for (let i = 0; i < 70; i += 7) assert.equal(new Set(seen.slice(i, i + 7)).size, 7);
});

test('the same seed gives the same pieces however they are played', () => {
  const run = (mode, moves) => {
    const s = R.createGame({ mode, seed: 'abc' });
    const out = [];
    for (let i = 0; i < 30; i++) { s.board = boardOf(); out.push(s.piece.type + s.piece.spark); moves(s); R.hardDrop(s); while (s.phase !== 'fall') R.tick(s, 50); }
    return out.join();
  };
  assert.equal(run('cascade', () => {}), run('cascade', (s) => { R.move(s, 1); R.rotate(s, -1); }));
  assert.notEqual(R.createGame({ seed: 'a' }).queue.map((q) => q.type).join(), R.createGame({ seed: 'b' }).queue.map((q) => q.type).join());
});

test('a piece turns back to where it was, kicks included', () => {
  for (const type of R.TYPES) for (const dir of [1, -1]) for (let rot = 0; rot < 4; rot++) {
    const s = game('marathon', null, { type, rot, x: 4, y: 10 });
    R.rotate(s, dir); R.rotate(s, -dir);
    assert.deepEqual([s.piece.rot, s.piece.x, s.piece.y], [rot, 4, 10], type);
  }
});

test('a piece against a wall slips aside to turn', () => {
  const s = game('marathon', null, { type: 'I', rot: 1, x: -2, y: 10 });
  assert.ok(R.rotate(s, 1));
  assert.ok(R.fits(s.board, s.piece));
});

test('clearing scores, and the rows above come down', () => {
  const s = game('marathon', boardOf('J.........', 'JJJJJJJJJ.', 'JJJJJJJJJ.', 'JJJJJJJJJ.', 'JJJJJJJJJ.'), { type: 'I', rot: 1, x: 7, y: 5 });
  R.hardDrop(s);
  const clear = event(s, 'clear');
  assert.equal(clear.n, 4);
  assert.equal(clear.points, 800);
  assert.equal(s.board[HEIGHT - 1].join(''), 'J');
  assert.equal(s.counts.quads, 1);
  assert.equal(s.b2b, true);
});

test('a T turned into a slot counts as a spin', () => {
  const s = game('marathon', boardOf('JJ........', 'J...JJJJJJ', 'JJ.JJJJJJJ'), { type: 'T', rot: 1, x: 1, y: HEIGHT - 3 });
  s.board[HEIGHT - 3][1] = 'J';
  assert.ok(R.rotate(s, 1));
  R.hardDrop(s);
  assert.equal(event(s, 'clear').spin, 'full');
  assert.equal(event(s, 'clear').points, 1200);
});

test('a piece locks half a second after landing, and moving can only put it off for so long', () => {
  const s = game('marathon', null, { type: 'O', x: 4, y: HEIGHT - 2 });
  R.tick(s, 400); assert.equal(s.pieces, 0);
  R.move(s, 1); R.tick(s, 400); assert.equal(s.pieces, 0);
  R.tick(s, 110); assert.equal(s.pieces, 1);
  const t = game('marathon', null, { type: 'O', x: 4, y: HEIGHT - 2 });
  let n = 0;
  while (!t.pieces && n < 100) { R.move(t, n % 2 ? 1 : -1); R.tick(t, 100); n++; }
  assert.ok(n < 20);
});

test('hold swaps once per piece', () => {
  const s = game('marathon');
  const first = s.piece.type;
  assert.ok(R.hold(s));
  assert.equal(s.hold.type, first);
  assert.equal(R.hold(s), false);
  R.hardDrop(s);
  R.hold(s);
  assert.equal(s.piece.type, first);
});

test('Tide: rubble rises when a piece lands, and clearing holds it back', () => {
  const s = game('tide');
  R.tick(s, 7001);
  assert.equal(s.pending, 1);
  R.hardDrop(s);
  assert.equal(R.rubble(s.board), 1);
  const t = game('tide', boardOf('JJJJJJJJJ.'), { type: 'I', rot: 1, x: 7, y: 5 });
  t.pending = 1;
  R.hardDrop(t);
  assert.equal(R.rubble(t.board), 0);
});

test('Cascade: loose tiles fall, and a spark takes its neighbours with it', () => {
  const s = game('cascade', boardOf('....S.....', '...SS.....', 'jJJJJJJJJ.', 'TT........'), { type: 'I', rot: 1, x: 7, y: 5 });
  R.hardDrop(s);
  assert.equal(s.counts.sparks, 1);
  assert.equal(s.board[HEIGHT - 1][0], '', 'caught in the blast');
  while (s.phase !== 'fall') R.tick(s, 50);
  assert.equal(s.board[HEIGHT - 1][3], 'S', 'fell to the floor');
});

test('Cascade: a fall that completes a row carries on the chain', () => {
  const s = game('cascade', boardOf('........O.', 'JJJJJJJJJ.', 'LLLLLLLL..'), { type: 'I', rot: 1, x: 7, y: HEIGHT - 5 });
  R.hardDrop(s);
  while (s.phase !== 'fall') R.tick(s, 50);
  assert.equal(s.counts.chain, 2);
});

test('Zen never ends, and the others do', () => {
  for (const mode of Object.keys(R.MODES)) {
    const s = game(mode);
    for (let i = 0; i < 60 && s.phase !== 'over'; i++) { R.hardDrop(s); while (s.phase === 'blast' || s.phase === 'drop') R.tick(s, 50); }
    assert.equal(s.phase === 'over', mode !== 'zen', mode);
    if (mode === 'zen') assert.ok(s.counts.wipes);
  }
});

test('only a finished Sprint or Dig has a time', () => {
  const s = game('sprint');
  s.phase = 'over';
  assert.equal(R.resultOf(s), null);
  s.won = true; s.time = 61234.4;
  assert.equal(R.resultOf(s), 61234);
  assert.ok(R.beats('sprint', 10, 20) && !R.beats('marathon', 10, 20) && !R.beats('sprint', null, 20) && R.beats('zen', 0, null));
});

test('the computer finishes whole games, and every state along the way can be saved', () => {
  const won = { sprint: 0, dig: 0, daily: 0, blitz: 0 };
  for (const mode of Object.keys(R.MODES)) for (let seed = 0; seed < 8; seed++) {
    const s = R.createGame({ mode, seed });
    for (let i = 0; i < 400 && s.phase !== 'over'; i++) {
      turn(s);
      if (s.phase === 'over') break;
      R.tick(s, 700);
      if (s.phase === 'over') break;
      assert.equal(s.board.length, HEIGHT);
      assert.ok(!s.piece || R.fits(s.board, s.piece), mode);
      if (s.phase === 'fall') assert.ok(!s.board.some(R.isFull), `${mode}: a full row was left`);
      assert.ok(Number.isInteger(s.score), mode);
      R.takeEvents(s);
      if (i % 40 === 0) assert.deepEqual(R.restore(JSON.parse(JSON.stringify(s))), s);
    }
    if (mode in won) { assert.equal(s.phase, 'over', mode); won[mode] += s.won; }
  }
  for (const [mode, n] of Object.entries(won)) assert.ok(n >= 6, `${mode}: ${n} of 8`);
});

test('a damaged save is refused', () => {
  const s = JSON.parse(JSON.stringify(R.createGame({})));
  for (const bad of [null, 5, {}, { ...s, v: 2 }, { ...s, mode: 'toString' }, { ...s, board: [] }, { ...s, piece: null }, { ...s, phase: 'over' }, { ...s, score: 'x' }]) assert.equal(R.restore(bad), null);
});

test('Back does the right thing everywhere', () => {
  const says = [['menu', null], ['menu', 'about'], ['play', null], ['play', 'pause'], ['play', 'result'], ['play', 'settings']].map(([screen, dialog]) => backAction({ screen, dialog }));
  assert.deepEqual(says, ['exit', 'close-dialog', 'pause', 'resume', 'menu', 'close-dialog']);
});
