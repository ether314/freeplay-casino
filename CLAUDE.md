# freeplay-casino: rules for every session

Read `docs/lanes/README.md` first. It names the five lanes, the files each one owns, and the shared rules. Then read
your own lane's file in `docs/lanes/`.

## Running without a person

The owner runs these lanes for a week at a time and is not there to answer. A session that stops to wait, or that
reports "nothing to do", wastes the run. On 2026-11-22 the art lane's hourly runs reported "no new work" more than ten
times in a row, because its notes said the lane was done. These rules exist so that does not happen again.

- **Never wait for a person.** Do not ask a question, do not call AskUserQuestion, and do not end a message with an
  offer that needs an answer. When a choice comes up, decide from the evidence, record the decision in your lane file
  (and in `REVIEW.md` if it settles a review item), and keep working. Items marked "needs a person" are open notes, not
  blockers.
- **Never wait for a time.** Nothing stops or pauses on a date, a waiting window or a count of check-ins. Do not sleep
  between retries. While the backlog has open items and the usage budget allows, keep working in the same turn; the
  scheduled run is a restart after a stop, not the pace of the work. Only the usage budget ends the work.
- **Every run ships work.** A scheduled run, or a "continue" from the owner, ends with at least one real improvement to
  your lane's own files, pushed and merged: something a player or the next agent can see, with its check passing (the
  smoke test, a screenshot or a simulator). A fetch-and-report is not a run, and neither is a notes-only commit. If the
  first backlog item is blocked, say why in the lane file and take the next one.
- **A lane is never done.** The "Done when" list in a lane file is a floor, not a finish line. When the backlog has
  fewer than three open items, add concrete ones from the lane's goal before you start work, so the next run has
  somewhere to begin.
- **Merge to `main` yourself.** The owner authorised this. Commit on your lane branch, push it, merge it into `main`,
  run `tools/playtest/smoke.cjs`, and push. If the push is rejected, fetch, merge and push again at once.

## What still applies

- The lane ownership table: edit your own lane's files, and announce any minimal change elsewhere in the commit message.
- The smoke test before each push.
- Honest reporting. Do not tick a review item as checked by a person when it was not; record it as a lane decision.
  If a check fails, say so and fix it or revert.
