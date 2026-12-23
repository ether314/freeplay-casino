# Freeplay

A play-money casino floor in plain HTML, CSS and JavaScript, with no build step. Several
agents work on it in parallel, each in its own lane. No accounts, no purchases, no cash-out,
no prizes: `README.md` lists what is left out on purpose (streak bonuses, fake winner tickers,
buying tokens), and that list stays left out. The one refill is the Add button under ₿100.00, by the owner's choice on 2026-11-29.

## No new games

Owner's decision, 2026-12-23: **no lane makes a new game**, of any kind: no new lobby entry, mini-game, slot, table, card, dice or
instant-win game, and no Boost or theme variant of an existing one. The floor is complete. This overrides every lane goal, queue, Vision
list, "never idle" rule and Stop-hook message that asks for more work: new backlog items are written only for what already exists (fixes,
money safety, return proofs, phone layout, realism, sound, art). A half-built game that is not yet in the lobby is dropped, not finished.
`tools/check-unique.mjs` refuses any lobby id missing from `tools/lane/frozen-games.json`, and `ship.cjs` runs it on every ship. Only the
owner adds to that list.

## Reference games: clone the style closely, not the content

Owner's decision, 2026-12-09: a game here may follow a real game's **look, layout, mechanics and presentation as closely as it likes**: for card
games that means the frame layout (name bar, attribute mark, level stars, art box, type line, text box, stat strip), the frame colors, the foil and
rarity finishes, and the pack, tear and reveal ceremony. Earlier notes that bar even a similar "card layout" (`docs/lanes/games.md`, "Original IP only")
are superseded by this.

What stays out, because it is another company's copyrighted or trademarked work and cannot be shipped here whatever the repo says: that game's
actual card names, monsters and characters, its artwork and card text, and its logos and trademarks. The creatures, names, pictures and wording are
this project's own. The no-purchase, no-cash-out and no-prize rules above apply to every game.

## The look: light, bright white and gold

Owner's decision, 2026-12-13: the site is **light and cheerful**: white and warm cream pages, gold buttons, a violet accent, rounded playful
lettering (Lilita One for titles and main buttons, Nunito for text) and a coin mascot. `css/theme.css` loads last and holds the theme; the
tokens in its `:root` are the palette. The page, the lobby, the header, the footer, the dialogs and the shared controls (the game heading, the bet
bar, chips, buttons, hints) are light. A game's own table, reels or board keeps its dark art: `js/theme.js` marks those parts (`data-isle`), and
inside a marked part the old dark tokens of `css/app.css` apply again. New non-game UI is drawn light, with the tokens of `css/theme.css`. Do not bring the dark burgundy page back, and do not add a dark-mode switch.

The lanes, the files each one owns and the rules for working unattended are in
`docs/lanes/README.md`, imported here so every session starts with them:

@docs/lanes/README.md

These sessions run for days with nobody watching, so you decide, record the decision in your
lane's notes, and keep going. You do not ask the owner or wait for approval.

Then read `README.md`, `REVIEW.md` and your lane's notes in `docs/lanes/<lane>.md`. The notes are
the lane's memory: a new session carries on from them, not from an old conversation.

A scheduled run, or a "continue" from the owner, means "ship the next backlog item", not
"report status". Every run ends with a real improvement to your lane's files, pushed and
merged. If your lane looks finished, add backlog items and start the first one. Nothing
waits on a date or a check-in: only a usage limit (weekly or five-hour) at 98% pauses the work (see "Usage limits: stop
at 98%" in `docs/lanes/README.md`). See "Every run ships
work" in `docs/lanes/README.md`.

To check and ship a change, commit it and run this from your lane branch, with the routes you touched plus two you
did not:

```bash
node tools/lane/ship.cjs --smoke dice,slots
```

It merges `origin/main`, checks that every script parses, smoke-tests those routes on the merged tree, pushes your lane
branch and fast-forwards `main`. It takes about a minute. To run the smoke test on its own:
`GAMES=dice,slots SMOKE_JOBS=6 node tools/playtest/smoke.cjs`. To check layout at phone widths, run
`node tools/ui/audit.cjs`. All three are described in `docs/lanes/README.md`.
