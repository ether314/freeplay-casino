# Table-cover captures

`mines.png` is the captured board of the Mines game, the input for the Mines lobby cover (`assets/tables/cover-mines.webp`). The gate's informational `table-covers` line rebuilds the cover from it.

Reproduce the capture (a seeded play, so the same hand every time):

```bash
node tools/assets/table-covers.cjs <out dir> --only mines
```

Rebuild the cover from a capture (the script writes into `assets/tables/` unless it is run on a directory that holds only the capture you mean):

```bash
python3 -I tools/assets/table-covers.py <dir holding mines.png>
```

Reproducibility: two captures of Mines on 2026-12-16 were byte-identical to `mines.png`. A third, later the same day, was not: it has the same hand (the same five gems in the same cells) but a slightly different framing, and its pixels differ (22.5 dB on the same-resampler check). So the hand reproduces; the exact bytes do not always.

Only Mines is committed here. The other table-cover games' captures are not kept in the repo (see `docs/lanes/art.md`, queue 215 (3)).

## Frame table (queue 216 (1), 2026-12-16)

Each table cover shows one seeded frame of its game. "Frame-only" means the audit found the same look as the game, with only the frame (balls, a multiplier, cards in a hand, a wheel's angle, reels) differing. "Changed" means the look itself changed and the cover was rebuilt.

| Game | Cover | Audit |
|---|---|---|
| Baccarat | `cover-baccarat.webp` | frame-only |
| Dragon Tiger | `cover-dragontiger.webp` | frame-only |
| Three Card | `cover-threecard.webp` | frame-only |
| Roulette | `cover-roulette.webp` | frame-only |
| Bridge Hands | `cover-bridgehands.webp` | frame-only |
| Lucky Wheel | `cover-wheel.webp` | frame-only |
| Plinko | `cover-plinko.webp` | frame-only |
| Crash | `cover-crash.webp` | frame-only |
| Mines | `cover-mines.webp` | changed (gem tiles, rebuilt 2026-12-16) |
| Keno | `cover-keno.webp` | frame-only |
| Pride | `cover-pride.webp` | frame-only |
| Greed | `cover-greed.webp` | frame-only |
| Wrath | `cover-wrath.webp` | frame-only |
| Envy | `cover-envy.webp` | frame-only |
| Sloth | `cover-sloth.webp` | frame-only |
| Gluttony | `cover-gluttony.webp` | frame-only (coins mid-spin in a fresh capture; the shipped cover has none) |
| Lust | `cover-lust.webp` | frame-only |

Walk (`cover-walk.webp`) is not in this table: its cover is a drawn illustration from `tools/assets/card-hands.py`, not a capture of the game, so it has no capture to audit.

Reproducibility log: 2026-12-16, a third capture of Mines (a new browser run, `table-covers.cjs` into an empty directory) is DIFFER to `mines.png` by `cmp`.
