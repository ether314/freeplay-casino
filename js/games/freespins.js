// The Free Spins screen, shared by the flat and 3D Gem Rush. The feature's outcome (freespins-math.js) is drawn before
// the first free spin; this only replays it, paying each spin as it is shown. Nothing here changes what you win.
import { h, fmt, countUp, sleep } from '../ui.js';
import { coinShower, winBanner } from '../fx.js';
import { sfx } from '../audio.js';
import { FS_AWARD } from './freespins-math.js';
import { pace, isQuietWin, quietLine } from './playmode.js';

const cell = (label, valueEl) => h('div', { class: 'fs-cell' }, h('span', { class: 'label', text: label }), valueEl);

/**
 * env: {
 *   fs        result of runFreeSpins()          stars   star count that triggered it      bet     total bet
 *   base      what the triggering spin already paid
 *   controls  playmode controls (pay)           kit     the machine's stage              winEl   the WIN readout
 *   spinTo(grid)         animate the reels to a grid and resolve when they stop
 *   showWins(wins, { quiet }), clear(), flash(cells)
 *   starCells(grid)      cells holding stars    alive() false once the player has left the machine
 * }
 * Resolves { total } (already paid by then).
 */
export async function playFreeSpins(env) {
  const { fs, bet, stars, base, controls, kit, winEl, spinTo, showWins, clear, flash, starCells, alive = () => true } = env;
  const award = FS_AWARD[Math.min(5, stars)];
  let granted = award;
  let running = 0;

  const left = h('span', { class: 'fs-val', text: String(award) });
  const mult = h('span', { class: 'fs-val fs-mult', text: '×1' });
  const tot = h('span', { class: 'fs-val', text: fmt(0) });
  const bar = h('div', { class: 'fs-bar' }, h('span', { class: 'fs-title', text: 'FREE SPINS' }), cell('SPINS LEFT', left), cell('MULTIPLIER', mult), cell('FEATURE WIN', tot));
  kit.cabinet.classList.add('fs');
  kit.cabinet.querySelector('.plaque')?.after(bar);

  kit.winLines.textContent = `${stars} Stars! ${award} Free Spins, and the multiplier climbs every spin.`;
  sfx('bonus');
  await sleep(pace().gap + 900);

  for (let i = 0; i < fs.spins.length; i++) {
    if (!alive()) return { total: fs.total };
    const sp = fs.spins[i];
    left.textContent = String(Math.max(0, granted - i));
    mult.textContent = `×${sp.mult}`;
    mult.classList.remove('pop');
    void mult.offsetWidth; // restart the pop animation
    mult.classList.add('pop');
    clear();
    kit.winLines.textContent = `Free spin ${i + 1}`;
    await spinTo(sp.grid);
    if (!alive()) return { total: fs.total };
    left.textContent = String(Math.max(0, granted - i - 1));

    if (sp.win > 0) {
      controls.pay(sp.win);
      running += sp.win;
      // Celebrate only once the whole round has paid more than it cost.
      const quiet = isQuietWin(base + running, bet);
      showWins(sp.wins, { quiet });
      countUp(tot, running, 450);
      countUp(winEl, base + running, 450);
      kit.winLines.textContent = quiet ? quietLine(base + running, bet) : `${sp.mult}× multiplier · ${fmt(sp.win)}`;
    } else {
      kit.winLines.textContent = 'No win on this spin.';
    }
    if (sp.added) {
      granted += sp.added;
      left.textContent = String(Math.max(0, granted - i - 1));
      flash(starCells(sp.grid));
      kit.winLines.textContent = `${sp.stars} Stars! +${sp.added} free spins`;
      sfx('bonus');
    }
    await sleep(sp.win > 0 || sp.added ? pace().gap + 250 : pace().gapMiss + 150);
  }

  const round = base + fs.total;
  kit.winLines.textContent = round > bet ? `Free Spins paid ${fmt(fs.total)}` : `Free Spins returned ${fmt(fs.total)}, less than your ${fmt(bet)} bet`;
  if (round > bet && fs.total >= bet * 10) {
    const mega = fs.total >= bet * 30;
    coinShower(mega ? 150 : 90);
    winBanner(mega ? 'MEGA WIN' : 'FREE SPINS', fs.total);
  }
  await sleep(1100);
  bar.remove();
  kit.cabinet.classList.remove('fs');
  return { total: fs.total };
}
