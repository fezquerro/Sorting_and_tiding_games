// Colour Blend: swap tiles until the colours flow from corner to corner.
import { sfx, el, dragAndTap } from '../core.js';

// OKLab keeps the steps between neighbouring tiles looking even.
function toRgb([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
}
const corner = (L, C, deg) => [L, C * Math.cos(deg * Math.PI / 180), C * Math.sin(deg * Math.PI / 180)];

function grid(cols, rows, [tl, tr, bl, br]) {
  const out = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const u = x / (cols - 1), v = y / (rows - 1);
    out.push(toRgb([0, 1, 2].map(i => (tl[i] * (1 - u) + tr[i] * u) * (1 - v) + (bl[i] * (1 - u) + br[i] * u) * v)));
  }
  return out;
}
const css = c => `rgb(${c.join(' ')})`;

const SIZES = [[3, 4], [4, 4], [4, 5]];   // columns and rows: two easy levels of each, and that is all

export function layout(level, rand) {
  const [cols, rows] = SIZES[Math.min(SIZES.length - 1, Math.floor((level - 1) / 2))];
  let colors, need = 22;
  // Look for corners where every pair of tiles can be told apart; relax slowly on big boards.
  do {
    const hue = rand.int(0, 359), turn = rand.pick([-1, 1]);
    colors = grid(cols, rows, [
      corner(0.86, 0.11, hue),
      corner(0.7, 0.16, hue + turn * rand.int(60, 110)),
      corner(0.62, 0.15, hue - turn * rand.int(60, 110)),
      corner(0.42, 0.14, hue + 180 + rand.int(-30, 30)),
    ]);
    need *= 0.985;
  } while (colors.some((a, i) => colors.some((b, j) => j > i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < need)));

  // Pinned tiles are the fixed reference points.
  const style = level % 3;
  const pinned = colors.map((_, n) => {
    const x = n % cols, y = Math.floor(n / cols);
    const isCorner = (x === 0 || x === cols - 1) && (y === 0 || y === rows - 1);
    if (isCorner) return true;
    if (style === 1) return y === 0 || y === rows - 1;
    if (style === 2) return x === 0 || x === cols - 1;
    return false;
  });
  const free = pinned.map((p, i) => (p ? -1 : i)).filter(i => i >= 0);
  const order = colors.map((_, i) => i);
  do {
    const mixed = rand.shuffle([...free]);
    free.forEach((cell, i) => { order[cell] = mixed[i]; });
  } while (free.filter(c => order[c] === c).length > free.length * 0.2);
  return { cols, rows, colors, pinned, order };
}

export default {
  id: 'blend',
  title: 'Colour Blend',
  levels: SIZES.length * 2,
  how: 'Swap two tiles at a time until the colours flow. Dotted tiles stay put.',
  cheer: () => 'A perfect blend',
  preview: () => grid(5, 4, [corner(0.88, 0.1, 95), corner(0.72, 0.15, 190), corner(0.68, 0.17, 20), corner(0.48, 0.15, 290)]).map(css),

  admin: {
    label(level, rand) { const { cols, rows } = layout(level, rand); return `${cols} by ${rows} tiles`; },
    thumb(level, rand) {
      const { cols, colors } = layout(level, rand);
      return `<div class="mini-blend" style="grid-template-columns:repeat(${cols},1fr)">${colors.map(c => `<i style="background:${css(c)}"></i>`).join('')}</div>`;
    },
    check(level, rand) {
      const { colors, order, pinned } = layout(level, rand);
      if (new Set(colors.map(String)).size !== colors.length) return 'has two tiles of the same colour';
      if (pinned.some((p, i) => p && order[i] !== i)) return 'has a fixed tile in the wrong place';
      if ([...order].sort((a, b) => a - b).some((v, i) => v !== i)) return 'is missing a tile';
      if (order.every((v, i) => v === i)) return 'starts already solved';
      return '';
    },
  },

  create(ctx) {
    const { cols, rows, colors, pinned, order } = layout(ctx.level, ctx.rand);
    const box = el('<div class="tiles"></div>');
    ctx.host.append(box);
    const tiles = order.map((_, n) => {
      const t = el(`<button class="tile ${pinned[n] ? 'pin' : ''}" data-n="${n}" style="--n:${(n % cols) + Math.floor(n / cols)}" ${pinned[n] ? 'tabindex="-1"' : ''}></button>`);
      box.append(t);
      return t;
    });
    let picked = -1, moves = 0, over = false;

    const wrong = () => order.reduce((n, v, i) => n + (v !== i ? 1 : 0), 0);
    function paint(n) {
      tiles[n].style.backgroundColor = css(colors[order[n]]);
      tiles[n].setAttribute('aria-label', `Row ${Math.floor(n / cols) + 1}, column ${(n % cols) + 1}${pinned[n] ? ', fixed' : ''}`);
    }
    function pick(n) {
      if (picked >= 0) tiles[picked].classList.remove('sel');
      picked = n;
      if (n >= 0) tiles[n].classList.add('sel');
    }
    function swap(a, b) {
      pick(-1);
      if (a === b) return;
      [order[a], order[b]] = [order[b], order[a]];
      paint(a); paint(b);
      moves++;
      sfx.drop();
      report();
    }
    function report() {
      const left = wrong();
      ctx.status(left ? `${left} tiles out of place, ${moves} ${moves === 1 ? 'swap' : 'swaps'}` : `Done in ${moves} ${moves === 1 ? 'swap' : 'swaps'}`);
      if (!left) {
        over = true;
        hint.set({ disabled: true });
        box.classList.add('wave');
        ctx.win(700);
      }
    }
    const [hint] = ctx.setTools([{
      icon: 'hint', label: 'Place one',
      onTap() {
        if (over) return;
        const home = order.findIndex((v, i) => v !== i);
        swap(order.indexOf(home), home);
      },
    }]);

    const cell = target => {
      const t = target?.closest?.('.tile');
      return t && !pinned[t.dataset.n] && !over ? Number(t.dataset.n) : -1;
    };
    const release = dragAndTap(box, {
      pick(target) { const n = cell(target); return n < 0 ? null : { el: tiles[n], data: n }; },
      onLift() { pick(-1); sfx.pick(); },
      onDrop(from, under) { const to = cell(under); if (to >= 0) swap(from, to); },
      onTap(target) {
        const n = cell(target);
        if (n < 0) return;
        if (picked < 0) { pick(n); sfx.pick(); } else swap(picked, n);
      },
    });

    const fit = () => {
      const side = Math.floor(Math.min((ctx.host.clientWidth - 28) / cols, (ctx.host.clientHeight - 12) / rows, 110));
      box.style.gridTemplateColumns = `repeat(${cols}, ${side}px)`;
      box.style.gridAutoRows = `${side}px`;
      box.style.width = `${side * cols}px`;
      box.style.height = `${side * rows}px`;
    };
    const watcher = new ResizeObserver(fit);
    watcher.observe(ctx.host);
    fit();
    order.forEach((_, n) => paint(n));
    return {
      destroy() { release(); watcher.disconnect(); },
      solve() { pick(-1); order.forEach((_, n) => { order[n] = n; paint(n); }); report(); },
    };
  },
};
