// Andar Bahar: bet on Andar or Bahar, or on how many cards it takes; the joker is turned, then cards are dealt to each side in turn until one matches
// the joker's rank. The whole deck is shuffled at Deal, so the round is settled then and only shown card by card. Rules and pays are in
// andarbahar-math.js; tools/simulate-andarbahar.mjs checks every bet's return.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { RANK_LABEL, SUITS, SUIT_NAME, BETS, PAYS, play, wins, returnFor } from './andarbahar-math.js';

const CHIPS = [100, 500, 1000, 5000];
const SIDES = ['Andar', 'Bahar'];
const WORD = { J: 'Jack', Q: 'Queen', K: 'King', A: 'Ace' };
const rankOf = (c) => RANK_LABEL[c % 13];
const suitOf = (c) => Math.floor(c / 13);
const cardName = (c) => `${WORD[rankOf(c)] || rankOf(c)} of ${SUIT_NAME[suitOf(c)]}`;
const face = (c, extra = '') => h('div', { class: 'hl-card flip-in' + (suitOf(c) === 1 || suitOf(c) === 2 ? ' red' : '') + extra, role: 'img', 'aria-label': cardName(c) }, h('span', { class: 'hl-r', text: rankOf(c) }), h('span', { class: 'hl-s', text: SUITS[suitOf(c)] }));
const times = (p) => p.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×';

export function mount(root, ctx) {
  return mountAndarBahar(root, ctx, {
    pays: PAYS,
    title: 'Andar Bahar',
    subtitle: 'Match the joker · 96% to 98% return',
    note: 'One joker is turned up, then cards go to Andar and Bahar in turn, Andar first, until one has the joker’s rank. Andar pays 1.9× and Bahar 2× (the stake included): Andar is dealt first, so it gets the match a little more often. The ranges bet on how many cards it takes. Returns: Andar 97.85%, Bahar 97.00%, ranges about 96%.',
  });
}

/** Shared with Andar Bahar Boost: the same table with other pays and labels. */
export function mountAndarBahar(root, ctx, { pays, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 'andar';
  let busy = false;
  let dead = false;
  const history = [];
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const jokerSlot = h('div', { class: 'anb-jslot' }, h('div', { class: 'hl-card ghost' }));
  const rows = SIDES.map(() => h('div', { class: 'anb-cards' }));
  const countEl = h('div', { class: 'anb-count', text: 'Andar is dealt first' });
  const roadEl = h('div', { class: 'anb-road', 'aria-label': 'Last results' });
  const stage = h('div', { class: 'anb-stage' },
    h('div', { class: 'anb-joker' }, h('span', { class: 'anb-label', text: 'Joker' }), jokerSlot),
    ...SIDES.map((s, i) => h('div', { class: 'anb-row', 'data-side': String(i) }, h('span', { class: 'anb-label', text: s }), rows[i])),
    h('div', { class: 'anb-foot' }, countEl, roadEl));
  const message = h('div', { class: 'dice-message', role: 'status', text: 'Pick a bet, then press Deal.' });
  const betBtns = BETS.map((b) => h('button', { class: 'anb-bet' + (b.side === undefined ? ' anb-range' : ' anb-side'), type: 'button', role: 'radio', 'aria-checked': 'false', 'data-bet': b.id, onclick: () => choose(b.id) },
    h('span', {}, b.name, b.side === undefined ? h('i', { class: 'anb-unit', text: ' cards' }) : null), h('b', { text: times(pays[b.id]) })));
  const picker = h('div', { class: 'anb-picks', role: 'radiogroup', 'aria-label': 'Your bet' }, betBtns);
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big anb-go', type: 'button', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function choose(id) {
    if (busy) return;
    pick = id;
    sfx('click');
    paint();
  }

  function paint() {
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    betBtns.forEach((b) => { b.disabled = busy; b.setAttribute('aria-checked', String(b.dataset.bet === pick)); b.tabIndex = b.dataset.bet === pick ? 0 : -1; });
  }

  // arrow keys move the choice, as in any radio group
  picker.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || busy) return;
    e.preventDefault();
    const i = BETS.findIndex((b) => b.id === pick);
    choose(BETS[(i + step + BETS.length) % BETS.length].id);
    betBtns.find((b) => b.dataset.bet === pick).focus();
  });

  /** Spreads a side's cards so they always fit the row: side by side while there is room, then overlapping. */
  function spread(row) {
    const cards = [...row.children];
    if (!cards.length) return;
    const w = cards[0].offsetWidth || 40;
    const step = cards.length > 1 ? Math.min(w + 4, (row.clientWidth - w) / (cards.length - 1)) : 0;
    cards.forEach((c, i) => { c.style.left = (i * step).toFixed(1) + 'px'; });
  }
  const onResize = () => rows.forEach(spread);
  window.addEventListener('resize', onResize);

  async function deal() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const id = pick;
    const round = play(shuffle(Array.from({ length: 52 }, (_, i) => i)));
    const ret = returnFor(stake, id, round, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    paint();
    rows.forEach((r) => r.replaceChildren());
    stage.classList.remove('done');
    stage.querySelectorAll('.anb-row').forEach((r) => r.classList.remove('winner'));
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    countEl.textContent = 'Joker…';
    jokerSlot.replaceChildren(face(round.joker));
    sfx('card');
    await sleepHere(350, () => !dead);
    if (dead) return;
    const quick = reducedMotion();
    for (let i = 0; i < round.count; i++) {
      const side = i % 2;
      const card = face(round.cards[i], i === round.count - 1 ? ' match' : '');
      rows[side].append(card);
      spread(rows[side]);
      countEl.textContent = `${i + 1} card${i ? 's' : ''}`;
      if (!quick) {
        sfx('tick');
        await sleepHere(i < 8 ? 150 : 75, () => !dead);
        if (dead) return;
      }
    }
    owed.pay();
    finish(stake, id, round, ret);
  }

  function finish(stake, id, round, ret) {
    busy = false;
    stage.classList.add('done');
    stage.dataset.count = String(round.count);
    stage.dataset.side = String(round.side);
    stage.querySelectorAll('.anb-row')[round.side].classList.add('winner');
    const text = `${SIDES[round.side]} matched on card ${round.count}`;
    countEl.textContent = `${round.count} card${round.count > 1 ? 's' : ''}`;
    history.unshift(round.side);
    history.length = Math.min(history.length, 12);
    roadEl.replaceChildren(...history.map((s) => h('span', { class: 'anb-dot s' + s, title: SIDES[s], text: SIDES[s][0] })));
    if (!wins(id, round)) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${text}. No win.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${text}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win', pays[id] >= 9 ? 3 : pays[id] >= 3 ? 2 : 1);
      message.className = 'dice-message win';
      message.textContent = `${text}. You win ${fmt(ret - stake)}.`;
      if (pays[id] >= 9) {
        coinShower(90);
        winBanner(pays[id] >= 30 ? 'LONG DEAL' : 'BIG WIN', ret - stake);
      }
    }
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game andarbahar' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      stage,
      message,
      picker,
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn),
      ),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      window.removeEventListener('resize', onResize);
      owed.close();
    },
  };
}
