// Code Breaker: a secret code and a guess of three pegs each, four colors (each also a shape and a number), both drawn at random. The guess is scored with black marks (right color,
// right place) and white marks (right color, wrong place), and the outcome pays: cracking the code (three blacks) is rarest and pays most. Return 96.0000%, exact over all 4,096
// pairs (tools/simulate-codebreaker.mjs). Shared with the player-favored Boost (js/games/codebreaker-boost.js). The player picks Calm or Wild: two pay tables with the same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { PEGS, PAIRS, OUTCOMES, LABELS, COUNTS, PAYS, WILD_PAYS, score, outcomeOf, returnFor } from './codebreaker-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/codebreaker.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const COLORS = ['#ff8b95', '#86bdff', '#7fe0a8', '#ffd777'];
const GLYPH = ['●', '▲', '■', '◆']; // a shape and a number on every peg, so color is never the only cue
const PX = (i) => 64 + i * 66;
const ROW_Y = { secret: 20, guess: 112 };

export function mount(root, ctx) {
  return mountCode(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Code Breaker', pct: 96 });
}

/** Shared by Code Breaker (96%) and its Boost (102%): the same code and scoring, bigger pays for three whites and a cracked code. */
export function mountCode(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.codebreaker.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'cb-svg', viewBox: '0 0 336 184', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'cb-count', 'aria-hidden': 'true', text: 'Marks: –' });
  const board = h('div', { class: 'cb-board', role: 'img', 'aria-label': 'Secret code and guess, not dealt yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal a secret and a guess. Black = right place, white = right color.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'cb-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'cb-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw both rows: `secret` and `guess` hold the pegs shown so far (null for a peg not shown yet, the secret's hidden pegs are shown as "?"), `marks` = { black, white } shown so far. */
  function draw(secret, guess, marks) {
    svg.replaceChildren();
    svg.append(svgEl('text', { class: 'cb-label', x: 8, y: ROW_Y.secret + 34 }, 'Secret'), svgEl('text', { class: 'cb-label', x: 8, y: ROW_Y.guess + 34 }, 'Guess'));
    [['secret', secret], ['guess', guess]].forEach(([row, pegs]) => {
      for (let i = 0; i < PEGS; i++) {
        const c = pegs[i];
        const y = ROW_Y[row];
        if (c === null) { svg.append(svgEl('rect', { class: 'cb-empty', x: PX(i) + 6, y, width: 52, height: 52, rx: 12 })); continue; }
        const x = PX(i) + 32;
        if (c === -1) { const g = svgEl('g', { class: 'cb-peg hidden', 'data-row': row, 'data-pos': String(i) }); g.append(svgEl('rect', { x: x - 26, y, width: 52, height: 52, rx: 12, fill: '#3a2f55' }), svgEl('text', { class: 'cb-num', x, y: y + 36, 'text-anchor': 'middle' }, '?')); svg.append(g); continue; }
        const g = svgEl('g', { class: 'cb-peg', 'data-row': row, 'data-pos': String(i), 'data-color': String(c + 1) });
        g.append(svgEl('rect', { x: x - 26, y, width: 52, height: 52, rx: 12, fill: COLORS[c] }), svgEl('text', { class: 'cb-glyph', x: x - 13, y: y + 19, 'text-anchor': 'middle' }, GLYPH[c]), svgEl('text', { class: 'cb-num', x: x + 5, y: y + 40, 'text-anchor': 'middle' }, String(c + 1)));
        svg.append(g);
      }
    });
    // the marks stand beside the guess: blacks first, then whites
    const list = [...Array(marks.black).fill('black'), ...Array(marks.white).fill('white')];
    list.forEach((kind, k) => svg.append(svgEl('circle', { class: 'cb-mark ' + kind, 'data-mark': kind, cx: 286 + (k % 2) * 24, cy: ROW_Y.guess + 14 + Math.floor(k / 2) * 24, r: 9 })));
  }

  function pickRisk(id) {
    if (busy) return;
    risk = id;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    hintEl.textContent = hintText();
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
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    riskBtns.forEach((b) => (b.disabled = busy));
  }

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';
    board.classList.remove('done');
    ['secret', 'guess', 'marks'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Marks: –';
    const secret = Array.from({ length: PEGS }, () => randInt(4));
    const guess = Array.from({ length: PEGS }, () => randInt(4));
    const pays = tables();
    const ret = returnFor(stake, secret, guess, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const shownGuess = [null, null, null];
    draw([-1, -1, -1], shownGuess, { black: 0, white: 0 });
    for (let i = 0; i < PEGS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 70 : 200);
      if (dead) return;
      shownGuess[i] = guess[i];
      draw([-1, -1, -1], shownGuess, { black: 0, white: 0 });
      sfx('card');
    }
    const shownSecret = [-1, -1, -1];
    for (let i = 0; i < PEGS; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 110 : 300);
      if (dead) return;
      shownSecret[i] = secret[i];
      draw(shownSecret, shownGuess, { black: 0, white: 0 });
      sfx('card');
    }
    const sc = score(secret, guess);
    const marks = { black: 0, white: 0 };
    for (const kind of ['black', 'white']) {
      while (marks[kind] < sc[kind]) {
        await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 180);
        if (dead) return;
        marks[kind]++;
        draw(secret, guess, marks);
        sfx('click');
      }
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    const o = outcomeOf(sc);
    owed.pay();
    board.classList.add('done');
    board.dataset.secret = secret.map((c) => c + 1).join('');
    board.dataset.guess = guess.map((c) => c + 1).join('');
    board.dataset.marks = `${sc.black}:${sc.white}`;
    board.setAttribute('aria-label', `Secret ${board.dataset.secret}, guess ${board.dataset.guess}: ${sc.black} black and ${sc.white} white.`);
    counter.textContent = `Marks: ${sc.black} black, ${sc.white} white`;
    const pay = pays[o];
    const line = o === 8 ? 'Code cracked: 3 black' : LABELS[o];
    const payText = pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay);
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${payText}. ${quietLine(ret, stake)}.`;
    } else {
      const top = o === 8 || o === 3;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (o === 8) winBanner('CODE CRACKED', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = LABELS.map((label, o) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[o]) }), h('td', { text: wildPays[o] === 0 ? 'Nothing' : fmtX(wildPays[o]) }), h('td', { text: `${COUNTS[o].toLocaleString('en-US')} of ${PAIRS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'A secret code and a guess, each of three pegs in four colors (also a shape and a number 1 to 4), are drawn at random, repeats allowed: all 4,096 pairs are equally likely. The guess earns a black mark for each peg with the right color in the right place, then a white mark for each remaining peg whose color is found among the secret’s remaining pegs, each used once. The outcome pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Marks' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Pairs' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Only nine of the sixteen mark pairs can happen; two black and one white cannot. Calm and Wild have the same return; Wild pays nothing for no marks, one white or one black.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 4,096 equally likely pairs. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `A secret code and a guess, scored with black and white marks. ${risk === 'wild' ? 'Wild: no marks, one white or one black pay nothing, a cracked code pays ' + fmtX(tables()[8]) + '.' : 'Calm: no marks pay ' + fmtX(tables()[0]) + ', a cracked code ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([-1, -1, -1], [null, null, null], { black: 0, white: 0 });
  paint();
  root.append(
    h('section', { class: 'game codebreaker' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      board,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
