// Ring Echo: a ring of 12 segments, each with a value. The pointer lands on one and the spin pays that segment's value plus half of each
// neighbor's. Return 96.0000%, exact over the 12 stops (tools/simulate-ringecho.mjs). Shared with the player-favored Boost
// (js/games/ringecho-boost.js), which only raises the big segment. With reduced motion the ring does not turn: the result just lights up.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SEGMENTS, VALUES, WILD_VALUES, multipleAt, returnFor } from './ringecho-math.js';

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });

export function mount(root, ctx) {
  return mountRing(root, ctx, { values: VALUES, wild: WILD_VALUES, title: 'Ring Echo', pct: 96 });
}

/** Shared by Ring Echo (96%) and its Boost (102%): the same ring and rule, a bigger top segment. */
export function mountRing(root, ctx, { values: calmValues, wild: wildValues, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.ringecho.risk.v1';
  let risk = 'calm'; // calm | wild: two rings with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  let values = risk === 'wild' ? wildValues : calmValues;
  let bet = 500;
  let busy = false;
  let dead = false;
  let turns = 0; // full turns so far, so each spin keeps turning the same way
  let at = 0; // the segment under the pointer
  const offSpace = onSpace(() => spin());
  const owed = owedRound();

  const segs = calmValues.map((v, i) => h('div', { class: 'rg-seg', style: `--a:${i * 30}deg`, 'data-i': String(i) }, h('span', { text: v ? fmtX(v) : '·' })));
  const ring = h('div', { class: 'rg-ring', 'aria-hidden': 'true' }, segs);
  const ringLabel = () => 'Ring of 12 segments, clockwise from the top: ' + values.map((v) => (v ? fmtX(v) : 'blank')).join(', ');
  const labelEl = h('span', { class: 'sr-only', text: ringLabel() });
  const stage = h('div', { class: 'rg-stage' }, h('div', { class: 'rg-pointer', 'aria-hidden': 'true', text: '▼' }), ring, h('div', { class: 'rg-hub', 'aria-hidden': 'true' }),
    labelEl);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then spin. A stop pays its segment plus half of each neighbor.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'rg-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'rg-risk', role: 'radiogroup', 'aria-label': 'Ring' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const drawRing = () => {
    segs.forEach((s, i) => { s.firstChild.textContent = values[i] ? fmtX(values[i]) : '·'; s.classList.remove('hit', 'near'); });
    labelEl.textContent = ringLabel();
  };
  function pickRisk(id) {
    if (busy) return;
    risk = id;
    values = risk === 'wild' ? wildValues : calmValues;
    try { localStorage.setItem(RISK_KEY, id); } catch { /* blocked storage: the choice is just not remembered */ }
    riskBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.risk === id ? 'true' : 'false'));
    sfx('chip');
    drawRing();
    hintEl.textContent = hintText();
  }
  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }
  function paint() {
    spinBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    riskBtns.forEach((b) => (b.disabled = busy));
  }
  const light = (i) => {
    segs.forEach((s) => s.classList.remove('hit', 'near'));
    if (i == null) return;
    segs[i].classList.add('hit');
    segs[(i + SEGMENTS - 1) % SEGMENTS].classList.add('near');
    segs[(i + 1) % SEGMENTS].classList.add('near');
  };

  async function spin() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    light(null);
    message.className = 'dice-message';
    message.textContent = 'Spinning…';
    const stop = randInt(SEGMENTS);
    const ret = returnFor(stake, stop, values);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    // turn the ring so segment `stop` ends under the pointer: it sits at stop*30 degrees, so the ring turns by minus that, plus whole turns
    const extra = reducedMotion() ? 0 : 3;
    turns += extra;
    const target = -(stop * 30) - turns * 360;
    ring.style.transition = reducedMotion() ? 'none' : `transform ${store.turboOn() ? 1.4 : 2.6}s cubic-bezier(0.15, 0.7, 0.2, 1)`;
    ring.style.transform = `rotate(${target}deg)`;
    if (!reducedMotion()) sfx('spin');
    await sleepHere(reducedMotion() ? 0 : store.turboOn() ? 1450 : 2650, () => !dead);
    if (dead) return;
    at = stop;
    const mult = multipleAt(stop, values);
    owed.pay();
    light(stop);
    const own = values[stop], left = values[(stop + SEGMENTS - 1) % SEGMENTS], right = values[(stop + 1) % SEGMENTS];
    const side = (v) => (v ? fmtX(v) : 'a blank');
    const how = `${own ? fmtX(own) : 'a blank'} on the stop` + (left || right ? `, half of ${side(left)} and ${side(right)} beside it` : ', nothing beside it');
    if (ret < stake) {
      sfx('stop');
      message.className = 'dice-message lose';
      message.textContent = `Pays ${fmtX(mult)}: ${how}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Pays ${fmtX(mult)}: ${how}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(mult >= 4 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `Pays ${fmtX(mult)}: ${how}. You win ${fmt(ret - stake)}.`;
      coinShower(mult >= 4 ? 90 : 50);
      if (mult >= 4) winBanner('RING ECHO', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const cell = (vals, i) => `${vals[i] ? fmtX(vals[i]) : 'blank'} → ${fmtX(multipleAt(i, vals))}`;
    const rows = calmValues.map((_, i) => h('tr', {}, h('td', { text: String(i + 1) }), h('td', { text: cell(calmValues, i) }), h('td', { text: cell(wildValues, i) })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'The ring has 12 segments, numbered clockwise from the top. The pointer lands on each one equally often (1 in 12). A spin pays the landed segment’s value plus half of each of its two neighbors’ values, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Segment' }), h('th', { text: 'Calm: value → stop pays' }), h('th', { text: 'Wild: value → stop pays' }))), h('tbody', {}, rows)),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over the 12 equally likely stops. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Twelve segments. The pointer's stop pays its value plus half of each neighbor's. ${risk === 'wild' ? 'Wild: two big segments and half the stops blank' : 'Calm: five small segments and one big one'}. A ${pct}% return either way; Space spins.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  if (risk === 'wild') drawRing();
  paint();
  root.append(
    h('section', { class: 'game ringecho' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      stage,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), spinBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
