// Admin mode: every level of every game, checked automatically and open to play.
// It lives at #/admin and never changes the player's own progress.
import { store, levelRand, el } from './core.js';
import { ICON } from './art.js';

export const ADMIN_LEVELS = 60;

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
  const levels = Array.from({ length: ADMIN_LEVELS }, (_, i) => i + 1);
  const problems = new Map(levels.map(n => [n, checkLevel(game, n)]).filter(([, p]) => p));
  const seen = levels.filter(n => opened.has(n)).length;

  const page = el(`<main class="admin">
    <header>
      <a class="round" href="#/" aria-label="Leave admin mode">${ICON.back}</a>
      <h1>Admin mode</h1>
    </header>
    <nav aria-label="Games">${games.map(g => `<a href="#/admin/${g.id}" ${g === game ? 'aria-current="page"' : ''}>${g.title}</a>`).join('')}</nav>
    <p class="report ${problems.size ? 'bad' : ''}">${problems.size
      ? `${problems.size} of ${ADMIN_LEVELS} levels have a problem`
      : `All ${ADMIN_LEVELS} levels passed the automatic check`}. You have opened ${seen}.</p>
    <form><label for="goto">Go to any level</label><input id="goto" type="number" inputmode="numeric" min="1" max="9999" required><button class="btn">Open</button></form>
    <div class="sheetlist">${levels.map(n => {
      const problem = problems.get(n);
      const note = problem ? `<em>${problem}</em>` : `<small>${game.admin.label(n, levelRand(game.id, n))}</small>`;
      return `<a href="#/admin/${game.id}/${n}" class="${problem ? 'bad' : ''}">
        <div class="thumb" aria-hidden="true">${problem ? '' : game.admin.thumb(n, levelRand(game.id, n))}</div>
        <strong>${n}${opened.has(n) ? '<span>opened</span>' : ''}</strong>${note}</a>`;
    }).join('')}</div>
  </main>`);
  page.querySelector('form').onsubmit = e => {
    e.preventDefault();
    location.hash = `#/admin/${game.id}/${page.querySelector('#goto').valueAsNumber}`;
  };
  return page;
}

/** Bar shown while playing a level in admin mode. */
export function adminBar(game, level, solve) {
  const bar = el(`<div class="adminbar">
    <a ${level > 1 ? `href="#/admin/${game.id}/${level - 1}"` : 'aria-disabled="true"'}>Previous</a>
    <button>Finish level</button>
    <a href="#/admin/${game.id}/${level + 1}">Next</a></div>`);
  bar.querySelector('button').onclick = solve;
  return bar;
}
