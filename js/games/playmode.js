// Turbo and Auto spins, shared by every slot machine.
//
// What the research said, and what this does about it:
//  - Speed is the biggest lever on how many rounds you play per hour. Real-money regulators (UK, Ontario) ban
//    turbo and autoplay outright. This is play money, so both are allowed, but only as opt-in tools with limits.
//  - Turbo and Auto both still count in Your numbers, and the reality check still applies to them.
//  - An Auto run always has a spin count and a loss limit (or No limit, which has none), locks your bet, and never
//    starts a spin that could take you past a set loss limit. It ends by itself on a big win, a bonus, a dialog, a reality check, or if you leave the tab.
//  - Wins that return no more than the bet are shown quietly (no fanfare, no win sound): that is a loss, not a win.
//  - One master switch in "Your numbers" turns both off at once. Turning it back on only takes effect tomorrow.
import { h, s, fmt, fmtSigned, fmtDuration, modal, toast, isModalOpen } from '../ui.js';
import * as store from '../store.js';

// Infinity is the infinite run: no spin count, so it ends only at the loss limit, a big win, a bonus feature, or Stop
export const SPIN_CHOICES = [10, 25, 50, Infinity];
// Units: ₿5, ₿10, ₿20, ₿50. Infinity is "No limit": the run has no loss limit, so it ends only at its spin count, a stop, or the other ends.
export const LOSS_CHOICES = [500, 1000, 2000, 5000, Infinity];
export const WIN_STOP_CHOICES = [10, 25, 50, 0]; // x the bet; 0 = never stop on a win

// Milliseconds. Turbo is about twice as fast as normal, never instant.
const PACE = {
  normal: { reel: 900, stagger: 280, reel3d: 1500, stagger3d: 380, delay3d: 60, count: 900, gap: 900, gapMiss: 450 },
  turbo: { reel: 480, stagger: 90, reel3d: 800, stagger3d: 140, delay3d: 25, count: 450, gap: 380, gapMiss: 160 },
};
export const isTurbo = () => store.turboOn();
export const pace = () => (isTurbo() ? PACE.turbo : PACE.normal);

/** A "win" that pays no more than the bet is a loss in disguise. It gets no celebration. */
export const isQuietWin = (total, bet) => total > 0 && total <= bet;
export const quietLine = (total, bet) => `Returned ${fmt(total)} of your ${fmt(bet)} bet`;

const REASON = {
  done: 'All spins played',
  loss: 'Stopped at your loss limit',
  bigwin: 'Stopped on a big win',
  feature: 'Stopped after a bonus feature',
  reality: 'Stopped for your reality check',
  broke: 'Not enough tokens for the next spin',
  user: 'You stopped it',
  dialog: 'Stopped because a dialog opened',
  hidden: 'Stopped because you left the tab',
  off: 'Turbo and Auto spins were switched off',
  break: 'Stopped because you are on a break',
  blocked: 'Could not start the next spin',
};

const bolt = () => s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: 'M13.5 1 4 14h6.5L9 23l11-14h-6.8z' }));
const repeat = () => s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: 'M17 1l4 4-4 4V6H7a3 3 0 0 0-3 3v1H2V9a5 5 0 0 1 5-5h10V1zM7 23l-4-4 4-4v3h10a3 3 0 0 0 3-3v-1h2v1a5 5 0 0 1-5 5H7v3z' }));

/**
 * Builds the Turbo and Auto controls for one machine.
 *   spin({ auto })  plays one round and resolves { spun, bet, total, feature }
 *   getBet()        the current total bet
 *   ready()         optional: false while a 3D scene is still loading
 * Returns { el, attach, press, busy, refresh, isAuto, finish, destroy }.
 */
export function createPlayControls({ ctx, spin, spinBtn, getBet, ready = () => true, keepLine = 'The Paytable states how much the machine pays back on average.' }) {
  let run = null; // the active auto run
  let dead = false;
  let isBusy = false;
  let cabinet = null;
  let timer = 0;

  const turboBtn = h('button', { class: 'pm-btn pm-turbo', type: 'button', 'aria-pressed': 'false', title: 'Turbo: reels spin about twice as fast', onclick: toggleTurbo }, bolt(), h('span', { text: 'Turbo' }));
  const autoBtn = h('button', { class: 'pm-btn pm-auto', type: 'button', title: 'Play a set number of spins for you, with a loss limit', onclick: openSetup }, repeat(), h('span', { text: 'Auto spins' }));
  const tag = h('span', { class: 'tag', text: 'AUTO' });
  const left = h('span', { class: 'pm-left' });
  const net = h('span', { class: 'pm-net' });
  const time = h('span', { class: 'pm-time' });
  const stopBtn = h('button', { class: 'pm-stop', type: 'button', text: 'Stop', onclick: () => stopRun('user') });
  const status = h('div', { class: 'pm-status', hidden: true }, tag, left, net, time, stopBtn);
  const note = h('div', { class: 'pm-note' });
  const live = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  const el = h('div', { class: 'pm-tools' }, h('div', { class: 'pm-row' }, turboBtn, autoBtn), status, note, live);

  const runNet = () => {
    const se = store.getSession();
    return se.won - run.baseWon - (se.wagered - run.baseWagered);
  };

  function paint() {
    const allowed = store.quickAllowed();
    const turbo = store.turboOn();
    turboBtn.setAttribute('aria-pressed', String(turbo));
    turboBtn.classList.toggle('on', turbo);
    turboBtn.disabled = !allowed;
    autoBtn.disabled = !allowed || !!run || isBusy || !ready(); // a run started before the game is ready cannot place its first spin
    el.classList.toggle('off', !allowed);
    if (!allowed) note.textContent = 'Turbo and Auto spins are switched off. Switch them back on in Your numbers; that takes effect tomorrow.';
    if (run) {
      spinBtn.classList.add('is-stop');
      spinBtn.textContent = run.stop ? '…' : 'STOP';
      spinBtn.disabled = !!run.stop;
      spinBtn.setAttribute('aria-label', 'Stop auto spins');
    } else {
      spinBtn.classList.remove('is-stop');
      spinBtn.removeAttribute('aria-label');
      spinBtn.textContent = isBusy ? '…' : 'SPIN';
      spinBtn.disabled = isBusy || !ready();
    }
    cabinet?.classList.toggle('auto-on', !!run);
    if (run && !allowed) stopRun('off');
  }

  function renderStatus() {
    if (!run) {
      status.hidden = true;
      return;
    }
    status.hidden = false;
    status.classList.toggle('endless', run.total === Infinity); // an infinite run shows a slow sweep (css/scene.css, round thirteen)
    // the cabinet's bulbs brighten on a finite run's last spin, so the close of the run shows (css/scene.css, round fifteen)
    status.closest('.cabinet')?.classList.toggle('closing', run.total !== Infinity && run.left === 1);
    left.textContent = run.stop ? 'Stopping after this spin…' : run.total === Infinity ? `${run.played} spin${run.played === 1 ? '' : 's'} played, no spin limit` : `${run.left} of ${run.total} spins left`;
    const n = runNet();
    net.textContent = `Run ${fmtSigned(n)}`;
    net.className = 'pm-net ' + (n > 0 ? 'up' : n < 0 ? 'down' : '');
    time.textContent = fmtDuration(Date.now() - run.start);
  }

  function toggleTurbo() {
    if (!store.quickAllowed()) return;
    store.setTurbo(!store.turboOn());
    note.textContent = store.turboOn() ? 'Turbo is on. Rounds go faster, and every round still counts in Your numbers.' : '';
  }

  function stopRun(reason) {
    if (!run || run.stop) return;
    run.stop = reason;
    run.wake?.();
    paint();
    renderStatus();
  }

  const wait = (ms) =>
    new Promise((resolve) => {
      const t = setTimeout(resolve, ms);
      run.wake = () => {
        clearTimeout(t);
        resolve();
      };
    });

  async function startRun(cfg) {
    const se = store.getSession();
    run = { ...cfg, total: cfg.spins, left: cfg.spins, played: 0, start: Date.now(), baseWagered: se.wagered, baseWon: se.won, stop: null, wake: null };
    note.textContent = '';
    live.textContent = `Auto spins started: ${cfg.spins === Infinity ? 'no spin limit' : `up to ${cfg.spins} spins`}, ${cfg.loss === Infinity ? 'no loss limit' : `loss limit ${fmt(cfg.loss)}`}.`;
    timer = setInterval(renderStatus, 1000);
    paint();
    renderStatus();
    let reason = 'done';
    try {
      while (run.left > 0) {
        if (dead) {
          reason = 'user';
          break;
        }
        if (run.stop) {
          reason = run.stop;
          break;
        }
        if (document.visibilityState !== 'visible') {
          reason = 'hidden';
          break;
        }
        if (isModalOpen()) {
          reason = 'dialog';
          break;
        }
        if (store.realityDue()) {
          reason = 'reality';
          break;
        }
        // A break and an empty purse each stop the run with their own line; both are checked before the spin.
        const lock = store.lockReason();
        if (lock) {
          reason = lock.kind === 'break' ? 'break' : 'broke';
          break;
        }
        const bet = getBet();
        if (store.getState().balance < bet) {
          reason = 'broke';
          break;
        }
        // Never start a spin that could take the run past its loss limit.
        if (runNet() - bet < -run.loss) {
          reason = 'loss';
          break;
        }
        const res = await spin({ auto: true });
        if (!res?.spun) {
          reason = 'blocked';
          break;
        }
        run.left -= 1;
        run.played += 1;
        renderStatus();
        if (run.winStop && res.total >= res.bet * run.winStop) {
          reason = 'bigwin';
          break;
        }
        if (run.stopOnFeature && res.feature) {
          reason = 'feature';
          break;
        }
        if (run.left <= 0) break;
        await wait(res.total > 0 ? pace().gap : pace().gapMiss);
        // Let a big-win screen finish before the next spin (it only shows if "stop on a big win" is off or set higher).
        for (let i = 0; i < 40 && document.querySelector('.bw') && !run.stop; i++) await wait(120);
      }
    } finally {
      clearInterval(timer);
      const n = runNet();
      const summary = `${REASON[reason] || 'Stopped'}. ${run.played} spin${run.played === 1 ? '' : 's'}, ${fmtSigned(n)} in ${fmtDuration(Date.now() - run.start)}.`;
      run = null;
      note.textContent = summary;
      live.textContent = 'Auto spins ended. ' + summary;
      paint();
      renderStatus();
    }
  }

  async function openSetup() {
    if (run || isBusy || dead || !store.quickAllowed()) return;
    if (!ctx.ensurePlayable()) return;
    const bet = getBet();
    const losses = LOSS_CHOICES.filter((v) => v >= bet);
    if (!losses.length) {
      toast('Lower your bet first: the loss limit has to cover at least one spin.');
      return;
    }
    note.textContent = '';
    // The default is the smallest finite limit of at least four spins, so "No limit" is only ever picked by hand (or when no finite limit covers the bet).
    const finiteLosses = losses.filter(Number.isFinite);
    const pick = { spins: 10, loss: finiteLosses.find((v) => v >= bet * 4) ?? finiteLosses[finiteLosses.length - 1] ?? Infinity, winStop: 10, stopOnFeature: true };
    const summary = h('p', { class: 'honest pm-summary' });
    const groups = [];
    const sync = () => {
      groups.forEach((g) => g());
      const endless = pick.spins === Infinity;
      summary.classList.toggle('pm-summary-endless', endless); // set apart by a gold rule in the Gem Rush setup (round sixteen, JA)
      summary.textContent =
        (endless
          ? `At ${fmt(bet)} a spin, there is no spin limit: the run goes on until a stop below ends it. `
          : `At ${fmt(bet)} a spin, ${pick.spins} spins put up to ${fmt(bet * pick.spins)} through the machine. `) +
        (pick.loss === Infinity
          ? 'There is no loss limit: this run goes on until a stop below or its spin count ends it, or your balance runs out. '
          : `You cannot lose more than ${fmt(pick.loss)} in this run: it stops before any spin that could pass that. `) +
        keepLine;
    };
    const group = (label, values, key, show) => {
      const btns = values.map((v) => h('button', { type: 'button', class: 'pm-opt' + (v === Infinity ? ' pm-endless' : ''), text: show(v), onclick: () => { pick[key] = v; sync(); } }));
      groups.push(() => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(pick[key] === values[i]))));
      return h('div', { class: 'pm-group' }, h('div', { class: 'pm-label', text: label }), h('div', { class: 'pm-opts', role: 'group', 'aria-label': label }, btns));
    };
    const feature = h('input', { type: 'checkbox', checked: true, onchange: () => { pick.stopOnFeature = feature.checked; } });
    const body = h(
      'div',
      { class: 'pm-setup' },
      group('Number of spins', SPIN_CHOICES, 'spins', (v) => (v === Infinity ? 'Infinite' : String(v))),
      group('Stop if I am down', losses, 'loss', (v) => (v === Infinity ? 'No limit' : fmt(v))),
      group('Stop on a single win of', WIN_STOP_CHOICES, 'winStop', (v) => (v ? `${v}× my bet` : 'Never')),
      h('label', { class: 'pm-check' }, feature, ' Stop after a bonus feature'),
      summary,
      h('p', { class: 'muted small', text: 'Your bet stays locked during the run. It also ends if you leave this tab, open a dialog, or a reality check comes up. Press Stop or Space at any time.' }),
    );
    sync();
    const ok = await modal({ title: 'Auto spins', className: 'pm-modal', body, actions: [{ label: 'Start', value: true, primary: true }, { label: 'Cancel', value: false, subtle: true }] });
    if (ok && !dead && !run && !isBusy) startRun({ ...pick });
  }

  const onHide = () => {
    if (document.visibilityState !== 'visible') stopRun('hidden');
  };
  const onKey = (e) => {
    if (e.key === 'Escape' && run) stopRun('user');
  };
  document.addEventListener('visibilitychange', onHide);
  document.addEventListener('keydown', onKey);
  const unsub = store.subscribe(paint);
  paint();

  return {
    el,
    /** Give the controls the cabinet element so the bet stepper can be locked during a run. */
    attach(cab) {
      cabinet = cab;
      paint();
    },
    /** The Spin button and the Space key both go through here: Spin normally, Stop during an auto run. */
    press() {
      if (run) return stopRun('user');
      if (isBusy || dead) return undefined;
      note.textContent = '';
      return spin({ auto: false });
    },
    busy(on) {
      isBusy = on;
      paint();
    },
    refresh: paint,
    isAuto: () => !!run,
    /** Call at the end of every round so "Your numbers" can show Turbo and Auto use. */
    finish(opts = {}) {
      store.finishRound({ fast: store.turboOn(), auto: !!opts.auto });
    },
    destroy() {
      dead = true;
      run?.wake?.();
      if (run) run.stop = 'user';
      clearInterval(timer);
      unsub();
      document.removeEventListener('visibilitychange', onHide);
      document.removeEventListener('keydown', onKey);
    },
  };
}
