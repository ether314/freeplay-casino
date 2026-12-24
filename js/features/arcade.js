// The Arcade page (#/arcade): every mini-game with its best score, its play count and a link to play it.
// It suggests the least-played one, so there is always a next game to try. Points and XP only; nothing here touches tokens.
import * as store from '../store.js';
import { levelTitle } from './levels.js';
import { h, toast } from '../ui.js';
import { dailyPickId, PICK_XP } from './pick.js';
import { ACHIEVEMENTS, achievementCount, achievementProgress, groupCounts, nextInGroup, latestInGroup } from './achievements.js';
import { PERFECT as STRIKE_PERFECT } from '../minigames/strike.js';
import { PERFECT as ECHO_PERFECT } from '../minigames/echo.js';
import { PERFECT as DIG_PERFECT } from '../minigames/dig.js';
import { nextStarAt, starsFor } from './medals.js';
import { weekStart } from './weekly.js';

/** The top score for the games where it is known, taken from the games' own PERFECT constants. */
// On a phone the table is folded under a button; it stays as the player left it for the visit.
let tableOpen = false;

export const PERFECT_SCORE = { strike: STRIKE_PERFECT, echo: ECHO_PERFECT, dig: DIG_PERFECT };

export const ARCADE_GAMES = [
  { id: 'whack', name: 'Whack-a-Gem', unit: 'points', blurb: '30 seconds, nine holes' },
  { id: 'stack', name: 'Stack Tower', unit: 'slabs', blurb: 'Drop the slabs and keep the tower straight' },
  { id: 'memory', name: 'Gem Pairs', unit: 'points', blurb: 'Find the pairs in as few attempts as you can' },
  { id: 'reaction', name: 'Quick Draw', unit: 'points', blurb: 'Tap the moment the light turns green' },
  { id: 'catch', name: 'Gem Catch', unit: 'points', blurb: 'Slide the basket under the falling gems' },
  { id: 'echo', name: 'Gem Echo', unit: 'points', blurb: 'Repeat the gems, one more each round' },
  { id: 'strike', name: 'High Striker', unit: 'points', blurb: 'Stop the marker near the middle, five swings' },
  { id: 'lockpick', name: 'Lockpick', unit: 'points', blurb: 'Crack the three-digit code in ten guesses' },
  { id: 'dig', name: 'Gem Dig', unit: 'points', blurb: 'Dig three hidden gems in twelve digs' },
];

/** The game with the fewest plays. Ties go to the earlier game in the list, so the choice is stable. */
export function leastPlayed(counts) {
  let best = ARCADE_GAMES[0];
  for (const g of ARCADE_GAMES) if ((counts[g.id] || 0) < (counts[best.id] || 0)) best = g;
  return best;
}

/** "Level 3 · Regular" for a total XP amount. Pure. */
export function levelLine(xp) {
  const level = store.levelFor(xp);
  return `Level ${level} · ${levelTitle(level)}`;
}

/** "2 games played today." from each game's last play day, or '' when none were played today. Pure. */
export function gamesTodayLine(lastPlayed, day) {
  const n = Object.values(lastPlayed || {}).filter((d) => d === day).length;
  return n ? `${n} ${n === 1 ? 'game' : 'games'} played today.` : '';
}

/** "Last played Nov 20" for a YYYY-MM-DD day, or '' when never played. Pure. */
export function lastPlayedLabel(day) {
  if (!day) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [, m, d] = day.split('-').map(Number);
  return `Last played ${months[m - 1]} ${d}`;
}

/** The n highest bests, highest first: [{ id, name, best, unit }]. Games not played yet are left out. Pure. */
export function topBests(best, games = ARCADE_GAMES, n = 3) {
  return games
    .filter((g) => best[g.id] != null)
    .map((g) => ({ id: g.id, name: g.name, best: best[g.id], unit: g.unit }))
    .sort((a, b) => b.best - a.best)
    .slice(0, n);
}

/** Row ids in the order a sort gives. `entries` are { id, best, plays }; an unplayed game has no best and counts as -1.
 *  Ties keep the list order (the sort is stable). Pure. */
export function sortOrder(entries, key, dir) {
  if (key === 'name') return [...entries].sort((a, b) => (dir === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name))).map((e) => e.id);
  const value = (e) => (key === 'week' ? e.week : key === 'plays' ? e.plays : (e.best ?? -1));
  return [...entries].sort((a, b) => (dir === 'asc' ? value(a) - value(b) : value(b) - value(a))).map((e) => e.id);
}

/** What a best score means in plain words, after its unit: Lockpick's guesses and Quick Draw's average. Empty for the rest.
 *  Quick Draw's score is 600 minus the average in milliseconds (reaction.js), so 515 is about 85 ms. */
export function bestNote(id, best) {
  if (!(best > 0)) return '';
  if (id === 'lockpick' && best % 10 === 0) {
    const n = 11 - best / 10;
    return ` (${n} ${n === 1 ? 'guess' : 'guesses'})`;
  }
  if (id === 'reaction') return ` (about ${600 - best} ms)`;
  // Gem Echo: round r is worth r squared, so a best is the rounds whose running total reaches it (30 is four rounds).
  if (id === 'echo') {
    let total = 0;
    for (let r = 1; r <= 8; r++) {
      total += r * r;
      if (total === best) return ` (${r} ${r === 1 ? 'round' : 'rounds'})`;
    }
  }
  // Gem Pairs: 8 attempts score 120; each extra attempt costs 4 points.
  if (id === 'memory' && best <= 120) return ` (${8 + (120 - best) / 4} attempts)`;
  if (id === 'dig' && best % 30 === 0) return ` (${best / 30} of 3 gems)`; // Gem Dig scores 30 a gem
  return '';
}

/** The newest unlocked arcade achievement: "Latest: Quick hands." Empty when none is unlocked. */
function arcadeLatestText(st) {
  const latest = latestInGroup(st.achievements || {}, 'Arcade');
  return latest ? `Latest: ${latest.name}.` : '';
}

/** The arcade achievements' count, the same as the Progress page's Arcade group: "Arcade 3 of 15 achievements." */
function arcadeGroupText(st) {
  const g = groupCounts(st.achievements || {}).find((x) => x.name === 'Arcade');
  return g ? `Arcade ${g.got} of ${g.total} achievements.` : '';
}

/** The last five scores, newest first, with their rounded average: "99 · 50 · 40 · 30 · 20 (avg 48)". Nothing played: "No scores yet". */
function recentText(list) {
  if (!list.length) return 'No scores yet';
  const avg = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
  return `${[...list].reverse().join(' · ')} (avg ${avg})`;
}

/** The same in words, for a screen reader: the order is said, and the dots are not read out. */
function recentSaid(list) {
  const avg = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
  return `Newest first: ${[...list].reverse().join(', ')}. Average ${avg}.`;
}

/** The next arcade achievement, with its fraction when it counts something: "Next in the arcade: Quick hands, 0 of 30 points." */
function arcadeNextText(st) {
  const next = nextInGroup(st.achievements || {}, 'Arcade');
  if (!next) return 'Every arcade achievement is unlocked.';
  const pr = achievementProgress(next.id, st);
  return `Next in the arcade: ${next.name}${pr ? `, ${pr.text}` : ''}.`;
}

/** "not played yet", "played once" or "played 4 times". Pure. */
export function playedText(n) {
  return !n ? 'not played yet' : n === 1 ? 'played once' : `played ${n} times`;
}

// "Set today" or "Set Dec 3" for a best whose day is on record (bests from before 2026-12-23 carry none).
const setOn = (day) => {
  if (!day) return null;
  if (day === store.today()) return 'Set today';
  const [y, m, d] = day.split('-').map(Number);
  return `Set ${new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
};

/** One game's card: its cover, best and stars. The whole card is the link to the game. */
function card(g, st, isPick) {
  const best = st.arcade.best[g.id];
  const stars = starsFor(g.id, best);
  const next = nextStarAt(g.id, best);
  const fresh = !((st.arcade.counts || {})[g.id] > 0);
  const thisWeek = !fresh && st.arcade.bestOn?.[g.id] >= weekStart(); // a best set since Monday
  return h('li', {}, h('a', { class: 'arcade-card', href: '#/' + g.id, 'data-id': g.id },
    h('img', { src: `assets/tables/cover-${g.id}.webp`, alt: '', width: '510', height: '312', decoding: 'async' }),
    isPick || fresh || thisWeek
      ? h('span', { class: 'arcade-ribbons' },
        isPick ? h('span', { class: 'arcade-ribbon pick', text: "Today's pick" }) : null,
        fresh ? h('span', { class: 'arcade-ribbon new', text: `New +${store.FIRST_PLAY_XP} XP` }) : null,
        thisWeek ? h('span', { class: 'arcade-ribbon record', text: 'New best this week' }) : null)
      : null,
    h('strong', { class: 'arcade-card-name', text: g.name }),
    h('span', { class: 'arcade-stars', role: 'img', 'aria-label': `${stars} of 3 stars` }, [0, 1, 2].map((i) => h('i', { class: i < stars ? 'on' : '', text: '★' }))),
    h('span', { class: 'arcade-card-best', text: best == null ? 'Not played' : `Best: ${best} ${g.unit}` }),
    h('span', { class: 'arcade-card-next', text: next == null ? 'All three stars' : `Next star at ${next}` }),
    best != null && st.arcade.bestOn?.[g.id] ? h('span', { class: 'arcade-card-when', text: setOn(st.arcade.bestOn[g.id]) }) : null));
}

export function mount(root) {
  const st = store.getState();
  const counts = st.arcade.counts || {};
  const pick = leastPlayed(counts);
  // Totals: every play, and the best score among the games that score points (stack counts slabs, so it is left out).
  const topPoints = Math.max(0, ...ARCADE_GAMES.filter((g) => g.unit === 'points').map((g) => st.arcade.best[g.id] ?? 0));
  const totalPlays = st.arcade.plays || 0;
  // First plays still to try: each mini-game's first play pays FIRST_PLAY_XP once.
  const untried = ARCADE_GAMES.filter((g) => !((counts[g.id] || 0) > 0)).length;
  const firstsText = untried === 0 ? 'You have tried every mini-game.' : `${untried} first ${untried === 1 ? 'play' : 'plays'} left: ${store.FIRST_PLAY_XP} XP each.`;
  // Bests add up: the points-scoring bests summed (slabs are left out). Nothing when no such game has a best.
  const bestSum = ARCADE_GAMES.filter((g) => g.unit === 'points' && st.arcade.best[g.id] != null).reduce((sum, g) => sum + st.arcade.best[g.id], 0);
  const bestsText = bestSum > 0 ? `Bests add up to ${bestSum.toLocaleString('en-US')} points.` : '';
  const totalsText = totalPlays === 0 ? 'No plays yet. Pick any card and have a go.' : `${totalPlays} ${totalPlays === 1 ? 'play' : 'plays'}${topPoints > 0 ? ` · best ${topPoints.toLocaleString('en-US')} points` : ''}`;
  const byId = {};
  const rows = ARCADE_GAMES.map((g) => {
    const best = st.arcade.best[g.id];
    const tr = h('tr', { 'data-id': g.id, class: g.id === pick.id ? 'arcade-suggested' : null },
      h('td', {}, h('a', { href: '#/' + g.id, text: g.name }), h('div', { class: 'muted small', text: g.blurb.replace(/ (\S+)$/, '\u00a0$1') })),
      h('td', { class: 'num', 'data-label': 'Best' }, h('span', { text: best == null ? 'Not played' : `${best} ${g.unit}${bestNote(g.id, best)}` }), PERFECT_SCORE[g.id] && best == null ? h('div', { class: 'muted small arcade-perfect', text: `Perfect: ${PERFECT_SCORE[g.id]}` }) : null, PERFECT_SCORE[g.id] && best != null ? h('div', { class: 'muted small arcade-share', text: `${Math.round((best / PERFECT_SCORE[g.id]) * 100)}% of ${PERFECT_SCORE[g.id]}` }) : null),
      h('td', { class: 'num', 'data-label': 'Plays' }, h('span', { text: String(counts[g.id] || 0) }), !(counts[g.id] > 0) ? h('div', { class: 'muted small arcade-first', text: `First: +${store.FIRST_PLAY_XP} XP` }) : null, st.arcade.lastPlayed?.[g.id] ? h('div', { class: 'muted small arcade-last', text: lastPlayedLabel(st.arcade.lastPlayed[g.id]) }) : null),
      h('td', { class: 'num arcade-week', 'data-label': 'This week', text: st.week?.plays?.[g.id] > 0 ? String(st.week.plays[g.id]) : '—' }),
      h('td', { class: 'num pg-recent', 'data-label': 'Last five' }, (st.arcade.recent?.[g.id] || []).length
        ? h('a', { href: '#/' + g.id, 'aria-label': recentSaid(st.arcade.recent[g.id]), text: recentText(st.arcade.recent[g.id]) }) // the scores link to the game's own screen
        : recentText([])));
    byId[g.id] = tr;
    return tr;
  });
  const tbody = h('tbody', {}, rows);
  const cards = h('ul', { class: 'arcade-cards' }, ARCADE_GAMES.map((g) => card(g, st, false)));
  // The cards in their own order, or the games closest to their next star first: the share of the way there the best has
  // come. A game never played has come none of it, and one with all three stars goes last.
  const listed = [...cards.children];
  const near = (g) => {
    const next = nextStarAt(g.id, st.arcade.best[g.id]);
    return next === null ? -1 : (st.arcade.best[g.id] ?? 0) / next;
  };
  const nearBtn = h('button', { class: 'btn btn-ghost arcade-near', 'aria-pressed': 'false', text: 'Closest to a star first', onclick: () => {
    const on = nearBtn.getAttribute('aria-pressed') !== 'true';
    nearBtn.setAttribute('aria-pressed', String(on));
    cards.append(...(on ? ARCADE_GAMES.map((g, i) => ({ li: listed[i], at: near(g) })).sort((a, b) => b.at - a.at).map((x) => x.li) : listed));
  } });
  // The pick's ribbon sits on its card, beside "New" when the game has not been played.
  function paintRibbon(id) {
    const a = cards.querySelector(`a[data-id="${id}"]`);
    if (a.querySelector('.arcade-ribbon.pick')) return;
    cards.querySelector('.arcade-ribbon.pick')?.remove();
    let row = a.querySelector('.arcade-ribbons');
    if (!row) a.querySelector('img').after((row = h('span', { class: 'arcade-ribbons' })));
    row.prepend(h('span', { class: 'arcade-ribbon pick', text: "Today's pick" }));
  }
  // Today's pick changes at midnight, and its bonus can be claimed in another tab: everything that names it follows the store.
  const pickTag = h('span', { class: 'arcade-pick-tag', text: "Today's pick" });
  const pickText = h('p', { class: 'arcade-pick' });
  const pickPlay = h('a', { class: 'btn btn-primary arcade-play-pick', text: "Play today's pick" });
  const picksCount = h('p', { class: 'arcade-picks muted small' });
  const playedToday = h('p', { class: 'arcade-today muted small' });
  function paintPick() {
    const s = store.getState();
    const day = store.today();
    const id = dailyPickId(day);
    const link = byId[id].querySelector('td a');
    if (pickTag.previousSibling !== link) link.after(pickTag);
    paintRibbon(id);
    const best = s.arcade.best[id];
    const next = nextStarAt(id, best);
    const standing = best == null ? '' : ` Your best is ${best}: ${next === null ? 'all three stars.' : `next star at ${next}.`}`;
    pickText.textContent = `Today's pick: ${ARCADE_GAMES.find((g) => g.id === id).name}. ${s.pickDay === day ? 'Bonus claimed today. A new pick comes at midnight.' : `Play it today for +${PICK_XP} XP, once.`}${standing}`;
    pickPlay.href = '#/' + id;
    picksCount.textContent = `${s.stats.picks || 0} ${(s.stats.picks || 0) === 1 ? 'pick' : 'picks'} claimed.`;
    playedToday.textContent = gamesTodayLine(s.arcade.lastPlayed, day);
  }
  paintPick();
  // "9 mini-games", or "7 of 9 mini-games" while the unplayed filter is on.
  const rowCount = h('p', { class: 'arcade-count muted small', text: `${rows.length} mini-games` });
  function updateRowCount(filterOn) {
    const shown = rows.filter((r) => !r.hidden).length;
    rowCount.textContent = filterOn ? `${shown} of ${rows.length} mini-games` : `${rows.length} mini-games`;
  }
  // Clearing the recent scores empties only the Last five column: bests, plays and the sort stay as they are.
  const clear = h('button', {
    class: 'btn btn-ghost arcade-clear',
    text: 'Clear recent scores',
    onclick: () => {
      store.clearRecentScores();
      rows.forEach((tr) => {
        const cell = tr.querySelector('td.pg-recent');
        if (cell) cell.textContent = 'No scores yet';
      });
      toast('Recent scores cleared');
      clear.hidden = true;
      thead.querySelector('button').focus({ preventScroll: true }); // the button that had the focus is gone
    },
  });
  // neither button is offered while it has nothing to do
  clear.hidden = !ARCADE_GAMES.some((g) => st.arcade.recent?.[g.id]?.length);
  const inOrder = h('button', { class: 'btn btn-ghost arcade-default', text: 'Default order', onclick: () => { clearSort(); thead.querySelector('button').focus({ preventScroll: true }); } });
  // The This week heading carries the week's total plays: "This week (4)".
  const weekTotal = Object.values(st.week?.plays || {}).reduce((sum, n) => sum + (n || 0), 0);
  const plainLabel = { name: 'Game', best: 'Best', plays: 'Plays', week: `This week (${weekTotal})` };
  const headCell = (key, label, cls) => h('th', { scope: 'col', class: cls, 'data-sort': key }, h('button', { class: 'arcade-sort', 'data-key': key, text: label, onclick: () => applySort(key) }));
  const thead = h('thead', {}, h('tr', {}, headCell('name', 'Game', ''), headCell('best', 'Best', 'num'), headCell('plays', 'Plays', 'num'), headCell('week', plainLabel.week, 'num'), h('th', { scope: 'col', class: 'num', text: 'Last five' })));

  // Sorting: the chosen column and direction are kept in the store, so they survive a reload.
  // Clicking the same column again reverses it; a new column starts from the highest first.
  function renderSort() {
    const sort = store.getState().arcadeSort;
    inOrder.hidden = !sort;
    if (!sort) return;
    const st2 = store.getState();
    const entries = ARCADE_GAMES.map((g) => ({ id: g.id, name: g.name, best: st2.arcade.best[g.id] ?? null, plays: st2.arcade.counts?.[g.id] || 0, week: st2.week?.plays?.[g.id] || 0 }));
    tbody.replaceChildren(...sortOrder(entries, sort.key, sort.dir).map((id) => byId[id]));
    thead.querySelectorAll('th[data-sort]').forEach((th) => {
      const on = th.dataset.sort === sort.key;
      th.setAttribute('aria-sort', on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none');
      const label = plainLabel[th.dataset.sort];
      // the arrow is for the eye: aria-sort tells a screen reader the direction, and the button keeps the column's name
      th.querySelector('button').replaceChildren(...(on ? [`${label} `, h('span', { 'aria-hidden': 'true', text: sort.dir === 'asc' ? '▲' : '▼' })] : [label]));
    });
  }
  // Default order: clears the sort and puts the rows back in list order.
  function clearSort() {
    store.setArcadeSort(null);
    inOrder.hidden = true;
    tbody.replaceChildren(...ARCADE_GAMES.map((g) => byId[g.id]));
    thead.querySelectorAll('th[data-sort]').forEach((th) => {
      th.setAttribute('aria-sort', 'none');
      th.querySelector('button').textContent = plainLabel[th.dataset.sort];
    });
  }
  function applySort(key) {
    // A new column starts from its natural first order (names A to Z, scores highest first); a second click reverses it.
    const cur = store.getState().arcadeSort;
    const first = key === 'name' ? 'asc' : 'desc';
    const dir = cur && cur.key === key && cur.dir === first ? (first === 'asc' ? 'desc' : 'asc') : first;
    store.setArcadeSort({ key, dir });
    renderSort();
  }

  const foldText = () => (tableOpen ? 'Hide the full table' : 'Show the full table');
  const fold = h('button', {
    class: 'btn btn-ghost arcade-fold',
    'aria-controls': 'arcade-full',
    'aria-expanded': String(tableOpen),
    text: foldText(),
    onclick: () => {
      tableOpen = !tableOpen;
      document.getElementById('arcade-full').classList.toggle('open', tableOpen);
      fold.setAttribute('aria-expanded', String(tableOpen));
      fold.textContent = foldText();
    },
  });
  const day = store.today();
  const top = topBests(st.arcade.best);
  root.append(h('section', { class: 'pg-page arcade-page' },
    h('a', { class: 'mg-back', href: '#/', text: '← Lobby' }),
    h('header', { class: 'pg-head' }, h('h1', { text: 'Arcade' }), h('p', { class: 'muted', text: `Points and XP only. Nothing here touches your balance. The first time you play each game pays ${store.FIRST_PLAY_XP} XP.` })),
    h('div', { class: 'arcade-now' },
      pickText,
      pickPlay,
      h('p', { class: 'arcade-next' }, 'Try next: ', h('a', { href: '#/' + pick.id, text: pick.name }), ` (${playedText(counts[pick.id])})`, !(counts[pick.id] > 0) ? ` · first play +${store.FIRST_PLAY_XP} XP` : ''),
      st.lastGame
        ? h('p', { class: 'arcade-continue' }, h('a', { href: '#/' + st.lastGame, text: `Continue: ${ARCADE_GAMES.find((g) => g.id === st.lastGame)?.name ?? st.lastGame} · best ${st.arcade.best[st.lastGame] ?? 0}` }))
        : null),
    h('p', { class: 'arcade-order' }, nearBtn),
    cards,
    h('h2', { class: 'pg-h3', text: 'Your arcade numbers' }),
    h('div', { class: 'arcade-stats' },
      h('p', { class: 'arcade-achs' }, h('a', { href: '#/progress', text: `${achievementCount()} of ${ACHIEVEMENTS.length} achievements` })),
      h('p', { class: 'arcade-level muted small' }, h('a', { href: '#/progress', text: levelLine(st.xp) })),
      h('p', { class: 'arcade-next-ach muted small', text: arcadeNextText(st) }),
      h('p', { class: 'arcade-group muted small', text: arcadeGroupText(st) }),
      h('p', { class: 'arcade-latest muted small', text: arcadeLatestText(st) }),
      playedToday,
      h('p', { class: 'arcade-totals', text: totalsText }),
      h('p', { class: 'arcade-star-total muted small', text: `${ARCADE_GAMES.reduce((n, g) => n + starsFor(g.id, st.arcade.best[g.id]), 0)} of ${ARCADE_GAMES.length * 3} stars earned.` }),
      h('p', { class: 'arcade-bests muted small', text: bestsText }),
      h('p', { class: 'arcade-xp muted small', text: `Mini-games have paid ${st.arcade.xp || 0} XP.` }),
      h('p', { class: 'arcade-firsts muted small', text: firstsText }),
      picksCount,
      h('p', { class: 'arcade-chest muted small', text: `Daily chests pay ${store.CHEST_MIN_XP} to ${store.CHEST_MAX_XP} XP.` })),
    top.length ? h('h3', { class: 'pg-h4', text: 'Your highest bests' }) : null,
    h('ol', { class: 'arcade-top' }, top.map((t) => h('li', {}, h('strong', { text: t.name }), h('span', { class: 'muted small', text: ` · ${t.best} ${t.unit}` })))),
    fold,
    h('div', { class: 'arcade-full' + (tableOpen ? ' open' : ''), id: 'arcade-full' },
    h('div', { class: 'arcade-tools' },
      h('label', { class: 'arcade-filter' },
        h('input', {
          type: 'checkbox',
          class: 'arcade-unplayed',
          onchange: (e) => {
            rows.forEach((r) => (r.hidden = e.target.checked && (counts[r.dataset.id] || 0) > 0));
            updateRowCount(e.target.checked);
          },
        }),
        ' Only games I have not played yet'),
      inOrder,
      clear),
    rowCount,
    h('div', { class: 'pg-table-wrap pg-arcade' }, h('table', { class: 'pg-table' }, thead, tbody)))));
  renderSort();
  return { unmount: store.subscribe(paintPick) };
}
