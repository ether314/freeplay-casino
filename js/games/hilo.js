// High-Low: a card is shown. Call higher or lower for the next card. Ranks run Ace (1) to King (13), drawn with replacement.
// A tie (same rank) pushes and returns the stake. The payout is set from the exact odds so that every call returns 96%
// with ties counted in: payout = (0.96 − P(tie)) / P(win).
import { h, s, fmt, sleep, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';

export const RTP = 0.96;
const CHIPS = [100, 500, 1000, 5000];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];
const PAUSE_MS = 650;

/** Exact odds for a call on current rank r (1..13). Returns { pWin, pTie, mult } where mult is the total return on a win. */
export function odds(r, call) {
  const pTie = 1 / 13;
  const pWin = call === 'higher' ? (13 - r) / 13 : (r - 1) / 13;
  return { pWin, pTie, mult: pWin > 0 ? (RTP - pTie) / pWin : 0 };
}
/** Units returned for a stake on a win. */
export const payoutFor = (stake, r, call) => Math.floor(stake * odds(r, call).mult);

function cardEl(rank, suit, cls = '') {
  const red = suit === '♥' || suit === '♦';
  return h('div', { class: 'hl-card ' + cls + (red ? ' red' : '') }, h('span', { class: 'hl-r', text: RANKS[rank - 1] }), h('span', { class: 'hl-s', text: suit }));
}

export function mount(root, ctx) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let current = null; // { rank, suit }
  const offSpace = onSpace(() => (current ? call('higher') : deal()));

  const table = h('div', { class: 'felt hl-felt' });
  const cardSlot = h('div', { class: 'hl-slot' }, h('div', { class: 'hl-card ghost' }));
  const nextSlot = h('div', { class: 'hl-slot' }, h('div', { class: 'hl-card ghost' }));
  const message = h('div', { class: 'dice-message', text: 'Place a bet, then deal.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const higherMult = h('strong', { class: 'hl-mult' });
  const lowerMult = h('strong', { class: 'hl-mult' });
  const higherBtn = h('button', { class: 'hl-call', onclick: () => call('higher') }, h('span', { text: 'Higher ▲' }), higherMult);
  const lowerBtn = h('button', { class: 'hl-call', onclick: () => call('lower') }, h('span', { text: 'Lower ▼' }), lowerMult);
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy || current) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const playing = !!current && !busy;
    const idle = !current && !busy;
    dealBtn.hidden = !idle;
    dealBtn.disabled = bet < MIN_BET;
    higherBtn.hidden = lowerBtn.hidden = !playing;
    if (playing) {
      const hi = odds(current.rank, 'higher');
      const lo = odds(current.rank, 'lower');
      higherMult.textContent = hi.pWin ? hi.mult.toFixed(2) + '×' : 'no chance';
      lowerMult.textContent = lo.pWin ? lo.mult.toFixed(2) + '×' : 'no chance';
      higherBtn.disabled = hi.pWin === 0;
      lowerBtn.disabled = lo.pWin === 0;
    }
    clearBtn.disabled = !idle || bet === 0;
    halfBtn.disabled = !idle || bet < MIN_BET * 2;
    dblBtn.disabled = !idle || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = !idle));
  }

  function deal() {
    if (busy || current) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    current = { rank: randInt(13) + 1, suit: SUITS[randInt(4)], stake: bet };
    cardSlot.replaceChildren(cardEl(current.rank, current.suit));
    nextSlot.replaceChildren(h('div', { class: 'hl-card ghost' }));
    sfx('card');
    message.className = 'dice-message';
    message.textContent = `Your card is ${RANKS[current.rank - 1]}. Higher or lower?`;
    paint();
  }

  async function call(side) {
    if (!current || busy) return;
    const { rank, stake } = current;
    const o = odds(rank, side);
    if (!o.pWin) return;
    busy = true;
    higherBtn.disabled = lowerBtn.disabled = true;
    const r2 = randInt(13) + 1;
    const suit = SUITS[randInt(4)];
    if (!reducedMotion()) await sleep(PAUSE_MS / 2);
    nextSlot.replaceChildren(cardEl(r2, suit, 'flip-in'));
    sfx('card');
    if (!reducedMotion()) await sleep(PAUSE_MS / 2);

    let ret = 0;
    let text;
    let kind;
    const up = r2 > rank;
    const down = r2 < rank;
    const won = (side === 'higher' && up) || (side === 'lower' && down);
    if (r2 === rank) {
      ret = stake;
      kind = 'push';
      text = `Same rank. Push, your ${fmt(stake)} is back.`;
    } else if (won) {
      ret = payoutFor(stake, rank, side);
      kind = 'win';
      text = `${RANKS[r2 - 1]}! You win ${fmt(ret - stake)}.`;
    } else {
      kind = 'lose';
      text = `${RANKS[r2 - 1]}. Not this time.`;
    }
    if (ret > 0) store.payout(ret);
    store.finishRound();
    resultGlow(root, ret, stake);
    current = null;
    busy = false;

    if (kind === 'lose') sfx('lose');
    else if (kind === 'push') sfx('click');
    else if (isQuietWin(ret, stake)) sfx('click');
    else {
      sfx('cashout');
      if (ret >= stake * 5) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('HIGH ROLLER', ret - stake);
      }
    }
    message.className = 'dice-message ' + (kind === 'win' && !isQuietWin(ret, stake) ? 'win' : kind === 'lose' ? 'lose' : '');
    message.textContent = kind === 'win' && isQuietWin(ret, stake) ? `${RANKS[r2 - 1]}. ${quietLine(ret, stake)}.` : text;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  table.append(h('div', { class: 'hl-row' }, cardSlot, nextSlot), message);
  root.append(
    h(
      'section',
      { class: 'game hilo' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'High-Low' }), h('span', { class: 'muted small', text: '96% return · ties push' })),
      table,
      h('div', { class: 'hl-calls' }, lowerBtn, dealBtn, higherBtn),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn))),
      h('p', { class: 'hint', text: 'Call higher or lower than your card. Equal ranks push. The odds shown are exact, so every call returns 96% on average, ties included.' }),
    ),
  );
  return {
    unmount() {
      offSpace(); // a round already in flight still settles, so no stake can vanish
    },
  };
}
