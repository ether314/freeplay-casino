// Video Poker (Jacks or Better): five cards are dealt face up, you hold the ones you want, the rest are drawn again from the same deck, and the
// final hand pays by the table. The whole deck is shuffled at Deal, so the replacement cards are fixed before you choose. Rules and pays are in
// videopoker-math.js; tools/simulate-videopoker.mjs solves every deal for its best hold.
import { h, fmt, sleepHere, toast, onSpace, isModalOpen } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { RANK_LABEL, SUITS, SUIT_NAME, HANDS, HAND_NAME, PAYS, classify, winningCards, drawHand, returnFor } from './videopoker-math.js';

const CHIPS = [100, 500, 1000, 5000];
const FLIP_MS = 170;
const ALL = [true, true, true, true, true];
const WORD = { J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace' };
const rankOf = (c) => RANK_LABEL[c % 13];
const suitOf = (c) => Math.floor(c / 13);
const cardName = (c) => `${WORD[rankOf(c)] || rankOf(c)} of ${SUIT_NAME[suitOf(c)]}`;
const face = (c) => h('div', { class: 'hl-card flip-in' + (suitOf(c) === 1 || suitOf(c) === 2 ? ' red' : '') }, h('span', { class: 'hl-r', text: rankOf(c) }), h('span', { class: 'hl-s', text: SUITS[suitOf(c)] }));
const blank = () => h('div', { class: 'hl-card ghost' });

/** The base game: the 7/5 table, 96.15% with the best holds. */
export function mount(root, ctx) {
  return mountVideoPoker(root, ctx, {
    pays: PAYS,
    title: 'Video Poker',
    subtitle: 'Jacks or Better · 96.15% return with the best holds',
    note: 'Five cards from a freshly shuffled deck. Tap the ones to hold, then Draw replaces the rest from the same deck. Pays include your stake: a pair of jacks or better gives it back. With the best holds on every hand the return is 96.15%; a poor hold returns less. Keys 1 to 5 hold cards.',
  });
}

/** Shared by Video Poker and its player-favored Boost: the same deal and draw, different pays and labels. */
export function mountVideoPoker(root, ctx, { pays, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let phase = 'idle'; // idle → dealing → hold → drawing → idle
  let round = null; // { deck, hand, held, stake }
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => act());

  const payCells = HANDS.map((key) => h('div', { class: 'vp-pay', 'data-hand': key }, h('span', { class: 'vp-pay-name', text: HAND_NAME[key] }), h('b', { class: 'vp-pay-x', text: `${pays[key]}×` })));
  const cards = [0, 1, 2, 3, 4].map((i) => h('button', { class: 'vp-card', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Card ' + (i + 1), onclick: () => toggle(i) },
    h('span', { class: 'vp-held', 'aria-hidden': 'true', text: 'HELD' }), blank()));
  const message = h('div', { class: 'dice-message', role: 'status', text: 'Place a bet, then press Deal.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const mainBtn = h('button', { class: 'btn btn-primary big vp-go', type: 'button', text: 'Deal', onclick: () => act() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (phase !== 'idle') return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const idle = phase === 'idle';
    mainBtn.textContent = phase === 'hold' || phase === 'drawing' ? 'Draw' : 'Deal';
    mainBtn.disabled = phase === 'dealing' || phase === 'drawing' || (idle && bet < MIN_BET);
    clearBtn.disabled = !idle || bet === 0;
    halfBtn.disabled = !idle || bet < MIN_BET * 2;
    dblBtn.disabled = !idle || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = !idle));
    for (const c of cards) c.disabled = phase !== 'hold';
  }

  function show(i, c) {
    cards[i].lastChild.replaceWith(c == null ? blank() : face(c));
    cards[i].setAttribute('aria-label', c == null ? 'Card ' + (i + 1) : cardName(c));
  }

  const light = (key) => payCells.forEach((el) => el.classList.toggle('on', el.dataset.hand === key));

  function toggle(i) {
    if (phase !== 'hold') return;
    round.held[i] = !round.held[i];
    cards[i].setAttribute('aria-pressed', String(round.held[i]));
    cards[i].classList.toggle('held', round.held[i]);
    sfx('click');
  }

  /** The result of drawing with the cards in `held` kept, and the step that pays it. */
  function settlement(r, held) {
    const final = drawHand(r.hand, held, r.deck.slice(5));
    const key = classify(final);
    const ret = returnFor(r.stake, key, pays);
    return { final, key, ret, pay() { if (ret > 0) store.payout(ret); store.finishRound(); } };
  }

  function act() {
    if (phase === 'idle') deal();
    else if (phase === 'hold') draw();
  }

  async function deal() {
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i));
    const r = { deck, hand: deck.slice(0, 5), held: [false, false, false, false, false], stake: bet };
    round = r;
    phase = 'dealing';
    // Leaving before Draw finishes the round with the held cards, or keeps the dealt hand if none are held: never worth more than playing it.
    owed.set(() => settlement(r, r.held.some(Boolean) ? r.held : ALL).pay());
    paint();
    light(null);
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    for (let i = 0; i < 5; i++) {
      cards[i].classList.remove('held', 'win');
      cards[i].setAttribute('aria-pressed', 'false');
      show(i, null);
    }
    for (let i = 0; i < 5; i++) {
      show(i, r.hand[i]);
      sfx('card');
      await sleepHere(FLIP_MS, () => !dead);
      if (dead) return;
    }
    phase = 'hold';
    const made = classify(r.hand);
    light(made);
    message.textContent = made ? `Dealt: ${HAND_NAME[made].toLowerCase()}. Tap the cards to hold, then press Draw.` : 'Tap the cards to hold, then press Draw.';
    paint();
  }

  async function draw() {
    const r = round;
    const held = [...r.held];
    const s = settlement(r, held);
    phase = 'drawing';
    owed.set(() => s.pay());
    paint();
    light(null);
    message.textContent = 'Drawing…';
    for (let i = 0; i < 5; i++) if (!held[i]) show(i, null);
    for (let i = 0; i < 5; i++) {
      if (held[i]) continue;
      await sleepHere(FLIP_MS, () => !dead);
      if (dead) return;
      show(i, s.final[i]);
      sfx('card');
    }
    await sleepHere(FLIP_MS, () => !dead);
    if (dead) return;
    owed.pay();
    finish(r.stake, s);
  }

  function finish(stake, { final, key, ret }) {
    phase = 'idle';
    round = null;
    light(key);
    for (const i of winningCards(final, key)) cards[i].classList.add('win');
    if (!key) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = 'No paying hand this time.';
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${HAND_NAME[key]}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win', pays[key] >= 25 ? 3 : pays[key] >= 7 ? 2 : 1);
      message.className = 'dice-message win';
      message.textContent = `${HAND_NAME[key]}! You win ${fmt(ret - stake)}.`;
      if (pays[key] >= 25) {
        coinShower(100);
        winBanner(HAND_NAME[key].toUpperCase(), ret - stake);
      }
    }
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  const onKey = (e) => {
    if (phase !== 'hold' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isModalOpen()) return;
    if (e.target?.closest?.('input, select, textarea')) return;
    const i = '12345'.indexOf(e.key);
    if (i >= 0 && e.key.length === 1) toggle(i);
  };
  document.addEventListener('keydown', onKey);

  paint();
  root.append(
    h(
      'section',
      { class: 'game videopoker' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'vp-pays', role: 'group', 'aria-label': 'Pay table' }, payCells),
      h('div', { class: 'hl-row vp-hand', role: 'group', 'aria-label': 'Your hand' }, cards),
      message,
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), mainBtn),
      ),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      document.removeEventListener('keydown', onKey);
      owed.close();
    },
  };
}
