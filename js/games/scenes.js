// Rooms for Tidy Rooms, seen from above one corner. `u` runs along the right wall, `v` along the left wall
// and `z` is height, all starting in the corner. The room runs off every edge of the screen.
import { darker as dk, lighter as lt } from '../core.js';
import { shade } from '../things.js';

const INK = '#4A2D3A';
export const point = (u, v, z = 0) => [u - v, (u + v) / 2 - z];
const at = q => point(...q).map(a => Math.round(a * 10) / 10).join(' ');
const face = (pts, fill, line = 1.2) => `<path d="M${pts.map(at).join('L')}z" fill="${fill}" ${line ? `stroke="${INK}" stroke-width="${line}" stroke-linejoin="round"` : ''}/>`;
const D = c => shade('D', c), V = c => shade('V', c);

/** A box from u0,v0 to u1,v1 standing at height z0. */
const box = (u0, v0, u1, v1, z0, z1, c) => face([[u0, v1, z0], [u1, v1, z0], [u1, v1, z1], [u0, v1, z1]], D(dk(c, .14)))
  + face([[u1, v0, z0], [u1, v1, z0], [u1, v1, z1], [u1, v0, z1]], D(c)) + face([[u0, v0, z1], [u1, v0, z1], [u1, v1, z1], [u0, v1, z1]], D(lt(c, .32)));
/** Panels on the front of furniture: on a side facing away from the left wall (U) or from the right wall (V). */
const onU = (u, v0, v1, z0, z1, c, line) => face([[u, v0, z0], [u, v1, z0], [u, v1, z1], [u, v0, z1]], c, line);
const onV = (v, u0, u1, z0, z1, c, line) => face([[u0, v, z0], [u1, v, z0], [u1, v, z1], [u0, v, z1]], c, line);
const top = (u0, v0, u1, v1, z, c, line) => face([[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z]], c, line);
const knob = (u, v, z, c = '#F2C653') => { const [x, y] = point(u, v, z); return `<circle cx="${x}" cy="${y}" r="2.6" fill="${shade('S', c)}" stroke="${INK}" stroke-width="1"/>`; };
const dots = (list, r, c, o = 1) => list.map(q => { const [x, y] = point(...q); return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .6}" fill="${c}" opacity="${o}"/>`; }).join('');
const shadow = (u0, v0, u1, v1) => top(u0, v0, u1 + 9, v1 + 9, 0, 'rgb(40 20 50 / .16)', 0);

// windows, pictures and mirrors. `wall` is onU (left wall, along v) or onV (right wall, along u)
const pane = (wall, a, b, z0, z1, curtain) => wall(0, a - 5, b + 5, z0 - 5, z1 + 5, '#FFF8EC') + wall(0, a, b, z0, z1, V('#A9DDF2'), 1)
  + wall(0, a, b, z0, z0 + (z1 - z0) * .28, '#8CCB94', 0) + wall(0, (a + b) / 2 - 1.5, (a + b) / 2 + 1.5, z0, z1, '#FFF8EC', .6) + wall(0, a, b, (z0 + z1) / 2 - 1.5, (z0 + z1) / 2 + 1.5, '#FFF8EC', .6)
  + wall(0, a - 9, b + 9, z0 - 10, z0 - 5, '#F1E2CC') + (curtain ? wall(0, a - 12, a + 9, z0 - 12, z1 + 9, D(curtain)) + wall(0, b - 9, b + 12, z0 - 12, z1 + 9, D(curtain))
    + [a - 5, a + 2, b - 2, b + 5].map(q => wall(0, q, q + .1, z0 - 10, z1 + 7, 'none', .7)).join('') : '');
const mirror = (wall, a, b, z0, z1, frame) => wall(0, a - 5, b + 5, z0 - 5, z1 + 5, D(frame)) + wall(0, a, b, z0, z1, D('#A5DCE6'), 1) + wall(0, a + 8, a + 15, z0, z1, 'rgb(255 255 255 / .45)', 0) + wall(0, a + 20, a + 23, z0, z1, 'rgb(255 255 255 / .45)', 0);
const picture = (wall, a, b, z0, z1, back, hill) => wall(0, a - 4, b + 4, z0 - 4, z1 + 4, D('#D9A765')) + wall(0, a, b, z0, z1, back, 1) + wall(0, a, b, z0, z0 + (z1 - z0) * .4, hill, 0);
const drawersV = (v, u0, u1, z0, z1, rows, cols, c) => cells(rows, cols, (r, k) => {
  const w = (u1 - u0) / cols, h = (z1 - z0) / rows, a = u0 + k * w, z = z0 + r * h;
  return onV(v, a + 3, a + w - 3, z + 3, z + h - 3, D(c), 1) + knob(a + w / 2, v, z + h / 2);
});
const drawersU = (u, v0, v1, z0, z1, rows, cols, c) => cells(rows, cols, (r, k) => {
  const w = (v1 - v0) / cols, h = (z1 - z0) / rows, a = v0 + k * w, z = z0 + r * h;
  return onU(u, a + 3, a + w - 3, z + 3, z + h - 3, D(c), 1) + knob(u, a + w / 2, z + h / 2);
});
function cells(rows, cols, draw) { let s = ''; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) s += draw(r, k); return s; }

/** A round window on a side facing away from the left wall. */
const ring = (u, v, z, r, c) => { const [x, y] = point(u, v, z); return `<circle r="${r}" transform="matrix(1 -.5 0 1 ${x} ${y})" fill="${shade('S', c)}" stroke="${INK}" stroke-width="1.300"/>`; };
/** A case full of books along the left ('U') or the right ('V') wall, from a to b. */
function bookcase(side, back, a, b, deep, high) {
  const on = side === 'U' ? onU : onV, colors = ['#D98B85', '#8DB6D2', '#E3BC73', '#9FC6A2', '#B9A4E3', '#E9A06B'];
  const body = side === 'U' ? shadow(0, a, deep, b) + box(back, a, deep, b, 0, high, '#A96B42') : shadow(a, 0, b, deep) + box(a, back, b, deep, 0, high, '#A96B42');
  let s = body;
  for (let r = 0; r < 3; r++) {
    const z = 5 + r * (high - 5) / 3, tall = (high - 5) / 3 - 5;
    s += on(deep, a + 5, b - 5, z, z + tall, V('#6B4130'), 1);
    for (let p = a + 7, n = r * 2; p < b - 17; n++) { const w = 7 + (n * 5 + r) % 6; s += on(deep, p, p + w, z, z + tall * (.68 + (n * 3 % 5) * .06), D(colors[n % 6]), .8); p += w + (n % 5 === 4 ? 8 : 0); }
  }
  return s;
}

// `spots` are places on the furniture where things can lie
const SCENES = {
  'The bedroom': {
    paper: 'stripes', ground: 'planks', rug: ['#F7D3DB', '#E59DB0'], spots: [[36, 112, 38], [44, 172, 38]],
    art: () => pane(onU, 78, 138, 62, 122, '#F2A9BB') + picture(onV, 78, 122, 88, 122, '#FFE9C2', '#E8A0A8') + shadow(0, 34, 76, 205)
      + box(0, 34, 74, 42, 0, 66, '#C98F5F') + box(2, 42, 72, 205, 8, 22, '#C98F5F') + box(3, 42, 71, 204, 22, 34, '#FFFDF7') + box(10, 46, 38, 68, 34, 42, '#FFFFFF') + box(41, 46, 67, 68, 34, 42, '#FFFFFF')
      + box(1, 76, 75, 205, 20, 38, '#8FB2E8') + top(1, 76, 75, 90, 38.5, D('#DCE8FB'), 1) + dots([[18, 108, 38], [50, 108, 38], [34, 124, 38], [18, 140, 38], [50, 140, 38], [34, 156, 38], [18, 172, 38], [50, 172, 38]], 4, '#FFFFFF', .6)
      + shadow(50, 0, 150, 42) + box(50, 0, 150, 42, 4, 60, '#F6E7D2') + drawersV(42, 50, 150, 6, 58, 2, 2, '#FFF6E8') + box(47, 0, 153, 45, 60, 64, '#D9A06C'),
  },
  'The kitchen': {
    paper: 'tiles', ground: 'checks', rug: ['#FBDF98', '#E5A94B'], spots: [[27, 168, 57]],
    art: () => pane(onU, 66, 126, 80, 130) + shadow(0, 20, 50, 420) + box(0, 20, 50, 420, 0, 52, '#8FC2B5') + drawersU(50, 24, 416, 4, 50, 1, 8, '#A9D5C9') + box(0, 18, 54, 420, 52, 57, '#F3DFC0')
      + top(10, 74, 42, 116, 57.5, D('#CDD6DF'), 1.2) + top(14, 79, 38, 111, 57.5, V('#93A2B2'), 1) + box(3, 92, 7, 97, 57, 78, '#CDD6DF') + box(3, 92, 22, 97, 76, 80, '#CDD6DF')
      + shadow(20, 0, 210, 48) + box(146, 0, 212, 54, 0, 128, '#F3F0EA') + onV(54, 149, 209, 4, 78, D('#FFFDF8'), 1) + onV(54, 149, 209, 82, 125, D('#FFFDF8'), 1) + onV(54, 153, 157, 50, 72, '#AEB9C4', 1) + onV(54, 153, 157, 88, 108, '#AEB9C4', 1)
      + box(22, 0, 84, 48, 0, 56, '#E9685F') + onV(48, 28, 78, 8, 38, V('#463B49'), 1.2) + onV(48, 31, 75, 40, 43, '#F4F1EA', .9) + [32, 44, 56, 68].map(u => knob(u, 48, 50, '#FFF8EC')).join('') + dots([[38, 16, 56], [68, 16, 56], [38, 35, 56], [68, 35, 56]], 10, '#3B3443') + dots([[38, 16, 56.500], [68, 16, 56.500], [38, 35, 56.500], [68, 35, 56.500]], 6, '#6B6273')
      + box(84, 0, 146, 48, 0, 52, '#8FC2B5') + drawersV(48, 84, 146, 4, 50, 1, 2, '#A9D5C9') + box(84, 0, 146, 52, 52, 57, '#F3DFC0'),
  },
  'The bathroom': {
    paper: 'tiles', ground: 'checks', rug: ['#FFEFD9', '#EDB48D'], spots: [],
    art: () => pane(onU, 90, 144, 82, 128) + mirror(onV, 56, 120, 84, 136, '#F2C653') + shadow(0, 36, 74, 210) + box(0, 36, 74, 210, 0, 44, '#FFFFFF') + top(8, 46, 66, 202, 44.500, D('#DCE8EC'), 1.100) + top(12, 52, 62, 198, 44.500, V('#8FD3E6'), .8)
      + dots([[20, 70, 44], [34, 64, 46], [50, 72, 44], [26, 86, 46], [44, 90, 44], [56, 60, 44], [18, 104, 44]], 11, '#FFFFFF', .95) + dots([[24, 74, 52], [42, 78, 50]], 8, '#F1FBFE') + box(4, 120, 9, 126, 44, 66, '#E9BE5C') + box(4, 120, 24, 126, 63, 68, '#E9BE5C')
      + shadow(40, 0, 150, 46) + box(40, 0, 150, 46, 0, 54, '#7FB3C6') + drawersV(46, 40, 150, 3, 52, 1, 3, '#A3CEDC') + box(37, 0, 153, 49, 54, 59, '#FFFDF8') + top(78, 10, 112, 38, 59.500, D('#E7EEF1'), 1.100) + top(83, 14, 107, 34, 59.500, V('#B5C9D2'), .9) + box(93, 3, 98, 8, 59, 74, '#E9BE5C') + box(93, 3, 98, 20, 72, 76, '#E9BE5C'),
  },
  'The study': {
    paper: 'stripes', ground: 'planks', rug: ['#CBE0D4', '#7FB09B'], spots: [[30, 168, 55]],
    art: () => pane(onU, 64, 128, 72, 128, '#A6C8B4') + shadow(0, 28, 58, 190) + box(4, 32, 10, 38, 0, 50, '#9A653E') + box(4, 120, 54, 186, 0, 50, '#B77B4B') + drawersU(54, 120, 186, 2, 50, 3, 1, '#CF9560') + box(48, 32, 54, 38, 0, 50, '#9A653E') + box(0, 28, 58, 190, 50, 55, '#CF9560')
      + top(14, 78, 50, 128, 55.500, D('#5F9C86'), 1) + shadow(44, 0, 156, 36) + box(44, 0, 156, 36, 0, 88, '#B77B4B') + [4, 46].map(z => onV(36, 49, 151, z, z + 38, V('#7B4C30'), 1)).join('')
      + [['#D98B85', 53], ['#8DB6D2', 75], ['#E3BC73', 97], ['#9FC6A2', 119]].map(([c, u]) => onV(36, u, u + 19, 46, 76, D(c), 1) + onV(36, u + 5, u + 14, 62, 69, '#FFF6E4', .7)).join('') + [[52, 82], [86, 116], [120, 149]].map(([a, b]) => onV(36, a, b, 4, 32, D('#E8C796'), 1) + onV(36, (a + b) / 2 - 6, (a + b) / 2 + 6, 18, 23, '#7B4C30', .7)).join('') + box(41, 0, 159, 39, 88, 92, '#CF9560'),
  },
  'The playroom': {
    paper: 'dots', ground: 'planks', rug: ['#CBEAE4', '#6FBDB1'], spots: [[27, 158, 46]],
    art: () => pane(onU, 76, 136, 66, 122, '#FFD27A') + picture(onV, 60, 90, 88, 116, '#CDE9F5', '#F5B56B') + picture(onV, 106, 136, 88, 116, '#FFE3EC', '#9CCB8F')
      + shadow(0, 34, 52, 216) + box(0, 34, 52, 216, 0, 40, '#FFF6E8') + ['#F2A39A', '#F7D275', '#9CC4EE'].map((c, i) => onU(52, 39 + i * 59, 93 + i * 59, 5, 35, D(c), 1) + onU(52, 57 + i * 59, 75 + i * 59, 22, 28, '#FFF6E8', .9)).join('') + box(0, 34, 52, 216, 40, 46, '#B9A4E3')
      + shadow(44, 0, 154, 42) + box(44, 0, 154, 42, 0, 58, '#FFF6E8') + cells(2, 3, (r, k) => onV(42, 49 + k * 34, 80 + k * 34, 4 + r * 27, 28 + r * 27, D(['#9CD1B0', '#F7B27F', '#B9A4E3', '#F7D275', '#9CC4EE', '#F2A39A'][r * 3 + k]), 1) + knob(64 + k * 34, 42, 16 + r * 27, '#FFF6E8')) + box(41, 0, 157, 45, 58, 62, '#E3B47C'),
  },
  'The toy shed': {
    paper: 'boards', ground: 'planks', rug: ['#E6D3A6', '#B98F51'], spots: [[30, 168, 56]],
    art: () => pane(onU, 74, 134, 74, 126) + shadow(0, 26, 58, 210) + [[4, 30], [46, 30], [4, 196], [46, 196]].map(([u, v]) => box(u, v, u + 8, v + 8, 0, 50, '#9A6B42')).join('') + box(2, 40, 50, 194, 14, 19, '#B98654') + box(8, 60, 44, 104, 19, 38, '#D8B27C') + box(10, 126, 42, 176, 19, 34, '#8CA4B0') + box(0, 24, 58, 212, 50, 56, '#CF9B62') + [82, 140].map(v => face([[0, v, 56.200], [58, v, 56.200]], 'none', .8)).join('')
      + shadow(44, 0, 102, 46) + box(44, 0, 102, 46, 0, 42, '#CF9B62') + [14, 28].map(z => onV(46, 44, 102, z, z + 2, '#7E532F', 0) + face([[102, 0, z], [102, 46, z]], 'none', 1)).join('') + onV(46, 49, 55, 0, 42, D('#E0B17A'), 1) + onV(46, 91, 97, 0, 42, D('#E0B17A'), 1)
      + shadow(112, 0, 160, 42) + box(112, 0, 160, 42, 0, 30, '#A9774A') + box(116, 2, 158, 38, 30, 58, '#CF9B62') + onV(38, 116, 158, 43, 45, '#7E532F', 0),
  },
  'The living room': {
    paper: 'stripes', ground: 'planks', rug: ['#CFE3F2', '#6F9CC4'], spots: [[40, 150, 36]],
    art: () => pane(onU, 84, 150, 78, 128, '#8DB9DD') + shadow(0, 36, 64, 204) + box(0, 36, 64, 52, 0, 46, '#E98B7B') + box(0, 52, 18, 188, 0, 64, '#E98B7B') + box(18, 52, 62, 188, 0, 26, '#D97767') + box(18, 53, 61, 119, 26, 35, '#F4A596') + box(18, 121, 61, 187, 26, 35, '#F4A596')
      + box(19, 58, 29, 84, 35, 58, '#FFD679') + box(19, 156, 29, 182, 35, 58, '#8DC7C0') + box(0, 188, 64, 204, 0, 46, '#E98B7B')
      + shadow(40, 0, 164, 42) + box(40, 0, 164, 42, 0, 34, '#B77B4B') + drawersV(42, 40, 164, 2, 32, 1, 3, '#D69C66') + box(94, 12, 112, 24, 34, 40, '#3B3A48') + box(60, 14, 146, 20, 40, 92, '#3B3A48') + onV(20, 64, 142, 44, 88, V('#8FD3EC'), 1) + onV(20, 64, 142, 44, 56, '#7CC68A', 0) + onV(20, 122, 130, 72, 80, '#FFE07A', 0),
  },
  'The classroom': {
    paper: 'dots', ground: 'checks', rug: ['#FFE6A6', '#E8A94E'], spots: [[24, 168, 50]],
    art: () => pane(onU, 74, 134, 78, 128) + ['#F2A39A', '#F7D275', '#9CC4EE'].map((c, i) => onU(0, 150 + i * 20, 166 + i * 20, 84, 104, D(c), 1)).join('') + shadow(0, 34, 46, 214) + box(0, 34, 46, 214, 0, 46, '#F3DDB8') + cells(2, 5, (r, k) => onU(46, 38 + k * 35, 69 + k * 35, 4 + r * 21, 22 + r * 21, D(['#F2A39A', '#9CC4EE', '#9CD1B0', '#F7D275', '#B9A4E3'][(r * 2 + k) % 5]), 1) + knob(46, 53 + k * 35, 13 + r * 21, '#FFF6E8')) + box(0, 32, 49, 216, 46, 50, '#D9A06C')
      + onV(0, 40, 176, 60, 128, D('#C98F5F')) + onV(0, 45, 171, 65, 123, V('#3F8268'), 1) + [[56, 66, 84], [72, 94, 84], [56, 104, 100], [56, 88, 112], [128, 152, 84], [128, 160, 98]].map(([a, b, z]) => onV(0, a, b, z, z + 2, '#EAF5EC', 0)).join('') + onV(0, 62, 90, 58, 61, '#FFF8EC', .8)
      + shadow(64, 8, 156, 48) + box(64, 8, 156, 48, 0, 42, '#C98F5F') + drawersV(48, 116, 154, 3, 40, 2, 1, '#E0AE7A') + onV(48, 68, 110, 4, 39, D('#B87C4C'), 1) + box(61, 5, 159, 51, 42, 47, '#E3B47C') + box(70, 14, 92, 34, 47, 52, '#E5484D') + box(71, 15, 91, 33, 52, 56, '#3B78E7'),
  },
  'The attic': {
    paper: 'boards', ground: 'planks', rug: ['#E7C9E0', '#A878A8'], spots: [[30, 160, 48]],
    art: () => pane(onU, 96, 142, 84, 126, '#C7A7D8') + shadow(0, 34, 58, 96) + box(0, 34, 58, 96, 0, 42, '#D8AE78') + onU(58, 60, 70, 0, 42, '#F0D9AE', .8) + box(4, 42, 46, 84, 42, 76, '#E3BE8C') + onU(46, 58, 67, 42, 76, '#F4E2BC', .8)
      + shadow(0, 110, 62, 208) + box(0, 110, 60, 208, 0, 32, '#8A5BB0') + box(0, 108, 62, 210, 32, 48, '#A878CC') + [126, 184].map(v => onU(60, v, v + 8, 0, 32, D('#F2C653'), 1) + onU(62, v, v + 8, 32, 48, D('#F2C653'), 1) + top(0, v, 62, v + 8, 48.500, D('#F2C653'), 1)).join('') + onU(62, 152, 166, 24, 38, D('#F2C653'), 1)
      + shadow(44, 0, 126, 50) + box(44, 0, 126, 50, 0, 122, '#B77B4B') + [47, 86].map(u => onV(50, u, u + 37, 5, 114, D('#CF9560'), 1) + onV(50, u + 6, u + 31, 62, 106, V('#DDAA74'), 1) + onV(50, u + 6, u + 31, 12, 54, V('#DDAA74'), 1)).join('') + knob(81, 50, 58) + knob(89, 50, 58) + box(41, 0, 129, 53, 122, 127, '#CF9560')
      + shadow(136, 0, 186, 42) + box(136, 0, 186, 42, 0, 36, '#D8AE78') + onV(42, 156, 166, 0, 36, '#F0D9AE', .8) + box(142, 4, 176, 34, 36, 62, '#E3BE8C'),
  },
  'The treehouse': {
    paper: 'boards', ground: 'planks', rug: ['#D5EBB8', '#86B45F'], spots: [[30, 150, 40]],
    art: () => pane(onU, 78, 138, 70, 124, '#F2C07A') + shadow(0, 34, 60, 206) + box(0, 34, 60, 206, 0, 28, '#A9774A') + drawersU(60, 36, 204, 2, 26, 1, 3, '#C08A58') + box(2, 36, 58, 204, 28, 38, '#8CC9A0') + box(3, 40, 20, 74, 38, 56, '#FFD679') + box(3, 168, 20, 202, 38, 56, '#F2A39A')
      + shadow(40, 0, 104, 46) + box(40, 0, 104, 46, 0, 44, '#B98654') + [14, 29].map(z => onV(46, 40, 104, z, z + 2, '#7E532F', 0)).join('') + box(44, 2, 92, 40, 44, 82, '#CF9B62') + [56, 69].map(z => onV(40, 44, 92, z, z + 2, '#7E532F', 0)).join('')
      + [122, 158].map(u => onV(0, u, u + 7, 0, 150, D('#A9774A'), 1)).join('') + [14, 36, 58, 80, 102, 124].map(z => onV(0, 120, 167, z, z + 6, D('#CF9B62'), 1)).join('')
      + dots([[0, 30, 128], [0, 44, 138], [0, 56, 126], [0, 156, 136], [0, 172, 126], [0, 188, 138], [20, 0, 134], [36, 0, 124], [52, 0, 138], [186, 0, 132], [204, 0, 142]], 13, '#6DAF62') + dots([[0, 36, 134], [0, 176, 134], [30, 0, 132], [196, 0, 138]], 9, '#8FCB78'),
  },
  'The music room': {
    paper: 'stripes', ground: 'planks', rug: ['#F3CFD8', '#C2607C'], spots: [[24, 72, 82]],
    art: () => pane(onU, 156, 206, 74, 126, '#C2607C') + picture(onU, 64, 116, 96, 128, '#FFE9C2', '#B9A4E3') + shadow(0, 36, 66, 146) + box(0, 36, 34, 146, 0, 78, '#5A3A46') + box(34, 36, 62, 146, 30, 42, '#5A3A46') + box(54, 38, 61, 46, 0, 30, '#5A3A46') + box(54, 136, 61, 144, 0, 30, '#5A3A46') + top(37, 41, 60, 141, 42.500, '#FFFDF6', 1)
      + Array.from({ length: 13 }, (_, i) => face([[37, 48.700 + i * 7.100, 42.600], [60, 48.700 + i * 7.100, 42.600]], 'none', .7)).join('') + [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].map(i => top(37, 46.700 + i * 7.100, 51, 50.700 + i * 7.100, 43, '#2F2530', 0)).join('') + onU(34, 74, 108, 48, 68, '#FFF8EC', 1) + [52, 57, 62].map(z => onU(34, 78, 104, z, z + 1, '#8E7C86', 0)).join('') + box(0, 34, 37, 148, 78, 82, '#6E4A57')
      + shadow(0, 164, 46, 206) + box(0, 164, 46, 206, 0, 32, '#C2607C') + box(0, 162, 48, 208, 32, 40, '#E08AA0')
      + shadow(46, 0, 156, 40) + box(46, 0, 156, 40, 0, 56, '#C98F5F') + cells(1, 3, (r, k) => onV(40, 51 + k * 35, 82 + k * 35, 5, 51, V('#7B4C30'), 1)) + [[55, 64, '#E5484D'], [65, 72, '#3B78E7'], [88, 96, '#FFC933'], [97, 107, '#3FA860'], [123, 133, '#8A5BD6'], [134, 142, '#FF8D2B']].map(([a, b, c]) => onV(40, a, b, 6, 44, D(c), .9)).join('') + box(43, 0, 159, 43, 56, 60, '#E0AE7A')
      + box(62, 10, 94, 32, 60, 70, '#F7D275') + box(110, 8, 142, 34, 60, 88, '#8C5A6B') + onV(34, 114, 138, 64, 84, V('#3B3A48'), 1),
  },
  'The library': {
    paper: 'stripes', ground: 'planks', rug: ['#D9E6C5', '#7C9C5E'], spots: [],
    art: () => pane(onU, 152, 204, 74, 128, '#7C9C5E') + bookcase('U', 0, 36, 138, 44, 126) + shadow(0, 154, 56, 212) + box(0, 154, 16, 212, 0, 62, '#7FA36B') + box(16, 154, 56, 164, 0, 36, '#7FA36B') + box(16, 164, 54, 202, 0, 24, '#8FB57A') + box(16, 202, 56, 212, 0, 36, '#7FA36B')
      + bookcase('V', 0, 46, 158, 40, 126),
  },
  'The toy shop': {
    paper: 'dots', ground: 'checks', rug: ['#FFF0C2', '#F2A33C'], spots: [[32, 168, 50]],
    art: () => pane(onU, 84, 148, 76, 128, '#F28CA2') + shadow(0, 34, 58, 210) + box(0, 34, 58, 210, 0, 46, '#F28CA2') + [0, 1, 2, 3, 4].map(i => onU(58, 38 + i * 35, 55 + i * 35, 0, 46, '#FFF6EE', .6)).join('') + box(0, 32, 62, 212, 46, 51, '#FFF6EE') + box(14, 50, 44, 84, 51, 72, '#6CA2EF') + onU(44, 55, 79, 56, 68, V('#DDF1E4'), 1)
      + shadow(44, 0, 164, 40) + box(44, 0, 164, 40, 0, 116, '#8CC9D6') + cells(3, 3, (r, k) => onV(40, 49 + k * 38, 83 + k * 38, 5 + r * 37, 37 + r * 37, D('#E9F7F8'), 1)) + cells(3, 3, (r, k) => onV(40, 55 + k * 38, 77 + k * 38, 5 + r * 37, 22 + ((r + k) % 3) * 4 + r * 37, D(['#E5484D', '#FFC933', '#8A5BD6', '#3FA860', '#FF8FB8', '#3B78E7', '#FF8D2B', '#45C4C0', '#E5484D'][r * 3 + k]), 1) + onV(40, 64 + k * 38, 68 + k * 38, 5 + r * 37, 22 + ((r + k) % 3) * 4 + r * 37, '#FFF6EE', 0))
      + box(41, 0, 167, 44, 116, 122, '#F28CA2'),
  },
  'The beach hut': {
    paper: 'boards', ground: 'planks', rug: ['#CDEFF2', '#4FB3C2'], spots: [[30, 150, 40]],
    art: () => pane(onU, 82, 150, 68, 126, '#FFD27A') + shadow(0, 34, 60, 206) + box(0, 34, 60, 206, 0, 28, '#FDF6E6') + drawersU(60, 36, 204, 2, 26, 1, 4, '#BFE6EA') + box(2, 36, 58, 204, 28, 38, '#FF9F7A') + [52, 86, 120, 154, 188].map(v => top(2, v, 58, v + 10, 38.500, '#FFF6EE', 0) + onU(58, v, v + 10, 28, 38, '#FFF6EE', 0)).join('')
      + [[58, '#3FB5C4', '#FFF6EE'], [92, '#FFC933', '#E5484D'], [126, '#F28CA2', '#FFF6EE']].map(([u, c, d]) => { const [x, y] = point(u, 8, 0); return `<g transform="translate(${x} ${y}) skewY(26.500)"><path d="M0 0Q-15-30-14-72-11-112 0-126 11-112 14-72 15-30 0 0z" fill="${D(c)}" stroke="${INK}" stroke-width="1.300"/><path d="M-3-5V-118H3V-5z" fill="${d}"/><path d="M-14-58H14V-48H-14z" fill="${d}" opacity=".9"/></g>`; }).join('')
      + shadow(150, 0, 200, 44) + box(150, 0, 200, 44, 0, 40, '#FFF6EE') + box(150, 0, 200, 44, 14, 24, '#3FB5C4') + box(147, 0, 203, 47, 40, 48, '#3FB5C4'),
  },
  'The laundry room': {
    paper: 'tiles', ground: 'checks', rug: ['#E8DDF5', '#9B82C9'], spots: [[30, 176, 54]],
    art: () => pane(onU, 130, 186, 80, 128, '#B9A4E3') + shadow(0, 34, 58, 210) + [36, 92].map(v => box(0, v, 56, v + 54, 0, 52, '#F6F7FA') + onU(56, v + 4, v + 50, 42, 49, D('#DCE3EA'), .9) + knob(56, v + 42, 45.500, '#E5484D') + ring(56, v + 27, 21, 17, '#C3CCD6') + ring(56, v + 27, 21, 12, '#7CCBEA')).join('') + box(0, 148, 56, 210, 0, 52, '#B9A4E3') + drawersU(56, 148, 210, 3, 50, 2, 1, '#D3C5EE') + box(0, 34, 59, 212, 52, 57, '#FFFDF8')
      + box(10, 48, 40, 78, 57, 74, '#8FB2E8') + box(12, 50, 38, 76, 74, 80, '#FFF6EE') + shadow(44, 0, 104, 48) + box(44, 0, 104, 48, 0, 46, '#E3BE8C') + [10, 20, 30].map(z => onV(48, 46, 102, z, z + 2, '#A9774A', 0)).join('') + box(48, 4, 100, 44, 46, 54, '#F2A39A') + box(54, 8, 92, 40, 54, 61, '#9CC4EE')
      + onV(0, 46, 200, 110, 113, '#C98F5F', 1) + [[58, '#F7D275'], [92, '#9CD1B0'], [126, '#F2A39A'], [160, '#9CC4EE']].map(([u, c]) => onV(1, u, u + 24, 76, 111, D(c), 1)).join('') + shadow(122, 0, 180, 42) + box(122, 0, 180, 42, 0, 50, '#F6F7FA') + drawersV(42, 122, 180, 2, 48, 2, 1, '#D3C5EE') + box(119, 0, 183, 45, 50, 54, '#FFFDF8'),
  },
};

const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
// wallpaper, in units along the wall and up it
const PAPERS = {
  stripes: c => [30, 30, rect(0, 0, 15, 30, lt(c, .3)) + rect(7, 0, 1.2, 30, c)],
  dots: c => [26, 26, [[6, 6], [19, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${lt(c, .55)}"/>`).join('')],
  tiles: c => [22, 22, rect(0, 0, 22, 22, lt(c, .55)) + rect(1, 1, 20, 20, lt(c, .18)) + rect(2, 2, 18, 2, lt(c, .5))],
  boards: c => [26, 90, rect(0, 0, 1.6, 90, dk(c, .22)) + rect(1.6, 0, 2, 90, lt(c, .3)) + rect(13, 20, .9, 34, dk(c, .1)) + rect(19, 50, .9, 30, dk(c, .1))],
};
const GROUNDS = {
  planks: c => [44, 180, rect(0, 0, 22, 180, lt(c, .12)) + rect(22, 0, 22, 180, lt(c, .02)) + rect(0, 0, 1.3, 180, dk(c, .2)) + rect(22, 0, 1.3, 180, dk(c, .2)) + rect(0, 60, 22, 1.3, dk(c, .2)) + rect(22, 150, 22, 1.3, dk(c, .2))
    + rect(7, 8, .9, 40, dk(c, .09)) + rect(14, 80, .9, 70, dk(c, .09)) + rect(30, 20, .9, 80, dk(c, .09)) + rect(37, 90, .9, 50, dk(c, .09))],
  checks: c => [76, 76, rect(0, 0, 38, 38, lt(c, .45)) + rect(38, 38, 38, 38, lt(c, .45)) + [0, 38].map(q => rect(q, 0, 1, 76, dk(c, .12)) + rect(0, q, 76, 1, dk(c, .12))).join('')],
};

/** What hangs on the walls past the furniture, where you get to by looking around. */
const beyond = room => {
  const wood = '#C98F5F', hill = dk(room.floor, .1);
  return picture(onU, 240, 286, 80, 122, '#FFE9C2', hill) + pane(onU, 334, 394, 72, 126, room.wall) + picture(onU, 450, 500, 80, 122, '#CDE9F5', hill)
    + onV(0, 222, 290, 0, 132, '#FFF8EC') + onV(0, 228, 284, 0, 126, D(wood)) + [[10, 56], [66, 116]].map(([a, b]) => onV(0, 236, 276, a, b, V(lt(wood, .2)), 1)).join('') + knob(234, 0, 61)
    + picture(onV, 330, 382, 80, 122, '#CDE9F5', hill) + pane(onV, 434, 494, 72, 126, room.wall);
};

/** The whole room with its corner at x, y. */
export function scene(room, x, y) {
  const s = SCENES[room.name], [rug, trim] = s.rug, key = room.name.replace(/\W/g, '');
  const pattern = (id, [w, h, body], m) => `<pattern id="${key}${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="matrix(${m})">${body}</pattern>`;
  const wall = side => {
    const on = side === 'L' ? (a, b, z0, z1, c, line) => onU(0, a, b, z0, z1, c, line) : (a, b, z0, z1, c, line) => onV(0, a, b, z0, z1, c, line);
    return on(0, 1600, 0, 1600, side === 'L' ? room.wall : dk(room.wall, .05), 0) + on(0, 1600, 0, 1600, `url(#${key}${side})`, 0) + (side === 'R' ? on(0, 1600, 0, 1600, 'rgb(60 30 80 / .06)', 0) : '')
      + on(0, 1600, 0, 13, '#FFFAF0', 1) + on(0, 1600, 9, 10, dk('#FFFAF0', .12), 0);
  };
  return `<defs>${pattern('L', PAPERS[s.paper](room.wall), '-1 .5 0 1 0 0')}${pattern('R', PAPERS[s.paper](room.wall), '1 .5 0 1 0 0')}${pattern('F', GROUNDS[s.ground](room.floor), '1 .5 -1 .5 0 0')}</defs>
    <g transform="translate(${x} ${y})">
      ${top(0, 0, 3000, 3000, 0, room.floor, 0)}${top(0, 0, 3000, 3000, 0, `url(#${key}F)`, 0)}${wall('L')}${wall('R')}
      ${top(0, 0, 6, 1600, 0, 'rgb(40 20 50 / .14)', 0)}${top(0, 0, 1600, 6, 0, 'rgb(40 20 50 / .14)', 0)}
      ${top(106, 106, 452, 452, -4, dk(trim, .25))}${top(106, 106, 452, 452, 0, D(trim))}${top(118, 118, 440, 440, 0, rug, 0)}${top(128, 128, 430, 430, 0, `none" stroke-dasharray="6 5`, 0).replace('stroke-dasharray', `stroke="${trim}" stroke-width="2.5" stroke-dasharray`)}
      ${beyond(room)}${s.art()}
    </g>`;
}
/** Places on the furniture, from the corner. */
export const spots = room => SCENES[room.name].spots.map(q => point(...q));
