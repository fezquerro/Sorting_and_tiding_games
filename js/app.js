// App shell: menu, level progress, settings, install prompt.
import { store, settings, saveSettings, levelRand, sfx, wakeAudio, el, replay, COLORS } from './core.js';
import { ICON, itemSvg } from './art.js';
import { adminPage, adminBar, markOpened } from './admin.js';
import gems from './games/gems.js';
import rooms from './games/tidy.js';
import bottles from './games/bottles.js';
import blend from './games/blend.js';

const GAMES = [gems, rooms, bottles, blend];
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const toastBox = document.getElementById('toast');

let current = null;       // the running game
let installEvent = null;  // Android / desktop Chrome install prompt

// ---------- progress ----------
/** The last level of a game: most never end. */
const lastOf = id => GAMES.find(g => g.id === id).levels ?? Infinity;
const unlocked = id => Math.min(store.get(`unlocked:${id}`, 1), lastOf(id));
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
const view = document.querySelector('meta[name=viewport]'), anyZoom = view.content;
/** A game fills the screen exactly, so it goes back to normal size and stays there. Other pages can be zoomed. */
function lockZoom(on) { view.content = on ? `${anyZoom}, maximum-scale=1` : anyZoom; }
function stopGame() {
  document.querySelector('.confetti')?.remove();
  toastBox.classList.remove('show');
  if (!current) return;
  current.timers.forEach(clearTimeout);
  current.game?.destroy?.();
  current = null;
  lockZoom(false);
}

/** `mode` is 'admin', 'learn' for a lesson of the tutorial, or nothing. Only normal play counts as progress. */
function play(def, level, mode = '') {
  const admin = mode === 'admin', lesson = mode === 'learn' ? def.lessons[level - 1] : null;
  const name = lesson ? `Lesson ${level}` : `Level ${level}`;
  stopGame();
  if (admin) markOpened(def.id, level);
  else if (!lesson) store.set(`at:${def.id}`, level);
  const page = el(`<main class="play p-${def.id}">
    <header>
      <a class="round" href="${admin ? `#/admin/${def.id}` : '#/'}" aria-label="${admin ? 'Back to the level list' : 'Back to all games'}">${ICON.back}</a>
      <button class="level" aria-label="${def.title}, ${name}. Choose a level"><strong>${def.title}</strong><small>${name}</small></button>
      <button class="round" data-restart aria-label="Restart level">${ICON.restart}</button>
    </header>
    <p class="status" aria-live="polite"></p>
    <section class="stage"></section>
    <footer class="tools"></footer>
  </main>`);
  app.replaceChildren(page);
  document.title = `${def.title} - All Sorted`;
  page.querySelector('.level').onclick = () => { if (admin) location.hash = `#/admin/${def.id}`; else showLevels(def, lesson ? levelAt(def.id) : level); };
  page.querySelector('[data-restart]').onclick = () => play(def, level, mode);

  lockZoom(true);
  const run = current = { timers: new Set(), game: null, won: false };
  const tools = page.querySelector('.tools');
  const status = page.querySelector('.status');

  const ctx = {
    host: page.querySelector('.stage'),
    level,
    admin,
    lesson,
    rand: levelRand(lesson ? `${def.id}-learn` : def.id, level),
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
      if (!admin && !lesson) {
        store.set(`unlocked:${def.id}`, Math.max(unlocked(def.id), level + 1));
        store.set(`at:${def.id}`, level + 1);
      }
      ctx.later(() => { sfx.win(); confetti(); }, delay);
      if (lesson && level === def.lessons.length) store.set(`taught:${def.id}`, true);
      if (lesson) { ctx.later(() => lessonDone(def, level), delay + 900); return; }
      ctx.later(() => {
        const last = level >= lastOf(def.id), next = last ? 1 : level + 1;
        const node = el(`<div class="card"><h2>${def.cheer(level)}</h2><p>${last ? `That was the last of ${level} levels.` : `Level ${level} is done.`}</p>
          <button class="btn" data-next autofocus>${last ? 'Start again' : `Play level ${next}`}</button>
          <button class="btn quiet" data-home>${admin ? 'Level list' : 'All games'}</button></div>`);
        node.querySelector('[data-next]').onclick = () => { sheet.close(); if (admin) location.hash = `#/admin/${def.id}/${next}`; else play(def, next); };
        node.querySelector('[data-home]').onclick = () => { sheet.close(); location.hash = admin ? `#/admin/${def.id}` : '#/'; };
        openSheet(node, 'win');
      }, delay + 900);
    },
  };
  ctx.status(def.how);
  run.game = def.create(ctx);
  if (admin) status.after(adminBar(def, level, () => { if (!run.won) run.game.solve(); }));
  else if (lesson) {
    const bar = el(`<div class="adminbar coach"><p><b>${level} of ${def.lessons.length}</b> ${lesson.text}</p><button>Skip tutorial</button></div>`);
    bar.querySelector('button').onclick = () => endTutorial(def);
    status.after(bar);
  } else if (def.lessons && unlocked(def.id) === 1 && !store.get(`taught:${def.id}`, false)) offerTutorial(def);
}

// ---------- tutorial: a few easy lessons, for who wants them ----------
function endTutorial(def) {
  store.set(`taught:${def.id}`, true);
  location.hash = `#/${def.id}`;
}
function offerTutorial(def) {
  const node = el(`<div class="card"><h2>New to ${def.title}?</h2><p>Learn it in ${def.lessons.length} short lessons, or start right away.</p>
    <button class="btn" data-learn autofocus>Show me how</button><button class="btn quiet" data-skip>Skip</button></div>`);
  const answer = () => { store.set(`taught:${def.id}`, true); sheet.close(); };
  node.querySelector('[data-learn]').onclick = () => { answer(); location.hash = `#/${def.id}/learn/1`; };
  node.querySelector('[data-skip]').onclick = answer;
  openSheet(node);
}
function lessonDone(def, level) {
  const last = level === def.lessons.length;
  const node = el(`<div class="card"><h2>${last ? 'You are ready' : 'Well done'}</h2><p>${last ? 'That is all there is to know.' : `Lesson ${level} of ${def.lessons.length} is done.`}</p>
    <button class="btn" data-next autofocus>${last ? `Play level ${levelAt(def.id)}` : 'Next lesson'}</button>
    ${last ? '' : '<button class="btn quiet" data-skip>Skip the rest</button>'}</div>`);
  node.querySelector('[data-next]').onclick = () => { sheet.close(); if (last) endTutorial(def); else location.hash = `#/${def.id}/learn/${level + 1}`; };
  const skip = node.querySelector('[data-skip]');
  if (skip) skip.onclick = () => { sheet.close(); endTutorial(def); };
  openSheet(node, 'win');
}

function showLevels(def, level) {
  const top = unlocked(def.id);
  const count = Math.min(lastOf(def.id), Math.max(20, Math.ceil((top + 5) / 5) * 5));
  const node = el(`<div class="card"><h2>${def.title}</h2><p>${def.how}</p><div class="levels">
    ${Array.from({ length: count }, (_, i) => i + 1).map(n => `<button data-n="${n}" ${n > top ? 'disabled' : ''} ${n === level ? 'aria-current="true"' : ''} aria-label="Level ${n}${n > top ? ', locked' : ''}">${n > top ? ICON.lock : n}</button>`).join('')}
    </div>${def.lessons ? '<button class="btn quiet" data-learn>How to play</button>' : ''}<button class="btn quiet" data-close>Close</button></div>`);
  node.onclick = e => {
    if (e.target.closest('[data-learn]')) {
      sheet.close();
      if (location.hash === `#/${def.id}/learn/1`) play(def, 1, 'learn'); else location.hash = `#/${def.id}/learn/1`;
    }
    const n = e.target.closest('[data-n]');
    if (n) {
      sheet.close();
      // from a lesson, go back to the game's own address first
      if (location.hash.includes('/learn/')) { store.set(`at:${def.id}`, Number(n.dataset.n)); location.hash = `#/${def.id}`; } else play(def, Number(n.dataset.n));
    }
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
  const [id, number, lesson] = admin ? parts.slice(1) : parts;
  const def = GAMES.find(g => g.id === id);
  if (admin && def && Number(number) >= 1 && Number(number) <= lastOf(id)) play(def, Math.floor(Number(number)), 'admin');
  else if (admin) {
    stopGame();
    app.replaceChildren(adminPage(GAMES, def ?? GAMES[0]));
    document.title = 'Admin mode - All Sorted';
    scrollTo(0, 0);
  } else if (def?.lessons?.[lesson - 1] && number === 'learn') play(def, Number(lesson), 'learn');
  else if (def) play(def, levelAt(def.id));
  else { stopGame(); showHome(); }
}
window.addEventListener('hashchange', route);
['pointerup', 'keydown'].forEach(type => window.addEventListener(type, wakeAudio, { capture: true }));

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installEvent = e;
  if (document.querySelector('main.home')) showHome();   // now with the Install button
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('Offline mode unavailable:', err));
}
route();
