// Achievements: checked on every change to the store. Each one is earned once, stays earned, and grants a little XP.
// They read lifetime stats and arcade bests, so earning one never depends on something that can be reset.
import * as store from '../store.js';
import { toast, fmt, reducedMotion } from '../ui.js';
import { levelReveal } from '../fx.js';
import { levelTitle } from './levels.js';

const lvl = (st) => store.levelFor(st.xp);
// Different games played: table games with at least one round, plus mini-games with at least one play.
const minigameVariety = (st) => Object.values(st.arcade.counts || {}).filter((n) => n > 0).length;
const variety = (st) => Object.values(st.games || {}).filter((g) => g.rounds > 0).length + Object.values(st.arcade.counts || {}).filter((n) => n > 0).length;

export const ACHIEVEMENTS = [
  { id: 'first-round', name: 'First round', text: 'Play your first round.', xp: 10, test: (st) => st.stats.rounds >= 1 },
  { id: 'first-win', name: 'Winner', text: 'Win a round for the first time.', xp: 10, test: (st) => st.stats.wins >= 1 },
  { id: 'big-hit', name: 'Big hit', text: 'Win ₿50.00 or more in one round.', xp: 30, test: (st) => st.stats.biggestWin >= 5000 },
  { id: 'high-roller', name: 'High roller', text: 'Wager ₿1,000.00 in total.', xp: 50, test: (st) => st.stats.wagered >= 100000 },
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
  // The ids carry their first thresholds (500, 150, 120), which almost nobody could reach by playing. The ids stay, so unlocks stay.
  { id: 'reaction-500', name: 'Lightning', text: 'Score 350 or more in Quick Draw (a 250 ms average).', xp: 40, test: (st) => (st.arcade.best.reaction ?? 0) >= 350 },
  { id: 'sampler', name: 'Sampler', text: 'Play Whack-a-Gem, Stack Tower, Gem Pairs and Quick Draw at least once.', xp: 50, test: (st) => ['whack', 'stack', 'memory', 'reaction'].every((id) => st.arcade.best[id] != null) },
  { id: 'catch-150', name: 'Steady basket', text: 'Score 150 or more in Gem Catch.', xp: 40, test: (st) => (st.arcade.best.catch ?? 0) >= 150 },
  { id: 'chests-10', name: 'Chest keeper', text: 'Open ten daily chests.', xp: 50, test: (st) => (st.stats.chests || 0) >= 10 },
  { id: 'variety-10', name: 'Well traveled', text: 'Play ten different games.', xp: 50, test: (st) => variety(st) >= 10 },
  { id: 'quick-study', name: 'Quick study', text: 'Play five different mini-games.', xp: 20, test: (st) => minigameVariety(st) >= 5 },
  { id: 'stack-25', name: 'Skyscraper', text: 'Stack 25 slabs in Stack Tower.', xp: 60, test: (st) => (st.arcade.best.stack ?? 0) >= 25 },
  { id: 'strike-150', name: 'Dead center', text: 'Score 140 or more in High Striker.', xp: 40, test: (st) => (st.arcade.best.strike ?? 0) >= 140 },
  { id: 'echo-204', name: 'Perfect memory', text: 'Score 204 in Gem Echo (a perfect game).', xp: 40, test: (st) => (st.arcade.best.echo ?? 0) >= 204 },
  { id: 'dig-90', name: 'Gem finder', text: 'Score 90 in Gem Dig (all three gems).', xp: 40, test: (st) => (st.arcade.best.dig ?? 0) >= 90 },
  { id: 'weekly-3', name: 'Weekly sweep', text: 'Claim all three weekly challenges in one week.', xp: 50, test: (st) => (st.week?.claimed || []).length >= 3 },
  { id: 'memory-120', name: 'Flawless pairs', text: 'Score 108 or more in Gem Pairs (11 attempts or fewer).', xp: 50, test: (st) => (st.arcade.best.memory ?? 0) >= 108 },
  { id: 'lucky-day', name: 'Lucky day', text: "Open today's chest and claim today's pick on the same day.", xp: 25, test: (st) => !!st.pickDay && st.pickDay === st.chestDay },
  { id: 'chest-week', name: 'Chest week', text: 'Open five daily chests in one week.', xp: 30, test: (st) => (st.week?.chests || 0) >= 5 },
  { id: 'days-7', name: 'Week on the floor', text: 'Open the floor on seven different days.', xp: 25, test: (st) => (st.stats.days || 0) >= 7 },
  { id: 'days-30', name: 'Month on the floor', text: 'Open the floor on thirty different days.', xp: 75, test: (st) => (st.stats.days || 0) >= 30 },
  { id: 'pick-7', name: 'Pick regular', text: 'Claim the daily pick bonus on seven days.', xp: 50, test: (st) => (st.stats.picks || 0) >= 7 },
  { id: 'lockpick-80', name: 'Safecracker', text: 'Score 80 or more in Lockpick (three guesses or fewer).', xp: 40, test: (st) => (st.arcade.best.lockpick ?? 0) >= 80 },
];

// How far each count-based achievement has got: the value now, its goal, and how to say it. Achievements not listed here
// (a best score counted once, for example) show no fraction. A met goal unlocks through the normal check, so the
// fraction is only ever shown while the achievement is still locked.
const PROGRESS = {
  'first-round': { goal: 1, value: (st) => st.stats.rounds, unit: 'round' },
  'first-win': { goal: 1, value: (st) => st.stats.wins || 0, unit: 'win' },
  'big-hit': { goal: 5000, value: (st) => st.stats.biggestWin, money: true },
  'high-roller': { goal: 100000, value: (st) => st.stats.wagered, money: true },
  'rounds-100': { goal: 100, value: (st) => st.stats.rounds, unit: 'rounds' },
  'rounds-1000': { goal: 1000, value: (st) => st.stats.rounds, unit: 'rounds' },
  'time-1h': { goal: 60, value: (st) => Math.floor(st.stats.seconds / 60), unit: 'minutes' },
  'time-10h': { goal: 600, value: (st) => Math.floor(st.stats.seconds / 60), unit: 'minutes' },
  'daily-3': { goal: 3, value: (st) => st.stats.dailyClaims, unit: 'days' },
  'daily-30': { goal: 30, value: (st) => st.stats.dailyClaims, unit: 'days' },
  'level-5': { goal: 5, value: (st) => lvl(st), unit: 'level', unitFirst: true }, // "level 1 of 5", not "1 of 5 level"
  'level-10': { goal: 10, value: (st) => lvl(st), unit: 'level', unitFirst: true },
  'arcade-10': { goal: 10, value: (st) => st.arcade.plays, unit: 'games' },
  'whack-30': { goal: 30, value: (st) => st.arcade.best.whack ?? 0, unit: 'points' },
  'whack-100': { goal: 100, value: (st) => st.arcade.best.whack ?? 0, unit: 'points' },
  'stack-10': { goal: 10, value: (st) => st.arcade.best.stack ?? 0, unit: 'slabs' },
  'stack-25': { goal: 25, value: (st) => st.arcade.best.stack ?? 0, unit: 'slabs' },
  'strike-150': { goal: 140, value: (st) => st.arcade.best.strike ?? 0, unit: 'points' },
  'lockpick-80': { goal: 80, value: (st) => st.arcade.best.lockpick ?? 0, unit: 'points' },
  'pick-7': { goal: 7, value: (st) => st.stats.picks || 0, unit: 'days' },
  'days-7': { goal: 7, value: (st) => st.stats.days || 0, unit: 'days' },
  'days-30': { goal: 30, value: (st) => st.stats.days || 0, unit: 'days' },
  'chest-week': { goal: 5, value: (st) => st.week?.chests || 0, unit: 'chests' },
  'weekly-3': { goal: 3, value: (st) => (st.week?.claimed || []).length, unit: 'challenges' },
  'memory-120': { goal: 108, value: (st) => st.arcade.best.memory ?? 0, unit: 'points' },
  'echo-204': { goal: 204, value: (st) => st.arcade.best.echo ?? 0, unit: 'points' },
  'dig-90': { goal: 90, value: (st) => st.arcade.best.dig ?? 0, unit: 'points' },
  'match-100': { goal: 100, value: (st) => st.arcade.best.memory ?? 0, unit: 'points' },
  'reaction-500': { goal: 350, value: (st) => st.arcade.best.reaction ?? 0, unit: 'points' },
  'catch-150': { goal: 150, value: (st) => st.arcade.best.catch ?? 0, unit: 'points' },
  'variety-10': { goal: 10, value: (st) => variety(st), unit: 'games' },
  'quick-study': { goal: 5, value: (st) => minigameVariety(st), unit: 'mini-games' },
  'chests-10': { goal: 10, value: (st) => st.stats.chests || 0, unit: 'chests' },
  sampler: { goal: 4, value: (st) => ['whack', 'stack', 'memory', 'reaction'].filter((id) => st.arcade.best[id] != null).length, unit: 'games' },
};

/** "12 of 100 rounds" for a locked count-based achievement, or null when it has no fraction. A goal of one step has
 *  none: "Play your first round. 0 of 1 round." says the same thing twice. */
export function achievementProgress(id, st) {
  const p = PROGRESS[id];
  if (!p || p.goal <= 1) return null;
  const value = Math.min(p.value(st) || 0, p.goal);
  const show = (n) => (p.money ? fmt(n) : n.toLocaleString('en-US'));
  const count = `${show(value)} of ${show(p.goal)}`;
  return { value, goal: p.goal, text: p.money ? count : p.unitFirst ? `${p.unit} ${count}` : `${count} ${p.unit}` };
}

export const achievementCount = () => ACHIEVEMENTS.filter((a) => store.hasAchievement(a.id)).length;

// The groups the Progress page counts by. Every achievement is in one group; anything not listed falls into Other.
const GROUPS = {
  Floor: ['first-round', 'first-win', 'big-hit', 'high-roller', 'rounds-100', 'rounds-1000', 'time-1h', 'time-10h', 'level-5', 'level-10', 'variety-10', 'days-7', 'days-30'],
  Arcade: ['arcade-10', 'whack-30', 'whack-100', 'stack-10', 'stack-25', 'match-100', 'memory-120', 'reaction-500', 'sampler', 'catch-150', 'quick-study', 'strike-150', 'echo-204', 'dig-90', 'lockpick-80'],
  Daily: ['daily-3', 'daily-30', 'chests-10', 'chest-week', 'lucky-day', 'pick-7'],
  Weekly: ['weekly-3'],
};

/** The group an achievement id belongs to (Floor, Arcade, Daily, Weekly), or Other. */
export function groupOf(id) {
  return Object.keys(GROUPS).find((g) => GROUPS[g].includes(id)) ?? 'Other';
}

/** The mini-game each score achievement is earned in. */
export const PLAYS_AT = { 'whack-30': 'whack', 'whack-100': 'whack', 'stack-10': 'stack', 'stack-25': 'stack', 'match-100': 'memory', 'memory-120': 'memory', 'reaction-500': 'reaction', 'catch-150': 'catch', 'strike-150': 'strike', 'echo-204': 'echo', 'dig-90': 'dig', 'lockpick-80': 'lockpick' };

/** The first locked achievement of a group, in list order, or null when the group is done. Pure given the saved unlocks. */
export function nextInGroup(unlocked, group, defs = ACHIEVEMENTS) {
  return defs.find((a) => !unlocked[a.id] && (GROUPS[group] || []).includes(a.id)) ?? null;
}

/** The newest unlocked achievement in a group, or null when none is unlocked there. Pure given the unlock times. */
export function latestInGroup(unlocked, group, defs = ACHIEVEMENTS) {
  return defs.filter((a) => unlocked[a.id] && (GROUPS[group] || []).includes(a.id)).sort((a, b) => unlocked[b.id] - unlocked[a.id])[0] ?? null;
}

/** How many achievements of each group are unlocked, in display order: [{ name, got, total }]. Pure given the saved unlocks. */
export function groupCounts(unlocked, defs = ACHIEVEMENTS) {
  const groupOf = (id) => Object.keys(GROUPS).find((g) => GROUPS[g].includes(id)) ?? 'Other';
  const out = {};
  for (const a of defs) {
    const g = groupOf(a.id);
    out[g] ??= { name: g, got: 0, total: 0 };
    out[g].total += 1;
    if (unlocked[a.id]) out[g].got += 1;
  }
  return Object.values(out);
}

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
  // A change from another tab was swept there. Sweeping it here too would write from a tab that only needs to redraw.
  store.subscribe((_, remote) => { if (!remote) sweep(); });
  // Time on the floor grows without a store change (the once-a-second count redraws nothing), so it is looked at on its own.
  const looking = setInterval(sweep, 10000);
  looking?.unref?.(); // the Node checks must be able to finish
  // A level-up toast, once per level reached. Loading the page never toasts: it starts from the level already reached.
  let level = store.levelFor(store.getState().xp);
  store.subscribe((_, remote) => {
    const now = store.levelFor(store.getState().xp);
    if (now < level) level = now; // reset progress: each level is announced again on the way back up
    if (now > level) {
      level = now;
      // The toast also says how much XP the next level needs: "Level 3 · Regular. 75 XP to level 4."
      if (!remote && !store.getState().settings.quietToasts) {
        const title = levelTitle(now);
        const newTitle = title !== levelTitle(now - 1);
        const nextXp = store.xpForLevel(now + 1) - store.getState().xp;
        // the coin card takes the level toast's place (its layer sits over the card's slot); the toast stays when no card shows
        const shown = levelReveal(now, title, newTitle, reducedMotion() || !!store.getState().settings.reducedEffects, nextXp); // quiet toasts get none
        if (!shown) toast(`Level ${now} · ${title}${newTitle ? ', your new title' : ''}. ${nextXp} XP to level ${now + 1}.`);
      }
    }
  });
}
