#!/usr/bin/env python3
"""Lists the lobby's base games that have no rendered cover (art lane, 2026-12-15).

    python3 -I tools/assets/lobby-gaps.py            # a count per family, then the ids
    python3 -I tools/assets/lobby-gaps.py --ids      # only the ids, one per line

A game "has a rendered cover" when js/slot-covers.js dresses its tile: a small slot's world (`WORLD_OF`), a table, card or puzzle game's picture (`TABLE_COVERS`) or a
dice game's (`DICE_COVERS`) or a coin game's (`COIN_COVERS`). A Boost (`cat: 'bonus'`) wears its base game's picture, so only base games are listed. The rest draw a small generated picture
(`lobby.artX`, `gameArt.artX`): the list shows where the next family of covers is worth making. Static text parsing, no browser, about a tenth of a second.

The families are guessed from the id and the game's own art function (the groups below are the ones queued in docs/lanes/art.md); everything else is "other".
"""
import re
import sys
from collections import defaultdict

ROOT = __file__.rsplit('/tools/', 1)[0]
main = open(ROOT + '/js/main.js').read()
covers = open(ROOT + '/js/slot-covers.js').read()

entries = re.findall(r"^\s*\{ id: '([^']+)', name: '([^']*)', cat: '([^']+)'(.*)\},?\s*$", main, re.M)
worlds = set(re.findall(r"(\w+): '(?:vegas|neon|royal|saloon|cosmos|deepsea|emerald|blossom|forge)'", covers))
tables = set(re.findall(r"^\s*(\w+): 'assets/tables/cover-", covers, re.M))
loop = re.search(r"for \(const id of \[(.*?)\]\) TABLE_COVERS\[id\]", covers, re.S)   # the puzzle games, registered by a loop
tables |= set(re.findall(r"'(\w+)'", loop.group(1))) if loop else set()
dice = set(re.findall(r"'(\w+)'", re.search(r"DICE_COVERS = \[(.*?)\]", covers, re.S).group(1)))
coins = set(re.findall(r"'(\w+)'", re.search(r"COIN_COVERS = \[(.*?)\]", covers, re.S).group(1)))

COIN = re.compile(r'heads|tails|coin|flip')
CARD = re.compile(r'card|pair|ace|suit|face|twin|red|black|rank|thirteen|over14|flush|topcard|twinorsuit|neighbour|samehalf|starpair|bothlow|bothhigh|lowthree|oddthree|hightotal|oddtotal|pickcolor')
DICE = re.compile(r'dice|die|roll|six|sum|doubles|gap|spread|edge|seven|eleven')
# games whose tile already shows rendered art of its own (js/lobby.js art functions, the 2026-11-23 scenes, the Blackjack cover): not gaps
RENDERED = {'slots', 'gem3d', 'gemhd', 'vaultrush', 'gumdropfalls', 'girls', 'blackjack', 'catch', 'stack', 'whack', 'memory', 'reaction', 'mines', 'keno', 'lottery',
            'gemstack', 'gembreaker', 'plinko', 'crash', 'horses', 'roulette', 'baccarat'}
ARCADE = {'walk', 'whack', 'stack', 'reaction', 'catch', 'echo', 'strike', 'lockpick', 'dig', 'memory'}


def family(i, art):
    if i in ARCADE or re.match(r'(whack|stack|reaction|strike|lockpick|memory)\.art', art):
        return 'arcade'
    if COIN.search(i):
        return 'coins'
    if CARD.search(i):
        return 'cards'
    if DICE.search(i):
        return 'dice-like'
    if art.startswith('gameArt.'):
        return 'puzzle'
    return 'other'


gaps = defaultdict(list)
total = 0
for i, name, cat, rest in entries:
    if cat == 'bonus':
        continue
    total += 1
    base = re.sub(r'boost$', '', i)
    if i in worlds or base in tables or base in dice or base in coins or base in RENDERED:
        continue
    m = re.search(r'art:\s*([\w.]+)', rest)
    gaps[family(i, m.group(1) if m else '')].append(i)

if '--ids' in sys.argv:
    for ids in gaps.values():
        print('\n'.join(ids))
    sys.exit(0)
print(f'{total} base games, {sum(len(v) for v in gaps.values())} without a rendered cover')
for fam, ids in sorted(gaps.items(), key=lambda kv: -len(kv[1])):
    print(f'\n{fam} ({len(ids)}): ' + ' '.join(ids))
