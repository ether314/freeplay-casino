// Domino Links: five dominoes are dealt in a row, each end one of three colors (every color also has its own shape). Where the right end of a domino matches the left end of the next, a link
// joins them. The game counts the links and the longest chain of links; the pair pays. A chain of four links is a 1-in-81 result. Return 96.0000%, exact over all 59,049 deals
// (tools/simulate-dominolinks.mjs). Shared with the player-favored Boost (js/games/dominolinks-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { DOMINOES, DEALS, BANDS, COUNTS, PAYS, WILD_PAYS, outcomeOf, returnFor } from './dominolinks-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/dominolinks.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountLinks(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Domino Links', pct: 96 });
}

/** Shared by Domino Links (96%) and its Boost (102%): the same dominoes, bigger pays for the longest chains. */
export function mountLinks(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.dominolinks.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const dominoes = Array.from({ length: DOMINOES }, (_, i) => h('div', { class: 'dml-domino empty', 'data-i': String(i), 'aria-hidden': 'true' }, h('span', { class: 'dml-end l', text: '' }), h('span', { class: 'dml-end r', text: '' })));
  const joins = Array.from({ length: DOMINOES - 1 }, (_, i) => h('span', { class: 'dml-join', 'data-i': String(i), 'aria-hidden': 'true', text: '' }));
  const rowEls = [];
  dominoes.forEach((d, i) => { rowEls.push(d); if (i < joins.length) rowEls.push(joins[i]); });
  const rowEl = h('div', { class: 'dml-row' }, rowEls);
  const counter = h('div', { class: 'dml-count', 'aria-hidden': 'true', text: 'Links: –' });
  const board = h('div', { class: 'dml-board', role: 'img', 'aria-label': 'Five dominoes, not dealt yet' }, rowEl, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal five dominoes. The links between neighbors pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'dml-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'dml-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const NAMES = ['A', 'B', 'C'];
  const SHAPES = ['●', '▲', '■'];
  const setEnd = (el, c) => { el.className = el.className.replace(/ ?c[0-2]/g, '') + ' c' + c; el.replaceChildren(NAMES[c], h('i', { class: 'gs', text: SHAPES[c] })); el.dataset.c = NAMES[c]; };
  const clearBoard = () => {
    dominoes.forEach((d) => { d.className = 'dml-domino empty'; d.querySelectorAll('.dml-end').forEach((e) => { e.className = e.className.replace(/ ?c[0-2]/g, ''); e.textContent = ''; delete e.dataset.c; }); });
    joins.forEach((j) => { j.className = 'dml-join'; j.textContent = ''; delete j.dataset.link; });
    counter.textContent = 'Links: –';
  };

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
    message.textContent = 'Dealing dominoes…';
    board.classList.remove('done');
    ['deal', 'links', 'chain', 'count'].forEach((k) => delete board.dataset[k]);
    clearBoard();
    const id = Array.from({ length: 10 }, () => randInt(3)).reduce((acc, d, i) => acc + d * 3 ** i, 0);
    const o = outcomeOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < DOMINOES; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 40 : 300);
      if (dead) return;
      const d = dominoes[i];
      d.className = 'dml-domino';
      setEnd(d.querySelector('.l'), o.deal[i][0]);
      setEnd(d.querySelector('.r'), o.deal[i][1]);
      sfx('card');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    let shown = 0;
    for (let i = 0; i < joins.length; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 50 : 260);
      if (dead) return;
      const hit = o.links[i];
      joins[i].className = 'dml-join ' + (hit ? 'link' : 'gap');
      joins[i].textContent = hit ? '=' : '≠';
      joins[i].dataset.link = hit ? '1' : '0';
      if (hit) shown++;
      counter.textContent = `Links: ${shown}`;
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 240);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    const k = o.count;
    board.dataset.deal = String(id);
    board.dataset.links = o.links.map((x) => (x ? 1 : 0)).join('');
    board.dataset.chain = String(o.chain);
    board.dataset.count = String(k);
    board.setAttribute('aria-label', `Dominoes ${o.deal.map((d) => NAMES[d[0]] + NAMES[d[1]]).join(' ')}. ${k} link${k === 1 ? '' : 's'}, longest chain ${o.chain}.`);
    counter.textContent = `Links: ${k} · longest chain ${o.chain}`;
    const band = o.band;
    const pay = pays[band];
    const line = k === 0 ? 'No links' : `${k} link${k === 1 ? '' : 's'}, longest chain ${o.chain}`;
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
      const top = band >= 4;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 6) winBanner('FULL CHAIN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map(([ch, k], i) => h('tr', {}, h('td', { text: k === 0 ? 'No links' : `${k} link${k === 1 ? '' : 's'}, chain ${ch}` }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${DEALS.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five dominoes are dealt in a row. Each has two ends and each end is one of three colors (A, B or C, with a shape as well) with equal chance: all 59,049 deals are equally likely. Where the right end of a domino has the same color as the left end of the next, the two are linked. The game counts the links (0 to 4) and the longest chain of links in a row; the pair pays, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Result' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Deals' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for no links or a single link.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 59,049 equally likely deals. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five dominoes with three-color ends; matching neighbors link up and the links pay. ${risk === 'wild' ? 'Wild: no links or one link pay nothing, four links pay ' + fmtX(tables()[6]) + '.' : 'Calm: no links pay ' + fmtX(tables()[0]) + ', four links pay ' + fmtX(tables()[6]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game dominolinks' },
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
