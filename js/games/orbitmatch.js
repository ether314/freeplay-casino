// Orbit Match: two rings of six symbols (four kinds). The inner ring turns to its best alignment with the outer one, and the number of matching
// positions there is the score, which pays by a table: 2 matches 0.2x up to 6 matches 104.15x. Return 96.0004%, exact over all 16,777,216 pairs
// of rings (tools/simulate-orbitmatch.mjs). Shared with the player-favored Boost (js/games/orbitmatch-boost.js). With reduced motion the inner ring
// does not turn: it appears already aligned.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SYMBOLS, SLOTS, PAYS, WILD_PAYS, best, returnFor } from './orbitmatch-math.js';

const CHIPS = [100, 500, 1000, 5000];
const GLYPH = ['★', '♛', '◆', '●'];
const WORD = ['star', 'crown', 'gem', 'coin'];
// the rings before the first deal: a fixed sample that shows all four rendered symbols, dimmed until dealt
const IDLE_OUTER = [0, 1, 2, 3, 0, 1];
const IDLE_INNER = [3, 2, 1, 0, 3, 2];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountOrbit(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Orbit Match', pct: 96 });
}

/** Shared by Orbit Match (96%) and its Boost (102%): the same rings and rule, a bigger top pay. */
export function mountOrbit(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.orbitmatch.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  let turns = 0; // whole turns of the inner ring so far, so it keeps turning the same way
  const offSpace = onSpace(() => deal());
  const owed = owedRound();

  const slot = (ring, i) => h('div', { class: `ob-slot ${ring}`, style: `--a:${i * 60}deg`, 'data-i': String(i) }, h('span', { class: 'ob-sym', text: '' }));
  const outerSlots = Array.from({ length: SLOTS }, (_, i) => slot('outer', i));
  const innerSlots = Array.from({ length: SLOTS }, (_, i) => slot('inner', i));
  const innerRing = h('div', { class: 'ob-inner' }, innerSlots);
  const stage = h('div', { class: 'ob-stage idle', role: 'img', 'aria-label': 'Two rings of six symbols, not dealt yet' }, h('div', { class: 'ob-outer' }, outerSlots), innerRing, h('div', { class: 'ob-hub', 'aria-hidden': 'true' }));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. The inner ring turns to its best match.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'ob-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'ob-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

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
  const fill = (slots, ring) => slots.forEach((s, i) => { s.dataset.s = String(ring[i]); s.className = s.className.replace(/ s\d| hit/g, '') + ' s' + ring[i]; s.querySelector('.ob-sym').textContent = GLYPH[ring[i]]; });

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
    stage.classList.remove('done', 'idle');
    const outer = Array.from({ length: SLOTS }, () => randInt(SYMBOLS));
    const inner = Array.from({ length: SLOTS }, () => randInt(SYMBOLS));
    const top = best(outer, inner);
    const pays = tables();
    const ret = returnFor(stake, outer, inner, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    // start from rotation 0, wherever the ring was
    innerRing.style.transition = 'none';
    innerRing.style.setProperty('--tt', '0s');
    innerRing.style.setProperty('--turn', `${-turns * 360}deg`);
    outerSlots.forEach((s) => (s.className = 'ob-slot outer'));
    innerSlots.forEach((s) => (s.className = 'ob-slot inner'));
    fill(outerSlots, outer);
    sfx('card');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 200 : 450, () => !dead);
    if (dead) return;
    fill(innerSlots, inner);
    sfx('card');
    stage.setAttribute('aria-label', `Outer ring ${outer.map((s) => WORD[s]).join(', ')}. Inner ring ${inner.map((s) => WORD[s]).join(', ')}.`);
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 300 : 700, () => !dead);
    if (dead) return;
    // the inner ring turns so inner slot (i + rotation) sits under outer slot i: that is a turn of -rotation sixths, plus whole turns for show
    const extra = reducedMotion() ? 0 : 1;
    turns += extra;
    void innerRing.offsetWidth;
    const dur = reducedMotion() ? 0 : store.turboOn() ? 1.0 : 2.0;
    innerRing.style.transition = dur ? `transform ${dur}s cubic-bezier(0.2, 0.7, 0.2, 1)` : 'none';
    innerRing.style.setProperty('--tt', dur + 's');
    innerRing.style.setProperty('--turn', `${-(top.rotation * 60) - turns * 360}deg`);
    if (!reducedMotion()) sfx('spin');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 1050 : 2050, () => !dead);
    if (dead) return;
    owed.pay();
    top.matches.forEach((i) => {
      outerSlots[i].classList.add('hit');
      innerSlots[(i + top.rotation) % SLOTS].classList.add('hit');
    });
    stage.classList.add('done');
    stage.dataset.score = String(top.score);
    const pay = pays[top.score];
    const line = `${top.score} match${top.score === 1 ? '' : 'es'} at the best turn`;
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. Not enough to pay.`;
    } else if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(top.score >= 5 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(top.score >= 5 ? 90 : 50);
      if (top.score >= 5) winBanner(top.score === 6 ? 'ORBIT LOCK' : 'ORBIT MATCH', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, k) => h('tr', {}, h('td', { text: String(k) }), h('td', { text: p ? fmtX(p) : 'loses' }), h('td', { text: wildPays[k] ? fmtX(wildPays[k]) : 'loses' }), h('td', { text: CHANCE[k] })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Two rings of six slots, each slot one of four symbols (star, crown, gem, coin), every slot drawn on its own. The inner ring turns to the position where the most slots match the outer ring, and that count is your score. The pay is a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Best matches' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Chance' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'The chances are exact, counted over all 16,777,216 pairs of rings. Six matches is 1 pair in 690.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all 16,777,216 equally likely pairs. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Two rings, four symbols. The inner ring turns to its best match with the outer ring. ${risk === 'wild' ? 'Wild: 2 matches or fewer pay nothing, six matches pay ' + fmtX(tables()[6]) + '.' : 'Calm: 2 matches pay ' + fmtX(tables()[2]) + ', six matches ' + fmtX(tables()[6]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  fill(outerSlots, IDLE_OUTER);
  fill(innerSlots, IDLE_INNER);
  root.append(
    h('section', { class: 'game orbitmatch' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      stage,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}

// exact chance of each best score, from the enumeration in tools/simulate-orbitmatch.mjs (counts out of 16,777,216)
const COUNTS = [28884, 637200, 4880736, 7817136, 2958948, 429984, 24328];
const CHANCE = COUNTS.map((c) => (c / 16777216 >= 0.01 ? ((c / 16777216) * 100).toFixed(2) + '%' : ((c / 16777216) * 100).toFixed(3) + '%'));
