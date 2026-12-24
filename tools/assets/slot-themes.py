#!/usr/bin/env python3
# Writes css/slotskin.css (the nine small slots' stages) and css/slotwin.css (the win screen of every slot page) from the theme table below.
# Art lane, 2026-12-14. The owner's goal, twice: "apply the visual improvements from the gumdrop candy slot to all the slot games", then "don't
# make them all candy themes, be super creative and make your own theme groups for the slots, diversity is key". So every slot gets its own
# world: the stage behind its reels (backdrop, frame, plates, light effects) and the win screen (the word, the plaque, the ornaments) share one
# palette, and no two groups share a frame, a backdrop or an ornament. Gumdrop Falls keeps its candy valley (it has its own screen).
#
#   python3 tools/assets/slot-themes.py        # rewrites both sheets; edit the table here, never the sheets
#
# A theme is a set of CSS custom properties on the game page (`.game.<id>`, for the stage) and on the body when the page holds that game
# (`body:has(.game.<id>)`, for the win banner, which is appended to the body). The sheets read the properties; the games are not touched.
import os

HERE = os.path.dirname(os.path.abspath(__file__))
CSS = os.path.join(HERE, "..", "..", "css")
STAGES = ".tr-reels, .ww-reels, .bb-reels, .sd-reels, .tw-reels, .cs-reels, .lk-grid, .cp-board"
CELLS = ".tr-reel, .ww-reel, .bb-reel, .sd-reel, .tw-reel, .cs-cell, .lk-cell"


def orn_url(key):
    """The three props over a win word: a transparent render (tools/assets/slot-ornaments.py; the web copy is assets/slotscenes/orn-<key>-660.webp)."""
    return "url('../assets/slotscenes/orn-" + key + "-660.webp')"


# ---- the stage backdrops that need a picture (everything else is gradients) ----
SPACE_STARS = ("radial-gradient(1.2px 1.2px at 12% 22%, #fff, transparent), radial-gradient(1px 1px at 33% 71%, #cfe3ff, transparent), "
               "radial-gradient(1.4px 1.4px at 58% 18%, #fff, transparent), radial-gradient(1px 1px at 77% 62%, #fff, transparent), "
               "radial-gradient(1.2px 1.2px at 91% 30%, #ffe9c2, transparent), radial-gradient(1px 1px at 46% 90%, #cfe3ff, transparent)")

# ---- the themes ----
# id: the game pages that wear it. st-*: the stage; ring: the frame; cell-*: a reel cell; fx: the light effect over the stage; w-*: the win screen.
T = [
    dict(  # Triple Seven: a casino marquee, chasing bulbs round a red velvet window
        key="vegas", games=["triple", "tripleboost"], font="'Lilita One', sans-serif",
        st_bg="radial-gradient(ellipse 80% 90% at 50% 0%, #7a1019 0%, #3a060c 62%, #1a0306 100%), repeating-linear-gradient(90deg, rgba(255,210,80,.07) 0 2px, transparent 2px 14px)",
        st_r="14px", st_inset="inset 0 0 0 3px #ffd23f, inset 0 0 0 5px #5a0a10, inset 0 14px 26px rgba(0,0,0,.5)", st_drop="0 18px 30px -12px rgba(60,0,10,.6)",
        ring_b=18,
        ring_filter="drop-shadow(0 0 6px rgba(255,170,40,.55))", ring_anim="sk-bulbs 0.9s steps(1) infinite",
        cell_bg="linear-gradient(180deg,#fff8e6,#f6e3b4)", cell_bd="#d4a017",
        cell_sh="0 4px 0 #7a1010, 0 10px 12px rgba(0,0,0,.5), inset 0 3px 6px #fff, inset 0 -6px 10px rgba(212,160,23,.32)",
        fx="radial-gradient(ellipse 50% 40% at 50% 0%, rgba(255,230,150,.28), transparent 70%), url('../assets/slotscenes/frame-vegas-b.webp') 0 0 / 1px 1px no-repeat", fx_anim="sk-flicker 4.2s ease-in-out infinite",
        msg_bd="#ffd23f", msg_sh="#8a0f18", win_glow="#ffcf3a",
        w_bg="radial-gradient(circle at 50% 50%, rgba(130,12,22,.55), rgba(22,0,4,.95))", w_ray="rgba(255,206,90,.5)", w_glow="rgba(255,90,60,.6)",
        w_word="linear-gradient(180deg,#fff6b0,#ffd23f 40%,#ff9a1a 70%,#d1281e)", w_edge="#5a0a0a", w_drop="#2a0000", w_halo="rgba(255,70,40,.8)",
        w_plaque="linear-gradient(180deg,#e0262c,#8a0a12)", w_rim="#ffd23f", w_amt="#fff7c2", w_r="16px", w_shadow="#3a0006"),
    dict(  # Nudge Reels: an arcade cabinet in the synthwave night
        key="neon", games=["nudge", "nudgeboost"], font="'Lilita One', sans-serif",
        st_bg="radial-gradient(circle at 50% 46%, #ffd23f 0 11%, #ff2bd6 12% 19%, rgba(255,43,214,0) 20%), linear-gradient(180deg, #0b0630 0 47%, #3a0a6a 47.5%, #14052e 100%), repeating-linear-gradient(90deg, rgba(0,240,255,.35) 0 1px, transparent 1px 26px)",
        st_r="18px", st_inset="inset 0 0 0 2px #00f0ff, inset 0 0 22px rgba(0,240,255,.35), inset 0 0 60px rgba(255,43,214,.22)", st_drop="0 0 34px -4px rgba(0,240,255,.55)",
        ring_b=10,
        ring_filter="drop-shadow(0 0 7px rgba(0,240,255,.9)) drop-shadow(0 0 14px rgba(255,43,214,.7))", ring_anim="sk-neon 3.2s ease-in-out infinite",
        cell_bg="linear-gradient(180deg,#241660,#0b0728)", cell_bd="#00f0ff",
        cell_sh="0 0 0 1px #ff2bd6, 0 0 14px rgba(0,240,255,.8), inset 0 0 16px rgba(255,43,214,.4)",
        fx="repeating-linear-gradient(0deg, rgba(255,255,255,.05) 0 1px, transparent 1px 4px), linear-gradient(180deg, transparent 0 40%, rgba(0,240,255,.18) 50%, transparent 60%) 0 0 / 100% 220%",
        fx_anim="sk-scan 4.6s linear infinite", msg_bd="#00f0ff", msg_sh="#ff2bd6", win_glow="#00f0ff",
        w_bg="radial-gradient(circle at 50% 50%, rgba(46,10,120,.55), rgba(4,0,24,.96))", w_ray="rgba(0,240,255,.45)", w_glow="rgba(255,43,214,.6)",
        w_word="linear-gradient(180deg,#f2ffff,#00f0ff 45%,#ff2bd6)", w_edge="#1a0a5a", w_drop="#0a0030", w_halo="rgba(0,240,255,.85)",
        w_plaque="linear-gradient(180deg,#1f1255,#0b0728)", w_rim="#00f0ff", w_amt="#eaffff", w_r="99px", w_shadow="#ff2bd6"),
    dict(  # Wild Triple: the royal court, burgundy damask in a gold frame
        key="royal", games=["wildtriple", "wildtripleboost"], font="'Cinzel', serif",
        st_bg="linear-gradient(45deg, rgba(255,210,90,.12) 25%, transparent 25% 75%, rgba(255,210,90,.12) 75%) 0 0 / 26px 26px, linear-gradient(45deg, rgba(255,210,90,.12) 25%, transparent 25% 75%, rgba(255,210,90,.12) 75%) 13px 13px / 26px 26px, radial-gradient(ellipse at 50% 30%, #8a1838, #3a0620 75%)",
        st_r="8px", st_inset="inset 0 0 0 3px #f6d36b, inset 0 0 0 5px #5a1020, inset 0 12px 24px rgba(0,0,0,.45)", st_drop="0 18px 30px -12px rgba(50,0,24,.6)",
        ring_b=18,
        ring_filter="drop-shadow(0 2px 0 rgba(60,20,0,.6)) drop-shadow(0 0 6px rgba(255,210,90,.55))", ring_anim="sk-sheen 6s ease-in-out infinite",
        cell_bg="linear-gradient(180deg,#fff9e6,#ecd9a8)", cell_bd="#c79a1a",
        cell_sh="0 4px 0 #4a0a22, 0 9px 12px rgba(0,0,0,.5), inset 0 3px 5px #fff, inset 0 0 0 2px rgba(199,154,26,.5)",
        fx="linear-gradient(115deg, transparent 40%, rgba(255,240,180,.35) 50%, transparent 60%) 0 0 / 250% 100%", fx_anim="sk-glint 7s ease-in-out infinite",
        msg_bd="#d4a017", msg_sh="#7a1230", win_glow="#ffd75a",
        w_bg="radial-gradient(circle at 50% 50%, rgba(120,22,56,.55), rgba(30,4,18,.95))", w_ray="rgba(255,215,100,.45)", w_glow="rgba(255,200,80,.5)",
        w_word="linear-gradient(180deg,#fff7c9,#ffd75a 40%,#c8921a 70%,#7a4a08)", w_edge="#3a0a1c", w_drop="#240612", w_halo="rgba(255,190,60,.7)",
        w_plaque="linear-gradient(180deg,#a3173f,#5a0a24)", w_rim="#f6d36b", w_amt="#fff3c4", w_r="10px", w_shadow="#2a0412"),
    dict(  # Bell Bonus: a saloon, plank walls and riveted brass
        key="saloon", games=["bellbonus", "bellbonusboost"], font="'Cinzel', serif",
        st_bg="repeating-linear-gradient(0deg, rgba(0,0,0,.07) 0 2px, transparent 2px 6px), repeating-linear-gradient(90deg, #6e4624 0 34px, #3f2711 34px 36px, #7d5129 36px 70px, #3f2711 70px 72px)",
        st_r="6px", st_inset="inset 0 0 0 3px #e6c36a, inset 0 0 0 5px #3a2410, inset 0 12px 22px rgba(0,0,0,.5)", st_drop="0 18px 28px -12px rgba(30,14,0,.65)",
        ring_b=18,
        ring_filter="drop-shadow(0 2px 0 rgba(40,20,0,.65))", ring_anim="none",
        cell_bg="linear-gradient(180deg,#f9ecce,#d9bf8d)", cell_bd="#8a5a1a",
        cell_sh="0 4px 0 #3a2410, 0 9px 12px rgba(0,0,0,.55), inset 0 2px 4px #fff7e0, inset 0 -6px 10px rgba(122,78,26,.38)",
        fx="radial-gradient(ellipse 60% 50% at 50% 0%, rgba(255,226,150,.3), transparent 70%)", fx_anim="sk-sway 5s ease-in-out infinite",
        msg_bd="#b0842c", msg_sh="#4a2e12", win_glow="#ffd37a",
        w_bg="radial-gradient(circle at 50% 50%, rgba(96,58,26,.55), rgba(22,10,4,.95))", w_ray="rgba(255,214,130,.42)", w_glow="rgba(255,190,90,.5)",
        w_word="linear-gradient(180deg,#ffeabd,#e8b050 45%,#9a5a1a)", w_edge="#2a1608", w_drop="#1a0e04", w_halo="rgba(255,170,60,.6)",
        w_plaque="linear-gradient(180deg,#8f5e2e,#4d3017)", w_rim="#e6c36a", w_amt="#fff0c8", w_r="8px", w_shadow="#241406"),
    dict(  # Star Double: out in the dark, a nebula, a star field and a silver orbit
        key="cosmos", games=["stardouble", "stardoubleboost"], font="'Lilita One', sans-serif",
        st_bg=SPACE_STARS + ", radial-gradient(circle at 18% 28%, rgba(140,70,220,.55), transparent 42%), radial-gradient(circle at 84% 72%, rgba(40,130,230,.5), transparent 46%), #04061a",
        st_r="24px", st_inset="inset 0 0 0 2px rgba(154,209,255,.85), inset 0 0 30px rgba(110,130,255,.3)", st_drop="0 0 36px -6px rgba(110,140,255,.55)",
        ring_b=14,
        ring_filter="drop-shadow(0 0 8px rgba(120,170,255,.8))", ring_anim="sk-orbit 14s linear infinite",
        cell_bg="linear-gradient(180deg,#1c2660,#080c2a)", cell_bd="#9ad1ff",
        cell_sh="0 0 0 1px #3a4aa0, 0 0 14px rgba(120,190,255,.55), inset 0 0 14px rgba(120,160,255,.32)",
        fx=SPACE_STARS.replace("12% 22%", "70% 14%").replace("58% 18%", "22% 84%"), fx_anim="sk-twinkle 3.4s ease-in-out infinite",
        msg_bd="#9ad1ff", msg_sh="#3a4aa0", win_glow="#9ad1ff",
        w_bg="radial-gradient(circle at 50% 50%, rgba(36,48,150,.55), rgba(2,3,22,.96))", w_ray="rgba(170,200,255,.42)", w_glow="rgba(120,140,255,.6)",
        w_word="linear-gradient(180deg,#ffffff,#b9d7ff 45%,#6a7dff)", w_edge="#0a1244", w_drop="#050a2e", w_halo="rgba(130,160,255,.85)",
        w_plaque="linear-gradient(180deg,#2e40a8,#0e1650)", w_rim="#9ad1ff", w_amt="#eef5ff", w_r="99px", w_shadow="#050a2e"),
    dict(  # Two Reel: the sea, shafts of light, rising bubbles
        key="deepsea", games=["tworeel", "tworeelboost"], font="'Lilita One', sans-serif",
        st_bg="repeating-conic-gradient(from 80deg at 50% -25%, rgba(255,255,255,.17) 0 4deg, transparent 4deg 13deg), radial-gradient(ellipse 70% 40% at 50% 112%, #f2dfa0 0 60%, transparent 62%), linear-gradient(180deg, #8ff0ee 0%, #19a3b8 34%, #0a4a7c 74%, #052a4c)",
        st_r="22px", st_inset="inset 0 0 0 3px rgba(255,255,255,.9), inset 0 0 0 6px #1fb3c4, inset 0 12px 24px rgba(0,40,80,.4)", st_drop="0 18px 30px -12px rgba(0,50,90,.6)",
        ring_b=18,
        ring_filter="drop-shadow(0 2px 0 rgba(0,60,90,.5))", ring_anim="none",
        cell_bg="linear-gradient(180deg,#f6fffe,#c0f0ee)", cell_bd="#ffffff",
        cell_sh="0 4px 0 #0b6a7a, 0 9px 12px rgba(0,40,70,.5), inset 0 3px 6px #fff, inset 0 -8px 12px rgba(40,190,200,.38)",
        fx="radial-gradient(circle at 12% 88%, rgba(255,255,255,.75) 0 3px, transparent 4px) 0 0 / 70px 90px, radial-gradient(circle at 60% 60%, rgba(255,255,255,.6) 0 2px, transparent 3px) 0 0 / 53px 71px, radial-gradient(circle at 85% 30%, rgba(255,255,255,.7) 0 4px, transparent 5px) 0 0 / 97px 120px",
        fx_anim="sk-bubbles 9s linear infinite", msg_bd="#7fe0e0", msg_sh="#0b6a7a", win_glow="#aef2f0",
        w_bg="radial-gradient(circle at 50% 50%, rgba(10,120,150,.55), rgba(2,24,50,.95))", w_ray="rgba(190,255,250,.42)", w_glow="rgba(80,230,230,.55)",
        w_word="linear-gradient(180deg,#ffffff,#aef2f0 45%,#1fb3c4)", w_edge="#053a55", w_drop="#03283e", w_halo="rgba(60,220,230,.8)",
        w_plaque="linear-gradient(180deg,#25b8c8,#0a5a82)", w_rim="#e6ffff", w_amt="#ffffff", w_r="99px", w_shadow="#04364e"),
    dict(  # Lucky Five: the emerald isle, green hills and a rainbow
        key="emerald", games=["lucky5", "lucky5boost"], font="'Lilita One', sans-serif",
        st_bg="radial-gradient(circle at 50% 175%, transparent 60%, #e53935 60% 62.2%, #fb8c00 62.2% 64.4%, #fdd835 64.4% 66.6%, #43a047 66.6% 68.8%, #1e88e5 68.8% 71%, #8e24aa 71% 73.2%, transparent 73.2%), radial-gradient(ellipse 62% 42% at 18% 112%, #2f9d4a 0 98%, transparent 100%), radial-gradient(ellipse 70% 46% at 84% 118%, #1f7d38 0 98%, transparent 100%), linear-gradient(180deg, #b6e6ff, #fff6cf)",
        st_r="20px", st_inset="inset 0 0 0 3px #f2c230, inset 0 0 0 5px #13582a, inset 0 10px 22px rgba(0,60,20,.3)", st_drop="0 18px 30px -12px rgba(0,60,20,.55)",
        ring_b=16,
        ring_filter="drop-shadow(0 2px 0 rgba(0,50,20,.55))", ring_anim="none",
        cell_bg="linear-gradient(180deg,#fffdf0,#e6f3cf)", cell_bd="#e0b030",
        cell_sh="0 4px 0 #13582a, 0 9px 12px rgba(0,50,20,.5), inset 0 3px 5px #fff, inset 0 -7px 10px rgba(60,160,80,.3)",
        fx="radial-gradient(circle at 20% 70%, rgba(255,240,150,.9) 0 2px, transparent 3px) 0 0 / 64px 80px, radial-gradient(circle at 70% 30%, rgba(255,255,255,.9) 0 2px, transparent 3px) 0 0 / 88px 96px",
        fx_anim="sk-twinkle 2.8s ease-in-out infinite", msg_bd="#f2c230", msg_sh="#13582a", win_glow="#ffe07a",
        w_bg="radial-gradient(circle at 50% 50%, rgba(22,120,56,.55), rgba(4,32,14,.95))", w_ray="rgba(255,224,110,.45)", w_glow="rgba(120,230,120,.5)",
        w_word="linear-gradient(180deg,#fff3a8,#f2c230 38%,#2fa352 72%,#13582a)", w_edge="#0b3a1a", w_drop="#062410", w_halo="rgba(110,230,120,.75)",
        w_plaque="linear-gradient(180deg,#32aa58,#13582a)", w_rim="#f2c230", w_amt="#fff7c2", w_r="99px", w_shadow="#0a3016"),
    dict(  # Cherry Scatter: dusk over the cherry blossoms, red lacquer
        key="blossom", games=["cherryscatter", "cherryscatterboost"], font="'Cinzel', serif",
        st_bg="radial-gradient(circle at 80% 28%, #fffaf0 0 8%, rgba(255,250,240,0) 9%), radial-gradient(circle at 14% 30%, #fff 0 2.4px, transparent 3.2px) 0 0 / 58px 66px, radial-gradient(circle at 66% 72%, #ffe3ec 0 2.6px, transparent 3.4px) 0 0 / 74px 70px, radial-gradient(circle at 36% 12%, #fff 0 2px, transparent 3px) 0 0 / 91px 83px, linear-gradient(180deg, #ffd9e5, #ff9fbc 55%, #9c4a8a)",
        st_r="12px", st_inset="inset 0 0 0 3px #fff2d0, inset 0 0 0 5px #8c0e14, inset 0 10px 22px rgba(90,0,30,.3)", st_drop="0 18px 30px -12px rgba(90,0,40,.55)",
        ring_b=16,
        ring_filter="drop-shadow(0 2px 0 rgba(60,0,10,.6))", ring_anim="none",
        cell_bg="linear-gradient(180deg,#fffdfb,#fde3ea)", cell_bd="#c8161d",
        cell_sh="0 4px 0 #6a0a10, 0 9px 12px rgba(60,0,20,.5), inset 0 3px 5px #fff, inset 0 0 0 2px rgba(200,22,29,.18)",
        fx="radial-gradient(circle at 30% 10%, #fff 0 3px, transparent 4px) 0 0 / 80px 100px, radial-gradient(circle at 70% 30%, #ffd0dc 0 3px, transparent 4px) 0 0 / 110px 90px, radial-gradient(circle at 10% 50%, #fff 0 2px, transparent 3px) 0 0 / 60px 120px",
        fx_anim="sk-petals 11s linear infinite", msg_bd="#c8161d", msg_sh="#6a0a10", win_glow="#ffd0dc",
        w_bg="radial-gradient(circle at 50% 50%, rgba(196,50,96,.52), rgba(44,6,24,.95))", w_ray="rgba(255,205,220,.42)", w_glow="rgba(255,120,160,.55)",
        w_word="linear-gradient(180deg,#ffffff,#ffd0dc 45%,#e0245e)", w_edge="#5a0a24", w_drop="#3a0616", w_halo="rgba(255,110,150,.75)",
        w_plaque="linear-gradient(180deg,#e8282e,#8c0e14)", w_rim="#fff2d0", w_amt="#ffffff", w_r="12px", w_shadow="#4a060c"),
    dict(  # Cluster Pop: the volcano forge, obsidian and a lava glow
        key="forge", games=["clusterpop", "clusterpopboost"], font="'Lilita One', sans-serif", st_dim="rgba(14,4,2,.62)",
        st_bg="repeating-linear-gradient(62deg, transparent 0 22px, rgba(255,106,0,.55) 22px 24px, transparent 24px 52px), radial-gradient(ellipse at 50% 125%, #ff5a00 0, #b01500 26%, #2a0a06 62%, #0d0403)",
        st_r="14px", st_inset="inset 0 0 0 2px #ff8a1f, inset 0 0 26px rgba(255,90,0,.4)", st_drop="0 0 34px -4px rgba(255,90,0,.6)",
        ring_b=18,
        ring_filter="drop-shadow(0 0 8px rgba(255,100,20,.85))", ring_anim="sk-ember 2.6s ease-in-out infinite",
        cell_bg="linear-gradient(180deg,#3a2a26,#140a08)", cell_bd="#ff8a1f",
        cell_sh="0 0 0 1px #6a1a00, 0 0 14px rgba(255,110,20,.6), inset 0 0 14px rgba(255,90,0,.38)",
        fx="radial-gradient(circle at 20% 90%, #ffb040 0 2px, transparent 3px) 0 0 / 60px 110px, radial-gradient(circle at 70% 80%, #ff7a1a 0 2px, transparent 3px) 0 0 / 84px 130px, radial-gradient(circle at 45% 95%, #ffd070 0 1.6px, transparent 2.6px) 0 0 / 47px 90px",
        fx_anim="sk-sparks 6s linear infinite", msg_bd="#ff8a1f", msg_sh="#6a1a00", win_glow="#ff9a2a",
        w_bg="radial-gradient(circle at 50% 50%, rgba(160,44,0,.55), rgba(18,4,2,.96))", w_ray="rgba(255,150,40,.48)", w_glow="rgba(255,90,0,.6)",
        w_word="linear-gradient(180deg,#fff2b0,#ffb020 40%,#ff4a00 75%,#a01000)", w_edge="#2a0600", w_drop="#1a0300", w_halo="rgba(255,90,0,.85)",
        w_plaque="linear-gradient(180deg,#3e2a20,#120805)", w_rim="#ff7a1a", w_amt="#ffe0a0", w_r="12px", w_shadow="#6a1a00"),
]
# the big machines keep their own scenery: they get only the win screen, in their own world's colors. They all wear the class `game slots` (Gem Rush,
# Gem Rush 3D and HD, Vault Rush, Girls and their Boosts), so the stage inside tells them apart: `.stage.gem`, `.stage.vault`, `.stage.girls`.
W_ONLY = [
    dict(key="gem", has=".game.slots > .stage.gem", font="'Cinzel', serif",
         w_bg="radial-gradient(circle at 50% 50%, rgba(104,44,170,.52), rgba(30,8,62,.95))", w_ray="rgba(225,200,255,.45)", w_glow="rgba(180,110,255,.6)",
         w_word="linear-gradient(180deg,#ffffff,#e6d2ff 40%,#a15cff)", w_edge="#2a0f5a", w_drop="#180638", w_halo="rgba(170,100,255,.8)",
         w_plaque="linear-gradient(180deg,#8f42ea,#3d1580)", w_rim="#ffd75a", w_amt="#fff6d0", w_r="99px", w_shadow="#1c0644"),
    dict(key="vault", has=".game.slots > .stage.vault", font="'Lilita One', sans-serif",
         w_bg="radial-gradient(circle at 50% 50%, rgba(66,78,100,.55), rgba(8,10,18,.96))", w_ray="rgba(255,215,110,.42)", w_glow="rgba(255,200,80,.5)",
         w_word="linear-gradient(180deg,#ffffff,#d9dfe8 40%,#8793a8)", w_edge="#1a2230", w_drop="#0a0e18", w_halo="rgba(255,205,90,.7)",
         w_plaque="linear-gradient(180deg,#667388,#262e3c)", w_rim="#ffd75a", w_amt="#fff3c0", w_r="10px", w_shadow="#0c1018"),
    dict(key="girls", has=".game.slots > .stage.girls", font="'Cinzel', serif",
         w_bg="radial-gradient(circle at 50% 50%, rgba(196,66,116,.5), rgba(52,8,32,.95))", w_ray="rgba(255,214,228,.44)", w_glow="rgba(255,130,170,.55)",
         w_word="linear-gradient(180deg,#ffffff,#ffd5e5 40%,#ff77a8)", w_edge="#6a0a3a", w_drop="#3a0620", w_halo="rgba(255,110,160,.75)",
         w_plaque="linear-gradient(180deg,#ffb4c8,#d6607e)", w_rim="#fff0d0", w_amt="#5a0a30", w_r="99px", w_shadow="#5a0a30"),
]


def sel(games, prefix=".game"):
    return prefix + ":is(" + ", ".join("." + g for g in games) + ")"


def scene_url(t, pos):
    """The game's rendered scene (tools/assets/slot-scenes.py; the web copy is assets/slotscenes/<key>-1000.webp)."""
    return f"url('../assets/slotscenes/{t['key']}-1000.webp') {pos}"


def plate_prop(t):
    """The modeled plate behind each reel cell (tools/assets/slot-plates.py; Cluster Pop has no cells of its own)."""
    return "" if t["key"] == "forge" else (f"  --plate: url('../assets/slotscenes/plate-{t['key']}.webp');\n"
                                           f"  --plate-win: url('../assets/slotscenes/plate-{t['key']}-win.webp');\n")


def outer_shadows(sh):
    """A cell's shadows without the inset ones: the plate carries its own bevel, so only what falls outside the cell is left to the stylesheet."""
    parts, depth, cur = [], 0, ""
    for ch in sh:
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        if ch == "," and depth == 0:
            parts.append(cur.strip())
            cur = ""
        else:
            cur += ch
    parts.append(cur.strip())
    return ", ".join(p for p in parts if not p.startswith("inset"))


def frame_url(key):
    """The nine-slice picture of a world's frame (tools/assets/slot-frames.py renders it; the web copy is assets/slotscenes/frame-<key>.webp)."""
    return "url('../assets/slotscenes/frame-" + key + ".webp')"


def frame_b(t):
    """Triple Seven's marquee has a second picture with the other half of the bulbs lit; the chase flips between the two."""
    return f"  --fr-img-b: {frame_url(t['key'] + '-b')};\n" if t["key"] == "vegas" else ""


def dim(t):
    """A veil over the scene where the cells are see-through (Cluster Pop's tiles let it show): `st_dim` is an rgba colour."""
    return f"linear-gradient({t['st_dim']}, {t['st_dim']}), " if t.get("st_dim") else ""


def has(t):
    """What the page holds when this theme applies (a small slot's page class, or a big machine's stage)."""
    return t.get("has") or sel(t["games"])


def stage_css():
    o = []
    o.append("""/* GENERATED by tools/assets/slot-themes.py: edit the theme table there, not this file.
   The nine small slots, each in a world of its own (the owner, 2026-12-14: "don't make them all candy themes, be super creative, diversity is key"):
   Triple Seven a casino marquee, Nudge Reels a synthwave arcade, Wild Triple a royal court, Bell Bonus a saloon, Star Double deep space,
   Two Reel the deep sea, Lucky Five an emerald isle, Cherry Scatter cherry blossoms at dusk, Cluster Pop a volcano forge.
   A theme is a set of custom properties on the game page; the rules below read them, so a stage, its frame, its plates, its light effect and its
   status pill are one design per game. Backgrounds, frames and shadows only: no box moves (the stages get 6 px of padding, so the frame does not touch
   the cells), the reels and symbols are the games' own.
   Loaded on demand by js/card-skin.js when one of the stages is in the page. */
""")
    for t in T:
        o.append(f"{sel(t['games'])} {{\n"
                 f"  --sk-theme: {t['key']};\n  --st-bg: {dim(t)}{scene_url(t, 'center 58% / cover')}, {t['st_bg']};\n  --st-r: {t['st_r']};\n  --st-shadow: {t['st_inset']}, {t['st_drop']};\n"
                 f"  --ring-b: {t['ring_b']}px;\n  --fr-img: {frame_url(t['key'])};\n{frame_b(t)}  --ring-filter: {t['ring_filter']};\n  --ring-anim: {t['ring_anim']};\n"
                 f"  --cell-bg: {t['cell_bg']};\n  --cell-bd: {t['cell_bd']};\n  --cell-sh: {outer_shadows(t['cell_sh'])};\n{plate_prop(t)}"
                 f"  --fx: {t['fx']};\n  --fx-anim: {t['fx_anim']};\n  --msg-bd: {t['msg_bd']};\n  --msg-sh: {t['msg_sh']};\n  --win-glow: {t['win_glow']};\n}}\n")
    games = [g for t in T for g in t["games"]]
    S = f"html body {sel(games)} :is({STAGES})"
    C = f"html body {sel(games)} :is({CELLS})"
    FG = sel(["clusterpop", "clusterpopboost"])
    TILES = "\n".join(f"html body {FG} .cp-cell.c{n} {{ background: url('../assets/slotscenes/tile-forge-{n}.webp') center / 100% 100% no-repeat, {col}; }}"
                      for n, col in enumerate(("#ff8b95", "#86bdff", "#7fe0a8", "#ffd777", "#c9a3ff")))
    o.append(f"""
/* The stage: the slab behind the reels */
{S} {{
  position: relative;
  box-sizing: border-box;
  background: var(--st-bg) !important;
  border-radius: var(--st-r);
  box-shadow: var(--st-shadow);
}}
/* A little room between the cells and the frame (these stages have no padding of their own; Cluster Pop's board already has 8 px) */
html body {sel(games)} :is(.tr-reels, .ww-reels, .bb-reels, .sd-reels, .tw-reels, .cs-reels, .lk-grid) {{ padding: 6px; }}

/* The frame: a modeled picture (tools/assets/slot-frames.py) drawn round the stage as a nine-slice border. The picture is 120 px square at 3 samples a
   pixel: corners of 40 px and a 40 px tile of edge that repeats (`round` fits whole tiles). The band is --ring-b thick and sits 5 px over the stage's
   own padding, so it hugs the stage's rounded corners and the cells stay clear of it. The middle is left empty (no `fill`). */
{S}::after {{
  content: '';
  position: absolute;
  inset: calc(5px - var(--ring-b));
  border: 40px solid transparent;
  border-image: var(--fr-img) 120 / 40px round;
  pointer-events: none;
  filter: var(--ring-filter);
}}

/* The reel cells: a modeled plate in the world's own material (tools/assets/slot-plates.py; the cells are square, so one picture stretches to fit,
   and the gradient under it shows through if the picture is late). The bevel is in the picture, so only the shadows that fall outside the cell are left here. */
{C} {{
  background: var(--plate, none) center / 100% 100% no-repeat, var(--plate-win, none) 0 0 / 0 0 no-repeat, var(--cell-bg) !important; /* the 0 by 0 layer paints nothing: it only has the lit plate fetched with the page, so a first win does not flash an empty cell */
  border-color: var(--cell-bd) !important;
  box-shadow: var(--cell-sh) !important;
}}
/* A cell that paid (js/win-cells.js marks it): a white ring and then the world's glow colour ringed round it, and a pulse where motion is allowed */
{C}.win-cell {{
  position: relative;
  z-index: 2;
  background: var(--plate-win, var(--plate, none)) center / 100% 100% no-repeat, var(--cell-bg) !important;
  box-shadow: var(--cell-sh), 0 0 0 2px #fff, 0 0 20px 6px var(--win-glow) !important;
}}

/* Cluster Pop's gems: a glazed tile with a cast-iron emblem per color (tools/assets/slot-tiles.py). The game draws a pastel square with a text glyph
   (the cells are aria-hidden, so nothing is lost for a reader); the picture carries the shape, the glyph is hidden, the pastel stays under the picture as
   a fallback. The game's own `hit` glow and `lone` fade are left alone. */
html body {FG} .cp-cell:is(.c0, .c1, .c2, .c3, .c4) {{ color: transparent; }}
html body {FG} .cp-cell:is(.c0, .c1, .c2, .c3, .c4):not(.hit) {{ box-shadow: 0 4px 10px rgba(0, 0, 0, 0.4); }}
{TILES}

/* The status line: a pill with a lip in the world's colors */
html body {sel(games)} > .dice-message {{
  border-radius: 18px;
  border: 3px solid var(--msg-bd);
  box-shadow: 0 3px 0 var(--msg-sh);
}}

/* The light over the stage: each world has its own (flicker, scanlines, glint, sway, stars, bubbles, petals, sparks) */
{S}::before {{
  content: '';
  position: absolute;
  inset: 0;
  border-radius: var(--st-r);
  pointer-events: none;
  background: var(--fx);
}}

@media (prefers-reduced-motion: no-preference) {{
  {S}::before {{ animation: var(--fx-anim); }}
  {S}::after {{ animation: var(--ring-anim); }}
  /* a win lights the stage: the games set `win` on the status line that follows the reels (`dice-message win`) and the stage answers with two
     pulses of its world's glow colour; nothing in the games changes */
  {S}:has(+ .dice-message.win) {{ animation: sk-win 0.9s ease-out 2; }}
  {C}.win-cell {{ animation: sk-cellwin 0.7s ease-in-out infinite; }}
  /* a symbol arrives from above: the games swap each cell's picture every 70 ms while the reels turn and once more when they land, and a swapped picture is a new
     element, so this starts again on each swap. While the reels turn it reads as symbols rolling down past the window; the last one settles with a bounce.
     No 100% keyframe: the picture ends on whatever its own style is (the games give most of them a drop shadow inline, and the filter lists here start with the
     same drop-shadow so the two blend). */
  {C} img {{ animation: sk-land 0.3s cubic-bezier(0.2, 1.5, 0.4, 1) backwards; }}
  @keyframes sk-land {{ 0% {{ transform: translateY(-46%) scaleY(1.22); opacity: 0.55; filter: drop-shadow(0 6px 6px rgba(0, 0, 0, 0.45)) blur(2.2px); }} }}
  @keyframes sk-cellwin {{ 0%, 100% {{ transform: scale(1); }} 50% {{ transform: scale(1.09); }} }}
  @keyframes sk-win {{ 0%, 100% {{ filter: none; }} 40% {{ filter: drop-shadow(0 0 22px var(--win-glow)) brightness(1.14) saturate(1.2); }} }}
  @keyframes sk-twinkle {{ 0%, 100% {{ opacity: 0.35; }} 50% {{ opacity: 1; }} }}
  @keyframes sk-flicker {{ 0%, 100% {{ opacity: 1; }} 46% {{ opacity: 1; }} 48% {{ opacity: 0.45; }} 50% {{ opacity: 1; }} 53% {{ opacity: 0.6; }} 55% {{ opacity: 1; }} }}
  @keyframes sk-bulbs {{ 0% {{ border-image-source: var(--fr-img); }} 50% {{ border-image-source: var(--fr-img-b); }} }}
  @keyframes sk-neon {{ 0%, 100% {{ opacity: 1; }} 41% {{ opacity: 1; }} 43% {{ opacity: 0.55; }} 45% {{ opacity: 1; }} 80% {{ opacity: 0.85; }} }}
  @keyframes sk-scan {{ from {{ background-position: 0 0, 0 0; }} to {{ background-position: 0 0, 0 -220%; }} }}
  @keyframes sk-sheen {{ 0%, 100% {{ filter: drop-shadow(0 2px 0 rgba(60,20,0,.6)) drop-shadow(0 0 4px rgba(255,210,90,.4)); }} 50% {{ filter: drop-shadow(0 2px 0 rgba(60,20,0,.6)) drop-shadow(0 0 12px rgba(255,225,130,.9)); }} }}
  @keyframes sk-glint {{ from {{ background-position: 130% 0; }} 60%, to {{ background-position: -60% 0; }} }}
  @keyframes sk-sway {{ 0%, 100% {{ opacity: 0.7; transform: translateX(-2%); }} 50% {{ opacity: 1; transform: translateX(2%); }} }}
  @keyframes sk-orbit {{ from {{ filter: drop-shadow(0 0 8px rgba(120,170,255,.8)) hue-rotate(0deg); }} to {{ filter: drop-shadow(0 0 8px rgba(120,170,255,.8)) hue-rotate(360deg); }} }}
  @keyframes sk-bubbles {{ from {{ background-position: 0 0, 0 0, 0 0; }} to {{ background-position: 0 -90px, 0 -71px, 0 -120px; }} }}
  @keyframes sk-petals {{ from {{ background-position: 0 0, 0 0, 0 0; }} to {{ background-position: -80px 100px, -110px 90px, -60px 120px; }} }}
  @keyframes sk-ember {{ 0%, 100% {{ filter: drop-shadow(0 0 6px rgba(255,100,20,.7)); }} 50% {{ filter: drop-shadow(0 0 14px rgba(255,140,30,1)); }} }}
  @keyframes sk-sparks {{ from {{ background-position: 0 0, 0 0, 0 0; }} to {{ background-position: 0 -110px, 0 -130px, 0 -90px; }} }}
}}

/* A phone held sideways has almost no height: the stages sit 4 px from the text, so the frame shrinks to a third of its size and hugs the stage */
@media (orientation: landscape) and (max-height: 430px) {{
  {S}::after {{ inset: -3px; border-width: 12px; }}
}}

/* The title sign (js/sym-skin.js) is 65 px of height a sideways phone cannot spare; the page's own heading names the game. Important, because the script sets the box's display inline. */
@media (max-height: 520px) {{
  .game .sk-sign {{ display: none !important; }}
}}

/* Cluster Pop's board is the tallest stage and its Boost heading wraps to two lines on a phone: a smaller sign keeps the Deal button above the fold */
.game .sk-sign:has(+ .cp-board) {{ width: min(204px, 70%) !important; margin-bottom: -22px !important; }}

/* On a wide screen there is room for a larger sign (its inline size is the phone's); Cluster Pop's board is narrow, so its sign stays near the board's width */
@media (min-width: 700px) {{
  .game .sk-sign {{ width: min(360px, 60%) !important; margin-bottom: -22px !important; }}
  .game .sk-sign:has(+ .cp-board) {{ width: 264px !important; }}
}}
""")
    # the title signs (js/sym-skin.js) catch the light now and then: a soft white band sweeps across each one, clipped to the sign's own picture by a mask
    o.append("\n/* A glint sweeps across each title sign every few seconds (masked to the sign's own shape) */\n@media (prefers-reduced-motion: no-preference) {\n")
    for t in T:
        k = t['key']
        o.append(f".game .sk-sign[data-world='{k}']::after {{ content: ''; position: absolute; inset: 0; pointer-events: none; "
                 f"-webkit-mask: url('../assets/slotscenes/sign-{k}.webp') center / 100% 100% no-repeat; mask: url('../assets/slotscenes/sign-{k}.webp') center / 100% 100% no-repeat; "
                 f"background: linear-gradient(105deg, transparent 43%, rgba(255, 255, 255, 0.5) 50%, transparent 57%) 130% 0 / 260% 100% no-repeat; animation: sk-sign-glint 7s ease-in-out infinite; }}\n")
    o.append("  @keyframes sk-sign-glint { 0%, 72% { background-position: 130% 0; } 100% { background-position: -40% 0; } }\n}\n")
    return "".join(o)


def win_css():
    o = []
    o.append("""/* GENERATED by tools/assets/slot-themes.py: edit the theme table there, not this file.
   The slots' win screen, one world per game (the owner, 2026-12-14: "diversity is key"). Every slot page except Gumdrop Falls (which draws its own)
   announces a big win with the shared banner (`winBanner`, js/fx.js: a dark screen, rays, a ribbon, gold letters). On a slot page this sheet recolors
   it in that game's world: the screen, the rays, the word, the plaque the amount sits on and the ornaments above the word. Same element, same
   count-up, timing and sound. The banner is appended to the body, so a theme is set on the body while the page holds the game (`body:has(.game.x)`).
   The rules are nested (CSS nesting: Chrome 120, Safari 17.2, Firefox 117); an older browser keeps the shared banner. */
""")
    allt = T + W_ONLY
    for t in allt:
        o.append(f"body:has({has(t)}) {{\n"
                 f"  --w-theme: {t['key']};\n  --w-bg: {t['w_bg']}{', ' + scene_url(t, 'center / cover') if t.get('st_bg') else ''};\n  --w-ray: {t['w_ray']};\n  --w-glow: {t['w_glow']};\n  --w-word: {t['w_word']};\n  --w-edge: {t['w_edge']};\n"
                 f"  --w-drop: {t['w_drop']};\n  --w-halo: {t['w_halo']};\n  --w-plaque: {t['w_plaque']};\n  --w-rim: {t['w_rim']};\n  --w-amt: {t['w_amt']};\n"
                 f"  --w-r: {t['w_r']};\n  --w-shadow: {t['w_shadow']};\n  --w-font: {t['font']};\n  --w-orn: {orn_url(t['key'])};\n}}\n")
    every = ", ".join(has(t) for t in allt)
    o.append(f"""
body:has({every}) {{
  .bw {{ background: var(--w-bg); }}
  .bw-rays {{ background: repeating-conic-gradient(from 0deg, var(--w-ray) 0 6deg, transparent 6deg 18deg); }}
  .bw-glow {{ background: radial-gradient(circle, var(--w-glow), transparent 65%); }}
  /* the shared ribbon gives way to the plaque */
  .bw:not(.star-card) .bw-inner::before {{ display: none; }}
  .bw:not(.star-card) .bw-title {{
    font-family: var(--w-font);
    background: var(--w-word);
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-stroke: 3px var(--w-edge);
    filter: drop-shadow(0 7px 0 var(--w-drop)) drop-shadow(0 0 34px var(--w-halo));
  }}
  .bw:not(.star-card) .bw-amount {{
    display: inline-block;
    margin-top: 14px;
    padding: 4px 38px 9px;
    border-radius: var(--w-r);
    font-family: var(--w-font);
    color: var(--w-amt);
    background: var(--w-plaque);
    box-shadow: 0 6px 0 var(--w-shadow), 0 0 0 4px var(--w-rim), 0 16px 34px rgba(0, 0, 0, 0.5), inset 0 4px 0 rgba(255, 255, 255, 0.4);
    -webkit-text-stroke: 0;
    text-shadow: 0 3px 0 var(--w-shadow);
  }}
  /* the ornaments over the word: three of the world's own, drawn as one picture */
  .bw:not(.star-card) .bw-inner::after {{
    content: '';
    position: absolute;
    left: 50%;
    top: auto;
    bottom: 100%;
    transform: none; /* css/scene.css's older crest for Gem Rush moves this same ornament with a transform: the two added up and laid it over the title */
    width: min(330px, 84vw);
    aspect-ratio: 330 / 118;
    translate: -50% 4px;
    pointer-events: none;
    background: var(--w-orn) center / contain no-repeat;
    filter: drop-shadow(0 4px 0 var(--w-drop));
    animation: bwpop 0.8s cubic-bezier(.2, 1.6, .4, 1) 0.15s backwards;
  }}
  /* inside the block, so it weighs as much as the rule above and wins */
  @media (prefers-reduced-motion: reduce) {{ .bw:not(.star-card) .bw-inner::after {{ animation: none; }} }}
}}
""")
    return "".join(o)


if __name__ == "__main__":
    for name, text in (("slotskin.css", stage_css()), ("slotwin.css", win_css())):
        with open(os.path.join(CSS, name), "w") as f:
            f.write(text)
        print("wrote css/" + name, len(text), "bytes")
