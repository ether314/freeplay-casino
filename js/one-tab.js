// One song across tabs. The tab that may sound holds the Web Lock 'freeplay-song'. A tab that wants it says so on a BroadcastChannel;
// the holder silences its song first and only then lets the lock go, so two open tabs never sound together.
//   oneTab({ silence(done), granted() }) -> { claim(), holds() }
// claim() is for something the player did in this tab (a press, coming back to it, switching the music on): the newest claim wins.

const NAME = 'freeplay-song';
const WAIT_MS = 1500; // a holder that has not let go by now is frozen: take the lock from it

export function oneTab({ silence, granted }) {
  const id = `${Date.now()}-${Math.random()}`;
  const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(NAME) : null;
  const locks = typeof navigator === 'undefined' ? null : navigator.locks;
  let holds = false;
  let release = null; // lets the held lock go
  let pending = null; // the request (or, without locks, the wait) still to be granted
  let claimedAt = 0;

  function take() {
    holds = true;
    granted();
  }

  function cancel() {
    if (!pending) return;
    clearTimeout(pending.timer);
    pending.abort?.abort();
    pending = null;
  }

  function request(steal) {
    const req = { abort: steal ? null : new AbortController(), timer: 0, held: false };
    pending = req;
    if (!steal) {
      req.timer = setTimeout(() => {
        cancel();
        request(true);
      }, WAIT_MS);
    }
    locks
      .request(NAME, steal ? { steal: true } : { signal: req.abort.signal }, () => {
        clearTimeout(req.timer);
        if (pending !== req) return undefined; // cancelled while it waited: give the lock straight back
        pending = null;
        req.held = true;
        const held = new Promise((resolve) => {
          release = resolve;
        });
        take();
        return held;
      })
      .catch(() => {
        // aborted before it was granted, or stolen from us while we held it
        if (req.held && holds) {
          holds = false;
          release = null;
          silence(() => {});
        } else if (pending === req) {
          // the lock was refused outright (a framed or locked-down page): there is nothing to hold, so play
          clearTimeout(req.timer);
          pending = null;
          take();
        }
      });
  }

  channel?.addEventListener('message', ({ data }) => {
    if (!data || !(data.at > claimedAt || (data.at === claimedAt && data.id > id))) return; // an older claim than ours
    cancel();
    if (!holds) return;
    holds = false;
    const let_go = release;
    release = null;
    silence(() => let_go?.());
  });

  return {
    holds: () => holds,
    claim() {
      if (holds || pending) return;
      claimedAt = Date.now();
      channel?.postMessage({ at: claimedAt, id });
      if (locks) request(false);
      else if (channel) {
        // no Web Locks (an insecure origin): give the other tab a moment to fall silent
        pending = {
          timer: setTimeout(() => {
            pending = null;
            take();
          }, 500),
        };
      } else take();
    },
  };
}
