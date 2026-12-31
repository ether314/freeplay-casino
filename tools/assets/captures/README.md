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
| Bridge Hands | `cover-bridgehands.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Lucky Wheel | `cover-wheel.webp` | a Blender render (2026-12-24), no longer a screenshot |
| Plinko | `cover-plinko.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Crash | `cover-crash.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Mines | `cover-mines.webp` | a Blender render (`tools/assets/game-covers.py`), no capture |
| Keno | `cover-keno.webp` | a Blender render (`tools/assets/game-covers.py`), no capture |
| Pride | `cover-pride.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Greed | `cover-greed.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Wrath | `cover-wrath.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Envy | `cover-envy.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Sloth | `cover-sloth.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Gluttony | `cover-gluttony.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |
| Lust | `cover-lust.webp` | a Blender render (`tools/assets/flagship-covers.py`, 2026-12-24), no capture |

Walk (`cover-walk.webp`) is not in this table: its cover is a Blender render (`tools/assets/flagship-covers.py`), so it has no capture to audit.

Reproducibility log: 2026-12-16, a third capture of Mines (a new browser run of the capture script of that time, into an empty directory) is DIFFER to `mines.png` by `cmp`.

## Sources of the covers in `assets/tables/` (queue 223 (3), 2026-12-16)

`assets/tables/` holds covers from these generators; none needs a capture kept in the repo.

| Generator | Covers | Input | Size | Re-render at 1020 px |
|---|---|---|---|---|
| `tools/assets/flagship-covers.py` | card-hand games, the classic tables, the piece games and the seven sin machines | Blender render | 510 by 312 | render at `--width 1020` or more |
| `tools/assets/puzzle-covers.py` | puzzle games (the rest, about 90) | drawn | varies | needs its own composition |

The Blackjack cover is not in this folder: it is `assets/blackjack/cover-blackjack.webp`, from `tools/assets/blackjack-cover.py` and `.cjs` (another generator, 510 px).
The dice and coin covers are `assets/dice/cover-<id>.webp` and `assets/coins/cover-<id>.webp`, rendered table scenes from `tools/assets/dice-cover-scenes.py` and `coin-cover-scenes.py` (510 by 312; no 1020 px master).
