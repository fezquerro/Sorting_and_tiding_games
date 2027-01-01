// App shell: menu, level progress, settings, install prompt.
import { store, settings, saveSettings, levelRand, sfx, wakeAudio, el, replay, COLORS } from './core.js';
import { ICON, itemSvg } from './art.js';
import { adminPage, adminBar, markOpened } from './admin.js';
import gems from './games/gems.js';
import rooms from './games/tidy.js';
import bottles from './games/bottles.js';
import shelves from './games/shelves.js';
import blend from './games/blend.js';

const GAMES = [gems, rooms, bottles, shelves, blend];
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const toastBox = document.getElementById('toast');

let current = null;       // the running game
let installEvent = null;  // Android / desktop Chrome install prompt

// ---------- progress ----------
const unlocked = id => store.get(`unlocked:${id}`, 1);
const levelAt = id => Math.min(store.get(`at:${id}`, 1), unlocked(id));

// ---------- small UI pieces ----------
let toastTimer;
function toast(message) {
  toastBox.textContent = message;
  toastBox.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastBox.classList.remove('show'), 2400);
}
function openSheet(node, cls = '') {
  sheet.className = cls;
  sheet.replaceChildren(node);
  if (!sheet.open) sheet.showModal();
}
sheet.addEventListener('click', e => {
  if (e.target === sheet && !sheet.classList.contains('win')) sheet.close();
});
// Escape on the "level done" card should move on, not leave a finished board behind.
sheet.addEventListener('cancel', e => { if (sheet.classList.contains('win')) e.preventDefault(); });

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el('<div class="confetti" aria-hidden="true"></div>');
  for (let i = 0; i < 46; i++) {
    const c = COLORS[i % 8].hex;
    box.append(el(`<i style="left:${Math.random() * 100}%;background:${c};animation-delay:${(Math.random() * 0.5).toFixed(2)}s;--drift:${Math.round(Math.random() * 160 - 80)}px;--spin:${Math.round(Math.random() * 900)}deg"></i>`));
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3200);
}

// ---------- menu ----------
const PREVIEW = {
  gems: () => `<div class="pv-gems">${gems.preview()}</div>`,
  rooms: () => `<div class="pv-row">${['book:blue', 'book:yellow', 'book:red', 'teddy', 'car:red'].map(itemSvg).join('')}</div>`,
  bottles() {
    const fill = [[2, 2, 2, 2], [0, 1, 1], [4, 0, 4, 4]];
    return `<div class="pv-bottles">${fill.map(t => `<div>${t.map(c => `<i style="background:${COLORS[c].hex}"></i>`).join('')}</div>`).join('')}</div>`;
  },
  shelves: () => `<div class="pv-row">${['duck', 'duck', 'duck'].map(itemSvg).join('')}</div>`,
  blend: () => `<div class="pv-blend">${blend.preview().map(c => `<i style="background:${c}"></i>`).join('')}</div>`,
};

function wordmark() {
  const order = [0, 6, 1, 3, 7, 2, 5, 4, 0];
  let n = 0;
  const word = w => `<span>${[...w].map(ch => { const c = order[n++]; return `<b class="${[1, 4, 7].includes(c) ? 'lite' : ''}" style="--c:${COLORS[c].hex}">${ch}</b>`; }).join('')}</span>`;
  return `<h1 class="wordmark" aria-label="All Sorted">${word('ALL')}${word('SORTED')}</h1>`;
}

const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function installCard() {
  if (isStandalone() || store.get('installHidden', false)) return null;
  if (installEvent) {
    const card = el(`<div class="install"><p>Keep All Sorted on your home screen. It also plays offline.</p>
      <button class="btn" data-do="install">Install</button><button class="btn quiet" data-do="hide">Not now</button></div>`);
    card.querySelector('[data-do=install]').onclick = async () => {
      const ev = installEvent;
      installEvent = null;
      ev.prompt();
      await ev.userChoice;
      card.remove();
    };
    card.querySelector('[data-do=hide]').onclick = () => { store.set('installHidden', true); card.remove(); };
    return card;
  }
  if (isIOS()) {
    const card = el(`<div class="install"><p>To keep All Sorted on your home screen, tap Share ${ICON.share} in the browser, then <strong>Add to Home Screen</strong>.</p>
      <button class="btn quiet">Got it</button></div>`);
    card.querySelector('button').onclick = () => { store.set('installHidden', true); card.remove(); };
    return card;
  }
  return null;
}

// On this computer the menu links straight to admin mode. The published app keeps it hidden.
const isPreview = ['localhost', '127.0.0.1'].includes(location.hostname);

function showHome() {
  const page = el(`<main class="home">
    <header>${wordmark()}<button class="round" data-settings aria-label="Settings">${ICON.gear}</button></header>
    ${isPreview ? '<a class="btn adminlink" href="#/admin">Admin mode: open any level</a>' : ''}
    <nav class="cabinet" aria-label="Games">
      ${GAMES.map(g => `<a class="cubby c-${g.id}" href="#/${g.id}">
        <div class="pv" aria-hidden="true">${PREVIEW[g.id]()}</div>
        <div class="tag"><strong>${g.title}</strong><small>Level ${levelAt(g.id)}</small></div>
      </a>`).join('')}
    </nav>
  </main>`);
  page.querySelector('[data-settings]').onclick = showSettings;
  const card = installCard();
  if (card) page.append(card);
  app.replaceChildren(page);
  document.title = 'All Sorted';
}

// ---------- settings ----------
function showSettings() {
  const row = (key, label, note) => `<label class="switch"><span><strong>${label}</strong><small>${note}</small></span>
    <input type="checkbox" role="switch" data-key="${key}" ${settings[key] ? 'checked' : ''}></label>`;
  const node = el(`<div class="card"><h2>Settings</h2>
    ${row('sound', 'Sound', 'Chimes and clicks')}
    ${navigator.vibrate ? row('buzz', 'Vibration', 'A small buzz on each move') : ''}
    ${row('symbols', 'Colour symbols', 'Adds a shape to each colour in Bottles')}
    <button class="btn quiet" data-reset>Erase all progress</button>
    <button class="btn" data-close>Done</button></div>`);
  node.addEventListener('change', e => {
    settings[e.target.dataset.key] = e.target.checked;
    saveSettings();
    if (e.target.checked) { wakeAudio(); sfx.pick(); }
  });
  const reset = node.querySelector('[data-reset]');
  reset.onclick = () => {
    if (!reset.dataset.sure) {
      reset.dataset.sure = '1';
      reset.textContent = 'Tap again to erase every level';
      reset.classList.add('warn');
      return;
    }
    store.clear();
    saveSettings();
    sheet.close();
    showHome();
    toast('Progress erased');
  };
  node.querySelector('[data-close]').onclick = () => sheet.close();
  // Hidden door to admin mode: tap the word "Settings" five times.
  let taps = 0;
  node.querySelector('h2').onclick = () => { if (++taps === 5) { sheet.close(); location.hash = '#/admin'; } };
  openSheet(node);
}

// ---------- playing ----------
function stopGame() {
  document.querySelector('.confetti')?.remove();
  toastBox.classList.remove('show');
  if (!current) return;
  current.timers.forEach(clearTimeout);
  current.game?.destroy?.();
  current = null;
}

function play(def, level, admin = false) {
  stopGame();
  if (admin) markOpened(def.id, level);
  else store.set(`at:${def.id}`, level);
  const page = el(`<main class="play p-${def.id}">
    <header>
      <a class="round" href="${admin ? `#/admin/${def.id}` : '#/'}" aria-label="${admin ? 'Back to the level list' : 'Back to all games'}">${ICON.back}</a>
      <button class="level" aria-label="${def.title}, level ${level}. Choose a level"><strong>${def.title}</strong><small>Level ${level}</small></button>
      <button class="round" data-restart aria-label="Restart level">${ICON.restart}</button>
    </header>
    <p class="status" aria-live="polite"></p>
    <section class="stage"></section>
    <footer class="tools"></footer>
  </main>`);
  app.replaceChildren(page);
  document.title = `${def.title} - All Sorted`;
  page.querySelector('.level').onclick = () => { if (admin) location.hash = `#/admin/${def.id}`; else showLevels(def, level); };
  page.querySelector('[data-restart]').onclick = () => play(def, level, admin);

  const run = current = { timers: new Set(), game: null, won: false };
  const tools = page.querySelector('.tools');
  const status = page.querySelector('.status');

  const ctx = {
    host: page.querySelector('.stage'),
    level,
    admin,
    rand: levelRand(def.id, level),
    toast,
    status(text) { if (status.textContent !== text) status.textContent = text; },
    later(fn, ms) {
      const t = setTimeout(() => { run.timers.delete(t); if (current === run) fn(); }, ms);
      run.timers.add(t);
    },
    /** tools: [{ icon, label, onTap }], returns handles with set({label, disabled}) and nudge() */
    setTools(list) {
      tools.replaceChildren();
      return list.map(t => {
        const b = el(`<button>${ICON[t.icon]}<span>${t.label}</span></button>`);
        b.onclick = () => { if (!run.won) t.onTap(); };
        tools.append(b);
        return {
          set({ label, disabled }) {
            if (label !== undefined) b.querySelector('span').textContent = label;
            if (disabled !== undefined) b.disabled = disabled;
          },
          nudge() { replay(b, 'nudge'); },
        };
      });
    },
    win(delay = 500) {
      if (run.won || current !== run) return;
      run.won = true;
      if (!admin) {
        store.set(`unlocked:${def.id}`, Math.max(unlocked(def.id), level + 1));
        store.set(`at:${def.id}`, level + 1);
      }
      ctx.later(() => { sfx.win(); confetti(); }, delay);
      ctx.later(() => {
        const node = el(`<div class="card"><h2>${def.cheer(level)}</h2><p>Level ${level} is done.</p>
          <button class="btn" data-next autofocus>Play level ${level + 1}</button>
          <button class="btn quiet" data-home>${admin ? 'Level list' : 'All games'}</button></div>`);
        node.querySelector('[data-next]').onclick = () => { sheet.close(); if (admin) location.hash = `#/admin/${def.id}/${level + 1}`; else play(def, level + 1); };
        node.querySelector('[data-home]').onclick = () => { sheet.close(); location.hash = admin ? `#/admin/${def.id}` : '#/'; };
        openSheet(node, 'win');
      }, delay + 900);
    },
  };
  ctx.status(def.how);
  run.game = def.create(ctx);
  if (admin) status.after(adminBar(def, level, () => { if (!run.won) run.game.solve(); }));
}

function showLevels(def, level) {
  const top = unlocked(def.id);
  const count = Math.max(20, Math.ceil((top + 5) / 5) * 5);
  const node = el(`<div class="card"><h2>${def.title}</h2><p>${def.how}</p><div class="levels">
    ${Array.from({ length: count }, (_, i) => i + 1).map(n => `<button data-n="${n}" ${n > top ? 'disabled' : ''} ${n === level ? 'aria-current="true"' : ''} aria-label="Level ${n}${n > top ? ', locked' : ''}">${n > top ? ICON.lock : n}</button>`).join('')}
    </div><button class="btn quiet" data-close>Close</button></div>`);
  node.onclick = e => {
    const n = e.target.closest('[data-n]');
    if (n) { sheet.close(); play(def, Number(n.dataset.n)); }
    if (e.target.closest('[data-close]')) sheet.close();
  };
  openSheet(node);
  node.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' });
}

// ---------- routing (the phone's back button works) ----------
function route() {
  if (sheet.open) sheet.close();
  const parts = location.hash.slice(2).split('/');
  const admin = parts[0] === 'admin';
  const [id, number] = admin ? parts.slice(1) : parts;
  const def = GAMES.find(g => g.id === id);
  if (admin && def && Number(number) >= 1) play(def, Math.floor(Number(number)), true);
  else if (admin) {
    stopGame();
    app.replaceChildren(adminPage(GAMES, def ?? GAMES[0]));
    document.title = 'Admin mode - All Sorted';
    scrollTo(0, 0);
  } else if (def) play(def, levelAt(def.id));
  else { stopGame(); showHome(); }
}
window.addEventListener('hashchange', route);
['pointerup', 'keydown'].forEach(type => window.addEventListener(type, wakeAudio, { capture: true }));

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvent = e;
  if (!current) showHome();
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('Offline mode unavailable:', err));
}
route();
