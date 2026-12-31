// Blackjack: 6 decks, dealer stands on all 17s, blackjack pays 3:2, double on any two cards.
// (No split, insurance or surrender yet.)
import { h, fmt, sleepHere, toast, CURRENCY, onSpace } from '../ui.js';
import { coinShower, resultGlow, spinning } from '../fx.js';
import { sfx } from '../audio.js';
import { createBlackjackScene } from '../bj3d.js';
import { webglAvailable } from '../three-kit.js';
import { shuffle } from '../rng.js';
import { MIN_BET } from '../store.js';
import { BASE_NATURAL_PAY } from './blackjack-rules.js';
import { owedRound } from './owed.js';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const CHIPS = [100, 500, 1000, 5000];
const TEN = new Set(['10', 'J', 'Q', 'K']);

const newShoe = () => {
  const shoe = [];
  for (let d = 0; d < 6; d++) for (const suit of SUITS) for (const r of RANKS) shoe.push({ r, suit });
  return shuffle(shoe);
};

function score(hand) {
  let total = 0;
  let aces = 0;
  for (const c of hand) {
    if (c.r === 'A') {
      aces++;
      total += 11;
    } else total += TEN.has(c.r) ? 10 : Number(c.r);
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces--;
  }
  return { total, soft: aces > 0 };
}
const isBJ = (hand) => hand.length === 2 && score(hand).total === 21;

function cardEl(card, faceDown) {
  const red = card.suit === '♥' || card.suit === '♦';
  return h(
    'div',
    { class: 'card deal' + (red ? ' red' : '') + (faceDown ? ' down' : '') },
    h('div', { class: 'card-inner' }, h('div', { class: 'face' }, h('span', { class: 'rk', text: card.r }), h('span', { class: 'st', text: card.suit }), h('span', { class: 'ctr', text: card.suit })), h('div', { class: 'back' })),
  );
}

const BASE_NOTE = 'A win pays 1 to 1, a blackjack 3 to 2 · Dealer stands on all 17s · Double on any two cards · No split yet · Each hand is dealt from a fresh six-deck shoe. Played to the suggested chart, the return is 99.10% on average.';

export function mount(root, ctx) {
  return mountBlackjack(root, ctx, { natural: BASE_NATURAL_PAY, title: 'Blackjack', subtitle: '6 decks · pays 3:2', note: BASE_NOTE });
}

/** The table for Blackjack (naturals pay 3 to 2) and Blackjack Boost (naturals pay more). Each hand is dealt from a fresh shoe. */
export function mountBlackjack(root, ctx, { natural, title, subtitle, note }) {
  const { store } = ctx;
  const naturalText = natural === BASE_NATURAL_PAY ? '3 to 2' : `${natural.toFixed(2)} to 1`;
  const owed = owedRound(); // what the hand on the table still owes (js/games/owed.js)
  let open = false; // a stake is on the table and not paid yet
  let shoe = newShoe();
  let player = [];
  let dealer = [];
  let holeEl = null;
  let holeHidden = false;
  let phase = 'bet'; // bet | deal | play | dealer
  let busy = false;
  let bet = 500;
  let baseBet = 500;
  let wager = 0;

  const dealerCards = h('div', { class: 'cards' });
  const playerCards = h('div', { class: 'cards' });
  const dealerTotal = h('span', { class: 'total' });
  const playerTotal = h('span', { class: 'total' });
  const message = h('div', { class: 'bj-message', text: 'Place your bet' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });

  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
  const clearBtn = h('button', { class: 'btn btn-ghost', text: 'Clear', onclick: () => setBet(0) });
  const hitBtn = h('button', { class: 'btn btn-primary big', text: 'Hit', onclick: () => (open ? hit() : nextHand()) });
  const standBtn = h('button', { class: 'btn btn-ghost big', text: 'Stand', onclick: () => (open ? stand() : nextHand()) });
  const doubleBtn = h('button', { class: 'btn btn-ghost big', text: 'Double', onclick: () => (open ? doubleDown() : nextHand()) });

  const betPanel = h(
    'div',
    { class: 'bj-panel' },
    h('div', { class: 'chips', role: 'group', 'aria-label': 'Bet chips' /* UI-W403-2 (cross-lane, one line): the row is named */ }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), /* UI-W392-3 (cross-lane, one line): name the amount, as roulette does */ text: CURRENCY + v / 100, onclick: () => {
      sfx('chip');
      setBet(bet + v);
    } }))),
    h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'BET' }), betEl, clearBtn, dealBtn),
  );
  const playPanel = h('div', { class: 'bj-panel' }, h('div', { class: 'bet-line' }, hitBtn, standBtn, doubleBtn));

  function setBet(v) {
    if (phase !== 'bet' || busy) return;
    const balance = store.getState().balance;
    bet = Math.max(0, Math.min(v, Math.floor(balance / 100) * 100));
    scene?.setBet(bet);
    betEl.textContent = fmt(bet);
    showControls();
  }

  function showControls() {
    betPanel.hidden = phase !== 'bet';
    playPanel.hidden = !(phase === 'play' || phase === 'dealer' || phase === 'deal');
    dealBtn.disabled = busy || bet < MIN_BET;
    clearBtn.disabled = busy || bet === 0;
    const canAct = phase === 'play' && !busy;
    hitBtn.disabled = !canAct;
    standBtn.disabled = !canAct;
    doubleBtn.disabled = !canAct || player.length !== 2 || store.getState().balance < wager;
  }

  function updateTotals() {
    const p = score(player);
    playerTotal.textContent = player.length ? String(p.total) + (p.soft && p.total < 21 ? ' (soft)' : '') : '';
    if (!dealer.length) dealerTotal.textContent = '';
    else dealerTotal.textContent = holeHidden ? String(score([dealer[0]]).total) : String(score(dealer).total);
  }

  function say(text, kind = '') {
    message.textContent = text;
    message.className = 'bj-message ' + kind;
  }

  const draw = () => {
    if (shoe.length < 20) shoe = newShoe();
    return shoe.pop();
  };

  // How a hand ends from its cards and the stake on it: [what comes back, what the table says, win, lose or push].
  function judge(pHand, dHand, stake) {
    const p = score(pHand).total;
    const d = score(dHand).total;
    const pbj = isBJ(pHand);
    const dbj = isBJ(dHand);
    if (p > 21) return [0, 'Bust. Dealer wins.', 'lose'];
    if (pbj && !dbj) return [stake * (1 + natural), `Blackjack! Pays ${naturalText}.`, 'win'];
    if (dbj && !pbj) return [0, 'Dealer has blackjack.', 'lose'];
    if (pbj && dbj) return [stake, 'Two blackjacks. Push.', 'push'];
    if (d > 21) return [stake * 2, 'Dealer busts. You win!', 'win'];
    if (p > d) return [stake * 2, 'You win!', 'win'];
    if (p < d) return [0, 'Dealer wins.', 'lose'];
    return [stake, 'Push. Bet returned.', 'push'];
  }

  // What standing now returns: the dealer plays on from the `left` cards still in the shoe, read here without dealing them.
  function standReturn(pHand, dHand, left, stake) {
    const d = dHand.slice();
    if (score(pHand).total <= 21 && !isBJ(pHand) && !isBJ(d)) while (score(d).total < 17) d.push(shoe[--left]);
    return judge(pHand, d, stake)[0];
  }

  // Owed while a hand is on: what standing right now pays, so leaving the table plays the hand out that way.
  function owe(ret) {
    open = true;
    owed.set(() => {
      open = false;
      if (ret > 0) store.payout(ret);
      store.finishRound();
    });
  }

  // A page brought back from the browser's cache can show a hand that leaving it already paid: that hand takes no more moves.
  function nextHand() {
    phase = 'bet';
    busy = false;
    say('That hand was played out when you left.');
    setBet(baseBet);
  }

  async function addCard(hand, container, faceDown = false) {
    const c = draw();
    hand.push(c);
    if (scene) {
      await scene.deal(hand === player ? 'player' : 'dealer', c, faceDown);
      updateTotals();
      return null;
    }
    const el = cardEl(c, faceDown);
    container.append(el);
    sfx('card');
    updateTotals();
    await sleepHere(380, () => alive);
    return el;
  }

  async function reveal() {
    if (scene) await scene.flipHole();
    holeHidden = false;
    holeEl?.classList.remove('down');
    updateTotals();
    await sleepHere(scene ? 120 : 520, () => alive);
  }

  async function deal() {
    if (phase !== 'bet' || busy) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough crypto tokens for that bet.');
    busy = true;
    baseBet = wager = bet;
    phase = 'deal';
    player = [];
    dealer = [];
    scene?.clearHands();
    playerCards.replaceChildren();
    dealerCards.replaceChildren();
    say('Dealing…');
    showControls();
    shoe = newShoe(); // a fresh six-deck shoe for every hand, so the return does not depend on the cards left
    const n = shoe.length; // the deal is already fixed in the shoe (player, dealer, player, dealer): leaving now stands on it
    owe(standReturn([shoe[n - 1], shoe[n - 3]], [shoe[n - 2], shoe[n - 4]], n - 4, wager));
    await addCard(player, playerCards); if (!alive) return;
    await addCard(dealer, dealerCards); if (!alive) return;
    await addCard(player, playerCards); if (!alive) return;
    holeHidden = true;
    holeEl = await addCard(dealer, dealerCards, true); if (!alive) return;
    holeHidden = true;
    updateTotals();
    const up = dealer[0];
    const peek = up.r === 'A' || TEN.has(up.r);
    if (peek) await scene?.peekHole?.(); // the dealer checks the hole card under an ace or a ten (art lane, cross-lane, one line)
    if (isBJ(player) || (peek && isBJ(dealer))) {
      await settle();
      return;
    }
    phase = 'play';
    busy = false;
    say('Hit, stand or double?');
    showControls();
  }

  async function hit() {
    if (phase !== 'play' || busy) return;
    busy = true;
    showControls();
    owe(standReturn([...player, shoe[shoe.length - 1]], dealer, shoe.length - 1, wager)); // the card this hit draws, then a stand
    await addCard(player, playerCards);
    if (!alive) return;
    const t = score(player).total;
    if (t > 21) return settle();
    if (t === 21) return stand();
    busy = false;
    showControls();
  }

  async function stand() {
    if (phase !== 'play' && phase !== 'deal') return;
    busy = true;
    phase = 'dealer';
    say('Dealer plays…');
    showControls();
    await reveal();
    while (alive && score(dealer).total < 17) await addCard(dealer, dealerCards);
    if (!alive) return;
    return settle();
  }

  async function doubleDown() {
    if (phase !== 'play' || busy || player.length !== 2) return;
    if (!store.placeBet(wager)) return toast('Not enough crypto tokens to double.');
    wager *= 2;
    owe(standReturn([...player, shoe[shoe.length - 1]], dealer, shoe.length - 1, wager)); // both stakes ride on the one card
    scene?.doubleBet?.(); // a second stack beside the bet on the rendered table (art lane, cross-lane, one line)
    busy = true;
    showControls();
    await addCard(player, playerCards);
    if (!alive) return;
    if (score(player).total > 21) return settle();
    return stand();
  }

  async function settle() {
    if (holeHidden) await reveal();
    if (!alive) return;
    const pbj = isBJ(player);
    const [ret, text, kind] = judge(player, dealer, wager);
    owed.pay(); // the sum owed is this hand's: the same cards, judged the same way
    resultGlow(root, ret, wager);
    sfx(kind === 'win' ? (pbj ? 'blackjack' : 'win') : kind === 'lose' ? 'lose' : 'push'); // a natural and a push have their own sounds (art lane, 2026-12-14)
    if (kind === 'win') scene?.celebrate(pbj); // a natural also gets the glint across its two cards
    const profit = ret - wager;
    say(kind === 'win' ? `${text}  +${fmt(profit)}` : text, kind);
    if (pbj && kind === 'win') {
      coinShower(70); // a natural pays 1.5:1: the banner is for returns of ten times the stake or more only
    }
    if (scene) await scene.resolveBet(kind === 'win' ? (pbj ? 'bj' : 'win') : kind);
    phase = 'bet';
    busy = false;
    bet = Math.min(baseBet, Math.floor(store.getState().balance / 100) * 100);
    scene?.setBet(bet);
    betEl.textContent = fmt(bet);
    showControls();
  }

  const table = h(
    'div',
    { class: 'felt' },
    h('div', { class: 'hand hand-dealer' }, h('div', { class: 'hand-label' }, 'Dealer ', dealerTotal), dealerCards),
    message,
    h('div', { class: 'hand hand-player' }, h('div', { class: 'hand-label' }, 'You ', playerTotal), playerCards),
  );

  const sceneHost = h('div', { class: 'bj3d' });
  table.prepend(sceneHost);
  let scene = null;
  let alive = true;
  if (webglAvailable()) {
    createBlackjackScene(sceneHost, { variant: natural === BASE_NATURAL_PAY ? 'base' : 'boost' })
      .then((sc) => {
        if (!alive) return sc.dispose();
        scene = sc;
        table.classList.add('is3d');
        if (bet) sc.setBet(bet);
      })
      .catch((err) => console.error('3D table failed', err));
  }
  root.append(
    h(
      'section',
      { class: 'game blackjack' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      table,
      betPanel,
      playPanel,
      h('p', { class: 'hint', text: `${note} Space deals.` }),
    ),
  );
  showControls();
  // Space deals, as it does everywhere else on the floor; it never hits, stands or doubles
  const offSpace = onSpace(() => { if (phase === 'bet') deal(); });

  return {
    unmount() {
      offSpace();
      alive = false;
      owed.close(); // a hand still on the table is stood and paid
      scene?.dispose();
    },
  };
}
