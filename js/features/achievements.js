// Achievements: checked on every change to the store. Each one is earned once, stays earned, and grants a little XP.
// They read lifetime stats and arcade bests, so earning one never depends on something that can be reset.
import * as store from '../store.js';
import { toast } from '../ui.js';
import { levelTitle } from './levels.js';

const lvl = (st) => store.levelFor(st.xp);
// Different games played: table games with at least one round, plus mini-games with at least one play.
const variety = (st) => Object.values(st.games || {}).filter((g) => g.rounds > 0).length + Object.values(st.arcade.counts || {}).filter((n) => n > 0).length;

export const ACHIEVEMENTS = [
  { id: 'first-round', name: 'First round', text: 'Play your first round.', xp: 10, test: (st) => st.stats.rounds >= 1 },
  { id: 'first-win', name: 'Winner', text: 'Win a round for the first time.', xp: 10, test: (st) => st.stats.won > 0 },
  { id: 'big-hit', name: 'Big hit', text: 'Win $50.00 or more in one round.', xp: 30, test: (st) => st.stats.biggestWin >= 5000 },
  { id: 'high-roller', name: 'High roller', text: 'Wager $1,000.00 in total.', xp: 50, test: (st) => st.stats.wagered >= 100000 },
  { id: 'rounds-100', name: 'Regular', text: 'Play 100 rounds.', xp: 25, test: (st) => st.stats.rounds >= 100 },
  { id: 'rounds-1000', name: 'Old hand', text: 'Play 1,000 rounds.', xp: 100, test: (st) => st.stats.rounds >= 1000 },
  { id: 'time-1h', name: 'An hour on the floor', text: 'Play for one hour in total.', xp: 25, test: (st) => st.stats.seconds >= 3600 },
  { id: 'time-10h', name: 'Night shift', text: 'Play for ten hours in total.', xp: 100, test: (st) => st.stats.seconds >= 36000 },
  { id: 'daily-3', name: 'Back again', text: 'Collect the daily tokens on three days.', xp: 15, test: (st) => st.stats.dailyClaims >= 3 },
  { id: 'daily-30', name: 'Devoted', text: 'Collect the daily tokens on 30 days.', xp: 75, test: (st) => st.stats.dailyClaims >= 30 },
  { id: 'level-5', name: 'Rising', text: 'Reach level 5.', xp: 40, test: (st) => lvl(st) >= 5 },
  { id: 'level-10', name: 'Floor boss', text: 'Reach level 10.', xp: 100, test: (st) => lvl(st) >= 10 },
  { id: 'arcade-10', name: 'Arcade regular', text: 'Finish 10 mini-games.', xp: 30, test: (st) => st.arcade.plays >= 10 },
  { id: 'whack-30', name: 'Quick hands', text: 'Score 30 or more in Whack-a-Gem.', xp: 25, test: (st) => (st.arcade.best.whack ?? 0) >= 30 },
  { id: 'whack-100', name: 'Gem hunter', text: 'Score 100 or more in Whack-a-Gem.', xp: 60, test: (st) => (st.arcade.best.whack ?? 0) >= 100 },
  { id: 'stack-10', name: 'Steady hand', text: 'Stack 10 slabs in Stack Tower.', xp: 25, test: (st) => (st.arcade.best.stack ?? 0) >= 10 },
  { id: 'match-100', name: 'Sharp eyes', text: 'Score 100 or more in Gem Pairs.', xp: 40, test: (st) => (st.arcade.best.memory ?? 0) >= 100 },
  { id: 'reaction-500', name: 'Lightning', text: 'Score 500 or more in Quick Draw (about 100 ms average).', xp: 40, test: (st) => (st.arcade.best.reaction ?? 0) >= 500 },
  { id: 'sampler', name: 'Sampler', text: 'Play all four mini-games at least once.', xp: 50, test: (st) => ['whack', 'stack', 'memory', 'reaction'].every((id) => st.arcade.best[id] != null) },
  { id: 'catch-150', name: 'Steady basket', text: 'Score 150 or more in Gem Catch.', xp: 40, test: (st) => (st.arcade.best.catch ?? 0) >= 150 },
  { id: 'chests-10', name: 'Chest keeper', text: 'Open ten daily chests.', xp: 50, test: (st) => (st.stats.chests || 0) >= 10 },
  { id: 'variety-10', name: 'Well travelled', text: 'Play ten different games.', xp: 50, test: (st) => variety(st) >= 10 },
  { id: 'stack-25', name: 'Skyscraper', text: 'Stack 25 slabs in Stack Tower.', xp: 60, test: (st) => (st.arcade.best.stack ?? 0) >= 25 },
];

export const achievementCount = () => ACHIEVEMENTS.filter((a) => store.hasAchievement(a.id)).length;

let ready = false;
function sweep() {
  const st = store.getState();
  for (const a of ACHIEVEMENTS) {
    if (store.hasAchievement(a.id) || !a.test(st)) continue;
    // Unlocking emits a change, which runs sweep() again; the achievement is already recorded by then, so nothing repeats.
    if (store.unlockAchievement(a.id, a.xp) && ready && !store.getState().settings.quietToasts) toast(`Achievement unlocked: ${a.name} (+${a.xp} XP)`);
  }
}

/** Call once at startup. Achievements earned before this page loaded are recorded quietly, with no toast. */
export function startAchievements() {
  sweep();
  ready = true;
  store.subscribe(sweep);
  // A level-up toast, once per level reached. Loading the page never toasts: it starts from the level already reached.
  let level = store.levelFor(store.getState().xp);
  store.subscribe(() => {
    const now = store.levelFor(store.getState().xp);
    if (now > level) {
      level = now;
      if (!store.getState().settings.quietToasts) toast(`Level ${now} · ${levelTitle(now)}`);
    }
  });
}
