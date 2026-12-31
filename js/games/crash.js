// Crash: a multiplier climbs from 1.00×. Cash out before it crashes to keep your stake times the multiplier.
//
// The crash point is drawn up front from the crypto RNG so that the chance of the multiplier reaching x is exactly
// 96% / x for every x of 1.00× or more. Cashing out at x therefore returns 96% of the stake on average, whatever
// target you pick. A crash point under 1.00× (about 4% of rounds) is a bust.
// The climb is just the display: the outcome is fixed the moment the round starts, and it is never affected by timing.
import { h, s, fmt, fmtSigned, toast, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow, spinning } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { RTP, drawCrashPoint } from './crash-math.js';

const CHIPS = [100, 500, 1000, 5000];
const AUTO_CHOICES = [0, 1.5, 2, 5, 10];
const GROWTH = 0.3; // multiplier = e^(GROWTH × seconds): 2× in about 2.3 s, 100× in about 15 s
const MILESTONES = [2, 5, 10, 25, 50, 100]; // the multipliers a flight ticks at
const MAX_SECONDS = 60;

/** Multiplier after t seconds of climb (not yet capped). */
export const multiplierAt = (t) => Math.floor(Math.exp(GROWTH * t) * 100) / 100;
/** Seconds until the climb reaches m. */
export const secondsTo = (m) => Math.log(m) / GROWTH;

const fmtX = (m) => m.toFixed(2) + '×';

function buildGraph() {
  const svg = s('svg', { class: 'crash-graph', viewBox: '0 0 300 160', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const grid = s('path', { class: 'grid', d: 'M0 40H300M0 80H300M0 120H300M75 0V160M150 0V160M225 0V160', fill: 'none' });
  const area = s('path', { class: 'area', d: 'M0 160L0 160' });
  const line = s('path', { class: 'line', d: 'M0 160', fill: 'none' });
  svg.append(grid, area, line);
  return { svg, area, line };
}

const BASE_NOTE = 'Each crash point is drawn before the climb starts, so timing cannot change it. The chance of reaching x is 96% divided by x, so the return is 96% on average however you cash out.';

export function mount(root, ctx) {
  return mountCrash(root, ctx, { rtp: RTP, title: 'Crash', subtitle: 'Cash out before it crashes · 96% return', note: BASE_NOTE });
}

/** The climb, the bet and the cash out, shared by Crash (96%) and Crash Boost (102%). The crash points are drawn for rtp. */
export function mountCrash(root, ctx, { rtp, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let auto = 0; // 0 = manual
  let round = null; // { stake, crash, startedAt, cashedAt, cashMult, raf }
  let alive = true;

  const offSpace = onSpace(() => (round ? cashOut('manual') : start()));
  const graph = buildGraph();
  const multEl = h('div', { class: 'crash-mult', text: '1.00×', 'aria-live': 'polite' });
  const message = h('div', { class: 'crash-message', text: 'Place a bet, then start the climb.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const profitEl = h('strong', { class: 'crash-profit', text: fmt(0) });
  const historyEl = h('div', { class: 'crash-history' });
  const history = [];

  const startBtn = h('button', { class: 'btn btn-primary big', text: 'Bet', onclick: () => start() });
  const cashBtn = h('button', { class: 'btn btn-primary big crash-cash', text: 'Cash out', onclick: () => cashOut('manual') });
  cashBtn.hidden = true;
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });

  const autoBtns = AUTO_CHOICES.map((v) =>
    h('button', {
      class: 'crash-auto',
      'aria-pressed': String(v === auto),
      text: v ? v.toFixed(v % 1 ? 1 : 0) + '×' : 'Off',
      onclick: () => setAuto(v),
    }),
  );
  const autoRow = h('div', { class: 'crash-autos' }, h('span', { class: 'label', text: 'AUTO CASH OUT' }), autoBtns);

  const chipRow = h(
    'div',
    { class: 'chips' },
    CHIPS.map((v) =>
      h('button', {
        class: 'chip c' + v,
        'aria-label': 'Add ' + fmt(v),
        text: CURRENCY + v / 100,
        onclick: () => {
          sfx('chip');
          setBet(bet + v);
        },
      }),
    ),
  );

  function setAuto(v) {
    if (round) return;
    auto = v;
    autoBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(AUTO_CHOICES[i] === v)));
  }

  function setBet(v) {
    if (round) return;
    const balance = store.getState().balance;
    bet = Math.max(0, Math.min(v, Math.floor(balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paintButtons();
  }

  function paintButtons() {
    const idle = !round;
    startBtn.hidden = !idle;
    cashBtn.hidden = idle;
    startBtn.disabled = !idle || bet < MIN_BET;
    clearBtn.disabled = !idle || bet === 0;
    halfBtn.disabled = !idle || bet < MIN_BET * 2;
    dblBtn.disabled = !idle || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = !idle));
    autoBtns.forEach((b) => (b.disabled = !idle));
  }

  /** The multiplier the climb has reached now, before any crash check. */
  const climbMult = () => multiplierAt((performance.now() - round.startedAt) / 1000);

  function drawGraph(m) {
    const t = Math.min(MAX_SECONDS, (performance.now() - round.startedAt) / 1000);
    const pts = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const tt = (t * i) / steps;
      const x = (tt / Math.max(t, 1)) * 300;
      const y = 160 - Math.min(150, (Math.log(Math.max(1, multiplierAt(tt))) / Math.log(Math.max(2, m))) * 140);
      pts.push([x, y]);
    }
    const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');
    graph.line.setAttribute('d', d);
    graph.area.setAttribute('d', d + 'L300 160L0 160Z');
  }

  function resetGraph() {
    graph.line.setAttribute('d', 'M0 160');
    graph.area.setAttribute('d', 'M0 160L0 160');
    graph.svg.classList.remove('crashed', 'won');
  }

  function start() {
    if (round) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');

    const crash = drawCrashPoint(randInt(1e9) / 1e9, rtp);
    round = { stake: bet, crash, startedAt: performance.now(), cashedAt: null, cashMult: 0, passed: 0, raf: 0 };
    multEl.classList.remove('crashed', 'won');
    multEl.textContent = '1.00×';
    resetGraph();
    message.className = 'crash-message';
    message.textContent = auto ? `Auto cash out at ${auto}×` : 'Climbing… cash out any time.';
    // UI-V8-1 (cross-lane change for the games lane): the multiplier is written every frame while it climbs. aria-busy holds those back; settle() releases them, so the result is read once.
    multEl.setAttribute('aria-busy', 'true');
    sfx('click');
    sfx('rocket', 1800); // a short rising whoosh as the rocket leaves (art lane, 2026-12-14)
    paintButtons();
    tick();
  }

  function tick() {
    if (!round) return;
    const m = climbMult();
    // An auto cash out pays exactly its target. It is valid whenever the crash point is at or above that target, so it is tested
    // before the crash: a tie wins, and so does a target passed during a slow frame.
    if (autoPassed(m)) return cashOut('auto');
    if (m >= round.crash) return crashNow();
    multEl.textContent = fmtX(m);
    profitEl.textContent = '+' + fmt(Math.floor(round.stake * m) - round.stake);
    drawGraph(Math.max(m, 2));
    // a soft tick when the multiplier passes a milestone, one for however many a slow frame jumps (sound only, so it is fine with reduced motion)
    const passed = MILESTONES.filter((x) => m >= x).length;
    if (passed > round.passed) { round.passed = passed; sfx('tick'); }
    round.raf = requestAnimationFrame(tick);
  }

  const autoPassed = (m) => auto > 0 && round.crash >= auto && m >= auto;

  /** Settles the round at the player's chosen multiplier, or at the crash point when the player is too late. */
  function cashOut(why) {
    if (!round || round.cashedAt) return;
    const m = climbMult();
    if (autoPassed(m)) why = 'auto'; // the target was reached first, however late this runs
    if (why !== 'auto' && m >= round.crash) return crashNow();
    const paidAt = why === 'auto' ? auto : m;
    round.cashedAt = paidAt;
    cancelAnimationFrame(round.raf);
    settle(paidAt, why);
  }

  function crashNow() {
    if (!round) return;
    cancelAnimationFrame(round.raf);
    const c = round.crash;
    multEl.textContent = fmtX(Math.max(1, c));
    multEl.classList.add('crashed');
    graph.svg.classList.add('crashed');
    settle(null, 'crash');
  }

  function settle(cashMult, why) {
    const { stake, crash } = round;
    const paid = cashMult ? Math.floor(stake * cashMult) : 0;
    round = null;
    multEl.removeAttribute('aria-busy'); // UI-V8-1
    if (paid > 0) store.payout(paid);
    store.finishRound({ auto: why === 'auto' });
    record(crash);
    if (!alive) {
      // Left mid-round (unmount cashes out with 'leave'): the payout and the round stand, but the next screen gets no sound,
      // glow, coin shower or banner, only one toast with the amount.
      if (cashMult) toast(`Cashed out at ${fmtX(cashMult)} as you left: ${fmtSigned(paid - stake)}.`);
      return;
    }
    resultGlow(root, paid, stake);

    if (cashMult) {
      multEl.classList.add('won');
      graph.svg.classList.add('won');
      if (isQuietWin(paid, stake)) {
        sfx('click');
        message.className = 'crash-message';
        message.textContent = `Cashed out at ${fmtX(cashMult)}. ${quietLine(paid, stake)}.`;
      } else {
        sfx('cashout');
        message.className = 'crash-message win';
        message.textContent = `Cashed out at ${fmtX(cashMult)}. You win ${fmt(paid - stake)}!`;
        if (paid >= stake * 10) {
          coinShower(80);
          winBanner('BIG CASH OUT', paid - stake);
        }
      }
      profitEl.textContent = '+' + fmt(paid - stake);
    } else {
      sfx('bust');
      message.className = 'crash-message lose';
      message.textContent = crash === 0 ? 'Busted at 1.00×. The stake is lost.' : `Crashed at ${fmtX(crash)} before you cashed out.`;
      profitEl.textContent = '−' + fmt(stake);
    }
    paintButtons();
    setBet(Math.min(bet, Math.floor(store.getState().balance / 100) * 100));
    // A reality check held during the climb opens now. It hands the focus back to where it was, so that is Bet, not the hidden Cash out.
    if (store.realityDue() && (document.activeElement === cashBtn || document.activeElement === document.body)) startBtn.focus({ preventScroll: true });
    ctx.roundSettled?.();
  }

  function record(crash) {
    history.unshift(crash);
    history.length = Math.min(history.length, 12);
    historyEl.replaceChildren(
      ...history.map((c) => h('span', { class: 'crash-chip ' + (c === 0 || c < 2 ? 'low' : c >= 10 ? 'high' : ''), text: c === 0 ? '1.00×' : fmtX(c) })),
    );
  }

  // Leaving mid-round cashes out at the multiplier on screen, so a live round can never vanish.
  const onHide = () => {
    if (round && !round.cashedAt && document.visibilityState === 'hidden') cashOut('hidden');
  };
  document.addEventListener('visibilitychange', onHide);

  paintButtons();
  root.append(
    h(
      'section',
      { class: 'game crash' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h(
        'div',
        { class: 'crash-screen' },
        h('div', { class: 'crash-view' }, graph.svg, multEl),
        message,
        h('div', { class: 'crash-history-wrap' }, h('span', { class: 'label', text: 'RECENT' }), historyEl),
      ),
      h(
        'div',
        { class: 'bj-panel crash-panel' },
        autoRow,
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), h('span', { class: 'crash-live' }, 'Profit ', profitEl), startBtn, cashBtn),
      ),
      h('p', { class: 'hint', text: note }),
    ),
  );

  return {
    live: () => !!round, // js/main.js holds the reality check while this is true
    unmount() {
      alive = false;
      document.removeEventListener('visibilitychange', onHide);
      offSpace();
      if (round && !round.cashedAt) cashOut('leave');
    },
  };
}
