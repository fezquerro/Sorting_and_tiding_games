// Shelf Match: bring three of a kind together on one shelf to clear them.
import { sfx, el, dragAndTap } from '../core.js';
import { itemSvg, itemName } from '../art.js';

const GOODS = ['duck', 'apple', 'milk', 'cactus', 'donut', 'cup:blue', 'carrot', 'teddy', 'cheese', 'soap', 'orange', 'jar', 'cookie', 'banana', 'fish', 'car:red', 'pear', 'clock'];
const isTriple = f => f[0] !== null && f[0] === f[1] && f[1] === f[2];

/** Returns shelves as stacks of layers, front layer first. Each layer has 3 places. */
export function stock(level, rand) {
  const sets = Math.min(26, 4 + Math.floor(level * 1.2));
  const kinds = rand.shuffle([...GOODS]).slice(0, Math.min(GOODS.length, Math.max(4, Math.ceil(sets * 0.75))));
  const count = Math.min(10, 4 + 2 * Math.floor((level + 1) / 2));
  const spare = count >= 8 ? 2 : 1;
  const pool = [];
  for (let i = 0; i < sets; i++) { const k = kinds[i % kinds.length]; pool.push(k, k, k); }

  for (let tries = 0; ; tries++) {
    const items = rand.shuffle([...pool]);
    const shelves = Array.from({ length: count }, () => []);
    for (let n = 0; items.length; n++) {
      const size = Math.min(items.length, rand() < 0.35 ? 3 : 2);
      const layer = items.splice(0, size);
      while (layer.length < 3) layer.push(null);
      shelves[n % (count - spare)].push(rand.shuffle(layer));
    }
    shelves.forEach(s => { if (!s.length) s.push([null, null, null]); });
    if (tries > 200 || !shelves.some(s => s.some(isTriple))) return rand.shuffle(shelves);
  }
}

export default {
  id: 'shelves',
  title: 'Shelf Match',
  how: 'Move things between shelves. Three of a kind on one shelf clears them.',
  cheer: () => 'Shelves cleared',

  admin: {
    label: (level, rand) => { const s = stock(level, rand); return `${s.length} shelves, ${s.flat(2).filter(Boolean).length} things`; },
    thumb: (level, rand) => `<div class="mini-goods">${[...new Set(stock(level, rand).flat(2).filter(Boolean))].slice(0, 6).map(itemSvg).join('')}</div>`,
    check(level, rand) {
      const shelves = stock(level, rand);
      const counts = {};
      shelves.flat(2).filter(Boolean).forEach(k => { counts[k] = (counts[k] || 0) + 1; });
      if (Object.values(counts).some(n => n % 3)) return 'has things that cannot make a set of three';
      if (shelves.some(s => s.some(isTriple))) return 'starts with a finished set';
      if (shelves.flatMap(s => s[0]).filter(v => v === null).length < 3) return 'has too little room to move';
      return '';
    },
  },

  create(ctx) {
    const shelves = stock(ctx.level, ctx.rand).map(layers => ({ layers, busy: false, fresh: [] }));
    const box = el('<div class="shelves"></div>');
    ctx.host.append(box);
    let picked = null, chain = 0;

    const nodes = shelves.map((_, c) => { const n = el(`<div class="shelf" data-c="${c}"></div>`); box.append(n); return n; });
    const remaining = () => shelves.reduce((n, s) => n + s.layers.flat().filter(v => v !== null).length, 0);

    function paint(c) {
      const s = shelves[c];
      const [front, next] = s.layers;
      nodes[c].innerHTML = front.map((id, i) => {
        const behind = next?.[i] ? itemSvg(next[i]).replace('<svg', '<svg class="next"') : '';
        const sel = picked && picked.c === c && picked.i === i;
        return id === null
          ? `<button class="slot" data-i="${i}" aria-label="Shelf ${c + 1}, empty place">${behind}</button>`
          : `<button class="slot" data-i="${i}" aria-pressed="${!!sel}" aria-label="Shelf ${c + 1}, ${itemName(id)}">${behind}<div class="good ${sel ? 'sel' : ''} ${s.fresh.includes(i) ? 'new' : ''} ${s.busy ? 'pop' : ''}">${itemSvg(id)}</div></button>`;
      }).join('') + `<div class="deep" aria-hidden="true">${'<i></i>'.repeat(s.layers.length - 1)}</div>`;
      s.fresh = [];
    }
    const paintAll = () => shelves.forEach((_, c) => paint(c));

    const [mixer] = ctx.setTools([{ icon: 'shuffle', label: 'Shuffle', onTap: mixUp }]);

    function spot(target) {
      const shelf = target?.closest?.('.shelf');
      if (!shelf) return null;
      const slot = target.closest('.slot');
      return { c: Number(shelf.dataset.c), i: slot ? Number(slot.dataset.i) : 1 };
    }
    function choose(p) {
      const old = picked;
      picked = p;
      if (old) paint(old.c);
      if (p) paint(p.c);
    }
    function moveTo(from, c, near) {
      const a = shelves[from.c], b = shelves[c];
      const id = a.layers[0][from.i];
      picked = null;
      const places = [0, 1, 2].filter(i => b.layers[0][i] === null).sort((x, y) => Math.abs(x - near) - Math.abs(y - near));
      if (b.busy || a.busy || id === null || !places.length || from.c === c) {
        if (from.c !== c) { sfx.bad(); ctx.toast('That shelf is full'); }
        paint(from.c);
        return;
      }
      a.layers[0][from.i] = null;
      b.layers[0][places[0]] = id;
      b.fresh = [places[0]];
      sfx.drop();
      settle();
    }

    /** Bring hidden layers forward, clear triples, then check for the end or a jam. */
    function settle() {
      shelves.forEach((s, c) => {
        if (s.busy) return;
        while (s.layers.length > 1 && s.layers[0].every(v => v === null)) { s.layers.shift(); s.fresh = [0, 1, 2]; }
        if (isTriple(s.layers[0])) {
          s.busy = true;
          sfx.good(chain++);
          ctx.later(() => {
            s.layers[0] = [null, null, null];
            s.busy = false;
            settle();
          }, 320);
        }
        paint(c);
      });
      const n = remaining();
      ctx.status(n ? `${n} things left` : 'All clear');
      if (!n) { mixer.set({ disabled: true }); ctx.win(300); return; }
      if (!shelves.some(s => s.busy || s.layers[0].includes(null))) {
        ctx.toast('No empty place left. Shuffle to keep going.');
        mixer.nudge();
      }
    }

    function mixUp() {
      if (shelves.some(s => s.busy)) return;
      picked = null;
      const places = [];
      shelves.forEach((s, c) => s.layers.forEach((layer, l) => layer.forEach((v, i) => { if (v !== null) places.push([c, l, i]); })));
      const items = places.map(([c, l, i]) => shelves[c].layers[l][i]);
      for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
      }
      places.forEach(([c, l, i], n) => { shelves[c].layers[l][i] = items[n]; });
      // With no empty place at the front, hand over one finished shelf so there is always a way on.
      if (!shelves.some(s => s.layers[0].includes(null))) {
        const want = shelves[0].layers[0][0];
        for (const i of [1, 2]) {
          const from = places.find(([c, l, k]) => shelves[c].layers[l][k] === want && !(c === 0 && l === 0 && k <= i));
          if (shelves[0].layers[0][i] === want || !from) continue;
          const [c, l, k] = from;
          [shelves[0].layers[0][i], shelves[c].layers[l][k]] = [want, shelves[0].layers[0][i]];
        }
      }
      shelves.forEach(s => { s.fresh = [0, 1, 2]; });
      sfx.pour();
      settle();
    }

    const release = dragAndTap(box, {
      pick(target) {
        const p = spot(target);
        // the whole slot is grabbable, not only the drawing, which is small for a fingertip
        const good = target.closest('.slot')?.querySelector('.good');
        return p && good && !shelves[p.c].busy ? { el: good, data: p } : null;
      },
      onLift() { sfx.pick(); if (picked) choose(null); },
      onDrop(from, under) {
        const to = spot(under);
        if (to) moveTo(from, to.c, to.i);
      },
      onTap(target) {
        const p = spot(target);
        if (!p) { choose(null); return; }
        const s = shelves[p.c];
        if (picked && picked.c !== p.c && s.layers[0].includes(null)) { moveTo(picked, p.c, p.i); return; }
        if (picked && picked.c === p.c && picked.i === p.i) { choose(null); return; }
        if (s.busy || s.layers[0][p.i] === null) return;
        choose(p);
        sfx.pick();
      },
    });

    paintAll();
    return {
      destroy: release,
      solve() {
        picked = null;
        shelves.forEach(s => { s.layers = [[null, null, null]]; });
        settle();
      },
    };
  },
};
