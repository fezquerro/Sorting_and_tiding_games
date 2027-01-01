// Bottles: pour until every bottle holds a single colour.
import { COLORS, settings, sfx, el, replay } from '../core.js';

const SIZE = 4;
const top = t => t[t.length - 1];
const run = t => { let n = 0; while (n < t.length && t[t.length - 1 - n] === top(t)) n++; return n; };
const uniform = t => t.length > 0 && run(t) === t.length;
const full = t => t.length === SIZE && uniform(t);
const canPour = (a, b) => a.length > 0 && b.length < SIZE && (!b.length || top(a) === top(b));
const isDone = ts => ts.every(t => !t.length || full(t));

/** Depth-first search that proves a deal can be finished without extra help. */
export function solvable(start, limit = 12000) {
  const seen = new Set();
  const stack = [start];
  for (let n = 0; stack.length && n < limit; n++) {
    const s = stack.pop();
    if (isDone(s)) return true;
    const key = s.map(t => t.join('')).sort().join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    for (let i = 0; i < s.length; i++) {
      if (!s[i].length || full(s[i])) continue;
      let usedEmpty = false;
      for (let j = 0; j < s.length; j++) {
        if (i === j || !canPour(s[i], s[j])) continue;
        if (!s[j].length) { if (usedEmpty || uniform(s[i])) continue; usedEmpty = true; }
        const n2 = Math.min(run(s[i]), SIZE - s[j].length);
        const next = s.slice();
        next[i] = s[i].slice(0, s[i].length - n2);
        next[j] = s[j].concat(Array(n2).fill(top(s[i])));
        stack.push(next);
      }
    }
  }
  return false;
}

export function deal(level, rand) {
  const n = Math.min(COLORS.length, 3 + Math.floor(level / 2.5));
  const colors = rand.shuffle(COLORS.map((_, i) => i)).slice(0, n);
  for (let tries = 0; tries < 60; tries++) {
    const pool = rand.shuffle(colors.flatMap(c => Array(SIZE).fill(c)));
    const tubes = Array.from({ length: n }, (_, i) => pool.slice(i * SIZE, i * SIZE + SIZE));
    tubes.push([], []);
    if (!tubes.some(full) && solvable(tubes)) return tubes;
  }
  // Not expected, but never hand out a broken level: this one needs a few plain pours.
  const tubes = colors.map((c, i) => [c, c, colors[(i + 1) % n], colors[(i + 1) % n]]);
  return [...tubes, [], []];
}

export default {
  id: 'bottles',
  title: 'Bottles',
  how: 'Tap a bottle, then tap where to pour. Only matching colours mix.',
  cheer: () => 'Every colour in its bottle',

  admin: {
    label: (level, rand) => `${deal(level, rand).length - 2} colours`,
    thumb: (level, rand) => `<div class="mini-tubes">${deal(level, rand).map(t => `<div>${t.map(c => `<i style="background:${COLORS[c].hex}"></i>`).join('')}</div>`).join('')}</div>`,
    check(level, rand) {
      const tubes = deal(level, rand);
      const counts = {};
      tubes.flat().forEach(c => { counts[c] = (counts[c] || 0) + 1; });
      if (Object.values(counts).some(n => n !== SIZE)) return 'has an uneven number of a colour';
      return solvable(tubes) ? '' : 'could not be solved';
    },
  },

  create(ctx) {
    const tubes = deal(ctx.level, ctx.rand);
    const history = [];
    const busy = new Set();
    let picked = -1, extra = 1;

    const rack = el('<div class="rack"></div>');
    ctx.host.append(rack);
    const nodes = [];
    const layer = c => `<i data-c="${c}" style="background:${COLORS[c].hex}">${settings.symbols ? COLORS[c].mark : ''}</i>`;

    function describe(i) {
      const t = tubes[i];
      nodes[i].setAttribute('aria-label', `Bottle ${i + 1}: ${t.length ? t.map(c => COLORS[c].name).reverse().join(', ') : 'empty'}`);
    }
    function paint(i) {
      nodes[i].firstElementChild.innerHTML = tubes[i].map(layer).join('');
      nodes[i].classList.toggle('full', full(tubes[i]));
      describe(i);
    }
    function addNode(i) {
      const b = el('<button class="flask"><div class="glass"></div></button>');
      // pointerdown reacts faster than click; detail 0 is a keyboard press
      b.addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); tap(i); } });
      b.addEventListener('click', e => { if (e.detail === 0) tap(i); });
      nodes[i] = b;
      rack.append(b);
      paint(i);
    }
    function fit() {
      const w = ctx.host.clientWidth, h = ctx.host.clientHeight, n = tubes.length;
      let best = 0, gap = 12;
      for (let rows = 1; rows <= 4; rows++) {
        const per = Math.ceil(n / rows);
        const bw = Math.min((w - 28) / per - 14, (h - 30 - rows * 30) / rows / 3.3, 64);
        if (bw > best) { best = bw; gap = Math.min(34, (w - 28 - per * bw) / per); }
      }
      rack.style.setProperty('--w', `${Math.floor(best)}px`);
      rack.style.setProperty('--gap', `${Math.floor(gap)}px`);
    }

    const [undo, more] = ctx.setTools([
      { icon: 'undo', label: 'Undo', onTap: takeBack },
      { icon: 'bottle', label: 'Extra bottle', onTap: addBottle },
    ]);
    undo.set({ disabled: true });

    function takeBack() {
      if (busy.size || !history.length) return;
      const { a, b, n } = history.pop();
      tubes[a].push(...tubes[b].splice(tubes[b].length - n, n));
      pick(-1);
      paint(a); paint(b);
      sfx.drop();
      undo.set({ disabled: !history.length });
    }
    function addBottle() {
      if (!extra) return;
      extra--;
      tubes.push([]);
      addNode(tubes.length - 1);
      fit();
      sfx.good(4);
      more.set({ disabled: true });
    }
    function pick(i) {
      if (picked >= 0) nodes[picked].classList.remove('up');
      picked = i;
      if (i >= 0) nodes[i].classList.add('up');
    }
    function tap(i) {
      if (busy.has(i) || isDone(tubes)) return;
      if (picked === i) { pick(-1); sfx.drop(); return; }
      if (picked < 0) {
        if (!tubes[i].length || full(tubes[i])) return;
        pick(i);
        sfx.pick();
        return;
      }
      if (canPour(tubes[picked], tubes[i])) { pour(picked, i); return; }
      // not allowed: switch to the tapped bottle if it has something to pour
      if (tubes[i].length && !full(tubes[i])) { pick(i); sfx.pick(); }
      else { sfx.bad(); replay(nodes[i], 'shake'); }
    }

    function pour(a, b) {
      const n = Math.min(run(tubes[a]), SIZE - tubes[b].length);
      const color = top(tubes[a]);
      tubes[b].push(...tubes[a].splice(tubes[a].length - n, n));
      history.push({ a, b, n });
      busy.add(a).add(b);
      undo.set({ disabled: true });
      pick(-1);

      const from = nodes[a].getBoundingClientRect(), to = nodes[b].getBoundingClientRect();
      const dir = from.left <= to.left ? 1 : -1;
      nodes[a].classList.add('pouring');
      nodes[a].style.transform = `translate(${to.left - from.left - dir * from.width * 1.25}px, ${to.top - from.top - from.width * 1.1}px) rotate(${dir * 62}deg)`;

      const leaving = [...nodes[a].querySelectorAll('i')].slice(-n);
      const arriving = Array.from({ length: n }, () => { const i = el(layer(color)); i.classList.add('flat'); return i; });
      nodes[b].firstElementChild.append(...arriving);
      ctx.later(() => {
        sfx.pour();
        leaving.forEach(i => i.classList.add('flat'));
        arriving.forEach(i => i.classList.remove('flat'));
      }, 190);
      ctx.later(() => { nodes[a].style.transform = ''; }, 470);
      ctx.later(() => {
        nodes[a].classList.remove('pouring');
        busy.delete(a); busy.delete(b);
        paint(a); paint(b);
        undo.set({ disabled: !history.length || busy.size > 0 });
        if (full(tubes[b])) sfx.done();
        afterMove();
      }, 660);
    }

    function afterMove() {
      if (isDone(tubes)) { undo.set({ disabled: true }); more.set({ disabled: true }); ctx.win(350); return; }
      if (busy.size) return;
      const open = tubes.some((a, i) => !full(a) && tubes.some((b, j) => i !== j && canPour(a, b) && !(uniform(a) && !b.length)));
      if (!open) {
        ctx.toast(extra ? 'No pours left. Undo, or add a bottle.' : 'No pours left. Undo a few moves.');
        undo.nudge();
        if (extra) more.nudge();
      }
    }

    tubes.forEach((_, i) => addNode(i));
    const watcher = new ResizeObserver(fit);
    watcher.observe(ctx.host);
    fit();
    return {
      destroy() { watcher.disconnect(); },
      solve() {
        if (busy.size) return;
        pick(-1);
        history.length = 0;
        const colors = [...new Set(tubes.flat())];
        tubes.forEach((_, i) => { tubes[i] = i < colors.length ? Array(SIZE).fill(colors[i]) : []; paint(i); });
        afterMove();
      },
    };
  },
};
