// Pick a Card: four cards face down. Pick one; the winning card is placed at random when you deal. Picking it pays 2.84:1.
// Return 96%, exact over all four choices (tools/simulate-pickcard.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { PAY, CARDS, returnFor } from './pickcard-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];

/** The base game: the winning card pays 2.84 to 1, a 96% return. */
export function mount(root, ctx) {
  return mountPickCard(root, ctx, {
    pay: PAY,
    title: 'Pick a Card',
    subtitle: 'One in four · 96% return',
    note: 'Four cards. One hides the win, placed at random when you play. Picking it pays 2.84 to 1 on your stake, with the stake back. One in 4 wins, so the return is 96% on average.',
  });
}

/** Shared by Pick a Card (96%) and its player-favored variant: same cards and rule, different pay and labels. */
export function mountPickCard(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 0;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let dead = false;
  const offSpace = onSpace(() => play());

  const cardBtns = Array.from({ length: CARDS }, (_, i) =>
    h('button', { class: 'pk-card' + (i === pick ? ' on' : ''), style: 'width:70px;height:100px;border-radius:12px;font-size:28px;font-weight:700', 'aria-label': `Card ${i + 1}`, 'aria-pressed': String(i === pick), text: '?', onclick: () => setPick(i) }),
  );
  const message = h('div', { class: 'dice-message', text: 'Set your stake, pick a card, then play. One card hides the win.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const playBtn = h('button', { class: 'btn btn-primary big', text: 'Play', onclick: () => play() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setPick(i) {
    if (busy) return;
    pick = i;
    cardBtns.forEach((b, j) => {
      b.classList.toggle('on', j === i);
      b.setAttribute('aria-pressed', String(j === i));
    });
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    playBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    cardBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function play() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Shuffling…';
    const winner = randInt(CARDS);
    cardBtns.forEach((b) => (b.dataset.face = 'shuffle')); // the art lane's sheet (css/pickskin.css) draws each state
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = chosen === winner;
    const ret = returnFor(stake, won, pay);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    if (!reducedMotion()) {
      for (let i = 0; i < 8; i++) {
        cardBtns.forEach((b) => (b.textContent = ['♠', '♥', '♦', '♣'][randInt(4)]));
        sfx('tick');
        await sleepHere(70, () => !dead);
      }
    }
    cardBtns.forEach((b, i) => { b.textContent = i === winner ? '★' : '·'; b.dataset.face = i === winner ? 'win' : 'blank'; });
    owed.pay();
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `Card ${chosen + 1} was blank. Card ${winner + 1} held the win. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Card ${chosen + 1} had it. ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Card ${chosen + 1} had it! You win ${fmt(ret - stake)}.`;
      coinShower(50);
      if (ret >= 10 * stake) winBanner('GOT IT', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game pickcard' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'ck-picks', style: 'justify-content:center;gap:10px;margin:18px 0' }, cardBtns),
      message,
      h('div', { class: 'ck-pays' }, h('span', { class: 'ck-pay', text: `Winning card · ${pay}:1` }), h('span', { class: 'ck-pay', text: 'Blank card · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), playBtn)),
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
