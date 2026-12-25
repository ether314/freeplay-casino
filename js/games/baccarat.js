// Baccarat (punto banco): bet on the Player, the Banker or a Tie. The rules are in baccarat-rules.js and the odds are
// checked in tools/simulate-baccarat.mjs: Player 98.77%, Banker 98.94%, Tie 85.88%.
import { h, sleepHere, fmt, toast, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { play, cardValue, total, RETURN, PUSH_RETURN } from './baccarat-rules.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const DEAL_MS = 620; // between cards
const ROAD_LEN = 30;
const ZONES = [
  { id: 'player', label: 'Player' },
  { id: 'tie', label: 'Tie' },
  { id: 'banker', label: 'Banker' },
];
const WORD = { player: 'Player', banker: 'Banker', tie: 'Tie' };
/** The odds label for a bet, from its total return (stake included): 2 is 1 to 1, 1.95 is 0.95 to 1, 9 is 8 to 1. */
const payText = (id, returns) => `pays ${Number((returns[id] - 1).toFixed(2))} to 1`;

function cardEl(rank, suit) {
  const red = suit === '♥' || suit === '♦';
  return h('div', { class: 'bac-card flip-in' + (red ? ' red' : '') }, h('span', { class: 'bac-r', text: RANKS[rank - 1] }), h('span', { class: 'bac-s', text: suit }));
}

function handBox(name) {
  const cards = h('div', { class: 'bac-cards' });
  const sum = h('span', { class: 'bac-total', text: '' });
  const box = h('div', { class: 'bac-hand' }, h('div', { class: 'bac-head' }, h('span', { class: 'bac-label', text: name.toUpperCase() }), sum), cards);
  return { box, cards, total: sum };
}

const BASE_NOTE = 'Two cards each, closest to nine wins. Tens and faces count as zero. A tie pays 8 to 1 but returns only 85.9% on average, so Player or Banker is the better bet. The Banker pays 0.95 to 1 after a 5% commission.';

export function mount(root, ctx) {
  return mountBaccarat(root, ctx, { returns: RETURN, title: 'Baccarat', subtitle: 'Player or Banker · 98.9% best bet', note: BASE_NOTE });
}

/** The table for Baccarat (returns: RETURN) and Baccarat Boost (returns: BOOST_RETURN). */
export function mountBaccarat(root, ctx, { returns, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let zone = 'player';
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  let road = [];
  const offSpace = onSpace(() => deal());

  const hands = { player: handBox('Player'), banker: handBox('Banker') };
  const message = h('div', { class: 'dice-message', text: 'Pick a bet, then deal.' });
  const roadEl = h('div', { class: 'bac-road', role: 'img', 'aria-label': 'Recent results' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });

  const zoneBtns = ZONES.map((z) =>
    h('button', { class: 'bac-zone bac-' + z.id, type: 'button', 'aria-pressed': String(z.id === zone), onclick: () => setZone(z.id) }, h('span', { class: 'bac-zone-name', text: z.label }), h('span', { class: 'bac-zone-odds', text: payText(z.id, returns) })),
  );
  const zoneBtnFor = Object.fromEntries(ZONES.map((z, i) => [z.id, zoneBtns[i]]));
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setZone(next) {
    if (busy) return;
    zone = next;
    zoneBtns.forEach((b, i) => {
      const on = ZONES[i].id === zone;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    zoneBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  function clearTable() {
    for (const k of ['player', 'banker']) {
      hands[k].cards.replaceChildren();
      hands[k].total.textContent = '';
      hands[k].box.classList.remove('win');
    }
    zoneBtns.forEach((b) => b.classList.remove('won'));
  }

  function renderRoad() {
    roadEl.replaceChildren(
      ...road.map((w) => h('span', { class: 'bac-bead ' + w, title: WORD[w], 'aria-hidden': 'true', text: w === 'player' ? 'P' : w === 'banker' ? 'B' : 'T' })),
    );
  }

  async function deal() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    const picked = zone;
    paint();
    clearTable();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';

    // Every card is drawn up front from the endless deck; the table then shows them one at a time, in deal order.
    const ranks = [];
    const res = play(() => {
      const r = randInt(13) + 1;
      ranks.push(r);
      return cardValue(r);
    });
    const ret = res.winner === picked ? Math.round(stake * returns[picked]) : res.winner === 'tie' ? Math.round(stake * PUSH_RETURN) : 0;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    const seen = { player: 0, banker: 0 };
    for (let k = 0; k < res.order.length; k++) {
      const who = res.order[k];
      const values = res[who];
      seen[who]++;
      hands[who].cards.append(cardEl(ranks[k], SUITS[randInt(4)]));
      hands[who].total.textContent = String(total(values.slice(0, seen[who])));
      sfx('card');
      await sleepHere(DEAL_MS, () => !dead);
    }

    const winner = res.winner;
    let kind;
    let text;
    if (winner === picked) {
      kind = 'win';
      text = picked === 'tie' ? `A tie ${payText('tie', returns)}. You win ${fmt(ret - stake)}.` : `${WORD[winner]} wins! You win ${fmt(ret - stake)}.`;
    } else if (winner === 'tie') {
      kind = 'push';
      text = `A tie. Your ${WORD[picked]} bet is returned.`;
    } else {
      kind = 'lose';
      text = `${WORD[winner]} wins. Not this time.`;
    }
    if (res.natural) text = `Natural ${Math.max(res.pt, res.bt)}! ` + text;

    if (winner === 'tie') for (const k of ['player', 'banker']) hands[k].box.classList.add('win');
    else hands[winner].box.classList.add('win');
    zoneBtnFor[winner].classList.add('won');

    owed.pay();
    road = [...road, winner].slice(-ROAD_LEN);
    renderRoad();

    if (kind === 'lose') sfx('lose');
    else if (kind === 'push') sfx('click');
    else if (winner === 'tie') {
      sfx('chime');
      if (ret >= stake * 5) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('TIE', ret - stake);
      }
    } else {
      sfx('cashout');
      if (ret >= stake * 5) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('BACCARAT', ret - stake);
      }
    }
    message.className = 'dice-message ' + (kind === 'win' ? 'win' : kind === 'lose' ? 'lose' : '');
    message.textContent = text;
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  renderRoad();
  setZone(zone);
  root.append(
    h(
      'section',
      { class: 'game baccarat' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'felt bac-felt' }, h('div', { class: 'bac-row' }, hands.player.box, hands.banker.box), message),
      h('div', { class: 'bac-road-row' }, h('span', { class: 'label', text: 'ROAD' }), roadEl),
      h('div', { class: 'bac-zones' }, zoneBtns),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}
