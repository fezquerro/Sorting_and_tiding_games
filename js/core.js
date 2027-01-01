// Shared helpers: saved data, seeded randomness, sound, palette, drag and drop.

// github.io serves every repository of a user from one origin, so keys are prefixed.
const PREFIX = 'all-sorted:';

export const store = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* private mode */ }
  },
  clear() {
    try {
      Object.keys(localStorage).filter(k => k.startsWith(PREFIX)).forEach(k => localStorage.removeItem(k));
    } catch { /* private mode */ }
  },
};

export const settings = Object.assign({ sound: true, buzz: true, symbols: false }, store.get('settings', {}));
export const saveSettings = () => store.set('settings', settings);

// ---------- randomness (same level number = same layout) ----------
export function makeRand(seed) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.pick = arr => arr[Math.floor(r() * arr.length)];
  r.shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  return r;
}

/** The layout of a level depends only on the game and the level number. */
export const levelRand = (id, level) => makeRand(level * 7919 + [...id].reduce((s, c) => s * 31 + c.charCodeAt(0), 7));

// ---------- palette ----------
export const COLORS = [
  { name: 'red', hex: '#E23E48', mark: '●' },
  { name: 'yellow', hex: '#FFD23F', mark: '▲' },
  { name: 'blue', hex: '#2F6FED', mark: '■' },
  { name: 'green', hex: '#35A852', mark: '◆' },
  { name: 'pink', hex: '#FF8CC0', mark: '★' },
  { name: 'violet', hex: '#7D3FD1', mark: '✚' },
  { name: 'orange', hex: '#FF8A1F', mark: '✕' },
  { name: 'aqua', hex: '#3FD0D4', mark: '▼' },
  { name: 'brown', hex: '#8A5638', mark: '○' },
  { name: 'silver', hex: '#C3CCD6', mark: '☰' },
];

const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export function mix(hex, other, t) {
  const a = channels(hex), b = channels(other);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const darker = (hex, t = 0.22) => mix(hex, '#1B1440', t);
export const lighter = (hex, t = 0.3) => mix(hex, '#FFFFFF', t);

// ---------- sound ----------
let audio = null;
export function wakeAudio() {
  if (!settings.sound) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio ??= new AC();
  if (audio.state !== 'running') audio.resume().catch(() => {});
}
function tone(freq, dur = 0.14, { type = 'sine', vol = 0.16, at = 0, to = freq } = {}) {
  if (!settings.sound || !audio || audio.state !== 'running') return;
  const t = audio.currentTime + at;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const buzz = ms => { if (settings.buzz && navigator.vibrate) navigator.vibrate(ms); };

export const sfx = {
  pick() { tone(420, 0.07, { type: 'triangle', to: 520 }); },
  drop() { tone(300, 0.09, { type: 'triangle', to: 220 }); buzz(8); },
  bad() { tone(190, 0.16, { type: 'triangle', to: 130 }); buzz([20, 40, 20]); },
  good(step = 0) { tone(SCALE[step % SCALE.length], 0.2, { type: 'sine', vol: 0.13 }); buzz(10); },
  clink(step = 0) { tone(SCALE[step % SCALE.length] * 2, 0.11, { type: 'sine', vol: 0.05 }); },
  pour() { tone(260, 0.3, { type: 'sine', vol: 0.1, to: 620 }); },
  done() { [0, 2, 4].forEach((n, i) => tone(SCALE[n], 0.22, { at: i * 0.07 })); buzz(18); },
  win() { [0, 2, 3, 5, 7].forEach((n, i) => tone(SCALE[n], 0.34, { at: i * 0.1, type: 'triangle' })); buzz([20, 50, 40]); },
};

// ---------- DOM ----------
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export function replay(node, cls) {
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}

/**
 * Press-and-drag plus tap on anything inside `root`.
 * pick(target) -> { el, data } | null   what can be dragged from here
 * onTap(target), onDrop(data, targetUnderFinger), onLift(data), onEnd()
 */
export function dragAndTap(root, { pick, onTap, onDrop, onLift, onEnd }) {
  let active = null;

  const finish = () => {
    active?.ghost?.remove();
    active?.src?.el.classList.remove('lifted');
    active = null;
    onEnd?.();
  };
  const down = e => {
    if (active || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    active = { id: e.pointerId, x: e.clientX, y: e.clientY, target: e.target, src: pick(e.target), ghost: null };
  };
  const move = e => {
    if (!active || e.pointerId !== active.id || !active.src) return;
    const dx = e.clientX - active.x, dy = e.clientY - active.y;
    if (!active.ghost) {
      if (Math.hypot(dx, dy) < 9) return;
      const box = active.src.el.getBoundingClientRect();
      const ghost = active.src.el.cloneNode(true);
      ghost.classList.add('ghost');
      Object.assign(ghost.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px', height: box.height + 'px' });
      document.body.append(ghost);
      active.ghost = ghost;
      active.src.el.classList.add('lifted');
      onLift?.(active.src.data);
    }
    active.ghost.style.transform = `translate(${dx}px, ${dy}px) scale(1.12)`;
  };
  const up = e => {
    if (!active || e.pointerId !== active.id) return;
    const { ghost, src, target } = active;
    const under = ghost ? document.elementFromPoint(e.clientX, e.clientY) : null;
    finish();
    if (ghost) onDrop(src.data, under);
    else onTap(target);
  };
  const cancel = e => { if (active && e.pointerId === active.id) finish(); };
  // Keyboard "clicks" have detail 0; finger and mouse taps are already handled above.
  const click = e => { if (e.detail === 0) onTap(e.target); };

  root.addEventListener('pointerdown', down);
  root.addEventListener('click', click);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  return () => {
    if (active) finish();
    root.removeEventListener('pointerdown', down);
    root.removeEventListener('click', click);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
  };
}
