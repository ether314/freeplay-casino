// The Arcade page (#/arcade): every mini-game with its best score, its play count and a link to play it.
// It suggests the least-played one, so there is always a next game to try. Points and XP only; nothing here touches tokens.
import * as store from '../store.js';
import { h } from '../ui.js';
import { dailyPickId, PICK_XP } from './pick.js';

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

export function mount(root) {
  const st = store.getState();
  const counts = st.arcade.counts || {};
  const pick = leastPlayed(counts);
  const rows = ARCADE_GAMES.map((g) => {
    const best = st.arcade.best[g.id];
    return h('tr', { 'data-id': g.id },
      h('td', {}, h('a', { href: '#/' + g.id, text: g.name }), h('div', { class: 'muted small', text: g.blurb })),
      h('td', { class: 'num', text: best == null ? 'Not played' : `${best} ${g.unit}` }),
      h('td', { class: 'num', text: String(counts[g.id] || 0) }),
      h('td', { class: 'num pg-recent', text: (st.arcade.recent?.[g.id] || []).join(' · ') || '—' }));
  });
  root.append(h('section', { class: 'pg-page arcade-page' },
    h('a', { class: 'mg-back', href: '#/', text: '← Lobby' }),
    h('header', { class: 'pg-head' }, h('h2', { text: 'Arcade' }), h('p', { class: 'muted', text: `Points and XP only. Nothing here uses dollar tokens. The first time you play each game pays ${store.FIRST_PLAY_XP} XP.` })),
    h('p', { class: 'arcade-next' }, 'Try next: ', h('a', { href: '#/' + pick.id, text: pick.name }), ` (played ${counts[pick.id] || 0} times)`),
    h('label', { class: 'arcade-filter' },
      h('input', {
        type: 'checkbox',
        class: 'arcade-unplayed',
        onchange: (e) => rows.forEach((r) => (r.hidden = e.target.checked && (counts[r.dataset.id] || 0) > 0)),
      }),
      ' Only games I have not played yet'),
    h('p', { class: 'arcade-pick' }, `Today's pick: ${ARCADE_GAMES.find((g) => g.id === dailyPickId(store.today())).name}. Play it today for +${PICK_XP} XP, once.`),
    h('div', { class: 'pg-table-wrap pg-arcade' }, h('table', { class: 'pg-table' },
      h('thead', {}, h('tr', {}, h('th', { text: 'Game' }), h('th', { class: 'num', text: 'Best' }), h('th', { class: 'num', text: 'Plays' }), h('th', { class: 'num', text: 'Last five' }))),
      h('tbody', {}, rows)))));
  return { unmount() {} };
}
