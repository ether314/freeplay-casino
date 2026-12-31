// Pack Rip: pick a pack, pay its stake, tear it open (drag across the top, or tap) and flip the five cards one at a time, rarest last. The
// cards follow the trading-card genre's layout and foil finishes (the owner's decision of 2026-12-09, CLAUDE.md); pictures, names and text are our own.
// Each card has a pay as a multiple of the stake; the pack pays the stake times the sum of its cards' multiples. Return 102.0000% on
// every tier, exact (js/games/packrip-math.js, proved in tools/simulate-packrip.mjs). The cards are a collection for show: they have
// no value outside the game and nothing leaves it. With reduced motion on, the tear drag and the foil shimmer are skipped and the
// cards just flip.
import { h, fmt, sleep, toast, reducedMotion, modal, onSpace, isModalOpen } from '../ui.js';
import { coinShower, winBanner, resultGlow } from '../fx.js';
import { sfx } from '../audio.js';
import { randInt } from '../rng.js';
import { isQuietWin, quietLine } from './playmode.js';
import { TIERS, RARITIES, SLOTS, drawPack, packTotal, returnFor, chanceAtLeastOne, oneIn, chanceTotalAtLeast, medianTotal, BANDS, bandChances } from './packrip-math.js';
import { SETS, setById, RARITY_IDS, creaturesOf, creatureSvg, completesRarity, cardInfo, artUrl, thumbUrl } from './packrip-cards.js';
import { makeFx, enabled as fxOn, RARITY_LIGHT } from './packrip-fx.js';
import { owedRound } from './owed.js';

const SET_KEY = 'freeplay.packrip.set.v1';
const binderKey = (setId) => (setId === 'glowfen' ? 'freeplay.packrip.binder.v1' : `freeplay.packrip.binder.${setId}.v1`); // the first set keeps its original key, so no one loses a binder
const TIER_KEY = 'freeplay.packrip.tier.v1';
const BEST_KEY = 'freeplay.packrip.best.v1';
// Storage can refuse a write (a private window, a full quota). The player's answer is then kept in this page's memory for the visit. A read merges
// that memory copy into what storage holds (the higher count per creature wins), so cards another tab saved are kept too. A write that reaches
// storage saves the merged binder and clears the memory copy. The best pack only goes up, so its memory copy is the highest total seen this visit.
const unsavedBinders = new Map(); // set id -> the binder a refused write could not save
let bestThisVisit = 0;
let bestUnsaved = false; // true while the best pack is only in this page's memory
// Saved means storage holds at least this visit's best: another tab may have saved a higher best since this tab's write was refused.
export const bestSaved = () => {
  if (!bestUnsaved) return true;
  try { return (Number(localStorage.getItem(BEST_KEY)) || 0) >= bestThisVisit; } catch { return false; }
};
export const binderSaved = (setId = 'glowfen') => !unsavedBinders.has(setId);
export const readBest = () => {
  let stored = 0;
  try { stored = Number(localStorage.getItem(BEST_KEY)) || 0; } catch { /* storage blocked: this visit's memory below */ }
  return Math.max(stored, bestThisVisit);
};
export function rememberBest(total) {
  if (total > bestThisVisit) bestThisVisit = total;
  try { localStorage.setItem(BEST_KEY, String(total)); bestUnsaved = false; } catch { bestUnsaved = true; /* blocked storage: the best pack is kept for this visit */ }
}
export const readBinder = (setId = 'glowfen') => {
  let stored = {};
  try {
    const v = JSON.parse(localStorage.getItem(binderKey(setId)) || '{}');
    stored = v && typeof v === 'object' ? v : {};
  } catch {
    stored = {};
  }
  const kept = unsavedBinders.get(setId);
  if (!kept) return stored;
  const merged = { ...stored };
  for (const [id, n] of Object.entries(kept)) merged[id] = Math.max(merged[id] || 0, n);
  return merged;
};
export const writeBinder = (b, setId = 'glowfen') => {
  try {
    localStorage.setItem(binderKey(setId), JSON.stringify(b));
    unsavedBinders.delete(setId);
  } catch {
    /* private window or blocked storage: the binder is kept in this page's memory, so the cards still count for the visit */
    unsavedBinders.set(setId, { ...b });
  }
};

const mult = (r) => String(RARITIES[r].x / 100);
const pct = (w) => (w === 0 ? '·' : (w / 100).toFixed(2).replace(/\.?0+$/, '') + '%');
const stakeText = (t) => fmt(t.stake);
const oneInText = (p) => (p >= 0.5 ? `${Math.round(p * 100)}% of packs` : `1 in ${oneIn(p).toLocaleString('en-US')} packs`);
/** A creature's picture in a box: the Blender and GIMP art, or the small drawing if the file is not there. */
const svgBox = (c, url = artUrl(c)) => {
  const el = h('span', { class: 'pr-art' });
  const img = h('img', { src: url, alt: '', draggable: 'false', decoding: 'async' });
  img.addEventListener('error', () => { el.innerHTML = creatureSvg(c); }, { once: true }); // static shapes built from this project's own creature table
  el.append(img);
  return el;
};
const FRAME = (rid) => `assets/packrip/frame-${rid}.webp`;
const nameSize = (n) => (n.length > 19 ? ' xl' : n.length > 14 ? ' long' : '');

/** A face-up card (also used small, in the row of revealed cards): name bar and attribute orb, level stars, picture, set code, type line, text
 * and ATK / DEF, in a metal frame that gets richer with rarity, then the foil. The payout, the one thing a casino card must say, sits on the
 * star row and the rarity under the picture. */
function faceCard(card, extra = '') {
  const c = card.creature;
  const rid = RARITY_IDS[c.rarity];
  const info = cardInfo(c);
  const mini = extra.includes('mini');
  return h(
    'div',
    { class: `pr-face r-${rid} e-${info.element} ${extra}`, 'data-rarity': rid, 'data-element': info.element, 'data-set': c.set || 'glowfen' },
    h('span', { class: 'pr-plate' }),
    h('span', { class: 'pr-name' + nameSize(c.name), text: c.name }),
    h('i', { class: 'pr-orb', 'aria-hidden': 'true' }),
    h('span', { class: 'pr-pay', text: `Pays ×${mult(c.rarity)}` }),
    h('span', { class: 'pr-lv', 'aria-hidden': 'true' }, Array.from({ length: info.level }, () => h('i'))),
    svgBox(c, mini ? thumbUrl(c) : artUrl(c)),
    h('span', { class: 'pr-rar', text: RARITIES[c.rarity].name }),
    h('span', { class: 'pr-code', text: info.code }),
    h('span', { class: 'pr-ttxt' }, h('b', { class: 'pr-type', text: info.typeLine }), h('span', { class: 'pr-lore', text: info.lore }), h('span', { class: 'pr-stats', text: `ATK ${info.atk} / DEF ${info.def}` })),
    h('img', { class: 'pr-frame', src: FRAME(rid), alt: '', draggable: 'false', decoding: 'async' }),
    h('span', { class: 'pr-foil', 'aria-hidden': 'true' }),
  );
}

export function mount(root, ctx) {
  const { store } = ctx;
  let set = SETS[0];
  try { set = setById(localStorage.getItem(SET_KEY)); } catch { /* storage blocked: the first set */ }
  let tier = TIERS[0];
  try { tier = TIERS.find((t) => t.id === localStorage.getItem(TIER_KEY)) || TIERS[0]; } catch { /* storage blocked: Sprout */ }
  let phase = 'ready'; // ready | tearing | deck | done
  let busy = false;
  const owed = owedRound(); // what a pack in flight still owes (js/games/owed.js)
  let dead = false;
  const recent = []; // this visit's own pack totals, newest first
  let pending = null; // { tier, stake, cards, idx, settled }
  const visit = { packs: 0, staked: 0, returned: 0, byTier: {} }; // this visit only, in memory, never saved
  const offSpace = onSpace(() => primary());
  const timers = new Set();
  const wait = (ms) => new Promise((ok) => { const t = setTimeout(() => { timers.delete(t); ok(); }, reducedMotion() ? Math.min(ms, 40) : store.turboOn() ? Math.round(ms / 2) : ms); timers.add(t); });

  // ---- pieces of the screen ----
  const message = h('div', { class: 'dice-message', text: 'Pick a pack, then tear it open.' });
  const tierBtns = TIERS.map((t) =>
    h('button', { class: 'pr-tier', role: 'radio', 'aria-checked': t === tier ? 'true' : 'false', 'data-tier': t.id, onclick: () => pickTier(t) },
      h('b', { text: t.name.replace(' Pack', '') }),
      h('span', { class: 'pr-price', text: stakeText(t) }),
      h('span', { class: 'pr-chase', text: `Mythic 1 in ${oneIn(chanceAtLeastOne(t, 5)).toLocaleString('en-US')}` })),
  );
  const tierRow = h('div', { class: 'pr-tiers', role: 'radiogroup', 'aria-label': 'Pack tier' }, tierBtns);
  // radio-group keys: arrows move to the neighbouring tier and select it, Home and End jump to the ends
  tierRow.addEventListener('keydown', (e) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let k = TIERS.indexOf(tier);
    if (e.key in keys) k = (k + keys[e.key] + TIERS.length) % TIERS.length;
    else if (e.key === 'Home') k = 0;
    else if (e.key === 'End') k = TIERS.length - 1;
    else return;
    e.preventDefault();
    if (busy || phase !== 'ready') return;
    pickTier(TIERS[k]);
    tierBtns[k].focus();
  });
  const stage = h('div', { class: 'pr-stage', 'data-tier': tier.id });
  const fx = makeFx(stage); // sparks, stars and rays over the stage (skipped with reduced motion)
  stage.addEventListener('animationend', (e) => { if (e.target === stage) stage.classList.remove('flash', 'shake'); });
  const pips = h('div', { class: 'pr-pips', 'aria-label': 'Cards revealed' }, Array.from({ length: SLOTS }, () => h('div', { class: 'pr-pip' })));
  const totalEl = h('div', { class: 'pr-total muted small', text: '' });
  const mainBtn = h('button', { class: 'btn btn-primary big', text: 'Rip pack', onclick: () => primary() });
  const allBtn = h('button', { class: 'btn btn-ghost', text: 'Reveal all', onclick: () => revealAll() });
  allBtn.hidden = true;
  const binderBtn = h('button', { class: 'btn btn-ghost', text: 'Binder', onclick: () => showBinder() });
  const binderLabel = () => { const b = readBinder(set.id); binderBtn.textContent = `Binder ${set.creatures.filter((c) => b[c.id]).length}/${set.creatures.length}`; };
  binderLabel();

  // ---- the sealed foil pack: a lid above the tear line and a body below it, cut along the same jagged edge ----
  const TIER_LIGHT = { sprout: '#7dffc0', ember: '#ffa05a', prism: '#e0a8ff' };
  let pack = null;
  function buildPack() {
    const swipe = h('span', { class: 'pr-swipe', text: reducedMotion() ? 'Tap to open' : 'Swipe across to tear →' });
    pack = h('div', { class: 'pr-pack', role: 'button', tabindex: '0', 'aria-label': `Rip open the ${tier.name} for ${stakeText(tier)}`, 'data-tier': tier.id, 'data-set': set.id },
      h('div', { class: 'pr-float' },
        h('span', { class: 'pr-glow', 'aria-hidden': 'true' }),
        h('div', { class: 'pr-bodypack', 'aria-hidden': 'true' }, h('span', { class: 'pr-sheen' })),
        h('div', { class: 'pr-lid', 'aria-hidden': 'true' }, h('span', { class: 'pr-sheen' })),
        h('span', { class: 'pr-tearline', 'aria-hidden': 'true' }),
        swipe));
    attachTear(pack);
    return pack;
  }

  function attachTear(el) {
    let start = null;
    let buzzed = false;
    const buzz = (n) => { try { navigator.vibrate && navigator.vibrate(n); } catch { /* no vibration: fine */ } };
    const setTear = (v) => el.style.setProperty('--tear', String(Math.max(0, Math.min(1, v))));
    el.addEventListener('pointerdown', (e) => {
      if (phase !== 'ready' || busy) return;
      start = { x: e.clientX, y: e.clientY, moved: false, p: 0 };
      buzzed = false;
      try { el.setPointerCapture(e.pointerId); } catch { /* an unsupported pointer: the tap still works */ }
    });
    el.addEventListener('pointermove', (e) => {
      if (!start || reducedMotion()) return;
      const dx = e.clientX - start.x;
      if (Math.abs(dx) > 8) { start.moved = true; el.dataset.dir = dx < 0 ? 'r' : 'l'; } // the lid peels from the end you pull toward
      const p = Math.abs(dx) / (el.clientWidth * 0.8);
      start.p = p;
      setTear(p);
      if (p > 0.15 && !buzzed) { buzzed = true; sfx('scratch'); buzz(6); }
      if (p >= 1) { start = null; rip(); }
    });
    el.addEventListener('pointerup', () => {
      if (!start) return;
      const wasTap = !start.moved;
      const far = start.p >= 0.55; // a pull past the middle commits; a short one springs back
      start = null;
      if (wasTap || far || reducedMotion()) rip();
      else { el.classList.add('spring'); setTear(0); setTimeout(() => el.classList.remove('spring'), 340); }
    });
    el.addEventListener('pointercancel', () => { start = null; setTear(0); });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); rip(); }
    });
    // the foil's highlight follows the pointer (skipped with reduced motion)
    el.addEventListener('pointermove', (e) => {
      if (reducedMotion()) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(0) + '%');
      el.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(0) + '%');
    });
  }

  // where on the stage a thing sits, in the stage's own pixels (for the light show)
  const centerOf = (el, fy = 0.5) => { const sr = stage.getBoundingClientRect(); const r = el.getBoundingClientRect(); return { x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height * fy }; };
  function tearFx() {
    if (!fxOn() || !pack) return;
    const { x, y } = centerOf(pack, 0.14);
    const col = TIER_LIGHT[tier.id];
    fx.rays(x, y, { color: col, ms: 1100, strength: 0.45, count: 12 });
    fx.burst(x, y, { color: col, count: 60, speed: 430, spread: 2.7, kinds: ['spark', 'star', 'conf'] });
    fx.burst(x, y, { color: '#fff7d6', count: 22, speed: 280, spread: 3.4, kinds: ['spark'] });
    fx.flavor(x, y, set.id, 26, { spread: 2.9, speed: 380, fountain: true }); // the set's own shapes fountain up out of the tear
  }

  const headSub = h('span', { class: 'muted small', text: `${set.name} set · 5 cards · 102% return` });
  function switchSet(to) {
    if (busy || phase !== 'ready' || dead || to === set) return;
    set = to;
    try { localStorage.setItem(SET_KEY, set.id); } catch { /* blocked storage: the choice is just not remembered */ }
    sfx('chip');
    showPack();
    const chip = stage.querySelector(`.pr-setchip[data-set="${set.id}"]`) || stage.querySelector('.pr-more');
    if (chip) chip.focus({ preventScroll: true });
  }

  // the set rack (queue 5, 2026-12-09): every set's pack beside the pack on the stage, the chosen one lifted; it follows the tier's pack art.
  // Round 42: the rack takes ten chips. With more than ten sets it shows the first nine and a tenth "All" chip that opens a sheet of every set
  // (and wears the chosen set's pack and code while that set is not one of the nine), so a new set needs no layout work
  const RACK_SLOTS = 10;
  function buildRack() {
    const many = SETS.length > RACK_SLOTS;
    const shown = many ? SETS.slice(0, RACK_SLOTS - 1) : SETS;
    const half = Math.ceil((many ? RACK_SLOTS : SETS.length) / 2);
    // Item 150 (art lane, 2026-12-10): a rack of nine or ten draws its chips 18 CSS px wide (css/packrip.css), so they take a copy per density (24, 48 and 72 px, tools/assets/packrip-thumbs.py),
    // each reading 42 dB or better at the boxes it draws, and the 200 px copy above 3x. A rack of fewer chips draws them larger and keeps the 200 px copy alone.
    const tiny = (many ? RACK_SLOTS : SETS.length) >= 9;
    const chipImg = (id) => {
      const base = `assets/packrip/${id}/pack-${tier.id}`;
      return h('img', { class: 'pr-chipimg', src: `${base}-200.webp`, srcset: tiny ? `${base}-24.webp 1x, ${base}-48.webp 2x, ${base}-72.webp 3x, ${base}-200.webp 4x` : null, alt: '', width: '200', height: '312', draggable: 'false', decoding: 'async' });
    };
    const chip = (s) => h('button', { class: 'pr-setchip', role: 'radio', 'aria-checked': s === set ? 'true' : 'false', 'data-set': s.id, title: `${s.name}: ${s.creatures.length} cards`, 'aria-label': `${s.name} set, ${s.creatures.length} cards, ${s.code}`, onclick: () => switchSet(s) },
      chipImg(s.id),
      h('span', { class: 'pr-chipcode', text: s.code }));
    const hidden = many && !shown.includes(set);
    const moreChip = () => h('button', { class: 'pr-setchip pr-more' + (hidden ? ' on' : ''), 'aria-haspopup': 'dialog', title: `All ${SETS.length} sets`, 'aria-label': hidden ? `${set.name} set, ${set.code}. Choose from all ${SETS.length} sets` : `Choose from all ${SETS.length} sets`, onclick: openPicker },
      hidden ? chipImg(set.id) : h('span', { class: 'pr-chipimg pr-glyph', 'aria-hidden': 'true' }),
      h('span', { class: 'pr-chipcode', text: hidden ? set.code : 'ALL' }));
    const left = shown.slice(0, half).map(chip);
    const right = shown.slice(half).map(chip);
    if (many) right.push(moreChip());
    const rack = h('div', { class: 'pr-rack', role: 'radiogroup', 'aria-label': 'Card set', 'data-n': String(many ? RACK_SLOTS : SETS.length) },
      h('div', { class: 'pr-rackcol' }, left),
      h('div', { class: 'pr-rackcol' }, right));
    // radio-group keys, as the tier row: arrows move to the neighbouring set and choose it, Home and End jump to the ends
    rack.addEventListener('keydown', (e) => {
      if (e.target.closest('.pr-more')) return; // the All chip is a button: Enter and Space open the sheet, arrows stay with the radios
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      let k = SETS.indexOf(set);
      if (e.key in keys) k = (k + keys[e.key] + SETS.length) % SETS.length;
      else if (e.key === 'Home') k = 0;
      else if (e.key === 'End') k = SETS.length - 1;
      else return;
      e.preventDefault();
      switchSet(SETS[k]);
    });
    return rack;
  }

  // the picker sheet: every set as a tile (its pack, name, code and how many cards the Binder holds); a tile closes the sheet through its Close button, so the dialog's own focus return runs
  async function openPicker() {
    if (busy || phase !== 'ready' || dead) return;
    let picked = null;
    const tile = (s) => {
      const b = readBinder(s.id);
      const found = s.creatures.filter((c) => b[c.id]).length;
      return h('button', { class: 'pr-picktile', 'data-set': s.id, 'aria-current': s === set ? 'true' : 'false', 'aria-label': `${s.name} set, ${s.code}, ${found} of ${s.creatures.length} cards found${s === set ? ', chosen' : ''}`,
        onclick: (e) => { picked = s; e.currentTarget.closest('.modal').querySelector('.modal-actions button').click(); } },
        h('img', { class: 'pr-pickimg', src: `assets/packrip/${s.id}/pack-${tier.id}-200.webp`, alt: '', width: '200', height: '312', draggable: 'false', decoding: 'async' }),
        h('span', { class: 'pr-pickname', text: s.name }),
        h('span', { class: 'muted small', text: `${s.code} · ${found}/${s.creatures.length}` }));
    };
    await modal({ title: 'Choose a card set', className: 'pr-pick', body: h('div', { class: 'pr-picker', role: 'group', 'aria-label': 'Card sets' }, SETS.map(tile)), actions: [{ label: 'Close', value: true, primary: true }] });
    if (picked && picked !== set) switchSet(picked);
  }

  function showPack() {
    phase = 'ready';
    fx.clear();
    stage.replaceChildren(buildPack(), buildRack(), fx.canvas);
    headSub.textContent = `${set.name} set · 5 cards · 102% return`;
    stage.dataset.tier = tier.id;
    delete stage.dataset.charge;
    delete stage.dataset.pulled;
    pips.replaceChildren(...Array.from({ length: SLOTS }, () => h('div', { class: 'pr-pip' })));
    totalEl.textContent = '';
    mainBtn.textContent = 'Rip pack';
    allBtn.hidden = true;
    binderBtn.hidden = false; binderLabel();
    message.className = 'dice-message';
    message.textContent = reducedMotion() ? 'Pick a pack, then open it.' : 'Pick a pack, then tear it open: swipe across the top, or tap.';
    paint();
  }

  function pickTier(t) {
    if (busy || phase !== 'ready') return;
    tier = t;
    try { localStorage.setItem(TIER_KEY, t.id); } catch { /* blocked storage: the choice is just not remembered */ }
    tierBtns.forEach((b) => b.setAttribute('aria-checked', b.dataset.tier === t.id ? 'true' : 'false'));
    sfx('chip');
    showPack();
  }

  function paint() {
    const ready = phase === 'ready';
    tierBtns.forEach((b) => (b.disabled = !ready || busy));
    mainBtn.disabled = busy || (phase === 'tearing');
  }

  // ---- ripping ----
  function primary() {
    if (dead || busy || document.querySelector('.modal-backdrop')) return;
    if (phase === 'ready') rip();
    else if (phase === 'deck') flipNext();
    else if (phase === 'done') showPack();
  }

  async function rip() {
    if (busy || phase !== 'ready' || dead) return;
    if (!ctx.ensurePlayable()) return resetTear();
    if (!store.placeBet(tier.stake)) { toast(`Not enough ₿ for a ${tier.name}.`); return resetTear(); }
    busy = true;
    phase = 'tearing';
    paint();
    const rarities = drawPack(tier, randInt);
    const cards = rarities.map((r) => {
      const pool = creaturesOf(r, set.id);
      return { rarity: r, creature: pool[randInt(pool.length)] };
    });
    pending = { tier, set, stake: tier.stake, cards, idx: 0, settled: false };
    owed.set(() => settle()); // leaving, or closing the tab, pays the whole pack
    message.className = 'dice-message';
    message.textContent = 'Ripping…';
    // a crinkling tear: three quick scratches
    sfx('scratch');
    if (!reducedMotion()) [110, 230].forEach((ms) => timers.add(setTimeout(() => sfx('scratch'), ms)));
    pack.style.setProperty('--tear', '1');
    pack.classList.add('torn');
    tearFx();
    await wait(640);
    if (dead) return;
    sfx('chip');
    await wait(300);
    if (dead) return;
    showDeck();
    busy = false;
    phase = 'deck';
    paint();
  }

  function resetTear() {
    if (pack) pack.style.setProperty('--tear', '0');
  }

  // ---- the deck: one face-down card at a time ----
  let cardEl = null;
  function showDeck() {
    const t = pending.tier;
    const back = h('div', { class: 'pr-back', 'aria-hidden': 'true' }, h('span', { class: 'pr-backshine' }));
    cardEl = h('div', { class: 'pr-card', role: 'button', tabindex: '0', 'aria-label': `Flip card ${pending.idx + 1} of ${SLOTS}`, 'data-tier': t.id, 'data-set': pending.set.id, 'data-last': String(pending.idx === SLOTS - 1) }, h('div', { class: 'pr-flip' }, back));
    cardEl.addEventListener('click', () => primary());
    cardEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); primary(); } });
    cardEl.addEventListener('pointermove', (e) => {
      if (reducedMotion()) return;
      const r = cardEl.getBoundingClientRect();
      const mx = (e.clientX - r.left) / r.width;
      const my = (e.clientY - r.top) / r.height;
      cardEl.style.setProperty('--mx', (mx * 100).toFixed(0) + '%');
      cardEl.style.setProperty('--my', (my * 100).toFixed(0) + '%');
      cardEl.style.setProperty('--ry', ((mx - 0.5) * 16).toFixed(1) + 'deg');
      cardEl.style.setProperty('--rx', ((0.5 - my) * 12).toFixed(1) + 'deg');
    });
    cardEl.classList.add(pending.idx === 0 ? 'rise' : 'deal');
    fx.clear();
    stage.replaceChildren(cardEl, fx.canvas);
    delete stage.dataset.charge;
    mainBtn.textContent = 'Flip';
    allBtn.hidden = false;
    binderBtn.hidden = true;
    message.textContent = `Card ${pending.idx + 1} of ${SLOTS}. Tap to flip. The rarest card comes last.`;
    if (!isModalOpen()) cardEl.focus({ preventScroll: true }); // an open dialog (the reality check) keeps the keys
  }

  const BEAT = [0, 0, 0, 900, 1300, 1800]; // the pause before a card of this rarity turns over
  async function flipNext(fast = false) {
    if (busy || !pending || pending.idx >= SLOTS || dead) return;
    busy = true;
    paint();
    const i = pending.idx;
    const card = pending.cards[i];
    const r = card.rarity;
    const el = cardEl;
    if (!fast && BEAT[r] && !reducedMotion()) {
      el.classList.add('charging');
      el.dataset.rarity = RARITY_IDS[r];
      stage.dataset.charge = RARITY_IDS[r];
      sfx('tension', BEAT[r]);
      if (fxOn()) { const { x, y } = centerOf(el); fx.rays(x, y, { color: r === 5 ? 'rainbow' : RARITY_LIGHT[r], ms: BEAT[r] + 500, strength: 0.3 + r * 0.07, count: 12 + r }); }
      // the set's own shapes hang round the shaking card while it waits (a few every 280 ms, more for a rarer card)
      const weather = fxOn() ? setInterval(() => { if (dead) return; const { x, y } = centerOf(el); fx.flavor(x + (Math.random() - 0.5) * 150, y + (Math.random() - 0.5) * 190, set.id, 3 + r, { speed: 110, life: 1.6 }); }, 280) : 0;
      await wait(BEAT[r]);
      clearInterval(weather);
      if (dead) return;
    }
    // is this creature new to the binder?
    const binder = readBinder(set.id);
    const fresh = !binder[card.creature.id];
    const completes = completesRarity(binder, card.creature);
    binder[card.creature.id] = (binder[card.creature.id] || 0) + 1;
    writeBinder(binder, set.id);
    const face = faceCard(card, fresh ? 'is-new' : '');
    if (fresh) face.append(h('span', { class: 'pr-new', text: 'NEW' }));
    else face.append(h('span', { class: 'pr-new pr-dupe', text: `×${binder[card.creature.id]} owned` }));
    el.querySelector('.pr-flip').append(face);
    el.classList.remove('charging');
    el.classList.add('flipped');
    el.removeAttribute('role');
    el.removeAttribute('tabindex');
    el.dataset.rarity = RARITY_IDS[r];
    el.setAttribute('aria-label', `${card.creature.name}, ${RARITIES[r].name}, pays ${mult(r)} times`);
    flipSound(r, fast);
    revealFx(r, el, fast);
    if (completes) toast(`Binder: every ${RARITIES[r].name} card found!`);
    if (completes && fxOn()) { const { x, y } = centerOf(el); fx.flavor(x, y, set.id, 70, { speed: 440 }); } // a finished rarity: a shower of the set's shapes
    pending.idx = i + 1;
    const shown = pending.cards.slice(0, pending.idx);
    const sumX = shown.reduce((a, c) => a + RARITIES[c.rarity].x, 0);
    totalEl.textContent = `Pack total so far ×${(sumX / 100).toFixed(2)}`;
    message.className = 'dice-message';
    message.textContent = `${card.creature.name}: ${RARITIES[r].name}, pays ×${mult(r)}.`;
    await wait(fast ? 0 : r >= 3 ? 1300 : 750);
    if (dead) return;
    // the card slides into its place in the row
    const pip = pips.children[i];
    pip.replaceChildren(faceCard(card, 'mini'));
    pip.classList.add('on');
    pip.setAttribute('role', 'button');
    pip.setAttribute('tabindex', '0');
    pip.setAttribute('aria-label', `View ${card.creature.name}, ${RARITIES[card.rarity].name}, pays ${mult(card.rarity)} times`);
    const mine = pending;
    const openIt = () => showCard(card, mine.cards.slice(0, mine.idx), i);
    pip.onclick = openIt;
    pip.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openIt(); } };
    if (pending.idx < SLOTS) {
      showDeck();
      busy = false;
      paint();
    } else {
      settle();
      busy = false;
      phase = 'done';
      paint();
      // the last card stops being a button as it turns: the keyboard moves on to "Rip another" instead of the top of the page
      if (!isModalOpen() && (document.activeElement === document.body || stage.contains(document.activeElement))) mainBtn.focus({ preventScroll: true });
    }
  }

  // the light that goes with a card turning over: more of it, and brighter, the rarer the card
  function revealFx(r, el, fast) {
    const again = (cls) => { stage.classList.remove(cls); void stage.offsetWidth; stage.classList.add(cls); };
    stage.dataset.pulled = RARITY_IDS[r];
    if (r >= 3) again('flash');
    if (r >= 4) again('shake');
    if (!fxOn() || (fast && r < 3)) return;
    const { x, y } = centerOf(el);
    const col = r === 5 ? 'rainbow' : RARITY_LIGHT[r];
    if (r >= 2) fx.rays(x, y, { color: col, ms: [0, 0, 900, 1300, 1900, 2800][r], strength: 0.22 + r * 0.08, count: 10 + r * 2 });
    fx.burst(x, y, { color: col, count: [5, 16, 30, 52, 90, 150][r], speed: 260 + r * 60, spread: Math.PI * 2, gravity: 380, kinds: r >= 4 ? ['star', 'spark', 'conf'] : ['spark', 'star'] });
    if (r === 5) fx.burst(x, y, { color: '#ffffff', count: 40, speed: 520, spread: Math.PI * 2, gravity: 200, kinds: ['star'], size: 1.4 });
    fx.flavor(x, y, set.id, [0, 0, 0, 14, 26, 44][r]); // the set's own shapes (petals, embers, bubbles ...) drift out of the card
  }

  function flipSound(r, fast) {
    if (r === 0 || r === 1) return sfx('card');
    if (fast && r < 3) return sfx('card');
    if (r === 2) return sfx('chime');
    if (r === 3) return sfx('shimmer');
    if (r === 4) return sfx('tier', 3);
    sfx('royal');
    sfx('tier', 4);
  }

  async function revealAll() {
    if (busy || !pending || phase !== 'deck') return;
    allBtn.hidden = true;
    while (pending && pending.idx < SLOTS && !dead) await flipNext(true);
  }

  // ---- paying out: when the last card turns, on Reveal all, or when the player leaves mid-reveal ----
  function settle() {
    if (!pending || pending.settled) return;
    owed.clear();
    pending.settled = true;
    const { stake, cards } = pending;
    const rarities = cards.map((c) => c.rarity);
    const ret = returnFor(stake, rarities);
    const total = packTotal(rarities) / 100;
    if (ret > 0) store.payout(ret);
    store.finishRound();
    if (dead) return;
    if (total > readBest()) rememberBest(total);
    visit.packs += 1; visit.byTier[pending.tier.id] = (visit.byTier[pending.tier.id] || 0) + 1; visit.staked += stake; visit.returned += ret;
    recent.unshift(total);
    recent.length = Math.min(recent.length, 5);
    totalEl.textContent = `Pack total ×${total.toFixed(2)}` + (recent.length > 1 ? ` · your last packs: ${recent.slice(1).map((x) => '×' + x.toFixed(2)).join(', ')}` : '');
    mainBtn.textContent = 'Rip another';
    allBtn.hidden = true;
    binderBtn.hidden = false; binderLabel();
    const best = Math.max(...rarities);
    if (ret <= stake) {
      sfx(ret < stake ? 'lose' : 'click');
      message.className = 'dice-message' + (ret < stake ? ' lose' : '');
      message.textContent = isQuietWin(ret, stake) ? `Pack total ×${total.toFixed(2)}. ${quietLine(ret, stake)}.` : `Pack total ×${total.toFixed(2)}.`;
    } else {
      sfx('cashout');
      message.className = 'dice-message win';
      message.textContent = `Pack total ×${total.toFixed(2)}. You win ${fmt(ret - stake)}.`;
      coinShower(best >= 3 ? 90 : 40);
      if (best >= 4 || ret >= 10 * stake) winBanner(best === 5 ? 'MYTHIC PULL' : best === 4 ? 'LEGEND PULL' : 'BIG PACK', ret - stake);
    }
    resultGlow(stage, ret, stake);
  }

  // ---- dialogs ----
  function rarestLine(binder) {
    const found = set.creatures.filter((c) => binder[c.id]);
    if (!found.length) return 'Rarest card found: none yet.';
    const top = found.reduce((a, c) => (c.rarity > a.rarity ? c : a));
    return `Rarest card found: ${top.name}, ${RARITIES[top.rarity].name}.`;
  }
  function heldText(c) { const n = readBinder(set.id)[c.id] || 0; return n === 0 ? 'none yet' : n === 1 ? '1 copy' : `${n} copies`; }
  async function showCard(card, list = null, at = 0) {
    const c = card.creature;
    const big = faceCard(card, 'big');
    const wrap = h('div', { class: 'pr-view', style: '--mx:50%;--my:50%' }, big);
    if (!reducedMotion()) {
      wrap.addEventListener('pointermove', (e) => {
        const r = wrap.getBoundingClientRect();
        wrap.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 100).toFixed(0) + '%');
        wrap.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 100).toFixed(0) + '%');
      });
    }
    const r = await modal({ title: `${c.name}, ${RARITIES[c.rarity].name}`, body: h('div', {}, wrap, h('p', { class: 'muted small', text: `Pays ×${mult(c.rarity)} of the stake. You hold ${heldText(c)}. A collection card: no value outside this game.` })), actions: [...(list && list.length > 1 ? [{ label: 'Previous', value: 'prev' }, { label: 'Next', value: 'next' }] : []), { label: 'Close', value: true, primary: true }] });
    if (list && list.length > 1 && (r === 'prev' || r === 'next')) {
      const to = (at + (r === 'next' ? 1 : list.length - 1)) % list.length;
      showCard(list[to], list, to);
    }
  }

  function showPaytable() {
    const rarityRows = RARITIES.map((r, i) => h('tr', {}, h('td', { text: r.name }), h('td', { text: `×${mult(i)}` }), h('td', { text: String(creaturesOf(i, set.id).length) })));
    const tierBlocks = TIERS.map((t) => {
      const cols = [t.slots[0], t.slots[3], t.slots[4]];
      const rows = RARITIES.map((r, i) => h('tr', {}, h('td', { text: r.name }), ...cols.map((w) => h('td', { text: pct(w[i]) }))));
      const chase = [3, 4, 5].map((i) => `${RARITIES[i].name} ${oneInText(chanceAtLeastOne(t, i))}`).join('\u00a0· ');
      return h('div', { class: 'pr-odds', id: `pr-odds-${t.id}` },
        h('h3', { text: `${t.name} · ${stakeText(t)}` }),
        h('p', { class: 'muted small pr-opened', text: `Opened this visit: ${visit.byTier[t.id] || 0}.` }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Card' }), h('th', { text: 'Slots 1-3' }), h('th', { text: 'Slot 4' }), h('th', { text: 'Slot 5' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted small', text: `Chance a pack holds at least one: ${chase}.` }),
        h('div', { class: 'pr-spread', role: 'table', 'aria-label': `${t.name} spread of pack totals` }, bandChances(t).map((p, i) => h('div', { class: 'pr-band', role: 'row' }, h('span', { class: 'pr-bl', role: 'cell', text: BANDS[i].label }), h('span', { class: 'pr-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.max(p * 100, p > 0 ? 1 : 0).toFixed(1)}%` })), h('span', { class: 'pr-bp', role: 'cell', text: (p * 100).toFixed(p < 0.001 ? 3 : 1) + '%' })))),
        h('p', { class: 'muted small', text: `Chance a pack pays back at least its stake: ${(chanceTotalAtLeast(t, 100) * 100).toFixed(1)}%. At least 5 times: ${(chanceTotalAtLeast(t, 500) * 100).toFixed(2)}%. The middle pack pays ×${(medianTotal(t) / 100).toFixed(2)}.` }));
    });
    modal({
      title: 'Pack Rip paytable',
      className: 'wide',
      body: h('div', { class: 'paytable pr-paytable' },
        h('p', { class: 'muted', text: `Set: ${set.name} (${set.creatures.length} cards). Every set has the same rarities and the same odds. ` + 'A pack holds five cards. A pack pays your stake times the sum of its five cards’ multiples, so a pack of five commons pays back about a quarter of the stake. Cards are shown rarest last.' }),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Rarity' }), h('th', { text: 'Pays' }), h('th', { text: 'Cards' }))), h('tbody', {}, rarityRows)),
        h('p', { class: 'muted small', text: 'Which creature of a rarity you get is random and changes nothing: every card of a rarity pays the same. Each slot below is drawn on its own from these odds. Slot 4 never holds a common; slot 5 never holds a common or an uncommon.' }),
        h('div', { class: 'pr-jump', role: 'group', 'aria-label': 'Jump to a tier' }, TIERS.map((t) => h('button', { class: 'pr-filter', text: t.name.replace(' Pack', ''), onclick: (e) => {
          const target = e.currentTarget.closest('.pr-paytable').querySelector(`#pr-odds-${t.id}`);
          if (target) { target.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' }); const hd = target.querySelector('h3'); if (hd) { hd.setAttribute('tabindex', '-1'); hd.focus({ preventScroll: true }); } }
        } }))),
        tierBlocks,
        h('p', { class: 'honest', text: `Long-run return is 102%: on average a pack pays back ₿102 for every ₿100 wagered, in every tier, so the house loses money here over time. There is no pity timer and no hidden boost, each pack is independent. Any single session swings far from that.` }),
        h('p', { class: 'muted small', text: 'The cards are a collection for show. They have no value outside this game and cannot be sold, traded or cashed out.' })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  function showBinder() {
    const binder = readBinder(set.id);
    const owned = set.creatures.filter((c) => binder[c.id]).length;
    const most = set.creatures.filter((c) => binder[c.id]).sort((x, y) => binder[y.id] - binder[x.id] || x.id - y.id)[0];
    const cells = set.creatures.map((c) => {
      const n = binder[c.id] || 0;
      const cell = h('div', { class: `pr-bind r-${RARITY_IDS[c.rarity]}` + (n ? ' have' : ''), title: n ? c.name : 'Not found yet', ...(n ? {} : { role: 'img', 'aria-label': `Not found yet, ${RARITIES[c.rarity].name}` }) }, svgBox(c, thumbUrl(c)), h('span', { class: 'pr-bname', text: n ? c.name : '???' }), n > 1 ? h('i', { text: `×${n}` }) : null);
      if (n) {
        cell.setAttribute('role', 'button');
        cell.setAttribute('tabindex', '0');
        const foundList = () => set.creatures.filter((x) => readBinder(set.id)[x.id]).map((x) => ({ rarity: x.rarity, creature: x }));
        const openCell = () => { const l = foundList(); showCard({ rarity: c.rarity, creature: c }, l, l.findIndex((y) => y.creature.id === c.id)); };
        cell.onclick = openCell;
        cell.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openCell(); } };
      }
      return cell;
    });
    // a rarity filter: All, or one rarity
    const grid = h('div', { class: 'pr-binder' }, cells);
    let rarityPick = 0; let missingOnly = false;
    const applyFilter = () => cells.forEach((cell, n) => { cell.hidden = (rarityPick !== 0 && set.creatures[n].rarity !== rarityPick - 1) || (missingOnly && !!binder[set.creatures[n].id]); });
    const filterBtns = ['All', ...RARITIES.map((r) => r.name)].map((label, k) =>
      h('button', { class: 'pr-filter' + (k === 0 ? ' on' : '') + (k > 0 && creaturesOf(k - 1, set.id).every((c) => binder[c.id]) ? ' done' : ''), 'aria-pressed': k === 0 ? 'true' : 'false', ...(k > 0 && creaturesOf(k - 1, set.id).every((c) => binder[c.id]) ? { 'aria-label': `${label}, complete` } : {}), text: label, onclick: () => {
        filterBtns.forEach((b, j) => { b.classList.toggle('on', j === k); b.setAttribute('aria-pressed', j === k ? 'true' : 'false'); });
        rarityPick = k; applyFilter();
      } }));
    const missBtn = h('button', { class: 'pr-filter pr-missing', 'aria-pressed': 'false', text: 'Missing only', onclick: () => {
      missingOnly = !missingOnly; missBtn.classList.toggle('on', missingOnly); missBtn.setAttribute('aria-pressed', missingOnly ? 'true' : 'false'); applyFilter();
    } });
    let byPulls = false;
    const sortBtn = h('button', { class: 'pr-filter pr-sort', 'aria-pressed': 'false', text: 'Most pulled', onclick: () => {
      byPulls = !byPulls; sortBtn.classList.toggle('on', byPulls); sortBtn.setAttribute('aria-pressed', byPulls ? 'true' : 'false');
      const order = set.creatures.map((c, n) => n).sort((x, y) => (binder[set.creatures[y].id] || 0) - (binder[set.creatures[x].id] || 0) || x - y);
      cells.forEach((cell, n) => { cell.style.order = byPulls ? String(order.indexOf(n)) : ''; });
    } });
    modal({
      title: `Binder: ${owned} of ${set.creatures.length} found`,
      className: 'wide',
      body: h('div', { class: 'pr-binder-wrap' }, h('div', { class: 'pr-bannerbox' }, h('img', { class: 'pr-banner', src: `assets/packrip/${set.id}/banner.webp`, alt: '', width: '960', height: '240', draggable: 'false', decoding: 'async' }), ...(owned === set.creatures.length ? [h('img', { class: 'pr-complete', src: 'assets/packrip/seal-complete.webp', alt: 'Set complete', width: '256', height: '256', draggable: 'false', decoding: 'async' })] : [])), h('div', { class: 'pr-filters' }, [...filterBtns, missBtn, sortBtn]), h('p', { class: 'pr-setline muted small', text: `${set.name} set, cards ${set.code}-001 to ${set.code}-${String(set.creatures.length).padStart(3, '0')}. Switch sets with the packs beside the pack.` }), h('p', { class: 'pr-best muted small', text: (readBest() ? `Your best pack ${bestSaved() ? 'in this browser' : 'for this visit'}: ×${readBest().toFixed(2)}` : 'Your best pack will show here.') + (most ? ` · Most pulled: ${most.name} ×${binder[most.id]}` : '') }), h('p', { class: 'pr-rarest muted small', text: rarestLine(binder) }), h('p', { class: 'pr-visit muted small', text: visit.packs ? `This visit: ${visit.packs} pack${visit.packs === 1 ? '' : 's'}, wagered ${fmt(visit.staked)}, returned ${fmt(visit.returned)} (${visit.returned >= visit.staked ? '+' : '-'}${fmt(Math.abs(visit.returned - visit.staked))}).` : 'This visit: no packs opened yet.' }), h('p', { class: 'pr-progress muted small', text: RARITIES.map((r, i) => `${r.name} ${creaturesOf(i, set.id).filter((c) => binder[c.id]).length}/${creaturesOf(i, set.id).length}`).join(' · ') }), grid, h('p', { class: 'muted small', text: (binderSaved(set.id) ? 'Cards you pull are kept in this browser only.' : 'Cards are kept for this visit only: this browser is not saving them.') + ' They are for show: they have no value and cannot be traded or cashed out.' })),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  showPack();
  root.append(
    h('section', { class: 'game packrip' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Pack Rip' }), headSub, h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      tierRow,
      stage,
      pips,
      totalEl,
      message,
      h('div', { class: 'pr-actions' }, mainBtn, allBtn, binderBtn),
      h('p', { class: 'hint', text: `Five cards a pack, rarest last. Each card pays a multiple of your stake; the pack pays their sum. A 102% return on every pack; the odds are in the Paytable. Space rips and flips.` }),
    ),
  );

  return {
    unmount() {
      dead = true;
      offSpace();
      timers.forEach(clearTimeout);
      fx.destroy();
      // leaving mid-reveal never loses a pack: it is paid as if every card had been turned
      owed.close();
    },
  };
}
