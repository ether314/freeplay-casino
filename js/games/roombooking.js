// Room Booking: five bookings land on an 8-hour day, then the booking desk sorts them into rooms (two bookings share a room only if they do not overlap). The fewest rooms
// that will do, 1 to 5, decides the pay: one room is very rare and pays 46.84x, the common three pay 0.5x, five pay 5.46x. Return 96.0000%, exact over all 1,889,568 booking
// sets (tools/simulate-roombooking.mjs). Shared with the player-favored Boost (roombooking-boost.js).
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace } from '../ui.js';
import { coinShower, winBanner as fxBanner } from '../fx.js';
const winBanner = (title, amount, tone = null, sub = null) => fxBanner(title, amount, tone, sub, 'numbers'); // the numbers family's banner colour, whatever screen is open
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { MIN_BET } from '../store.js';
import { isQuietWin, quietLine } from './playmode.js';
import { owedRound } from './owed.js';
import { HOURS, BOOKINGS, SLOTS, OUTCOMES, BAND_LABELS, PAYS, WILD_PAYS, busyByHour, roomsNeeded, assignRooms, bandOf, returnFor } from './roombooking-math.js';
import { needStyle } from '../style-on-demand.js';

await needStyle('css/roombooking.css'); // this game's sheet loads with the game, not with every page

const CHIPS = [100, 500, 1000, 5000];
const fmtX = (n) => '×' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const COUNTS = [3600, 557640, 981540, 313320, 33468]; // booking sets by rooms needed, counted in tools/simulate-roombooking.mjs
const ROW = 24; // pixels per row of the timetable

export function mount(root, ctx) {
  return mountBooking(root, ctx, { pays: PAYS, wild: WILD_PAYS, title: 'Room Booking', pct: 96 });
}

/** Shared by Room Booking (96%) and its Boost (102%): the same bookings and rooms, bigger pays for one room and for five. */
export function mountBooking(root, ctx, { pays: calmPays, wild: wildPays, title, pct }) {
  const { store } = ctx;
  const owed = owedRound(); // the round in flight: paid when it ends, or on leaving the screen
  const RISK_KEY = 'freeplay.roombooking.risk.v1';
  let risk = 'calm'; // calm | wild: two pay tables with the same return, the player's choice
  try { if (localStorage.getItem(RISK_KEY) === 'wild') risk = 'wild'; } catch { /* blocked storage: not remembered */ }
  const tables = () => (risk === 'wild' ? wildPays : calmPays);
  let bet = 500;
  let busy = false;
  let dead = false;
  const offSpace = onSpace(() => deal());

  const ruler = h('div', { class: 'rb-ruler', 'aria-hidden': 'true' }, Array.from({ length: HOURS }, (_, t) => h('span', { text: String(t) })));
  const roomLabels = h('div', { class: 'rb-rooms', 'aria-hidden': 'true' }, Array.from({ length: BOOKINGS }, (_, r) => h('span', { text: 'R' + (r + 1) })));
  const track = h('div', { class: 'rb-track', style: `height:${BOOKINGS * ROW}px` });
  const bars = Array.from({ length: BOOKINGS }, (_, i) => h('div', { class: 'rb-bar empty', 'data-i': String(i), style: `top:${i * ROW}px` }, h('b', { text: String(i + 1) })));
  track.append(...bars);
  const depthRow = h('div', { class: 'rb-depth', 'aria-hidden': 'true' }, Array.from({ length: HOURS }, () => h('span', { text: '' })));
  const totalEl = h('div', { class: 'rb-total', 'aria-hidden': 'true', text: '' });
  const bandsRow = h('div', { class: 'rb-bands', 'aria-hidden': 'true' }, BAND_LABELS.map((t, i) => h('span', { class: 'rb-band', 'data-b': String(i), text: String(i + 1) })));
  const riskBtns = [['calm', 'Calm'], ['wild', 'Wild']].map(([id, label]) => h('button', { class: 'rb-riskbtn', role: 'radio', 'data-risk': id, 'aria-checked': risk === id ? 'true' : 'false', text: label, onclick: () => pickRisk(id) }));
  const riskRow = h('div', { class: 'rb-risk', role: 'radiogroup', 'aria-label': 'Pay table' }, riskBtns);
  const board = h('div', { class: 'rb-board', role: 'img', 'aria-label': 'An 8-hour day with five bookings, not dealt yet' },
    h('div', { class: 'rb-grid' }, h('span', { class: 'rb-corner' }), ruler, roomLabels, track, h('span', { class: 'rb-corner' }), depthRow),
    totalEl, bandsRow);
  const message = h('div', { class: 'dice-message', text: 'Set your stake, then book five slots. The fewest rooms that fit them all pays.' });
  const betEl = h('span', { class: 'bet-amount', text: fmt(bet) });
  const dealBtn = h('button', { class: 'btn btn-primary big', text: 'Deal', onclick: () => deal() });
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

  async function deal() {
    if (busy || dead) return;
    if (!ctx.ensurePlayable()) return;
    if (bet < MIN_BET) return toast('Pick a bet first.');
    if (!store.placeBet(bet)) return toast('Not enough ₿ for that bet.');
    busy = true;
    const stake = bet;
    paint();
    message.className = 'dice-message';
    message.textContent = 'Taking the bookings…';
    board.classList.remove('done');
    totalEl.textContent = '';
    depthRow.querySelectorAll('span').forEach((s) => { s.textContent = ''; s.classList.remove('max'); });
    bandsRow.querySelectorAll('.rb-band').forEach((b) => b.classList.remove('on'));
    bars.forEach((b, i) => { b.className = 'rb-bar empty'; b.style.transition = 'none'; b.style.top = i * ROW + 'px'; delete b.dataset.slot; delete b.dataset.room; });
    const ids = Array.from({ length: BOOKINGS }, () => randInt(SLOTS.length));
    const ret = returnFor(stake, ids, tables());
    owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
    // 1. the bookings arrive one at a time, each on its own row, at its hours
    for (let i = 0; i < BOOKINGS; i++) {
      const [a, e] = SLOTS[ids[i]];
      const bar = bars[i];
      bar.className = 'rb-bar c' + i;
      bar.dataset.slot = String(ids[i]);
      bar.style.left = (a / HOURS) * 100 + '%';
      bar.style.width = ((e - a) / HOURS) * 100 + '%';
      if (!reducedMotion()) { sfx('card'); await sleep(store.turboOn() ? 40 : 150); if (dead) return; }
    }
    board.setAttribute('aria-label', `Bookings, as start to end hour: ${ids.map((id) => `${SLOTS[id][0]} to ${SLOTS[id][1]}`).join('; ')}.`);
    const busyHours = busyByHour(ids);
    const need = roomsNeeded(ids);
    // 2. the booking desk sorts them into rooms: each bar slides to its room's row
    const room = assignRooms(ids);
    if (!reducedMotion()) await sleep(store.turboOn() ? 60 : 300);
    if (dead) return;
    bars.forEach((b, i) => { b.style.transition = reducedMotion() ? 'none' : `top ${store.turboOn() ? 200 : 520}ms ease`; b.style.top = room[i] * ROW + 'px'; b.dataset.room = String(room[i]); });
    if (!reducedMotion()) { sfx('click'); await sleep(store.turboOn() ? 260 : 700); if (dead) return; }
    // 3. the busiest hours are marked: that is the number of rooms needed
    depthRow.querySelectorAll('span').forEach((s, t) => { s.textContent = String(busyHours[t]); s.classList.toggle('max', busyHours[t] === need); });
    owed.pay();
    const bandIdx = bandOf(ids);
    totalEl.textContent = `Rooms needed: ${need}`;
    bandsRow.querySelectorAll('.rb-band').forEach((b) => b.classList.toggle('on', Number(b.dataset.b) === bandIdx));
    board.classList.add('done');
    board.dataset.rooms = String(need);
    board.setAttribute('aria-label', `${board.getAttribute('aria-label')} The busiest hour has ${need} bookings, so ${need} room${need === 1 ? '' : 's'} are needed.`);
    const pay = tables()[bandIdx];
    const line = `${need} room${need === 1 ? '' : 's'}`;
    if (ret < stake) {
      sfx('lose');
      message.className = 'dice-message lose';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else if (isQuietWin(ret, stake)) {
      sfx('click');
      message.className = 'dice-message';
      message.textContent = `${line}. ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. ${quietLine(ret, stake)}.`;
    } else {
      sfx(need === 1 ? 'tier' : 'cashout', 3);
      message.className = 'dice-message win';
      message.textContent = `${line}! ${pay === 0 ? 'Pays nothing' : 'Pays ' + fmtX(pay)}. You win ${fmt(ret - stake)}.`;
      coinShower(need === 1 ? 90 : 40);
      if (need === 1) winBanner('ONE ROOM', ret - stake);
    }
    busy = false;
    setBet(Math.min(stake, Math.floor(store.getState().balance / 100) * 100));
    paint();
  }

  function showPaytable() {
    const rows = calmPays.map((p, b) => h('tr', {}, h('td', { text: BAND_LABELS[b] }), h('td', { text: fmtX(p) }), h('td', { text: wildPays[b] === 0 ? 'Nothing' : fmtX(wildPays[b]) }), h('td', { text: `${COUNTS[b].toLocaleString('en-US')} of ${OUTCOMES.toLocaleString('en-US')}` })));
    modal({
      title: `${title} paytable`,
      body: h('div', { class: 'paytable' },
        h('p', { class: 'muted', text: 'Five bookings are made on an 8-hour day. Each starts at hour 0 to 5 and lasts 1, 2 or 3 hours, drawn on its own from the 18 possible slots (all 1,889,568 sets equally likely, repeats allowed). The booking desk sorts them into rooms: two bookings can share a room only if they do not overlap in time. The fewest rooms that will do equals the most bookings in progress at any one hour, and it decides the pay.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Rooms needed' }), h('th', { text: 'Calm' }), h('th', { text: 'Wild' }), h('th', { text: 'Booking sets' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: 'You choose Calm or Wild before each deal. Both pay back exactly the same on average; Wild pays nothing for 3 rooms (about half of the deals) and 0.2× for 2, and moves that money to the rare rows: 1 room pays 119.21× and 5 rooms 9.96×.' }),
        h('p', { class: 'muted small', text: 'One room needs the five bookings to follow each other without overlapping, which only a few sets do: about 1 in 525. Three rooms are the most common, 1 set in 2.' }),
        h('p', { class: 'honest', text: `Long-run return is ${pct}%: on average ₿${pct} comes back for every ₿100 wagered, exact over all ${OUTCOMES.toLocaleString('en-US')} equally likely booking sets. Most deals pay under the stake. Any single deal swings far from the average, and each set is drawn on its own.` })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const hintText = () => `Five bookings in an 8-hour day, sorted into rooms. ${risk === 'wild' ? 'Wild: three rooms pay nothing, one room pays ' + fmtX(tables()[0]) + ', five pay ' + fmtX(tables()[4]) + '.' : 'Calm: one room pays ' + fmtX(tables()[0]) + ', three pay least, five pay ' + fmtX(tables()[4]) + '.'} A ${pct}% return either way; Space deals.`;
  const hintEl = h('p', { class: 'hint', text: hintText() });
  paint();
  root.append(
    h('section', { class: 'game roombooking' },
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
