// Gem Swap: a big gem picture with every gem in the wrong place at first. Tap a patch to lift it onto
// the loop (64 places). Gems on the loop drop into any gap that needs their colour.
import { darker, lighter, sfx, el } from '../core.js';
import { GEMS, PICTURES, makePicture } from './pictures.js';

export const ROOM = 64;
const EXTRA = 12;
const STACK = 4;
const HANDFUL = 24; // most gems one tap can lift, so a single tap never fills the loop

const pictureIndex = level => (level - 1) % PICTURES.length;
const SIZE = 42;    // gems along each side; every level is equally hard
const PATCH = 18;   // gems in a patch, more or less; smaller patches make it harder

/** The tutorial. `share` is how much of the picture is mixed up, `room` the number of places on the loop. */
const LESSONS = [
  { picture: 0, size: 12, patch: 12, share: 0.4, text: 'Tap a group of round gems. They ride the loop and drop where their colour belongs.' },
  { picture: 2, size: 14, patch: 18, share: 1, text: 'The square behind a round gem shows the colour that belongs there. Lift colours that already have a gap waiting.' },
  { picture: 6, size: 16, patch: 16, share: 1, room: 32, text: 'Do not let the loop fill up. Stuck? The wand places every gem on the loop, and Peek shows the picture.' },
];

/** Rules of the game, without any drawing. */
export class Board {
  constructor(size, target, now) {
    Object.assign(this, { size, target, now, open: {} });   // now[i] is null while a space is empty
  }
  isWrong(i) { return this.now[i] !== null && this.now[i] !== this.target[i]; }
  wrong() { return this.now.reduce((n, _, i) => n + (this.isWrong(i) ? 1 : 0), 0); }
  around(i) {
    const { size } = this, x = i % size, out = [];
    if (x > 0) out.push(i - 1);
    if (x < size - 1) out.push(i + 1);
    if (i >= size) out.push(i - size);
    if (i < size * (size - 1)) out.push(i + size);
    return out;
  }
  /** Touching misplaced gems of one colour, nearest first, at most `max`. */
  patch(start, max = Infinity) {
    const seen = new Set([start]);
    for (const i of seen) {
      for (const j of this.around(i)) if (this.now[j] === this.now[start] && this.isWrong(j)) seen.add(j);
    }
    return [...seen].slice(0, max);
  }
  lift(i) {
    const k = this.now[i];
    this.now[i] = null;
    (this.open[this.target[i]] ??= []).push(i);
    return k;
  }
  /** Reserves an empty space that needs colour k. Returns -1 when there is none. */
  claim(k) { return this.open[k]?.shift() ?? -1; }
  needs(k) { return !!this.open[k]?.length; }
  /**
   * For a gem with no free space: put it where it belongs, move the gem that was there to where
   * that one belongs, and so on until a free space is reached. The shortest such chain is used.
   * It always exists, because the gems are exactly the ones the picture needs.
   * Returns [{ k, to }]: the first is the gem itself, each next one leaves the previous `to`.
   */
  chain(k) {
    const edges = {};
    this.now.forEach((c, i) => { if (this.isWrong(i)) (edges[this.target[i]] ??= {})[c] = i; });
    const from = { [k]: null };
    const queue = [k];
    let end;
    for (const c of queue) {
      if (this.needs(c)) { end = c; break; }
      for (const next of Object.keys(edges[c] ?? {})) if (!(next in from)) { from[next] = { c, cell: edges[c][next] }; queue.push(next); }
    }
    const steps = [{ k: end, to: this.claim(end) }];
    for (let c = end; from[c]; c = from[c].c) {
      this.now[from[c].cell] = null;
      steps.unshift({ k: from[c].c, to: from[c].cell });
    }
    return steps;
  }
}

const mixes = new Map();
/** Cuts the picture into patches and deals all gems out again, mostly one colour per patch. Outside the tutorial no gem starts in place. */
export function mixUp(level, rand, lesson = null) {
  const key = lesson ? `lesson ${level}` : level;
  if (mixes.has(key)) return mixes.get(key);
  const { picture, size, patch, share } = lesson ?? { picture: pictureIndex(level), size: SIZE, patch: PATCH, share: 1 };
  const target = makePicture(picture, size);
  const seeds = Array.from({ length: Math.round(size * size / patch) }, () => ({ x: rand() * size, y: rand() * size, cells: [] }));
  target.forEach((_, i) => {
    const x = i % size + 0.5, y = Math.floor(i / size) + 0.5;
    let best = null, near = Infinity;
    for (const s of seeds) { const d = (s.x - x) ** 2 + (s.y - y) ** 2; if (d < near) { near = d; best = s; } }
    best.cells.push(i);
  });
  const patches = rand.shuffle(seeds.filter(s => s.cells.length)).map(s => s.cells);
  const loose = patches.slice(0, Math.ceil(patches.length * share));

  const pool = {};
  loose.flat().forEach(i => { pool[target[i]] = (pool[target[i]] || 0) + 1; });
  const now = target.slice();
  const later = [];
  for (const cells of loose) {
    let rest = cells;
    while (rest.length) {
      const own = k => rest.filter(i => target[i] === k).length;
      const options = Object.keys(pool).filter(k => pool[k] > 0 && own(k) < rest.length / 2);
      if (!options.length) { later.push(...rest); break; }
      // Weighted by what is left, so big colours are used up evenly.
      let ticket = rand() * options.reduce((n, k) => n + pool[k], 0);
      const k = options.find(o => (ticket -= pool[o]) <= 0) ?? options[0];
      const next = [];
      for (const i of rest) { if (target[i] !== k && pool[k] > 0) { now[i] = k; pool[k]--; } else next.push(i); }
      rest = next;
    }
  }
  const spare = rand.shuffle(Object.keys(pool).flatMap(k => Array(pool[k]).fill(k)));
  later.forEach((i, n) => { now[i] = spare[n]; });
  // A gem that still got its own colour trades with the closest one for which both end up misplaced.
  // There always is one, as long as no colour fills more than half of the picture.
  if (share === 1) now.forEach((k, i) => {
    if (k !== target[i]) return;
    let other = -1, near = Infinity;
    now.forEach((c, j) => {
      if (c === k || target[j] === k) return;
      const d = (i % size - j % size) ** 2 + (Math.floor(i / size) - Math.floor(j / size)) ** 2;
      if (d < near) { near = d; other = j; }
    });
    if (other >= 0) { now[i] = now[other]; now[other] = k; }
  });
  const made = { size, target, now };
  mixes.set(key, made);
  return made;
}

// ---------- drawing ----------
function facet(g, fill, points) {
  g.fillStyle = fill; g.beginPath();
  for (const [x, y] of points) g.lineTo(x, y);
  g.closePath(); g.fill();
}
/** A four-pointed twinkle. */
function star(g, x, y, r) {
  g.beginPath(); g.moveTo(x, y - r);
  g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r);
  g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r);
  g.fill();
}
/** A gem in its own space: a square cut with bevelled sides, lit from the top left. */
function cutSquare(g, s, hex) {
  g.fillStyle = darker(hex, 0.5); g.fillRect(0, 0, s, s);
  const a = s * 0.035, b = s - a, c = s * 0.16, i = s * 0.27, j = s - i;   // edge, cut corner, flat top
  facet(g, lighter(hex, 0.5), [[a + c, a], [b - c, a], [j, i], [i, i]]);
  facet(g, lighter(hex, 0.22), [[a, a + c], [i, i], [i, j], [a, b - c]]);
  facet(g, darker(hex, 0.14), [[b, a + c], [b, b - c], [j, j], [j, i]]);
  facet(g, darker(hex, 0.3), [[a + c, b], [i, j], [j, j], [b - c, b]]);
  facet(g, lighter(hex, 0.75), [[a + c, a], [i, i], [a, a + c]]);
  facet(g, hex, [[b - c, a], [b, a + c], [j, i]]);
  facet(g, darker(hex, 0.06), [[a, b - c], [i, j], [a + c, b]]);
  facet(g, darker(hex, 0.42), [[b, b - c], [b - c, b], [j, j]]);
  facet(g, hex, [[i, i], [j, i], [j, j], [i, j]]);
  facet(g, lighter(hex, 0.32), [[i, i], [j, i], [i, j]]);
  g.fillStyle = '#FFFFFF'; star(g, s * 0.36, s * 0.35, s * 0.17);
}
/** Eight-sided cut seen from above, used for misplaced gems and for the loop. */
function cutRound(g, x, y, r, hex) {
  const at = (n, z) => [x + Math.cos((n + 0.5) * Math.PI / 4) * r * z, y + Math.sin((n + 0.5) * Math.PI / 4) * r * z];
  for (let n = 0; n < 8; n++) {
    // 1 where the side faces the light at the top left, -1 opposite
    const light = Math.cos((n + 1) * Math.PI / 4 + Math.PI * 0.75);
    facet(g, light > 0 ? lighter(hex, light * 0.6) : darker(hex, -light * 0.34), [at(n, 1), at(n + 1, 1), at(n + 1, 0.58), at(n, 0.58)]);
  }
  facet(g, hex, Array.from({ length: 8 }, (_, n) => at(n, 0.6)));
  facet(g, lighter(hex, 0.35), [at(2, 0.6), at(3, 0.6), at(4, 0.6), at(5, 0.6), at(6, 0.6)]);
  g.fillStyle = '#FFFFFF'; star(g, x - r * 0.28, y - r * 0.3, r * 0.4);
}
/** A misplaced gem: round and raised, with the colour the space needs showing at the corners. */
function looseGem(g, s, hex) {
  g.fillStyle = darker(hex, 0.5); g.beginPath(); g.arc(s / 2, s * 0.53, s * 0.43, 0, 7); g.fill();
  cutRound(g, s / 2, s * 0.48, s * 0.41, hex);
}
const sprites = new Map();
/** Gems are drawn once for each colour and size, then copied. */
function sprite(draw, hex, s) {
  const id = draw.name + hex + s;
  if (!sprites.has(id)) {
    if (sprites.size > 400) sprites.clear();
    const c = document.createElement('canvas');
    c.width = c.height = s;
    draw(c.getContext('2d'), s, hex);
    sprites.set(id, c);
  }
  return sprites.get(id);
}
const drawSet = (g, x, y, w, h, hex) => g.drawImage(sprite(cutSquare, hex, Math.max(w, h)), x, y, w, h);
/** The board under the gems has exactly the colour of the gem that belongs there. */
function drawLoose(g, x, y, w, h, hex, need) {
  g.fillStyle = need; g.fillRect(x, y, w, h);
  g.drawImage(sprite(looseGem, hex, Math.max(w, h)), x, y, w, h);
}
function drawGap(g, x, y, w, h, need) {
  g.fillStyle = need; g.fillRect(x, y, w, h);
  g.fillStyle = darker(need, 0.1); g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 0.3, 0, 7); g.fill();
}
/** A cut gem for the loop, with a side so that stacks have height. */
function bigGem(hex, px) {
  const c = document.createElement('canvas');
  c.width = px; c.height = Math.ceil(px * 1.2);
  const g = c.getContext('2d');
  facet(g, darker(hex, 0.5), Array.from({ length: 8 }, (_, n) => [px / 2 + Math.cos((n + 0.5) * Math.PI / 4) * px / 2, px * 0.7 + Math.sin((n + 0.5) * Math.PI / 4) * px / 2]));
  cutRound(g, px / 2, px / 2, px / 2, hex);
  return c;
}
/** Picture as an image address, one pixel per gem or with drawn gems. */
function pictureUrl(index, size, cell = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size * cell;
  const g = c.getContext('2d');
  makePicture(index, size).forEach((k, i) => {
    const x = (i % size) * cell, y = Math.floor(i / size) * cell;
    if (cell > 4) drawSet(g, x, y, cell, cell, GEMS[k]); else { g.fillStyle = GEMS[k]; g.fillRect(x, y, cell, cell); }
  });
  return c.toDataURL();
}

const JAM = 'The loop is jammed. Use the wand to clear it.';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const LAP = 4.6; // seconds for one trip around the loop

export default {
  id: 'gems',
  title: 'Gem Swap',
  how: 'Tap patches of round gems to sort the picture.',
  lessons: LESSONS,
  cheer: level => `${PICTURES[pictureIndex(level)]}, every gem in place`,
  preview: () => `<img src="${pictureUrl(1, 30, 20)}" alt="">`,
  admin: {
    thumb: level => `<img class="pixels" src="${pictureUrl(pictureIndex(level), SIZE)}" alt="">`,
    label(level, rand) {
      const { size, target, now } = mixUp(level, rand);
      return `${PICTURES[pictureIndex(level)]}, ${size} by ${size}, ${new Board(size, target, now).wrong()} misplaced`;
    },
    check(level, rand) {
      const { size, target, now } = mixUp(level, rand);
      if (target.length !== size * size || target.some(k => !GEMS[k])) return 'has a broken picture';
      if ([...target].sort().join() !== [...now].sort().join()) return 'gems do not match the picture';
      if (new Board(size, target, now).wrong() < size * size) return 'has gems in place at the start';
      return '';
    },
  },

  create(ctx) {
    const start = mixUp(ctx.level, ctx.rand, ctx.lesson);
    const { size, target } = start;
    const board = new Board(size, target, start.now.slice());
    let room = ctx.lesson?.room ?? ROOM, wands = 1, jammed = false, over = false, peek = 0, shine = -1, chain = 0;
    let offset = 0;
    let slots = Array.from({ length: room / STACK }, () => []);   // each holds up to 4 gems { k, ready }
    const twinkles = [];  // { i, t }: small flashes on gems that are in place
    const flights = [];   // { k, from(), to(), t, speed, done() }
    const load = () => slots.reduce((n, s) => n + s.length, 0);

    const canvas = el('<canvas class="gem-canvas" role="img" aria-label="Gem picture with a loop of gems below it"></canvas>');
    ctx.host.append(canvas);
    const g = canvas.getContext('2d');
    const pic = document.createElement('canvas');
    const pg = pic.getContext('2d');
    let seen = 0;   // the pixel density that everything was drawn for: it changes when the browser zooms
    let dpr = 1, W = 0, H = 0, cell = 8, edge = [], ox = 0, oy = 0, loop = null, big = {}, bigSize = 26;

    const [wand, more] = ctx.setTools([
      { icon: 'wand', label: 'Wand 1', onTap: useWand },
      { icon: 'plus', label: `${EXTRA} more`, onTap: addRoom },
      { icon: 'eye', label: 'Peek', onTap() { peek = 1.8; } },
    ]);

    // ---------- geometry ----------
    const center = i => ({ x: ox + (i % size + 0.5) * cell, y: oy + (Math.floor(i / size) + 0.5) * cell });
    /** Point on the loop, clockwise. u = 0 is the gate, on the side facing the picture. */
    function onLoop(u) {
      const p = onFlatLoop(u);
      return loop.upright ? { x: loop.x + p.y, y: loop.y - p.x } : { x: loop.x + p.x, y: loop.y + p.y };
    }
    function onFlatLoop(u) {
      const { half, r } = loop, x = 0, y = 0;
      const arc = Math.PI * r, total = 4 * half + 2 * arc;
      let d = ((u % 1) + 1) % 1 * total;
      if (d < half) return { x: x + d, y: y - r };
      d -= half;
      if (d < arc) return { x: x + half + Math.sin(d / r) * r, y: y - Math.cos(d / r) * r };
      d -= arc;
      if (d < 2 * half) return { x: x + half - d, y: y + r };
      d -= 2 * half;
      if (d < arc) return { x: x - half - Math.sin(d / r) * r, y: y + Math.cos(d / r) * r };
      return { x: x - half + d - arc, y: y - r };
    }
    const slotAt = s => onLoop(offset + s / slots.length);

    function paint(i) {
      const cx = i % size, cy = Math.floor(i / size), x = edge[cx], y = edge[cy], w = edge[cx + 1] - x, h = edge[cy + 1] - y;
      const need = GEMS[target[i]], k = board.now[i];
      if (k === null) drawGap(pg, x, y, w, h, need);
      else if (k === target[i]) drawSet(pg, x, y, w, h, GEMS[k]);
      else drawLoose(pg, x, y, w, h, GEMS[k], need);
    }
    function resize() {
      ({ width: W, height: H } = canvas.getBoundingClientRect());
      seen = window.devicePixelRatio;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const beside = W > H * 1.25;
      const loopW = Math.min(beside ? H - 12 : W - 20, 440), loopH = beside ? 112 : Math.max(84, Math.min(112, H * 0.26));
      const side = beside ? Math.min(H - 8, W - 154) : Math.min(W - 12, H - loopH - 36);
      // the board fills its space exactly: the gems have whole pixels, so some are one pixel wider than others
      const wide = Math.max(3 * size, Math.floor(side * dpr));
      edge = Array.from({ length: size + 1 }, (_, n) => Math.round(n * wide / size));
      const real = wide / dpr;
      cell = real / size;
      const spare = Math.max(0, H - real - loopH - 34);
      if (beside) { ox = Math.max(4, (W - real - 34 - loopH) / 2); oy = (H - real) / 2; } else { ox = (W - real) / 2; oy = 4 + spare / 3; }
      ox = Math.round(ox * dpr) / dpr; oy = Math.round(oy * dpr) / dpr;
      const r = loopH / 2 - 20;
      loop = {
        upright: beside,
        x: beside ? ox + real + 34 + loopH / 2 : W / 2,
        y: beside ? H / 2 : oy + real + 30 + loopH / 2 + spare / 3,
        half: loopW / 2 - r - 20, r,
      };
      bigSize = Math.min(28, r * 0.9, (4 * loop.half + 2 * Math.PI * r) / slots.length * 0.84);
      big = {};
      new Set(target).forEach(k => { big[k] = bigGem(GEMS[k], Math.ceil(bigSize * dpr)); });
      pic.width = pic.height = wide;
      target.forEach((_, i) => paint(i));
    }

    // ---------- moves ----------
    function report() {
      const left = board.wrong();
      ctx.status(left ? `${left} gems out of place` : 'Last gems on their way');
    }
    function land(i, k) {
      board.now[i] = k;
      paint(i);
      if (chain++ % 3 === 0) sfx.clink(Math.floor(chain / 3));
      if (over || flights.length || load() || board.now.some((c, n) => c !== target[n])) return;
      finish();
    }
    function finish() {
      over = true;
      shine = 0;
      ctx.status('Every gem in place');
      wand.set({ disabled: true }); more.set({ disabled: true });
      ctx.win(1000);
    }
    const flyTo = (k, from, to, delay = 0) => flights.push({
      k, from: () => from, to: () => center(to), t: -delay, speed: 2.9, done: () => land(to, k),
    });

    function bestSlot(k) {
      let i = slots.findIndex(s => s.length && s.length < STACK && s.at(-1).k === k);
      if (i < 0) i = slots.findIndex(s => !s.length);
      if (i < 0) i = slots.findIndex(s => s.length < STACK);
      return i;
    }
    function tap(x, y) {
      if (over) return;
      // Spaces are smaller than a fingertip, so take the closest misplaced gem.
      let hit = -1, near = Math.max(16, cell * 1.6) ** 2;
      board.now.forEach((_, i) => {
        if (!board.isWrong(i)) return;
        const c = center(i), d = (c.x - x) ** 2 + (c.y - y) ** 2;
        if (d < near) { near = d; hit = i; }
      });
      if (hit < 0) return;
      const free = room - load();
      if (!free) { sfx.bad(); ctx.toast(jammed ? JAM : 'The loop is full. Wait for gems to drop, or use a helper.'); return; }
      board.patch(hit, Math.min(free, HANDFUL)).forEach((i, n) => {
        const k = board.lift(i);
        paint(i);
        const gem = { k, ready: false }, from = center(i);
        slots[bestSlot(k)].push(gem);
        flights.push({ k, from: () => from, to: () => slotAt(slots.findIndex(q => q.includes(gem))), t: -n * 0.05, speed: 2.6, done() { gem.ready = true; } });
      });
      sfx.pour();
      report();
    }
    /** A stack passing the gate lets go of every gem that has a gap waiting. */
    function gate(s) {
      let n = 0;
      slots[s] = slots[s].filter(gem => {
        if (!gem.ready || !board.needs(gem.k)) return true;
        flyTo(gem.k, slotAt(s), board.claim(gem.k), n++ * 0.12);
        return false;
      });
    }
    function useWand() {
      if (!wands) return;
      if (flights.length) { ctx.toast('Wait for the gems to settle'); return; }
      if (!load()) { ctx.toast('Lift a patch first, then the wand can place it'); return; }
      let n = 0;
      slots.forEach((stack, s) => {
        for (const gem of stack) {
          let from = slotAt(s);
          for (const step of board.chain(gem.k)) { paint(step.to); flyTo(step.k, from, step.to, n++ * 0.03); from = center(step.to); }
        }
      });
      slots = slots.map(() => []);
      wands--;
      jammed = false;
      wand.set({ label: `Wand ${wands}`, disabled: !wands });
      sfx.done();
      report();
    }
    function addRoom() {
      room += EXTRA;
      for (let n = 0; n < EXTRA / STACK; n++) slots.push([]);
      jammed = false;
      more.set({ disabled: true });
      resize();
      sfx.good(4);
    }
    function checkJam() {
      if (jammed || over || flights.length || load() < room) return;
      if (slots.some(s => s.some(gem => board.needs(gem.k)))) return;
      jammed = true;
      wands = Math.max(wands, 1);
      wand.set({ label: `Wand ${wands}`, disabled: false });
      wand.nudge();
      ctx.toast(JAM);
    }

    // ---------- clock ----------
    function step(dt) {
      const before = offset, turn = dt / LAP * (load() > room * 0.7 ? 2 : 1);   // a crowded loop runs faster
      offset = (offset + turn) % 1;
      for (let s = 0; s < slots.length; s++) {
        if (slots[s].length && (before + s / slots.length) % 1 + turn >= 1) gate(s);
      }
      for (const f of [...flights]) {
        f.t += dt * f.speed;
        if (f.t >= 1) { flights.splice(flights.indexOf(f), 1); f.done(); }
      }
      if (!calm.matches && twinkles.length < 5 && Math.random() < dt * 5) {
        const i = Math.floor(Math.random() * target.length);
        if (board.now[i] === target[i]) twinkles.push({ i, t: 0 });
      }
      for (const w of [...twinkles]) if ((w.t += dt * 1.3) >= 1) twinkles.splice(twinkles.indexOf(w), 1);
      if (peek > 0) peek -= dt;
      if (shine >= 0) shine += dt;
    }
    function draw() {
      if (!loop) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const side = cell * size;
      g.fillStyle = '#6C63B5'; g.fillRect(ox - 2, oy - 2, side + 4, side + 4);
      if (peek > 0) {
        target.forEach((k, i) => {
          const cx = i % size, cy = Math.floor(i / size);
          drawSet(g, ox + edge[cx] / dpr, oy + edge[cy] / dpr, (edge[cx + 1] - edge[cx]) / dpr, (edge[cy + 1] - edge[cy]) / dpr, GEMS[k]);
        });
      } else g.drawImage(pic, ox, oy, side, side);
      g.fillStyle = '#FFFFFF';
      for (const { i, t } of twinkles) { const c = center(i); star(g, c.x, c.y, Math.sin(t * Math.PI) * Math.max(7, cell)); }
      if (shine >= 0 && shine < 1.2) {
        g.save();
        g.beginPath(); g.rect(ox, oy, side, side); g.clip();
        g.translate(ox + side * (shine * 1.9 - 0.5), oy); g.rotate(0.4);
        g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(0, -side, side * 0.16, side * 3);
        g.restore();
      }
      // loop
      const { half, r, upright } = loop, x = 0, y = 0;
      g.save();
      g.translate(loop.x, loop.y);
      if (upright) g.rotate(-Math.PI / 2);
      const track = (w, c) => {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath();
        g.moveTo(x - half, y - r); g.lineTo(x + half, y - r); g.arc(x + half, y, r, -Math.PI / 2, Math.PI / 2);
        g.lineTo(x - half, y + r); g.arc(x - half, y, r, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.stroke();
      };
      track(40, '#8F86D8'); track(36, '#F4F2FF'); track(28, '#6C63B5');
      g.strokeStyle = '#4B4391'; g.lineWidth = 3; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const n of [0, 7]) { g.beginPath(); g.moveTo(x - 8, y - r - 23 - n); g.lineTo(x, y - r - 29 - n); g.lineTo(x + 8, y - r - 23 - n); g.stroke(); }
      g.restore();
      const n = load();
      g.fillStyle = n >= room ? '#B3212C' : '#2B2560';
      g.font = `800 ${Math.min(20, r * 0.7)}px ui-rounded, "Segoe UI", Roboto, system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (upright) { g.fillText(n, loop.x, loop.y - 11); g.fillText(room, loop.x, loop.y + 13); g.fillRect(loop.x - 11, loop.y, 22, 2); }
      else g.fillText(`${n}/${room}`, loop.x, loop.y);
      const gemAt = (k, px0, py0, z = 1) => g.drawImage(big[k], px0 - bigSize * z / 2, py0 - bigSize * z / 2, bigSize * z, bigSize * 1.2 * z);
      const lift = bigSize * 0.17;
      slots.map((stack, s) => ({ stack, p: slotAt(s) })).sort((a, b) => a.p.y - b.p.y).forEach(({ stack, p }) => {
        stack.filter(q => q.ready).forEach((q, h) => gemAt(q.k, p.x, p.y + lift - h * lift));
      });
      for (const f of flights) {
        const t = Math.max(0, f.t), e = t * t * (3 - 2 * t), a = f.from(), b = f.to();
        gemAt(f.k, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e, 0.55);
      }
    }

    canvas.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault();
      const box = canvas.getBoundingClientRect();
      tap((e.clientX - box.left) * W / box.width, (e.clientY - box.top) * H / box.height);
    });
    const watcher = new ResizeObserver(() => { resize(); draw(); });
    watcher.observe(canvas);
    resize();

    let frame, last = performance.now(), wait = 0;
    const tick = time => {
      const dt = Math.min(0.05, Math.max(0, time - last) / 1000);
      last = time;
      if (window.devicePixelRatio !== seen) resize();
      step(dt);
      draw();
      if ((wait += dt) > 0.5) { wait = 0; checkJam(); }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return {
      destroy() { cancelAnimationFrame(frame); watcher.disconnect(); },
      solve() {
        flights.length = 0;
        slots = slots.map(() => []);
        board.now = target.slice();
        target.forEach((_, i) => paint(i));
        finish();
      },
    };
  },
};
