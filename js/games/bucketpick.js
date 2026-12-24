// Bucket Pick: a ball will fall through four rows of pegs into one of five buckets. Press Deal, tap the bucket you want, and watch the ball bounce left or right at each peg. A bucket reached by n of the 16 equally
// likely paths pays 15.36 / n (15.36x for an end bucket, 3.84x next to it, 2.56x in the middle), so every bucket returns 96.0000%, exact over the 16 paths (tools/simulate-bucketpick.mjs). Shared with the
// player-favored Boost (js/games/bucketpick-boost.js). Play money only.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { ROWS, PATHS, BUCKETS, COUNTS, PAYS, bouncesOf, bucketOf, returnFor } from './bucketpick-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const DX = 56; // pixels between neighbouring pegs and buckets
const DY = 36; // pixels between rows
const CX = 150; // the middle of the 300 px field

export function mount(root, ctx) {
  return mountBuckets(root, ctx, { pays: PAYS, title: 'Bucket Pick', pct: 96 });
}

/** Shared by Bucket Pick (96%) and its Boost (102%): the same pegs, bigger pays for each bucket. */
export function mountBuckets(root, ctx, { pays, title, pct }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false; // a round is in play (from Deal to the result)
  let dead = false;
  let phase = 'idle'; // idle | pick | wait
  let round = null; // { stake, path }
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => { if (phase === 'idle') deal(); });

  const pegs = [];
  for (let r = 0; r < ROWS; r++) for (let k = 0; k <= r; k++) {
    const p = h('i', { class: 'bkt-peg', 'aria-hidden': 'true' });
    p.style.left = `${CX + (k - r / 2) * DX - 4}px`;
    p.style.top = `${22 + r * DY - 4}px`;
    pegs.push(p);
  }
  const ball = h('i', { class: 'bkt-ball', 'aria-hidden': 'true' });
  const place = (rights, row) => { ball.style.left = `${CX + (rights - row / 2) * DX - 9}px`; ball.style.top = `${row === 0 ? 0 : 22 + (row - 1) * DY + 2}px`; };
  place(0, 0);
  const field = h('div', { class: 'bkt-field', 'aria-hidden': 'true' }, pegs, ball);
  const buckets = Array.from({ length: BUCKETS }, (_, b) => h('button', { class: 'bkt-bucket', 'data-bucket': String(b), 'aria-label': `Bucket ${b + 1}, ${COUNTS[b]} of 16 paths, pays ${fmtX(pays[b])}`, disabled: true, onclick: () => pick(b) }, h('b', { text: fmtX(pays[b]) }), h('small', { text: `${COUNTS[b]} in 16` })));
  const board = h('div', { class: 'bkt-board', role: 'group', 'aria-label': 'Four rows of pegs and five buckets' }, field, h('div', { class: 'bkt-buckets' }, buckets));
  const message = h('div', { class: 'dice-message', text: 'Set your stake and press Deal. Then choose a bucket.' });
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
    buckets.forEach((c) => (c.disabled = phase !== 'pick'));
  }

  function deal() {
    if (busy || dead || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    board.classList.remove('done');
    ['path', 'bucket', 'landed', 'win'].forEach((k) => delete board.dataset[k]);
    buckets.forEach((c) => c.classList.remove('picked', 'won', 'lost', 'landed'));
    place(0, 0);
    round = { stake: bet, path: randInt(PATHS) };
    owe(bet); // nothing is shown yet: leaving gives the stake back
    board.dataset.path = String(round.path);
    phase = 'pick';
    message.className = 'dice-message';
    message.textContent = 'The ball is ready to drop. Choose the bucket you want it to land in.';
    sfx('click');
    paint();
  }

  async function pick(b) {
    if (phase !== 'pick' || dead) return;
    phase = 'wait';
    paint();
    const { stake, path } = round;
    buckets[b].classList.add('picked');
    board.dataset.bucket = String(b);
    const bounces = bouncesOf(path);
    const ret = returnFor(stake, path, b, pays);
    owe(ret);
    let rights = 0;
    for (let r = 0; r < ROWS; r++) {
      await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 230, () => !dead);
      if (dead) return;
      rights += bounces[r];
      place(rights, r + 1); // bounce off this row's peg to the left or right
      sfx('click');
    }
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 30 : 230, () => !dead);
    if (dead) return;
    place(rights, ROWS);
    ball.style.top = '150px';
    const landed = bucketOf(path);
    const win = landed === b;
    buckets[landed].classList.add('landed');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 40 : 300, () => !dead);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.landed = String(landed);
    board.dataset.win = win ? '1' : '0';
    buckets[b].classList.add(win ? 'won' : 'lost');
    board.setAttribute('aria-label', `The ball landed in bucket ${landed + 1}. You chose bucket ${b + 1}: ${win ? 'a win' : 'no win'}.`);
    const payText = win ? 'Pays ' + fmtX(pays[b]) : 'No prize';
    const line = `The ball landed in bucket ${landed + 1}${win ? ', your bucket' : ', not your bucket ' + (b + 1)}`;
    if (!win) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(b === 0 || b === BUCKETS - 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(b === 0 || b === BUCKETS - 1 ? 90 : 50);
      if (b === 0 || b === BUCKETS - 1) winBanner('AN END BUCKET', ret - stake);
    }
    phase = 'idle';
    busy = false;
    round = null;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = COUNTS.map((n, b) => h('tr', {}, h('td', { text: `Bucket ${b + 1}` }), h('td', { text: `${n} of 16` }), h('td', { text: fmtX(pays[b]) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The ball falls through four rows of pegs and bounces left or right at each one: all 16 left-right paths are equally likely. It lands in the bucket given by its number of right bounces. You choose a bucket before it drops, and win if it lands there, as a multiple of your stake with the stake back inside it. The end buckets are reached by one path, the middle one by six.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'You choose' }), h('th', { text: 'Wins' }), h('th', { text: 'Pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Every bucket has exactly the same return: a bucket reached by n of the 16 paths pays 15.36 divided by n.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}% whichever bucket you choose: on average ₿${pct} comes back for every ₿100 wagered, exact over all 16 equally likely paths. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintEl = h('p', { class: 'hint', text: `Choose a bucket: the ends pay ${fmtX(pays[0])}, the middle ${fmtX(pays[2])}. A ${pct}% return whichever you choose. Space deals.` });
  paint();
  root.append(
    h('section', { class: 'game bucketpick' + (pct > 96 ? ' is-boost' : '') },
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
      // leaving mid-round: the stake back before the choice, the ball's pay once it drops
      owed.close();
      round = null;
    },
  };
}
