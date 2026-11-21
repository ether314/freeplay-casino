// The lobby: hero banner, once-a-day tokens card, category filter and the game tiles.
import { h, fmt, toast } from './ui.js';
import { DAILY_COINS } from './store.js';
import { webglAvailable } from './three-kit.js';

const sym = (n, cls = '') => h('img', { class: 'sym ' + cls, src: `assets/symbols/${n}.svg`, alt: '', draggable: 'false' });
const miniCard = (r, suit, red) => h('div', { class: 'mini-card' + (red ? ' red' : '') }, h('span', { text: r }), h('span', { class: 'ms', text: suit }));
const BADGE = { gem3d: '3D', slots: 'FREE SPINS', vaultrush: 'HOLD & WIN', blackjack: 'CLASSIC', roulette: 'CLASSIC', plinko: 'NEW', wheel: 'NEW', scratch: 'NEW' };

export const artSlots = () => h('div', { class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('cherry', 'l'), sym('diamond', 'c'), sym('bell', 'r'));
export const artGem3d = () => h('div', { class: 'art art-slots art-3d' }, h('div', { class: 'art-rays' }), sym('crown', 'l'), sym('diamond', 'c'), sym('seven', 'r'));
export const artVault = () => h('div', { class: 'art art-vault' }, h('div', { class: 'art-rays' }), sym('coin', 'l'), sym('crown', 'c'), sym('coin', 'r'), h('span', { class: 'bubble b1', text: '$2.50' }), h('span', { class: 'bubble b2', text: 'MINI' }));
export const artBlackjack = () => h('div', { class: 'art art-bj' }, h('div', { class: 'art-rays' }), miniCard('A', '♠', false), miniCard('K', '♥', true), h('div', { class: 'mini-chips' }, h('i'), h('i'), h('i')));
export const artRoulette = () => h('div', { class: 'art art-rl' }, h('div', { class: 'art-rays' }), h('div', { class: 'mini-wheel' }));
export const artPlinko = () => h('div', { class: 'art art-plinko' }, h('div', { class: 'art-rays' }), h('div', { class: 'pk-board' }, [1, 2, 3, 4, 5].map((n) => h('div', { class: 'pk-row' }, Array.from({ length: n }, () => h('i'))))), h('i', { class: 'pk-ball' }));
export const artWheel = () => h('div', { class: 'art art-wheel' }, h('div', { class: 'art-rays' }), h('div', { class: 'fw-wheel' }), h('i', { class: 'fw-pointer' }));
export const artScratch = () => h('div', { class: 'art art-scratch' }, h('div', { class: 'art-rays' }), h('div', { class: 'sc-mini' }, h('div', { class: 'g' }, ['cherry', null, 'diamond', null, 'seven', null, 'bell', null, 'cherry'].map((n) => h('i', { class: n ? '' : 'f' }, n ? sym(n) : null)))));

export function mount(root, ctx) {
  const { store, games } = ctx;
  let filter = 'all';

  const tiles = h('div', { class: 'tiles' });
  const claim = h('div', { class: 'claim' });
  const filterBar = h('div', { class: 'filters', role: 'tablist' });

  const tile = (g) =>
    h(
      'a',
      { class: 'tile', href: '#/' + g.id },
      h('div', { class: 'tile-frame' }, g.art(), h('span', { class: 'badge', text: BADGE[g.id] || 'PLAY' }), h('span', { class: 'shine' })),
      h('div', { class: 'tile-info' }, h('div', { class: 'tile-title', text: g.name }), h('div', { class: 'tile-blurb', text: g.blurb }), h('span', { class: 'tile-play', text: 'PLAY' })),
    );

  function renderTiles() {
    tiles.replaceChildren(...games.filter((g) => filter === 'all' || g.cat === filter).map(tile));
  }

  function renderFilters() {
    filterBar.replaceChildren(
      ...[
        ['all', 'All games'],
        ['slots', 'Slots'],
        ['table', 'Table games'],
        ['arcade', 'Arcade'],
      ].map(([id, label]) =>
        h('button', {
          class: 'filter' + (filter === id ? ' on' : ''),
          role: 'tab',
          'aria-selected': filter === id ? 'true' : 'false',
          text: label,
          onclick: () => {
            filter = id;
            renderFilters();
            renderTiles();
          },
        }),
      ),
    );
  }

  function renderClaim() {
    if (store.canClaimDaily()) {
      claim.replaceChildren(
        h('div', { class: 'claim-title', text: 'Daily tokens' }),
        h('p', { class: 'muted', text: `Tops your balance up to ${fmt(DAILY_COINS)}. Once a day, no streaks, no pressure.` }),
        h('button', {
          class: 'btn btn-primary',
          text: 'COLLECT',
          onclick: () => {
            const gained = store.claimDaily();
            toast(gained ? `+${fmt(gained)} in tokens` : 'You already have more than the daily amount.');
            renderClaim();
          },
        }),
      );
    } else {
      claim.replaceChildren(h('div', { class: 'claim-title', text: 'Daily tokens collected' }), h('p', { class: 'muted', text: 'The next top-up is tomorrow. There is no way to get more today, and that is the point.' }));
    }
  }

  renderFilters();
  renderTiles();
  renderClaim();

  root.append(
    h(
      'section',
      { class: 'lobby' },
      h(
        'div',
        { class: 'hero' },
        h(
          'div',
          { class: 'hero-card' },
          h('div', { class: 'hero-rays' }),
          h('div', { class: 'hero-gems' }, sym('diamond', 'g1'), sym('crown', 'g2'), sym('coin', 'g3'), sym('seven', 'g4')),
          h('div', { class: 'hero-3d' }),
          h('div', { class: 'hero-text' }, h('span', { class: 'hero-eyebrow', text: 'DOLLAR TOKENS · PLAY MONEY ONLY' }), h('h1', { text: 'Your private casino floor' }), h('p', { text: 'Everything here is play money. There is no store, no cash-out and no instant refill, so the worst thing that can happen is you run out of dollar tokens. They have no cash value.' })),
        ),
        claim,
      ),
      h('div', { class: 'section-head' }, h('h2', { class: 'section-title', text: 'Games' }), filterBar),
      tiles,
    ),
  );

  let hero = null;
  let alive = true;
  const host = root.querySelector('.hero-3d');
  if (host && webglAvailable()) {
    import('./hero3d.js')
      .then((m) => m.mountHero3D(host))
      .then((api) => {
        if (!alive) return api.dispose();
        hero = api;
        host.closest('.hero-card')?.classList.add('has3d');
      })
      .catch((err) => console.error('hero 3D failed', err));
  }
  return {
    unmount() {
      alive = false;
      hero?.dispose();
    },
  };
}
