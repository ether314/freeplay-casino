# Freeplay

A private, local, play-money casino floor in plain HTML, CSS and JavaScript. No build step, no accounts, no purchases,
no cash-out, no prizes. `README.md` describes the games and the guardrails, including what is left out on purpose
(streak bonuses, fake winner tickers, instant refills, buying tokens). Keep all of that true.

Agents work on this repo in parallel lanes, and every lane runs unattended. The short version: decide and record
instead of asking, never wait on a person or on a long check, ship after every commit with `tools/lane/ship.sh`, keep
your backlog full, and keep going until your usage runs out.

The full rules, the lane table and the reasons behind them:

@docs/lanes/README.md

Your lane's goal, backlog, decisions and blocked items are in `docs/lanes/<lane>.md`. Read it at the start of every
session. It is the lane's memory, and it is how a new session carries on without the old conversation.
