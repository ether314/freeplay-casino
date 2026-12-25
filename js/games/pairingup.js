// Pairing Up: four people (A to D) and four jobs (1 to 4); each of the 16 possible pairs is a link or not, each on its own with equal chance. The game finds the biggest set of links with
// nobody and no job used twice and lights it gold; if everyone can be paired it also counts the ways. The result pays by band: everyone paired in many ways is rare and pays most, and so
// is a very sparse picture. Return 96.0000%, exact over all 65,536 sets of links (tools/simulate-pairingup.mjs). Shared with the player-favored Boost (js/games/pairingup-boost.js). The
// player picks Calm or Wild: two pay tables with the same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { PEOPLE, SETS, PEOPLE_NAMES, BAND_LABELS, COUNTS, PAYS, WILD_PAYS, adjOf, maxMatching, perfectCount, bandOf, returnFor } from './pairingup-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/pairingup.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, text) => {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text !== undefined) e.textContent = text;
  return e;
};
const LX = 70, RX = 266;
const Y = (i) => 24 + i * 44;
const PEOPLE_COLORS = ['#ffd777', '#7fe0a8', '#86bdff', '#ff8b95'];

export function mount(root, ctx) {
  return mountPairing(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Pairing Up', pct: 96 });
}

/** Shared by Pairing Up (96%) and its Boost (102%): the same people, jobs and links, bigger pays for the rare bands. */
export function mountPairing(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.pairingup.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const svg = svgEl('svg', { class: 'pu-svg', viewBox: '0 0 336 192', 'aria-hidden': 'true' });
  const counter = h('div', { class: 'pu-count', 'aria-hidden': 'true', text: 'Paired: –' });
  const board = h('div', { class: 'pu-board', role: 'img', 'aria-label': 'Four people and four jobs, no links yet' }, svg, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw the links. The biggest pairing is lit gold.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'pu-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'pu-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  /** Draw the people and jobs, the links drawn so far (`shown`, a list of [person, job]) and the pairing lit so far (`paired`, a list of [person, job]). */
  function draw(shown, paired) {
    svg.replaceChildren();
    const on = new Set(paired.map(([p, j]) => `${p}${j}`));
    for (const [p, j] of shown) if (!on.has(`${p}${j}`)) svg.append(svgEl('line', { class: 'pu-link', 'data-link': `${PEOPLE_NAMES[p]}${j + 1}`, x1: LX, y1: Y(p), x2: RX, y2: Y(j) }));
    for (const [p, j] of paired) svg.append(svgEl('line', { class: 'pu-link on', 'data-link': `${PEOPLE_NAMES[p]}${j + 1}`, 'data-paired': '1', x1: LX, y1: Y(p), x2: RX, y2: Y(j) }));
    const pairedP = new Set(paired.map(([p]) => p)), pairedJ = new Set(paired.map(([, j]) => j));
    for (let i = 0; i < PEOPLE; i++) {
      const gp = svgEl('g', { class: 'pu-node person' + (pairedP.has(i) ? ' lit' : ''), 'data-person': PEOPLE_NAMES[i], transform: `translate(${LX} ${Y(i)})` });
      gp.append(svgEl('circle', { r: 17, fill: pairedP.has(i) ? '#f2c75c' : PEOPLE_COLORS[i] }), svgEl('text', { y: 6, 'text-anchor': 'middle' }, PEOPLE_NAMES[i]));
      const gj = svgEl('g', { class: 'pu-node job' + (pairedJ.has(i) ? ' lit' : ''), 'data-job': String(i + 1), transform: `translate(${RX} ${Y(i)})` });
      gj.append(svgEl('rect', { x: -17, y: -17, width: 34, height: 34, rx: 8, fill: pairedJ.has(i) ? '#f2c75c' : '#fffdf6' }), svgEl('text', { y: 6, 'text-anchor': 'middle' }, String(i + 1)));
      svg.append(gp, gj);
    }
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
    message.textContent = 'Drawing links…';
    board.classList.remove('done');
    ['links', 'pairs', 'ways'].forEach((k) => delete board.dataset[k]);
    counter.textContent = 'Paired: –';
    const n = Array.from({ length: 16 }, () => randInt(2)).reduce((acc, bit, i) => acc | (bit << i), 0);
    const pays = tables();
    const ret = returnFor(stake, n, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    const adj = adjOf(n);
    const links = [];
    for (let p = 0; p < PEOPLE; p++) for (let j = 0; j < 4; j++) if (adj[p] >> j & 1) links.push([p, j]);
    draw([], []);
    const shown = [];
    for (const l of links) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 28 : 65);
      if (dead) return;
      shown.push(l);
      draw(shown, []);
    }
    sfx('card');
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 120 : 320);
    if (dead) return;
    const { size, pairs } = maxMatching(adj);
    const lit = [];
    for (const pr of pairs) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 90 : 220);
      if (dead) return;
      lit.push(pr);
      draw(links, lit);
      counter.textContent = `Paired: ${lit.length} of ${PEOPLE}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 260);
    if (dead) return;
    const ways = size === PEOPLE ? perfectCount(adj) : 0;
    const band = bandOf(adj);
    owed.pay();
    draw(links, pairs);
    board.classList.add('done');
    board.dataset.links = links.map(([p, j]) => `${PEOPLE_NAMES[p]}${j + 1}`).join(',');
    board.dataset.pairs = pairs.map(([p, j]) => `${PEOPLE_NAMES[p]}${j + 1}`).join(',');
    board.dataset.ways = String(ways);
    board.setAttribute('aria-label', `Links ${board.dataset.links || 'none'}. Biggest pairing ${size} of ${PEOPLE}${ways ? `, ${ways} way${ways === 1 ? '' : 's'} to pair everyone` : ''}.`);
    counter.textContent = size === PEOPLE ? `Everyone paired · ${ways} way${ways === 1 ? '' : 's'}` : `Paired: ${size} of ${PEOPLE}`;
    const pay = pays[band];
    const line = size === PEOPLE ? `Everyone paired in ${ways} way${ways === 1 ? '' : 's'}` : `Biggest pairing: ${size} of ${PEOPLE}`;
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
      const top = band >= 8 || band === 0;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 9) winBanner('PAIRING STORM', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BAND_LABELS.map((label, b) => h('tr', {}, h('td', { text: label }), h('td', { text: fmtX(calmPays[b]) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${SETS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Four people, A to D, and four jobs, 1 to 4. Each of the 16 possible pairs of a person and a job is a link or not, each on its own with equal chance: all 65,536 sets of links are equally likely. The game finds the biggest set of links in which nobody and no job is used twice, and lights it. If all four people can be given a job at once, it counts the different ways. The result pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Result' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Sets' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing when the biggest pairing is 3 or everyone can be paired in just 1 or 2 ways.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 65,536 equally likely sets of links. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Four people, four jobs, random links; the biggest pairing is lit. ${risk === 'wild' ? 'Wild: a biggest pairing of 3 or everyone paired in 1 or 2 ways pays nothing, 10 or more ways pay ' + fmtX(tables()[9]) + '.' : 'Calm: a biggest pairing of 0 or 1 pays ' + fmtX(tables()[0]) + ', 10 or more ways ' + fmtX(tables()[9]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  draw([], []);
  paint();
  root.append(
    h('section', { class: 'game pairingup' },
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
