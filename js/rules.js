// rules.js
// The whole game with no screen, clock or Math.random() in it. The state is
// plain data (it can be saved as JSON), the caller passes in the time that went
// by, and everything random comes from the seed. The same seed and the same
// moves always give the same game, which is what makes Daily and challenge
// links fair, and the tests possible.
//
// Unlike a reducer, these functions change the state they're given: it runs 60
// times a second. What happened is left in state.events for whoever draws it.

export const COLS = 10;
export const ROWS = 20; // what's seen
export const HIDDEN = 4; // rows above the top, where pieces appear
export const HEIGHT = ROWS + HIDDEN;
export const LOCK_DELAY = 500;
const MAX_RESETS = 15; // moves that restart the lock delay, so nobody can stall forever
const SOFT_DROP = 40; // ms per row
export const BLAST_TIME = 320; // Cascade: how long cleared rows show before tiles fall
export const FALL_TIME = 240; // Cascade: how long the fall takes
export const TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

// What makes each mode different. `best` is what a record is measured in.
export const MODES = {
  marathon: { best: 'score', levels: true },
  sprint: { best: 'time', lines: 40 },
  blitz: { best: 'score', levels: true, time: 120000 },
  dig: { best: 'time', dig: 10 },
  tide: { best: 'survive', rise: 7000 },
  cascade: { best: 'score', levels: true, loose: true },
  zen: { best: 'lines', endless: true },
  daily: { best: 'score', pieces: 75 },
};
export const lowerIsBetter = (mode) => MODES[mode].best === 'time';

// ---------- Shapes ----------

const BASE = {
  I: [4, [[0, 1], [1, 1], [2, 1], [3, 1]]],
  J: [3, [[0, 0], [0, 1], [1, 1], [2, 1]]],
  L: [3, [[2, 0], [0, 1], [1, 1], [2, 1]]],
  O: [2, [[0, 0], [1, 0], [0, 1], [1, 1]]],
  S: [3, [[1, 0], [2, 0], [0, 1], [1, 1]]],
  T: [3, [[1, 0], [0, 1], [1, 1], [2, 1]]],
  Z: [3, [[0, 0], [1, 0], [1, 1], [2, 1]]],
};
export const sizeOf = (type) => BASE[type][0];
// SHAPES[type][turn] = four [x, y]. A square keeps its order too, so a spark
// inside a piece turns with it.
export const SHAPES = Object.fromEntries(TYPES.map((type) => {
  const [size, cells] = BASE[type];
  const turns = [cells];
  for (let i = 1; i < 4; i++) turns.push(turns[i - 1].map(([x, y]) => [size - 1 - y, x]));
  return [type, turns];
}));

// Where a turning piece may slip to when it doesn't fit: the standard "wall
// kicks", written with y going down. Turning back uses the same list negated.
const KICKS = [
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], // 0 -> 1
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], // 1 -> 2
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], // 2 -> 3
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], // 3 -> 0
];
const KICKS_I = [
  [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
];
function kicks(type, from, dir) {
  if (type === 'O') return [[0, 0]];
  const list = type === 'I' ? KICKS_I : KICKS;
  return dir > 0 ? list[from] : list[(from + 3) % 4].map(([x, y]) => [-x, -y]);
}

// ---------- Randomness ----------

// mulberry32, with its memory in the state so a saved game carries on exactly.
function random(s, stream) {
  let t = (s.rng[stream] = (s.rng[stream] + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, stream, n) => Math.floor(random(s, stream) * n);

// Any text to a number, so a date or a word can be a seed.
export function hash(text) {
  let h = 2166136261;
  for (const c of String(text)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h | 0;
}

// Every set of seven holds each piece once, so none stays away for long.
function fillQueue(s) {
  while (s.queue.length < 6) {
    const bag = [...TYPES];
    while (bag.length) {
      const type = bag.splice(pick(s, 'pieces', bag.length), 1)[0];
      // In Cascade, about one piece in three carries a spark on one tile.
      const spark = MODES[s.mode].loose && random(s, 'sparks') < 0.34 ? pick(s, 'sparks', 4) : -1;
      s.queue.push({ type, spark });
    }
  }
}

// ---------- Looking at the board ----------

// A cell is '' (empty), a piece's letter, the same letter in lower case when it
// carries a spark, or 'G' for rubble.
export const isSpark = (cell) => cell !== '' && cell === cell.toLowerCase();
const emptyRow = () => Array(COLS).fill('');
export const cellsOf = ({ type, rot, x, y }) => SHAPES[type][rot].map(([cx, cy]) => [x + cx, y + cy]);
export const isFull = (row) => row.every(Boolean);

export function fits(board, piece) {
  return cellsOf(piece).every(([x, y]) => x >= 0 && x < COLS && y < HEIGHT && (y < 0 || !board[y][x]));
}
export function landing(board, piece) {
  let { y } = piece;
  while (fits(board, { ...piece, y: y + 1 })) y++;
  return y;
}
// Rows from the floor to the highest tile.
export const stackHeight = (board) => { const top = board.findIndex((row) => row.some(Boolean)); return top < 0 ? 0 : HEIGHT - top; };
export const rubble = (board) => board.filter((row) => row.includes('G')).length;

// Milliseconds per row. Falls quickly with the level, and stops at 20.
export const gravity = (level) => { const n = Math.min(level, 20) - 1; return (0.8 - n * 0.007) ** n * 1000; };
export const riseTime = (s) => Math.max(2000, MODES[s.mode].rise * 0.985 ** s.risen);

// ---------- Starting ----------

export function createGame({ mode = 'marathon', seed = '1', level = 1, beat = null } = {}) {
  const base = hash(seed);
  const s = {
    v: 1, mode, seed: String(seed), beat, // beat: a challenger's result, if there is one
    rng: { pieces: base, sparks: base ^ 0x51ab, rubble: base ^ 0x2c1f },
    board: Array.from({ length: HEIGHT }, emptyRow),
    queue: [], piece: null, hold: null, held: false,
    phase: 'fall', // fall | blast | drop (both Cascade only) | over
    won: false,
    wait: 0, fallen: 0, resting: 0, resets: 0, lowest: 0, turned: false, kick: 0,
    level, startLevel: level, score: 0, lines: 0, pieces: 0, time: 0,
    combo: -1, b2b: false, chain: 0,
    tide: 0, pending: 0, risen: 0,
    counts: { quads: 0, spins: 0, b2b: 0, combo: 0, perfect: 0, chain: 0, sparks: 0, holds: 0, wipes: 0 },
    events: [],
  };
  const { dig } = MODES[mode];
  for (let i = 0; i < (dig || 0); i++) addRubble(s);
  fillQueue(s);
  spawn(s);
  return s;
}

function addRubble(s) {
  const overflow = s.board.shift().some(Boolean);
  const row = Array(COLS).fill('G');
  // The gap never repeats straight away, or one long piece would clear it all.
  let gap = pick(s, 'rubble', COLS - 1);
  if (gap >= (s.gap ?? COLS)) gap++;
  s.gap = gap;
  row[gap] = '';
  s.board.push(row);
  return overflow;
}

function place(s, { type, spark }) {
  s.piece = { type, spark, rot: 0, x: Math.floor((COLS - sizeOf(type)) / 2), y: HIDDEN - 2 };
  Object.assign(s, { fallen: 0, resting: 0, resets: 0, turned: false, lowest: s.piece.y });
  if (!fits(s.board, s.piece)) {
    if (!MODES[s.mode].endless) return finish(s, false);
    // Zen never ends: the board is wiped and play goes on.
    s.events.push({ type: 'wipe', board: s.board });
    s.board = Array.from({ length: HEIGHT }, emptyRow);
    s.counts.wipes++;
  }
  // Straight into view, if there's room.
  for (let i = 0; i < 2 && fits(s.board, { ...s.piece, y: s.piece.y + 1 }); i++) s.piece.y++;
  s.lowest = s.piece.y;
  return undefined;
}

function spawn(s) {
  s.held = false;
  s.phase = 'fall';
  const next = s.queue.shift();
  fillQueue(s);
  place(s, next);
  if (s.phase !== 'over') s.events.push({ type: 'spawn' });
}

function finish(s, won) {
  s.phase = 'over';
  s.won = won;
  s.events.push({ type: 'over', won });
}

// ---------- Moves. Each returns whether it did anything. ----------

const playing = (s) => s.phase === 'fall' && s.piece;

function moved(s) {
  if (s.piece.y > s.lowest) { s.lowest = s.piece.y; s.resets = 0; s.resting = 0; }
  else if (s.resets < MAX_RESETS) { s.resets++; s.resting = 0; }
}

export function move(s, dx) {
  if (!playing(s)) return false;
  const next = { ...s.piece, x: s.piece.x + dx };
  if (!fits(s.board, next)) return false;
  s.piece = next;
  s.turned = false;
  moved(s);
  s.events.push({ type: 'move', dx });
  return true;
}

export function rotate(s, dir) {
  if (!playing(s)) return false;
  const rot = (s.piece.rot + dir + 4) % 4;
  const tries = kicks(s.piece.type, s.piece.rot, dir);
  for (let i = 0; i < tries.length; i++) {
    const next = { ...s.piece, rot, x: s.piece.x + tries[i][0], y: s.piece.y + tries[i][1] };
    if (!fits(s.board, next)) continue;
    s.piece = next;
    s.turned = true;
    s.kick = i;
    moved(s);
    s.events.push({ type: 'rotate', dir, spin: !!spinOf(s) });
    return true;
  }
  return false;
}

export function hold(s) {
  if (!playing(s) || s.held) return false;
  const { type, spark } = s.piece;
  const back = s.hold;
  s.hold = { type, spark };
  s.counts.holds++;
  if (back) place(s, back); else spawn(s);
  s.held = true;
  s.events.push({ type: 'hold' });
  return true;
}

// One row down, for a finger dragging the piece.
export function nudge(s) {
  if (!playing(s)) return false;
  const next = { ...s.piece, y: s.piece.y + 1 };
  if (!fits(s.board, next)) return false;
  s.piece = next;
  s.turned = false;
  s.fallen = 0;
  s.score++;
  moved(s);
  return true;
}

export function hardDrop(s) {
  if (!playing(s)) return false;
  const y = landing(s.board, s.piece);
  const rows = y - s.piece.y;
  const from = cellsOf(s.piece);
  if (rows) s.turned = false;
  s.piece = { ...s.piece, y };
  s.score += rows * 2;
  s.events.push({ type: 'hard', rows, from, piece: s.piece.type });
  lock(s);
  return true;
}

// ---------- Time ----------

// `soft` is whether the player is holding the piece down.
export function tick(s, ms, soft = false) {
  if (s.phase === 'over') return;
  s.time += ms;
  const mode = MODES[s.mode];
  if (mode.time && s.time >= mode.time) {
    s.time = mode.time;
    finish(s, true);
    return;
  }
  if (s.phase !== 'fall') { settle(s, ms); return; }
  if (mode.rise) {
    s.tide += ms;
    if (s.tide >= riseTime(s)) { s.tide -= riseTime(s); s.pending++; s.risen++; s.events.push({ type: 'tide' }); }
  }
  const per = soft ? Math.min(SOFT_DROP, gravity(s.level)) : gravity(s.level);
  s.fallen += ms;
  while (s.fallen >= per && fits(s.board, { ...s.piece, y: s.piece.y + 1 })) {
    s.fallen -= per;
    s.piece = { ...s.piece, y: s.piece.y + 1 };
    s.turned = false;
    if (soft) s.score++;
    if (s.piece.y > s.lowest) { s.lowest = s.piece.y; s.resets = 0; }
    s.resting = 0;
    if (!fits(s.board, { ...s.piece, y: s.piece.y + 1 })) s.events.push({ type: 'land' });
  }
  if (fits(s.board, { ...s.piece, y: s.piece.y + 1 })) return;
  s.fallen = 0;
  s.resting += ms;
  if (s.resting >= LOCK_DELAY || s.resets >= MAX_RESETS) lock(s);
}

// A T turned into a place it could hardly have fallen into: three of the four
// corners around its middle are taken. 'mini' if the open one is in front.
function spinOf(s) {
  const { type, rot, x, y } = s.piece;
  if (type !== 'T' || !s.turned) return null;
  const taken = [[0, 0], [2, 0], [2, 2], [0, 2]].map(([cx, cy]) => {
    const px = x + cx, py = y + cy;
    return px < 0 || px >= COLS || py >= HEIGHT || (py >= 0 && !!s.board[py][px]);
  });
  if (taken.filter(Boolean).length < 3) return null;
  return (taken[rot] && taken[(rot + 1) % 4]) || s.kick === 4 ? 'full' : 'mini';
}

function lock(s) {
  const { type, spark } = s.piece;
  const spin = spinOf(s);
  const cells = cellsOf(s.piece);
  cells.forEach(([x, y], i) => { if (y >= 0) s.board[y][x] = i === spark ? type.toLowerCase() : type; });
  s.piece = null;
  s.pieces++;
  s.chain = 0;
  s.events.push({ type: 'lock', cells, piece: type });
  const full = fullRows(s);
  if (!full.length) {
    s.combo = -1;
    if (spin) {
      const points = (spin === 'full' ? 400 : 100) * s.level;
      s.score += points;
      s.counts.spins++;
      s.events.push({ type: 'spin', spin, points, cells });
    }
    if (cells.every(([, y]) => y < HIDDEN) && !MODES[s.mode].endless) { finish(s, false); return; }
    for (; s.pending; s.pending--) {
      s.events.push({ type: 'rise' });
      if (addRubble(s)) { finish(s, false); return; }
    }
    next(s);
    return;
  }
  clear(s, full, spin);
}

const fullRows = (s) => s.board.flatMap((row, y) => (isFull(row) ? [y] : []));

const POINTS = { none: [0, 100, 300, 500, 800], mini: [100, 200, 400, 600, 600], full: [400, 800, 1200, 1600, 1600] };

function clear(s, rows, spin) {
  const mode = MODES[s.mode];
  const n = Math.min(rows.length, 4);
  s.chain++;
  if (s.chain === 1) s.combo++;
  const hard = n === 4 || !!spin; // worth half as much again when two come in a row
  const b2b = hard && s.b2b;
  if (s.chain === 1) s.b2b = hard;
  let points = POINTS[spin || 'none'][n] * s.level * (b2b ? 1.5 : 1) * s.chain + 50 * Math.max(0, s.combo) * s.level;

  const before = s.board.map((row) => [...row]);
  let sparks = 0;
  let blasted = [];
  if (mode.loose) {
    ({ sparks, blasted } = blast(s, rows));
    points += blasted.length * 20 * s.level * s.chain;
    s.phase = 'blast';
    s.wait = BLAST_TIME;
  } else {
    s.board = s.board.filter((_, y) => !rows.includes(y));
    while (s.board.length < HEIGHT) s.board.unshift(emptyRow());
  }
  const perfect = s.board.every((row) => !row.some(Boolean));
  if (perfect) points += 2000 * s.level;
  points = Math.round(points);
  s.score += points;
  s.lines += rows.length;
  s.pending = Math.max(0, s.pending - rows.length); // clearing holds the tide back
  const c = s.counts;
  c.quads += n === 4 ? 1 : 0;
  c.spins += spin ? 1 : 0;
  c.b2b += b2b ? 1 : 0;
  c.perfect += perfect ? 1 : 0;
  c.sparks += sparks;
  c.combo = Math.max(c.combo, s.combo);
  c.chain = Math.max(c.chain, s.chain);
  s.events.push({ type: 'clear', rows, n: rows.length, spin, b2b, combo: s.combo, chain: s.chain, perfect, sparks, blasted, points, before, loose: !!mode.loose });
  if (mode.levels) {
    const level = Math.max(s.level, s.startLevel + Math.floor(s.lines / 10));
    if (level > s.level) { s.level = level; s.events.push({ type: 'level', level }); }
  }
  if (!mode.loose) next(s);
}

function next(s) {
  const mode = MODES[s.mode];
  if ((mode.lines && s.lines >= mode.lines) || (mode.dig && !rubble(s.board)) || (mode.pieces && s.pieces >= mode.pieces)) finish(s, true);
  else spawn(s);
}

// ---------- Cascade ----------

// Empties the rows. A spark in one also takes the tiles around it, and any
// spark caught in that goes off as well.
function blast(s, rows) {
  const fuse = [];
  const blasted = [];
  let sparks = 0;
  const hit = (x, y) => {
    const cell = s.board[y]?.[x];
    if (!cell) return;
    s.board[y][x] = '';
    if (!rows.includes(y)) blasted.push([x, y]);
    if (isSpark(cell)) fuse.push([x, y]);
  };
  for (const y of rows) for (let x = 0; x < COLS; x++) hit(x, y);
  while (fuse.length) {
    const [x, y] = fuse.shift();
    sparks++;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) hit(x + dx, y + dy);
  }
  return { sparks, blasted };
}

// Tiles of one colour that touch stick together and fall as one lump.
// Returns how far each tile fell: [x, new y, rows].
export function dropLoose(board) {
  const lumps = [];
  const seen = board.map((row) => row.map(() => false));
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!board[y][x] || seen[y][x]) continue;
      const colour = board[y][x].toUpperCase();
      const lump = [];
      const todo = [[x, y]];
      seen[y][x] = true;
      while (todo.length) {
        const [cx, cy] = todo.pop();
        lump.push({ x: cx, y: cy, from: cy, cell: board[cy][cx] });
        for (const [nx, ny] of [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]]) {
          if (board[ny]?.[nx] && !seen[ny][nx] && board[ny][nx].toUpperCase() === colour) { seen[ny][nx] = true; todo.push([nx, ny]); }
        }
      }
      lumps.push(lump);
    }
  }
  for (let again = true; again;) {
    again = false;
    for (const lump of lumps) {
      for (const t of lump) board[t.y][t.x] = '';
      let by = 0;
      while (lump.every((t) => t.y + by + 1 < HEIGHT && !board[t.y + by + 1][t.x])) by++;
      for (const t of lump) t.y += by;
      for (const t of lump) board[t.y][t.x] = t.cell;
      if (by) again = true;
    }
  }
  return lumps.flat().filter((t) => t.y !== t.from).map((t) => [t.x, t.y, t.y - t.from]);
}

function settle(s, ms) {
  s.wait -= ms;
  if (s.wait > 0) return;
  if (s.phase === 'blast') {
    const falls = dropLoose(s.board);
    s.phase = 'drop';
    s.wait = falls.length ? FALL_TIME : 0;
    if (falls.length) s.events.push({ type: 'fall', falls });
    return;
  }
  const full = fullRows(s);
  if (full.length) clear(s, full, null); else next(s);
}

// ---------- Results ----------

// The number a mode is judged by, or null if the run doesn't count: a Sprint
// or Dig that topped out has no time.
export function resultOf(s) {
  const { best } = MODES[s.mode];
  if (best === 'time') return s.won ? Math.round(s.time) : null;
  if (best === 'survive') return Math.round(s.time);
  return best === 'lines' ? s.lines : s.score;
}
export const beats = (mode, a, b) => a !== null && (b === null || b === undefined || (lowerIsBetter(mode) ? a < b : a > b));

export function takeEvents(s) {
  const { events } = s;
  s.events = [];
  return events;
}

// Reads back a saved game as if a stranger wrote it.
export function restore(saved) {
  const good = saved && saved.v === 1 && Object.hasOwn(MODES, saved.mode) && saved.phase !== 'over'
    && Array.isArray(saved.board) && saved.board.length === HEIGHT
    && saved.board.every((row) => Array.isArray(row) && row.length === COLS && row.every((c) => c === '' || c === 'G' || TYPES.includes(String(c).toUpperCase())))
    && Array.isArray(saved.queue) && saved.queue.length >= 5 && saved.queue.every((q) => TYPES.includes(q?.type))
    && (saved.phase !== 'fall' || (TYPES.includes(saved.piece?.type) && fits(saved.board, saved.piece)))
    && ['score', 'lines', 'level', 'time', 'pieces', 'wait', 'fallen', 'resting', 'tide', 'pending', 'risen'].every((k) => Number.isFinite(saved[k])) && (saved.beat === null || Number.isFinite(saved.beat)) && saved.rng && saved.counts;
  return good ? { ...saved, events: [] } : null;
}
