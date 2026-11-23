#!/usr/bin/env python3
"""Turns js/main.js's static game imports into load-on-first-visit imports.

Why: js/main.js imports every game module statically, so opening Dice downloads and parses the code of all 134 games in js/games/ (326 KB gzipped, about 250 requests). Measured with
tools/assets/paint.cjs on a throttled connection (fast3g, HTTP/1.1, 5 cold loads), Dice is on screen after 8,175 ms; with the games loaded when their route is first opened it is on screen
after 2,136 ms (283 requests become 55). See REVIEW.md ("Load a game's code when its route is first opened").

What it does to the file (default js/main.js), and only when you pass --apply:
  * removes each `import * as X from './games/<file>.js';` line, and
  * replaces `mod: X` in the GAMES table with `mod: lazy('./games/<file>.js')`, and
  * adds a small `lazy()` helper above `const GAMES = [` that returns the same `{ mount(root, ctx) }` shape the router expects, imports the module on first mount, mounts it when it arrives, and
    does nothing if the visitor has already left the route (the returned `unmount` flips a flag and calls the module's own `unmount`).
Modules whose imported name is used anywhere else in the file (outside strings and comments) keep their static import and are listed, so nothing is left undefined. Imports from ./minigames/ and
./features/ stay static (about 15 KB, and the lobby reads `art` from some of them). Running it again does nothing new, so it can be re-run after a lane adds games with a static import.

Usage: python3 tools/assets/lazy-games.py            (a dry run: says what it would change)
       python3 tools/assets/lazy-games.py --apply    (writes js/main.js)
       python3 tools/assets/lazy-games.py --file=path/to/main.js [--apply]
After --apply: `node tools/assets/paint.cjs dice -` (expect the "on screen" time to fall by about three quarters), then the smoke test on a spread of routes
(`GAMES=dice,slots,blackjack,plinko,gem3d,lottery,horses,girls,<the newest games> node tools/playtest/smoke.cjs`), and `node tools/assets/check-assets.cjs`.
"""
import re
import sys

args = sys.argv[1:]
apply = "--apply" in args
path = next((a[7:] for a in args if a.startswith("--file=")), "js/main.js")
src = open(path, encoding="utf-8").read()

HELPER = """// A game's code is fetched when its route is first opened, not with the page: the router needs only `mount(root, ctx)`, and the visitor may have left by the time the module arrives.
const lazy = (url) => ({
  mount(root, ctx) {
    let inst = null;
    let gone = false;
    import(url).then((m) => { if (!gone) inst = m.mount(root, ctx); });
    return { unmount() { gone = true; inst?.unmount?.(); } };
  },
});
"""


def code_only(text):
    """The source with comments and string, template and regex-free literals blanked, so a name inside quotes is not a use."""
    text = re.sub(r"/\*.*?\*/", " ", text, flags=re.S)
    text = re.sub(r"(?<!:)//[^\n]*", " ", text)
    text = re.sub(r"'(?:\\.|[^'\\\n])*'", "''", text)
    text = re.sub(r'"(?:\\.|[^"\\\n])*"', '""', text)
    text = re.sub(r"`(?:\\.|[^`\\])*`", "``", text, flags=re.S)
    return text


imports = re.findall(r"^import \* as (\w+) from '(\./games/[^']+)';[ \t]*\n", src, flags=re.M)
if not imports:
    print(f"{path}: no static `import * as X from './games/...'` lines left; nothing to do")
    sys.exit(0)

out = src
kept, done = [], []
for name, mod in imports:
    line = f"import * as {name} from '{mod}';\n"
    without = out.replace(line, "", 1)
    mods = len(re.findall(r"\bmod:\s*%s\b" % re.escape(name), without))
    stripped = re.sub(r"\bmod:\s*%s\b" % re.escape(name), "mod: LAZY", without)
    body = code_only(stripped)
    other = []
    for m in re.finditer(r"(?<![\w$.])%s(?![\w$])" % re.escape(name), body):
        after = body[m.end():].lstrip()[:1]
        before = body[:m.start()].rstrip()[-1:]
        if after == ":" and before in ("{", ","):
            continue  # an object key such as `{ dice: 'lounge' }`, not a use of the module
        other.append(m.start())
    if mods == 0 or other:
        kept.append((name, mod, "not in the GAMES table" if mods == 0 else f"also used {len(other)} other time(s)"))
        continue
    out = re.sub(r"\bmod:\s*%s\b" % re.escape(name), f"mod: lazy('{mod}')", without)
    done.append((name, mod))

if done and "const lazy = " not in out:
    anchor = "const GAMES = ["
    if anchor not in out:
        print("could not find `const GAMES = [` to put the helper above; no change made")
        sys.exit(1)
    out = out.replace(anchor, HELPER + "\n" + anchor, 1)

print(f"{path}: {len(done)} game import(s) become lazy, {len(kept)} stay static")
for name, mod, why in kept:
    print(f"  stays static: {name} ({mod}): {why}")
if apply and done:
    open(path, "w", encoding="utf-8").write(out)
    print("written")
elif done:
    print("dry run: pass --apply to write")
