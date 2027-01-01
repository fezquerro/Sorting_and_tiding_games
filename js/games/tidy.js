// Tidy Rooms: tap things to tidy them. Two categories are open at a time; when one is finished the next
// comes up. Only things with nothing on top can be taken, and a tray holds three that have to wait.
import { sfx, replay, levelRand, darker as dk, lighter as lt } from '../core.js';
import { drawItem, itemName } from '../art.js';
import { ROOMS } from './rooms.js';
import { scene, spots } from './scenes.js';
import { shade } from '../things.js';

const OPEN = 2;    // categories that are open at once
const SPARE = 3;   // spaces for things that have to wait
const ZOOM = 1.3;  // size of things on the floor
const PILE = 0, WAIT = 1, HOME = 2;   // where a thing is

const roomFor = level => ROOMS[(level - 1) % ROOMS.length];

// ---------- rules, without any drawing ----------
const masks = new Map();
const maskKey = (x, y) => Math.round(x / 2) * 200 + Math.round(y / 2);
/** Which points of a 52 x 52 square the drawing covers, in steps of 2. */
function maskOf(id) {
  if (masks.has(id)) return masks.get(id);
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
  const points = [], hit = new Set();
  for (let y = -26; y <= 26; y += 2) for (let x = -26; x <= 26; x += 2) {
    if (data[((y + 26) * 53 + x + 26) * 4 + 3] > 100) { points.push([x, y]); hit.add(maskKey(x, y)); }
  }
  box.remove();
  const mask = { points, hit };
  masks.set(id, mask);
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
    if (other.has(maskKey(x * c - y * s + mx, x * s + y * c + my)) && ++n > 5) return true;
  }
  return false;
}
/** `at` says where each thing is. Open categories and free things follow from that. */
export class Rules {
  /** `order`: the categories in the order in which they come up. */
  constructor(things, order) {
    this.things = things;
    this.order = order;
    this.size = Array(order.length).fill(0);
    things.forEach(t => this.size[t.z]++);
    // later things lie on top of earlier ones
    this.above = things.map((t, n) => things.flatMap((u, m) => (m > n && touching(t, u) ? [m] : [])));
  }
  start() { return this.things.map(() => PILE); }
  done(at, z) { return this.things.reduce((n, t, i) => n + (t.z === z && at[i] === HOME ? 1 : 0), 0); }
  /** The first two categories that are not finished. */
  open(at) {
    const left = this.size.slice();
    for (let i = 0; i < at.length; i++) if (at[i] === HOME) left[this.things[i].z]--;
    return this.order.filter(z => left[z]).slice(0, OPEN);
  }
  covers(at, n) { return this.above[n].filter(m => at[m] === PILE); }
  free(at, n) { return at[n] === WAIT || (at[n] === PILE && this.above[n].every(m => at[m] !== PILE)); }
  waiting(at) { return at.filter(v => v === WAIT).length; }
  /** Things for an open category go home at once: that never hurts. Returns the moves made. */
  settle(at) {
    const moves = [];
    for (let again = true; again;) {
      again = false;
      const on = this.open(at);
      for (let n = 0; n < at.length; n++) {
        if (on.includes(this.things[n].z) && at[n] !== HOME && this.free(at, n)) { at[n] = HOME; moves.push([n, HOME]); again = true; }
      }
    }
    return moves;
  }
  /** Every move from here. */
  choices(at) {
    const on = this.open(at), room = this.waiting(at) < SPARE, out = [];
    this.things.forEach((t, n) => {
      if (at[n] === HOME || !this.free(at, n)) return;
      if (on.includes(t.z)) out.push([n, HOME]);
      else if (room && at[n] === PILE) out.push([n, WAIT]);
    });
    return out;
  }
  /** Moves that finish the room from here, or null when none are found. */
  solve(from, limit = 2500) {
    const seen = new Set();
    const go = before => {
      const at = before.slice(), moves = this.settle(at);
      if (at.every(v => v === HOME)) return moves;
      const key = at.join('');
      if (seen.has(key) || seen.size > limit) return null;
      seen.add(key);
      for (const [n, to] of this.choices(at)) {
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
/** The categories of a level and the things in them: three each at first, later four in more and more of them. */
function stock(level, most = 42) {
  const rand = levelRand('rooms-stock', level);
  const all = rand.shuffle(roomFor(level).zones);
  const count = Math.min(all.length, 6 + Math.floor((level - 1) / 3), Math.floor(most / 3));
  const extra = Math.min(count, Math.floor(level / 5), most - count * 3);
  const zones = all.slice(0, count).map(([name, ...kinds], z) => {
    const tints = rand.shuffle(TINTS);
    return { name, items: Array.from({ length: z < extra ? 4 : 3 }, (_, i) => kinds[i % kinds.length].replace('*', tints[i])) };
  });
  return { zones, things: zones.flatMap((zone, z) => zone.items.map(id => ({ id, z }))) };
}

/** Where everything goes on a screen of w by h pixels, in drawing units. `top` is where the header ends. */
function layout(w, h, top, admin) {
  const tall = h > w;
  const W = tall ? Math.max(360, 600 * w / h) : 500 * w / h;
  const px = W / w, H = h * px;             // units in a pixel
  const k = tall ? W / 360 : Math.min(1, (w - 340) * px / 548);   // size of the boxes and the tray
  const y = tall ? top * px : 8 * px;
  const left = tall ? 0 : (W - 548 * k) / 2;
  const signs = [[left + 8 * k, y], [left + 184 * k, y]];
  const tray = tall ? [W / 2, y + 114 * k] : [left + 454 * k, y + 42 * k];
  const ui = tall ? y + 142 * k : y + 84 * k;   // where boxes and tray end
  return { W, H, k, signs, tray, area: { W: Math.floor(W / 20) * 20, H: Math.floor((H - (admin ? 62 * px : 0)) / 20) * 20, ui: Math.ceil(ui / 10) * 10 }, middle: W / 2 };
}
const PHONE = { W: 360, H: 780, ui: 230 };   // an ordinary phone, for admin mode's check and pictures
const corner = area => area.ui + 4;          // height at which the walls and the floor meet
/** Highest place for a thing at x: in front of the furniture along the walls. */
function floorTop(area, x) {
  const dx = x - area.W / 2;
  const depth = dx < -215 || dx > 170 ? 30 : dx < 0 ? 88 : 62;
  return Math.max(area.ui + 36, corner(area) + Math.abs(dx) / 2 + depth);
}

const piles = new Map();
/** Throws things on the floor until they can be tidied and are about as hard as the level should be. */
export function makePile(level, area = PHONE) {
  const key = [level, area.W, area.H, area.ui].join();
  if (piles.has(key)) return piles.get(key);
  const rand = levelRand('rooms-pile', level);
  const want = Math.min(0.7, 0.08 + level * 0.03);
  const ledges = spots(roomFor(level)).map(([x, y]) => [Math.round(x + area.W / 2), Math.round(y + corner(area)) - 12])
    .filter(([x, y]) => x > 24 && x < area.W - 24 && y > area.ui + 24);
  // small screens get fewer things, so that they do not end up in one heap
  let room = 0;
  for (let x = 30; x < area.W - 28; x += 10) room += 10 * Math.max(0, area.H - 34 - floorTop(area, x));
  const most = Math.max(21, Math.min(42, Math.floor(room / 2300)));
  let best = null;
  for (let go = 0; go < 40; go++) {
    const { zones, things } = stock(level, most);
    // things of early categories lie mostly on top; the more that is mixed up, the harder it gets
    const order = rand.shuffle(zones.map((_, z) => z)), mess = zones.length * Math.max(0.15, (0.35 + level * 0.03) * (1 - go / 30));
    things.forEach(t => { t.key = rand() * mess - order.indexOf(t.z); });
    things.sort((p, q) => p.key - q.key);
    const tries = 3 + Math.floor(go / 3);   // spread things out more when the pile keeps being too hard
    things.forEach((t, n) => {
      t.tilt = rand.int(-32, 32);
      if (n < ledges.length) { [t.x, t.y] = ledges[n]; t.tilt = rand.int(-10, 10); return; }
      // of a few random places take the emptiest, so the whole floor is used but things still overlap
      let far = -1;
      for (let i = 0; i < tries;) {
        const x = rand.int(28, area.W - 28), y = rand.int(area.ui + 36, area.H - 34);
        if (y < floorTop(area, x)) continue;
        i++;
        const near = Math.min(999, ...things.slice(0, n).map(u => Math.hypot(u.x - x, u.y - y)));
        if (near > far) { far = near; t.x = x; t.y = y; }
      }
    });
    const rules = new Rules(things, order);
    if (!rules.solve(rules.start(), 200)) continue;
    const risk = rules.risk(rand), off = Math.abs(risk - want);
    if (!best || off < best.off) best = { zones, things, rules, risk, off };
    if (off < 0.1 || (go > 14 && off < 0.25)) break;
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
  cheer: level => `${roomFor(level).name} is spotless`,

  admin: {
    label(level) { const { zones, things } = stock(level); return `${roomFor(level).name}, ${things.length} things in ${zones.length} categories`; },
    thumb(level) {
      const pile = makePile(level), { W, H, ui } = PHONE;
      return `<svg viewBox="0 ${ui} ${W} ${H - ui}"><rect width="${W}" height="${H}" fill="${roomFor(level).floor}"/>${(pile?.things ?? []).map(t => `<g transform="translate(${t.x} ${t.y}) rotate(${t.tilt}) scale(${ZOOM})">${drawItem(t.id)}</g>`).join('')}</svg>`;
    },
    check: level => (makePile(level) ? '' : 'has no pile that can be tidied'),
  },

  create(ctx) {
    const room = roomFor(ctx.level);
    const box = ctx.host.getBoundingClientRect();
    const plan = layout(box.width, box.height, ctx.host.parentElement.querySelector('.status').getBoundingClientRect().bottom - box.top, ctx.admin);
    const { W, H, k } = plan;
    const pile = makePile(ctx.level, plan.area) ?? makePile(ctx.level);
    const { rules, zones } = pile;
    const shift = (W - plan.area.W) / 2;
    const things = pile.things.map((t, n) => ({ ...t, n, x: t.x + shift, pileX: t.x + shift, pileY: t.y }));
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let at = rules.start();
    let space = things.map(() => null);          // which tray space a waiting thing has
    let signs = rules.open(at);                  // the category on each box, null when none are left
    const drawn = [];                            // what each box shows now; a new one comes a moment later
    const past = [];                             // earlier { at, space, signs }, for Undo
    let over = false;

    ctx.host.innerHTML = `<svg class="backdrop" viewBox="0 0 ${W} ${H}" aria-hidden="true">${scene(room, plan.middle, corner(plan.area))}</svg>
    <svg class="room" viewBox="0 0 ${W} ${H}">
      <defs><filter id="shade" x="-10%" y="-10%" width="120%" height="120%"><feComponentTransfer><feFuncR type="linear" slope=".72"/><feFuncG type="linear" slope=".7"/><feFuncB type="linear" slope=".78"/></feComponentTransfer></filter></defs>
      <g data-layer="floor">${things.map(t => `<g class="thing" data-n="${t.n}"></g>`).join('')}</g>
    </svg>
    <svg class="room over" viewBox="0 0 ${W} ${H}">
      <g style="pointer-events:none">${plan.signs.map(([x, y]) => `<g class="sign" transform="translate(${x} ${y}) scale(${k})"></g>`).join('')}
        <g class="tray" transform="translate(${plan.tray}) scale(${k})">${trayArt()}</g></g>
      <g data-layer="air"></g>
    </svg>`;
    const svg = ctx.host.querySelector('.room');
    const upper = ctx.host.querySelector('.over');        // a layer of its own, so that flying things do not repaint the floor
    const floor = svg.querySelector('[data-layer=floor]');
    const air = upper.querySelector('[data-layer=air]');   // things on the tray or on their way
    const boards = [...upper.querySelectorAll('.sign')];
    const tray = upper.querySelector('.tray');

    const place = (t, x, y) => { t.x = x; t.y = y; t.node.setAttribute('transform', `translate(${x} ${y})`); };
    function draw(t) {
      const lying = at[t.n] === PILE;
      t.node.innerHTML = `<g>${lying ? '<ellipse class="hit" cx="2" cy="20" rx="25" ry="13" fill="#1B1440" opacity=".13"/>' : ''}<circle class="hit" r="30" fill="transparent"/><g transform="rotate(${lying ? t.tilt : 0}) scale(${lying ? ZOOM : .86 * k})">${drawItem(t.id)}</g></g>`;
    }
    [...floor.children].forEach((node, n) => { things[n].node = node; draw(things[n]); place(things[n], things[n].x, things[n].y); });

    const [undo, hint] = ctx.setTools([
      { icon: 'undo', label: 'Undo', onTap: goBack },
      { icon: 'hint', label: 'Show me one', onTap: showOne },
    ]);

    /** Flies a thing to where `at` says it is. `board` is the sign it goes to. */
    function send(t, board, delay = 0) {
      const fromX = t.x, fromY = t.y, home = at[t.n] === HOME;
      t.node.getAnimations({ subtree: true }).forEach(a => a.cancel());
      t.node.removeAttribute('filter');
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
      const z = signs[i];
      drawn[i] = z;
      boards[i].innerHTML = z === null ? '' : sign(zones[z], ACCENTS[rules.order.indexOf(z) % ACCENTS.length]);
      if (drop && z !== null) boards[i].firstElementChild.classList.add('drop');
      count(i);
    }
    function count(i) {
      const z = drawn[i];
      if (z === null || z === undefined) return;
      const n = rules.done(at, z), size = rules.size[z];
      boards[i].querySelector('.bar').setAttribute('width', n ? Math.max(15, 80 * n / size) : 0);
      boards[i].querySelector('.count').textContent = `${n} of ${size}`;
      boards[i].classList.toggle('full', n === size);
    }
    function refresh(now) {
      things.forEach((t, n) => {
        if (at[n] === PILE && rules.covers(at, n).length) t.node.setAttribute('filter', 'url(#shade)');
        else t.node.removeAttribute('filter');
      });
      signs.forEach((z, i) => {
        if (drawn[i] === z || over) { count(i); return; }
        if (now) { showSign(i, false); return; }
        count(i);   // first show the old sign as finished
        ctx.later(() => { if (drawn[i] !== signs[i]) showSign(i, true); }, 620);
      });
      undo.set({ disabled: over || !past.length });
      hint.set({ disabled: over });
    }

    /** Puts a new category on every finished box. Returns true when something changed. */
    function nextSigns() {
      let changed = false;
      signs = signs.map(z => {
        if (z === null || rules.done(at, z) < rules.size[z]) return z;
        changed = true;
        return null;
      });
      if (!changed) return false;
      const coming = rules.open(at).filter(z => !signs.includes(z));
      signs = signs.map(z => z ?? coming.shift() ?? null);
      return true;
    }
    function move(t) {
      past.push({ at: at.slice(), space: space.slice(), signs: signs.slice() });
      const board = signs.indexOf(t.z);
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
        sfx.good(rules.done(at, t.z));
        ctx.status(`${at.filter(v => v !== HOME).length} left to tidy`);
        // a finished category makes room for the next one, and things on the tray may belong to it
        for (let wait = 700; nextSigns(); wait += 300) {
          sfx.done();
          ctx.status(`${zones[t.z].name} finished`);
          for (const w of things) {
            if (at[w.n] !== WAIT || !signs.includes(w.z)) continue;
            at[w.n] = HOME;
            space[w.n] = null;
            send(w, signs.indexOf(w.z), wait);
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
      sfx.pick();
      ctx.status('One step back');
      refresh(true);
    }
    function showOne() {
      if (over) return;
      const moves = rules.solve(at, 12000);
      if (!moves) {
        ctx.toast('I see no way to finish from here. Undo a few steps.');
        undo.nudge();
        return;
      }
      const t = things[moves[0][0]], board = signs.indexOf(t.z);
      replay(t.node, 'wiggle');
      replay(board < 0 ? tray : boards[board], 'on');
    }

    /** The thing whose drawing is under the finger, or else a near one that can be taken. */
    function thingAt(e) {
      const hits = document.elementsFromPoint(e.clientX, e.clientY).filter(q => ctx.host.contains(q) && q.closest('.thing'));
      const owner = q => things[q.closest('.thing').dataset.n];
      const shape = hits.find(q => !q.classList.contains('hit'));
      return shape ? owner(shape) : hits.map(owner).find(t => rules.free(at, t.n));
    }
    const tap = e => {
      if (over || e.button) return;
      const t = thingAt(e);
      if (!t || at[t.n] === HOME) return;
      e.preventDefault();
      if (at[t.n] === WAIT) { replay(t.node, 'wiggle'); ctx.status(`The ${itemName(t.id)} waits for its box.`); return; }
      const on = rules.covers(at, t.n);
      if (on.length) {
        sfx.bad();
        on.forEach(m => replay(things[m].node, 'wiggle'));
        ctx.status(`Something is on top of the ${itemName(t.id)}.`);
      } else if (!signs.includes(t.z) && rules.waiting(at) >= SPARE) {
        sfx.bad();
        replay(t.node, 'wiggle');
        ctx.status(`The tray is full. Look for ${signs.filter(z => z !== null).map(z => zones[z].name).join(' or ')}.`);
      } else move(t);
    };
    ctx.host.addEventListener('pointerdown', tap);
    refresh(true);

    return {
      solve() {
        if (over) return;
        things.forEach((t, i) => {
          if (at[t.n] === HOME) return;
          at[t.n] = HOME;
          space[t.n] = null;
          send(t, Math.max(0, signs.indexOf(t.z)), (i % 12) * 25);
        });
        win();
      },
      destroy() {},
    };
  },
};
