// Six Again: the die is rolled. A six adds to the total and rolls again; any other face adds and ends the roll. Pick whether the
// total reaches 10, or stays under 10. The outcome is decided when the roll starts and shown one die at a time. The chance of
// reaching 10 is 1/12 (tools/simulate-sixagain.mjs), and the picks pay 96% (the closest pay for 'under').
import { h, sleepHere, fmt, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { TARGET, PICKS, MULTIPLES, rollChain, totalOf, returnFor } from './sixagain-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 420;
// Dice are sized inline, because the die styles in css/ belong to the other lanes.
const DIE = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:28px;font-weight:700;border:0;background:#f4f1e8;color:#1b1630;box-shadow:0 6px 14px rgba(0,0,0,.4);';
const SIX = DIE + 'outline:3px solid #e0a92a;outline-offset:2px;background:#fff6c8;';
const BLANK = 'width:58px;height:58px;border-radius:12px;display:grid;place-items:center;font-family:var(--display);font-size:24px;font-weight:700;border:0;background:#2a2740;color:#6a648e;box-shadow:inset 0 0 0 2px #433e66;';
const LABEL = { reach: `Reaches ${TARGET}`, under: `Stays under ${TARGET}` };

/** The base game: each pick pays the closest two-decimal multiple to a 96% return. */
export function mount(root, ctx) {
  return mountSixAgain(root, ctx, {
    multiples: MULTIPLES,
    title: 'Six Again',
    subtitle: `A six rolls again · reach ${TARGET} · 96% return`,
    note: `A die is rolled. A six adds to the total and rolls again; any other face adds and ends the roll. Pick whether the total reaches ${TARGET}, or stays under ${TARGET}. The chance of reaching ${TARGET} is 1 in 12, and it pays exactly 96%. Staying under ${TARGET} pays the closest two-decimal multiple, so it returns 96.25%.`,
  });
}

/** Shared by Six Again (96%) and its player-favored variant: same rolls and rule, different pays and notes. */
export function mountSixAgain(root, ctx, { multiples, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  let pick = null;
  const offSpace = onSpace(() => roll());

  const row = h('div', { class: 'sa-dice', style: 'display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin:14px 0;min-height:58px' }, h('div', { class: 'sa-die', style: BLANK, text: '·', 'aria-label': 'Die' }));
  const totalEl = h('div', { class: 'sa-total muted small', text: 'Total 0' });
  const pickBtns = PICKS.map((k) => h('button', { class: 'btn btn-ghost sa-pick', type: 'button', 'aria-pressed': 'false', 'aria-label': LABEL[k], text: `${LABEL[k]} · returns ${multiples[k]}×`, onclick: () => choose(k) }));
  const message = h('div', { class: 'dice-message', text: 'Pick whether the total reaches 10, set your stake, then roll.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Roll', disabled: true, onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, type: 'button', 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function choose(k) {
    if (busy) return;
    pick = k;
    pickBtns.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(PICKS[i] === k));
      b.classList.toggle('btn-primary', PICKS[i] === k);
    });
    message.className = 'dice-message';
    message.textContent = `${LABEL[k]} chosen. Set your stake, then roll.`;
    paint();
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    rollBtn.disabled = busy || bet < MIN_BET || pick === null;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    pickBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (pick === null) return toast('Pick a side first.');
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    row.replaceChildren();
    totalEl.textContent = 'Total 0';

    // The whole chain is decided now and shown one die at a time: a six rolls again, any other face ends it.
    const rolls = rollChain(randInt);
    let running = 0;
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const ret = returnFor(stake, chosen, rolls, multiples);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    for (const face of rolls) {
      const el = h('div', { class: 'sa-die', style: BLANK, text: '·', 'aria-label': 'Die' });
      row.append(el);
      // one dice-cup effect per throw, not a tick per frame of the count; skipped under reduced motion and Turbo
      if (!reducedMotion() && !store.turboOn()) sfx('dice');
      if (!reducedMotion()) {
        for (let t = 0; t < 2; t++) {
          el.textContent = String(randInt(6) + 1);
          await sleepHere(ROLL_MS / 3, () => !dead);
        }
      }
      el.setAttribute('style', face === 6 ? SIX : DIE);
      el.textContent = String(face);
      running += face;
      totalEl.textContent = `Total ${running}`;
      sfx('flip');
      await sleepHere(ROLL_MS / 2, () => !dead);
    }

    const total = totalOf(rolls);
    const reached = total >= TARGET;
    const won = ret > 0;
    owed.pay();
    const label = `${rolls.join(' · ')} = ${total}`;
    const outcome = reached ? `Reached ${TARGET}` : `Stayed under ${TARGET}`;
    if (!won) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${label}. ${outcome}. Not this time.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${label}. ${outcome}, as you picked. You win ${fmt(ret - stake)}.`;
      coinShower(80);
      if (ret >= 10 * stake) winBanner('SIX AGAIN', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game sixagain' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'sa-picks', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:14px 0' }, pickBtns),
      row,
      totalEl,
      message,
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}
