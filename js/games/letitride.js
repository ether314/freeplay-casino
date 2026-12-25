// Let It Ride: three equal bets. Three cards are dealt face up, then two community cards are turned up one at a time. After the
// third card you ride or withdraw the first bet; after the fourth card, the second bet. The third bet always stays. The best
// five-card hand pays every bet that stayed; a withdrawn bet returns its stake. The rules and the pays are in letitride-math.js,
// and tools/simulate-letitride.mjs checks the return under the house's suggested strategy (96.6597% on the base).
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { winBanner } from '../fx.js';
import { coinFountain } from '../fx-fountain.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { PAY, BETS, HAND_NAME, handKey, handPay, ridesFirst, ridesSecond, returnUnits } from './letitride-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 420;
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUIT = ['♣', '♦', '♥', '♠'];
// Cards are sized inline, because the card styles in css/ belong to the other lanes.
const CARD = 'width:58px;height:78px;border-radius:9px;display:grid;place-items:center;font-family:var(--display);font-size:20px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const RED_CARD = CARD + 'color:#c4281c;';
const BLANK = 'width:58px;height:78px;border-radius:9px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';
const cardLabel = (c) => `${RANK[c % 13]}${SUIT[Math.floor(c / 13)]}`;
const isRed = (c) => Math.floor(c / 13) === 1 || Math.floor(c / 13) === 2;

/** The base game: the usual Let It Ride pays, with the return quoted under the suggested strategy. */
export function mount(root, ctx) {
  return mountLetItRide(root, ctx, {
    table: PAY,
    title: 'Let It Ride',
    subtitle: 'Three bets · ride or withdraw · 96.66% return',
    note: 'Three equal bets. Three cards are dealt face up, then two community cards. After the third card, ride or withdraw the first bet. After the fourth card, ride or withdraw the second. The third bet always stays. A pair of tens or better pays 1 to 1, two pair 2 to 1, three of a kind 3 to 1, a straight 5 to 1, a flush 8 to 1, a full house 11 to 1, four of a kind 50 to 1, a straight flush 200 to 1 and a royal flush 1,000 to 1. A withdrawn bet returns its stake. The return is 96.66% under the house\'s suggested strategy (the suggestion is shown on each decision).',
  });
}

/** Shared by Let It Ride and its player-favored variant: the same deal, with the pays from `table`. */
export function mountLetItRide(root, ctx, { table, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let state = 'idle'; // idle, first, second, or busy while cards move
  let cards = null;
  let stayFirst = false;
  let stayFinal = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const player = Array.from({ length: 3 }, (_, i) => h('div', { class: 'lr-card', style: BLANK, text: '·', 'aria-label': `Your card ${i + 1}` }));
  const community = Array.from({ length: 2 }, (_, i) => h('div', { class: 'lr-community', style: BLANK, text: '?', 'aria-label': `Community card ${i + 1}` }));
  const message = h('div', { class: 'dice-message', text: 'Set your bet, then deal. Three equal bets go out, one for each stake.' });
  const hint = h('div', { class: 'muted small', style: 'text-align:center', text: '' });
  const rideBtn = h('button', { class: 'btn btn-primary lr-choice', type: 'button', text: 'Ride', disabled: true, onclick: () => decide(true) });
  const withdrawBtn = h('button', { class: 'btn btn-ghost lr-choice', type: 'button', text: 'Withdraw', disabled: true, onclick: () => decide(false) });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Deal', disabled: true, onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (state !== 'idle') return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / (100 * BETS)) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const idle = state === 'idle';
    dealBtn.disabled = !idle || bet < MIN_BET;
    clearBtn.disabled = !idle || bet === 0;
    halfBtn.disabled = !idle || bet < MIN_BET * 2;
    dblBtn.disabled = !idle || bet === 0;
    rideBtn.disabled = state !== 'first' && state !== 'second';
    withdrawBtn.disabled = rideBtn.disabled;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = !idle));
  }

  function showCard(el, c) {
    el.setAttribute('style', isRed(c) ? RED_CARD : CARD);
    el.textContent = cardLabel(c);
  }

  function resetTable() {
    player.forEach((el) => {
      el.setAttribute('style', BLANK);
      el.textContent = '·';
    });
    community.forEach((el) => {
      el.setAttribute('style', BLANK);
      el.textContent = '?';
    });
    hint.textContent = '';
  }

  async function deal() {
    if (state !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet * BETS)) return toast('Not enough ₿ for that bet.');
    state = 'busy';
    stayFirst = false;
    stayFinal = false;
    paint();
    resetTable();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';

    // Five distinct cards: three to you, then two community cards in turn.
    const deck = Array.from({ length: 52 }, (_, i) => i);
    for (let k = 0; k < 5; k++) {
      const j = k + randInt(52 - k);
      [deck[k], deck[j]] = [deck[j], deck[k]];
    }
    cards = deck.slice(0, 5);
    owe(false, false); // leaving now withdraws both bets; the third rides, as it always does
    for (let i = 0; i < 3; i++) {
      if (!reducedMotion()) {
        sfx('tick');
        await sleepHere(ROLL_MS / 2, () => !dead);
        if (dead) return;
      }
      showCard(player[i], cards[i]);
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
      if (dead) return;
    }

    const suggestion = ridesFirst(cards.slice(0, 3)) ? 'ride' : 'withdraw';
    state = 'first';
    message.textContent = `Bet 1: ride or withdraw? The house suggests ${suggestion}.`;
    hint.textContent = 'Ride keeps the first bet in play; withdraw takes it back at its stake.';
    paint();
  }

  async function decide(stay) {
    if (state === 'first') {
      stayFirst = stay;
      state = 'busy';
      owe(stayFirst, false);
      paint();
      showCard(community[0], cards[3]);
      sfx('flip');
      await sleepHere(ROLL_MS, () => !dead);
      if (dead) return;
      const suggestion = ridesSecond(cards.slice(0, 4)) ? 'ride' : 'withdraw';
      state = 'second';
      message.textContent = `Bet 2: ride or withdraw? The house suggests ${suggestion}.`;
      paint();
    } else if (state === 'second') {
      stayFinal = stay;
      state = 'busy';
      owe(stayFirst, stayFinal);
      paint();
      showCard(community[1], cards[4]);
      sfx('flip');
      await sleepHere(ROLL_MS, () => !dead);
      if (dead) return;
      resolve();
    }
  }

  /** What leaving now pays: the drawn hand with these choices, where a bet not yet decided is withdrawn (its stake comes back). */
  function owe(first, final) {
    const ret = Math.round(bet * returnUnits(handPay(cards, table), first, final));
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  }

  function resolve() {
    const stake = bet;
    const wager = stake * BETS;
    const handName = HAND_NAME[handKey(cards)];
    const units = returnUnits(handPay(cards, table), stayFirst, stayFinal);
    const ret = Math.round(stake * units);
    owed.pay();
    if (ret > wager) {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${handName}. You win ${fmt(ret - wager)}.`;
      // the fountain rises under the result line and the balance; a small win (under five times the total wager, three stakes) gets a shorter run
      const small = ret < 5 * wager;
      const balance = document.querySelector('.bal-num')?.closest('.pill');
      coinFountain([message, balance], small ? { count: 30, ms: 2400 } : { count: 80, ms: 5200 });
      if (ret >= 10 * wager) winBanner('LET IT RIDE', ret - wager);
    } else if (ret === wager) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${handName}. Returned ${fmt(ret)} of your ${fmt(wager)} stake.`;
    } else {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${handName}. Not this time: ${fmt(ret)} back of ${fmt(wager)}.`;
    }
    state = 'idle';
    setBet(Math.min(stake, Math.floor(store.getState().balance / (100 * BETS)) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game letitride' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'felt lr-table lr-felt', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0' }, [
        h('div', { class: 'lr-hand', style: 'display:flex;gap:8px;justify-content:center' }, player),
        h('div', { class: 'lr-community-row', style: 'display:flex;gap:8px;justify-content:center' }, community),
      ]),
      h('div', { class: 'lr-choices', style: 'display:flex;gap:10px;justify-content:center;margin:10px 0' }, [rideBtn, withdrawBtn]),
      message,
      hint,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close();
    },
  };
}
