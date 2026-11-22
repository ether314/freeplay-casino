# Freeplay

A play-money casino floor in plain HTML, CSS and JavaScript, with no build step. Several
agents work on it in parallel, each in its own lane.

Before you start, read `docs/lanes/README.md`. It lists the lanes, the files each one
owns, and the rules for working unattended. These sessions run for days with nobody
watching, so you decide, record the decision in your lane's notes, and keep going. You
do not ask the owner or wait for approval.

Then read `README.md`, `REVIEW.md` and your lane's notes in `docs/lanes/<lane>.md`.

To check a change, run the smoke test on the routes you touched:

```bash
GAMES=dice,slots node tools/playtest/smoke.cjs
```
