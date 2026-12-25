// Compass Pick: pick one of eight directions, then a needle lands on one of the eight. An exact hit pays 4x, one step away 1.2x, two steps 0.64x,
// three or four steps lose. The circle looks the same from every direction, so every pick has the same return, 96.0000% (exact,
// tools/simulate-compasspick.mjs). Shared with the player-favored Boost (js/games/compasspick-boost.js). With reduced motion the needle does not turn.
import { h, fmt, sleepHere, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { owedRound } from './owed.js';
import { isQuietWin, quietLine } from './playmode.js';
import { SECTORS, NAMES, SHORT, PAYS, WILD_PAYS, steps, returnFor } from './compasspick-math.js';

const CHIPS = [100, 500, 1000, 5000];
const PICK_KEY = 'freeplay.compasspick.pick.v1';
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const STEP_TEXT = ['An exact hit', 'One step away', 'Two steps away', 'Three steps away', 'The opposite side'];

export function mount(root, ctx) {
  return mountCompass(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Compass Pick', pct: 96 });
}

/** Shared by Compass Pick (96%) and its Boost (102%): the same compass and rule, a bigger exact-hit pay. */
export function mountCompass(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const RISK_KEY = 'freeplay.compasspick.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  let pick = 0;
  try { const p = Number(localStorage.getItem(PICK_KEY)); if (Number.isInteger(p) && p >= 0 && p < SECTORS) pick = p; } catch { /* storage blocked: North */ }
  let turns = 0; // whole turns of the needle so far
  const offSpace = onSpace(() => spin());
  const owed = owedRound();

  const dirBtns = NAMES.map((name, i) => h('button', { class: 'cp2-dir', role: 'radio', 'aria-checked': i === pick ? 'true' : 'false', 'aria-label': name, 'data-i': String(i), style: `--a:${i * 45}deg`, onclick: () => choose(i) }, SHORT[i]));
  const needle = h('div', { class: 'cp2-needle', 'aria-hidden': 'true' }, h('i'));
  const compass = h('div', { class: 'cp2-compass', role: 'radiogroup', 'aria-label': 'Pick a direction' }, dirBtns, needle, h('div', { class: 'cp2-hub', 'aria-hidden': 'true' }));
  const message = h('div', { class: 'dice-message', text: `Pick a direction, set your stake, then spin. You picked ${NAMES[pick]}.` });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const spinBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => spin() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'cp2-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'cp2-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(i) {
    if (busy) return;
    pick = i;
    try { localStorage.setItem(PICK_KEY, String(i)); } catch { /* not remembered */ }
    dirBtns.forEach((b, k) => { b.setAttribute('aria-checked', k === i ? 'true' : 'false'); b.classList.remove('hit', 'near'); });
    sfx('chip');
    message.className = 'dice-message';
    message.textContent = `You picked ${NAMES[i]}. Set your stake, then spin.`;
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
    spinBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
    riskBtns.forEach((b) => (b.disabled = busy));
    dirBtns.forEach((b) => (b.disabled = busy));
  }

  async function spin() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const mine = pick;
    paint();
    dirBtns.forEach((b) => b.classList.remove('hit', 'near'));
    message.className = 'dice-message';
    message.textContent = 'Spinning…';
    const landed = randInt(SECTORS);
    const pays = tables();
    const ret = returnFor(stake, mine, landed, pays);
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); }); // drawn: leaving before the reveal ends still settles it
    const extra = reducedMotion() ? 0 : 3;
    turns += extra;
    const dur = reducedMotion() ? 0 : store.turboOn() ? 1.3 : 2.5;
    needle.style.transition = dur ? `transform ${dur}s cubic-bezier(0.15, 0.7, 0.2, 1)` : 'none';
    needle.style.transform = `rotate(${landed * 45 + turns * 360}deg)`;
    if (dur) sfx('spin');
    await sleepHere(dur ? dur * 1000 + 100 : 0, () => !dead);
    if (dead) return;
    const d = steps(mine, landed);
    owed.pay();
    dirBtns[landed].classList.add('hit');
    if (landed !== mine) dirBtns[mine].classList.add('near');
    compass.dataset.landed = String(landed);
    compass.dataset.steps = String(d);
    const line = `The needle landed on ${NAMES[landed]}. ${STEP_TEXT[d]} from ${NAMES[mine]}`;
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. Not this time.`;
    } else if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pays[d] === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pays[d])}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pays[d] === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pays[d])}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(d === 0 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! Pays ${fmtX(pays[d])}. You win ${fmt(ret - stake)}.`;
      coinShower(d === 0 ? 90 : 50);
      if (d === 0) winBanner('BULLSEYE', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const chance = ['1 in 8', '2 in 8', '2 in 8', '2 in 8', '1 in 8'];
    const rows = calmPays.map((p, k) => h('tr', {}, h('td', { text: k === 0 ? 'Exact hit' : k === 4 ? '4 steps (opposite)' : `${k} step${k > 1 ? 's' : ''} away` }), h('td', { text: p ? fmtX(p) : 'loses' }), h('td', { text: wildPays[k] ? fmtX(wildPays[k]) : 'loses' }), h('td', { text: chance[k] })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Pick one of the eight directions. The needle lands on each direction equally often (1 in 8). The pay depends on how many steps around the compass the needle is from your pick, as a multiple of your stake with the stake back inside it.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Needle lands' }), h('th', { text: 'Calm pays' }), h('th', { text: 'Wild pays' }), h('th', { text: 'Chance' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'The compass looks the same from every direction, so no pick is better than another: each has exactly the same chances and the same return.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact for every pick. Any single session swings far from that.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Pick a direction. ${risk === 'wild' ? 'Wild: an exact hit pays ' + fmtX(tables()[0]) + ', one step away ' + fmtX(tables()[1]) + ', anything further pays nothing.' : 'Calm: an exact hit pays ' + fmtX(tables()[0]) + ', one step away ' + fmtX(tables()[1]) + ', two steps ' + fmtX(tables()[2]) + '.'} A ${pct}% return either way; Space spins.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game compasspick' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: `${pct}% return` }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      compass,
      message,
      riskRow,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), spinBtn)),
      hintEl,
    ),
  );
  return { unmount() { dead = true; offSpace(); owed.close(); } };
}
