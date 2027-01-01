// Deuces Wild Boost: a five-coin video poker machine with every 2 wild, on a player-favored pay table, and a coach. Rules, pays, the exact value of
// every hold and the basic strategy are in deuceswild-math.js; tools/simulate-deuceswild.mjs solves all 2,598,960 deals (102.00% at five coins with
// the best holds, 100.81% on one to four, where a natural royal pays 250 a coin and not 800).
// Asked for by the owner on 2027-01-01 (the one exception to the 2026-12-23 freeze on new games).
import { h, fmt, sleepHere, toast, onSpace, isModalOpen } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { needStyle } from '../style-on-demand.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { HANDS, HAND_NAME, BOOST_PAYS, MAX_COINS, STRATEGY, RULE_TEXT, payFor, classify, winningCards, drawHand, returnFor, analyze, judge, bestHold, basicStrategy, maskOf } from './deuceswild-math.js';

await needStyle('css/deuceswild.css');

const COIN_VALUES = [100, 500, 1000, 2500]; // cents a coin
const FLIP_MS = 150;
const ALL = [true, true, true, true, true];
const LABEL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUIT = ['♠', '♥', '♦', '♣'];
const SUIT_NAME = ['spades', 'hearts', 'diamonds', 'clubs'];
const WORD = { J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace' };
const KEY = 'freeplay.deuceswild.coach';
// the pay table's row names, as short as a machine prints them
const ROW_NAME = { ...HAND_NAME, NATURAL: 'Natural royal', WILD_ROYAL: 'Wild royal', TRIPS: '3 of a kind', QUADS: '4 of a kind', FIVE: '5 of a kind' };
const GUIDE = 'https://wizardofodds.com/games/video-poker/strategy/deuces-wild/full-pay/simple/';

const rankOf = (c) => c % 13;
const suitOf = (c) => Math.floor(c / 13);
const short = (c) => LABEL[rankOf(c)] + SUIT[suitOf(c)];
const cardName = (c) => `${WORD[LABEL[rankOf(c)]] || LABEL[rankOf(c)]} of ${SUIT_NAME[suitOf(c)]}${rankOf(c) ? '' : ', wild'}`;
const face = (c) => h('div', { class: 'hl-card flip-in' + (suitOf(c) === 1 || suitOf(c) === 2 ? ' red' : '') }, h('span', { class: 'hl-r', text: LABEL[rankOf(c)] }), h('span', { class: 'hl-s', text: SUIT[suitOf(c)] }));
const blank = () => h('div', { class: 'hl-card ghost' });
const holdText = (hand, mask) => { const kept = hand.filter((_, i) => (mask >> i) & 1); return kept.length === 5 ? 'all five cards' : kept.length ? kept.map(short).join(' ') : 'nothing (draw five new cards)'; };

function load() {
  const base = { mode: 'before', hands: 0, mistakes: 0, lost: 0 };
  try { return { ...base, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return base; }
}

export function mount(root, ctx) {
  const { store } = ctx;
  const coach = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(coach)); } catch { /* private window: the tally lasts for this visit */ } };
  let coins = MAX_COINS;
  let value = 100;
  let phase = 'idle'; // idle → dealing → hold → drawing → idle
  let round = null; // { deck, hand, held, coins, value, stake, ev, warned }
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => act());

  const colHeads = [1, 2, 3, 4, 5].map((n) => h('th', { scope: 'col', 'data-coins': n, text: n }));
  const payRows = HANDS.map((key) => h('tr', { 'data-hand': key }, h('th', { scope: 'row', text: ROW_NAME[key] }), [1, 2, 3, 4, 5].map((n) => h('td', { 'data-coins': n, text: String(n * payFor(BOOST_PAYS, key, n)) }))));
  const table = h('table', { class: 'dw-pays' }, h('caption', { class: 'sr-only', text: 'Pays in coins, by coins bet' }), h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Coins bet' }), colHeads)), h('tbody', {}, payRows));

  const cards = [0, 1, 2, 3, 4].map((i) => h('button', { class: 'dw-card', type: 'button', 'aria-pressed': 'false', 'aria-label': 'Card ' + (i + 1), onclick: () => toggle(i) },
    h('span', { class: 'dw-held', 'aria-hidden': 'true', text: 'HELD' }), blank(), h('span', { class: 'dw-wild', 'aria-hidden': 'true', text: 'WILD' })));
  const message = h('div', { class: 'dw-message', role: 'status', text: 'Every 2 is wild. Press Deal.' });

  const winEl = h('b', { text: fmt(0) });
  const betEl = h('b');
  const creditEl = h('b');
  const meter = (label, el) => h('div', { class: 'dw-meter' }, h('span', { text: label }), el);

  const valueBtns = COIN_VALUES.map((v) => h('button', { class: 'dw-denom', type: 'button', 'aria-pressed': 'false', 'aria-label': `${fmt(v)} a coin`, text: '₿' + v / 100, onclick: () => { if (phase !== 'idle') return; value = v; sfx('chip'); paint(); } }));
  const oneBtn = h('button', { class: 'btn dw-btn', type: 'button', text: 'Bet one', onclick: () => { if (phase !== 'idle') return; coins = (coins % MAX_COINS) + 1; sfx('chip'); paint(); } });
  const maxBtn = h('button', { class: 'btn dw-btn', type: 'button', text: 'Bet max', onclick: () => { if (phase !== 'idle') return; coins = MAX_COINS; paint(); deal(); } });
  const hintBtn = h('button', { class: 'btn dw-btn', type: 'button', text: 'Hint', onclick: () => hint() });
  const mainBtn = h('button', { class: 'btn btn-primary big dw-go', type: 'button', text: 'Deal', onclick: () => act() });

  // ---- the coach ----
  const modeSel = h('select', { class: 'dw-mode', 'aria-label': 'When the coach speaks', onchange: (e) => { coach.mode = e.target.value; save(); say(null); paintTally(); } },
    h('option', { value: 'before', text: 'Warn me before I draw' }), h('option', { value: 'after', text: 'Tell me after the draw' }), h('option', { value: 'off', text: 'Off' }));
  modeSel.value = coach.mode;
  const advice = h('div', { class: 'dw-advice', role: 'status', 'aria-live': 'polite' });
  const tally = h('span', { class: 'dw-tally' });
  const resetBtn = h('button', { class: 'dw-link', type: 'button', text: 'Reset count', onclick: () => { coach.hands = 0; coach.mistakes = 0; coach.lost = 0; save(); paintTally(); } });

  function say(kind, ...parts) {
    advice.className = 'dw-advice' + (kind ? ' ' + kind : '');
    advice.replaceChildren(...parts);
  }
  const line = (text) => h('p', { text });
  const useBtn = (mask) => h('button', { class: 'btn dw-btn', type: 'button', text: 'Use that hold', onclick: () => { setHold(mask); if (round) round.warned = false; paint(); say('good', line(`Held ${holdText(round.hand, mask)}. Press Draw.`)); } });

  function paintTally() {
    tally.textContent = coach.hands ? `${coach.hands} ${coach.hands === 1 ? 'hand' : 'hands'} · ${coach.mistakes} ${coach.mistakes === 1 ? 'mistake' : 'mistakes'} · ${fmt(Math.round(coach.lost))} given up on average` : 'No hands counted yet.';
  }

  /** What a hold that leaves basic strategy costs, in words. */
  function explain(r, verdict) {
    const out = [line(`Basic strategy: ${RULE_TEXT[verdict.rule]}`), line(`That means holding ${holdText(r.hand, verdict.basicMask)}.`)];
    out.push(line(`Your hold gives up ${fmt(Math.round(verdict.cost * r.stake))} on average (${(verdict.cost * 100).toFixed(1)}% of your bet).`));
    if (!verdict.masks.includes(verdict.best.mask) && r.ev[verdict.basicMask] < verdict.best.ev - 1e-9) out.push(line(`On these exact cards, holding ${holdText(r.hand, verdict.best.mask)} is better still.`));
    return out;
  }

  function hint() {
    if (phase !== 'hold') return;
    const b = basicStrategy(round.hand);
    cards.forEach((c, i) => c.classList.toggle('hint', Boolean((b.masks[0] >> i) & 1)));
    say('tip', line(`Basic strategy: ${RULE_TEXT[b.rule]}`), line(`Hold ${holdText(round.hand, b.masks[0])}.`), useBtn(b.masks[0]));
  }

  // ---- the machine ----
  const balanceCoins = () => Math.floor(store.getState().balance / value);

  function paint() {
    const idle = phase === 'idle';
    mainBtn.textContent = phase === 'hold' ? (round.warned ? 'Draw anyway' : 'Draw') : phase === 'drawing' ? 'Draw' : 'Deal';
    mainBtn.disabled = phase === 'dealing' || phase === 'drawing';
    oneBtn.disabled = maxBtn.disabled = !idle;
    hintBtn.disabled = phase !== 'hold';
    valueBtns.forEach((b, i) => { b.disabled = !idle; b.setAttribute('aria-pressed', String(COIN_VALUES[i] === value)); });
    for (const c of cards) c.disabled = phase !== 'hold';
    const n = idle ? coins : round.coins;
    for (const el of table.querySelectorAll('[data-coins]')) el.classList.toggle('col', Number(el.dataset.coins) === n);
    betEl.textContent = `${n} × ${fmt(idle ? value : round.value)}`;
    creditEl.textContent = fmt(store.getState().balance);
  }

  function show(i, c) {
    cards[i].children[1].replaceWith(c == null ? blank() : face(c));
    cards[i].classList.toggle('wild', c != null && rankOf(c) === 0);
    cards[i].setAttribute('aria-label', c == null ? 'Card ' + (i + 1) : cardName(c));
  }

  const light = (key) => payRows.forEach((el) => el.classList.toggle('on', el.dataset.hand === key));

  function mark(i, on) {
    round.held[i] = on;
    cards[i].setAttribute('aria-pressed', String(on));
    cards[i].classList.toggle('held', on);
  }
  function setHold(mask) { if (phase !== 'hold') return; for (let i = 0; i < 5; i++) mark(i, Boolean((mask >> i) & 1)); sfx('click'); }
  function toggle(i) {
    if (phase !== 'hold') return;
    mark(i, !round.held[i]);
    sfx('click');
    if (round.warned) { round.warned = false; say(null); paint(); }
  }

  /** The result of drawing with the cards in `held` kept, and the step that pays it. */
  function settlement(r, held) {
    const final = drawHand(r.hand, held, r.deck.slice(5));
    const key = classify(final);
    const ret = returnFor(r.value, r.coins, key);
    return { final, key, ret, pay() { if (ret > 0) store.payout(ret); store.finishRound(); } };
  }

  function act() {
    if (phase === 'idle') deal();
    else if (phase === 'hold') draw();
  }

  async function deal() {
    if (phase !== 'idle' || !ctx.ensurePlayable()) return;
    const stake = coins * value;
    if (!store.placeBet(stake)) return toast('Not enough ₿: bet fewer coins or a smaller coin.');
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => i));
    const r = { deck, hand: deck.slice(0, 5), held: [false, false, false, false, false], coins, value, stake, ev: null, warned: false };
    round = r;
    phase = 'dealing';
    // Leaving before Draw finishes the round with the held cards, or keeps the dealt hand if none are held: never worth more than playing it.
    owed.set(() => settlement(r, r.held.some(Boolean) ? r.held : ALL).pay());
    paint();
    light(null);
    say(null);
    winEl.textContent = fmt(0);
    message.className = 'dw-message';
    message.textContent = 'Dealing…';
    for (let i = 0; i < 5; i++) {
      cards[i].classList.remove('held', 'win', 'hint');
      cards[i].setAttribute('aria-pressed', 'false');
      show(i, null);
    }
    for (let i = 0; i < 5; i++) {
      await sleepHere(FLIP_MS, () => !dead);
      if (dead) return;
      show(i, r.hand[i]);
      sfx('card');
    }
    r.ev = analyze(r.hand, BOOST_PAYS, r.coins); // every draw of every hold: a few dozen milliseconds
    phase = 'hold';
    const made = classify(r.hand);
    light(made);
    message.textContent = made ? `${HAND_NAME[made]} dealt. Tap cards to hold, then Draw.` : 'Tap cards to hold, then Draw.';
    paint();
  }

  async function draw() {
    const r = round;
    const mask = maskOf(r.held);
    const verdict = judge(r.hand, mask, r.ev);
    if (verdict.verdict === 'mistake' && coach.mode === 'before' && !r.warned) {
      r.warned = true;
      sfx('chime');
      say('bad', h('strong', { text: 'That breaks basic strategy.' }), ...explain(r, verdict), useBtn(verdict.basicMask));
      paint();
      return;
    }
    const held = [...r.held];
    const s = settlement(r, held);
    phase = 'drawing';
    owed.set(() => s.pay());
    cards.forEach((c) => c.classList.remove('hint'));
    paint();
    light(null);
    say(null);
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
    coach.hands++;
    if (verdict.verdict === 'mistake') { coach.mistakes++; coach.lost += verdict.cost * r.stake; }
    save();
    paintTally();
    finish(r, s);
    if (coach.mode === 'off') return;
    if (verdict.verdict === 'mistake') say('bad', h('strong', { text: 'That broke basic strategy.' }), ...explain(r, verdict));
    else if (verdict.verdict === 'better') say('good', line('You left basic strategy and found the best possible hold for these exact cards.'));
    else if (coach.mode === 'after') say('good', line(`Correct: ${RULE_TEXT[verdict.rule]}`));
  }

  function finish(r, { final, key, ret }) {
    phase = 'idle';
    round = null;
    light(key);
    for (const i of winningCards(final, key)) cards[i].classList.add('win');
    winEl.textContent = fmt(ret);
    if (!key) {
      sfx('lose');
      message.className = 'dw-message';
      message.textContent = 'No paying hand. Press Deal.';
    } else if (isQuietWin(ret, r.stake)) {
      sfx('click');
      message.className = 'dw-message';
      message.textContent = `${HAND_NAME[key]}. ${quietLine(ret, r.stake)}.`;
    } else {
      const x = payFor(BOOST_PAYS, key, r.coins);
      sfx('win', x >= 25 ? 3 : x >= 5 ? 2 : 1);
      message.className = 'dw-message win';
      message.textContent = `${HAND_NAME[key]}! You win ${fmt(ret - r.stake)}.`;
      if (x >= 25) {
        coinShower(100);
        winBanner(HAND_NAME[key].toUpperCase(), ret - r.stake);
      }
    }
    paint();
  }

  const onKey = (e) => {
    if (phase !== 'hold' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isModalOpen()) return;
    if (e.target?.closest?.('input, select, textarea')) return;
    const i = '12345'.indexOf(e.key);
    if (i >= 0 && e.key.length === 1) toggle(i);
  };
  document.addEventListener('keydown', onKey);

  const lesson = h('details', { class: 'dw-lesson' },
    h('summary', { text: 'Learn the game and the strategy' }),
    h('h3', { text: 'How to play' }),
    h('ol', {}, [
      'Pick a coin size and bet one to five coins. Bet five: a natural royal flush then pays 800 a coin instead of 250.',
      'Press Deal for five cards.',
      'Tap the cards you want to keep. Keep none, some or all.',
      'Press Draw once. The others are replaced, and the hand is paid from the table.',
    ].map((t) => h('li', { text: t }))),
    h('h3', { text: 'What is different with deuces wild' }),
    h('ul', {}, [
      'All four 2s are wild: each stands for any card that helps you most.',
      'The lowest paying hand is three of a kind. Pairs and two pair pay nothing.',
      'Four deuces is the second biggest prize, so a deuce is never thrown away.',
      'Never keep two pair: hold one of the pairs and draw three.',
    ].map((t) => h('li', { text: t }))),
    h('h3', { text: 'Basic strategy' }),
    line('Count your deuces first. Then read that list from the top and play the first line your cards fit.'),
    STRATEGY.slice().reverse().map((g) => h('div', { class: 'dw-list' }, h('h4', { text: g.deuces === 1 ? '1 deuce' : `${g.deuces} deuces` }), h('ol', {}, g.rules.map(([, text]) => h('li', { text }))))),
    h('p', {}, 'This is the simple strategy for full-pay Deuces Wild from ', h('a', { href: GUIDE, target: '_blank', rel: 'noopener noreferrer', text: 'the Wizard of Odds' }), ', in our own words. On this table it is within 0.13% of perfect play.'),
  );

  paint();
  paintTally();
  root.append(
    h(
      'section',
      { class: 'game deuceswild' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Deuces Wild Boost' }), h('span', { class: 'muted small', text: '2s are wild · 102% return with the best holds' })),
      h(
        'div',
        { class: 'dw-machine' },
        table,
        h('div', { class: 'dw-hand', role: 'group', 'aria-label': 'Your hand' }, cards),
        message,
        h('div', { class: 'dw-meters' }, meter('WIN', winEl), meter('BET', betEl), meter('CREDIT', creditEl)),
        h('div', { class: 'dw-denoms', role: 'group', 'aria-label': 'Coin size' }, h('span', { text: 'COIN' }), valueBtns),
        h('div', { class: 'dw-buttons' }, oneBtn, maxBtn, hintBtn, mainBtn),
      ),
      h('div', { class: 'dw-coach' }, h('div', { class: 'dw-coach-head' }, h('b', { text: 'Coach' }), modeSel), advice, h('div', { class: 'dw-coach-foot' }, tally, resetBtn)),
      lesson,
      h('p', { class: 'hint', text: 'Keys 1 to 5 hold cards; Space deals and draws. Pays are in coins and include your bet: three of a kind gives it back. With the best holds the return is 102% on five coins and 100.8% on one to four; a poor hold returns less.' }),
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
