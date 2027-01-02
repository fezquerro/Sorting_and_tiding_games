// Admin mode: every level of every game, checked automatically and open to play.
// It lives at #/admin and never changes the player's own progress.
import { store, levelRand, el } from './core.js';
import { ICON } from './art.js';

const ADMIN_LEVELS = 60;   // how many levels are checked of a game that never ends

const openedList = id => store.get(`opened:${id}`, []);
export function markOpened(id, level) {
  const list = openedList(id);
  if (!list.includes(level)) store.set(`opened:${id}`, [...list, level]);
}

/** Returns '' when the level is fine, otherwise what is wrong with it. */
export function checkLevel(game, level) {
  try { return game.admin.check(level, levelRand(game.id, level)); } catch (err) { return `crashed: ${err.message}`; }
}

export function adminPage(games, game) {
  const opened = new Set(openedList(game.id));
  const count = game.levels ?? ADMIN_LEVELS;
  const levels = Array.from({ length: count }, (_, i) => i + 1);
  const seen = levels.filter(n => opened.has(n)).length;

  const page = el(`<main class="admin">
    <header>
      <a class="round" href="#/" aria-label="Leave admin mode">${ICON.back}</a>
      <h1>Admin mode</h1>
    </header>
    <nav aria-label="Games">${games.map(g => `<a href="#/admin/${g.id}" ${g === game ? 'aria-current="page"' : ''}>${g.title}</a>`).join('')}</nav>
    <p class="report" role="status">Checking the levels. You have opened ${seen}.</p>
    <form><label for="goto">Go to any level</label><input id="goto" type="number" inputmode="numeric" min="1" max="${game.levels ?? 9999}" required><button class="btn">Open</button></form>
    <div class="sheetlist">${levels.map(n => `<a href="#/admin/${game.id}/${n}"><div class="thumb" aria-hidden="true"></div>
      <strong>${n}${opened.has(n) ? '<span>opened</span>' : ''}</strong><small>Checking</small></a>`).join('')}</div>
  </main>`);
  page.querySelector('form').onsubmit = e => {
    e.preventDefault();
    location.hash = `#/admin/${game.id}/${page.querySelector('#goto').valueAsNumber}`;
  };

  // one level at a time, so that the page can be used while the slower games are checked
  const report = page.querySelector('.report'), cards = [...page.querySelector('.sheetlist').children];
  let n = 0, problems = 0;
  const next = () => {
    if (n && !page.isConnected) return;   // the player went somewhere else
    const until = performance.now() + 30;
    while (n < count && performance.now() < until) {
      const level = ++n, card = cards[level - 1], problem = checkLevel(game, level);
      if (problem) {
        problems++;
        card.classList.add('bad');
        card.querySelector('small').replaceWith(el(`<em>${problem}</em>`));
      } else {
        card.querySelector('.thumb').innerHTML = game.admin.thumb(level, levelRand(game.id, level));
        card.querySelector('small').textContent = game.admin.label(level, levelRand(game.id, level));
      }
    }
    report.classList.toggle('bad', problems > 0);
    if (n < count) { report.textContent = `Checked ${n} of ${count} levels. You have opened ${seen}.`; setTimeout(next); return; }
    report.textContent = `${problems ? `${problems} of ${count} levels have a problem` : `All ${count} levels passed the automatic check`}. You have opened ${seen}.`;
  };
  setTimeout(next);
  return page;
}

/** Bar shown while playing a level in admin mode. */
export function adminBar(game, level, solve) {
  const bar = el(`<div class="adminbar">
    <a ${level > 1 ? `href="#/admin/${game.id}/${level - 1}"` : 'aria-disabled="true"'}>Previous</a>
    <button>Finish level</button>
    <a ${level < (game.levels ?? Infinity) ? `href="#/admin/${game.id}/${level + 1}"` : 'aria-disabled="true"'}>Next</a></div>`);
  bar.querySelector('button').onclick = solve;
  return bar;
}
