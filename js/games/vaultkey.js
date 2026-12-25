// Vault Key: a two-step reveal. Pick one of four cards; a lock loses, the key opens the vault, where three doors return
// 1.92×, 3.84× or 5.76× the stake. Return 96.00%, exact over all 288 cases (tools/simulate-vaultkey.mjs).
import { h, fmt, sleepHere, toast, reducedMotion, onSpace } from '../ui.js';
import { coinShower } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { CARDS, DOORS, PRIZES, outcomeMultiple, returnFor } from './vaultkey-math.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
// Cards and doors are sized inline, because the tile styles in css/ belong to the other lanes.
const BASE = 'display:grid;place-items:center;border:0;border-radius:12px;font-weight:700;';
const CARD_HIDDEN = BASE + 'width:68px;height:92px;font-size:26px;background:linear-gradient(160deg,#4a3fa0,#2b2468);color:#f6e7a6;box-shadow:inset 0 0 0 2px #8d7bd6,0 8px 16px rgba(0,0,0,.35);cursor:pointer;';
const CARD_KEY = BASE + 'width:68px;height:92px;font-size:18px;background:#fff3c4;color:#7a5a00;box-shadow:inset 0 0 0 3px #e0b020;cursor:default;';
const CARD_LOCK = BASE + 'width:68px;height:92px;font-size:15px;background:#e9e6f2;color:#4a4470;box-shadow:inset 0 0 0 2px #b8b2d4;cursor:default;';
const DOOR_OFF = BASE + 'width:88px;height:104px;font-size:26px;background:#2a2740;color:#bdb6ea;box-shadow:inset 0 0 0 2px #433e66;cursor:default;opacity:.85;';
const DOOR_ON = BASE + 'width:88px;height:104px;font-size:26px;background:linear-gradient(160deg,#c9962b,#7a5412);color:#fff3c4;box-shadow:inset 0 0 0 3px #f1c85a,0 8px 16px rgba(0,0,0,.35);cursor:pointer;';
const DOOR_SHOWN = BASE + 'width:88px;height:104px;font-size:20px;background:#fff8e6;color:#8a6a10;box-shadow:inset 0 0 0 2px #d9b25a;cursor:default;';

/** The prizes in a random order behind the doors. */
function permute(items) {
  const left = items.slice();
  const out = [];
  while (left.length) out.push(left.splice(randInt(left.length), 1)[0]);
  return out;
}

/** The base game: doors return 1.92×, 3.84× and 5.76×, a 96% return. */
export function mount(root, ctx) {
  return mountVaultKey(root, ctx, {
    prizes: PRIZES,
    title: 'Vault Key',
    subtitle: 'Two steps · 96% return',
    note: 'Step one: pick one of four cards. One hides the key; the other three are locks and lose. Step two: the key opens a vault with three doors that return 1.92, 3.84 or 5.76 times the stake, in a random order. The return is 96.00% on average.',
  });
}

/** Shared by Vault Key (96%) and Vault Key Boost (102%): same cards and doors, different prizes and labels. */
export function mountVaultKey(root, ctx, { prizes, title, subtitle, note }) {
  const { store } = ctx;
  let bet = 500;
  let busy = false;
  let phase = 'idle'; // 'idle' | 'cards' | 'doors'
  let keyAt = 0;
  let layout = [];
  let pick = -1;
  let stake = 0;
  let dead = false;
  const owed = owedRound();
  const owe = (ret) => owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
  const offSpace = onSpace(() => deal());

  const cards = Array.from({ length: CARDS }, (_, i) => h('button', { class: 'vk-card', 'data-face': 'hidden', style: CARD_HIDDEN, 'aria-label': `Card ${i + 1}`, onclick: () => pickCard(i) }, '?'));
  const doors = Array.from({ length: DOORS }, (_, j) => h('button', { class: 'vk-door', 'data-face': 'off', style: DOOR_OFF, 'aria-label': `Door ${j + 1}`, onclick: () => pickDoor(j) }, '?'));
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then deal. One of four cards hides the key to the vault.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', text: '½', 'aria-label': 'Halve bet', onclick: () => setBet(Math.floor(bet / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', text: '2×', 'aria-label': 'Double bet', onclick: () => setBet(bet * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: '₿' + v / 100, onclick: () => { sfx('chip'); setBet(bet + v); } })));

  function setBet(v) {
    if (busy || phase !== 'idle') return;
    bet = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    betEl.textContent = fmt(bet);
    paint();
  }

  function paint() {
    const idle = phase === 'idle';
    dealBtn.disabled = busy || !idle || bet < MIN_BET;
    clearBtn.disabled = busy || !idle || bet === 0;
    halfBtn.disabled = busy || !idle || bet < MIN_BET * 2;
    dblBtn.disabled = busy || !idle || bet === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy || !idle));
    cards.forEach((c, i) => (c.disabled = busy || phase !== 'cards' || i === pick));
    doors.forEach((d) => (d.disabled = busy || phase !== 'doors'));
  }

  function deal() {
    if (busy || phase !== 'idle') return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    stake = bet;
    keyAt = randInt(CARDS);
    layout = permute(prizes);
    pick = -1;
    phase = 'cards';
    owe(stake); // nothing is turned yet: leaving gives the stake back
    cards.forEach((c) => { c.textContent = '?'; c.setAttribute('style', CARD_HIDDEN); c.dataset.face = 'hidden'; });
    doors.forEach((d) => { d.textContent = '?'; d.setAttribute('style', DOOR_OFF); d.dataset.face = 'off'; });
    message.className = 'dice-message';
    message.textContent = 'Pick a card. One of the four hides the key.';
    paint();
  }

  /** Settle the round at a returned multiple (0 for a lock). */
  function settle(multiple, text) {
    const ret = returnFor(stake, multiple);
    owed.pay();
    if (ret === 0) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${text} Not this time.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${text} ${quietLine(ret, stake)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `${text} You win ${fmt(ret - stake)}.`;
      coinShower(multiple >= 5 ? 60 : 30);
    }
    phase = 'idle';
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  async function pickCard(i) {
    if (busy || phase !== 'cards' || i === pick) return;
    busy = true;
    pick = i;
    const found = i === keyAt;
    // with the key found, leaving opens the first door: the doors are shuffled, so it is as good as any
    owe(returnFor(stake, outcomeMultiple(keyAt, i, layout, 0)));
    cards[i].textContent = found ? 'KEY' : 'LOCK';
    cards[i].setAttribute('style', found ? CARD_KEY : CARD_LOCK);
    cards[i].dataset.face = found ? 'key' : 'lock'; // css/vaultskin.css draws the card and the vault by this
    sfx('flip');
    if (!reducedMotion()) await sleepHere(250, () => !dead);
    if (dead) return;
    if (!found) {
      // Show where the key was, then settle the loss.
      cards[keyAt].textContent = 'KEY';
      cards[keyAt].setAttribute('style', CARD_KEY + 'opacity:.6;');
      cards[keyAt].dataset.face = 'key';
      settle(0, 'A lock.');
      return;
    }
    phase = 'doors';
    busy = false;
    doors.forEach((d) => { d.setAttribute('style', DOOR_ON); d.dataset.face = 'on'; });
    message.className = 'dice-message win';
    message.textContent = 'The key! Pick a vault door.';
    paint();
  }

  async function pickDoor(j) {
    if (busy || phase !== 'doors') return;
    busy = true;
    const multiple = outcomeMultiple(keyAt, pick, layout, j);
    owe(returnFor(stake, multiple));
    sfx('flip');
    layout.forEach((m, k) => {
      doors[k].textContent = `${m}×`;
      doors[k].setAttribute('style', DOOR_SHOWN + (k === j ? 'box-shadow:inset 0 0 0 3px #e0b020;' : 'opacity:.6;'));
      doors[k].dataset.face = k === j ? 'open' : 'shown';
    });
    if (!reducedMotion()) await sleepHere(250, () => !dead);
    if (dead) return;
    settle(multiple, `Door ${j + 1} returns ${layout[j]}×.`);
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game vaultkey' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h(
        'div',
        { class: 'vk-stage' },
        h('div', { class: 'vk-cards', style: 'display:flex;gap:10px;justify-content:center;margin:0' }, cards),
        h('div', { class: 'vk-doors', style: 'display:flex;gap:10px;justify-content:center;margin:0' }, doors),
      ),
      message,
      h('div', { class: 'ck-pays' }, prizes.map((p) => h('span', { class: 'ck-pay', text: `Door · ${p}×` })), h('span', { class: 'ck-pay', text: 'Lock · lose' })),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), dealBtn)),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      owed.close();
    },
  };
}
