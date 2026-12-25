// Bracket Pick: four players meet in a knockout bracket. Press Deal, tap the player you think will be champion, and watch match 1 (Ruby against Sky, a die), match 2 (Moss against Sun, a coin) and the final (a coin). A player who is
// champion in w of the 24 equally likely outcomes pays 23.04 / w (2.88x Ruby, 5.76x Sky, 3.84x Moss and Sun), so every choice returns 96.0000%, exact over the 24 outcomes (tools/simulate-bracketpick.mjs). Shared with the
// player-favored Boost (js/games/bracketpick-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { OUTCOMES, PLAYERS, NAMES, COUNTS, PAYS, playOf, returnFor } from './bracketpick-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const ODDS1 = ['4 in 6', '2 in 6']; // the first match is a die; the others are coins

export function mount(root, ctx) {
  return mountBracket(root, ctx, { pays: PAYS, title: 'Bracket Pick', pct: 96 });
}

/** Shared by Bracket Pick (96%) and its Boost (102%): the same bracket, bigger pays for each player. */
export function mountBracket(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | pick | wait
  let round = null; // { stake, n }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const players = Array.from({ length: PLAYERS }, (_, k) => h('button', { class: 'brk-player', 'data-player': String(k), 'aria-label': `${NAMES[k]}, champion in ${COUNTS[k]} of 24, pays ${fmtX(pays[k])}`, disabled: true, onclick: () => pick(k) },
    h('span', { class: 'brk-name', text: NAMES[k] }), h('b', { text: fmtX(pays[k]) }), h('small', { text: k < 2 ? 'match 1: ' + ODDS1[k] : 'match 2: 1 in 2' })));
  const slot = (cls) => h('div', { class: 'brk-slot ' + cls, text: '?' });
  const s1 = slot('brk-w1'), s2 = slot('brk-w2'), champ = slot('brk-champ');
  const board = h('div', { class: 'brk-board', role: 'group', 'aria-label': 'A knockout bracket of four players' },
    h('div', { class: 'brk-round' }, h('div', { class: 'brk-match' }, players[0], h('i', { text: 'vs', 'aria-hidden': 'true' }), players[1]), h('div', { class: 'brk-match' }, players[2], h('i', { text: 'vs', 'aria-hidden': 'true' }), players[3])),
    h('div', { class: 'brk-round brk-mid' }, s1, s2),
    h('div', { class: 'brk-round brk-final' }, h('span', { class: 'brk-lab', text: 'Champion' }), champ));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose the champion.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    players.forEach((c) => (c.disabled = phase !== 'pick'));
  }
  const reset = () => { [s1, s2, champ].forEach((e) => { e.textContent = '?'; e.classList.remove('on'); delete e.dataset.player; }); players.forEach((c) => c.classList.remove('picked', 'won', 'lost', 'out')); };

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['outcome', 'pick', 'champion', 'win'].forEach((k) => delete board.dataset[k]);
    reset();
    round = { stake: bet, n: randInt(OUTCOMES) };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.outcome = String(round.n);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The bracket is set. Choose the player you think will be champion.';
    sfx('click');
    paint();
  }

  async function pick(k) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, n } = round;
    const r = playOf(n);
    players[k].classList.add('picked');
    board.dataset.pick = String(k);
    const ret = returnFor(stake, n, k, pays);
    owe(ret);
    const pause = () => sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 420, () => !dead);
    await pause();
    if (dead) return;
    s1.textContent = NAMES[r.m1]; s1.dataset.player = String(r.m1); s1.classList.add('on'); players[r.m1 === 0 ? 1 : 0].classList.add('out');
    message.textContent = `Match 1: ${NAMES[r.m1]} beats ${NAMES[r.m1 === 0 ? 1 : 0]}.`;
    sfx('click');
    await pause();
    if (dead) return;
    s2.textContent = NAMES[r.m2]; s2.dataset.player = String(r.m2); s2.classList.add('on'); players[r.m2 === 2 ? 3 : 2].classList.add('out');
    message.textContent = `Match 2: ${NAMES[r.m2]} beats ${NAMES[r.m2 === 2 ? 3 : 2]}.`;
    sfx('click');
    await pause();
    if (dead) return;
    const win = r.champion === k;
    champ.textContent = NAMES[r.champion]; champ.dataset.player = String(r.champion); champ.classList.add('on');
    owed.pay();
    board.classList.add('done');
    board.dataset.champion = String(r.champion);
    board.dataset.win = win ? '1' : '0';
    players[k].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `${NAMES[r.champion]} is the champion. You chose ${NAMES[k]}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[k]) : 'No prize';
    const line = `The final: ${NAMES[r.champion]} is the champion${win ? ', your player' : ', not ' + NAMES[k]}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(k === 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(k === 1 ? 90 : 50);
      if (k === 1) winBanner('AN UPSET CHAMPION', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((c, k) => h('tr', {}, h('td', { text: NAMES[k] }), h('td', { text: `${c} of 24` }), h('td', { text: fmtX(pays[k]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Four players meet in a knockout. Match 1 is Ruby against Sky, decided by a die: Ruby wins on 1 to 4, Sky on 5 or 6. Match 2 is Moss against Sun, decided by a coin. The final is a coin: heads for the winner of match 1, tails for the winner of match 2. All 24 outcomes are equally likely. You choose the champion before the matches, and win if your player takes the final, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You choose' }), h('th', { text: 'Champion in' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every player has exactly the same return: a player who is champion in w of the 24 outcomes pays 23.04 divided by w.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever player you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 24 equally likely outcomes. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Choose the champion: Ruby is the favorite at ${fmtX(pays[0])}, Sky the long shot at ${fmtX(pays[1])}. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game bracketpick' + (pct > 96 ? ' is-boost' : '') },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      // leaving mid-round: the stake back before the choice, the matches' pay once it is made
      owed.close();
      round = null;
    },
  };
}
