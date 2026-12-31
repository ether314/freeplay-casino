// Fan-Tan: pick a kind of bet and a number, then the croupier lifts the bowl off a heap of beads and rakes them away four at a time. The 1 to 4 beads
// left at the end decide the bet. The heap's size is drawn at Deal, so the round is settled then and only shown bead by bead. Rules and pays are in
// fantan-math.js; tools/simulate-fantan.mjs checks every bet's return.
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine, isTurbo } from './playmode.js';
import { owedRound } from './owed.js';
import { HIGH, NUMBERS, KINDS, PAYS, play, kindById, roleOf, returnFor } from './fantan-math.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLE = { W: 'Win', P: 'Push', L: 'Lose' };
const times = (p) => p.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '×';
const list = (ns) => (ns.length < 2 ? String(ns[0]) : ns.slice(0, -1).join(', ') + ' and ' + ns[ns.length - 1]);

/** Where each bead lies on the tray, in percent: a sunflower spread, so a heap of any size looks heaped and no two beads sit on each other. */
const SPOTS = Array.from({ length: HIGH }, (_, i) => {
  const r = Math.sqrt((i + 0.6) / HIGH);
  return { x: 50 + 36 * r * Math.cos(i * 2.39996), y: 50 + 40 * r * Math.sin(i * 2.39996) };
});

export function mount(root, ctx) {
  return mountFanTan(root, ctx, {
    pays: PAYS,
    title: 'Fan-Tan',
    subtitle: 'Count off by fours · 96% return',
    note: 'A heap of beads is raked away four at a time, and the 1, 2, 3 or 4 left at the end decide the bet. Each number comes up one time in four. Pays include the stake; a push gives the stake back. Every bet returns exactly 96% on average.',
  });
}

/** Shared with Fan-Tan Boost: the same table with other pays and labels. */
export function mountFanTan(root, ctx, { pays, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let kind = 'fan';
  let number = 1;
  let busy = false;
  let dead = false;
  const history = [];
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const beadsEl = h('div', { class: 'ftn-beads' });
  const bowl = h('div', { class: 'ftn-bowl', 'aria-hidden': 'true' });
  const tray = h('div', { class: 'ftn-tray', 'aria-hidden': 'true' }, beadsEl, bowl);
  const countEl = h('div', { class: 'ftn-count', text: 'Beads are counted off in fours' });
  const roadEl = h('div', { class: 'ftn-road', 'aria-label': 'Last results' });
  const stage = h('div', { class: 'ftn-stage' }, tray, h('div', { class: 'ftn-foot' }, countEl, roadEl));
  const message = h('div', { class: 'dice-message', role: 'status' });

  const numberBtns = NUMBERS.map((n) => h('button', { class: 'ftn-num', type: 'button', role: 'radio', 'data-number': String(n), onclick: () => chooseNumber(n) }, h('b', { text: String(n) }), h('span', { class: 'ftn-role' })));
  const board = h('div', { class: 'ftn-board', role: 'radiogroup', 'aria-label': 'Your number' }, numberBtns);
  const kindBtns = KINDS.map((k) => h('button', { class: 'ftn-kind', type: 'button', role: 'radio', 'data-kind': k.id, onclick: () => chooseKind(k.id) }, h('span', { text: k.name }), h('b', { text: times(pays[k.id]) })));
  const kinds = h('div', { class: 'ftn-kinds', role: 'radiogroup', 'aria-label': 'Kind of bet' }, kindBtns);

  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big ftn-go', type: 'button', text: 'Deal', onclick: () => deal() });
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

  /** "Fan on 3: 3 wins; 1, 2 and 4 lose." */
  function explain() {
    const by = (role) => NUMBERS.filter((n) => roleOf(kind, number, n) === role);
    const parts = [['W', 'wins', 'win'], ['P', 'pushes', 'push'], ['L', 'loses', 'lose']].filter(([r]) => by(r).length).map(([r, one, many]) => `${list(by(r))} ${by(r).length > 1 ? many : one}`);
    return `${kindById(kind).name} on ${number}: ${parts.join('; ')}.`;
  }

  function chooseKind(id) {
    if (busy) return;
    kind = id;
    chosen();
  }

  function chooseNumber(n) {
    if (busy) return;
    number = n;
    chosen();
  }

  function chosen() {
    sfx('click');
    numberBtns.forEach((b) => b.classList.remove('hit'));
    message.className = 'dice-message';
    message.textContent = explain();
    paint();
  }

  function paint() {
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    numberBtns.forEach((b) => {
      const n = Number(b.dataset.number);
      const role = roleOf(kind, number, n);
      b.disabled = busy;
      b.dataset.role = role;
      b.querySelector('.ftn-role').textContent = ROLE[role];
      b.setAttribute('aria-checked', String(n === number));
      b.setAttribute('aria-label', `${n}: ${ROLE[role].toLowerCase()}`);
      b.tabIndex = n === number ? 0 : -1;
    });
    kindBtns.forEach((b) => { b.disabled = busy; b.setAttribute('aria-checked', String(b.dataset.kind === kind)); b.tabIndex = b.dataset.kind === kind ? 0 : -1; });
  }

  // arrow keys move the choice, as in any radio group
  const arrows = (group, ids, buttons, current, choose) => group.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || busy) return;
    e.preventDefault();
    const i = (ids.indexOf(current()) + step + ids.length) % ids.length;
    choose(ids[i]);
    buttons[i].focus();
  });
  arrows(board, NUMBERS, numberBtns, () => number, chooseNumber);
  arrows(kinds, KINDS.map((k) => k.id), kindBtns, () => kind, chooseKind);

  const place = (el, spot) => { el.style.left = spot.x.toFixed(2) + '%'; el.style.top = spot.y.toFixed(2) + '%'; };
  /** A fresh heap; returns its beads from the right side to the left, the order the rake takes them. */
  function heap(n) {
    const beads = SPOTS.slice(0, n).map((spot) => { const b = h('i', { class: 'ftn-bead' }); place(b, spot); return { el: b, x: spot.x }; });
    beadsEl.replaceChildren(...beads.map((b) => b.el));
    return beads.sort((a, b) => b.x - a.x).map((b) => b.el);
  }
  /** The last one to four beads move to the middle. */
  const gather = (beads) => beads.forEach((b, i) => { b.classList.add('left'); place(b, { x: 50 + (i - (beads.length - 1) / 2) * 11, y: 50 }); });

  async function deal() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const on = { kind, number };
    const round = play(randInt);
    const ret = returnFor(stake, on.kind, on.number, round, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    paint();
    numberBtns.forEach((b) => b.classList.remove('hit'));
    stage.classList.remove('done');
    message.className = 'dice-message';
    message.textContent = 'No more bets…';
    countEl.textContent = 'Under the bowl…';
    const beads = heap(round.beads);
    const quick = reducedMotion();
    if (quick) beads.splice(0, round.beads - round.result).forEach((b) => b.remove());
    else {
      const slow = isTurbo() ? 0.5 : 1;
      bowl.classList.remove('lift');
      bowl.classList.add('on');
      sfx('card');
      await sleepHere(520 * slow, () => !dead);
      if (dead) return;
      bowl.classList.add('lift');
      await sleepHere(360 * slow, () => !dead);
      if (dead) return;
      bowl.classList.remove('on', 'lift');
      let taken = 0;
      while (beads.length > 4) {
        const four = beads.splice(0, 4);
        four.forEach((b) => b.classList.add('raked'));
        taken += 1;
        countEl.textContent = `${taken} four${taken > 1 ? 's' : ''} raked`;
        sfx('tick');
        await sleepHere(170 * slow, () => !dead);
        if (dead) return;
      }
      await sleepHere(200 * slow, () => !dead);
      if (dead) return;
      beadsEl.querySelectorAll('.raked').forEach((b) => b.remove());
    }
    gather(beads);
    owed.pay();
    finish(stake, on, round, ret);
  }

  function finish(stake, on, round, ret) {
    busy = false;
    stage.classList.add('done');
    stage.dataset.beads = String(round.beads);
    stage.dataset.result = String(round.result);
    numberBtns[round.result - 1].classList.add('hit');
    const text = `${round.result} left`;
    countEl.textContent = `${round.beads} beads, ${text}`;
    history.unshift(round.result);
    history.length = Math.min(history.length, 8);
    roadEl.replaceChildren(...history.map((n) => h('span', { class: 'ftn-dot r' + n, text: String(n) })));
    const role = roleOf(on.kind, on.number, round.result);
    message.className = 'dice-message';
    if (role === 'L') {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${text}. No win.`;
    } else if (role === 'P') {
      sfx('click');
      message.textContent = `${text}. Push: your stake comes back.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.textContent = `${text}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win', on.kind === 'fan' ? 2 : 1);
      message.className = 'dice-message win';
      message.textContent = `${text}. You win ${fmt(ret - stake)}.`;
      if (on.kind === 'fan') coinShower(40);
    }
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  heap(44);
  message.textContent = explain();
  paint();
  root.append(
    h(
      'section',
      { class: 'game fantan' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      stage,
      message,
      board,
      kinds,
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
      owed.close();
    },
  };
}
