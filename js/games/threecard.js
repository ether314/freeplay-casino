// Three Card Poker: an ante, then fold or play (a bet equal to the ante) against the dealer's three cards. The rules and the
// odds are in tcp-rules.js and tools/simulate-tcp.mjs: the return is 97.99% with the suggested play rule (play on Queen-6-4
// or better, otherwise fold) and the ante bonus included. The whole hand is decided first, then shown in turn.
import { h, sleepHere, fmt, toast, onSpace, CURRENCY } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { handName, shouldPlay, anteBonus, settlePlayed, payoutUnits } from './tcp-rules.js';
import { owedRound } from './owed.js';

const CHIPS = [100, 500, 1000, 5000];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const SUITS = ['♠', '♥', '♦', '♣'];
const DEAL_MS = 460;

function cardEl(id, hidden = false, whose = 'Dealer') {
  if (hidden) return h('div', { class: 'tcp-card back', 'aria-label': `${whose} card, face down` }, h('span', { text: '♣♦' }));
  const rank = (id % 13) + 2;
  const suit = SUITS[Math.floor(id / 13)];
  const red = suit === '♥' || suit === '♦';
  return h('div', { class: 'tcp-card flip-in' + (red ? ' red' : '') }, h('span', { class: 'tcp-r', text: RANKS[rank - 2] }), h('span', { class: 'tcp-s', text: suit }));
}

function slots(label) {
  const cards = h('div', { class: 'tcp-cards' }, [0, 1, 2].map(() => h('div', { class: 'tcp-card ghost' })));
  const name = h('span', { class: 'tcp-name', text: '' });
  return { box: h('div', { class: 'tcp-hand' }, h('div', { class: 'tcp-head' }, h('span', { class: 'label', text: label }), name), cards), cards, name };
}

const BASE_NOTE = 'Play a second bet equal to your ante, or fold. The dealer needs Queen high or better; if not, the ante pays 1 to 1. An ante bonus pays on your hand either way: straight flush 5\u00a0to\u00a01, three of a kind 4 to 1, straight 1 to 1. The return is 97.99% when you follow the suggestion.';

export function mount(root, ctx) {
  return mountThreeCard(root, ctx, { pay: 1, title: 'Three Card Poker', subtitle: 'Ante, then play or fold · 98% return', note: BASE_NOTE });
}

/** The table for Three Card Poker (pay 1) and its boost (pay: BOOST_PAY), which pays more on a win. */
export function mountThreeCard(root, ctx, { pay, title, subtitle, note }) {
  const { store } = ctx;
  let ante = 500;
  let phase = 'bet'; // bet | decide | done
  let busy = false;
  let hand = null; // { player: [ids], dealer: [ids] }
  let dead = false;
  const owed = owedRound();
  const owe = (total) => owed.set(() => { if (total > 0) store.payout(total); store.finishRound(); });
  const offSpace = onSpace(() => primary());

  const dealerRow = slots('Dealer');
  const playerRow = slots('You');
  const message = h('div', { class: 'dice-message', text: 'Place an ante, then deal.' });
  const hint = h('p', { class: 'tcp-hint', text: '' });
  const anteEl = h('span', { class: 'bet-amount', text: fmt(ante) });
  const dealBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Deal', onclick: () => deal() });
  const playBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Play', hidden: true, onclick: () => decide(true) });
  const foldBtn = h('button', { class: 'btn btn-ghost big', type: 'button', text: 'Fold', hidden: true, onclick: () => decide(false) });
  const clearBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'Clear', onclick: () => setAnte(0) });
  const halfBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '½', 'aria-label': 'Halve ante', onclick: () => setAnte(Math.floor(ante / 200) * 100) });
  const dblBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: '2×', 'aria-label': 'Double ante', onclick: () => setAnte(ante * 2) });
  const chipRow = h('div', { class: 'chips' }, CHIPS.map((v) => h('button', { class: 'chip c' + v, 'aria-label': 'Add ' + fmt(v), text: CURRENCY + v / 100, onclick: () => { sfx('chip'); setAnte(ante + v); } })));

  function setAnte(v) {
    if (busy || phase !== 'bet') return;
    ante = Math.max(0, Math.min(v, Math.floor(store.getState().balance / 100) * 100));
    anteEl.textContent = fmt(ante);
    paint();
  }

  function paint() {
    dealBtn.hidden = phase !== 'bet';
    dealBtn.disabled = busy || ante < MIN_BET;
    playBtn.hidden = phase !== 'decide';
    foldBtn.hidden = phase !== 'decide';
    playBtn.disabled = busy || store.getState().balance < ante;
    clearBtn.disabled = busy || phase !== 'bet' || ante === 0;
    halfBtn.disabled = busy || phase !== 'bet' || ante < MIN_BET * 2;
    dblBtn.disabled = busy || phase !== 'bet' || ante === 0;
    chipRow.querySelectorAll('button').forEach((b) => (b.disabled = busy || phase !== 'bet'));
  }

  function clearTable() {
    for (const row of [dealerRow, playerRow]) {
      row.cards.replaceChildren(...[0, 1, 2].map(() => h('div', { class: 'tcp-card ghost' })));
      row.name.textContent = '';
    }
    dealerRow.box.classList.remove('win');
    playerRow.box.classList.remove('win');
    hint.textContent = '';
  }

  async function deal() {
    if (busy || phase !== 'bet') return;
    if (!ctx.ensurePlayable()) return;
    if (ante < MIN_BET) return toast('Pick an ante first.');
    if (!store.placeBet(ante)) return toast('Not enough crypto tokens for that ante.');
    busy = true;
    paint();
    clearTable();
    message.className = 'dice-message';
    message.textContent = 'Dealing…';

    // Six distinct cards, drawn from one deck.
    const pool = Array.from({ length: 52 }, (_, i) => i);
    const drawn = [];
    for (let i = 0; i < 6; i++) drawn.push(pool.splice(randInt(pool.length), 1)[0]);
    hand = { player: drawn.slice(0, 3), dealer: drawn.slice(3) };
    owe(ante); // the cards are still face down: leaving now gives the ante back

    for (let i = 0; i < 3; i++) {
      playerRow.cards.children[i].replaceWith(cardEl(0, true, 'Your'));
      sfx('card');
      await sleepHere(DEAL_MS, () => !dead);
      if (dead) return;
      dealerRow.cards.children[i].replaceWith(cardEl(0, true));
      sfx('card');
      await sleepHere(DEAL_MS / 2, () => !dead);
      if (dead) return;
    }
    // your three cards turn over together; from here leaving folds the hand: the ante is lost, the bonus still pays
    hand.player.forEach((id, i) => playerRow.cards.children[i].replaceWith(cardEl(id)));
    sfx('flip');
    owe(Math.round(anteBonus(hand.player) * ante));
    playerRow.name.textContent = handName(hand.player);
    const suggestion = shouldPlay(hand.player) ? 'play' : 'fold';
    hint.textContent = `Suggested: ${suggestion === 'play' ? 'play, Queen-6-4 or better' : 'fold, below Queen-6-4'}.`;
    phase = 'decide';
    message.className = 'dice-message';
    message.textContent = `You have ${handName(hand.player).toLowerCase()}. Play a second ${fmt(ante)}, or fold?`;
    busy = false;
    paint();
  }

  async function decide(play) {
    if (busy || phase !== 'decide') return;
    busy = true;
    paint();
    const played = play;
    if (play && !store.placeBet(ante)) {
      // no wallet for it (spent elsewhere, or a break started): the hand stays open, and folding is the player's choice
      busy = false;
      paint();
      return toast('The play bet was not taken. Fold, or try again later.');
    }
    phase = 'done';
    const bonus = anteBonus(hand.player);
    const net = played ? settlePlayed(hand.player, hand.dealer, pay) : -1;
    const units = payoutUnits({ played, net, bonus });
    const totalPayout = Math.round(units * ante);
    owe(totalPayout);

    // reveal the dealer's cards in turn
    for (let i = 0; i < 3; i++) {
      dealerRow.cards.children[i].replaceWith(cardEl(hand.dealer[i]));
      sfx('card');
      await sleepHere(DEAL_MS / 2, () => !dead);
      if (dead) return;
    }
    dealerRow.name.textContent = handName(hand.dealer);
    await sleepHere(200, () => !dead);
    if (dead) return;

    const stakeSpent = played ? 2 * ante : ante;
    const won = totalPayout > stakeSpent;
    owed.pay();

    let text;
    if (!played) {
      text = `You folded. The ante is lost${bonus ? `, but your ${handName(hand.player).toLowerCase()} still pays ${bonus} to 1 on the ante bonus` : ''}.`;
    } else if (net === pay) text = `The dealer does not qualify. The ante pays ${pay % 1 ? pay.toFixed(2) : pay} to 1 and your play bet is returned.`;
    else if (net === 2 * pay) text = `You win with ${handName(hand.player).toLowerCase()}, against the dealer's ${handName(hand.dealer).toLowerCase()}.`;
    else if (net === 0) text = 'A tie. Both bets are returned.';
    else text = `The dealer wins with ${handName(hand.dealer).toLowerCase()}. Both bets are lost.`;
    if (bonus && played) text += ` Ante bonus ${bonus} to 1.`;

    if (played && net === 2 * pay) playerRow.box.classList.add('win');
    if (played && net === -2) dealerRow.box.classList.add('win');
    if (!played) dealerRow.box.classList.add('win');
    if (totalPayout > 0 && won) {
      sfx(bonus ? 'chime' : 'cashout');
      if (totalPayout >= stakeSpent * 10) {
        coinShower(60);
        winBanner('THREE CARD', totalPayout - stakeSpent);
      }
    } else if (totalPayout === stakeSpent) sfx('click');
    else sfx('lose');
    message.className = 'dice-message ' + (totalPayout > stakeSpent ? 'win' : totalPayout < stakeSpent ? 'lose' : '');
    message.textContent = text;
    if (totalPayout > 0 && totalPayout !== stakeSpent) message.textContent += ` Total back: ${fmt(totalPayout)}.`;
    hint.textContent = '';

    busy = false;
    phase = 'bet';
    setAnte(Math.min(ante, Math.floor(store.getState().balance / 100) * 100));
    dealBtn.textContent = 'Deal again';
    paint();
  }

  // Space deals only; it never plays a hand by accident.
  function primary() {
    if (phase === 'bet') deal();
  }

  paint();
  root.append(
    h(
      'section',
      { class: 'game threecard' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: title }), h('span', { class: 'muted small', text: subtitle })),
      h('div', { class: 'felt tcp-felt' }, dealerRow.box, playerRow.box, message, hint),
      h('div', { class: 'bj-panel' }, chipRow, h('div', { class: 'bet-line' }, h('span', { class: 'label', text: 'ANTE' }), anteEl, h('div', { class: 'dice-bet-tools' }, halfBtn, dblBtn, clearBtn), h('div', { class: 'tcp-actions' }, dealBtn, playBtn, foldBtn))),
      h('p', { class: 'hint', text: note }),
    ),
  );
  return {
    unmount() {
      dead = true;
      offSpace();
      // Leaving mid-hand settles it: the ante back while the cards are face down, a fold at the decision, the result after it.
      owed.close();
    },
  };
}
