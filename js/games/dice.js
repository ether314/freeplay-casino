// Dice Roll: roll 1 to 100, bet that it lands under (or over) a target. Every bet returns 96% on average.
//
// The rule is simple: pick a win chance from 1% to 98%. Under mode wins when the roll is at or below the chance,
// over mode wins when the roll is above 100 minus the chance. Either way the payout is 96 / chance, so the
// return to player is 96% for every chance you can pick. Rolls use the same crypto RNG as the other games.
import { h, s, fmt, sleepHere, toast, reducedMotion, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';

export const RTP = 0.96;
const CHIPS = [100, 500, 1000, 5000];
const MIN_CHANCE = 1;
const MAX_CHANCE = 98;
const ROLL_MS = 900;

/** Payout multiple (stake included) shown on screen for a win chance in whole percent, rounded down to 2 decimals. */
export const multiplierFor = (chance, rtp = RTP) => Math.floor((rtp * 100 * 100) / chance) / 100;
/** Payout in units for a stake: the exact 96 / chance, floored to the unit. Only the final unit is rounded, so the return stays at 96%. */
export const payoutFor = (stake, chance, rtp = RTP) => Math.floor((stake * rtp * 100) / chance);
/** Does roll (1 to 100) win for this mode and chance? */
export const isWin = (mode, chance, roll) => (mode === 'under' ? roll <= chance : roll > 100 - chance);

const fmtMult = (m) => m.toFixed(2) + '×';
const fmtPct = (c) => c + '%';

/** The 1-to-100 track: the winning zone is shaded, the marker lands on the roll. */
function buildTrack() {
  const svg = s('svg', { class: 'dice-track', viewBox: '0 0 100 14', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const zone = s('rect', { class: 'zone', x: 0, y: 0, width: 0, height: 14, rx: 2 });
  const marker = s('rect', { class: 'marker', x: 0, y: -2, width: 1.4, height: 18, rx: 0.7 });
  svg.append(zone, marker);
  return { svg, zone, marker };
}

/** The rendered die: a gilded cube that tumbles while the number counts. Its faces carry a percent sign, not a value, so the number in the window stays the only result. */
function buildCube() {
  const faces = ['front', 'back', 'right', 'left', 'top', 'bottom'].map((f) => h('i', { class: 'dice-cube-face ' + f, text: '%' }));
  return h('div', { class: 'dice-cube', 'aria-hidden': 'true' }, h('div', { class: 'dice-cube-body' }, ...faces));
}

export function mount(root, ctx) {
  const { store } = ctx;
  const rtp = ctx.rtp ?? RTP; // the boosted variant passes its own return
  const offSpace = onSpace(() => roll());
  let mode = 'under';
  let chance = 50;
  let bet = 500;
  let busy = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let alive = true;

  const track = buildTrack();
  const cube = buildCube();
  const rollEl = h('div', { class: 'dice-roll', text: '—' }); // UI-V419-1 (cross-lane change for the games lane): no live region here; the roll is announced once, in the message line ("Rolled 17. You win…"), not twice
  const message = h('div', { class: 'dice-message', text: 'Pick your odds, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet), 'aria-live': 'polite' }); // UI-V9-1: one announcement per bet change
  const multEl = h('strong', { class: 'dice-mult' });
  const profitEl = h('strong', { class: 'dice-profit' });
  const payoutEl = h('strong', { class: 'dice-payout' });
  const chanceEl = h('strong', { class: 'dice-chance' });
  const targetEl = h('span', { class: 'dice-target' });
  const slider = h('input', { type: 'range', min: MIN_CHANCE, max: MAX_CHANCE, step: 1, value: chance, 'aria-label': 'Win chance in percent' });
  const sliderLabel = h('span', { class: 'label', text: 'WIN CHANCE' });

  const underBtn = h('button', { class: 'dice-mode on', 'aria-pressed': 'true', text: 'Roll under', onclick: () => setMode('under') });
  const overBtn = h('button', { class: 'dice-mode', 'aria-pressed': 'false', text: 'Roll over', onclick: () => setMode('over') });

  const rollBtn = h('button', { class: 'btn btn-primary big', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const doubleBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const maxBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });

  const chipRow = h(
    'div',
    { class: 'dice-chips chips' },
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

  function setMode(next) {
    if (busy || next === mode) return;
    mode = next;
    underBtn.classList.toggle('on', mode === 'under');
    overBtn.classList.toggle('on', mode === 'over');
    underBtn.setAttribute('aria-pressed', String(mode === 'under'));
    overBtn.setAttribute('aria-pressed', String(mode === 'over'));
    paint();
  }

  function setBet(v) {
    if (busy) return;
    const balance = store.getState().balance;
    bet = Math.max(0, Math.min(v, Math.floor(balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function setChance(v) {
    chance = Math.max(MIN_CHANCE, Math.min(MAX_CHANCE, Math.round(v)));
    slider.value = chance;
    paint();
  }

  slider.addEventListener('input', () => setChance(Number(slider.value)));

  /** Redraws the odds, the track and the buttons from the current choices. */
  function paint() {
    slider.setAttribute('aria-valuetext', chance + '%'); // UI-V73-1 (cross-lane change for the games lane): a screen reader says "50%", not "50"
    const m = multiplierFor(chance, rtp);
    multEl.textContent = fmtMult(m);
    chanceEl.textContent = fmtPct(chance);
    payoutEl.textContent = fmt(payoutFor(bet, chance, rtp));
    profitEl.textContent = '+' + fmt(payoutFor(bet, chance, rtp) - bet);
    for (const el of [payoutEl, profitEl]) el.style.setProperty('--n', el.textContent.length); // css/dice.css fits a long figure to its box
    targetEl.textContent = mode === 'under' ? `Win if the roll is ${chance} or less` : `Win if the roll is above ${100 - chance}`;
    track.zone.setAttribute('x', mode === 'under' ? 0 : 100 - chance);
    track.zone.setAttribute('width', chance);
    rollBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    doubleBtn.disabled = busy || bet < MIN_BET * 2;
    maxBtn.disabled = busy || bet === 0;
    slider.disabled = busy;
    underBtn.disabled = busy;
    overBtn.disabled = busy;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  /** Puts the marker on roll r (1 to 100). Each roll owns one column of the 100-wide track. */
  function placeMarker(r) {
    track.marker.setAttribute('x', r - 1);
    track.svg.parentElement?.style.setProperty('--roll', r); // css/plaqueskin.css rides a gold pointer to it
  }

  /** Counts the number up through random values, then lands on the real roll. */
  async function animateRoll(target) {
    if (reducedMotion()) {
      rollEl.textContent = String(target);
      placeMarker(target);
      return;
    }
    const steps = 14;
    for (let i = 0; i < steps && alive; i++) {
      const v = i === steps - 1 ? target : randInt(100) + 1;
      rollEl.textContent = String(v);
      placeMarker(v);
      await sleepHere(ROLL_MS / steps, () => alive);
    }
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');

    busy = true;
    const stake = bet;
    paint();
    rollEl.classList.remove('win', 'lose');
    cube.classList.remove('win', 'lose');
    if (!reducedMotion()) cube.classList.add('rolling'); // css/dice.css tumbles the cube for the length of the count
    message.className = 'dice-message';
    message.textContent = 'Rolling…';

    const r = randInt(100) + 1;
    // UI-V3-1 (cross-lane change for the games lane): the rolling number changes about 14 times while it animates, and each change is a polite announcement. aria-busy holds them back, so a screen reader reads the final number once.
    rollEl.setAttribute('aria-busy', 'true');
    // one dice-cup effect per throw, not a tick per frame of the count; skipped under reduced motion and Turbo
    if (!reducedMotion() && !store.turboOn()) sfx('dice');
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const won = isWin(mode, chance, r);
    const ret = won ? payoutFor(stake, chance, rtp) : 0;
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    await animateRoll(r);
    rollEl.removeAttribute('aria-busy');
    cube.classList.remove('rolling');

    owed.pay();
    resultGlow(root, ret, stake);

    rollEl.classList.add(won ? 'win' : 'lose');
    cube.classList.add(won ? 'win' : 'lose');
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `Rolled ${r}. Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `Rolled ${r}. ${quietLine(ret, stake)}.`;
    } else {
      sfx('win');
      message.className = 'dice-message win';
      message.textContent = `Rolled ${r}. You win ${fmt(ret - stake)}!`;
      if (ret >= stake * 10) {
        coinShower(80);
        if (ret >= 10 * stake) winBanner('BIG ROLL', ret - stake);
      }
    }

    busy = false;
    paint();
    await sleepHere(120, () => alive);
  }

  const readout = h(
    'div',
    { class: 'dice-readout' },
    h('div', { class: 'dice-stat' }, h('span', { class: 'label', text: 'MULTIPLIER' }), multEl),
    h('div', { class: 'dice-stat' }, h('span', { class: 'label' }, h('span', { class: 'lbl-wide', text: 'PAYOUT ON WIN' }), h('span', { class: 'lbl-narrow', text: 'PAYOUT' })), payoutEl),
    h('div', { class: 'dice-stat' }, h('span', { class: 'label' }, h('span', { class: 'lbl-wide', text: 'PROFIT ON WIN' }), h('span', { class: 'lbl-narrow', text: 'PROFIT' })), profitEl),
  );

  const table = h(
    'div',
    { class: 'felt dice-felt' },
    h('div', { class: 'dice-screen' }, h('div', { class: 'dice-stage' }, cube, rollEl), h('div', { class: 'dice-track-wrap' }, track.svg, h('div', { class: 'dice-scale' }, h('span', { text: '0' }), h('span', { text: '50' }), h('span', { text: '100' }))), targetEl),
    message,
  );

  root.append(
    h(
      'section',
      { class: 'game dice' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: ctx.title || 'Dice Roll' }), h('span', { class: 'muted small', text: `1 to 100 · ${Math.round(rtp * 100)}% return` })),
      table,
      h(
        'div',
        { class: 'dice-panel' },
        h('div', { class: 'dice-modes' }, underBtn, overBtn),
        h('div', { class: 'dice-slider' }, h('div', { class: 'dice-slider-top' }, sliderLabel, chanceEl), slider),
        readout,
      ),
      h(
        'div',
        { class: 'bj-panel' },
        chipRow,
        h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, doubleBtn, maxBtn, clearBtn), rollBtn),
      ),
      h('p', { class: 'hint', text: `Every roll is random from your browser\u2019s crypto RNG. The payout is ${Math.round(rtp * 100)} divided by the win chance, so the return is ${Math.round(rtp * 100)}% on average whatever you pick.${rtp > 1 ? ' This is a player-favored game: over time the house pays back more than you stake.' : ' Short runs swing a lot. Long runs always return less than you staked.'}` }),
    ),
  );

  paint();

  return {
    unmount() {
      owed.close();
      alive = false;
      offSpace();
    },
  };
}
