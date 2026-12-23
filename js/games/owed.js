// What a round in flight still owes the player (games lane). Once the stake is taken, the game sets what leaving would pay right now:
// the drawn result (pay and finishRound) while it animates, or the stake back while it waits for a choice. That is paid exactly once:
// by the game when its animation ends, by unmount() when the player goes to another screen, or on pagehide when the tab is closed or
// reloaded, so leaving a game never loses a stake. tools/playtest/leave-check.cjs proves it for every route.
//
//   const owed = owedRound();
//   ...after placeBet, once the result is drawn:  owed.set(() => { if (ret > 0) store.payout(ret); store.finishRound(); });
//   ...when the animation ends (after `if (dead) return;`):  owed.pay();
//   ...in unmount():  dead = true; owed.close();
export function owedRound() {
  let due = null;
  const pay = () => {
    const f = due;
    due = null;
    f?.();
  };
  window.addEventListener('pagehide', pay);
  return {
    set(fn) { due = fn; },
    /** Drop what is owed without paying it (the round was settled some other way). */
    clear() { due = null; },
    pay,
    /** Leaving the screen: pay what is owed and stop listening. */
    close() {
      pay();
      window.removeEventListener('pagehide', pay);
    },
  };
}
