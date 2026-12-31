// Bingo, free play: a 5x5 card, balls called from 1 to 75, and BINGO when a row, column or diagonal is complete. Nothing is staked
// or paid. Auto-dab marks each called number for you; turn it off to tap your own squares. The rules are in bingo-rules.js and
// are checked in tools/check-bingo.mjs.
import { h, onSpace, reducedMotion, isModalOpen } from '../ui.js';
import { sfx } from '../audio.js';
import { resultGlow, chipBurst } from '../fx.js';
import { randInt } from '../rng.js';
import { makeCard, drawOrder, completedLines, LETTERS, LINES, FREE, ballName } from './bingo-rules.js';

const CALL_MS = 1100;
const BEST_KEY = 'freeplay.bingo.best';
const random = () => randInt(1_000_000) / 1_000_000;

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
};
const writeBest = (n) => {
  try {
    localStorage.setItem(BEST_KEY, String(n));
  } catch {
    /* not saved: fine */
  }
};

export function mount(root, ctx) {
  let card = makeCard(random);
  let order = drawOrder(random);
  let calls = 0; // balls called so far
  let called = new Set(); // numbers called
  let dabbed = new Set(); // numbers the player dabbed by hand (manual mode)
  let autoDab = true;
  let autoCall = false;
  let won = false;
  let timer = 0;
  let wins = 0;
  let best = readBest();
  let alive = true;
  const offSpace = onSpace(() => call());

  const letters = LETTERS.map((l) => h('span', { class: 'bg-letter', text: l }));
  const cells = card.map((_, i) => {
    const btn = h('button', { class: 'bg-cell', type: 'button', onclick: () => tap(i) });
    return btn;
  });
  const board = h('div', { class: 'bg-card', role: 'grid', 'aria-label': 'Bingo card' }, h('div', { class: 'bg-head' }, letters), h('div', { class: 'bg-grid' }, cells));
  const ball = h('div', { class: 'bg-ball', 'aria-live': 'polite', text: '–' });
  const history = h('div', { class: 'bg-history', 'aria-label': 'Recent calls' });
  const message = h('div', { class: 'dice-message', text: 'Press Call to draw the first ball.' });
  const countEl = h('span', { class: 'gs-score', text: '0' });
  const bestEl = h('span', { class: 'gs-best', text: 'Quickest bingo ' + (best || '–') });
  const winsEl = h('span', { class: 'gs-best', text: 'Bingos 0' });
  const callBtn = h('button', { class: 'btn btn-primary big', type: 'button', text: 'Call', onclick: () => call() });
  const autoBtn = h('button', { class: 'btn btn-ghost', type: 'button', 'aria-pressed': 'false', text: 'Auto call', onclick: () => toggleAuto() });
  const dabInput = h('input', { type: 'checkbox', checked: true, 'aria-label': 'Auto-dab called numbers' });
  dabInput.addEventListener('change', () => {
    // turning auto-dab on can complete a line, so it is a play too
    if (!ctx.ensureNoBreak()) {
      dabInput.checked = autoDab;
      return;
    }
    autoDab = dabInput.checked;
    dabbed = new Set();
    checkWin();
    paint();
  });
  const newBtn = h('button', { class: 'btn btn-ghost', type: 'button', text: 'New card', onclick: () => newCard() });

  const marksOf = () => (autoDab ? called : dabbed);

  function isMarkedCell(i) {
    const v = card[i];
    return v === FREE || marksOf().has(v);
  }

  function tap(i) {
    if (won || autoDab || !ctx.ensureNoBreak()) return;
    const v = card[i];
    if (v === FREE || !called.has(v)) {
      message.className = 'dice-message lose';
      message.textContent = v === FREE ? 'The center is free.' : `${ballName(v)} has not been called yet.`;
      return;
    }
    if (dabbed.has(v)) dabbed.delete(v);
    else {
      dabbed.add(v);
      sfx('click');
    }
    checkWin();
    paint();
  }

  function checkWin() {
    if (won) return;
    const done = completedLines(card, marksOf());
    if (done.length) {
      won = true;
      wins++;
      stopAuto();
      if (!best || calls < best) {
        best = calls;
        writeBest(best);
      }
      sfx('big');
      resultGlow(root, 2, 1); // a completed line glows as a win, and the coins fly (item 185; free play, no money)
      chipBurst(root);
      message.className = 'dice-message win';
      message.textContent = `BINGO after ${calls} ${calls === 1 ? 'ball' : 'balls'}!`;
      winsEl.textContent = `Bingos ${wins}`;
      bestEl.textContent = 'Quickest bingo ' + best;
    }
  }

  function call() {
    if (!ctx.ensureNoBreak()) {
      stopAuto(); // the auto caller's next tick ends it here
      paint();
      return;
    }
    if (won || calls >= 75) {
      if (!won) {
        message.className = 'dice-message';
        message.textContent = 'All 75 balls are out. Start a new card.';
        stopAuto();
      }
      return;
    }
    const n = order[calls];
    calls++;
    called.add(n);
    countEl.textContent = String(calls);
    ball.textContent = ballName(n);
    ball.classList.remove('pop');
    void ball.offsetWidth;
    ball.classList.add('pop');
    history.prepend(h('span', { class: 'bg-chip', text: ballName(n) }));
    while (history.children.length > 8) history.lastChild.remove();
    sfx('tick');
    if (card.includes(n)) {
      message.className = 'dice-message';
      message.textContent = autoDab ? `${ballName(n)} is on your card.` : `${ballName(n)} is on your card. Tap it to dab.`;
    } else {
      message.className = 'dice-message';
      message.textContent = '';
    }
    checkWin();
    paint();
  }

  // The caller never calls a ball behind a dialog (the reality check, a paytable) or while the tab is hidden: it stops, as playmode.js does.
  const awayFromTable = () => isModalOpen() || document.visibilityState !== 'visible';

  function toggleAuto() {
    if (autoCall) stopAuto();
    else {
      if (awayFromTable() || !ctx.ensureNoBreak()) return;
      autoCall = true;
      autoBtn.setAttribute('aria-pressed', 'true');
      autoBtn.textContent = 'Stop auto';
      if (!won) {
        call();
        timer = setInterval(() => {
          if (won || calls >= 75) stopAuto();
          else if (awayFromTable()) stopAuto();
          else call();
        }, reducedMotion() ? 300 : CALL_MS);
      }
    }
    paint();
  }

  function stopAuto() {
    autoCall = false;
    clearInterval(timer);
    timer = 0;
    autoBtn.setAttribute('aria-pressed', 'false');
    autoBtn.textContent = 'Auto call';
  }

  function newCard() {
    if (!ctx.ensureNoBreak()) return;
    stopAuto();
    card = makeCard(random);
    order = drawOrder(random);
    calls = 0;
    called = new Set();
    dabbed = new Set();
    won = false;
    history.replaceChildren();
    ball.textContent = '–';
    countEl.textContent = '0';
    message.className = 'dice-message';
    message.textContent = 'A new card. Press Call to draw the first ball.';
    paint();
  }

  function paint() {
    cells.forEach((btn, i) => {
      const v = card[i];
      btn.textContent = v === FREE ? 'FREE' : String(v);
      const marked = isMarkedCell(i);
      btn.classList.toggle('marked', marked && v !== FREE);
      btn.classList.toggle('free', v === FREE);
      btn.classList.toggle('called', v !== FREE && called.has(v));
      btn.classList.toggle('won', won && completedLines(card, marksOf()).some((li) => LINES[li].includes(i)));
    });
    callBtn.disabled = won || calls >= 75 || autoCall;
    autoBtn.disabled = won || calls >= 75;
    newBtn.disabled = false;
  }

  root.append(
    h(
      'section',
      { class: 'game bingo' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { text: 'Bingo' }), h('span', { class: 'muted small', text: 'Free play · no prizes' })),
      h(
        'div',
        { class: 'bg-stage', 'data-isle': 'solid' },
        h('div', { class: 'gs-hud' }, h('div', { class: 'gs-stat' }, h('span', { class: 'label', text: 'BALLS CALLED' }), countEl), h('div', { class: 'gs-stat gs-stat-right' }, bestEl, winsEl)),
        h('div', { class: 'bg-caller' }, h('div', { class: 'bg-ballwrap' }, ball), history),
        board,
        message,
      ),
      h(
        'div',
        { class: 'bg-console', 'data-isle': 'solid' },
        h('label', { class: 'bg-toggle' }, dabInput, ' Auto-dab called numbers'),
        h('div', { class: 'gs-actions' }, callBtn, autoBtn, newBtn),
      ),
      h('p', { class: 'hint', text: 'Call a ball, or let the caller run. A row, column or diagonal of five completes a bingo. With auto-dab on, the called numbers are marked for you; turn it off and tap your own numbers once they are called. Nothing here uses tokens or pays out.' }),
    ),
  );
  paint();
  return {
    unmount() {
      alive = false;
      offSpace();
      stopAuto();
    },
  };
}
