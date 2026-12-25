// Stable Marriage: three men (A to C) and three women (X to Z) each rank the other side at random. The game runs the man-proposing Gale-Shapley method, one proposal at a time, shows the
// matching it reaches and counts how many stable matchings the lists have (1, 2 or 3). The pair (stable matchings, men who got their first choice) pays. Return 96.0000%, exact over all
// 46,656 sets of lists (tools/simulate-stablematch.mjs). Shared with the player-favored Boost (js/games/stablematch-boost.js). The player picks Calm or Wild: two pay tables, same return.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { MEN, WOMEN, PROFILES, BANDS, COUNTS, PAYS, WILD_PAYS, PERMS, outcomeOf, returnFor } from './stablematch-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/stablematch.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const bandLabel = ([k, f]) => `${k} stable, ${f} first`;

export function mount(root, ctx) {
  return mountMatch(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Stable Marriage', pct: 96 });
}

/** Shared by Stable Marriage (96%) and its Boost (102%): the same lists and proposals, bigger pays for the rarest results. */
export function mountMatch(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.stablematch.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound();
  const offSpace = onSpace(() => deal());

  const menRows = MEN.map((m, i) => h('div', { class: 'sm-row', 'data-person': m }, h('b', { text: m }), h('span', { class: 'sm-list', text: '–' })));
  const womenRows = WOMEN.map((w, i) => h('div', { class: 'sm-row', 'data-person': w }, h('b', { text: w }), h('span', { class: 'sm-list', text: '–' })));
  const status = h('div', { class: 'sm-status', 'aria-hidden': 'true', text: 'Proposals: –' });
  const pairs = h('div', { class: 'sm-pairs' });
  const counter = h('div', { class: 'sm-count', 'aria-hidden': 'true', text: 'Stable matchings: –' });
  const board = h('div', { class: 'sm-board', role: 'img', 'aria-label': 'Three men and three women, no lists yet' },
    h('div', { class: 'sm-cols' }, h('div', { class: 'sm-card' }, h('div', { class: 'sm-cap', text: 'Men rank' }), menRows), h('div', { class: 'sm-card' }, h('div', { class: 'sm-cap', text: 'Women rank' }), womenRows)),
    status, pairs, counter);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then draw the lists. The matching and the count of stable matchings pay.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'sm-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'sm-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const listText = (perm, names) => perm.map((x) => names[x]).join(' › ');
  const clearBoard = () => {
    [...menRows, ...womenRows].forEach((r) => { r.className = 'sm-row'; r.querySelector('.sm-list').textContent = '–'; delete r.dataset.list; });
    pairs.replaceChildren();
    status.textContent = 'Proposals: –';
    counter.textContent = 'Stable matchings: –';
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
    message.textContent = 'Drawing lists…';
    board.classList.remove('done');
    ['profile', 'match', 'stable', 'first', 'steps'].forEach((k) => delete board.dataset[k]);
    clearBoard();
    const digits = Array.from({ length: 6 }, () => randInt(6));
    const id = digits.reduce((acc, d, i) => acc + d * 6 ** i, 0);
    const o = outcomeOf(id);
    const pays = tables();
    const ret = returnFor(stake, id, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    for (let i = 0; i < 6; i++) {
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 30 : 110);
      if (dead) return;
      const row = i < 3 ? menRows[i] : womenRows[i - 3];
      const perm = i < 3 ? o.profile.men[i] : o.profile.women[i - 3];
      row.querySelector('.sm-list').textContent = listText(perm, i < 3 ? WOMEN : MEN);
      row.dataset.list = perm.join('');
      sfx('click');
    }
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 100 : 300);
    if (dead) return;
    let n = 0;
    for (const st of o.steps) {
      n++;
      menRows.forEach((r) => r.classList.remove('now'));
      womenRows.forEach((r) => r.classList.remove('now'));
      menRows[st.man].classList.add('now');
      womenRows[st.woman].classList.add('now');
      status.textContent = `${MEN[st.man]} proposes to ${WOMEN[st.woman]}: ${st.result === 'held' ? `${WOMEN[st.woman]} holds ${MEN[st.man]}` : st.result === 'bumped' ? `${WOMEN[st.woman]} swaps ${MEN[st.bumped]} for ${MEN[st.man]}` : `${WOMEN[st.woman]} says no`}`;
      sfx('click');
      await sleep(reducedMotion() ? 0 : store.turboOn() ? 90 : 520);
      if (dead) return;
    }
    menRows.forEach((r) => r.classList.remove('now'));
    womenRows.forEach((r) => r.classList.remove('now'));
    status.textContent = `Proposals: ${n}`;
    o.match.forEach((w, m) => pairs.append(h('span', { class: 'sm-pair' + (o.profile.men[m][0] === w ? ' first' : ''), 'data-pair': MEN[m] + WOMEN[w], text: `${MEN[m]}–${WOMEN[w]}` })));
    await sleep(reducedMotion() ? 0 : store.turboOn() ? 80 : 280);
    if (dead) return;
    owed.pay();
    board.classList.add('done');
    board.dataset.profile = String(id);
    board.dataset.match = o.match.map((w) => WOMEN[w]).join('');
    board.dataset.stable = String(o.stable.length);
    board.dataset.first = String(o.first);
    board.dataset.steps = String(n);
    board.setAttribute('aria-label', `Men's lists ${o.profile.men.map((p, i) => MEN[i] + ': ' + listText(p, WOMEN)).join('; ')}. Women's lists ${o.profile.women.map((p, i) => WOMEN[i] + ': ' + listText(p, MEN)).join('; ')}. Matching ${o.match.map((w, m) => MEN[m] + WOMEN[w]).join(', ')}. ${o.stable.length} stable matching${o.stable.length === 1 ? '' : 's'}, ${o.first} of 3 men with their first choice.`);
    counter.textContent = `Stable matchings: ${o.stable.length} · first choices: ${o.first}`;
    const band = o.band;
    const pay = pays[band];
    const line = `${o.stable.length} stable matching${o.stable.length === 1 ? '' : 's'}, ${o.first} of 3 men with their first choice`;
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
      const top = o.stable.length === 3 || band === 4;
      sfx(top ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${payText}. You win ${fmt(ret - stake)}.`;
      coinShower(top ? 90 : 50);
      if (band === 8) winBanner('THREE WAYS', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = BANDS.map((bd, i) => h('tr', {}, h('td', { text: `${bd[0]} stable, ${bd[1]} first` }), h('td', { text: fmtX(calmPays[i]) }), h('td', { text: wildPays[i] === 0 ? 'Nothing' : fmtX(wildPays[i]) }), h('td', { text: `${COUNTS[i].toLocaleString('en-US')} of ${PROFILES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Three men (A, B, C) and three women (X, Y, Z) each rank the other side, best first, at random: all 46,656 sets of lists are equally likely. A matching is stable when no man and woman would both rather be with each other than with their partners. The game runs the man-proposing Gale-Shapley method: each free man proposes to the best woman he has not tried, and a woman keeps the best proposer so far. It then counts the stable matchings (1, 2 or 3). The result is the pair (stable matchings, men who got their first choice), and it pays as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Result' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Lists' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'Calm and Wild have the same return; Wild pays nothing for one stable matching with 1 or 2 men on their first choice.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 46,656 equally likely sets of lists. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Three men and three women rank each other; Gale-Shapley matches them and the stable matchings are counted. ${risk === 'wild' ? 'Wild: one stable matching with 1 or 2 first choices pays nothing, three stable matchings pay up to ' + fmtX(tables()[8]) + '.' : 'Calm: the commonest result pays ' + fmtX(tables()[2]) + ', three stable matchings with one first choice pay ' + fmtX(tables()[8]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  clearBoard();
  paint();
  root.append(
    h('section', { class: 'game stablematch' },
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
