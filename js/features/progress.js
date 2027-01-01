// The Progress page (#/progress), and the reward strip and small progress card in the lobby: level, daily bonus, achievements,
// chip history and settings. Everything here is local and play money: XP and points never become tokens.
import * as store from '../store.js';
import { h, fmt, fmtSigned, modal, reducedMotion, toast } from '../ui.js';
import { sfx } from '../audio.js';
import { ACHIEVEMENTS, achievementCount, achievementProgress, groupCounts, PLAYS_AT } from './achievements.js';
import { WEEKLY_POOL, challengesFor, daysLeftInWeek, nextWeekStart, weekStart, weekValue } from './weekly.js';
import { LEVEL_TITLES, levelTitle } from './levels.js';
import { dailyPickId, PICK_XP } from './pick.js';
import { bestNote } from './arcade.js';
import { starsFor } from './medals.js';

const IMPORT_MAX_BYTES = 1024 * 1024; // a real export is well under 100 KB

const GAME_NAMES = { whack: 'Whack-a-Gem', stack: 'Stack Tower', memory: 'Gem Pairs', reaction: 'Quick Draw', catch: 'Gem Catch', echo: 'Gem Echo', strike: 'High Striker', lockpick: 'Lockpick', dig: 'Gem Dig' };
const ARCADE_IDS = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
const ARCADE_UNIT = { whack: 'points', stack: 'slabs', memory: 'points', reaction: 'points', catch: 'points', echo: 'points', strike: 'points', lockpick: 'points', dig: 'points' };
const KIND = { bet: 'Bet', win: 'Won', claim: 'Tokens added' }; // a claim is the daily tokens or the Add button, both added to the purse
const HISTORY_SHOWN = 8; // history rows shown until "Show all"
const HISTORY_PAGE = 40; // rows "Show all" opens, and how many each "Show older" adds
const count = (n, one, many = one + 's') => `${n || 0} ${(n || 0) === 1 ? one : many}`;
// The lifetime counters of each mini-game, each on its own line. A line at zero stays in the page but hidden.
const CAREER = {
  stack: [['pg-stack-slabs', 'slabs', (n) => `${count(n, 'slab')} stacked.`]],
  memory: [['pg-memory-games', 'memoryGames', (n) => `${count(n, 'game')} finished.`], ['pg-memory-pairs', 'pairs', (n) => `${count(n, 'pair')} found.`]],
  reaction: [['pg-reaction-games', 'reactionGames', (n) => `${count(n, 'game')} finished.`], ['pg-reaction-taps', 'taps', (n) => `${count(n, 'tap')}.`]],
  catch: [['pg-catch-games', 'catchGames', (n) => `${count(n, 'game')} finished.`], ['pg-catch-crowns', 'crowns', (n) => `${count(n, 'crown')} caught.`]],
  echo: [['pg-echo-rounds', 'echoRounds', (n) => `${count(n, 'round')} cleared.`]],
  lockpick: [['pg-lockpick-games', 'lockpickGames', (n) => `${count(n, 'game')} finished.`], ['pg-guesses', 'guesses', (n) => `${count(n, 'guess', 'guesses')} made.`], ['pg-lockpick-cracks', 'cracks', (n) => `${count(n, 'code')} cracked.`]],
  dig: [['pg-dig-gems', 'gems', (n) => `${count(n, 'gem')} found.`]],
};
const medalFor = (xp) => (xp >= 50 ? 'gold' : xp >= 25 ? 'silver' : 'bronze');


const levelBar = (xp) => {
  const level = store.levelFor(xp);
  const from = store.xpForLevel(level);
  const to = store.xpForLevel(level + 1);
  const pct = Math.min(100, Math.round(((xp - from) / (to - from)) * 100));
  return { level, pct, now: xp - from, need: to - from };
};

/** Totals per local day from the chip ledger: bets, wins, net (wins minus bets) and daily top-ups. Newest day first.
 *  Top-ups are not part of net: they are play money added by the daily tokens, not something won at a table. */
/** Today's arcade pick and whether its bonus is in, for the Today card. The game's name is a link to it. */
function pickLine(st) {
  const day = store.today();
  const id = dailyPickId(day);
  return h('p', { class: 'pg-pick-line' }, "Today's pick: ", h('a', { href: '#/' + id, text: GAME_NAMES[id] }), `. ${st.pickDay === day ? 'Bonus claimed today.' : `Play it for +${PICK_XP} XP, once.`}`);
}

/** A bar for a counted goal. */
function meter(value, goal, label) {
  const bar = h('i');
  bar.style.width = `${goal > 0 ? Math.min(100, Math.round((value / goal) * 100)) : 0}%`;
  return h('span', { class: 'pg-meter', role: 'progressbar', 'aria-label': label, 'aria-valuemin': '0', 'aria-valuenow': String(value), 'aria-valuemax': String(goal) }, bar);
}

/** The newest unlocked achievements, newest first: [{ def, when }]. Pure: takes the saved unlock times. */
export function recentAchievements(unlocked, defs = ACHIEVEMENTS, n = 3) {
  return defs
    .filter((a) => unlocked[a.id])
    .map((a) => ({ def: a, when: unlocked[a.id] }))
    .sort((x, y) => y.when - x.when)
    .slice(0, n);
}

/** The locked achievement closest to done, or null when all are unlocked. `share(a)` is how far along one is (0 to 1);
 *  among equals, such as a new player's row of noughts, the first in list order. Pure. */
export function nextAchievement(unlocked, defs = ACHIEVEMENTS, share = () => 0) {
  let next = null;
  let best = -1;
  for (const a of defs) {
    if (unlocked[a.id]) continue;
    const s = share(a);
    if (s > best) [next, best] = [a, s];
  }
  return next;
}
// Only a goal at least half way counts as close: before that the list order leads a new player through the first steps (a
// level or a day count starts above nothing, which would otherwise win on the first visit).
const shareDone = (st) => (a) => {
  const p = achievementProgress(a.id, st);
  return p && p.value * 2 >= p.goal ? p.value / p.goal : 0;
};

// The day an older best was set ("yesterday", "Feb 20"), for under it in the bests table. Today's has its own mark.
const setOn = (day) => {
  if (!day || day === store.today()) return null;
  const said = dayName(new Date(`${day}T12:00:00`));
  return said === 'Yesterday' ? 'yesterday' : said;
};

// When an achievement was unlocked: "today", "yesterday", else the full date (they can be years old).
const unlockedOn = (when) => {
  const day = new Date(when);
  const said = dayName(day);
  return said === 'Today' || said === 'Yesterday' ? said.toLowerCase() : day.toLocaleDateString();
};

/** "Today", "Yesterday", or the date ("Dec 3"), by the calendar day. */
export function dayName(date, now = new Date()) {
  if (date.toDateString() === now.toDateString()) return 'Today';
  if (date.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString()) return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/** `cut` is true once the ledger has dropped moves to stay within store.HISTORY_MAX (store's historyCut). Then its oldest day
 *  may be missing some of them: that row is marked `partial`. The flag cannot say which day lost moves, so the row is a hedge. */
export function dailyTotals(history, cut = false) {
  const byDay = new Map();
  for (const e of history) {
    const d = new Date(e.t);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const row = byDay.get(key) || { key, label: dayName(d), wagered: 0, won: 0, topups: 0, partial: false };
    if (e.k === 'bet') row.wagered += e.a;
    else if (e.k === 'win') row.won += e.a;
    else if (e.k === 'claim') row.topups += e.a;
    byDay.set(key, row);
  }
  const days = [...byDay.values()]
    .map((r) => ({ ...r, net: r.won - r.wagered }))
    .sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
  if (cut && days.length) days[days.length - 1].partial = true; // the oldest day, last after the sort
  return days;
}

/** This week's three challenges: progress toward each, and a claim button once its goal is met. Each is claimed once. */
/** "Last opened Nov 20." for a YYYY-MM-DD day, or '' when no chest has been opened. Pure. */
export function lastChestLine(day) {
  if (!day) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const [, m, d] = day.split('-').map(Number);
  return `Last opened ${months[m - 1]} ${d}.`;
}

/** "3 chests this week." or '' when none were opened this week. Pure. */
export function chestsWeekLine(n) {
  if (!n) return '';
  return `${n} ${n === 1 ? 'chest' : 'chests'} this week.`;
}

/** "All games: 9 plays." across every mini-game, or "All games: 0 plays." when none has been played. Pure. */
export function arcadeAllPlaysLine(counts) {
  const total = Object.values(counts || {}).reduce((sum, n) => sum + (n || 0), 0);
  return `All games: ${total} ${total === 1 ? 'play' : 'plays'}.`;
}

/** How many days the floor has been opened: "5 days on the floor." */
function daysLine(n) {
  return `${n} ${n === 1 ? 'day' : 'days'} on the floor.`;
}

/** "Chests have paid 96 XP, 32 a chest." once there are chests; "Chests have paid 240 XP." before the first one averages. */
function chestXpText(xp, chests) {
  return chests > 0 ? `Chests have paid ${xp} XP, ${Math.round(xp / chests)} a chest.` : `Chests have paid ${xp} XP.`;
}

function chestsLine(n) {
  return n === 1 ? '1 chest opened so far.' : `${n} chests opened so far.`;
}

/** How many daily picks have been claimed in total. */
function picksLine(n) {
  return n === 1 ? '1 pick claimed.' : `${n} picks claimed.`;
}

/** "New challenges Monday, Nov 30." for the YYYY-MM-DD Monday that starts the next week. Pure. */
export function resetText(day) {
  const [y, m, d] = day.split('-').map(Number);
  return `New challenges ${new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}.`;
}

function achievementsWeekXpLine(unlocked) {
  const xp = achievementXpSince(unlocked, weekStart());
  // when all of it came this week, the total beside it has already said the number
  return xp && xp !== achievementXp(unlocked) ? `${xp} XP from achievements this week.` : '';
}

function achievementsWeekLine(unlocked) {
  const n = achievementsSince(unlocked, weekStart());
  return n ? `${n} unlocked this week.` : '';
}

/** The Monday of the week before this one. By calendar days: 7 × 24 hours is a week off by an hour after a clock change. */
function lastWeekStart() {
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return weekStart(d);
}

function daysLeftLabel(n) {
  return n === 1 ? 'Last day to finish this week’s challenges.' : `${n} days left to finish this week’s challenges.`;
}

function weeklySection() {
  const start = store.getState().week.start || weekStart();
  const fmtValue = (c, v) => (c.key === 'wagered' ? fmt(v) : String(v));
  const rows = challengesFor(start).map((c) => {
    const p = store.weeklyProgress(c);
    const label = p.claimed ? 'Claimed' : p.done ? `Claim ${c.xp} XP` : `Claim ${c.xp} XP when met`;
    const button = h('button', {
      class: 'btn btn-primary pg-weekly-claim',
      'data-k': 'weekly-' + c.id,
      text: label,
      'aria-label': `${label}: ${c.text}`, // two challenges can pay the same XP: a list of buttons must still tell them apart
      disabled: !p.done || p.claimed,
      onclick: () => {
        const xp = store.claimWeekly(c);
        if (xp) toast(`+${xp} XP for "${c.text}"`);
      },
    });
    return h('li', { class: 'pg-weekly-row' + (p.claimed ? ' on' : ''), 'data-id': c.id },
      h('strong', { text: c.text.replace(/ (\S+)$/, '\u00a0$1') }),
      h('span', { class: 'muted small', text: `${fmtValue(c, Math.min(p.value, p.goal))} of ${fmtValue(c, p.goal)} this week\u00a0· ${c.xp} XP` }),
      meter(Math.min(p.value, p.goal), p.goal, c.text),
      c.key === 'games' ? h('span', { class: 'muted small pg-week-played', text: `Played: ${(store.getState().week.games || []).map((id) => GAME_NAMES[id] || id).join(', ') || 'none yet'}` }) : null,
      // once some are played and more are needed, the ones still untried this week
      c.key === 'games' && !p.done && (store.getState().week.games || []).length
        ? h('span', { class: 'muted small pg-week-left' }, 'Still to try: ', ARCADE_IDS.filter((id) => !store.getState().week.games.includes(id)).flatMap((id, i) => [i ? ', ' : null, h('a', { href: '#/' + id, text: GAME_NAMES[id] })]))
        : null,
      button);
  });
  const w = store.getState().week;
  const resetLine = h('p', { class: 'pg-week-reset small', text: resetText(nextWeekStart()) });
  const weekXp = w.xpClaimed || 0;
  const weekXpLine = h('p', { class: 'pg-week-xp small', text: weekXp ? `${weekXp} XP claimed from weekly challenges this week.` : '' });
  const glance = h('p', { class: 'pg-week-line small', text: `This week so far: ${w.rounds} table rounds, ${fmt(w.wagered)} wagered, ${w.payouts} ${w.payouts === 1 ? 'round' : 'rounds'} won.` });
  const past = store.getState().lastWeek;
  const count = (n, what) => `${n.toLocaleString('en-US')} ${n === 1 ? what : what + 's'}`;
  const lastLine = past
    ? h('p', { class: 'pg-last-week small', text: `${past.start === lastWeekStart() ? 'Last week' : 'Your last week here'}: ${count(past.rounds, 'table round')}, ${count(past.games, 'mini-game')}, ${past.xp} XP from challenges.` })
    : null;
  const weekGames = (w.games || []).length;
  const weekGamesLine = h('p', { class: 'pg-week-games small', text: weekGames ? `${weekGames} ${weekGames === 1 ? 'mini-game' : 'mini-games'} played this week.` : '' });
  return h('section', { class: 'pg-weekly', 'aria-label': "This week's challenges", 'data-card': '' },
    h('h2', { class: 'pg-h3', text: "This week's challenges" }),
    h('p', { class: 'muted small', text: 'Three a week, the same for everyone on the same week. Missing a week costs nothing, and each one pays its XP once.' }),
    h('p', { class: 'muted small pg-days-left', text: daysLeftLabel(daysLeftInWeek()) }),
    h('ul', { class: 'pg-weekly-list' }, rows),
    h('div', { class: 'pg-week-facts muted' }, glance, weekXpLine, weekGamesLine, lastLine, resetLine));
}

/** What a claimed daily bonus says: its XP, and from the second time how many have been claimed. A count, not a streak:
 *  missing days changes nothing. */
export function bonusSaid(xp) {
  const n = store.getState().stats.bonuses || 0;
  return `+${xp} XP daily bonus${n > 1 ? `\u00a0· ${n.toLocaleString('en-US')} claimed on record` : ''}`;
}

/** What a chest just opened says: its XP, and from the second of a week which chest it was. */
export function chestSaid(xp) {
  const n = store.getState().week.chests || 0;
  return `The chest held ${xp} XP${n > 1 ? `\u00a0· your ${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} this week` : ''}`;
}

/** The balance after each of the newest moves, oldest first, drawn as one line with its ends and range in words. */
export function balanceLine(history) {
  if (history.length < 2) return null;
  const values = history.slice(0, 40).map((e) => e.b).reverse(); // `history` is newest first
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  const x = (i) => 4 + (i * 292) / (values.length - 1);
  const y = (v) => (hi === lo ? 32 : 60 - ((v - lo) * 56) / (hi - lo));
  const part = (name, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  };
  const svg = part('svg', { class: 'pg-line', viewBox: '0 0 300 64', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  svg.append(
    part('polyline', { points: values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ') }),
    // the newest balance: a dot drawn as a zero-length line, so stretching the picture keeps it round
    part('path', { class: 'pg-line-now', d: `M${x(values.length - 1)} ${y(values.at(-1)).toFixed(1)}h0` }),
  );
  return h('figure', { class: 'pg-balance' }, svg, h('figcaption', { class: 'muted small', text: `Balance over the last ${values.length} moves: ${fmt(values[0])} to ${fmt(values.at(-1))}. Lowest ${fmt(lo)}, highest ${fmt(hi)}.` }));
}

const DAYS_SHOWN = 7;
/** One row per local day: bets, wins, net and top-ups. Empty until there is some history. */
function dayTable(days) {
  if (!days.length) return null;
  const head = h('tr', {}, h('th', { scope: 'col', text: 'Day' }), h('th', { scope: 'col', class: 'num', text: 'Wagered' }), h('th', { scope: 'col', class: 'num', text: 'Won' }), h('th', { scope: 'col', class: 'num', text: 'Net' }), h('th', { scope: 'col', class: 'num', text: 'Tokens added' }));
  const rows = days.map((d) => {
    const cls = 'num ' + (d.net > 0 ? 'up' : d.net < 0 ? 'down' : '');
    return h('tr', {}, h('td', { text: d.partial ? `${d.label} (may be partial)` : d.label }), h('td', { class: 'num', text: fmt(d.wagered) }), h('td', { class: 'num', text: fmt(d.won) }), h('td', { class: cls, text: fmtSigned(d.net) }), h('td', { class: 'num', text: fmt(d.topups) }));
  });
  return h('div', { class: 'pg-table-wrap pg-days' }, h('table', { class: 'pg-table' }, h('thead', {}, head), h('tbody', {}, rows)));
}

/** The note under the day table when a row shown there is partial. Empty otherwise. */
function partialDaysNote(days) {
  if (!days.some((d) => d.partial)) return '';
  return h('p', { class: 'muted small pg-days-partial', text: `Partial: only the last ${store.HISTORY_MAX} moves are kept, so the oldest day may be missing its earlier moves.` });
}

function challengeLine() {
  const c = store.challenge();
  if (c.done) return 'Done today. The next challenge is tomorrow.';
  if (c.ready) return 'Complete: claim your XP.';
  return `${c.rounds} of ${c.goal} table rounds today.`;
}

function dailyLine() {
  return store.canClaimDailyBonus() ? 'Ready: claim your daily XP bonus' : 'Claimed today. The next bonus is tomorrow.';
}

/** XP the unlocked achievements pay, from their definitions. Pure. */
/** XP the achievements unlocked on or after the YYYY-MM-DD `start` paid. Pure. */
export function achievementXpSince(unlocked, start, defs = ACHIEVEMENTS) {
  const [y, m, d] = start.split('-').map(Number);
  const from = new Date(y, m - 1, d).getTime();
  return defs.filter((a) => (unlocked || {})[a.id] >= from).reduce((sum, a) => sum + a.xp, 0);
}

/** How many achievements were unlocked on or after the YYYY-MM-DD `start` (local midnight). Pure. */
export function achievementsSince(unlocked, start, defs = ACHIEVEMENTS) {
  const [y, m, d] = start.split('-').map(Number);
  const from = new Date(y, m - 1, d).getTime();
  // only those that exist: a save may hold an id this version does not know
  return defs.filter((a) => (unlocked || {})[a.id] >= from).length;
}

export function achievementXp(unlocked, defs = ACHIEVEMENTS) {
  return defs.filter((a) => unlocked[a.id]).reduce((sum, a) => sum + a.xp, 0);
}

/** The mini-game with the most plays (ties: the one saved first), or null when none has been played. Pure. */
export function mostPlayed(counts) {
  const ids = Object.keys(counts || {}).filter((id) => counts[id] > 0);
  return ids.sort((a, b) => counts[b] - counts[a])[0] ?? null;
}

/** XP this week's claimed challenges have paid: each claim pays its challenge's fixed XP. Pure given the saved week. */
export function weekClaimedXp(week) {
  return WEEKLY_POOL.filter((c) => (week.claimed || []).includes(c.id)).reduce((sum, c) => sum + c.xp, 0);
}

/** How many of this week's challenges are met and not yet claimed. Pure given the saved week. */
export function readyWeekly(week) {
  const start = week.start || weekStart();
  return challengesFor(start).filter((c) => weekValue(week, c) >= c.goal && !(week.claimed || []).includes(c.id)).length;
}

/** XP still needed to reach the next level. Pure given the store's level table. */
export function xpToNext(xp) {
  return store.xpForLevel(store.levelFor(xp) + 1) - xp;
}

/** Compact card for the lobby. Returns { el, dispose } so the lobby can stop listening when it unmounts. */
export function progressCard() {
  const levelEl = h('strong', { class: 'pg-level' });
  const bar = h('i');
  const xpLine = h('p', { class: 'muted small pg-xp' });
  const continueLink = h('a', { class: 'btn btn-primary pg-continue', href: '#/' });
  const pickLink = h('a', { class: 'btn btn-ghost pg-pick small', href: '#/' });
  // Three chips, one sentence each. A count of zero is hidden (or, for achievements, worded as what there is to earn).
  const achievedLine = h('p', { class: 'pg-stat pg-achieved' });
  const triedLine = h('p', { class: 'pg-stat pg-tried' });
  const floorLine = h('p', { class: 'pg-stat pg-floor' });
  const nextLine = h('p', { class: 'pg-next small' });
  const readyLine = h('p', { class: 'pg-ready small' });
  const weekXpLine = h('p', { class: 'muted small pg-week-xp' });
  const mostLine = h('p', { class: 'pg-most small' });
  const chestLine = h('p', { class: 'pg-chest-card small' });
  const bonusLine = h('p', { class: 'muted small pg-bonus-line' });
  const latestLine = h('p', { class: 'muted small pg-latest' });
  const recap = h('p', { class: 'pg-recap small' });
  const render = () => {
    const st = store.getState();
    const lb = levelBar(st.xp);
    levelEl.textContent = `Level ${lb.level}\u00a0· ${levelTitle(lb.level)}`;
    bar.style.width = lb.pct + '%';
    xpLine.textContent = `${xpToNext(st.xp)} XP to level ${lb.level + 1}`;
    const ready = readyWeekly(st.week);
    readyLine.textContent = ready ? `${ready} weekly challenge${ready > 1 ? 's' : ''} ready to claim` : '';
    readyLine.hidden = !ready;
    const weekXp = weekClaimedXp(st.week);
    weekXpLine.textContent = `This week: +${weekXp} XP from challenges.`;
    weekXpLine.hidden = !weekXp;
    const top = mostPlayed(st.arcade.counts);
    mostLine.textContent = top ? `Most played: ${GAME_NAMES[top] || top}\u00a0· ${st.arcade.counts[top]} ${st.arcade.counts[top] === 1 ? 'play' : 'plays'}` : '';
    mostLine.hidden = !top;
    const range = `${store.CHEST_MIN_XP} to ${store.CHEST_MAX_XP} XP`;
    const chestsWeek = st.week.chests || 0;
    chestLine.textContent = (store.canOpenChest() ? `Chest waiting: ${range}` : `Chest opened today (${range})`) + (chestsWeek ? `\u00a0· ${chestsWeek} this week` : '');
    bonusLine.textContent = dailyLine();
    const got = achievementCount();
    achievedLine.textContent = got ? `${got} of ${ACHIEVEMENTS.length} achievements` : `${ACHIEVEMENTS.length} achievements to earn`;
    const days = st.stats.days || 0;
    floorLine.textContent = daysLine(days);
    floorLine.hidden = !days;
    const tried = ARCADE_IDS.filter((id) => (st.arcade.counts?.[id] || 0) > 0).length;
    triedLine.textContent = `${tried} of ${ARCADE_IDS.length} mini-games tried`;
    triedLine.hidden = !tried;
    // The newest unlock of any group, or nothing before the first one.
    const newest = Object.entries(st.achievements || {}).sort((a, b) => b[1] - a[1])[0];
    const newestDef = newest ? ACHIEVEMENTS.find((a) => a.id === newest[0]) : null;
    latestLine.textContent = newestDef ? `Latest: ${newestDef.name}.` : '';
    latestLine.hidden = !newestDef;
    const xpNow = store.sessionXp();
    const { rounds, minis } = store.getSession();
    // Table rounds and mini-games are counted apart. A visit with XP but neither (a claim) names the XP alone.
    const count = (n, what) => `${n} ${n === 1 ? what : what + 's'}`;
    const played = [rounds || !xpNow ? count(rounds, 'round') : null, minis ? count(minis, 'mini-game') : null];
    recap.textContent = `This visit: ${[`+${xpNow} XP`, ...played.filter(Boolean)].join(', ')}`;
    recap.hidden = !rounds && !minis && !xpNow;
    const next = nextAchievement(st.achievements, ACHIEVEMENTS, shareDone(st));
    const nextFraction = next ? achievementProgress(next.id, st) : null;
    nextLine.textContent = (next ? `Next: ${next.name}. ${next.text}${nextFraction ? ` ${nextFraction.text}.` : ''}` : 'Every achievement is unlocked.').replace(/ (\S+)$/, '\u00a0$1');
    const pickId = dailyPickId(store.today());
    pickLink.href = '#/' + pickId;
    pickLink.textContent = `Today's pick: ${GAME_NAMES[pickId]}, ${st.pickDay === store.today() ? 'bonus claimed' : `+${PICK_XP} XP once`}`;
    const last = st.lastGame;
    continueLink.hidden = !last;
    if (last) {
      continueLink.href = '#/' + last;
      // one span holds the whole label (the link is a flex box, which would drop the spaces between parts), and the name has
      // its own inside it, so that it never breaks at a hyphen ("Whack-a-Gem"). The text reads the same.
      continueLink.replaceChildren(h('span', {}, 'Continue: ', h('span', { class: 'pg-nowrap', text: GAME_NAMES[last] || last }), `\u00a0· best ${st.arcade.best[last] ?? 0}`));
    }
  };
  const off = store.subscribe(render);
  render();
  const el = h(
    'section',
    { class: 'pg-card pg-compact', 'aria-label': 'Your progress' },
    h('div', { class: 'pg-card-top' }, h('span', { class: 'pg-eyebrow', text: 'YOUR PROGRESS' }), levelEl),
    h('div', { class: 'pg-barrow' }, h('div', { class: 'pg-bar', role: 'presentation' }, bar), xpLine),
    h('div', { class: 'pg-actions' }, continueLink, pickLink),
    h('div', { class: 'pg-stats' }, achievedLine, triedLine, floorLine,
      h('details', { class: 'pg-more' }, h('summary', { text: 'More' }), readyLine, weekXpLine, mostLine, chestLine, bonusLine, latestLine, recap)),
    nextLine,
    h('div', { class: 'pg-links' },
      h('a', { class: 'btn btn-ghost pg-open', href: '#/progress', text: 'Progress and settings' }),
      h('a', { class: 'btn btn-ghost pg-open', href: '#/arcade', text: 'Arcade' })),
  );
  return { el, dispose: off };
}

/** A one-row reward strip for the lobby, under the hero at every size: the level and its XP bar, links to Progress and Arcade,
 *  and a button for each reward that is ready now (the daily chest, the daily bonus, today's finished challenge). Finished
 *  weekly challenges link to the Progress page, where they are claimed. XP only. Returns { el, dispose } like progressCard().
 *  It uses neither .pg-card nor .pg-open, which the lobby's own layout and order checks look for. */
export function rewardStrip() {
  const name = h('strong', { class: 'pg-strip-name' });
  const fill = h('i');
  const bar = h('div', { class: 'pg-bar pg-strip-bar', role: 'progressbar', 'aria-valuemin': '0' }, fill);
  const link = (href, text) => h('a', { class: 'pg-strip-link', href, text, onclick: () => sfx('click') });
  const progressLink = link('#/progress', 'Progress');
  const chip = (what, value) => [h('span', { class: 'pg-chip-what', text: what }), ' ', h('span', { class: 'pg-chip-do', text: value })];
  // One entry per reward that is claimed here: what it says, when it is ready, how to take it, and the toast after.
  const rewards = [
    { cls: 'pg-strip-chest', what: 'Chest', value: 'Open', label: 'Chest: open today\u2019s chest', ready: () => store.canOpenChest(), take: () => store.openChest(), said: (xp) => chestSaid(xp) },
    { cls: 'pg-strip-bonus', what: 'Bonus', value: `+${store.DAILY_BONUS_XP} XP`, label: `Bonus +${store.DAILY_BONUS_XP} XP: claim the daily bonus`, ready: () => store.canClaimDailyBonus(), take: () => store.claimDailyBonus(), said: (xp) => bonusSaid(xp) },
    { cls: 'pg-strip-challenge', what: 'Challenge', value: `+${store.CHALLENGE_XP} XP`, label: `Challenge +${store.CHALLENGE_XP} XP: claim today\u2019s challenge`, ready: () => store.challenge().ready, take: () => store.claimChallenge(), said: (xp) => `+${xp} XP for today's challenge` },
  ];
  const take = (r) => {
    // read before claiming: the claim re-renders the strip at once and hides this button
    const chipAt = r.el.getBoundingClientRect();
    const stripAt = el.getBoundingClientRect();
    const hadFocus = document.activeElement === r.el;
    const xp = r.take();
    if (!xp) return render(); // taken meanwhile (another day, another tab): just redraw
    sfx('coin'); // the same sound as a claim on the Progress page
    toast(r.said(xp));
    if (!reducedMotion() && !store.getState().settings.reducedEffects) {
      // a chest opens where its button was, and the XP rises out of it
      const opens = r.cls === 'pg-strip-chest';
      const place = (node, top) => {
        node.style.left = chipAt.left - stripAt.left + chipAt.width / 2 + 'px';
        node.style.top = top - stripAt.top + 'px';
        el.append(node);
        setTimeout(() => node.remove(), opens ? 1400 : 1000);
      };
      if (opens) place(h('span', { class: 'pg-chest-fx', 'aria-hidden': 'true' }, h('i', { class: 'glow' }), h('i', { class: 'base' }), h('i', { class: 'lid' })), chipAt.top + 12);
      place(h('span', { class: 'pg-pop' + (opens ? ' late' : ''), 'aria-hidden': 'true', text: `+${xp} XP` }), chipAt.top - (opens ? 36 : 0));
    }
    // the button is gone: keep the keyboard in the strip, on the next reward or the Progress link
    if (hadFocus) (rewards.find((x) => !x.el.hidden)?.el || progressLink).focus({ preventScroll: true });
  };
  for (const r of rewards) r.el = h('button', { class: `btn btn-primary pg-chip ${r.cls}`, type: 'button', 'aria-label': r.label, onclick: () => take(r) }, chip(r.what, r.value));
  const weeklyCount = h('span', { class: 'pg-chip-do' });
  const weekly = h('a', { class: 'btn btn-ghost pg-chip pg-strip-weekly', href: '#/progress', onclick: () => sfx('click') }, h('span', { class: 'pg-chip-what', text: 'Weekly' }), ' ', weeklyCount);
  // With none of the week's three waiting to be claimed, how many are done: nothing to press, only where the week stands.
  const goals = h('a', { class: 'pg-strip-link pg-strip-goals', href: '#/progress', onclick: () => sfx('click') });
  const claims = h('div', { class: 'pg-strip-claims' }, rewards.map((r) => r.el), weekly);
  const notSaved = h('p', { class: 'pg-unsaved', hidden: true, text: 'This browser is not saving: progress ends when you reload or close the page.' });
  // Both taken: say when they are back, so the row does not just go quiet.
  const later = h('p', { class: 'pg-strip-later muted small', text: 'Chest and bonus open again at midnight.' });
  const el = h(
    'section',
    { class: 'pg-strip', 'aria-label': 'Rewards' },
    notSaved,
    h('div', { class: 'pg-strip-level' }, name, bar),
    h('div', { class: 'pg-strip-links' }, progressLink, link('#/arcade', 'Arcade'), goals),
    claims,
    later,
  );
  function render() {
    const st = store.getState();
    const lb = levelBar(st.xp);
    notSaved.hidden = !store.isUnsaved();
    name.textContent = `Level ${lb.level}\u00a0· ${levelTitle(lb.level)}`;
    fill.style.width = lb.pct + '%';
    bar.setAttribute('aria-label', `XP toward level ${lb.level + 1}`);
    bar.setAttribute('aria-valuemax', lb.need);
    bar.setAttribute('aria-valuenow', lb.now);
    bar.setAttribute('aria-valuetext', `${lb.need - lb.now} XP to level ${lb.level + 1}`); // a bare percentage says little
    for (const r of rewards) r.el.hidden = !r.ready();
    const ready = readyWeekly(st.week);
    weekly.hidden = !ready;
    const set = challengesFor(st.week.start || weekStart());
    const done = set.filter((c) => store.weeklyProgress(c).done).length;
    goals.hidden = !!ready || !done;
    goals.textContent = `Weekly ${done} of ${set.length}`;
    goals.setAttribute('aria-label', `${done} of ${set.length} weekly challenges done this week`);
    weeklyCount.textContent = `${ready} ready`;
    weekly.setAttribute('aria-label', `Weekly ${ready} ready: claim on the Progress page`);
    claims.hidden = !ready && rewards.every((r) => r.el.hidden);
    later.hidden = store.canOpenChest() || store.canClaimDailyBonus();
  }
  const off = store.subscribe(render);
  render();
  return { el, dispose: off };
}

// What the player has chosen on the page outlives its re-renders and a visit to a game, until the site is reloaded:
// the history filter and how far it reaches, the sort of "Your games", the achievement boxes and the "Show all" lists.
let filter = 'all'; // chip history filter: all | bet | win | claim
let place = ''; // chip history's "Where": '' for everywhere, a game's id, or 'lobby'
let listed = HISTORY_PAGE; // how far back the list reaches
let gameSort = 'rounds'; // which figure orders "Your games": rounds | net | biggest (highest first)
let only = null; // achievements shown: null (all) | 'locked' | 'unlocked'
let allAchievements = false;
let allHistory = false;
let allDays = false; // the daily totals show the newest week until asked for the rest

/** The full page. Re-renders itself on every store change while it is open. */
export function mount(root, ctx) {
  const page = h('section', { class: 'pg-page' });
  root.append(page);
  /** The Today card: the four things that come back each day. XP only; a missed day costs nothing. */
  function todayCard(st) {
    const day = store.today();
    const c = store.challenge();
    const bonusOpen = store.canClaimDailyBonus();
    const chestOpen = store.canOpenChest();
    const done = [!bonusOpen, !chestOpen, c.done, st.pickDay === day].filter(Boolean).length;
    const pickId = dailyPickId(day);
    const chestsOpened = st.stats.chests || 0;
    const left = [chestOpen && 'the chest', bonusOpen && 'the bonus', !c.done && 'the table challenge', st.pickDay !== day && 'the arcade pick'].filter(Boolean);
    return h(
      'div',
      { class: 'pg-daily pg-today', 'data-card': '' },
      h('h2', { class: 'pg-eyebrow', text: 'TODAY' }),
      h('p', { class: 'pg-today-count', text: `${done} of 4 done` }),
      h('p', { class: 'pg-today-left muted small', text: left.length ? `Still open: ${left.join(', ')}.` : 'All done for today. Everything opens again tomorrow.' }),
      h(
        'div',
        { class: 'pg-row pg-chest', 'data-card': '' },
        h('h3', { text: 'Daily chest' }),
        h('p', { text: chestOpen ? 'A chest is waiting: open it for a random 10 to 50 XP.' : 'Opened today. The next chest is tomorrow.' }),
        h('button', {
          class: 'btn btn-primary pg-chest-open',
          'data-k': 'chest',
          text: chestOpen ? 'Open the chest' : 'Opened today',
          disabled: !chestOpen,
          onclick: () => {
            const xp = store.openChest();
            if (xp) toast(chestSaid(xp));
          },
        }),
        h(
          'div',
          { class: 'pg-chest-facts muted small' },
          h('span', { class: 'pg-rule', hidden: !chestOpen, text: 'XP only, once a day. It never adds to your balance.' }),
          h('span', { class: 'pg-chests-opened', hidden: !chestsOpened, text: chestsLine(chestsOpened) }),
          h('span', { class: 'pg-chests-week', text: chestsWeekLine(st.week.chests || 0) }),
          h('span', { class: 'pg-chest-last', text: lastChestLine(st.chestDay) }),
          h('span', { class: 'pg-chest-xp', text: chestsOpened || st.stats.chestXp ? chestXpText(st.stats.chestXp || 0, chestsOpened) : '' }),
          // kept from 2026-12-23: left out while the average of all chests is above it, as an older one was bigger
          st.stats.chestBest && st.stats.chestBest * Math.max(1, chestsOpened) >= (st.stats.chestXp || 0) ? h('span', { class: 'pg-chest-best', text: `Biggest on record: ${st.stats.chestBest} XP.` }) : null,
        ),
      ),
      h(
        'div',
        { class: 'pg-row', 'data-card': '' },
        h('h3', { text: 'Daily bonus' }),
        h('p', { text: dailyLine() }),
        h('button', {
          class: 'btn btn-primary',
          'data-k': 'bonus',
          text: bonusOpen ? 'Claim 25 XP' : 'Claimed today',
          disabled: !bonusOpen,
          onclick: () => {
            const xp = store.claimDailyBonus();
            if (xp) toast(bonusSaid(xp));
          },
        }),
        h('p', { class: 'muted small pg-rule', hidden: !bonusOpen, text: 'This bonus is XP, not tokens. Daily tokens are collected in the lobby.' }),
      ),
      h(
        'div',
        { class: 'pg-row', 'data-card': '' },
        h('h3', { text: 'Table challenge' }),
        h('p', { text: challengeLine() }),
        h('p', { class: 'muted small pg-rule pg-counts', hidden: c.done, text: 'Every round you bet on counts; mini-games and free games do not. Once a day, for XP.' }),
        meter(c.done ? c.goal : Math.min(c.rounds, c.goal), c.goal, "Today's table challenge"),
        h('button', {
          class: 'btn btn-primary',
          'data-k': 'challenge',
          text: c.done ? 'Done today' : `Claim ${store.CHALLENGE_XP} XP`,
          disabled: !c.ready,
          onclick: () => {
            const xp = store.claimChallenge();
            if (xp) toast(`+${xp} XP for today's challenge`);
          },
        }),
      ),
      h(
        'div',
        { class: 'pg-row', 'data-card': '' },
        h('h3', { text: 'Arcade pick' }),
        pickLine(st),
        st.pickDay === day ? null : h('a', { class: 'btn btn-ghost pg-play', 'data-k': 'pick', href: '#/' + pickId, text: `Play ${GAME_NAMES[pickId]}` }),
        h('p', { class: 'muted small pg-picks-claimed', text: picksLine(st.stats.picks || 0) }),
      ),
    );
  }

  /** The level box: where the player stands, and the titles ahead. */
  function levelBox(st) {
    const lb = levelBar(st.xp);
    const at = LEVEL_TITLES.reduce((found, [from], i) => (lb.level >= from ? i : found), 0);
    const first = Math.max(0, Math.min(at - 1, LEVEL_TITLES.length - 5));
    const ahead = LEVEL_TITLES[at + 1];
    const bar = h('i');
    bar.style.width = `${lb.pct}%`;
    return h(
      'div',
      { class: 'pg-level-box' },
      h('span', { class: 'pg-eyebrow', text: 'LEVEL' }),
      h('strong', { class: 'pg-big', text: String(lb.level) }),
      h('p', { class: 'pg-title', text: levelTitle(lb.level) }),
      h('div', { class: 'pg-bar' }, bar),
      h('p', { class: 'muted small', text: `${lb.now} of ${lb.need} XP to level ${lb.level + 1}\u00a0· ${st.xp} XP total` }),
      h('p', { class: 'small pg-next-title', text: ahead ? `${ahead[1]} at level ${ahead[0]}` : 'You hold the highest title.' }),
      h(
        'ol',
        { class: 'pg-road', 'aria-label': 'Level titles' },
        LEVEL_TITLES.slice(first, first + 5).map(([from, name]) => h('li', { class: lb.level >= from ? 'reached' : '', 'data-rank': String(from) }, h('b', { text: String(from) }), h('span', { text: name }))),
      ),
      h('p', { class: 'muted small pg-days', text: daysLine(st.stats.days || 0) }),
    );
  }

  /** The achievements: the three nearest, then the whole list behind "Show all". */
  function trophies(st, heading) {
    const locked = ACHIEVEMENTS.filter((a) => !st.achievements[a.id]);
    const near = locked
      .map((a, i) => ({ a, i, p: achievementProgress(a.id, st) }))
      .sort((x, y) => (y.p ? y.p.value / y.p.goal : 0) - (x.p ? x.p.value / x.p.goal : 0) || x.i - y.i)
      .slice(0, 3);
    const medal = (a, on) => h('span', { class: `pg-medal ${on ? medalFor(a.xp) : 'locked'}`, 'aria-hidden': 'true' });
    const shelf = ACHIEVEMENTS.filter((a) => st.achievements[a.id]).sort((a, b) => b.xp - a.xp || st.achievements[b.id] - st.achievements[a.id]).slice(0, 3);
    const badges = ACHIEVEMENTS.map((a) => {
      const when = st.achievements[a.id];
      const p = when ? null : achievementProgress(a.id, st);
      return h(
        'li',
        { class: 'pg-ach' + (when ? ' on' : '') },
        medal(a, !!when),
        h('strong', { text: a.name }),
        h('span', { class: 'muted small', text: a.text.replace(/ (\S+)$/, '\u00a0$1') }),
        h('span', { class: 'pg-ach-meta small', text: when ? `Unlocked ${unlockedOn(when)}\u00a0· +${a.xp} XP` : p ? `Locked\u00a0· ${p.text}\u00a0· ${a.xp} XP` : `Locked\u00a0· ${a.xp} XP` }),
        p ? meter(p.value, p.goal, a.name) : null,
        // a locked one that a mini-game earns leads to that game
        !when && PLAYS_AT[a.id] ? h('a', { class: 'pg-ach-play small', href: '#/' + PLAYS_AT[a.id], text: `Play ${GAME_NAMES[PLAYS_AT[a.id]]}` }) : null,
      );
    });
    const achs = h('ul', { class: 'pg-achs', id: 'pg-achs' }, badges);
    const none = h('p', { class: 'muted small pg-ach-none', role: 'status' }); // what a filter that leaves nothing says
    // With "Locked only" ticked the nearest goals come first; otherwise the list keeps its own order.
    const share = new Map(ACHIEVEMENTS.map((a, i) => { const p = st.achievements[a.id] ? null : achievementProgress(a.id, st); return [badges[i], p ? p.value / p.goal : 0]; }));
    const nearest = [...badges].sort((a, b) => share.get(b) - share.get(a));
    const more = h('button', { class: 'btn btn-ghost pg-more', 'data-k': 'all-achievements', 'aria-controls': 'pg-achs', onclick: () => { allAchievements = !allAchievements; show(); } });
    const box = (kind, cls, label) => {
      const input = h('input', { type: 'checkbox', class: cls, 'data-k': kind, onchange: () => { only = input.checked ? kind : null; if (only) allAchievements = true; show(); } });
      return { input, label: h('label', { class: 'pg-locked-only' }, input, h('span', { text: ` ${label}` })) };
    };
    const lockedBox = box('locked', 'pg-locked-box', 'Locked only');
    const unlockedBox = box('unlocked', 'pg-unlocked-box', 'Unlocked only');
    // The list is built once per render; the boxes and the button change what shows in place.
    function show() {
      lockedBox.input.checked = only === 'locked';
      unlockedBox.input.checked = only === 'unlocked';
      badges.forEach((li) => { li.hidden = (only === 'locked' && li.classList.contains('on')) || (only === 'unlocked' && !li.classList.contains('on')); });
      achs.append(...(only === 'locked' ? nearest : badges));
      achs.hidden = !allAchievements;
      none.textContent = badges.some((li) => !li.hidden) ? '' : only === 'locked' ? 'Every achievement is unlocked.' : 'Nothing unlocked yet. Play a round to get your first.';
      more.setAttribute('aria-expanded', String(allAchievements));
      more.textContent = allAchievements ? 'Show fewer' : `Show all ${ACHIEVEMENTS.length} achievements`;
    }
    show();
    const recent = recentAchievements(st.achievements);
    const next = nextAchievement(st.achievements, ACHIEVEMENTS, shareDone(st));
    return [
      heading,
      nextHint(next),
      next && PLAYS_AT[next.id] ? h('p', { class: 'small pg-next-play' }, h('a', { href: '#/' + PLAYS_AT[next.id], text: `Play ${GAME_NAMES[PLAYS_AT[next.id]]}` })) : null,
      h('p', { class: 'muted small pg-ach-groups', text: groupCounts(st.achievements).map((g) => `${g.name} ${g.got} of ${g.total}`).join('\u00a0· ') }),
      h(
        'p',
        { class: 'muted small pg-ach-facts' },
        h('span', { class: 'pg-ach-xp', text: `${achievementXp(st.achievements)} XP from achievements` }),
        h('span', { class: 'pg-ach-week', text: achievementsWeekLine(st.achievements) }),
        h('span', { class: 'pg-ach-week-xp', text: achievementsWeekXpLine(st.achievements) }),
      ),
      // the three unlocks that paid the most XP (the newer first among equals), once there are three
      shelf.length === 3
        ? h('ul', { class: 'pg-shelf', 'aria-label': 'Your biggest trophies' }, shelf.map((a) => h('li', {}, medal(a, true), h('strong', { text: a.name }), h('span', { class: 'muted small', text: `+${a.xp} XP` }))))
        : null,
      h(
        'div',
        { class: 'pg-recent' },
        h('span', { class: 'pg-eyebrow', text: 'RECENT' }),
        recent.length
          ? h('ul', { class: 'pg-recent-list' }, recent.map(({ def, when }) => h('li', {}, h('strong', { text: def.name }), h('span', { class: 'muted small', text: `\u00a0· ${unlockedOn(when)}` }))))
          : h('p', { class: 'muted small', text: 'No achievements yet. Play a round to get your first.' }),
      ),
      near.length ? h('h3', { class: 'pg-h4', text: 'Closest to unlocking' }) : null,
      near.length
        ? h('ul', { class: 'pg-almost' }, near.map(({ a, p }) => h('li', { class: 'pg-near' }, medal(a, false), h('strong', { text: a.name }), h('span', { class: 'muted small', text: p ? p.text : a.text }), p ? meter(p.value, p.goal, a.name) : null, PLAYS_AT[a.id] ? h('a', { class: 'pg-ach-play small', href: '#/' + PLAYS_AT[a.id], text: `Play ${GAME_NAMES[PLAYS_AT[a.id]]}` }) : null)))
        : null,
      h('div', { class: 'pg-ach-tools' }, lockedBox.label, unlockedBox.label, more),
      achs,
      none,
    ];
  }

  /** The mini-games' lifetime counters, one tile for each game played. */
  function career(st) {
    return [
      h('h3', { class: 'pg-h4', text: 'Mini-game totals' }),
      h('p', { class: 'muted small pg-perfects', text: `Perfect games: ${st.stats.perfects || 0}.` }),
      ARCADE_IDS.some((id) => st.arcade.counts?.[id] || (CAREER[id] || []).some(([, key]) => st.stats[key])) ? null : h('p', { class: 'muted small', text: 'Each game you play gets its totals here.' }),
      h(
        'ul',
        { class: 'pg-career' },
        ARCADE_IDS.map((id) => {
          const plays = st.arcade.counts?.[id] || 0;
          const lines = (CAREER[id] || []).map(([cls, key, text]) =>
            h('p', { class: `muted small ${cls}`, hidden: !st.stats[key] }, h('span', { class: 'sr-only', text: `${GAME_NAMES[id]}: ` }), text(st.stats[key] || 0)));
          const none = !plays && !(CAREER[id] || []).some(([, key]) => st.stats[key]);
          return h(
            'li',
            { 'data-id': id, hidden: none },
            h('img', { src: `assets/tables/cover-${id}.webp`, alt: '', loading: 'lazy', width: '64', height: '64' }),
            h('div', {}, h('a', { href: '#/' + id, text: GAME_NAMES[id] }), h('p', { class: 'muted small', text: count(plays, 'play') }), lines),
          );
        }),
      ),
    ];
  }

  // "Your games" to the history: one table's moves, with the picker in view and holding the focus.
  function showPlace(id) {
    place = id;
    filter = 'all';
    listed = HISTORY_PAGE;
    render();
    const pick = page.querySelector('[data-k="where"]');
    pick.scrollIntoView({ block: 'center' });
    pick.focus({ preventScroll: true });
  }

  function render() {
    const st = store.getState();
    const placeName = (id) => (id === 'lobby' ? 'Lobby' : (ctx.games.find((g) => g.id === id)?.name ?? GAME_NAMES[id] ?? id));
    // the places the kept history holds, by name; a choice that no longer has a move (a reset, an old one dropped) lapses
    const places = [...new Set(store.getHistory().map((e) => e.g || 'lobby'))].sort((a, b) => placeName(a).localeCompare(placeName(b)));
    if (place && !places.includes(place)) place = '';
    const matching = store.getHistory().filter((e) => (filter === 'all' || e.k === filter) && (!place || (e.g || 'lobby') === place));
    const where = h('select', { class: 'pg-where-pick', 'data-k': 'where', onchange: (ev) => { place = ev.target.value; listed = HISTORY_PAGE; render(); } },
      h('option', { value: '', text: 'Everywhere' }), places.map((id) => h('option', { value: id, text: placeName(id) })));
    where.value = place;
    const history = matching.slice(0, listed);
    const older = Math.min(HISTORY_PAGE, matching.length - history.length); // rows one more press would add
    const days = dailyTotals(store.getHistory(), store.getState().historyCut);
    const filterBtns = [['all', 'All'], ['bet', 'Bets'], ['win', 'Wins'], ['claim', 'Tokens added']].map(([id, label]) =>
      h('button', { class: 'btn btn-ghost pg-filter' + (filter === id ? ' on' : ''), 'data-k': 'filter-' + id, 'aria-pressed': filter === id ? 'true' : 'false', text: label, onclick: () => { filter = id; listed = HISTORY_PAGE; render(); } }),
    );

    const rows = history.map((e, i) => {
      const game = placeName(e.g || 'lobby');
      const signed = e.k === 'bet' ? -e.a : e.a;
      const time = new Date(e.t);
      return h(
        'tr',
        { hidden: !allHistory && i >= HISTORY_SHOWN, 'data-kind': e.k },
        h('td', { class: 'small muted', text: `${dayName(time)}, ${time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` }),
        h('td', { text: KIND[e.k] || e.k }),
        // a game still on the floor is a link back to it; "Lobby" and anything gone stay words
        h('td', {}, e.g && ctx.games.some((g) => g.id === e.g) ? h('a', { href: '#/' + e.g, text: game }) : game),
        h('td', { class: 'num ' + (signed > 0 ? 'up' : signed < 0 ? 'down' : ''), text: fmtSigned(signed) }),
        h('td', { class: 'num', text: fmt(e.b) }),
      );
    });

    const quiet = h('input', { type: 'checkbox', 'data-k': 'quiet', checked: !!st.settings.quietToasts, onchange: (e) => store.setSetting('quietToasts', e.target.checked) });
    // The ten most played games, with lifetime totals for each.
    const figure = { rounds: (g) => g.rounds, net: (g) => g.won - g.wagered, biggest: (g) => g.biggest }[gameSort];
    // the ten highest by the chosen figure (the list arrives most played first, which settles ties)
    const sortHead = (key, label) => h('th', { scope: 'col', class: 'num', 'aria-sort': gameSort === key ? 'descending' : 'none' },
      h('button', { class: 'arcade-sort', 'data-k': 'games-' + key, onclick: () => { gameSort = key; render(); } }, label, gameSort === key ? h('span', { 'aria-hidden': 'true', text: ' ▼' }) : null));
    const gameRows = store.getGameStats().sort((a, b) => figure(b) - figure(a)).slice(0, 10).map((g) => {
      const net = g.won - g.wagered;
      // with moves kept from this table and others, its rounds figure shows them in the chip history
      const moves = places.length > 1 && places.includes(g.id);
      return h(
        'tr',
        {},
        h('td', {}, h('a', { href: '#/' + g.id, text: ctx.games.find((x) => x.id === g.id)?.name ?? g.id })),
        h('td', { class: 'num' }, moves ? h('button', { class: 'pg-moves', 'data-k': 'moves-' + g.id, text: String(g.rounds), 'aria-label': `${g.rounds} ${g.rounds === 1 ? 'round' : 'rounds'}: show ${placeName(g.id)} in the chip history`, onclick: () => showPlace(g.id) }) : String(g.rounds)),
        h('td', { class: 'num ' + (net > 0 ? 'up' : net < 0 ? 'down' : ''), text: fmtSigned(net) }),
        h('td', { class: 'num', text: fmt(g.biggest) }),
      );
    });

    const calm = h('input', { type: 'checkbox', 'data-k': 'calm', checked: !!st.settings.reducedEffects, onchange: (e) => store.setSetting('reducedEffects', e.target.checked) });
    const importInput = h('input', { type: 'file', accept: 'application/json,.json', 'aria-label': 'Import a progress file', hidden: true, onchange: importProgressFile });

    const heads = {
      trophies: h('h2', { class: 'pg-h3', text: `Achievements\u00a0· ${achievementCount()} of ${ACHIEVEMENTS.length}` }),
      games: h('h2', { class: 'pg-h3', text: 'Your games' }),
      history: h('h2', { class: 'pg-h3', text: 'Chip history' }),
      settings: h('h2', { class: 'pg-h3', text: 'Settings' }),
    };
    const today = todayCard(st);
    const targets = { Today: today, Trophies: heads.trophies, Games: heads.games, History: heads.history, Settings: heads.settings };
    // These scroll rather than link: the address's # names the screen the app is on.
    const jump = h(
      'nav',
      { class: 'pg-jump', 'aria-label': 'Jump to a part of this page' },
      Object.entries(targets).map(([label, el]) => h('button', { class: 'btn btn-ghost', 'data-k': 'jump-' + label, text: label, onclick: () => {
        el.style.scrollMarginTop = `${(document.querySelector('.topbar')?.offsetHeight || 0) + 8}px`;
        el.setAttribute('tabindex', '-1');
        el.scrollIntoView({ block: 'start' });
        el.focus({ preventScroll: true });
      } })),
    );

    // A redraw replaces every control, so the one holding keyboard focus is found again: by its data-k, or for a link by
    // what it is and reads.
    const held = page.contains(document.activeElement) ? document.activeElement : null;
    const nameOf = (el) => el.dataset.k || `${el.tagName} ${el.getAttribute('href')} ${el.textContent}`;
    const alike = (name) => [...page.querySelectorAll('a[href], button, input, select')].filter((el) => nameOf(el) === name);
    const active = held && nameOf(held);
    const nth = held ? Math.max(0, alike(active).indexOf(held)) : 0;
    page.replaceChildren(
      h('a', { class: 'mg-back', href: '#/', text: '← Lobby' }),
      h('header', { class: 'pg-head' }, h('h1', { text: 'Your numbers' /* UI-W426-2 (cross-lane, features lane): the page opens with its H1; styling kept in minigames.css */ }), h('p', { class: 'muted', text: 'XP, level and achievements never add tokens and never cash out.' })),
      store.isUnsaved()
        ? h('p', { class: 'pg-unsaved', text: 'This browser is not saving your progress, so it lasts only until you reload or close the page. Blocked site data or full storage can do this. Export progress, under Settings, keeps a copy.' })
        : '',
      jump,
      h('div', { class: 'pg-top' }, today, levelBox(st)),
      weeklySection(),
      ...trophies(st, heads.trophies).filter(Boolean),
      heads.games,
      gameRows.length
        ? h('div', { class: 'pg-table-wrap pg-games' }, h('table', { class: 'pg-table' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Game' }), sortHead('rounds', 'Rounds'), sortHead('net', 'Net'), sortHead('biggest', 'Biggest win'))), h('tbody', {}, gameRows)))
        : h('p', { class: 'muted', text: 'No rounds yet. The games you play most will be listed here.' }),
      h('h2', { class: 'pg-h3', text: `Arcade bests\u00a0· ${st.arcade.plays} plays` }),
      h(
        'div',
        { class: 'pg-table-wrap pg-bests' },
        h(
          'table',
          { class: 'pg-table' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'Mini-game' }), h('th', { scope: 'col', text: 'Best' }), h('th', { scope: 'col', class: 'num', text: 'Plays' }))),
          h(
            'tbody',
            {},
            ARCADE_IDS.map((id) => {
              const best = st.arcade.best[id];
              return h('tr', {}, h('td', {}, h('a', { href: '#/' + id, text: GAME_NAMES[id] })), h('td', { 'data-set': (best != null && setOn(st.arcade.bestOn?.[id])) || null }, best == null ? 'Not played' : `${best} ${ARCADE_UNIT[id]}${bestNote(id, best)}`,
                // drawn by the stylesheet, so the cell's text stays the best alone
                best == null ? null : h('span', { class: `pg-stars pg-stars-${starsFor(id, best)}`, role: 'img', 'aria-label': `${starsFor(id, best)} of 3 stars` }),
                st.arcade.bestOn?.[id] === store.today() ? h('span', { class: 'pg-new-today', role: 'img', 'aria-label': 'New best today' }) : null), h('td', { class: 'num', text: String(st.arcade.counts?.[id] ?? 0) }));
            }),
          ),
        ),
      ),
      h('p', { class: 'muted small pg-bests-total', text: arcadeAllPlaysLine(st.arcade.counts) }),
      ...career(st).filter(Boolean),
      heads.history,
      h('p', { class: 'muted small', text: st.history.length ? `The last ${Math.min(store.HISTORY_MAX, st.history.length)} moves on this browser are kept, listed newest first.` : 'Your bets and wins will be listed here.' }),
      balanceLine([...store.getHistory()]) || '',
      dayTable(allDays ? days : days.slice(0, DAYS_SHOWN)) || '',
      partialDaysNote(allDays ? days : days.slice(0, DAYS_SHOWN)),
      days.length > DAYS_SHOWN ? h('button', { class: 'btn btn-ghost pg-more', 'data-k': 'all-days', 'aria-expanded': String(allDays), text: allDays ? `Show the last ${DAYS_SHOWN} days` : `Show all ${days.length} days`, onclick: () => { allDays = !allDays; render(); } }) : '',
      h('div', { class: 'pg-filters' }, filterBtns, places.length > 1 ? h('label', { class: 'pg-where' }, h('span', { text: 'Where' }), where) : null),
      history.length
        ? h('div', { class: 'pg-table-wrap pg-history' }, h('table', { class: 'pg-table' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col', text: 'When' }), h('th', { scope: 'col', text: 'Move' }), h('th', { scope: 'col', text: 'Where' }), h('th', { scope: 'col', text: 'Amount' }), h('th', { scope: 'col', text: 'Balance after' }))), h('tbody', {}, rows)))
        : h('p', { class: 'muted', text: place ? 'No moves of this kind there.' : filter === 'all' ? 'No chips have moved yet. Your first bet will show up here.' : 'No moves of this kind yet.' }),
      history.length > HISTORY_SHOWN ? h('button', { class: 'btn btn-ghost pg-more', 'data-k': 'all-history', 'aria-expanded': String(allHistory), text: allHistory ? 'Show fewer' : matching.length > history.length ? `Show the newest ${history.length}` : `Show all ${history.length} moves`, onclick: () => { allHistory = !allHistory; if (!allHistory) listed = HISTORY_PAGE; render(); } }) : '',
      allHistory && older > 0 ? h('button', { class: 'btn btn-ghost pg-more pg-older', 'data-k': 'older-history', text: `Show ${older} older moves`, onclick: () => {
        listed += HISTORY_PAGE;
        render();
        // the last press removes this button: focus moves to the one beside it rather than to the top of the page
        if (!root.querySelector('.pg-older')) root.querySelector('[data-k="all-history"]')?.focus();
      } }) : '',
      heads.settings,
      h('label', { class: 'pg-setting' }, calm, h('span', { text: 'Fewer flashes and shakes in mini-games (your system reduce-motion setting is always respected)' })),
      h('label', { class: 'pg-setting' }, quiet, h('span', { text: 'Quiet achievement pop-ups (they are still recorded, and their XP still counts)' })),
      h('div', { class: 'pg-setting pg-transfer' },
        h('button', { class: 'btn btn-ghost', 'data-k': 'export', text: 'Export progress', onclick: exportProgressFile }),
        h('button', { class: 'btn btn-ghost pg-import', 'data-k': 'import', text: 'Import progress', onclick: () => importInput.click() }),
        importInput,
        h('span', { class: 'muted small', text: 'Save your XP, achievements, bests, history and challenges to a file, or restore them from one. A file never changes your balance, limits or breaks.' })),
      h('div', { class: 'pg-setting' }, h('button', { class: 'btn btn-ghost btn-danger', 'data-k': 'reset', text: 'Reset progress…', onclick: confirmReset }) /* UI-L188-1: the one destructive button on the page is marked (cross-lane, ui lane) */, h('span', { class: 'muted small', text: 'Clears XP, level, chip history, arcade bests and today’s bonus. Keeps your balance, limits, breaks, lifetime stats and achievements.' })),
      // on a phone the page is many screens long: one press goes back to the section buttons (a floating button would
      // lie over the claim buttons and the table rows)
      h('p', { class: 'pg-totop' }, h('button', { class: 'btn btn-ghost', 'data-k': 'to-top', text: 'Back to the top', onclick: () => {
        window.scrollTo(0, 0);
        page.querySelector('.pg-jump button')?.focus({ preventScroll: true });
      } })),
    );
    // A re-render replaced the control that had focus: its new copy takes it. A button that is now spent hands it to its card.
    if (active) {
      const again = alike(active)[nth];
      const target = again && again.disabled ? again.closest('[data-card]') : again;
      if (target) {
        if (target !== again) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }
    }
  }

  function nextHint(a) {
    return h(
      'p',
      { class: 'pg-next muted small' },
      (a ? `Next: ${a.name}. ${a.text} +${a.xp} XP.` : 'Every achievement is unlocked.').replace(/ (\S+)$/, '\u00a0$1'),
    );
  }

  function exportProgressFile() {
    const saved = store.exportProgress();
    const blob = new Blob([JSON.stringify(saved, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `freeplay-progress-${store.today()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    // what the file holds, so a player knows it is the save they meant to keep
    const count = (n, one) => `${n.toLocaleString('en-US')} ${n === 1 ? one : one + 's'}`;
    toast(`Progress saved to a file: ${saved.xp.toLocaleString('en-US')} XP, ${count(ACHIEVEMENTS.filter((a) => saved.achievements[a.id]).length, 'achievement')}, ${count(Object.keys(saved.arcade.best).length, 'mini-game best')}`);
  }

  async function importProgressFile(e) {
    const input = e.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    const refused = (why) => toast(`${why} Nothing changed.`);
    // an export holds a few hundred short records: a big file is something else, and reading it all could freeze the tab
    if (file.size > IMPORT_MAX_BYTES) return refused('That file is too large to be a Freeplay progress file.');
    let raw;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      return refused('That file could not be read. Choose a file saved with Export.');
    }
    const r = store.importProgress(raw);
    if (!r.ok) return refused(r.reason);
    toast(r.changed ? `Progress restored: ${r.xp} XP, ${r.achievements} achievements` : 'Nothing new in that file: this browser already has all of it.');
  }

  async function confirmReset() {
    let choice;
    do {
      choice = await modal({
        title: 'Reset progress?',
        body: h('p', { text: 'This clears your XP and level, chip history, arcade bests and the daily bonus day. Achievements stay. Your balance, limits and breaks are not touched. A file saved first can bring it all back.' }),
        actions: [
          { label: 'Keep it', value: false, subtle: true },
          { label: 'Export first', value: 'export' },
          { label: 'Reset progress', value: true, primary: true },
        ],
      });
      if (choice === 'export') exportProgressFile(); // then ask again: the export is not the answer
    } while (choice === 'export');
    if (choice) {
      store.resetProgress();
      toast('Progress reset');
    }
  }

  const off = store.subscribe(render);
  render();
  return {
    unmount() {
      off();
    },
  };
}
