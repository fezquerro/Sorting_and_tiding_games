// Objects by name and tint, and the icons of the app. The object drawings are in things.js.
import { DRAW } from './things.js';

const TINT = {
  red: '#E5484D', blue: '#3B78E7', yellow: '#FFC933', green: '#3FA860',
  pink: '#FF8FB8', violet: '#8A5BD6', orange: '#FF8D2B', aqua: '#45C4C0', white: '#FFF8EE',
};

/** id is "name" or "name:tint", for example "sock:blue". */
export function drawItem(id) {
  const [name, tint] = id.split(':');
  return DRAW[name](TINT[tint]);
}
export const itemSvg = id => `<svg viewBox="-26 -26 52 52" aria-hidden="true">${drawItem(id)}</svg>`;
const FULL = { heli: 'helicopter', xylo: 'xylophone', skate: 'skateboard', ufo: 'UFO', dino: 'dinosaur', rings: 'ring tower', top: 'spinning top', yoyo: 'yo-yo', puzzle: 'puzzle piece' };
export const itemName = id => {
  const [name, tint] = id.split(':');
  const full = FULL[name] ?? name;
  return tint ? `${tint} ${full}` : full;
};

const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  back: icon('<path d="M15 5l-7 7 7 7"/>'),
  restart: icon('<path d="M5 12a7 7 0 1 0 2.200-5.100"/><path d="M4.500 4v4.500H9"/>'),
  gear: icon('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>'),
  undo: icon('<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.500 5.500 0 0 1 0 11H9"/>'),
  bottle: icon('<path d="M9 3h6M10 3v5l-2 3v8a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-8l-2-3V3M12 13v5M9.500 15.500h5"/>'),
  shuffle: icon('<path d="M4 7h3l9 10h4M4 17h3l2.500-2.800M13.500 9.800L16 7h4M17.500 4.500L20 7l-2.500 2.500M17.500 14.500L20 17l-2.500 2.500"/>'),
  hint: icon('<path d="M9 17.500h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.500-.8 1.200-.8 2h-5.400c0-.8-.2-1.500-.8-2z"/>'),
  wand: icon('<path d="M4 20L14 10M16.500 3l1.200 3.300L21 7.500l-3.300 1.200L16.500 12l-1.200-3.300L12 7.500l3.300-1.200z"/>'),
  plus: icon('<path d="M12 5v14M5 12h14"/>'),
  eye: icon('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>'),
  share: icon('<path d="M12 15V4M8.500 7L12 3.500 15.500 7M7 11H6v9h12v-9h-1"/>'),
  lock: icon('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>'),
};
