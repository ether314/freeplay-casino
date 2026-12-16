#!/usr/bin/env python3
"""Density ladders for the stage backdrops (art lane, queue 573 items 132, 133 and 134): one `image-set` list per CSS rule, one copy per density, each copy at the lowest quality that reads.

Each backdrop was a `1x, 2x` pair, so every density above 1x took the big 2x file for a box that was often a third of it (a 390 by 844 phone at 3x drew the dice backdrop at 1074 px from a
2560 px, 75.7 KB file). A rule's list is now (descriptor, copy) rungs: the browser takes the first descriptor at or above the page's density. For each STEPS density the generator takes the rule's
widest drawn width in CSS px, times the descriptor, capped at the master's width (the box in device px), and tries the copy widths in AVAIL from MARGIN times that box up to the master (the first
three that reach the floor): a copy is read at the box (PSNR against the master, both Lanczos-resized to the box and compared as RGB, the method of the art lane's other generators) and is saved at the
lowest quality from QMIN up (steps of 5) that reads FLOOR dB or better there. Of those copies the smallest file wins, so a detail-heavy picture takes a wider copy at a lower quality rather than a
narrow one at quality 100 (sin-pride's 1400 px copy needed 99 KB; its 1920 px copy reads better at 44 KB). A higher density never gets a narrower copy than a lower one, and a copy used by several rungs
is saved for the widest box among them. QMIN is 75 on purpose: PSNR does not see banding in smooth gradients, and an earlier plan without a floor read 42.0 dB at quality 50.

A family (FAMILIES, read from tools/assets/backdrop-boxes.json and the PNG masters): its master PNG (the widest `bg-<family>-<width>.png`), the file name pattern `assets/bg-<family>-<width>.webp`, its
aspect, and for each rule (the selector text before ` {` on its line in css/scene.css) the widest width its `cover` background is drawn at, measured by tools/playtest/backdrop-boxes.cjs over every
route and nine window widths (and by hand at the widths between 481 and 598 px for the lobby tile): a `cover` background draws as wide as max(box width, box height over the picture's aspect), so a
tall box draws it much wider than the box. A rule whose background is not `cover` (bg-pitch's pitch, bg-track's lane) is left out and keeps its pair. Re-run the probe (`MERGE=1 ...`, see its header)
when a layout changes; `VERIFY=1 node tools/playtest/backdrop-boxes.cjs` (35 seconds, part of tools/lane/art-checks.sh) says when it has to be.

Usage (from the repo root; needs Pillow with WebP support and numpy):
    python3 tools/assets/backdrop-ladders.py dice            # prints the plan: each copy's quality, bytes and reading, and each rule's list (nothing is written)
    python3 tools/assets/backdrop-ladders.py table --write   # writes assets/bg-table-<width>.webp and rewrites the rules' lists in css/scene.css
    JOBS=4 python3 tools/assets/backdrop-ladders.py --all --write --prune   # every family (four at once; about 40 s); --prune removes the copies no rung uses (check that nothing else names them first)
    python3 tools/assets/backdrop-ladders.py --check         # every family (about 25 s): exits 1 when a list in css/scene.css names a missing copy or one that reads under FLOOR at the widest box of its rungs
The old per-family scripts (tools/assets/<name>-backdrop-webp.py) are wrappers that run this one for their family.
"""
import io
import json
import math
import os
import re
import sys

import numpy as np
from PIL import Image

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
CSS = os.path.join(ROOT, 'css', 'scene.css')
BOXES = os.path.join(ROOT, 'tools', 'assets', 'backdrop-boxes.json')
FLOOR = 42.0   # the lane's bar is 41.5; a half dB over it for a real browser's own resize
QMIN = 75
MARGIN = 1.12
STEPS = [1, 1.25, 1.5, 2, 2.5, 3, 4]
# the widths a copy may have: a spread from 320 up, plus the widths the old 1x and 2x files had (so an existing file is reused where it fits)
AVAIL = [320, 480, 640, 720, 800, 960, 1000, 1100, 1200, 1280, 1400, 1440, 1500, 1600, 1920, 2000, 2200, 2400, 2560, 2800, 3000]
# families whose ladder another pass fixed by hand (queue 137 to 142 of the art lane, the Sins stages): explicit rungs and, for Pride, sharp-YUV colour (`cwebp -sharp_yuv`, since Pillow's lossy encoder reads 40.7 dB at best at its 1247 px box).
# Their rungs steps are about 1.16 so every density's copy stays under 1.5 times the narrowest draw (968 px at 1024x667); the planner below leaves them as they are and only writes and checks them.
_SIN_RUNGS = [(1, 1247), (1.16, 1440), (1.35, 1680), (1.57, 1950), (1.82, 2260), (2, 2400)]
OVERRIDES = {
    'sin-pride': {'sharp': True, 'rules': {'html .stage.sin-pride': (1247, _SIN_RUNGS)}},
    'sin-gluttony': {'rules': {'html .stage.sin-gluttony': (1247, _SIN_RUNGS)}},
    'sin-greed': {'rules': {'html .stage.sin-greed': (1247, _SIN_RUNGS)}},
    'sin-wrath': {'rules': {'html .stage.sin-wrath': (1247, _SIN_RUNGS)}},
    'sin-envy': {'rules': {'html .stage.sin-envy': (1247, _SIN_RUNGS)}},
    'sin-sloth': {'rules': {'html .stage.sin-sloth': (1247, _SIN_RUNGS)}},
    'sin-lust': {'rules': {'html .stage.sin-lust': (1247, _SIN_RUNGS)}},
}
# the Horse Race lane (queue 573 item 172, closing item 137): `.hr-track .hr-lane` is a 14 to 1 strip (the 2800 by 200 master; the aspect is height over width) stretched to the lane with `0 0 / 100% 100%`, so it is not `cover` and the probe skips it; the lane is 528 by 38 CSS px at every window from 600 px up and 260 to 366 px wide below that (measured on horses and horsesboost at ten window widths), so one ladder is read at 528 px. `tools/playtest/track-lane-width.cjs` fails if a lane grows past 528.5 px
OVERRIDES['track'] = {'master': 'assets/track/bg-track-2800.png', 'aspect': 1 / 14, 'rules': {'.hr-track .hr-lane': (528, [(1, 640), (1.25, 800), (1.5, 960), (2, 1280), (2.5, 1600), (3, 1920), (4, 2400)])}}
# the Gem Pairs game stage (queue 143 b): its own family `pairs-stage` (copies assets/bg-pairs-stage-<width>.webp from the same master as `pairs`), a cover background drawn at 540 px at every window (height-driven: the box is 360 px tall)
OVERRIDES['pairs-stage'] = {'master': 'assets/pairs/bg-pairs-2400.png', 'aspect': 2 / 3, 'rules': {'.mg:has(.gp-grid) .mg-stage': (540, [(1, 640), (1.25, 800), (1.5, 960), (2, 1280), (2.5, 1600), (3, 1920), (4, 2400)])}}
# the Gem Pairs lobby tile (queue 144 a): `.art.art-memory` is drawn 282 to 442 px at every density, a 1.57 spread; each copy is 420 px times the previous descriptor, so a density's narrowest draw is at most 1.5 times its copy (the probe's 501.6 px at a 540 px window is a wider tile than that pass measured at 480x667; item 136 reads it)
OVERRIDES['pairs-tile'] = {'master': 'assets/pairs/bg-pairs-2400.png', 'aspect': 2 / 3, 'rules': {'.art.art-memory': (442, [(1.1, 420), (1.2, 462), (1.3, 504), (1.4, 546), (1.5, 588), (1.6, 630), (1.7, 672), (1.8, 714), (1.9, 756), (2, 798), (2.25, 840), (2.5, 945), (2.75, 1050), (3, 1155), (3.5, 1260), (4, 1470)])}}
# the Keno lobby tile (queue 146 a, width split): the tile draws 247 to 502 px, and one 1x copy cannot cover that within the 1.5 cap and the 42 dB floor. `keno-wide` (windows wider than 600 px, box about 263 to 320 px) and `keno-phone` (windows up to 600 px, box 442 to 502 px) each get their own ladder, planned automatically. The phone rule is its own line inside `@media (max-width: 600px)` (the key is the text before ' {').
# the wide rung is sized for the narrowest wide draw (263 px at 1x: copies at most 1.5 times it) and the phone rung for the narrowest phone draw (352 px at 390 wide: 528 at 1x, 1.34 times the wide ladder); each rung steps about 1.1 to 1.15, so a density just above a rung still draws within the cap
OVERRIDES['keno-wide'] = {'master': 'assets/keno/bg-keno-2000.png', 'aspect': 0.8, 'rules': {'.art.art-keno': (320, [(1.1, 394), (1.2, 433), (1.3, 473), (1.4, 512), (1.5, 552), (1.6, 591), (1.7, 630), (1.8, 670), (1.9, 709), (2, 749), (2.25, 788), (2.5, 886), (2.75, 985), (3, 1084), (3.5, 1182), (4, 1379)])}}
OVERRIDES['keno-phone'] = {'master': 'assets/keno/bg-keno-2000.png', 'aspect': 0.8, 'rules': {'@media (max-width: 600px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# the Catch lobby tile (queue 146 b): the tile draws 282 px on a desktop window (900 by 1080 at 1x), 315 (1280 by 800) and 352 to 502 on phones, so it takes the same width split as Keno: `catch-wide` (windows wider than 600 px, base 1.5 times 282 = 423) and `catch-phone` (up to 600 px, base 1.5 times 352 = 528; its css key is written without the space after the colon, `@media (max-width:600px)`, because the Keno phone rule has the same media text and the two keys must differ). The Catch game stage `.mg:has(.gc-field) .mg-stage` draws at 624 px at every window (json min and max), so it is planned automatically (`catch-stage`, like `pairs-stage`). Masters: `assets/catch/bg-catch-2400.png`.
OVERRIDES['catch-wide'] = {'master': 'assets/catch/bg-catch-2400.png', 'aspect': 2 / 3, 'rules': {'.art.art-catch': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1480)])}}
OVERRIDES['catch-phone'] = {'master': 'assets/catch/bg-catch-2400.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# the Draw lobby tile and game stage (queue 146 b): the tile `.art.art-reaction` draws 282 px on a desktop window, 315 at 1280 and 352 to 442 on phones, the same grid as Catch, so it takes the same width split: `draw-wide` (base 423) and `draw-phone` (base 528). The phone key is `@media (max-width:600px) and (min-width:0px)`, a different text from the Keno and Catch keys, because keys must be unique. The Draw game stage `.mg:has(.qd-pad) .mg-stage` draws at 540 px at every window, planned automatically (`draw-stage`). Masters: `assets/draw/bg-draw-2400.png`.
OVERRIDES['draw-wide'] = {'master': 'assets/draw/bg-draw-2400.png', 'aspect': 2 / 3, 'rules': {'.art.art-reaction': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1480)])}}
OVERRIDES['draw-phone'] = {'master': 'assets/draw/bg-draw-2400.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:0px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# the Stack lobby tile is parked (queue 146 b, Blocked in docs/lanes/art.md): its copies read 38 to 42 dB in WebP at every rung, so only `stack-stage` is planned. The Stack stage `.mg:has(.st-board) .mg-stage` draws at 576 px at every window (json min and max), planned automatically (`stack-stage`). Masters: `assets/stack/bg-stack-2400.png`.
# the Whack game stage (queue 146 b): `.mg:has(.wg-grid) .mg-stage` draws 540 to 594 px and the Strike stage `.mg:has(.hs-wrap) .mg-stage` 606 to 642 px (json box ranges), so each is planned automatically at its widest box. The lobby tile `.art.art-whack` stays on the whack family until its own check. Masters: `assets/whack/bg-whack-2400.png`.
OVERRIDES['whack-strike'] = {'master': 'assets/whack/bg-whack-2400.png', 'aspect': 2 / 3, 'rules': {'.mg:has(.hs-wrap) .mg-stage': (642, None)}}
# the Gem Stack lobby tile (queue 146 e, the 720 family): the tile `.art.art-gemstack` draws 282 px (900 by 1080), 315 (1280 by 800), 352 (390 wide) and 442 (480 wide) like the other tiles, so it takes the wide and phone split at a 1440 master (its largest file; the canvas game reads bg-gemstack-720 and -1440 by name, so the tile families use their own copy names `gemstack-wide` and `gemstack-phone`).
OVERRIDES['gemstack-wide'] = {'master': 'assets/gemstack/bg-gemstack-1440.png', 'aspect': 2 / 3, 'rules': {'.art.art-gemstack': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1440)])}}
OVERRIDES['gemstack-phone'] = {'master': 'assets/gemstack/bg-gemstack-1440.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:3px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1440), (3.5, 1440), (4, 1440)])}}
# the Lucky (Lottery) lobby tile (queue 146 e): `.art.art-lottery` takes the wide and phone split at the 1440 master.
OVERRIDES['lucky-wide'] = {'master': 'assets/lucky/bg-lucky-1440.png', 'aspect': 2 / 3, 'rules': {'.art.art-lottery': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1440)])}}
OVERRIDES['lucky-phone'] = {'master': 'assets/lucky/bg-lucky-1440.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:5px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1440), (3.5, 1440), (4, 1440)])}}
OVERRIDES['marbles-wide'] = {'master': 'assets/marbles/bg-marbles-1440.png', 'aspect': 2 / 3, 'rules': {'.art.art-marbles': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1440)])}}
OVERRIDES['marbles-phone'] = {'master': 'assets/marbles/bg-marbles-1440.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:6px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1440), (3.5, 1440), (4, 1440)])}}
OVERRIDES['pusher-wide'] = {'master': 'assets/pusher/bg-pusher-1440.png', 'aspect': 2 / 3, 'rules': {'.art.art-coinpusher': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1440)])}}
OVERRIDES['pusher-phone'] = {'master': 'assets/pusher/bg-pusher-1440.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:7px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1440), (3.5, 1440), (4, 1440)])}}
# queue 147 d, the Dice lobby tile `.art.art-dice` (box 282 to 352 desktop and phone, 442 at 480 wide): the master is aspect 0.625 (not 2/3); the wide and phone split at the 2560 master
OVERRIDES['dice-wide'] = {'master': 'assets/dice/bg-dice-2560.png', 'aspect': 0.625, 'sharp': True, 'rules': {'.art.art-dice': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1480)])}}
OVERRIDES['dice-phone'] = {'master': 'assets/dice/bg-dice-2560.png', 'aspect': 0.625, 'sharp': True, 'rules': {'@media (max-width:600px) and (min-width:14px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# queue 147 c, the Table (Roulette-lobby) tile `.art.art-rl` (box 282 to 502): the wide and phone split; the table game's felt and roulette rules stay on the table family
OVERRIDES['rl-wide'] = {'master': 'assets/table/bg-table-2400.png', 'aspect': 2 / 3, 'rules': {'.art.art-rl': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1480)])}}
OVERRIDES['rl-phone'] = {'master': 'assets/table/bg-table-2400.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:13px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# queue 147 c, the Stadium (Penalty) lobby tile `.art.art-penalty` (box 247 to 502): the wide and phone split at the 2200 master; the penalty stage `.penalty .pen-stage` stays on the stadium family
OVERRIDES['stadium-wide'] = {'master': 'assets/stadium/bg-stadium-2200.png', 'aspect': 2 / 3, 'rules': {'.art.art-penalty': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1480)])}}
OVERRIDES['stadium-phone'] = {'master': 'assets/stadium/bg-stadium-2200.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:12px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# queue 147 c, the Pegs (Plinko) lobby tile `.art.art-pachinko` (box 247 to 502): the wide and phone split; the plinko board `svg.pl-board` is an svg and is not in this ladder
OVERRIDES['pegs-wide'] = {'master': 'assets/pegs/bg-pegs-2400.png', 'aspect': 2 / 3, 'rules': {'.art.art-pachinko': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1480)])}}
OVERRIDES['pegs-phone'] = {'master': 'assets/pegs/bg-pegs-2400.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:11px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# queue 147 b, the Gem Swap lobby tile `.art.art-gemswap` (box 282 to 352 on the desktop and phone grid, 442 at 480 wide): the wide and phone split
OVERRIDES['swap-wide'] = {'master': 'assets/swap/bg-swap-2400.png', 'aspect': 2 / 3, 'rules': {'.art.art-gemswap': (320, [(1.1, 423), (1.2, 465), (1.3, 508), (1.4, 550), (1.5, 593), (1.6, 634), (1.7, 676), (1.8, 719), (1.9, 761), (2, 804), (2.25, 846), (2.5, 951), (2.75, 1058), (3, 1164), (3.5, 1269), (4, 1480)])}}
OVERRIDES['swap-phone'] = {'master': 'assets/swap/bg-swap-2400.png', 'aspect': 2 / 3, 'rules': {'@media (max-width:600px) and (min-width:10px)': (502, [(1.1, 528), (1.2, 580), (1.3, 634), (1.4, 686), (1.5, 740), (1.6, 792), (1.7, 844), (1.8, 898), (1.9, 950), (2, 1004), (2.25, 1056), (2.5, 1187), (2.75, 1320), (3, 1453), (3.5, 1584), (4, 1848)])}}
# rules the probe finds under one family name that a later pass moved to a family of their own (both Gem Pairs rules now: `pairs-stage` and `pairs-tile`)
DROP = {'mines': ['.mn-screen .mn-grid', '.mg:has(.gd-grid) .mg-stage', '.art.art-mines'], 'breaker': ['.art.art-breaker'], 'pairs': ['.mg:has(.gp-grid) .mg-stage', '.art.art-memory'], 'keno': ['.art.art-keno'], 'catch': ['.art.art-catch', '.mg:has(.gc-field) .mg-stage'], 'draw': ['.art.art-reaction', '.mg:has(.qd-pad) .mg-stage'], 'stack': ['.mg:has(.st-board) .mg-stage'], 'gemstack': ['.art.art-gemstack'], 'lucky': ['.art.art-lottery'], 'marbles': ['.art.art-marbles'], 'pusher': ['.art.art-coinpusher'], 'swap': ['.art.art-gemswap', 'html .gw-board'], 'pegs': ['.art.art-pachinko'], 'stadium': ['.art.art-penalty'], 'table': ['.art.art-rl'], 'dice': ['.art.art-dice'],    'whack': ['.mg:has(.wg-grid) .mg-stage', '.mg:has(.hs-wrap) .mg-stage']}
# the canvas games that draw a backdrop copy by name from js/ (paintBackdrop in js/backdrop.js: a `cover` picture over a W by H canvas at the page's density, so drawn max(W * d, H * d / aspect) device px wide):
# family -> (W, H, [(highest density, copy width)]): the game's own file picks the copy by a density threshold. These copies are written, read at every STEPS density they serve and never pruned (item 136)
CANVAS = {
    'pusher': (360, 540, [(1.5, 720), (4, 1440)]),
    'breaker': (360, 540, [(1.5, 720), (4, 1440)]),
    'gemstack': (360, 540, [(1.5, 720), (4, 1440)]),
    'marbles': (360, 540, [(1.5, 720), (4, 1440)]),
    'pegs': (360, 540, [(1.5, 1200), (4, 2400)]),
}


def canvas_boxes(fam):
    """copy width -> the set of boxes (device px) the canvas game draws it at, over STEPS"""
    out = {}
    if fam not in CANVAS:
        return out
    cw, ch, picks = CANVAS[fam]
    top = master_width(fam)
    for d in STEPS:
        w = next((c for hi, c in picks if d <= hi), picks[-1][1])
        out.setdefault(w, set()).add(min(int(round(max(cw * d, ch * d / FAMILIES[fam]['aspect']))), top))
    return out


def load_families():
    """family -> {master, aspect, rules: {selector: (widest drawn width, None)}}, from tools/assets/backdrop-boxes.json (tools/playtest/backdrop-boxes.cjs) and the PNG masters.
    A rule whose background is not `cover` (bg-pitch's pitch, bg-track's lane) is left out: its drawn width is not a box width, and its list stays as it is."""
    boxes = json.load(open(BOXES))
    out = {}
    for fam, v in boxes.items():
        name = fam[3:]
        pngs = []
        for dp, _dn, fns in os.walk(os.path.join(ROOT, 'assets')):
            for fn in fns:
                m = re.match(r'^%s-(\d+)\.png$' % re.escape(fam), fn)
                if m:
                    pngs.append((int(m.group(1)), os.path.join(dp, fn)))
        if not pngs:
            continue
        w, path = max(pngs)
        rules = {sel: (g['max'], None) for sel, g in v['rules'].items() if g['cover']}
        if rules:
            out[name] = {'master': os.path.relpath(path, ROOT), 'aspect': v['aspect'], 'rules': rules}
    for name, sels in DROP.items():
        for sel in sels:
            out.get(name, {'rules': {}})['rules'].pop(sel, None)
    for name in [n for n, f in out.items() if not f['rules'] and n not in OVERRIDES]:
        del out[name]
    for name, o in OVERRIDES.items():
        if name not in out:
            out[name] = {'master': o['master'], 'aspect': o['aspect'], 'rules': {}}
        out[name]['rules'].update(o['rules'])
        out[name]['sharp'] = o.get('sharp', False)
    return out


FAMILIES = load_families()


def set_re(fam):
    return re.compile(r"image-set\(url\('\.\./assets/bg-%s-\d+\.webp'\) [\d.]+x(?:, url\('\.\./assets/bg-%s-\d+\.webp'\) [\d.]+x)*\)" % (fam, fam))


def path_of(fam, w):
    return os.path.join(ROOT, 'assets', f'bg-{fam}-{w}.webp')


def set_of(fam, rungs):
    return 'image-set(' + ', '.join(f"url('../assets/bg-{fam}-{w}.webp') {d:g}x" for d, w in rungs) + ')'


def master_width(fam):
    return Image.open(os.path.join(ROOT, FAMILIES[fam]['master'])).size[0]


def master_top(fam):
    return master_width(fam)


_masters, _refs, _enc, _read = {}, {}, {}, {}


def master(fam):
    if fam not in _masters:
        _masters[fam] = Image.open(os.path.join(ROOT, FAMILIES[fam]['master'])).convert('RGB')
    return _masters[fam]


def box_of(fam, im, b):
    return np.asarray(im.resize((b, int(round(b * FAMILIES[fam]['aspect']))), Image.LANCZOS)).astype(np.float32)


def reading(fam, im, b):
    if (fam, b) not in _refs:
        _refs[(fam, b)] = box_of(fam, master(fam), b)
    m = float(np.mean((box_of(fam, im, b) - _refs[(fam, b)]) ** 2))
    return 99.0 if m == 0 else 10 * math.log10(255 * 255 / m)


def cut(fam, w):
    m = master(fam)
    return m if w == m.size[0] else m.resize((w, int(round(w * FAMILIES[fam]['aspect']))), Image.LANCZOS)


def encode(im, q, sharp=False):
    # sharp: libwebp's sharp-YUV colour conversion through `cwebp` (apt package `webp`); Pillow has no such option (queue 140 b)
    if sharp:
        import subprocess
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            src, dst = os.path.join(d, 'in.png'), os.path.join(d, 'out.webp')
            im.save(src, 'PNG')
            subprocess.run(['cwebp', '-quiet', '-q', str(q), '-sharp_yuv', '-m', '6', src, '-o', dst], check=True)
            with open(dst, 'rb') as f:
                return f.read()
    buf = io.BytesIO()
    im.save(buf, 'WEBP', quality=q, method=6)
    return buf.getvalue()


def encoded(fam, w, q):
    if (fam, w, q) not in _enc:
        _enc[(fam, w, q)] = encode(cut(fam, w), q, FAMILIES[fam].get('sharp', False))
    return _enc[(fam, w, q)]


def reads(fam, w, q, b):
    if (fam, w, q, b) not in _read:
        _read[(fam, w, q, b)] = reading(fam, Image.open(io.BytesIO(encoded(fam, w, q))).convert('RGB'), b)
    return _read[(fam, w, q, b)]


def fit(fam, w, b):
    """the lowest quality from QMIN (steps of 5) at which a copy of width w reads FLOOR dB or better at a box of b device px (or at each of a set of boxes), or None"""
    bs = [b] if isinstance(b, int) else sorted(b)
    for q in range(QMIN, 101, 5):
        if all(reads(fam, w, q, x) >= FLOOR for x in bs):
            return q
    return None


def candidates(fam, b):
    top = master_top(fam)
    need = b * MARGIN
    return sorted({w for w in AVAIL if need <= w < top} | {top})


def best(fam, b):
    """the copy width for a box of b device px: of the first FEASIBLE (3) widths from b times MARGIN up, the one with the fewest bytes at the lowest quality that reads"""
    found = []
    for w in candidates(fam, b):
        q = fit(fam, w, b)
        if q is not None:
            found.append((len(encoded(fam, w, q)), w))
            if len(found) >= 3:
                break
    return min(found)[1] if found else master_top(fam)


def plan(fam):
    """-> ({selector: [(descriptor, copy width)]}, {copy width: (quality, data, the box it reads lowest at, that reading)})"""
    top = master_top(fam)
    rules, hard = {}, {}
    for sel, (box, explicit) in FAMILIES[fam]['rules'].items():
        if explicit is not None:
            rules[sel] = list(explicit)
            for d, w in explicit:
                hard.setdefault(w, set()).add(min(int(round(box * d)), top))
            continue
        rungs = []
        for d in STEPS:
            b = min(int(round(box * d)), top)
            w = best(fam, b)
            if rungs and w < rungs[-1][1]:
                w = rungs[-1][1]   # a higher density never gets a smaller file than a lower one
            if rungs and rungs[-1][1] == w:
                rungs[-1] = (d, w)   # the higher descriptor absorbs the lower: one copy serves both
            else:
                rungs.append((d, w))
            hard.setdefault(w, set()).add(b)
        rules[sel] = rungs
    for w, bs in canvas_boxes(fam).items():
        hard.setdefault(w, set()).update(bs)
    copies = {}
    for w, bs in sorted(hard.items()):
        q = fit(fam, w, bs)
        if q is None:
            q = 100
        low = min(bs, key=lambda x: reads(fam, w, q, x))
        copies[w] = (q, encoded(fam, w, q), low, reads(fam, w, q, low))
    return rules, copies


def css_rungs(fam, lines):
    """-> ({selector: [(descriptor, copy width)]}, {copy width: widest box in device px}) as css/scene.css has them now"""
    top = master_top(fam)
    rule_re = re.compile(r"url\('\.\./assets/bg-%s-(\d+)\.webp'\) ([\d.]+)x" % re.escape(fam))
    rules, hard = {}, {}
    for l in lines:
        if not set_re(fam).search(l):
            continue
        key = re.sub(r'\s+', ' ', l.split(' {')[0].strip())
        spec = FAMILIES[fam]['rules'].get(key)
        if spec is None:
            continue
        sm = set_re(fam).search(l)
        rungs = [(float(d), int(w)) for w, d in rule_re.findall(sm.group(0))]
        rules[key] = rungs
        for d, w in rungs:
            hard.setdefault(w, set()).add(min(int(round(spec[0] * d)), top))
    return rules, hard


# any backdrop image-set list, whichever family wrote it: a rule's first write replaces the list it already has (queue 143: the Gem Pairs stage still named bg-pairs-1200 and the check passed without rewriting it)
ANY_SET = re.compile(r"image-set\(url\('\.\./assets/bg-[\w-]+\.webp'\) [\d.]+x(?:, url\('\.\./assets/bg-[\w-]+\.webp'\) [\d.]+x)*\)")


def wanted_css(fam, lines, rules):
    want = list(lines)
    sre = set_re(fam)
    for i, l in enumerate(lines):
        key = re.sub(r'\s+', ' ', l.split(' {')[0].strip())
        if key not in rules:
            continue
        if sre.search(l):
            want[i] = sre.sub(set_of(fam, rules[key]), want[i], count=1)
            continue
        m = ANY_SET.search(l)
        if m:
            want[i] = l[:m.start()] + set_of(fam, rules[key]) + l[m.end():]
    return want


def unmatched(fam, lines):
    keys = {re.sub(r'\s+', ' ', l.split(' {')[0].strip()) for l in lines if set_re(fam).search(l)}
    return [k for k in FAMILIES[fam]['rules'] if k not in keys]


def orphans(fam, mine):
    """copies of the family on disk that no rule of the ladder uses"""
    found = []
    for fn in sorted(os.listdir(os.path.join(ROOT, 'assets'))):
        m = re.match(r'^bg-%s-(\d+)\.webp$' % re.escape(fam), fn)
        if m and int(m.group(1)) not in mine and (fam, int(m.group(1))) not in js_names():
            found.append(fn)
    return found


_js = []


def js_names():
    """(family, copy width) of every `assets/bg-<family>-<width>.webp` a file under js/ names: a copy the css lists do not own, which a prune must not remove"""
    if not _js:
        out = set()
        for dp, _dn, fns in os.walk(os.path.join(ROOT, 'js')):
            for fn in fns:
                if fn.endswith('.js'):
                    for m in re.finditer(r"assets/bg-([a-z-]+?)-(\d+)\.webp", open(os.path.join(dp, fn), encoding='utf-8').read()):
                        out.add((m.group(1), int(m.group(2))))
        _js.append(out)
    return _js[0]


def check(fam):
    """every list in css/scene.css names copies that exist and read FLOOR dB or better at the widest box any of its rungs draws them at"""
    lines = open(CSS).read().split('\n')
    rules, hard = css_rungs(fam, lines)
    bad, low = 0, 99.0
    for k in unmatched(fam, lines):
        print(f'{fam}: no image-set list for {k}', file=sys.stderr)
        bad += 1
    for sel, rungs in rules.items():
        if [d for d, _w in rungs] != sorted(d for d, _w in rungs) or [w for _d, w in rungs] != sorted(w for _d, w in rungs):
            print(f'{fam}: {sel} rungs are not ascending: {rungs}', file=sys.stderr)
            bad += 1
    for w, bs in canvas_boxes(fam).items():
        hard.setdefault(w, set()).update(bs)
    for f, w in sorted(js_names()):
        if f == fam and w not in hard:
            print(f'js/ names assets/bg-{fam}-{w}.webp, which no css list or CANVAS entry reads', file=sys.stderr)
            bad += 1
    for w, bs in sorted(hard.items()):
        if not os.path.exists(path_of(fam, w)):
            print(f'missing {path_of(fam, w)}', file=sys.stderr)
            bad += 1
            continue
        im = Image.open(path_of(fam, w)).convert('RGB')
        r, b = min((reading(fam, im, x), x) for x in bs)
        low = min(low, r)
        if r < FLOOR:
            print(f'bg-{fam}-{w}.webp reads {r:.1f} dB at {b} px, under {FLOOR:g}', file=sys.stderr)
            bad += 1
    print(f'RESULT {fam}: {len(hard)} copies, lowest {low:.1f} dB at the widest box of their rung, {len(rules)} lists' + ('' if not bad else f', {bad} FINDINGS'))
    return bad


def solve(fam):
    try:
        rules, copies = plan(fam)
    except FileNotFoundError as e:
        if FAMILIES[fam].get('sharp'):
            print(f'{fam}: {e.filename or "cwebp"} is not installed (apt package webp): the sharp-YUV copies are not planned or written here', file=sys.stderr)
            return fam, {}, {}
        raise
    return fam, rules, copies


def main():
    if '--density' in sys.argv:
        return density_main()
    names = [a for a in sys.argv[1:] if not a.startswith('--')]
    do_check = '--check' in sys.argv
    write = '--write' in sys.argv
    fams = names or (list(FAMILIES) if do_check or '--all' in sys.argv else [])
    if not fams:
        print(__doc__)
        return 2
    if do_check:
        return 1 if sum(check(f) for f in fams) else 0
    jobs = int(os.environ.get('JOBS', '4'))
    css = open(CSS).read()
    lines = css.split('\n')
    want = list(lines)
    if jobs > 1 and len(fams) > 1:
        from concurrent.futures import ProcessPoolExecutor
        with ProcessPoolExecutor(jobs) as ex:
            results = list(ex.map(solve, fams))
    else:
        results = [solve(f) for f in fams]
    for fam, rules, copies in results:
        for sel, rungs in rules.items():
            print(f'{fam}: {sel} {set_of(fam, rungs)}', file=sys.stderr)
        total = 0
        for w, (q, data, b, r) in copies.items():
            old = os.path.getsize(path_of(fam, w)) if os.path.exists(path_of(fam, w)) else 0
            total += len(data)
            flag = '' if r >= FLOOR else '  <-- UNDER FLOOR'
            print(f'bg-{fam}-{w}.webp: q{q}, {len(data)} bytes (on disk {old}), {r:.1f} dB at {b} px{flag}', file=sys.stderr)
        if write:
            for w, (q, data, b, r) in copies.items():
                open(path_of(fam, w), 'wb').write(data)
            want = wanted_css(fam, want, rules)
            print(f'{fam}: wrote {len(copies)} copies ({total} bytes) and the css/scene.css lists')
        stale = orphans(fam, set(copies)) if copies else []
        if stale:
            if '--prune' in sys.argv and write:
                for fn in stale:
                    os.remove(os.path.join(ROOT, 'assets', fn))
                print(f'{fam}: removed {len(stale)} copies no rule uses: {" ".join(stale)}')
            else:
                print(f'{fam}: {len(stale)} copies on disk that no rung uses ({" ".join(stale)}); --write --prune removes them (check that nothing else names them first)', file=sys.stderr)
    if write:
        open(CSS, 'w').write('\n'.join(want))
    return 0



# queue 152 (1): a cover-fit density report for the live tile rules, read from css/scene.css. A cover fit is limited by
# whichever axis overflows (is cropped), so the copy's density on a box is min(copy_w / box_w, copy_h / box_h) per device pixel
# (the cropped axis is not drawn at the larger ratio). Boxes are measured on the lobby (tools/assets/tile-views in the
# lane's scratchpad: the painted art box), and each view takes the copy whose descriptor is the first at or above its DPR.
# Informational: `--density` prints the report and exits 0; the gate (`--check`) does not read it until the tiles are fixed.
TILE_VIEWS = {
    # queue 192 item 2: the lobby selectors are .art.art-coinpusher and .art.art-pachinko, so the keys match the class names (the copies are 3:2 wide crops, see docs/lanes/art.md queue 191)
    'coinpusher': [(263, 188, 1), (315, 188, 1), (442, 188, 1), (263, 188, 1.25), (315, 188, 1.25), (442, 188, 1.25),
                   (263, 188, 1.5), (315, 188, 1.5), (442, 188, 1.5), (352, 188, 1.25), (282, 188, 1.25), (352, 188, 1.5), (282, 188, 1.5), (352, 188, 2), (282, 188, 2)],
    'pachinko': [(263, 188, 1), (315, 188, 1), (442, 188, 1), (263, 188, 1.25), (315, 188, 1.25), (442, 188, 1.25),
                 (263, 188, 1.5), (315, 188, 1.5), (442, 188, 1.5), (352, 188, 1.25), (282, 188, 1.25), (352, 188, 1.5), (282, 188, 1.5), (352, 188, 2), (282, 188, 2)],
    'marbles': [(263, 188, 1), (315, 188, 1), (442, 188, 1), (263, 188, 1.25), (315, 188, 1.25), (442, 188, 1.25),
                (263, 188, 1.5), (315, 188, 1.5), (442, 188, 1.5), (352, 188, 1.25), (282, 188, 1.25), (352, 188, 1.5), (282, 188, 1.5), (352, 188, 2), (282, 188, 2)],
    # 1.25x and 1.5x are in the list too (queue 153): the live rules serve a 1.25x and a 1.5x copy, and at those ratios the
    # device box is 1.25 or 1.5 times the css box, so the cap is checked there as well.
    'breaker': [(263, 188, 1), (315, 188, 1), (442, 188, 1), (263, 188, 1.25), (315, 188, 1.25), (442, 188, 1.25),
                (263, 188, 1.5), (315, 188, 1.5), (442, 188, 1.5), (352, 188, 1.25), (282, 188, 1.25), (352, 188, 1.5), (282, 188, 1.5), (352, 188, 2), (282, 188, 2)],
    'mines': [(263, 188, 1), (315, 188, 1), (442, 188, 1), (263, 188, 1.25), (315, 188, 1.25), (442, 188, 1.25),
              (263, 188, 1.5), (315, 188, 1.5), (442, 188, 1.5), (352, 188, 1.25), (282, 188, 1.25), (352, 188, 1.5), (282, 188, 1.5), (352, 188, 2), (282, 188, 2)],
}


def live_list(sel):
    """[(descriptor, file)] for the first `sel { background: image-set(...)` line in css/scene.css."""
    for line in open(os.path.join(ROOT, 'css', 'scene.css'), encoding='utf-8'):
        if line.startswith(sel + ' { background: image-set('):
            body = line.split('image-set(', 1)[1].split(') center', 1)[0]
            return [(float(d), f) for f, d in re.findall(r"url\('\.\./assets/([^']+)'\)\s*([\d.]+)x", body)]
    return []


def density_report(fam):
    rows = []
    for bw, bh, dpr in TILE_VIEWS[fam]:
        lst = live_list('.art.art-' + fam)
        if not lst:
            rows.append((bw, bh, dpr, None, 'no live list'))
            continue
        pick = next((f for d, f in sorted(lst) if d >= dpr), sorted(lst)[-1][1])
        cw, ch = Image.open(os.path.join(ROOT, 'assets', pick)).size
        dens = min(cw / (bw * dpr), ch / (bh * dpr))  # the cover fit crops the overflowing axis: copy px per box px is the smaller ratio
        rows.append((bw, bh, dpr, pick, round(dens, 2)))
    return rows


def density_main():
    for fam in TILE_VIEWS:
        print(f'{fam} tile, live rule (density per device pixel, cover fit):')
        for bw, bh, dpr, pick, dens in density_report(fam):
            print(f'  box {bw}x{bh} at {dpr}x: {pick} -> {dens}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
