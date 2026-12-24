# Table-cover captures

No capture is committed here any more: Lucky Wheel's lobby card became a Blender render on 2026-12-24 (`s_wheel`), after Mines' card on 2026-12-23 (`tools/assets/game-covers.py`, `s_mines`), and `mines.png` with its rebuild line in `tools/lane/art-checks.sh` went with it. The other table-cover games' captures are not kept in the repo (see `docs/lanes/art.md`, queue 215 (3)). The table and log below are the record from before.

## Frame table (queue 216 (1), 2026-12-16)

Each table cover shows one seeded frame of its game. "Frame-only" means the audit found the same look as the game, with only the frame (balls, a multiplier, cards in a hand, a wheel's angle, reels) differing. "Changed" means the look itself changed and the cover was rebuilt.

| Game | Cover | Audit |
|---|---|---|
| Baccarat | `cover-baccarat.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Dragon Tiger | `cover-dragontiger.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Three Card | `cover-threecard.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Roulette | `cover-roulette.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Bridge Hands | `cover-bridgehands.webp` | frame-only |
| Lucky Wheel | `cover-wheel.webp` | a Blender render (2026-12-24), no longer a screenshot |
| Plinko | `cover-plinko.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Crash | `cover-crash.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Mines | `cover-mines.webp` | a Blender render (`tools/assets/game-covers.py`), no capture |
| Keno | `cover-keno.webp` | a Blender render (`tools/assets/game-covers.py`), no capture |
| Pride | `cover-pride.webp` | frame-only |
| Greed | `cover-greed.webp` | frame-only |
| Wrath | `cover-wrath.webp` | frame-only |
| Envy | `cover-envy.webp` | frame-only |
| Sloth | `cover-sloth.webp` | frame-only |
| Gluttony | `cover-gluttony.webp` | frame-only (coins mid-spin in a fresh capture; the shipped cover has none) |
| Lust | `cover-lust.webp` | frame-only |

Walk (`cover-walk.webp`) is not in this table: its cover is a drawn illustration from `tools/assets/card-hands.py`, not a capture of the game, so it has no capture to audit.

Reproducibility log: 2026-12-16, a third capture of Mines (a new browser run, `table-covers.cjs` into an empty directory) is DIFFER to `mines.png` by `cmp`.

## Sources of the covers in `assets/tables/` (queue 223 (3), 2026-12-16)

`assets/tables/` holds 138 covers from four generators. Only the first is reproducible from a capture in the repo; the rest are drawn.

| Generator | Covers | Input | Size | Re-render at 1020 px |
|---|---|---|---|---|
| `tools/assets/table-covers.py` | the 13 played-by-hand games (Baccarat, Dragon Tiger, Three Card, Roulette, Bridge Hands, Crash, Pride, Greed, Wrath, Envy, Sloth, Gluttony, Lust) | a capture from `table-covers.cjs` (2x; Mines' 3x capture is 1140 px) | 510 by 312 | yes, from a 3x capture of the game; a new framing, so a resolution step only |
| `tools/assets/flagship-covers.py` | card-hand games and the classic tables | Blender render | 510 by 312 | render at `--width 1020` or more |
| `tools/assets/card-hands.py` | Star Pair, Pairing Up, Two Bag, Edge Walk, Walk, Rock Paper Scissors | drawn (no capture) | 510 by 312 | needs its own composition at 1020 |
| `tools/assets/puzzle-covers.py` | puzzle games (the rest, about 90) | drawn | varies | needs its own composition |

The Blackjack cover is not in this folder: it is `assets/blackjack/cover-blackjack.webp`, from `tools/assets/blackjack-cover.py` and `.cjs` (another generator, 510 px).
The dice covers are `assets/dice/cover-<id>.webp`, from `tools/assets/dice-covers.py` (a 680 by 416 composition from 192 px sprite cells; no 1020 px master).
