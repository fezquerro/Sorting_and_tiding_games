// Tidy Rooms: tap things to tidy them. Two categories are open at a time; when one is finished the next
// comes up. Only things with nothing on top can be taken, and a tray holds three that have to wait.
// The room is bigger than the screen: drag to look around. The boxes and the tray stay where they are.
import { sfx, replay, levelRand, darker as dk, lighter as lt } from '../core.js';
import { drawItem, itemName } from '../art.js';
import { ROOMS, TOYS } from './rooms.js';
import { scene, spots } from './scenes.js';
import { shade } from '../things.js';

const OPEN = 2;    // categories that are open at once
const SPARE = 3;   // spaces for things that have to wait
const ZOOM = 1.3;  // size of things on the floor
const MOST = 240;  // things in a room, when the screen is big enough; every level is equally hard
const EACH = 8;    // things in a category, on average: fewer makes more categories
const ASK = [3, 6];   // fewest and most things that a box asks for. A category with more things comes back later
const TIMES = 3;   // how often a category can come up in a level
const LAYERS = 3;  // how many layers of things lie on top of each other
const RISK = 0.85; // how often a careless player should get stuck, from 0 to 1
const PILE = 0, WAIT = 1, HOME = 2;   // where a thing is

const roomFor = level => ROOMS[(level - 1) % ROOMS.length];
/** The tutorial, in the playroom: categories, things in each, and how often a careless player gets stuck. `near` is how far from the middle and from the boxes things lie, to keep them in view. */
const LESSONS = [
  { zones: 3, each: 3, risk: 0, near: [145, 330], text: 'Two boxes are open. Tap the toys that belong in them. A full box makes room for the next one.' },
  { zones: 5, each: 4, risk: 0, text: 'Drag to look around the room. A toy for a later box waits on the tray, which holds three.' },
  { zones: 6, each: 5, risk: 0.2, heap: 0.2, near: [190, 400], text: 'Take what lies on top first. Stuck? The bulb shows a good move and the arrow goes one step back.' },
];
const LESSON_ROOM = 5;   // the level that is in the playroom

// ---------- rules, without any drawing ----------
const masks = new Map();
const maskKey = (x, y) => (Math.round(x / 2) + 40) * 80 + Math.round(y / 2) + 40;
/** Which points of a 52 x 52 square the drawing covers, in steps of 2. */
function maskOf(id) {
  const kind = id.split(':')[0];   // the colour makes no difference
  if (masks.has(kind)) return masks.get(kind);
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-200px;top:0;visibility:hidden';
  box.innerHTML = `<svg width="100" height="100">${drawItem(id)}</svg>`;
  document.body.append(box);
  // paint the outlines on a small canvas and read which points got colour
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 53;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  for (const s of box.querySelectorAll('path,rect,circle,ellipse')) {
    const style = getComputedStyle(s), m = s.getCTM(), num = name => Number(s.getAttribute(name) ?? 0);
    pen.setTransform(m.a, m.b, m.c, m.d, m.e + 26, m.f + 26);
    const shape = new Path2D(s.tagName === 'path' ? s.getAttribute('d') : undefined);
    if (s.tagName === 'rect') shape.rect(num('x'), num('y'), num('width'), num('height'));
    else if (s.tagName !== 'path') shape.ellipse(num('cx'), num('cy'), num('rx') || num('r'), num('ry') || num('r'), 0, 0, 7);
    pen.lineWidth = parseFloat(style.strokeWidth) || 1;
    if (style.fill !== 'none') pen.fill(shape);
    if (style.stroke !== 'none') pen.stroke(shape);
  }
  const { data } = pen.getImageData(0, 0, 53, 53);
  const points = [], hit = new Uint8Array(6400);
  for (let y = -26; y <= 26; y += 2) for (let x = -26; x <= 26; x += 2) {
    if (data[((y + 26) * 53 + x + 26) * 4 + 3] > 100) { points.push([x, y]); hit[maskKey(x, y)] = 1; }
  }
  box.remove();
  const mask = { points, hit };
  masks.set(kind, mask);
  return mask;
}
/** True when the two drawings really overlap, not just their boxes. */
function touching(a, b) {
  const dx = (a.x - b.x) / ZOOM, dy = (a.y - b.y) / ZOOM;
  if (Math.hypot(dx, dy) > 62) return false;
  // turn a point of a by a's tilt, move it over to b and turn it back by b's tilt
  const r = a.tilt * Math.PI / 180, q = b.tilt * Math.PI / 180;
  const c = Math.cos(r - q), s = Math.sin(r - q), cq = Math.cos(q), sq = Math.sin(q);
  const mx = dx * cq + dy * sq, my = dy * cq - dx * sq;
  const other = maskOf(b.id).hit;
  let n = 0;
  for (const [x, y] of maskOf(a.id).points) {
    if (other[maskKey(x * c - y * s + mx, x * s + y * c + my)] && ++n > 5) return true;
  }
  return false;
}
/** True when the drawing of a thing on the floor covers the point, give or take `slack` units. */
function covered(t, x, y, slack = 0) {
  const r = -t.tilt * Math.PI / 180, dx = (x - t.pileX) / ZOOM, dy = (y - t.pileY) / ZOOM;
  if (Math.hypot(dx, dy) > 36) return false;
  const px = dx * Math.cos(r) - dy * Math.sin(r), py = dx * Math.sin(r) + dy * Math.cos(r), { hit } = maskOf(t.id);
  return [[0, 0], [slack, 0], [-slack, 0], [0, slack], [0, -slack]].some(([a, b]) => hit[maskKey(px + a, py + b)]);
}

// ---------- ready-made pictures: hundreds of detailed drawings would be slow on a phone ----------
const PAD = 30;   // half the size of a picture, in units of the drawing
const pictures = new Map(), outlines = new Map();
/** Resolves to { lit, dark }: addresses of a picture of the thing and of its shadow-coloured outline. */
function pictureOf(id, px) {
  const key = `${id} ${px}`, shape = `${id.split(':')[0]} ${px}`;   // the outline is the same in every colour
  if (!pictures.has(key)) {
    const made = (async () => {
      const art = drawItem(id);
      const paints = [...new Set(art.match(/url\(#[^)]+\)/g) ?? [])].map(u => document.getElementById(u.slice(5, -1)).outerHTML).join('');
      const img = new Image();
      img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${-PAD} ${-PAD} ${2 * PAD} ${2 * PAD}"><defs>${paints}</defs>${art}</svg>`)}`;
      await img.decode();
      const paint = dark => new Promise((done, fail) => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = px;
        const pen = canvas.getContext('2d');
        pen.drawImage(img, 0, 0, px, px);
        if (dark) {
          pen.globalCompositeOperation = 'source-in';
          pen.fillStyle = '#1B1440';
          pen.fillRect(0, 0, px, px);
        }
        canvas.toBlob(b => (b ? done(URL.createObjectURL(b)) : fail(new Error('no picture'))));
      });
      if (!outlines.has(shape)) outlines.set(shape, paint(true));
      const [lit, dark] = await Promise.all([paint(false), outlines.get(shape)]);
      return { lit, dark };
    })();
    pictures.set(key, made);
  }
  return pictures.get(key);
}

/** `at` says where each thing is. Open boxes and free things follow from that. */
export class Rules {
  /** `boxes`: { z, size } in the order in which they come up: a category, and how many things the box asks for. */
  constructor(things, boxes) {
    this.things = things;
    // `before`: how many things of this category went into earlier boxes
    const asked = {};
    this.boxes = boxes.map(({ z, size }) => {
      const before = asked[z] ?? 0;
      asked[z] = before + size;
      return { z, size, before };
    });
    this.size = asked;   // things in each category
    // later things lie on top of earlier ones
    this.above = things.map(() => []);
    this.below = things.map(() => []);
    for (let n = 0; n < things.length; n++) for (let m = n + 1; m < things.length; m++) {
      if (touching(things[n], things[m])) { this.above[n].push(m); this.below[m].push(n); }
    }
  }
  start() { return this.things.map(() => PILE); }
  /** How many things of each category are tidied. */
  tidied(at) {
    const home = {};
    for (let i = 0; i < at.length; i++) if (at[i] === HOME) home[this.things[i].z] = (home[this.things[i].z] ?? 0) + 1;
    return home;
  }
  /** How many things are in box b. */
  done(at, b) { return this.filled(b, this.tidied(at)); }
  filled(b, home) { const { z, size, before } = this.boxes[b]; return Math.max(0, Math.min(size, (home[z] ?? 0) - before)); }
  /** The first two boxes that are not full. They are never of the same category. */
  open(at, home = this.tidied(at)) {
    const on = [];
    for (let b = 0; b < this.boxes.length && on.length < OPEN; b++) {
      if (this.filled(b, home) < this.boxes[b].size && !on.some(o => this.boxes[o].z === this.boxes[b].z)) on.push(b);
    }
    return on;
  }
  /** The categories that are open. */
  wanted(at, home) { return this.open(at, home).map(b => this.boxes[b].z); }
  covers(at, n) { return this.above[n].filter(m => at[m] === PILE); }
  free(at, n) { return at[n] === WAIT || (at[n] === PILE && this.above[n].every(m => at[m] !== PILE)); }
  waiting(at) { return at.filter(v => v === WAIT).length; }
  /**
   * Puts things into the open boxes for as long as it can, and returns the moves made. When a box needs only some of the
   * things, those from the tray go first and then those with most below them. That is a good choice, but not always the best:
   * with `sure` it only fills boxes that take all that is left of their category, which never hurts.
   */
  settle(at, sure = false) {
    const moves = [], home = this.tidied(at), lids = at.map(() => 0);   // lids: things lying on top
    at.forEach((v, n) => { if (v === PILE) for (const m of this.below[n]) lids[m]++; });
    for (;;) {
      const on = this.open(at, home).filter(b => !sure || this.boxes[b].before + this.boxes[b].size === this.size[this.boxes[b].z]).map(b => this.boxes[b].z);
      if (!on.length) return moves;
      let best = -1, most = -1;
      for (let n = 0; n < at.length; n++) {
        if (at[n] === HOME || !on.includes(this.things[n].z) || (at[n] === PILE && lids[n])) continue;
        const use = at[n] === WAIT ? 999 : this.use(at, n);
        if (use > most) { most = use; best = n; }
      }
      if (best < 0) return moves;
      if (at[best] === PILE) for (const m of this.below[best]) lids[m]--;
      at[best] = HOME;
      home[this.things[best].z] = (home[this.things[best].z] ?? 0) + 1;
      moves.push([best, HOME]);
    }
  }
  /** How many things lie below. */
  use(at, n) { return this.below[n].reduce((sum, m) => sum + (at[m] === PILE ? 1 : 0), 0); }
  /** Every move from here. */
  choices(at) {
    const on = this.wanted(at), room = this.waiting(at) < SPARE, out = [];
    this.things.forEach((t, n) => {
      if (at[n] === HOME || !this.free(at, n)) return;
      if (on.includes(t.z)) out.push([n, HOME]);
      else if (room && at[n] === PILE) out.push([n, WAIT]);
    });
    return out;
  }
  /** Moves that finish the room from here, or null when none are found. `limit` is how many positions it may look at. */
  solve(from, limit = 2500) { return this.search(from, limit, false) ?? (limit > 100 ? this.search(from, limit, true) : null); }
  /** With `sure` it also tries which things to put into a box. */
  search(from, limit, sure) {
    const seen = new Set();
    const go = before => {
      const at = before.slice(), moves = this.settle(at, sure);
      if (at.every(v => v === HOME)) return moves;
      const key = at.join('');
      if (seen.has(key) || seen.size > limit) return null;
      seen.add(key);
      const options = this.choices(at);
      if (sure) options.sort((p, q) => q[1] - p[1] || this.use(at, q[0]) - this.use(at, p[0]));   // boxes first
      for (const [n, to] of options) {
        const next = at.slice();
        next[n] = to;
        const rest = go(next);
        if (rest) return [...moves, [n, to], ...rest];
      }
      return null;
    };
    return go(from);
  }
  /** Share of careless games that get stuck, from 0 to 1. */
  risk(rand, games = 16) {
    let stuck = 0;
    for (let i = 0; i < games; i++) {
      const at = this.start();
      for (;;) {
        this.settle(at);
        if (at.every(v => v === HOME)) break;
        const options = this.choices(at);
        if (!options.length) { stuck++; break; }
        const [n, to] = options[Math.floor(rand() * options.length)];
        at[n] = to;
      }
    }
    return stuck / games;
  }
}

const TINTS = ['red', 'blue', 'yellow', 'green', 'orange', 'violet', 'pink', 'aqua'];
/** The categories of a level and the things in them. */
function stock(level, most = MOST, lesson = null) {
  const rand = levelRand(lesson ? 'rooms-learn' : 'rooms-stock', level);
  const own = rand.shuffle(roomFor(lesson ? LESSON_ROOM : level).zones.slice());
  const count = lesson ? lesson.zones : Math.min(TOYS.length, Math.round(most / EACH));
  // the categories of this room, and others to get enough of them
  const all = lesson ? own : rand.shuffle([...own, ...rand.shuffle(TOYS.filter(([name]) => !own.some(z => z[0] === name)))].slice(0, count));
  // how many things each box asks for: one box for every category, and more for some until there are enough things
  const parts = Array.from({ length: count }, () => [lesson ? lesson.each : rand.int(...ASK)]);
  let left = lesson ? 0 : most - parts.flat().reduce((sum, size) => sum + size, 0);
  while (left >= ASK[0]) {
    const size = Math.min(left, rand.int(...ASK)), some = parts.filter(list => list.length < TIMES);
    if (!some.length) break;
    some[rand.int(0, some.length - 1)].push(size);
    left -= size;
  }
  const zones = all.slice(0, count).map(([name, ...kinds], z) => {
    const tints = rand.shuffle(TINTS);
    return { name, parts: parts[z], items: Array.from({ length: parts[z].reduce((sum, size) => sum + size, 0) }, (_, i) => kinds[i % kinds.length].replace('*', tints[i % tints.length])) };
  });
  return { zones, things: zones.flatMap((zone, z) => zone.items.map(id => ({ id, z }))) };
}

/** The boxes of a level in the order in which they come up: the same category does not come back at once, and the next box asks for another number. */
function queue(zones, rand) {
  const boxes = rand.shuffle(zones.flatMap(({ parts }, z) => parts.map(size => ({ z, size }))));
  boxes.forEach((_, i) => {
    const last = boxes.slice(Math.max(0, i - 4), i).map(b => b.z);
    const fits = (b, n) => n >= i && !last.includes(b.z), other = boxes.findIndex((b, n) => fits(b, n) && b.size !== boxes[i - 1]?.size);
    const j = other < 0 ? boxes.findIndex(fits) : other;
    if (j > i) [boxes[i], boxes[j]] = [boxes[j], boxes[i]];
  });
  return boxes;
}

/** Where everything goes on a screen of w by h pixels, in drawing units. `top` is where the header ends. */
function layout(w, h, top, bar) {
  const tall = h > w;
  const W = tall ? Math.max(360, 600 * w / h) : 500 * w / h;
  const px = W / w, H = h * px;             // units in a pixel
  const k = tall ? W / 360 : Math.min(1, (w - 340) * px / 548);   // size of the boxes and the tray
  const y = tall ? top * px : 8 * px;
  const left = tall ? 0 : (W - 548 * k) / 2;
  const signs = [[left + 8 * k, y], [left + 184 * k, y]];
  const tray = tall ? [W / 2, y + 114 * k] : [left + 454 * k, y + 42 * k];
  const ui = tall ? y + 142 * k : y + 84 * k;   // where boxes and tray end
  const area = roomSize(W, H, Math.ceil(ui / 10) * 10);
  return { W, H, k, signs, tray, area, depth: area.H + bar * px };   // the bar of admin mode or the tutorial needs some floor under it
}
/** The whole room for a screen of W by H units: you see a part of it at a time. */
function roomSize(W, H, ui) {
  const wide = Math.ceil(Math.max(640, W * 1.2) / 20) * 20;
  return { W: wide, H: Math.ceil(Math.max(H * 1.35, ui + wide / 4 + 440) / 20) * 20, ui };
}
const PHONE = roomSize(360, 780, 230);       // an ordinary phone, for admin mode's check and pictures
const corner = area => area.ui + 4;          // height at which the walls and the floor meet
/** Highest place for a thing at x: in front of the furniture along the walls. */
function floorTop(area, x) {
  const dx = x - area.W / 2;
  const depth = dx < -215 ? 76 : dx < 0 ? 88 : dx > 212 ? 34 : 66;
  return Math.max(area.ui + 36, corner(area) + Math.abs(dx) / 2 + depth);
}

const piles = new Map();
/** Throws things on the floor until they can be tidied and are about as hard as the level should be. */
export function makePile(level, area = PHONE, lesson = null) {
  const key = [level, area.W, area.H, area.ui, !!lesson].join();
  if (piles.has(key)) return piles.get(key);
  const rand = levelRand('rooms-pile', level);
  const want = lesson ? lesson.risk : RISK;
  const [x0, x1, y1] = lesson?.near ? [area.W / 2 - lesson.near[0], area.W / 2 + lesson.near[0], area.ui + lesson.near[1]] : [28, area.W - 28, area.H - 34];   // where things can lie
  const ledges = lesson ? [] : spots(roomFor(level)).map(([x, y]) => [Math.round(x + area.W / 2), Math.round(y + corner(area)) - 12])
    .filter(([x, y]) => x > 24 && x < area.W - 24 && y > area.ui + 24);
  // small screens get fewer things, so that they do not end up in one heap
  let room = 0;
  for (let x = 30; x < area.W - 28; x += 10) room += 10 * Math.max(0, area.H - 34 - floorTop(area, x));
  const most = Math.max(120, Math.min(MOST, Math.floor(room / 1400)));
  let best = null, heap = lesson?.heap ?? 0, mix = lesson ? 0.2 : 0.5;   // share of things thrown onto others, and how mixed up they are
  for (let go = 0; go < 40; go++) {
    const { zones, things } = stock(level, most, lesson);
    // things for early boxes lie mostly on top; the more that is mixed up, the harder it gets
    const boxes = queue(zones, rand), mess = boxes.length * mix;
    const turns = zones.map((_, z) => boxes.flatMap((b, i) => (b.z === z ? Array(b.size).fill(i) : [])));
    things.forEach(t => { t.key = rand() * mess - turns[t.z].pop(); });
    things.sort((p, q) => p.key - q.key);
    const layer = Math.ceil(things.length / (lesson ? 1 : LAYERS));
    things.forEach((t, n) => {
      t.tilt = rand.int(-32, 32);
      if (n < ledges.length) { [t.x, t.y] = ledges[n]; t.tilt = rand.int(-10, 10); return; }
      if (n > ledges.length + 4 && rand() < heap) {
        // half on top of something that lies on the floor already
        const u = things[rand.int(ledges.length, n - 1)], turn = rand() * 6.283, off = rand.int(26, 46);
        const x = Math.round(u.x + Math.cos(turn) * off), y = Math.round(u.y + Math.sin(turn) * off);
        if (x >= x0 && x <= x1 && y <= y1 && y >= floorTop(area, x)) { t.x = x; t.y = y; return; }
      }
      // of a few random places take the emptiest in this layer, so that every layer covers the whole floor
      const mates = things.slice(n - n % layer, n);
      let far = -1;
      for (let i = 0; i < 4;) {
        const x = rand.int(x0, x1), y = rand.int(area.ui + 36, y1);
        if (y < floorTop(area, x)) continue;
        i++;
        const near = Math.min(999, ...mates.map(u => Math.hypot(u.x - x, u.y - y)));
        if (near > far) { far = near; t.x = x; t.y = y; }
      }
    });
    const rules = new Rules(things, boxes);
    const fine = rules.solve(rules.start(), 60), risk = fine ? rules.risk(rand) : 1, off = Math.abs(risk - want);
    // the next try is looser when this one was too hard, and the other way round
    if (risk > want) { heap = Math.max(0, heap - 0.05); mix = Math.max(0.15, mix * (fine ? 0.94 : 0.8)); } else { if (lesson) heap = Math.min(0.8, heap + 0.05); mix = Math.min(1.2, mix * 1.06); }
    if (!fine) continue;
    if (!best || off < best.off) best = { zones, things, rules, risk, off };
    if (off < (lesson ? 0.1 : 0.16) || (go > 14 && off < 0.25)) break;
  }
  piles.set(key, best);
  return best;
}

const ACCENTS = ['#F0788C', '#4C9FE0', '#4FB36E', '#9B7BE0', '#EE9440', '#3DB0AC', '#D8699F'];
/** A category as an open box, 168 by 82: examples look out of it, with the name and progress in front. */
function sign(zone, c) {
  const deep = dk(c, .45), list = zone.items.slice(0, 3), gap = list.length === 3 ? 44 : 56;
  return `<g stroke-linejoin="round">
    <rect x="5" y="76" width="158" height="9" rx="4.5" fill="#1B1440" opacity=".2"/>
    <rect x="7" y="17" width="154" height="24" rx="5" fill="${deep}" stroke="${deep}" stroke-width="2"/>
    ${list.map((id, i) => `<g transform="translate(${84 + (i - (list.length - 1) / 2) * gap} 18) scale(.68)">${drawItem(id)}</g>`).join('')}
    <path d="M5 34H163L158 75Q157 82 150 82H18Q11 82 10 75z" fill="${shade('V', c)}" stroke="${deep}" stroke-width="2"/>
    <rect x="1" y="30" width="166" height="11" rx="5" fill="${shade('V', lt(c, .25))}" stroke="${deep}" stroke-width="2"/><path d="M7 34H161" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".6"/>
    <text class="name" x="84" y="58" text-anchor="middle" stroke="${deep}">${zone.name}</text>
    <rect x="44" y="63" width="80" height="15" rx="7.5" fill="${deep}"/><rect class="bar" x="44" y="63" width="80" height="15" rx="7.5" fill="${lt(c, .15)}"/>
    <text class="count" x="84" y="75" text-anchor="middle" stroke="${deep}"></text>
    <g class="tick"><circle cx="150" cy="24" r="12" fill="#2F9E55" stroke="#fff" stroke-width="2"/><path d="M144.500 24l4 4 7-8" fill="none" stroke="#fff" stroke-width="3.200" stroke-linecap="round"/></g>
    <rect class="flash" x="2" y="2" width="164" height="80" rx="12" fill="#FFE26B"/>
  </g>`;
}
const SLOT = 66;   // distance between tray spaces
const trayArt = () => `<rect x="-106" y="-25" width="212" height="58" rx="17" fill="#1B1440" opacity=".2"/><rect x="-106" y="-28" width="212" height="56" rx="17" fill="${shade('V', '#C98F5F')}" stroke="#6B4130" stroke-width="2"/>
  <rect x="-100" y="-23" width="200" height="46" rx="12" fill="#FFF3E0" stroke="#6B4130" stroke-width="1.200"/>
  ${[-1, 0, 1].map(i => `<rect x="${i * SLOT - 30}" y="-20" width="60" height="40" rx="9" fill="#E7C9BC" stroke="#B98E80" stroke-width="1.500"/><path d="M${i * SLOT - 22}-17h44" stroke="#8E6257" stroke-width="2" stroke-linecap="round" opacity=".35"/>`).join('')}
  <rect class="flash" x="-106" y="-28" width="212" height="56" rx="17" fill="#FFE26B"/>`;

export default {
  id: 'rooms',
  title: 'Tidy Rooms',
  how: 'Tap what belongs in the two boxes',
  lessons: LESSONS,
  cheer: level => `${roomFor(level).name} is spotless`,

  admin: {
    label(level) { const { zones, things } = makePile(level) ?? stock(level); return `${roomFor(level).name}, ${things.length} things in ${zones.length} categories`; },
    thumb: level => `<svg viewBox="100 120 440 440">${scene(roomFor(level), PHONE.W / 2, corner(PHONE))}</svg>`,
    check: level => (makePile(level) ? '' : 'has no pile that can be tidied'),
  },

  create(ctx) {
    const { lesson } = ctx, room = roomFor(lesson ? LESSON_ROOM : ctx.level);
    const box = ctx.host.getBoundingClientRect();
    const plan = layout(box.width, box.height, ctx.host.parentElement.querySelector('.status').getBoundingClientRect().bottom - box.top, ctx.admin ? 62 : lesson ? 130 : 0);
    const { W, H, k } = plan;
    const pile = makePile(ctx.level, plan.area, lesson) ?? makePile(ctx.level, PHONE, lesson);
    const { rules, zones } = pile;
    const RW = plan.area.W, RH = plan.depth;     // size of the whole room
    const things = pile.things.map((t, n) => ({ ...t, n, pileX: t.x, pileY: t.y }));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let at = rules.start();
    let space = things.map(() => null);          // which tray space a waiting thing has
    let signs = rules.open(at);                  // which of rules.boxes is on each place, null when none are left
    const boardOf = t => signs.findIndex(b => b !== null && rules.boxes[b].z === t.z);   // the place that takes this thing, or -1
    const drawn = [];                            // what each box shows now; a new one comes a moment later
    const past = [];                             // earlier { at, space, signs }, for Undo
    let over = false;

    ctx.host.innerHTML = `<div class="world"><svg class="backdrop" viewBox="0 0 ${RW} ${RH}" aria-hidden="true">${scene(room, RW / 2, corner(plan.area))}</svg>
    <svg class="room" viewBox="0 0 ${RW} ${RH}">
      <g data-layer="floor" class="wait">${things.map(t => `<g class="thing" data-n="${t.n}"></g>`).join('')}</g>
    </svg></div>
    <div class="veil" style="--wall:${room.wall}"></div>
    ${['left', 'right', 'up', 'down'].map(side => `<i class="more ${side}" aria-hidden="true"></i>`).join('')}
    <svg class="room over" viewBox="0 0 ${W} ${H}">
      <g style="pointer-events:none">${plan.signs.map(([x, y]) => `<g class="sign" transform="translate(${x} ${y}) scale(${k})"></g>`).join('')}
        <g class="tray" transform="translate(${plan.tray}) scale(${k})">${trayArt()}</g></g>
      <g data-layer="air"></g>
    </svg>`;
    const world = ctx.host.querySelector('.world');
    const svg = world.querySelector('.room');
    const veil = ctx.host.querySelector('.veil');         // hides what slides behind the boxes and the tray
    const upper = ctx.host.querySelector('.over');        // a layer of its own, so that flying things do not repaint the floor
    const floor = svg.querySelector('[data-layer=floor]');
    const air = upper.querySelector('[data-layer=air]');   // things on the tray or on their way
    const boards = [...upper.querySelectorAll('.sign')];
    const tray = upper.querySelector('.tray');

    // ---------- looking around ----------
    const cam = { x: (RW - W) / 2, y: 0 };       // the point of the room at the top left of the screen, in units
    let view = { s: 1, x: 0, y: 0 };             // pixels in a unit, and the empty edge when the screen was turned
    let gliding = 0;
    const between = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
    function look(x, y) {
      const ex = view.x / view.s, ey = view.y / view.s;
      const loX = ex, hiX = RW - W - ex, loY = ey, hiY = RH - H - ey;
      cam.x = between(x, loX, hiX);
      cam.y = between(y, loY, hiY);
      world.style.transform = `translate3d(${view.x - cam.x * view.s}px, ${view.y - cam.y * view.s}px, 0)`;
      veil.style.opacity = between(cam.y / 50, 0, 1);
      const more = { left: cam.x - loX, right: hiX - cam.x, up: cam.y - loY, down: hiY - cam.y };
      for (const side in more) ctx.host.querySelector(`.more.${side}`).classList.toggle('on', more[side] > 12);
    }
    /** Keeps the room in step with the boxes, which the browser scales to fit, also when the phone is turned. */
    function fit() {
      const { clientWidth: w, clientHeight: h } = ctx.host;
      if (!w || !h) return;
      const s = Math.min(w / W, h / H);
      view = { s, x: (w - W * s) / 2, y: (h - H * s) / 2 };
      world.style.width = `${RW * s}px`;
      world.style.height = `${RH * s}px`;
      ctx.host.style.setProperty('--ui', `${view.y + plan.area.ui * s}px`);
      look(cam.x, cam.y);
    }
    const halt = () => { cancelAnimationFrame(gliding); gliding = 0; };
    function glideTo(x, y, then = () => {}) {
      halt();
      if (calm) { look(x, y); then(); return; }
      const from = { ...cam }, began = performance.now();
      const step = now => {
        const p = Math.min(1, Math.max(0, (now - began) / 380)), q = 1 - (1 - p) ** 3;
        look(from.x + (x - from.x) * q, from.y + (y - from.y) * q);
        gliding = p < 1 ? requestAnimationFrame(step) : 0;
        if (p === 1) then();
      };
      gliding = requestAnimationFrame(step);
    }
    /** Goes on a little after a quick swipe. Speeds are in units per millisecond. */
    function coast(vx, vy) {
      let last = performance.now();
      const step = now => {
        const ms = Math.max(0, Math.min(50, now - last)), slow = Math.exp(-ms / 260);
        last = now;
        look(cam.x + vx * ms, cam.y + vy * ms);
        vx *= slow;
        vy *= slow;
        gliding = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(step) : 0;
      };
      gliding = requestAnimationFrame(step);
    }
    /** Brings a thing on the floor into view, and then does `then`. */
    function reveal(t, then = () => {}) {
      const x = t.pileX - cam.x, y = t.pileY - cam.y, top = plan.area.ui + 34, low = H - 50 - (RH - plan.area.H);
      if (x > 40 && x < W - 40 && y > top && y < low) { then(); return; }
      glideTo(t.pileX - W / 2, t.pileY - (top + low) / 2, then);
    }

    const place = (t, x, y) => { t.x = x; t.y = y; t.node.setAttribute('transform', `translate(${x} ${y})`); };
    const ready = new Map();   // the ready-made pictures
    function draw(t) {
      const lying = at[t.n] === PILE, pic = lying && ready.get(t.id);
      const image = (url, cls) => `<image class="${cls}" href="${url}" x="${-PAD}" y="${-PAD}" width="${2 * PAD}" height="${2 * PAD}"/>`;
      t.node.innerHTML = `<g>${lying ? '<ellipse cx="2" cy="20" rx="25" ry="13" fill="#1B1440" opacity=".13"/>' : ''}<g transform="rotate(${lying ? t.tilt : 0}) scale(${lying ? ZOOM : .86 * k})">${pic ? image(pic.lit, 'lit') + image(pic.dark, 'dark') : drawItem(t.id)}</g></g>`;
    }
    [...floor.children].forEach((node, n) => { things[n].node = node; place(things[n], things[n].x, things[n].y); });

    const [undo, hint] = ctx.setTools([
      { icon: 'undo', label: 'Undo', onTap: goBack },
      { icon: 'hint', label: 'Show me one', onTap: showOne },
    ]);

    /** Flies a thing to where `at` says it is. `board` is the sign it goes to. */
    function send(t, board, delay = 0) {
      // things on the floor move with the room, things in the air do not
      const home = at[t.n] === HOME, was = t.node.parentNode === floor, is = at[t.n] === PILE, turn = is - was;
      const fromX = t.x + turn * cam.x, fromY = t.y + turn * cam.y;
      t.node.getAnimations({ subtree: true }).forEach(a => a.cancel());
      t.node.classList.remove('under');
      draw(t);
      if (at[t.n] === PILE) {
        // keep the order on the floor: later things stay on top
        floor.insertBefore(t.node, [...floor.children].find(o => Number(o.dataset.n) > t.n) ?? null);
        place(t, t.pileX, t.pileY);
      } else {
        air.append(t.node);
        if (home) place(t, plan.signs[board][0] + 84 * k, plan.signs[board][1] + 26 * k); else place(t, plan.tray[0] + (space[t.n] - 1) * SLOT * k, plan.tray[1]);
      }
      t.node.classList.toggle('placed', home);
      if (calm) { t.node.style.opacity = home ? 0 : ''; return; }
      t.node.style.opacity = '';
      const lift = Math.min(fromY, t.y) - 26;
      const fly = t.node.animate([
        { transform: `translate(${fromX}px, ${fromY}px)` },
        { transform: `translate(${(fromX + t.x) / 2}px, ${home ? (fromY + t.y) / 2 - 20 : lift}px)`, offset: .5 },
        { transform: `translate(${t.x}px, ${t.y}px)` },
      ], { duration: 380, delay, easing: 'ease-in-out', fill: 'backwards' });
      if (home) {
        t.node.firstElementChild.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)', offset: .4 }, { transform: 'scale(.45)' }], { duration: 380, delay, fill: 'both' });
        fly.onfinish = () => { t.node.style.opacity = 0; };
      }
    }

    function showSign(i, drop) {
      const b = signs[i];
      drawn[i] = b;
      boards[i].innerHTML = b === null ? '' : sign(zones[rules.boxes[b].z], ACCENTS[b % ACCENTS.length]);
      if (drop && b !== null) boards[i].firstElementChild.classList.add('drop');
      count(i);
    }
    function count(i) {
      const b = drawn[i];
      if (b === null || b === undefined) return;
      const n = rules.done(at, b), { size } = rules.boxes[b];
      boards[i].querySelector('.bar').setAttribute('width', n ? Math.max(15, 80 * n / size) : 0);
      boards[i].querySelector('.count').textContent = `${n} of ${size}`;
      boards[i].classList.toggle('full', n === size);
    }
    function refresh(now) {
      things.forEach((t, n) => {
        t.node.classList.toggle('under', at[n] === PILE && !rules.free(at, n));
      });
      signs.forEach((b, i) => {
        if (drawn[i] === b || over) { count(i); return; }
        if (now) { showSign(i, false); return; }
        count(i);   // first show the old sign as finished
        ctx.later(() => { if (drawn[i] !== signs[i]) showSign(i, true); }, 620);
      });
      undo.set({ disabled: over || !past.length });
      hint.set({ disabled: over });
    }

    /** Puts a new box in the place of every full one. Returns true when something changed. */
    function nextSigns() {
      let changed = false;
      signs = signs.map(b => {
        if (b === null || rules.done(at, b) < rules.boxes[b].size) return b;
        changed = true;
        return null;
      });
      if (!changed) return false;
      const coming = rules.open(at).filter(b => !signs.includes(b));
      signs = signs.map(b => b ?? coming.shift() ?? null);
      return true;
    }
    function move(t) {
      past.push({ at: at.slice(), space: space.slice(), signs: signs.slice() });
      const board = boardOf(t);
      if (board < 0) {
        let gap = 0;
        while (space.includes(gap)) gap++;
        space[t.n] = gap;
        at[t.n] = WAIT;
        send(t);
        const gaps = SPARE - rules.waiting(at);
        sfx.drop();
        ctx.status(gaps ? `${gaps} ${gaps === 1 ? 'space' : 'spaces'} left on the tray` : 'The tray is full now');
      } else {
        at[t.n] = HOME;
        send(t, board);
        sfx.good(rules.done(at, signs[board]));
        ctx.status(`${at.filter(v => v !== HOME).length} left to tidy`);
        // a full box makes room for the next one, and things on the tray may belong to it
        for (let wait = 700; nextSigns(); wait += 300) {
          sfx.done();
          ctx.status(`${zones[t.z].name} finished${things.some(o => o.z === t.z && at[o.n] !== HOME) ? ' for now' : ''}`);
          for (const w of things) {
            const to = boardOf(w);
            if (at[w.n] !== WAIT || to < 0 || rules.done(at, signs[to]) >= rules.boxes[signs[to]].size) continue;
            at[w.n] = HOME;
            space[w.n] = null;
            send(w, to, wait);
          }
        }
      }
      if (at.every(v => v === HOME)) { win(); return; }
      refresh();
      if (!rules.choices(at).length) {
        ctx.toast('Nothing can move any more. Undo a few steps and try another way.');
        undo.nudge();
      }
    }
    function win() {
      over = true;
      ctx.status('Everything is tidy');
      refresh();
      ctx.win(800);
    }
    function goBack() {
      if (over || !past.length) return;
      const was = past.pop(), moved = things.filter(t => was.at[t.n] !== at[t.n]);
      ({ at, space, signs } = was);
      moved.forEach(t => send(t));
      const back = moved.find(t => at[t.n] === PILE);
      if (back) reveal(back);
      sfx.pick();
      ctx.status('One step back');
      refresh(true);
    }
    function showOne() {
      if (over) return;
      const moves = rules.solve(at, 4000);
      if (!moves) {
        ctx.toast('I see no way to finish from here. Undo a few steps.');
        undo.nudge();
        return;
      }
      const t = things[moves[0][0]], board = boardOf(t);
      const show = () => {
        replay(t.node, 'wiggle');
        replay(board < 0 ? tray : boards[board], 'on');
      };
      if (at[t.n] === PILE) reveal(t, show); else show();
    }

    /** The thing whose drawing is under the finger, or else a near one that can be taken. */
    function thingAt(clientX, clientY) {
      const box = ctx.host.getBoundingClientRect();
      const x = (clientX - box.left - view.x) / view.s, y = (clientY - box.top - view.y) / view.s;   // in units on the screen
      const waits = things.find(t => at[t.n] === WAIT && Math.hypot(t.x - x, t.y - y) < 30 * k);
      if (waits) return waits;
      const lying = things.filter(t => at[t.n] === PILE && Math.hypot(t.pileX - cam.x - x, t.pileY - cam.y - y) < 50).reverse();   // the top one first
      return lying.find(t => covered(t, x + cam.x, y + cam.y)) ?? lying.find(t => rules.free(at, t.n) && covered(t, x + cam.x, y + cam.y, 7));
    }
    function tap(x, y) {
      if (over) return;
      const t = thingAt(x, y);
      if (!t || at[t.n] === HOME) return;
      // the room slides behind the boxes and the tray: what is hidden there cannot be tapped
      if (at[t.n] === PILE && y < ctx.host.getBoundingClientRect().top + view.y + plan.area.ui * view.s) return;
      if (at[t.n] === WAIT) { replay(t.node, 'wiggle'); ctx.status(`The ${itemName(t.id)} waits for its box.`); return; }
      const on = rules.covers(at, t.n);
      if (on.length) {
        sfx.bad();
        on.forEach(m => replay(things[m].node, 'wiggle'));
        ctx.status(`Something is on top of the ${itemName(t.id)}.`);
      } else if (boardOf(t) < 0 && rules.waiting(at) >= SPARE) {
        sfx.bad();
        replay(t.node, 'wiggle');
        ctx.status(`The tray is full. Look for ${signs.filter(b => b !== null).map(b => zones[rules.boxes[b].z].name).join(' or ')}.`);
      } else move(t);
    }

    // one finger: a tap takes a thing, a drag moves the room
    let drag = null;
    ctx.host.addEventListener('pointerdown', e => {
      if (e.button || drag) return;
      halt();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, camX: cam.x, camY: cam.y, on: false, trail: [] };
      // keeps the finger when it slides over the buttons or off the screen
      try { ctx.host.setPointerCapture(e.pointerId); } catch { /* already lifted */ }
    });
    ctx.host.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on && Math.hypot(dx, dy) < 9) return;
      drag.on = true;
      look(drag.camX - dx / view.s, drag.camY - dy / view.s);
      drag.trail.push([performance.now(), cam.x, cam.y]);
      if (drag.trail.length > 6) drag.trail.shift();
    });
    ctx.host.addEventListener('pointerup', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { on, trail, x, y } = drag;
      drag = null;
      if (!on) { tap(x, y); return; }
      const now = performance.now(), [t0, x0, y0] = trail[0], [t1, x1, y1] = trail.at(-1);
      if (!calm && now - t1 < 60 && t1 - t0 > 8) coast((x1 - x0) / (t1 - t0), (y1 - y0) / (t1 - t0));
    });
    ctx.host.addEventListener('pointercancel', e => { if (drag?.id === e.pointerId) drag = null; });
    ctx.host.addEventListener('wheel', e => {
      e.preventDefault();
      halt();
      const step = e.deltaMode ? 30 : 1, [dx, dy] = e.shiftKey && !e.deltaX ? [e.deltaY, 0] : [e.deltaX, e.deltaY];
      look(cam.x + dx * step / view.s, cam.y + dy * step / view.s);
    }, { passive: false });
    const keys = e => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!way || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      glideTo(cam.x + way[0] * W * .4, cam.y + way[1] * H * .3);
    };
    window.addEventListener('keydown', keys);
    const sizes = new ResizeObserver(fit);
    sizes.observe(ctx.host);
    fit();
    refresh(true);
    // show the floor when its pictures are ready, all at once. On a slow phone the last ones come later: until then, and
    // when the browser cannot make them, the drawings are used
    let gone = false;
    const px = Math.ceil(2 * PAD * ZOOM * view.s * Math.min(3, window.devicePixelRatio || 1));
    const pictured = new Set();
    const show = () => {
      if (gone) return;
      things.forEach(t => {
        if (at[t.n] !== PILE || pictured.has(t) || (!ready.has(t.id) && t.node.innerHTML)) return;
        draw(t);
        if (ready.has(t.id)) pictured.add(t);
      });
      floor.classList.remove('wait');
    };
    Promise.all([...new Set(things.map(t => t.id))].map(id => pictureOf(id, px).then(pic => ready.set(id, pic)).catch(() => {}))).then(show);
    setTimeout(() => { if (floor.classList.contains('wait')) show(); }, 1500);
    if (!lesson) {
      ctx.status('Drag to look around the room');
      ctx.later(() => { if (!past.length && !over) ctx.status(this.how); }, 4000);
    }

    return {
      solve() {
        if (over) return;
        things.forEach((t, i) => {
          if (at[t.n] === HOME) return;
          at[t.n] = HOME;
          space[t.n] = null;
          send(t, Math.max(0, boardOf(t)), (i % 12) * 25);
        });
        win();
      },
      destroy() { gone = true; halt(); sizes.disconnect(); window.removeEventListener('keydown', keys); },
    };
  },
};
