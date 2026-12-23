// The Progress page (#/progress), and the reward strip and small progress card in the lobby: level, daily bonus, achievements,
// chip history and settings. Everything here is local and play money: XP and points never become tokens.
import * as store from '../store.js';
import { h, fmt, fmtSigned, modal, reducedMotion, toast } from '../ui.js';
import { sfx } from '../audio.js';
import { ACHIEVEMENTS, achievementCount, achievementProgress, groupCounts } from './achievements.js';
import { WEEKLY_POOL, challengesFor, daysLeftInWeek, nextWeekStart, weekStart, weekValue } from './weekly.js';
import { levelTitle } from './levels.js';
import { dailyPickId, PICK_XP } from './pick.js';
import { bestNote } from './arcade.js';

const GAME_NAMES = { whack: 'Whack-a-Gem', stack: 'Stack Tower', memory: 'Gem Pairs', reaction: 'Quick Draw', catch: 'Gem Catch', echo: 'Gem Echo', strike: 'High Striker', lockpick: 'Lockpick', dig: 'Gem Dig' };
const ARCADE_IDS = ['whack', 'stack', 'memory', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig'];
const ARCADE_UNIT = { whack: 'points', stack: 'slabs', memory: 'points', reaction: 'points', catch: 'points', echo: 'points', strike: 'points', lockpick: 'points', dig: 'points' };
const KIND = { bet: 'Bet', win: 'Won', claim: 'Daily tokens' };


const levelBar = (xp) => {
  const level = store.levelFor(xp);
  const from = store.xpForLevel(level);
  const to = store.xpForLevel(level + 1);
  const pct = Math.min(100, Math.round(((xp - from) / (to - from)) * 100));
  return { level, pct, now: xp - from, need: to - from };
};

/** Totals per local day from the chip ledger: bets, wins, net (wins minus bets) and daily top-ups. Newest day first.
 *  Top-ups are not part of net: they are play money added by the daily tokens, not something won at a table. */
/** Today's arcade pick and whether its bonus is in, for the daily bonus block. */
function pickLine(st) {
  const day = store.today();
  return `Today's pick: ${GAME_NAMES[dailyPickId(day)]}. ${st.pickDay === day ? 'Bonus claimed today.' : `Play it for +${PICK_XP} XP, once.`}`;
}

/** The newest unlocked achievements, newest first: [{ def, when }]. Pure: takes the saved unlock times. */
export function recentAchievements(unlocked, defs = ACHIEVEMENTS, n = 3) {
  return defs
    .filter((a) => unlocked[a.id])
    .map((a) => ({ def: a, when: unlocked[a.id] }))
    .sort((x, y) => y.when - x.when)
    .slice(0, n);
}

/** The first locked achievement in list order, or null when all are unlocked. Pure. */
export function nextAchievement(unlocked, defs = ACHIEVEMENTS) {
  return defs.find((a) => !unlocked[a.id]) || null;
}

export function dailyTotals(history) {
  const byDay = new Map();
  for (const e of history) {
    const d = new Date(e.t);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const row = byDay.get(key) || { key, label: d.toLocaleDateString([], { month: 'short', day: 'numeric' }), wagered: 0, won: 0, topups: 0 };
    if (e.k === 'bet') row.wagered += e.a;
    else if (e.k === 'win') row.won += e.a;
    else if (e.k === 'claim') row.topups += e.a;
    byDay.set(key, row);
  }
  return [...byDay.values()]
    .map((r) => ({ ...r, net: r.won - r.wagered }))
    .sort((a, b) => (a.key < b.key ? 1 : a.key > b.key ? -1 : 0));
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
  return xp ? `${xp} XP from achievements this week.` : '';
}

function achievementsWeekLine(unlocked) {
  const n = achievementsSince(unlocked, weekStart());
  return n ? `${n} unlocked this week.` : '';
}

function daysLeftLabel(n) {
  return n === 1 ? 'Last day to finish this week’s challenges.' : `${n} days left to finish this week’s challenges.`;
}

function weeklySection() {
  const start = store.getState().week.start || weekStart();
  const fmtValue = (c, v) => (c.key === 'wagered' ? fmt(v) : String(v));
  const rows = challengesFor(start).map((c) => {
    const p = store.weeklyProgress(c);
    const button = h('button', {
      class: 'btn btn-primary pg-weekly-claim',
      text: p.claimed ? 'Claimed' : p.done ? `Claim ${c.xp} XP` : `Claim ${c.xp} XP when met`,
      disabled: !p.done || p.claimed,
      onclick: () => {
        const xp = store.claimWeekly(c);
        if (xp) toast(`+${xp} XP for "${c.text}"`);
      },
    });
    return h('li', { class: 'pg-weekly-row' + (p.claimed ? ' on' : ''), 'data-id': c.id },
      h('strong', { text: c.text.replace(/ (\S+)$/, '\u00a0$1') }),
      h('span', { class: 'muted small', text: `${fmtValue(c, Math.min(p.value, p.goal))} of ${fmtValue(c, p.goal)} this week\u00a0· ${c.xp} XP` }),
      c.key === 'games' ? h('span', { class: 'muted small pg-week-played', text: `Played: ${(store.getState().week.games || []).map((id) => GAME_NAMES[id] || id).join(', ') || 'none yet'}` }) : null,
      button);
  });
  const w = store.getState().week;
  const resetLine = h('p', { class: 'pg-week-reset small', text: resetText(nextWeekStart()) });
  const weekXp = w.xpClaimed || 0;
  const weekXpLine = h('p', { class: 'pg-week-xp small', text: weekXp ? `${weekXp} XP claimed from weekly challenges this week.` : '' });
  const glance = h('p', { class: 'pg-week-line small', text: `This week so far: ${w.rounds} table rounds, ${fmt(w.wagered)} wagered, ${w.payouts} payouts.` });
  const weekGames = (w.games || []).length;
  const weekGamesLine = h('p', { class: 'pg-week-games small', text: weekGames ? `${weekGames} ${weekGames === 1 ? 'mini-game' : 'mini-games'} played this week.` : '' });
  return h('section', { class: 'pg-weekly', 'aria-label': "This week's challenges" },
    glance,
    weekXpLine,
    resetLine,
    weekGamesLine,
    h('h2', { class: 'pg-h3', text: "This week's challenges" }),
    h('p', { class: 'muted small', text: 'Three a week, the same for everyone on the same week. Missing a week costs nothing, and each one pays its XP once.' }),
    h('p', { class: 'muted small pg-days-left', text: daysLeftLabel(daysLeftInWeek()) }),
    h('ul', { class: 'pg-weekly-list' }, rows));
}

/** One row per local day: bets, wins, net and top-ups. Empty until there is some history. */
function dayTable(days) {
  if (!days.length) return null;
  const head = h('tr', {}, h('th', { text: 'Day' }), h('th', { class: 'num', text: 'Wagered' }), h('th', { class: 'num', text: 'Won' }), h('th', { class: 'num', text: 'Net' }), h('th', { class: 'num', text: 'Tokens added' }));
  const rows = days.map((d) => {
    const cls = 'num ' + (d.net > 0 ? 'up' : d.net < 0 ? 'down' : '');
    return h('tr', {}, h('td', { text: d.label }), h('td', { class: 'num', text: fmt(d.wagered) }), h('td', { class: 'num', text: fmt(d.won) }), h('td', { class: cls, text: fmtSigned(d.net) }), h('td', { class: 'num', text: fmt(d.topups) }));
  });
  return h('div', { class: 'pg-table-wrap pg-days' }, h('table', { class: 'pg-table' }, h('thead', {}, head), h('tbody', {}, rows)));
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
export function achievementsSince(unlocked, start) {
  const [y, m, d] = start.split('-').map(Number);
  const from = new Date(y, m - 1, d).getTime();
  return Object.values(unlocked || {}).filter((t) => t >= from).length;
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
    const rounds = store.getSession().rounds;
    // Mini-games add XP but no table rounds, so a visit of only those names the XP alone.
    recap.textContent = rounds || !xpNow ? `This visit: +${xpNow} XP, ${rounds} ${rounds === 1 ? 'round' : 'rounds'}` : `This visit: +${xpNow} XP`;
    recap.hidden = !rounds && !xpNow;
    const next = ACHIEVEMENTS.find((a) => !store.hasAchievement(a.id));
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
    { cls: 'pg-strip-chest', what: 'Chest', value: 'Open', label: 'Chest: open today\u2019s chest', ready: () => store.canOpenChest(), take: () => store.openChest(), said: (xp) => `The chest held ${xp} XP` },
    { cls: 'pg-strip-bonus', what: 'Bonus', value: `+${store.DAILY_BONUS_XP} XP`, label: `Bonus +${store.DAILY_BONUS_XP} XP: claim the daily bonus`, ready: () => store.canClaimDailyBonus(), take: () => store.claimDailyBonus(), said: (xp) => `+${xp} XP daily bonus` },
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
      const pop = h('span', { class: 'pg-pop', 'aria-hidden': 'true', text: `+${xp} XP` });
      pop.style.left = chipAt.left - stripAt.left + chipAt.width / 2 + 'px';
      pop.style.top = chipAt.top - stripAt.top + 'px';
      el.append(pop);
      setTimeout(() => pop.remove(), 1000);
    }
    // the button is gone: keep the keyboard in the strip, on the next reward or the Progress link
    if (hadFocus) (rewards.find((x) => !x.el.hidden)?.el || progressLink).focus({ preventScroll: true });
  };
  for (const r of rewards) r.el = h('button', { class: `btn btn-primary pg-chip ${r.cls}`, type: 'button', 'aria-label': r.label, onclick: () => take(r) }, chip(r.what, r.value));
  const weeklyCount = h('span', { class: 'pg-chip-do' });
  const weekly = h('a', { class: 'btn btn-ghost pg-chip pg-strip-weekly', href: '#/progress', onclick: () => sfx('click') }, h('span', { class: 'pg-chip-what', text: 'Weekly' }), ' ', weeklyCount);
  const claims = h('div', { class: 'pg-strip-claims' }, rewards.map((r) => r.el), weekly);
  const el = h(
    'section',
    { class: 'pg-strip', 'aria-label': 'Rewards' },
    h('div', { class: 'pg-strip-level' }, name, bar),
    h('div', { class: 'pg-strip-links' }, progressLink, link('#/arcade', 'Arcade')),
    claims,
  );
  function render() {
    const st = store.getState();
    const lb = levelBar(st.xp);
    name.textContent = `Level ${lb.level}\u00a0· ${levelTitle(lb.level)}`;
    fill.style.width = lb.pct + '%';
    bar.setAttribute('aria-label', `XP to level ${lb.level + 1}`);
    bar.setAttribute('aria-valuemax', lb.need);
    bar.setAttribute('aria-valuenow', lb.now);
    for (const r of rewards) r.el.hidden = !r.ready();
    const ready = readyWeekly(st.week);
    weekly.hidden = !ready;
    weeklyCount.textContent = `${ready} ready`;
    weekly.setAttribute('aria-label', `Weekly ${ready} ready: claim on the Progress page`);
    claims.hidden = !ready && rewards.every((r) => r.el.hidden);
  }
  const off = store.subscribe(render);
  render();
  return { el, dispose: off };
}

/** The full page. Re-renders itself on every store change while it is open. */
export function mount(root, ctx) {
  const page = h('section', { class: 'pg-page' });
  root.append(page);
  let filter = 'all'; // chip history filter: all | bet | win | claim

  function render() {
    const st = store.getState();
    const lb = levelBar(st.xp);
    const history = store.getHistory().filter((e) => filter === 'all' || e.k === filter).slice(0, 40);
    const days = dailyTotals(store.getHistory());
    const filterBtns = [['all', 'All'], ['bet', 'Bets'], ['win', 'Wins'], ['claim', 'Daily tokens']].map(([id, label]) =>
      h('button', { class: 'btn btn-ghost pg-filter' + (filter === id ? ' on' : ''), 'aria-pressed': filter === id ? 'true' : 'false', text: label, onclick: () => { filter = id; render(); } }),
    );
    const claimBtn = h('button', {
      class: 'btn btn-primary',
      text: store.canClaimDailyBonus() ? 'Claim 25 XP' : 'Claimed today',
      disabled: !store.canClaimDailyBonus(),
      onclick: () => {
        const xp = store.claimDailyBonus();
        if (xp) toast(`+${xp} XP daily bonus`);
      },
    });

    // The list is built once per render; the checkbox above hides the unlocked rows in place.
    const achs = h('ul', { class: 'pg-achs' });
    // Two boxes filter the list in place: Locked only and Unlocked only (ticking one unticks the other).
    const applyAchFilter = () => achs.querySelectorAll('.pg-ach').forEach((li) => {
      li.hidden = (lockedBox.checked && li.classList.contains('on')) || (unlockedBox.checked && !li.classList.contains('on'));
    });
    const lockedBox = h('input', { type: 'checkbox', class: 'pg-locked-box', onchange: () => { if (lockedBox.checked) unlockedBox.checked = false; applyAchFilter(); } });
    const unlockedBox = h('input', { type: 'checkbox', class: 'pg-unlocked-box', onchange: () => { if (unlockedBox.checked) lockedBox.checked = false; applyAchFilter(); } });
    const badges = ACHIEVEMENTS.map((a) => {
      const when = st.achievements[a.id];
      return h(
        'li',
        { class: 'pg-ach' + (when ? ' on' : '') },
        h('strong', { text: a.name }),
        h('span', { class: 'muted small', text: a.text.replace(/ (\S+)$/, '\u00a0$1') }),
        h('span', { class: 'pg-ach-meta small', text: when ? `Unlocked ${new Date(when).toLocaleDateString()}\u00a0· +${a.xp} XP` : (() => { const pr = achievementProgress(a.id, st); return pr ? `Locked\u00a0· ${pr.text}\u00a0· ${a.xp} XP` : `Locked\u00a0· ${a.xp} XP`; })() }),
      );
    });
    achs.append(...badges);

    const rows = history.map((e) => {
      const game = e.g ? (ctx.games.find((g) => g.id === e.g)?.name ?? GAME_NAMES[e.g] ?? e.g) : 'Lobby';
      const signed = e.k === 'bet' ? -e.a : e.a;
      const time = new Date(e.t);
      return h(
        'tr',
        {},
        h('td', { class: 'small muted', text: time.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) }),
        h('td', { text: KIND[e.k] || e.k }),
        h('td', { text: game }),
        h('td', { class: 'num ' + (signed > 0 ? 'up' : signed < 0 ? 'down' : ''), text: fmtSigned(signed) }),
        h('td', { class: 'num', text: fmt(e.b) }),
      );
    });

    const quiet = h('input', { type: 'checkbox', checked: !!st.settings.quietToasts, onchange: (e) => store.setSetting('quietToasts', e.target.checked) });
    // The ten most played games, with lifetime totals for each.
    const gameRows = store.getGameStats().slice(0, 10).map((g) => {
      const net = g.won - g.wagered;
      return h(
        'tr',
        {},
        h('td', {}, h('a', { href: '#/' + g.id, text: ctx.games.find((x) => x.id === g.id)?.name ?? g.id })),
        h('td', { class: 'num', text: String(g.rounds) }),
        h('td', { class: 'num ' + (net > 0 ? 'up' : net < 0 ? 'down' : ''), text: fmtSigned(net) }),
        h('td', { class: 'num', text: fmt(g.biggest) }),
      );
    });

    const calm = h('input', { type: 'checkbox', checked: !!st.settings.reducedEffects, onchange: (e) => store.setSetting('reducedEffects', e.target.checked) });

    page.replaceChildren(
      h('a', { class: 'mg-back', href: '#/', text: '← Lobby' }),
      h('header', { class: 'pg-head' }, h('h1', { text: 'Your numbers' /* UI-W426-2 (cross-lane, features lane): the page opens with its H1; styling kept in minigames.css */ }), h('p', { class: 'muted', text: 'XP, level and achievements never add tokens and never cash out.' })),
      h(
        'div',
        { class: 'pg-top' },
        h('div', { class: 'pg-level-box' }, h('span', { class: 'pg-eyebrow', text: 'LEVEL' }), h('strong', { class: 'pg-big', text: String(lb.level) }), h('p', { class: 'pg-title', text: levelTitle(lb.level) }), h('div', { class: 'pg-bar' }, h('i', { style: `width:${lb.pct}%` })), h('p', { class: 'muted small', text: `${lb.now} of ${lb.need} XP to level ${lb.level + 1}\u00a0· ${st.xp} XP total` })),
        h(
          'div',
          { class: 'pg-daily' },
          h('span', { class: 'pg-eyebrow', text: 'TODAY\u2019S CHALLENGE' }),
          h('p', { text: challengeLine() }),
          h('button', {
            class: 'btn btn-primary',
            text: `Claim ${store.CHALLENGE_XP} XP`,
            disabled: !store.challenge().ready,
            onclick: () => {
              const xp = store.claimChallenge();
              if (xp) toast(`+${xp} XP for today's challenge`);
            },
          }),
          h('p', { class: 'muted small', text: `Play ${store.CHALLENGE_ROUNDS} table rounds in one day (mini-games do not count). Once a day, for XP.` }),
        ),
        h(
          'div',
          { class: 'pg-daily pg-chest' },
          h('span', { class: 'pg-eyebrow', text: 'DAILY CHEST' }),
          h('p', { text: store.canOpenChest() ? 'A chest is waiting: open it for a random 10 to 50 XP.' : 'Opened today. The next chest is tomorrow.' }),
          h('button', {
            class: 'btn btn-primary pg-chest-open',
            text: store.canOpenChest() ? 'Open the chest' : 'Opened today',
            disabled: !store.canOpenChest(),
            onclick: () => {
              const xp = store.openChest();
              if (xp) toast(`The chest held ${xp} XP`);
            },
          }),
          h('p', { class: 'muted small', text: 'XP only, once a day. It never adds to your balance.' }),
          h('p', { class: 'muted small pg-chests-opened', text: chestsLine(st.stats.chests || 0) }),
          h('p', { class: 'muted small pg-echo-rounds', text: `Gem Echo: ${st.stats.echoRounds || 0} ${(st.stats.echoRounds || 0) === 1 ? 'round' : 'rounds'} cleared.` }),
          h('p', { class: 'muted small pg-guesses', text: `Lockpick: ${st.stats.guesses || 0} ${(st.stats.guesses || 0) === 1 ? 'guess' : 'guesses'} made.` }),
          h('p', { class: 'muted small pg-perfects', text: `Perfect games: ${st.stats.perfects || 0}.` }),
          h('p', { class: 'muted small pg-stack-slabs', text: `Stack Tower: ${st.stats.slabs || 0} ${(st.stats.slabs || 0) === 1 ? 'slab' : 'slabs'} stacked.` }),
          h('p', { class: 'muted small pg-catch-crowns', text: `Gem Catch: ${st.stats.crowns || 0} ${(st.stats.crowns || 0) === 1 ? 'crown' : 'crowns'} caught.` }),
          h('p', { class: 'muted small pg-lockpick-cracks', text: `Lockpick: ${st.stats.cracks || 0} ${(st.stats.cracks || 0) === 1 ? 'code' : 'codes'} cracked.` }),
          h('p', { class: 'muted small pg-reaction-taps', text: `Quick Draw: ${st.stats.taps || 0} ${(st.stats.taps || 0) === 1 ? 'tap' : 'taps'}.` }),
          h('p', { class: 'muted small pg-lockpick-games', text: `Lockpick: ${st.stats.lockpickGames || 0} ${(st.stats.lockpickGames || 0) === 1 ? 'game' : 'games'} finished.` }),
          h('p', { class: 'muted small pg-reaction-games', text: `Quick Draw: ${st.stats.reactionGames || 0} ${(st.stats.reactionGames || 0) === 1 ? 'game' : 'games'} finished.` }),
          h('p', { class: 'muted small pg-catch-games', text: `Gem Catch: ${st.stats.catchGames || 0} ${(st.stats.catchGames || 0) === 1 ? 'game' : 'games'} finished.` }),
          h('p', { class: 'muted small pg-memory-games', text: `Gem Pairs: ${st.stats.memoryGames || 0} ${(st.stats.memoryGames || 0) === 1 ? 'game' : 'games'} finished.` }),
          h('p', { class: 'muted small pg-memory-pairs', text: `Gem Pairs: ${st.stats.pairs || 0} ${(st.stats.pairs || 0) === 1 ? 'pair' : 'pairs'} found.` }),
          h('p', { class: 'muted small pg-dig-gems', text: `Gem Dig: ${st.stats.gems || 0} ${(st.stats.gems || 0) === 1 ? 'gem' : 'gems'} found.` }),
          h('p', { class: 'muted small pg-chests-week', text: chestsWeekLine(st.week.chests || 0) }),
          h('p', { class: 'muted small pg-chest-last', text: lastChestLine(st.chestDay) }),
          h('p', { class: 'muted small pg-chest-xp', text: chestXpText(st.stats.chestXp || 0, st.stats.chests || 0) }),
          h('p', { class: 'muted small pg-days', text: daysLine(st.stats.days || 0) }),
        ),
        h('div', { class: 'pg-daily' }, h('span', { class: 'pg-eyebrow', text: 'DAILY BONUS' }), h('p', { text: dailyLine() }), claimBtn, h('p', { class: 'muted small', text: 'The daily bonus is XP. Your balance still tops up once a day, as before.' }), h('p', { class: 'muted small pg-pick-line', text: pickLine(st) }), h('p', { class: 'muted small pg-picks-claimed', text: picksLine(st.stats.picks || 0) })),
      ),
      weeklySection(),
      nextHint(st),
      h('h2', { class: 'pg-h3', text: `Achievements\u00a0· ${achievementCount()} of ${ACHIEVEMENTS.length}` }),
      h('p', { class: 'muted small pg-ach-groups', text: groupCounts(st.achievements).map((g) => `${g.name} ${g.got} of ${g.total}`).join('\u00a0· ') }),
      h('p', { class: 'muted small pg-ach-xp', text: `${achievementXp(st.achievements)} XP from achievements` }),
      h('p', { class: 'muted small pg-ach-week', text: achievementsWeekLine(st.achievements) }),
      h('p', { class: 'muted small pg-ach-week-xp', text: achievementsWeekXpLine(st.achievements) }),
      h(
        'div',
        { class: 'pg-recent' },
        h('span', { class: 'pg-eyebrow', text: 'RECENT' }),
        recentAchievements(st.achievements).length
          ? h('ul', { class: 'pg-recent-list' }, recentAchievements(st.achievements).map(({ def, when }) => h('li', {}, h('strong', { text: def.name }), h('span', { class: 'muted small', text: `\u00a0· ${new Date(when).toLocaleDateString()}` }))))
          : h('p', { class: 'muted small', text: 'No achievements yet. Play a round to get your first.' }),
      ),
      h('label', { class: 'pg-locked-only' }, lockedBox, h('span', { text: ' Locked only' })),
      h('label', { class: 'pg-locked-only' }, unlockedBox, h('span', { text: ' Unlocked only' })),
      achs,
      h('h2', { class: 'pg-h3', text: 'Your games' }),
      gameRows.length
        ? h('div', { class: 'pg-table-wrap pg-games' }, h('table', { class: 'pg-table' }, h('thead', {}, h('tr', {}, h('th', { text: 'Game' }), h('th', { class: 'num', text: 'Rounds' }), h('th', { class: 'num', text: 'Net' }), h('th', { class: 'num', text: 'Biggest win' }))), h('tbody', {}, gameRows)))
        : h('p', { class: 'muted', text: 'No rounds yet. The games you play most will be listed here.' }),
      h('h2', { class: 'pg-h3', text: `Arcade bests\u00a0· ${st.arcade.plays} plays` }),
      h(
        'div',
        { class: 'pg-table-wrap pg-bests' },
        h(
          'table',
          { class: 'pg-table' },
          h('thead', {}, h('tr', {}, h('th', { text: 'Mini-game' }), h('th', { text: 'Best' }), h('th', { class: 'num', text: 'Plays' }))),
          h(
            'tbody',
            {},
            ARCADE_IDS.map((id) => {
              const best = st.arcade.best[id];
              return h('tr', {}, h('td', {}, h('a', { href: '#/' + id, text: GAME_NAMES[id] })), h('td', { text: best == null ? 'Not played' : `${best} ${ARCADE_UNIT[id]}${bestNote(id, best)}` }), h('td', { class: 'num', text: String(st.arcade.counts?.[id] ?? 0) }));
            }),
          ),
        ),
      ),
      h('p', { class: 'muted small pg-bests-total', text: arcadeAllPlaysLine(st.arcade.counts) }),
      h('h2', { class: 'pg-h3', text: 'Chip history' }),
      h('p', { class: 'muted small', text: `The last ${Math.min(store.HISTORY_MAX, st.history.length)} moves on this browser, newest first. Shows up to 40.` }),
      dayTable(days) || '',
      h('div', { class: 'pg-filters' }, filterBtns),
      history.length
        ? h('div', { class: 'pg-table-wrap pg-history' }, h('table', { class: 'pg-table' }, h('thead', {}, h('tr', {}, h('th', { text: 'When' }), h('th', { text: 'Move' }), h('th', { text: 'Where' }), h('th', { text: 'Amount' }), h('th', { text: 'Balance after' }))), h('tbody', {}, rows)))
        : h('p', { class: 'muted', text: filter === 'all' ? 'No chips have moved yet. Your first bet will show up here.' : 'No moves of this kind yet.' }),
      h('h2', { class: 'pg-h3', text: 'Settings' }),
      h('label', { class: 'pg-setting' }, calm, h('span', { text: 'Fewer flashes and shakes in mini-games (your system reduce-motion setting is always respected)' })),
      h('label', { class: 'pg-setting' }, quiet, h('span', { text: 'Quiet achievement pop-ups (they are still recorded, and their XP still counts)' })),
      h('div', { class: 'pg-setting pg-transfer' },
        h('button', { class: 'btn btn-ghost', text: 'Export progress', onclick: exportProgressFile }),
        h('label', { class: 'btn btn-ghost pg-import' }, 'Import progress', h('input', { type: 'file', accept: 'application/json,.json', 'aria-label': 'Import a progress file', hidden: true, onchange: importProgressFile })),
        h('span', { class: 'muted small', text: 'Save your XP, achievements, bests, history and challenges to a file, or restore them from one. A file never changes your balance, limits or breaks.' })),
      h('div', { class: 'pg-setting' }, h('button', { class: 'btn btn-ghost btn-danger', text: 'Reset progress…', onclick: confirmReset }) /* UI-L188-1: the one destructive button on the page is marked (cross-lane, ui lane) */, h('span', { class: 'muted small', text: 'Clears XP, level, chip history, arcade bests and today’s bonus. Keeps your balance, limits, breaks, lifetime stats and achievements.' })),
    );
  }

  function nextHint(st) {
    const a = nextAchievement(st.achievements);
    return h(
      'p',
      { class: 'pg-next muted small' },
      (a ? `Next: ${a.name}. ${a.text} +${a.xp} XP.` : 'Every achievement is unlocked.').replace(/ (\S+)$/, '\u00a0$1'),
    );
  }

  function exportProgressFile() {
    const blob = new Blob([JSON.stringify(store.exportProgress(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = h('a', { href: url, download: `freeplay-progress-${store.today()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Progress saved to a file');
  }

  async function importProgressFile(e) {
    const input = e.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    let raw;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      toast('That file is not valid JSON.');
      return;
    }
    const r = store.importProgress(raw);
    toast(r.ok ? `Progress restored: ${r.xp} XP, ${r.achievements} achievements` : r.reason);
  }

  async function confirmReset() {
    const choice = await modal({
      title: 'Reset progress?',
      body: h('p', { text: 'This clears your XP and level, chip history, arcade bests and the daily bonus day. Achievements stay. Your balance, limits and breaks are not touched.' }),
      actions: [
        { label: 'Keep it', value: false, subtle: true },
        { label: 'Reset progress', value: true, primary: true },
      ],
    });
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
