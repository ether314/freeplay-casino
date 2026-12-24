// Small DOM and effects helpers (no framework, no build step).

// Amounts are stored as integer units: 100 units = ₿1.00 of play-money "crypto tokens".
// Change CURRENCY to change the symbol everywhere it is shown (chips, balances, copy).
export const CURRENCY = '₿';
export const fmt = (n) => CURRENCY +(Math.abs(n) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtNum = (n) => Math.round(n).toLocaleString('en-US');
export const fmtSigned = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmt(Math.abs(n));
export const fmtDuration = (ms) => {
  const t = Math.max(0, Math.ceil(ms / 1000));
  const hh = Math.floor(t / 3600);
  const mm = Math.floor((t % 3600) / 60);
  const ss = t % 60;
  return hh ? `${hh}h ${mm}m` : mm ? `${mm}m ${String(ss).padStart(2, '0')}s` : `${ss}s`;
};

// UI-1375-1: an odds phrase, "3 to 1" or "1,500 to 1", never breaks across a line: the spaces either side of "to" become no-break
// spaces (set 1375; the sweep is tools/ui/odds-split.cjs). Only digits on both sides of " to " are changed, so other copy is untouched.
export const noBreakOdds = (text) => (typeof text === 'string' ? text.replace(/(\d) to (\d)/g, '$1 to $2') : text);

/** h('div', { class, text, onclick, ...attrs }, ...children) */
// UI-1398-2: a heading keeps its last two words on one line, so a phone width never leaves one word alone ("Three Card Poker" at 320 px put "Poker" by itself)
export const lastWordsTogether = (text) => (typeof text === 'string' && text.trim().split(/\s+/).length >= 3 ? text.replace(/ (\S+)$/, '\u00a0$1') : text); // two-word titles (Cycle Count) stay breakable, so they can still sit beside the link

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'text') el.textContent = tag === 'h1' ? lastWordsTogether(noBreakOdds(v)) : noBreakOdds(v); // item 1480: a title keeps its last two words on one line
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid.nodeType ? kid : document.createTextNode(noBreakOdds(kid)));
  }
  // a result line ('dice-message', 'rl-result', 'message') is announced when its text changes (section 109)
  if (!el.hasAttribute('aria-live') && /(^|\s|-)(message|result)(\s|$)/.test(el.className || '')) el.setAttribute('aria-live', 'polite');
  return el;
}

/** SVG element helper. */
export function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const kid of kids.flat(Infinity)) if (kid) el.append(kid);
  return el;
}

export const isModalOpen = () => !!document.querySelector('.modal-backdrop');
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// noDefault (the reality check): no button is chosen for the player. The dialog itself takes the focus, so a stray Enter or Space
// presses nothing, and the buttons ignore clicks for the first 600 ms, so a tap already on its way cannot choose either.
export function modal({ title, body, actions = [{ label: 'OK', value: true, primary: true }], dismissible = true, className = '', noDefault = false }) {
  return new Promise((resolve) => {
    const openedAt = performance.now();
    // the control that had focus when the dialog opened ("Your numbers", a Paytable link): focus goes back there on close
    const opener = document.activeElement;
    const close = (value) => {
      document.removeEventListener('focusin', holdFocus); // before the focus goes back to the opener
      backdrop.remove();
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('hashchange', onHash);
      if (opener && opener.isConnected) opener.focus({ preventScroll: true });
      resolve(value);
    };
    const onKey = (e) => {
      if (e.key === 'Escape' && dismissible) return close(undefined);
      // a focus trap: a dialog is aria-modal, so Tab wraps between its first and last control and never reaches the page behind it
      if (e.key !== 'Tab') return;
      const list = [...box.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled && el.offsetParent !== null);
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      const inside = box.contains(document.activeElement) && document.activeElement !== box; // on the box itself, Tab starts at an end
      if (e.shiftKey && (document.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
    };
    // The other half of the trap: a screen behind the dialog that focuses one of its own buttons (a spin or a roll ending under the reality
    // check) is sent back, so Enter cannot play on behind it. Only the topmost dialog holds, so stacked ones do not pull against each other.
    let held = null; // the control inside the dialog that last had the focus
    const holdFocus = (e) => {
      if (!backdrop.isConnected) return document.removeEventListener('focusin', holdFocus);
      if (backdrop.contains(e.target)) { held = e.target; return; }
      if ([...document.querySelectorAll('.modal-backdrop')].pop() !== backdrop) return;
      (held && held.isConnected && !held.disabled ? held : noDefault ? box : box.querySelector('button'))?.focus({ preventScroll: true });
    };
    // UI-W445-1: a route change (the phone's Back gesture, a link) closes the dialog, so it never stays over the next screen
    const onHash = () => close(undefined);
    // UI-1773-1: a dialog with one button (its Close) puts the footer before the body, so the Close is the first control after the title in the DOM and on screen (the title row, at every width; css/app.css UI-1768-1). Dialogs with more buttons keep the footer last.
    const footer = h(
      'div',
      { class: 'modal-actions' },
      actions.map((a) =>
        h('button', {
          class: 'btn ' + (a.primary ? 'btn-primary' : a.subtle ? 'btn-subtle' : 'btn-ghost'),
          text: a.label,
          onclick: () => { if (!noDefault || performance.now() - openedAt >= 600) close(a.value); },
        }),
      ),
    );
    const bodyEl = h('div', { class: 'modal-body' }, body);
    const box = h(
      'div',
      { class: 'modal ' + className, role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
      h('h2', { text: title }),
      // the break screen's one button is not a Close: it goes under what it follows from (css/app.css)
      ...(actions.length === 1 && className !== 'lock' ? [footer, bodyEl] : [bodyEl, footer]),
    );
    const backdrop = h('div', { class: 'modal-backdrop', onclick: (e) => e.target === backdrop && dismissible && close(undefined) }, box);
    document.body.append(backdrop);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', holdFocus);
    window.addEventListener('hashchange', onHash);
    // preventScroll: focusing the button at the foot would scroll a tall dialog past its title
    if (noDefault) {
      box.tabIndex = -1;
      // with no button focused, a Space or Enter would go on to a game's own key handler behind the dialog: it stops here
      box.addEventListener('keydown', (e) => { if (e.target === box && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); e.stopPropagation(); } });
    }
    (noDefault ? box : box.querySelector('button'))?.focus({ preventScroll: true });
  });
}

// One polite live region, in the page from the start, so a screen reader announces each toast (section 109).
// It is also the column the toasts stack in (css/app.css), so two that arrive together never cover each other.
const liveRegion = h('div', { class: 'live-region', role: 'status', 'aria-live': 'polite' });
document.body.append(liveRegion);

// A browser clicks a focused button again and again while Enter is held, so one long press on Roll or Deal staked round after round
// (60 rounds of dice in three seconds): auto play with none of its limits. One press is one click. Space already clicks only on release.
document.addEventListener('keydown', (e) => {
  if (e.repeat && e.key === 'Enter' && e.target?.closest?.('button, [role="button"]')) e.preventDefault();
}, true);

export function toast(msg) {
  const t = h('div', { class: 'toast', text: msg });
  // the column starts just under the header, whose height varies (two rows on a phone and an upright tablet, one on a desktop)
  const bar = document.querySelector('.topbar');
  if (bar) liveRegion.style.setProperty('--toast-top', Math.ceil(bar.getBoundingClientRect().height) + 8 + 'px');
  liveRegion.append(t);
  setTimeout(() => t.classList.add('out'), 2200);
  setTimeout(() => t.remove(), 2700);
}

/** Animate an element's number from its last shown value to `to`. */
export function countUp(el, to, ms = 700) {
  const from = Number(el.dataset.v || 0);
  el.dataset.v = String(to);
  if (reducedMotion() || from === to) {
    el.textContent = fmt(to);
    return;
  }
  const t0 = performance.now();
  (function step(now) {
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = fmt(from + (to - from) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, reducedMotion() ? Math.min(ms, 60) : ms));

/**
 * sleep for a game's own deal: `live()` is checked when the timer fires, and once it returns false (the game's mount was
 * unmounted) the promise never resolves, so the deal's remaining effects (a flip, a result sound, a coin shower) do not
 * play on the next screen, even if the player comes back to the same route before the timer fires. The game passes a
 * mount-level flag, not the route, for that reason. The round itself is paid by owedRound's unmount, so nothing is lost
 * by stopping here.
 */
export const sleepHere = (ms, live) => new Promise((r) => {
  setTimeout(() => { if (live()) r(); }, reducedMotion() ? Math.min(ms, 60) : ms);
});

/**
 * Space bar as the main action of a game screen. Ignored while a button, field or link has focus (so those keep
 * their own Space behaviour), and while a dialog is open. Returns a function that removes the listener.
 */
let blurAfterClick = false;
/** A mouse click on a big action button leaves it focused, which would swallow Space. Drop that focus after a mouse click only. */
function installBlurAfterClick() {
  if (blurAfterClick) return;
  blurAfterClick = true;
  document.addEventListener('click', (e) => {
    if (e.detail === 0) return; // keyboard activation keeps focus
    const b = e.target?.closest?.('button.big, button.btn-primary');
    if (b) b.blur();
  });
}

export function onSpace(fn) {
  installBlurAfterClick();
  const handler = (e) => {
    if (e.key !== ' ' && e.code !== 'Space') return;
    if (e.target?.closest?.('button, input, select, textarea, a, [contenteditable]')) return;
    if (isModalOpen() || e.repeat) return;
    e.preventDefault();
    fn();
  };
  document.addEventListener('keydown', handler);
  return () => document.removeEventListener('keydown', handler);
}

// UI-L243-1: a game disables its main button while a round runs (Spin, Roll, Deal), and a disabled control drops the keyboard
// focus to the top of the page, so the next bet took about 55 Tab presses. This remembers the control that had focus. When that
// control is disabled while focus is on the page, and is enabled again later, focus goes back to it. It acts only when focus is
// on the page (never over a control the player moved to), so it cannot pull focus from anything else.
let focusOwner = null;
let pendingFocus = null;
document.addEventListener('focusin', (e) => { focusOwner = e.target; }, true);
// Games item 49: the same for a control that is hidden for the round (Hi-Lo's Deal, Scratch's Buy card) instead of disabled. When the
// control that had focus stays hidden (a Higher or Lower call at the end of a round), focus goes to the game's main button.
const gone = (el) => el.disabled || !!el.closest('[hidden]');
new MutationObserver(() => {
  const onPage = document.activeElement === document.body;
  if (focusOwner && gone(focusOwner) && (onPage || document.activeElement === focusOwner)) pendingFocus = focusOwner;
  if (!pendingFocus) return;
  if (!pendingFocus.isConnected) { pendingFocus = null; return; }
  let el = pendingFocus;
  if (el.closest('[hidden]')) el = el.closest('.game')?.querySelector('.btn-primary.big, .btn-spin');
  if (!el || gone(el)) return;
  if (el === pendingFocus && document.activeElement === el) return; // not dropped yet: the browser blurs a hidden control a little later
  pendingFocus = null;
  if (document.activeElement === document.body) el.focus({ preventScroll: true });
}).observe(document.body, { attributes: true, attributeFilter: ['disabled', 'hidden'], subtree: true });
