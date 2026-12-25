// Gear Train: three gears in a row mesh, each with 4, 6, 8, 9, 10 or 12 teeth. A mark sits at the top of each gear. The first gear turns until all three marks are back
// at the top together; the longer that takes, the more it pays (seven bands, 0.1x up to 7.77x for 36 or more turns). Return 96.0000%, exact over all 216 outcomes
// (tools/simulate-geartrain.mjs). Shared with the player-favored Boost (js/games/geartrain-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { TEETH, GEARS, OUTCOMES, BANDS, PAYS, WILD_PAYS, turnsFor, bandOf, returnFor } from './geartrain-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/geartrain.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [41, 57, 37, 43, 18, 12, 8]; // outcomes by band, counted in tools/simulate-geartrain.mjs
const NS = 'http://www.w3.org/2000/svg';
const PITCH = 4.2; // gear radius per tooth, so every gear has the same tooth size and they mesh
const HUES = ['#e3b45e', '#7fd0c4', '#d99ad8'];

const svg = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return el; };
const gearRadius = (n) => n * PITCH;

/** The outline of a gear with n teeth around (0, 0): a ring of n square teeth. */
function gearPath(n) {
  const r = gearRadius(n), ro = r + 6, ri = r - 1;
  const step = (Math.PI * 2) / n;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i * step - Math.PI / 2;
    for (const [da, rr] of [[-0.3, ri], [-0.2, ro], [0.2, ro], [0.3, ri]]) pts.push([Math.cos(a + da * step * 1.6) * rr, Math.sin(a + da * step * 1.6) * rr]);
  }
  return 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + ' Z';
}

export function mount(root, ctx) {
  return mountGears(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Gear Train', pct: 96 });
}

/** Shared by Gear Train (96%) and its Boost (102%): the same gears and rule, a bigger top-band pay. */
export function mountGears(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.geartrain.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  // the three gears sit in a row; centers are set when the teeth are known
  const gearEls = Array.from({ length: GEARS }, (_, i) => {
    const g = svg('g', { class: 'gt-gear empty' });
    const body = svg('g', { class: 'gt-spin' });
    g.append(body);
    return { g, body, i };
  });
  const stage = svg('svg', { class: 'gt-svg', viewBox: '0 0 360 150', role: 'img', 'aria-hidden': 'true' }, []);
  gearEls.forEach((e) => stage.append(e.g));
  const turnsEl = h('div', { class: 'gt-turns', 'aria-hidden': 'true', text: '' });
  const bandsRow = h('div', { class: 'gt-bands', 'aria-hidden': 'true' }, ['1–2', '3–4', '5–6', '8–10', '12–15', '18–20', '36+'].map((t, i) => h('span', { class: 'gt-band', 'data-b': String(i), text: t })));
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'gt-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'gt-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'gt-board', role: 'img', 'aria-label': 'Three gears, not turned yet' }, stage, turnsEl, bandsRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then turn the gears. The longer they take to line up again, the more it pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Spin', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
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

  /** Draw the three gears for these tooth counts and lay them in a row, meshing. Returns each gear's rotation function. */
  function drawGears(teeth) {
    const radii = teeth.map(gearRadius);
    const gap = 2; // the teeth overlap a little, as meshed gears do
    const total = radii.reduce((a, r) => a + 2 * r, 0) + (GEARS - 1) * gap;
    let x = (360 - total) / 2;
    gearEls.forEach((e, i) => {
      const r = radii[i];
      e.g.setAttribute('class', 'gt-gear');
      e.g.setAttribute('data-teeth', String(teeth[i]));
      e.g.setAttribute('transform', `translate(${(x + r).toFixed(1)} 76)`);
      e.body.replaceChildren(
        svg('path', { d: gearPath(teeth[i]), fill: HUES[i], stroke: 'rgba(0,0,0,0.45)', 'stroke-width': '1.2' }),
        svg('circle', { r: (r * 0.55).toFixed(1), fill: 'rgba(20,12,34,0.55)' }),
        svg('circle', { r: (r * 0.14).toFixed(1), fill: '#1b1230' }),
        svg('circle', { cx: '0', cy: (-(r * 0.78)).toFixed(1), r: Math.max(3, r * 0.1).toFixed(1), fill: '#fff', stroke: '#1b1230', 'stroke-width': '1.5' }),
        svg('text', { y: (r * 0.05).toFixed(1), 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'gt-teeth' }),
      );
      e.body.querySelector('text').textContent = String(teeth[i]);
      x += 2 * r + gap;
    });
  }
  /** Rotate gear i by turns of the first gear: t whole turns of gear 0 pass t * teeth[0] teeth. */
  function setAngle(teeth, passed) {
    gearEls.forEach((e, i) => {
      const dir = i % 2 === 0 ? 1 : -1;
      e.body.style.transform = `rotate(${(dir * 360 * passed) / teeth[i]}deg)`;
    });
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
    message.textContent = 'Turning…';
    board.classList.remove('done');
    turnsEl.textContent = '';
    bandsRow.querySelectorAll('.gt-band').forEach((b) => b.classList.remove('on'));
    const teeth = Array.from({ length: GEARS }, () => TEETH[randInt(TEETH.length)]);
    const turns = turnsFor(teeth);
    const band = bandOf(turns);
    const ret = returnFor(stake, teeth, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    drawGears(teeth);
    gearEls.forEach((e) => { e.body.style.transition = 'none'; });
    setAngle(teeth, 0);
    board.setAttribute('aria-label', `Gears with ${teeth.join(', ')} teeth.`);
    sfx('card');
    await sleep(reducedMotion() ? 0 : 260);
    if (dead) return;
    // the first gear turns once per step; the marks come home together on the last step
    if (!reducedMotion()) {
      const budget = store.turboOn() ? 900 : 2200;
      const per = Math.max(35, Math.min(420, Math.floor(budget / turns)));
      gearEls.forEach((e) => { e.body.style.transition = `transform ${per}ms linear`; });
      for (let t = 1; t <= turns; t++) {
        setAngle(teeth, t * teeth[0]);
        turnsEl.textContent = `Turn ${t}`;
        if (per >= 90) sfx('click');
        await sleep(per);
        if (dead) return;
      }
    } else {
      setAngle(teeth, turns * teeth[0]);
    }
    owed.pay();
    turnsEl.textContent = `Home after ${turns} turn${turns === 1 ? '' : 's'}`;
    bandsRow.querySelectorAll('.gt-band').forEach((b) => b.classList.toggle('on', Number(b.dataset.b) === band));
    board.classList.add('done');
    board.dataset.tier = String(band); // not data-band: js/theme.js uses that name
    board.setAttribute('aria-label', `Gears with ${teeth.join(', ')} teeth. The marks are home after ${turns} turns of the first gear.`);
    const pay = tables()[band];
    const line = `${teeth.join(' · ')} teeth: ${turns} turn${turns === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(band === BANDS.length - 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(band === BANDS.length - 1 ? 90 : 50);
      if (band === BANDS.length - 1) winBanner('LONG TRAIN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: BANDS[b].label }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b]} of ${OUTCOMES}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Three gears mesh in a row. Each has 4, 6, 8, 9, 10 or 12 teeth, drawn on its own (all 216 outcomes equally likely, repeats allowed). A mark sits at the top of every gear. The first gear turns until all three marks are back at the top together, which takes the least common multiple of the tooth counts, divided by the first gear’s teeth. The more turns that takes, the more it pays.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Turns of the first gear' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Outcomes' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each spin. Both pay back exactly the same on average; Wild pays nothing for 6 turns or fewer (more than three spins in five) and moves that money to the long trains: 12 to 15 turns pay 2×, 18 to 20 pay 5× and 36 or more 11.77×.' }),
        h('p', { class: 'muted small', text: 'Three gears with the same teeth line up after one turn. Gears with 8, 9 and 10 teeth need 360 teeth to pass, so the 8-tooth first gear makes 45 turns.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES} equally likely outcomes. Any single spin swings far from that, and there is no pattern to follow: each spin is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Three meshed gears. The first turns until every mark is home again. ${risk === 'wild' ? 'Wild: 6 turns or fewer pay nothing, 36 or more pays ' + fmtX(tables()[6]) + '.' : 'Calm: 1 to 2 turns pays ' + fmtX(tables()[0]) + ', 36 or more pays ' + fmtX(tables()[6]) + '.'} A ${pct}% return either way; Space spins.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game geartrain' },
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
