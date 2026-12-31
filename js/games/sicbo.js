// Sic Bo: three dice, one bet per roll. Small (4 to 10), Big (11 to 17) or a single number. The rules are in sicbo-rules.js
// and the odds are checked in tools/simulate-sicbo.mjs: Small and Big return 97.22%, a single number 92.13%.
// The dice are rolled first, then shown in turn.
import { h, sleepHere, fmt, toast, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { multiplier, describeRoll, BASE_PAYS } from './sicbo-rules.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const ROLL_MS = 420;
const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const BET_LABEL = { small: 'Small 4–10', big: 'Big 11–17' };
const betLabel = (b) => BET_LABEL[b] || `Single ${b}`;

function dieEl() {
  const pips = Array.from({ length: 9 }, () => h('i', { class: 'pip' }));
  return { el: h('div', { class: 'craps-die', 'aria-hidden': 'true' }, pips), pips };
}
const showFace = (d, face) => d.pips.forEach((p, i) => p.classList.toggle('on', PIPS[face].includes(i + 1)));

const BASE_NOTE = 'Small is a total of 4 to 10, big is 11 to 17; both pay 1 to 1 and lose on any triple. A single number pays 1 to 1 for each die that shows it (2 to 1 for two, 3 to 1 for three). Small and big return 97.22%; a single number returns 92.13%.';

export function mount(root, ctx) {
  return mountSicBo(root, ctx, { pays: BASE_PAYS, title: 'Sic Bo', subtitle: 'Three dice · small and big 97%', note: BASE_NOTE });
}

/** The table for Sic Bo (pays: BASE_PAYS) and Sic Bo Boost (pays: BOOST_PAYS). */
export function mountSicBo(root, ctx, { pays, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let pick = 'small';
  let busy = false;
  let dead = false;
  const owed = owedRound(); // what a round in flight still owes (js/games/owed.js)
  const offSpace = onSpace(() => roll());

  const dice = [dieEl(), dieEl(), dieEl()];
  const message = h('div', { class: 'dice-message', text: 'Pick a bet, set your stake, then roll.' });
  const readout = h('div', { class: 'sb-readout', text: '' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const rollBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Roll', onclick: () => roll() });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  const BETS = ['small', 'big', 1, 2, 3, 4, 5, 6];
  const betBtns = BETS.map((b) =>
    h('button', { class: 'sb-bet' + (b === pick ? ' on' : '') + (typeof b === 'number' ? ' num' : ''), type: 'button', 'aria-pressed': String(b === pick), 'data-bet': String(b), onclick: () => choose(b) }, typeof b === 'number' ? h('span', { class: 'sb-num', text: String(b) }) : h('span', { text: BET_LABEL[b] })),
  );

  function choose(b) {
    if (busy) return;
    pick = b;
    betBtns.forEach((btn) => {
      const on = btn.dataset.bet === String(pick);
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }

  function setBet(v) {
    if (busy) return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    rollBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    halfBtn.disabled = busy || bet < MIN_BET * 2;
    dblBtn.disabled = busy || bet === 0;
    betBtns.forEach((b) => (b.disabled = busy));
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy));
  }

  function setDice(d) {
    d.forEach((face, i) => showFace(dice[i], face));
  }

  async function roll() {
    if (busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    const stake = bet;
    const chosen = pick;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Rolling…';
    readout.textContent = '';

    const d = [randInt(6) + 1, randInt(6) + 1, randInt(6) + 1];
    dice.forEach((x) => x.el.classList.add('rolling'));
    sfx('dice');
    // the round is decided: leaving while it plays pays it (js/games/owed.js)
    const m = multiplier(chosen, d, pays);
    const ret = Math.round(stake * m);
    owed.set(() => {
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
    await sleepHere(ROLL_MS, () => !dead);
    dice.forEach((x) => x.el.classList.remove('rolling'));
    setDice(d);
    const r = describeRoll(d);
    readout.textContent = `${d.join(' · ')}  =  ${r.total}${r.triple ? '  ·  triple' : ''}`;
    await sleepHere(260, () => !dead);

    owed.pay();
    const won = ret > stake;
    if (won) {
      sfx('cashout');
      if (ret >= stake * 5) {
        coinShower(60);
        if (ret >= 10 * stake) winBanner('SIC BO', ret - stake);
      }
    } else if (ret === stake) sfx('click');
    else sfx('lose');

    let text;
    if (typeof chosen === 'number') {
      const matches = d.filter((x) => x === chosen).length;
      text = matches
        ? `${matches} ${matches === 1 ? 'die shows' : 'dice show'} ${chosen}. You win ${fmt(ret - stake)}.`
        : `No ${chosen} on the dice. Not this time.`;
    } else if (r.triple) text = `A triple, ${d[0]} ${d[0]} ${d[0]}. ${betLabel(chosen)} loses on a triple.`;
    else if (m > 0) text = `${r.total} is ${r.size}. You win ${fmt(ret - stake)}.`;
    else text = `${r.total} is ${r.size === 'big' ? 'big' : 'small'}, so ${betLabel(chosen).toLowerCase()} loses.`;
    message.className = 'dice-message ' + (won ? 'win' : ret === stake ? '' : 'lose');
    message.textContent = text;
    betBtns.forEach((b) => b.classList.toggle('hit', b.dataset.bet === String(chosen) && won));

    // Unlock the table as soon as the result shows; only the win highlight waits a moment before it clears.
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
    await sleepHere(300, () => !dead);
    betBtns.forEach((b) => b.classList.remove('hit'));
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game sicbo' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'felt sb-felt' }, h('div', { class: 'craps-dice sb-dice' }, dice.map((x) => x.el)), readout, message),
      h('div', { class: 'sb-bets', role: 'group', 'aria-label': 'Bets' }, betBtns),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'STAKE' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), rollBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  choose(pick);
  setDice([1, 1, 1]);
  return {
    unmount() {
      dead = true;
      owed.close();
      offSpace();
    },
  };
}
