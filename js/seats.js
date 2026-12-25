// A dealer or host beside each table (casino-cast-tables). The card hangs on <body>, in the empty margin beside the game's
// screen: it moves nothing, takes no pointer, and is hidden where that margin is too narrow (every phone); a card that is not
// shown fetches no picture. Its pose follows
// the round the store has just closed, the same way js/fx.js reads a result. A game with several rounds in flight at once
// (Plinko's balls) sends a 'freeplay:round' event with the closing round's own { stake, ret } before it closes it, because the
// session's totals also hold the stakes still in play. Who sits where is js/cast.js.
import { castById, castImage, seatFor } from './cast.js';
import { getSession, subscribe } from './store.js';

const GAP = 10; // clear space between the screen's content, the card and the window edge
const NARROWEST = 96;
const WIDEST = 184;
const SMALLEST_PAGE = 700; // under this window width (every phone held upright) no screen is read for room
const DROP = 56; // below the screen's top edge: beside the table, not the heading
const HOLD_MS = 2600; // how long a win or loss shows before the host is at rest again
const ROLE = { dealer: 'Your dealer', host: 'Your host', mascot: 'Table mascot' };
const WINDOW_TO_PICTURE = 320 / 232; // css/cast.css crops the picture's empty border away

let seat = null; // { el, img, who, pose, width }
let rest = 0;
let queued = 0;

const route = () => location.hash.replace(/^#\//, '');

function draw() {
  const { el, who, pose, img, width } = seat;
  el.dataset.pose = pose;
  if (el.hidden) return;
  const size = width * WINDOW_TO_PICTURE * devicePixelRatio > 168 ? 320 : 160;
  const src = castImage(who.id, pose, size);
  if (img.getAttribute('src') !== src) img.setAttribute('src', src);
  img.alt = who.alt[pose];
}

function setPose(pose) {
  clearTimeout(rest);
  if (!seat) return;
  if (seat.pose !== pose) { seat.pose = pose; draw(); }
  if (pose !== 'idle') rest = setTimeout(() => setPose('idle'), HOLD_MS);
}

// the other two pictures are fetched at the first stake, so the reaction does not arrive blank
function preload() {
  if (!seat || seat.ready || seat.el.hidden) return;
  seat.ready = true;
  const size = Number(/-(\d+)\.webp$/.exec(seat.img.getAttribute('src'))?.[1]) || 320;
  for (const pose of ['win', 'lose']) new Image().src = castImage(seat.who.id, pose, size);
}

function make(who) {
  const el = document.createElement('figure');
  el.className = 'cast-seat';
  el.dataset.cast = who.id;
  el.dataset.pose = 'idle';
  el.hidden = true;
  const frame = document.createElement('div');
  frame.className = 'cast-seat-window';
  const img = document.createElement('img');
  img.decoding = 'async';
  img.draggable = false;
  frame.append(img);
  const caption = document.createElement('figcaption');
  const name = document.createElement('b');
  name.textContent = who.name;
  const role = document.createElement('span');
  role.textContent = ROLE[who.role];
  caption.append(name, role);
  el.append(frame, caption);
  document.body.append(el);
  return { el, img, who, pose: 'idle', width: 0, ready: false };
}

// How far the screen's content reaches to each side. A part past the screen's own column counts only if a person can see
// it there: not clipped by a scrolling parent, not hidden, and not a passing decoration that takes no pointer.
function reach(view) {
  const box = view.getBoundingClientRect();
  const pad = getComputedStyle(view);
  const column = { left: box.left + parseFloat(pad.paddingLeft), right: box.right - parseFloat(pad.paddingRight) };
  let { left, right } = column;
  for (const el of view.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1 || (r.left >= left && r.right <= right)) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.pointerEvents === 'none') continue;
    let a = r.left;
    let b = r.right;
    for (let p = el.parentElement; p && p !== view; p = p.parentElement) {
      if (getComputedStyle(p).overflowX === 'visible') continue;
      const c = p.getBoundingClientRect();
      a = Math.max(a, c.left);
      b = Math.min(b, c.right);
    }
    if (b <= a) continue;
    left = Math.min(left, a);
    right = Math.max(right, b);
  }
  return { left, right, top: box.top, bottom: box.bottom };
}

function place() {
  const view = document.querySelector('main.view');
  if (!seat || !view) return;
  const screen = view.firstElementChild;
  const { el } = seat;
  const page = document.documentElement.clientWidth;
  if (page < SMALLEST_PAGE || !screen || screen.classList.contains('load-failed')) { el.hidden = true; return; }
  const at = reach(view);
  const onRight = page - at.right - 2 * GAP;
  const onLeft = at.left - 2 * GAP;
  const side = onRight >= NARROWEST ? 'right' : onLeft >= NARROWEST ? 'left' : null;
  if (!side) { el.hidden = true; return; }
  const width = Math.floor(Math.min(WIDEST, side === 'right' ? onRight : onLeft));
  el.hidden = false;
  el.style.width = `${width}px`;
  seat.width = width;
  const height = el.offsetHeight;
  const top = Math.min(screen.getBoundingClientRect().top + DROP, at.bottom - height);
  if (top < at.top) { el.hidden = true; return; }
  el.dataset.side = side;
  el.style.left = `${Math.round((side === 'right' ? at.right + GAP : at.left - GAP - width) + scrollX)}px`;
  el.style.top = `${Math.round(top + scrollY)}px`;
  draw(); // only a card that is shown fetches its picture
}

// a game's screen changes many times a second while it plays: the place is read again at most four times a second
function schedule() {
  if (queued || !seat) return;
  queued = setTimeout(() => { queued = 0; place(); }, 250);
}

function sit() {
  const id = seatFor(route());
  const who = id && castById(id);
  if (seat && seat.who === who) { setPose('idle'); place(); return; }
  clearTimeout(rest);
  seat?.el.remove();
  seat = who ? make(who) : null;
  if (seat) place();
}

export function startSeats() {
  const view = document.querySelector('main.view');
  if (!view) return;
  let seen = getSession();
  let settling = false;
  let closed = { rounds: seen.rounds, wagered: seen.wagered }; // the session as the last round closed
  let own = null; // the figures the game sent for the rounds closing now; two that close together are judged as one
  addEventListener('freeplay:round', ({ detail }) => {
    own = { stake: (own?.stake ?? 0) + detail.stake, ret: (own?.ret ?? 0) + detail.ret };
  });
  subscribe(() => {
    const now = getSession();
    // a stake put down after a round closes belongs to the next round, even when it beats the reading of the result
    if (now.rounds !== closed.rounds) closed = { rounds: now.rounds, wagered: now.wagered };
    if (now.wagered > seen.wagered && now.rounds === seen.rounds) { preload(); setPose('idle'); } // a new stake is down
    if (settling || now.rounds === seen.rounds) return;
    settling = true;
    // a payout made just after the round closes has to land first, so the result is read one tick later (as js/fx.js does)
    setTimeout(() => {
      settling = false;
      const sent = own;
      own = null;
      const end = getSession();
      if (end.rounds === seen.rounds) return; // settled by leaving its screen: the next table has nothing to react to
      const { stake, ret } = sent ?? { stake: closed.wagered - seen.wagered, ret: end.won - seen.won };
      seen = { ...end, wagered: closed.wagered };
      setPose(ret > stake ? 'win' : ret < stake ? 'lose' : 'idle');
      schedule();
    }, 0);
  });
  addEventListener('hashchange', () => {
    seen = getSession();
    // after js/main.js has mounted the next screen, and after anything the last one paid as it closed
    setTimeout(() => { seen = getSession(); own = null; sit(); }, 0);
  });
  addEventListener('resize', schedule);
  new MutationObserver(schedule).observe(view, { childList: true, subtree: true });
  new ResizeObserver(schedule).observe(view);
  setTimeout(sit, 0); // the first screen is mounted after this call, in the same turn
}
