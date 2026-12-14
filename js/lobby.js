// The lobby: hero banner, once-a-day tokens card, category filter and the game tiles.
import { h, s, fmt, toast } from './ui.js';
import { DAILY_COINS, TOP_UP_COINS } from './store.js';
import { webglAvailable, canAffordHero3D, whenIdle } from './three-kit.js';
import { progressCard } from './features/progress.js';
import { dailyPickId, PICK_XP } from './features/pick.js';
import { bestNote } from './features/arcade.js';

const sym = (n, cls = '', style = '') => h('img', { class: 'sym ' + cls, src: `assets/symbols/${n}.svg`, alt: '', draggable: 'false', loading: 'lazy', ...(style ? { style } : {}) });
// The rendered 3D symbols (assets/symbols-3d/): used on the tiles and the hero, where they should look like the reels.
// the tiles and the hero fallback use lossless WebP copies of the reel sprites (the same image, about a third of the bytes: tools/assets/tile-sprites.sh); the games' 3D reels still load the PNGs
// three files per sprite: the 144 px copy goes to 1x screens, where a symbol is drawn at about 110 device px (round one hundred and fifty-three, MZ section 3); the 288 px copy goes to screens that need no more than that (`sizes` says how wide the picture is drawn: 130 px at most; the hero's fallback gems are drawn up to 158 px, a little soft at 2x,
// but one size for every use means a sprite is fetched once, where two sizes fetched both files), the 384 px one to 3x phones
// On a 1x screen these four draw at 107 to 129 device px, and their 144 px copies measure 33 to 37 dB against the source (the bar is 39 dB).
// Their 192 px copies measure 48 to 52 dB, so at 1x they take the 192 px copy (art lane, round 189, item KO; tools/assets/sym-1x-psnr.py).
// Their 1x candidate is a 128 px copy (round 201, item HV: 1.10 to 1.35 times on every 1x lobby screen, 95 to 116 device px); their 2x and 3x candidates are the copies they had before. Diamond and seven measure 40 dB or more at 144 px, so they keep the srcset.
const SHARP_AT_1X = new Set(['crown', 'coin', 'ruby', 'emerald', 'topaz']);
// ninety-fifth queue, item 2 (art lane, cross-lane change for the ui lane): the 96 px copy leads the srcset, so a 320 px 1x phone's gold 7 (95 device px)
// takes it at 1.01 times, not the 144 px copy at 1.52. `coin` is a flat SVG-style file with no 96 px copy, so it keeps its list.
// thirty-ninth queue, item 2 (art lane, 2026-12-03): the 96 copies of the crown and the diamond fail the 39 dB bar at the 1x 320 tile widths they
// are picked for: crown-96 36.0 dB at 95 device px, diamond-96 35.4 dB at 100 px. Their 128 and 144 copies read 46.7 dB (crown at 95) and 45.6 dB
// (diamond at 100), so the 96 copies leave the list for them. The seven keeps its 96 copy (42.8 dB at 95 px).
const s96 = (n) => (['coin', 'emerald', 'topaz', 'crown', 'diamond'].includes(n) ? '' : `assets/symbols-3d/webp/${n}-96.webp 96w, `);
// thirty-second queue, item 1 (art lane, 2026-12-03): on a 2x phone from 320 to 360 wide the art tiles draw 189 to 200 device px, and the 192 copy
// sits just off that size: crown 38.4 dB at 190, diamond 37.4 dB at 200, seven 42.5 dB at 190 (the bar is 39). The 288 copies read 50 to 54 dB at
// the same sizes. The narrow 2x band (100 CSS px, 200 device) sends these tiles to 288. Wider screens keep the 96 CSS px default.
// queue 353 item 1 (art lane): the crown and the seven take a 256 px copy on 2x phones too. The 288 copies drew 1.52 times their 189 device px on a 320 phone
// (the parked sprite-ratio rows). The crown-256 (42 KB, 45 KB for the 288) reads 49.3 dB at 189 px, 48.0 at 200, 46.4 at 214 and 41.5 at 248 (the hero's crown, 1.03 times);
// seven-256 (18 KB, 21 KB for the 288) reads 52.4 dB at 189 px and 46.6 at 248.
// queue 407 item 18 (art lane, cross-lane change for the ui lane): on a phone held sideways at 2x or 3x (height 500 px or less) a symbol tile draws 82 to 85 CSS px (165 device px at 2x, 247 to 253 at 3x), so the 107 px estimate asked for copies 1.5 to 1.75 times the box; 85 px asks for the 192 copy at 2x (1.16 times, 43.0 to 48.6 dB at 165 px) and the 256 or 288 copy at 3x (1.0 to 1.14 times)
// queue 410 item 2 (art lane, cross-lane change for the ui lane): on a phone held sideways at 1.5x a symbol tile draws 83 CSS px (124 device px). 85 px asked for 127.5 device px, which took the 128 copy (39.9 dB for the crown); 96 px asks for the 144 copy (1.16 times, 43.8 dB at 124 px). 2x and 3x landscape take the same copies as before.
const TILE_SIZES = '(min-resolution: 1.5dppx) and (max-width: 360px) 100px, (min-resolution: 1.5dppx) and (min-width: 601px) and (max-width: 720px) and (max-height: 500px) 100px, (min-resolution: 1.75dppx) and (max-resolution: 2.49dppx) and (max-height: 500px) 106px, (min-resolution: 1.5dppx) and (min-width: 721px) and (max-resolution: 1.6dppx) and (max-height: 500px) 106px, (min-resolution: 1.5dppx) and (max-height: 500px) 96px, min(30vw, 107px)'; // queue 406 item 2: a tile held sideways at 1.5x in a window over 720 px draws 99 to 109 CSS px (1000 by 450: the sides read 96 and took the 144 copy at 149 to 152 px, under the bar), so 106 takes the 192 copy there; queue 398 item 3: a tile held sideways at 2x draws 107 CSS px (800 by 400: the 192 copies read 36.2 and 38.3 dB at 213 px), so 106 takes the 288 copy there; 1.5x and 2.5x and up are unchanged
// queue 393 item 2 (art lane, cross-lane change for the ui lane): the centre diamond of the slot and Gem Rush 3D tiles draws 124 CSS px (`.art-slots .sym.sym3d.c`), not the
// tile's 107. At 412 by 915, 2.625 dppx, the 107 sizes took the 288 copy for 333 device px (0.86 times, an upscale: diamond-288 at 337 px read 36.4 dB). The centre takes the
// tile's copies (136 at 1x, 192 at 1.25x, 224 at 1.4 to 1.55x, 288 or 384 above) and never the 512 hero copy, so it reads the same copies as a tile at its own size.
const CENTRE_SIZES = '(min-resolution: 1.2dppx) and (max-resolution: 1.4dppx) and (max-height: 500px) 96px, (min-resolution: 1.5dppx) and (max-resolution: 2.49dppx) and (max-height: 500px) 106px, (min-resolution: 1.5dppx) and (max-height: 500px) 96px, 124px'; // queue 398 item 3 (art lane, cross-lane change for the ui lane): at 667 by 375 and 2x the centre draws 106 CSS px (212 device px) and 96 took the 192 copy (35.7 dB); 106 takes the 288 copy there. queue 409 item 1, queue 410 item 5 (art lane, cross-lane change for the ui lane): a centre on a phone held sideways at 1.5x and up draws 127 to 129 device px; 96 CSS px takes the 192 copy (48.8 to 49.0 dB), where 85 took the 136 copy (39.4 to 40.2 dB). Queue 411 item 3: at 1.25 sideways the centre draws 108 device px, and 124 took the 192 copy at 1.78 times; 96 CSS px takes the 136 copy at 1.26 times
const tileSized = (s) => s === TILE_SIZES || s === CENTRE_SIZES;
// queue 378 item 2 (art lane, cross-lane change for the ui lane): the crown has no 192 candidate in its srcset (046e7984: at 1920 by 1080, 1.75x, the browser took
// the 192 copy for a 107 CSS px sizes and drew it at 116, 37.4 dB). At 1.25x the 256 copy drew 1.77 to 1.92 times its device px on the tiles, so the 192 copy is a
// `picture` source for 1.2 to 1.6 dppx and screens 360 px and wider, on the tiles only (on a 320 px phone the tile is 120 device px and the 192 would be 1.6 times). 1.75x keeps the 256.
// The flat hero has exact `sizes` (queue 381 item 2), so it takes the 192 copy from its own srcset and needs no picture source.
// queue 573 item 55 (art lane, cross-lane change for the ui lane): the centre sprites of the Gem Rush and Vault Rush tiles (the diamond, 124 CSS px, and the crown, 116) asked their exact size in `sizes`, so
// at the top of each srcset rung the copy was 0 to 10 percent above the drawn size and read 36 to 41 dB (the crown at 406 of 2001 densities from 1.00 to 3.00, the diamond at 137). These bands, from
// tools/assets/lobby-centre-bands.py, name the copy for each density that read under 41 dB, on windows 340 px wide and up and 501 px high and up; everywhere else the old pick stands.
// lobby centre bands: generated by tools/assets/lobby-centre-bands.py (art queue 573 item 55), do not edit by hand
// [min density, max density, file] for each tile centre on a window 340 px wide and up and 501 px high and up (`bandSources` adds the condition), and [.., class] for the flat hero's gems (class L or S) and for a phone held sideways (class H, a window 692 to 840 px wide and up to 500 px high, or M, 660 to 672 px wide: complete tables); see BAND_W; the first band that matches the density is taken
const CENTRE_BANDS = {
  'crown/c': [[1.0043, 1.1035, 'crown-143'], [1.1594, 1.2371, 'crown-160'], [1.4267, 1.6509, 'crown-220'], [1.9439, 1.9526, 'crown'], [1.9698, 1.9957, 'crown'], [2.1508, 2.1595, 'crown'], [2.1853, 2.2026, 'crown'], [1.0, 1.2629, 'crown-160', 'H'], [1.2629, 1.5043, 'crown-192', 'H'], [1.5043, 1.9181, 'crown-234', 'H'], [1.9181, 2.4181, 'crown-288', 'H'], [2.4181, 2.8749, 'crown-336', 'H'], [2.8749, 3.0, 'crown', 'H'], [1.0, 1.104, 'crown-126', 'M'], [1.104, 1.4376, 'crown-160', 'M'], [1.4376, 1.7124, 'crown-192', 'M'], [1.7124, 2.1835, 'crown-234', 'M'], [2.1835, 2.7526, 'crown-288', 'M'], [2.7526, 3.0, 'crown-336', 'M'], [1.0, 1.2629, 'crown-160', 'N'], [1.2629, 1.5043, 'crown-192', 'N'], [1.5043, 1.9181, 'crown-234', 'N'], [1.9181, 2.4181, 'crown-288', 'N'], [2.4181, 2.8749, 'crown-336', 'N'], [2.8749, 3.0, 'crown', 'N']],
  'diamond/c': [[1.004, 1.0928, 'diamond-160'], [1.1999, 1.3001, 'diamond-195'], [1.4314, 1.5444, 'diamond-220'], [2.2459, 2.2541, 'diamond'], [2.2701, 2.2944, 'diamond'], [2.3024, 2.3186, 'diamond'], [1.0, 1.1445, 'diamond-160', 'H'], [1.1445, 1.4257, 'diamond-195', 'H'], [1.4257, 1.6586, 'diamond-222', 'H'], [1.6586, 2.5421, 'diamond-320', 'H'], [2.5421, 3.0, 'diamond', 'H'], [1.0, 1.261, 'diamond-144', 'M'], [1.261, 1.5456, 'diamond-176', 'M'], [1.5456, 1.9872, 'diamond-220', 'M'], [1.9872, 2.0264, 'diamond-222', 'M'], [2.0264, 3.0, 'diamond-320', 'M'], [1.0, 1.1445, 'diamond-160', 'N'], [1.1445, 1.4257, 'diamond-195', 'N'], [1.4257, 1.6586, 'diamond-222', 'N'], [1.6586, 2.5421, 'diamond-320', 'N'], [2.5421, 3.0, 'diamond', 'N']],
  'crown/l': [[1.1467, 1.1963, 'crown-122'], [1.0, 1.2228, 'crown-126', 'H'], [1.2228, 1.5923, 'crown-160', 'H'], [1.5923, 1.8967, 'crown-192', 'H'], [1.8967, 2.4184, 'crown-234', 'H'], [2.4184, 3.0, 'crown-288', 'H']],
  'diamond/g1': [[1.1766, 1.2801, 'diamond-220', 'L'], [1.49, 1.5, 'diamond', 'L'], [1.8499, 1.9201, 'diamond', 'L'], [1.2552, 1.3601, 'diamond-160', 'S'], [1.8385, 1.9201, 'diamond-206', 'S']],
  'crown/g2': [[0.9999, 1.0848, 'crown-143', 'L'], [1.1313, 1.2204, 'crown-160', 'L'], [1.394, 1.6272, 'crown-220', 'L'], [1.9025, 1.9662, 'crown', 'L'], [2.1059, 2.1314, 'crown', 'L'], [2.1398, 2.1695, 'crown', 'L'], [1.2743, 1.4884, 'crown-143', 'S'], [1.628, 1.6745, 'crown-154', 'S'], [2.006, 2.0233, 'crown-180', 'S'], [2.0792, 2.0931, 'crown-192', 'S'], [2.1646, 2.2326, 'crown-220', 'S']],
  'coin/g3': [[1.1682, 1.2308, 'coin-144', 'L'], [1.3221, 1.3847, 'coin-192', 'L'], [1.7932, 1.8462, 'coin-288', 'L'], [1.4464, 1.4546, 'coin-144', 'S']],
  'star/c': [[1.0, 1.1606, 'star-144', 'H'], [1.1606, 1.5461, 'star-192', 'H'], [1.5461, 2.3172, 'star-288', 'H'], [2.3172, 3.0, 'star', 'H'], [1.0, 1.418, 'star-144', 'M'], [1.418, 1.8891, 'star-192', 'M'], [1.8891, 2.8312, 'star-288', 'M'], [2.8312, 3.0, 'star', 'M'], [1.0, 1.1606, 'star-144', 'N'], [1.1606, 1.5461, 'star-192', 'N'], [1.5461, 2.3172, 'star-288', 'N'], [2.3172, 3.0, 'star', 'N']],
};
// end of lobby centre bands
// queue 573 item 80 (art lane, cross-lane change for the ui lane): the flat hero's gems take bands for the window's class, the large (150, 118, 104 and 92 CSS px: up to 496 px wide, and 732 to 869) or the small (96, 82, 84 and 72: 497 to 731, and 870 up)
// queue 573 item 91 (art lane, cross-lane change for the ui lane): a phone held sideways draws the tile centres and sides at the upright phone's boxes from 692 to 840 px wide (centre 124, Vault crown 116, sides 92; class H) and at 100 to 102 px from 660 to 672 (class M), where the sideways `sizes` clauses ask 86 to 101 px: those windows take a complete table of bands for the centre diamond, the star centre, the Vault crown and the side crown
const BAND_W = { L: ['(max-width: 496px)', '(min-width: 732px) and (max-width: 869px)'], S: ['(min-width: 497px) and (max-width: 731px)', '(min-width: 870px)'], H: ['(min-width: 692px) and (max-width: 840px) and (max-height: 500px)'], M: ['(min-width: 660px) and (max-width: 672px) and (max-height: 500px)'], N: ['(min-width: 673px) and (max-width: 691px) and (max-height: 500px)'] };
const bandSources = (n, cls) => (CENTRE_BANDS[n + '/' + cls] || []).map(([lo, hi, f, k]) => h('source', { media: (k ? BAND_W[k] : ['(min-width: 340px) and (min-height: 501px)']).map((w) => `(min-resolution: ${lo}dppx) and (max-resolution: ${hi}dppx) and ${w}`).join(', '), srcset: `assets/symbols-3d/webp/${f}.webp` }));
const withBands = (n, cls, el) => { const src = bandSources(n, cls); return src.length ? h('picture', { style: 'display: contents' }, ...src, el) : el; };
const sharpImg = (n, cls, sizes) => h('img', { class: 'sym sym3d ' + cls, src: `assets/symbols-3d/webp/${n}-128.webp`, srcset: `${s96(n)}assets/symbols-3d/webp/${n}-128.webp 128w, assets/symbols-3d/webp/${n}-144.webp 144w, ${n === 'crown' ? 'assets/symbols-3d/webp/crown-174.webp 174w, assets/symbols-3d/webp/crown-180.webp 180w, ' : ''}assets/symbols-3d/webp/${n}-192.webp 192w,${n === 'crown' ? 'assets/symbols-3d/webp/crown-232.webp 232w, assets/symbols-3d/webp/crown-256.webp 256w, ' : ''}${n === 'crown' ? '' : `assets/symbols-3d/webp/${n}-288.webp 288w, `}assets/symbols-3d/webp/${n}.webp 384w`, sizes, alt: '', loading: 'lazy', draggable: 'false' });
const sym3 = (n, cls = '', sizes = TILE_SIZES) => SHARP_AT_1X.has(n)
  ? ((n === 'crown' || n === 'coin') && sizes === TILE_SIZES ? h('picture', { style: 'display: contents' }, ...bandSources(n, cls), n === 'crown' ? h('source', { media: '(min-resolution: 1.2dppx) and (max-resolution: 1.6dppx) and (min-width: 360px) and (min-height: 501px)', srcset: 'assets/symbols-3d/webp/crown-174.webp 174w, assets/symbols-3d/webp/crown-192.webp 192w' }) : null, h('source', { media: '(min-resolution: 1.7dppx) and (max-resolution: 1.8dppx) and (min-width: 1600px) and (min-height: 901px)', srcset: `assets/symbols-3d/webp/${n === 'crown' ? 'crown-224' : 'coin-288'}.webp` }), sharpImg(n, cls, sizes)) : withBands(n, cls, sharpImg(n, cls, sizes)))
  : n === 'diamond' // queue 359 item 2 (art lane, cross-lane change for the ui lane): the tile and the flat hero draw the diamond on 1x screens at 100 to 150 px, where its
    // 288 copy is 1.9 to 2.9 times. The tile takes the 136 px copy (46.9 to 39.3 dB at 100 to 130 px) and the hero the 192 px copy (46.8 dB at 150 px), on 1dppx screens only, as the
    // source of a `picture`; the tile's 192 copy is also offered at 1.25x (48.4 dB at 134 px, 43.7 at 163). 7e109131 keeps the 192 copy out of the srcset (36.6 dB at 193 device px, 150 percent),
    // and the media rules keep it off 1.5x and 2x.
    ? h('picture', { style: 'display: contents' }, ...bandSources(n, cls),
      // queue 417 item 1 (art lane, cross-lane change for the ui lane): the centre on a phone held sideways at 1x draws 86 device px, and the 144 copy drew it at 1.68 times (49.7 dB); the 128 copy reads 47.8 dB there at 1.49 times. Only the sideways view takes it: the 1x centre at 1920 by 1080 draws 130 px, where the 128 copy reads 36.6 dB
      sizes === CENTRE_SIZES ? h('source', { media: '(max-resolution: 1dppx) and (max-height: 500px)', srcset: 'assets/symbols-3d/webp/diamond-128.webp' }) : null,
      h('source', { media: '(max-resolution: 1dppx)', srcset: tileSized(sizes) ? 'assets/symbols-3d/webp/diamond-144.webp' : 'assets/symbols-3d/webp/diamond-136.webp 136w, assets/symbols-3d/webp/diamond-192.webp 192w', ...(tileSized(sizes) ? {} : { sizes }) }),
      // queue 427 item 1 (art lane, cross-lane change for the ui lane): the centre on a phone held sideways at 1.34 (667 by 375) draws 139 device px, and the 136 copy the sizes gave it read 38.4 dB there, under the bar. The 144 copy is 1.04 times that box; at 844 by 390 it is 115 px. Only density 1.3 to 1.44 on windows up to 500 px high takes it.
      sizes === CENTRE_SIZES ? h('source', { media: '(min-resolution: 1.3dppx) and (max-resolution: 1.44dppx) and (min-width: 601px) and (max-width: 720px) and (max-height: 500px)', srcset: 'assets/symbols-3d/webp/diamond-192.webp' }) : null,
      sizes === CENTRE_SIZES ? h('source', { media: '(min-resolution: 1.25dppx) and (max-resolution: 1.29dppx) and (min-width: 601px) and (max-width: 720px) and (max-height: 500px)', srcset: 'assets/symbols-3d/webp/diamond-192.webp' }) : null,
      sizes === CENTRE_SIZES ? h('source', { media: '(min-resolution: 1.3dppx) and (max-resolution: 1.44dppx) and (max-height: 500px)', srcset: 'assets/symbols-3d/webp/diamond-144.webp' }) : null,
      // queue 427 item 1 (art lane, cross-lane change for the ui lane): at 1.5 sideways (844 by 390) the centre draws 125 device px, and the 192 copy the 96 CSS px sizes gave it (no 144 in this srcset) drew it at 1.54 times. The 144 copy is 1.15 times that box. Only windows wider than 720 px take it: at 667 by 375 the centre draws 156 px and the 144 copy reads 35.3 dB there, so that view keeps the 192 copy.
      sizes === CENTRE_SIZES ? h('source', { media: '(min-resolution: 1.45dppx) and (max-resolution: 1.6dppx) and (min-width: 721px) and (max-height: 500px)', srcset: 'assets/symbols-3d/webp/diamond-288.webp' }) : null,
      // queue 411 item 3 (art lane, cross-lane change for the ui lane): the centre on a phone held sideways at 1.25 drew the 192 copy at 1.78 times (108 device px); this source is for the tile only there, so the centre's srcset takes the 136 copy for its 96 CSS px sizes
      // queue 415 item 1 (art lane, cross-lane change for the ui lane): an upright phone 360 px wide or less at 1.25 draws the centre at 98 CSS px (123 device px), and the 136 copy reads 41.2 there and the 192 is 1.57 times; the 144 copy reads 43.6 dB at 123 px and 44.0 at 120, so it takes that density
      sizes === CENTRE_SIZES ? h('source', { media: '(min-resolution: 1.2dppx) and (max-resolution: 1.3dppx) and (max-width: 360px) and (min-height: 501px)', srcset: 'assets/symbols-3d/webp/diamond-144.webp' }) : null,
      tileSized(sizes) ? h('source', { media: sizes === CENTRE_SIZES ? '(min-resolution: 1.2dppx) and (max-resolution: 1.3dppx) and (min-height: 501px)' : '(min-resolution: 1.2dppx) and (max-resolution: 1.3dppx)', srcset: 'assets/symbols-3d/webp/diamond-192.webp' }) : null,
      // queue 390 item 2 (art lane, cross-lane change for the ui lane): at 150% the tile draws 184 to 191 device px, where the 288 copy took 1.5 times; the 224 copy is 1.17 to 1.22 times and 45 dB or more there
      // queue 416 item 1 (art lane, cross-lane change for the ui lane): an upright phone 360 px wide or less at 1.5 draws the centre at 148 device px, and the 224 copy drew it at 1.52 times (50.8 dB); the 192 copy reads 46.5 dB at 148 px and weighs 15.9 KB against 19.5, so it takes that density
      sizes === CENTRE_SIZES ? h('source', { media: '(min-resolution: 1.4dppx) and (max-resolution: 1.55dppx) and (max-width: 360px) and (min-height: 501px)', srcset: 'assets/symbols-3d/webp/diamond-192.webp' }) : null,
      tileSized(sizes) ? h('source', { media: sizes === CENTRE_SIZES ? '(min-resolution: 1.4dppx) and (max-resolution: 1.55dppx) and (min-height: 501px)' : '(min-resolution: 1.4dppx) and (max-resolution: 1.55dppx)', srcset: 'assets/symbols-3d/webp/diamond-224.webp' }) : null,
      tileSized(sizes) ? null : h('source', { media: '(min-resolution: 2.5dppx) and (max-resolution: 2.99dppx)', srcset: 'assets/symbols-3d/webp/diamond-512.webp' }),  // the hero's 2.5x copy (queue 368; queue 391 item 1 bounds it below 3x: at 3x the hero draws 461 px and the 512 copy read 36.2 dB, so 3x takes the 384 master): the tiles never need more than 384
      h('img', { class: 'sym sym3d ' + cls, src: 'assets/symbols-3d/webp/diamond.webp', srcset: `${sizes === TILE_SIZES ? '' :'assets/symbols-3d/webp/diamond-136.webp 136w, assets/symbols-3d/webp/diamond-192.webp 192w, '}assets/symbols-3d/webp/diamond-288.webp 288w, assets/symbols-3d/webp/diamond.webp 384w`, sizes, alt: '', loading: 'lazy', draggable: 'false' }))
    : withBands(n, cls, h('img', { class: 'sym sym3d ' + cls, src: `assets/symbols-3d/webp/${n}.webp`, srcset: `${s96(n)}${n === 'seven' || n === 'star' ? `assets/symbols-3d/webp/${n}-128.webp 128w, ` : ''}assets/symbols-3d/webp/${n}-144.webp 144w, assets/symbols-3d/webp/${n}-192.webp 192w, ${n === 'seven' ? 'assets/symbols-3d/webp/seven-256.webp 256w, ' : ''}assets/symbols-3d/webp/${n}-288.webp 288w, assets/symbols-3d/webp/${n}.webp 384w`, sizes, alt: '', loading: 'lazy', draggable: 'false' }));
// The flat hero's sprite gems are the fallback for a device that does not run the 3D hero. A device that will (WebGL and enough memory) hides
// them once the 3D hero starts (scene.css, `.hero-card.has3d .hero-gems`), so it does not download them at all (art lane, round 186, item JK:
// the four 288 px copies were fetched on every lobby load and never drawn). If the 3D hero fails, the gems are built then.
const threeDPlanned = () => webglAvailable() && canAffordHero3D();
// The fallback gems keep the 130 px sizes they had: the first is 150 CSS px wide, so a 192 px copy at 320 px would be soft on it (art lane, round 249, item JG2).
// ninety-seventh queue, item 1 (art lane, cross-lane for the ui lane): the flat hero gems are drawn at their own widths (124, 108 and 93 CSS px
// at 390 by 844, 1x, with WebGL off), so each takes its own sizes: the crown 128 px copy (1.03 times), the coin 144 px copy (1.33), the gold 7 96 px (1.03).
// thirtieth queue, item 1 (art lane, 2026-12-03): on a 1x phone at 320 to 360 wide the diamond draws 155 device px (its CSS width is 150 px), and the
// 130 px hint sent it to the 144 copy, 35.1 dB there, upscaled. The 1x narrow-phone hint is 156 px, which sends it to 192 (45.5 dB at 155 px).
// Other screens keep the 130 px hint, so the 2x copy does not grow.
// thirty-third queue, item 2 (art lane, 2026-12-03): the hero diamond is drawn at 155 to 158 CSS px on every phone width (its CSS width is 150 px),
// so a 2x phone draws 315 device px, and the 288 copy there reads 37.8 dB (upscaled; the bar is 39). The 2x phone hint (158 px) sends it to the
// 384 master. The 1x narrow-phone hint (156 px) sends a 1x phone to 192 (45.5 dB at 155 px). Wider screens keep the 130 px hint.
// queue 381 item 2 (art lane, cross-lane change for the ui lane): the flat hero's gems draw 150, 118, 104 and 92 CSS px on phones up to 500 px wide and on tablets from 731 to 870 px,
// and 96, 82, 84 and 72 px from 520 to 730 px and from 880 px up (`q381-hero-sizes`, WebGL off, 1.25x). The old sizes (130, 124, 108 and 93 px) overstated the desktop draws by 1.3 to 1.5 times,
// so the crown took its 192 copy at 1.82 times on 1.25x desktops. The phone values are unchanged; the desktop fallback is the drawn width.
const heroGems = () => [sym3('diamond', 'g1', '(min-resolution: 1.5dppx) and (max-width: 496px) 158px, (max-resolution: 1.49dppx) and (max-width: 496px) 156px, (min-width: 732px) and (max-width: 869px) 150px, 100px'), sym3('crown', 'g2', '(max-width: 496px) and (max-resolution: 1.2dppx) 129px, (max-width: 496px) 118px, (min-width: 732px) and (max-width: 869px) 118px, 86px'), sym3('coin', 'g3', '(max-width: 496px) 104px, (min-width: 732px) and (max-width: 869px) 104px, 88px'), sym3('seven', 'g4', '(max-width: 496px) 92px, (min-width: 732px) and (max-width: 869px) 92px, 74px')];
// the cards in the hero art are decoration: hidden from screen readers, and exempt from the contrast audit like any art
const miniCard = (r, suit, red) => h('div', { class: 'mini-card' + (red ? ' red' : ''), 'aria-hidden': 'true' }, h('span', { text: r }), h('span', { class: 'ms', text: suit }));
const BADGE = { girls: 'NEW', gemhd: 'HD', dragontiger: 'NEW', chuckaluck: 'NEW', horses: 'NEW', baccarat: 'NEW', gemstack: 'FREE PLAY', coinpusher: 'FREE PLAY', gembreaker: 'FREE PLAY', pachinko: 'FREE PLAY', gemswap: 'FREE PLAY', penalty: 'FREE PLAY', lottery: 'FREE PLAY', marbles: 'FREE PLAY', bingo: 'FREE PLAY', craps: 'NEW', threecard: 'NEW', pride: 'SIN', greed: 'SIN', wrath: 'SIN', envy: 'SIN', sloth: 'SIN', gluttony: 'SIN', lust: 'SIN', gem3d: '3D', slots: 'POPULAR', vaultrush: 'HOLD & WIN', blackjack: 'CLASSIC', roulette: 'CLASSIC', dice: 'NEW', crash: 'NEW', boostdice: 'BOOSTED', slotsboost: 'BOOSTED', vaultboost: 'BOOSTED', coinflip: 'BOOSTED', wheel: 'BOOSTED', hilo: 'CLASSIC', scratch: 'NEW', plinko: 'NEW', mines: 'NEW', keno: 'NEW', fivecard: 'NEW', pickbox: 'NEW', triple: 'NEW', pickboxboost: 'BOOSTED', twodice: 'NEW', lucky5: 'NEW', tripleboost: 'BOOSTED', reddog: 'NEW', reddogboost: 'BOOSTED', sixsymbols: 'NEW', sixsymbolsboost: 'BOOSTED', twodiceboost: 'BOOSTED', ladder: 'NEW', ladderboost: 'BOOSTED', overunder: 'NEW', overunderboost: 'BOOSTED', lucky5boost: 'BOOSTED', samecolor: 'NEW', sixcount: 'NEW', coinstreak: 'NEW', diceduel: 'NEW', pickthree: 'NEW', doubles: 'NEW', acehunt: 'NEW', suithunt: 'NEW', wildtriple: 'NEW', bellbonus: 'NEW', stardouble: 'NEW', rising: 'NEW', twin: 'NEW', tworeel: 'NEW', tworeelboost: 'BOOSTED', neighbour: 'NEW', alldiff: 'NEW', redfive: 'NEW', faces: 'NEW', redfiveboost: 'BOOSTED', whack: 'FREE PLAY', stack: 'FREE PLAY', memory: 'FREE PLAY', reaction: 'FREE PLAY', aces5: 'NEW', thirteen: 'NEW', hightotal: 'NEW', oddthree: 'NEW', samesuit: 'NEW', over14: 'NEW', lowdice: 'NEW', topcard: 'NEW', pairparity: 'NEW', oddtotal: 'NEW', luckyseven: 'NEW', twinorsuit: 'NEW', tripleheads: 'NEW', majoritycoins: 'NEW', doubleheads: 'NEW', bigdie: 'NEW', odddie: 'NEW', bothbig: 'NEW', eitherbig: 'NEW', justonebig: 'NEW', mixedcoins: 'NEW', loneone: 'NEW', anypair: 'NEW', allsame: 'NEW', doubleace: 'NEW', quadheads: 'NEW', flushthree: 'NEW', loneoneboost: 'BOOSTED', smalldoubles: 'NEW', nosix: 'NEW', dicethirteen: 'NEW', bothblack: 'NEW', pickcoin: 'NEW', pickcard: 'NEW', facepick: 'NEW', twofaces: 'NEW', threefaces: 'NEW', fourfaces: 'NEW', facepickboost: 'BOOSTED', fivefaces: 'NEW', headshigh: 'NEW', headsred: 'NEW', tailseven: 'NEW', aceorking: 'NEW', bothlow: 'NEW', bothhigh: 'NEW', sevenoreleven: 'NEW', samehalf: 'NEW', coinmatch3: 'NEW', exactlytwo: 'NEW', lowthree: 'NEW', dicerun: 'NEW', cardrun: 'NEW', acefirst: 'NEW', starpair: 'NEW', vaultkey: 'NEW', cherryscatter: 'NEW', fourdice: 'NEW', dicerunboost: 'BOOSTED', cardrunboost: 'BOOSTED', acefirstboost: 'BOOSTED', starpairboost: 'BOOSTED', lowthreeboost: 'BOOSTED', vaultkeyboost: 'BOOSTED', cherryscatterboost: 'BOOSTED', fourdiceboost: 'BOOSTED', longestrun: 'NEW', longestrunboost: 'BOOSTED', quadheadsboost: 'BOOSTED', exactlytwoboost: 'BOOSTED', coinmatch3boost: 'BOOSTED', doubleheadsboost: 'BOOSTED', tripleheadsboost: 'BOOSTED', majoritycoinsboost: 'BOOSTED', bigdieboost: 'BOOSTED', odddieboost: 'BOOSTED', bothbigboost: 'BOOSTED', smalldoublesboost: 'BOOSTED', twofacesboost: 'BOOSTED', allsameboost: 'BOOSTED', threefacesboost: 'BOOSTED', sevenorelevenboost: 'BOOSTED', samehalfboost: 'BOOSTED', fourfacesboost: 'BOOSTED', tailsevenboost: 'BOOSTED', oddtotalboost: 'BOOSTED', mixedcoinsboost: 'BOOSTED', headshighboost: 'BOOSTED' , doublesboost: 'BOOSTED', suithuntboost: 'BOOSTED', aceorkingboost: 'BOOSTED', lowdiceboost: 'BOOSTED', headsredboost: 'BOOSTED', justonebigboost: 'BOOSTED', anypairboost: 'BOOSTED', topcardboost: 'BOOSTED', fivefacesboost: 'BOOSTED', bothlowboost: 'BOOSTED', bothhighboost: 'BOOSTED', acehuntboost: 'BOOSTED', hightotalboost: 'BOOSTED', dicethirteenboost: 'BOOSTED', pickthreeboost: 'BOOSTED', nosixboost: 'BOOSTED', eitherbigboost: 'BOOSTED', stardoubleboost: 'BOOSTED', doublepick: 'NEW', doublepickboost: 'BOOSTED', triplepick: 'NEW', triplepickboost: 'BOOSTED', pickrank: 'NEW', pickrankboost: 'BOOSTED', picksuit: 'NEW', picksuitboost: 'BOOSTED', pickcolor: 'NEW', pickcolorboost: 'BOOSTED', rps: 'NEW', rpsboost: 'BOOSTED', plus3: 'NEW', plus3boost: 'BOOSTED', threecolor: 'NEW', threecolorboost: 'BOOSTED', firsttail: 'NEW', firsttailboost: 'BOOSTED', coinpattern: 'NEW', coinpatternboost: 'BOOSTED', walk: 'NEW', walkboost: 'BOOSTED', coinstreakboost: 'BOOSTED', pickcoinboost: 'BOOSTED', pickcardboost: 'BOOSTED', horsesboost: 'BOOSTED', neighbourboost: 'BOOSTED', doubleaceboost: 'BOOSTED', twinboost: 'BOOSTED', samesuitboost: 'BOOSTED', bothblackboost: 'BOOSTED', over14boost: 'BOOSTED', luckysevenboost: 'BOOSTED', thirteenboost: 'BOOSTED', pairparityboost: 'BOOSTED', twinorsuitboost: 'BOOSTED', samecolorboost: 'BOOSTED', oddthreeboost: 'BOOSTED', flushthreeboost: 'BOOSTED', alldiffboost: 'BOOSTED', risingboost: 'BOOSTED', diceduelboost: 'BOOSTED', sixcountboost: 'BOOSTED', facesboost: 'BOOSTED', aces5boost: 'BOOSTED', fivecardboost: 'BOOSTED', dragontigerboost: 'BOOSTED', hiloboost: 'BOOSTED', scratchboost: 'BOOSTED', plinkoboost: 'BOOSTED', kenoboost: 'BOOSTED', minesboost: 'BOOSTED', crashboost: 'BOOSTED', rouletteboost: 'BOOSTED', crapsboost: 'BOOSTED', baccaratboost: 'BOOSTED', sicboboost: 'BOOSTED', threecardboost: 'BOOSTED', repeatrollboost: 'BOOSTED', topdieboost: 'BOOSTED', blackjackboost: 'BOOSTED', diceclimbboost: 'BOOSTED', sumtotenboost: 'BOOSTED', diceraceboost: 'BOOSTED', newhighboost: 'BOOSTED' };

export const artSlots = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots art-machine' }, h('div', { class: 'art-rays' }), sym3('ruby', 'l'), sym3('diamond', 'c', CENTRE_SIZES), sym3('emerald', 'r'));
// Gem Rush's tile (art lane, 2026-11-29): the cabinet's gold ring with the crown and the diamond inside (tools/assets/gemrush-tile.py, assets/machine/tile-gem-rush.webp, 576 px, sharp at 3x)
// the Boost tile is the same picture, warmed in CSS (.art-boost, css/scene.css; art lane round-forty-nine SA)
// The tile is drawn at 154 CSS px: the 160 px copy serves 1x screens, the 384 px copy 2x and the 576 px copy 3x (art lane, round one hundred and fifty, PM and round one hundred and fifty-three, MZ)
const gemRushTile = (extra) => h('div', { 'aria-hidden': 'true', class: 'art art-slots art-machine' + extra }, h('div', { class: 'art-rays' }), h('img', { src: 'assets/machine/tile-gem-rush-192.webp', srcset: 'assets/machine/tile-gem-rush-224.webp 1.25x, assets/machine/tile-gem-rush-216.webp 1.4x, assets/machine/tile-gem-rush-224-145.webp 1.45x, assets/machine/tile-gem-rush-231.webp 1.5x, assets/machine/tile-gem-rush-308.webp 2x, assets/machine/tile-gem-rush-462.webp 3x, assets/machine/tile-gem-rush.webp 3.5x', alt: '', draggable: 'false', loading: 'lazy', style: 'position:relative;z-index:2;height:82%;width:auto;aspect-ratio:1;max-width:82%;filter:drop-shadow(0 6px 8px rgba(0,0,0,0.45));' }));
export const artGemRush = () => gemRushTile('');
export const artGemRushBoost = () => gemRushTile(' art-boost');
export const artGem3d = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots art-3d' }, h('div', { class: 'art-rays' }), sym3('crown', 'l'), sym3('diamond', 'c', CENTRE_SIZES), sym3('seven', 'r'));
// the HD tile: its own three gems (art lane, eighty-fifth queue), so it does not read as the same tile as Gem Rush 3D
export const artGem3dHd = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots art-3d' }, h('div', { class: 'art-rays' }), sym3('emerald', 'l'), sym3('star', 'c', '(min-resolution: 1.2dppx) and (max-resolution: 1.3dppx) and (max-width: 360px) and (min-height: 501px) 96px, (min-resolution: 1.2dppx) and (max-resolution: 1.4dppx) and (max-height: 500px) 85px, (min-resolution: 1.5dppx) and (max-height: 500px) 85px, 126px'), sym3('topaz', 'r'));  // the centre star draws 126 CSS px at 1366 and 1920 (not the 107 of the default), so at 1.75x it took the 192 copy at 0.87 (queue 378 item 2)
export const artVault = () => h('div', { 'aria-hidden': 'true', class: 'art art-vault' }, h('div', { class: 'art-rays' }), sym3('coin', 'l'), sym3('crown', 'c', '(min-resolution: 1.25dppx) and (max-resolution: 1.29dppx) and (max-height: 500px) 110px, (min-resolution: 1.3dppx) and (max-resolution: 1.44dppx) and (min-width: 601px) and (max-width: 720px) and (max-height: 500px) 110px, (min-resolution: 1.3dppx) and (max-resolution: 1.44dppx) and (max-height: 500px) 100px, (min-resolution: 1.45dppx) and (max-resolution: 1.6dppx) and (min-width: 721px) and (max-height: 500px) 106px, (min-resolution: 1.45dppx) and (max-resolution: 1.6dppx) and (max-height: 500px) 96px, 116px'), sym3('coin', 'r'), h('span', { class: 'bubble b1', text: '₿2.50' }), h('span', { class: 'bubble b2', text: 'MINI' }));
// the Blackjack tile's cards: the same face, with the card's 3D body (a Blender picture, tools/assets/blackjack-cards.py) behind it in css/scene.css
const miniCard3d = (r, suit, red) => h('div', { class: 'mini-card mini-3d' + (red ? ' red' : ''), 'aria-hidden': 'true' }, h('span', { text: r }), h('span', { class: 'ms', text: suit }));
export const artBlackjack = () => h('div', { 'aria-hidden': 'true', class: 'art art-bj' }, h('div', { class: 'art-rays' }), miniCard3d('A', '♠', false), miniCard3d('K', '♥', true), h('div', { class: 'mini-chips' }, h('i'), h('i'), h('i')));
// A die showing `face`: the rendered die (assets/dice/die-N.webp, made from die-N.png by the art lane, tools/assets/die.py: a gold-edged ivory die with violet pips).
// Art lane, 2026-11-29: this replaced the flat SVG die with its pips drawn in code.
// the dice are drawn at 186 to 327 device px at 3x and about 190 at 2x: the 192 px copy serves 2x, the 384 px copy 3x (round one hundred and fifty, PM).
// The 1x candidate (src) is the 128 px copy: a 1x lobby draws a die at 86 to 109 device px (art lane, round 187, item JO; tools/assets/die-128.py).
const die = (cls, face, style = '') => h('img', { class: 'die ' + cls, src: `assets/dice/die-${face}-192.webp`, srcset: `assets/dice/die-${face}-288.webp 1.5x, assets/dice/die-${face}.webp 3x`, alt: '', 'aria-hidden': 'true', draggable: 'false', loading: 'lazy', ...(style ? { style } : {}) });
export const artDice = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 5), die('r', 3));
// one die, for Dice Climb: the game rolls one six-sided die each time (art lane, 2026-11-24; the two-die tile was the wrong picture)
export const artOneDie = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice art-one' }, h('div', { class: 'art-rays' }), die('c', 4));
// balls from a bag, for Two From the Bag (art lane, 2026-11-24): the game draws two balls from six, two red and four blue; the tile shows two red and one blue
const ball = (colour, size = 64) => s('svg', { viewBox: '0 0 100 100', width: size, height: size, 'aria-hidden': 'true', style: 'filter: drop-shadow(0 8px 8px rgba(0,0,0,0.45));' },
  s('circle', { cx: 50, cy: 50, r: 44, fill: colour, stroke: '#2a1a00', 'stroke-width': 3 }),
  s('circle', { cx: 50, cy: 50, r: 19, fill: '#fff6c8' }),
  s('circle', { cx: 36, cy: 32, r: 11, fill: '#ffffff', opacity: 0.35 }));
export const artBalls = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus art-balls' }, h('div', { class: 'art-rays' }),
  h('div', { style: 'position:relative;z-index:2;display:grid;grid-template-columns:repeat(3,48px);gap:8px;margin-top:12px;' }, ['#c4281c', '#1d4fb8', '#1d4fb8', '#1d4fb8', '#c4281c', '#1d4fb8'].map((c) => ball(c, 48))));
// six balls, two red and four blue, for Two From the Bag (art lane, 2026-12-10): the copy says six balls, two red; the tile had three
// a die and a coin, for Roll and Flip (art lane, 2026-11-24): the game rolls one die and flips that many coins; the tile had two dice and no coin
// a six-sided die showing a six, for Six Again (art lane, 2026-11-24): the game's face to watch is the six, which rolls again
export const artSixDie = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice art-one' }, h('div', { class: 'art-rays' }), die('c', 6));
export const artDieCoin = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus art-diecoin' }, h('div', { class: 'art-rays' }),
  h('div', { style: 'position:relative;z-index:2;display:flex;gap:8px;align-items:center;' }, [h('div', { style: 'transform:scale(1.25)' }, die('c', 4)), sym('coin', 'c', 'transform:scale(0.8)')]));  // die and coin balanced by measured drawn area (art lane, queue 123): the die was 42% under the pair's mean
// the newest games (art lane, 2026-11-23): each tile shows its own game, not the card fan the older card games share
// four dice, for Six Count (art lane, 2026-11-24): the tile had two dice for a four-dice game
export const artFourDice = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice art-four' }, h('div', { class: 'art-rays' }), h('div', { class: 'die-row' }, [[1, 6], [2, 6], [3, 6], [4, 6]].map(([n, f]) => die('x' + n, f))));
// Repeat Roll: two dice that show the same face, a repeat (art lane, queue 573 item 168)
export const artRepeatRoll = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 5), die('r', 5)); // a double five: the same face twice (art lane, queue 573 item 170)
// Six Count: four dice, three of them sixes, so the count is three (art lane, queue 573 item 168); Four Dice Hands keeps four sixes, its top hand
export const artSixCount = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice art-four' }, h('div', { class: 'art-rays' }), h('div', { class: 'die-row' }, [[1, 6], [2, 6], [3, 2], [4, 6]].map(([n, f]) => die('x' + n, f))));
// three dice that sum to ten (4 + 3 + 3), for Sum to Ten and its Boost (art lane, queue 573 item 166): the tile shared Dice Climb's single die
export const artSumToTen = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice art-three' }, h('div', { class: 'art-rays' }), die('l', 4), die('c', 3), die('r', 3));
export const artThreeDice = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice art-three' }, h('div', { class: 'art-rays' }), die('l', 2), die('c', 5), die('r', 4));
export const artSuitPair = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('K', '♥', true), miniCard('2', '♥', true));
export const artColourPair = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('K', '♠', false), miniCard('2', '♣', false));
// the games lane's entries use the American spelling (main.js: art: lobby.artColorPair); same picture (section 116 fix)
export const artColorPair = artColourPair;
export const artRPS = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), h('div', { class: 'rps-row' }, ['✊', '✋', '✌️'].map((e) => h('span', { class: 'rps-hand', 'aria-hidden': 'true', text: e }))));
export const artCrash = () => h('div', { 'aria-hidden': 'true', class: 'art art-crash' }, h('div', { class: 'art-rays' }), s('svg', { class: 'crash-art', viewBox: '0 0 120 90', 'aria-hidden': 'true' }, s('path', { d: 'M4 84 C40 80 60 70 74 44 S100 10 116 6', fill: 'none', stroke: '#ffe28a', 'stroke-width': 4, 'stroke-linecap': 'round' })), h('span', { class: 'bubble b2 crash-x', text: '×3.42' }));
export const artBoostDice = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), die('l', 6), die('r', 4));
export const artCoinFlip = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'c'));
export const artWheel = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), s('svg', { class: 'wheel-art', viewBox: '0 0 100 100', 'aria-hidden': 'true' }, s('path', { d: 'M50 50 L50 6 A44 44 0 0 1 88 28 Z', fill: '#1fa874' }), s('path', { d: 'M50 50 L88 28 A44 44 0 0 1 88 72 Z', fill: '#7b3fe4' }), s('path', { d: 'M50 50 L88 72 A44 44 0 0 1 50 94 Z', fill: '#f0a516' }), s('path', { d: 'M50 50 L50 94 A44 44 0 0 1 12 72 Z', fill: '#2a1648' }), s('path', { d: 'M50 50 L12 72 A44 44 0 0 1 50 6 Z', fill: '#ff4fa3' }), s('circle', { cx: 50, cy: 50, r: 7, fill: '#d9b25a' })));
export const artHilo = () => h('div', { 'aria-hidden': 'true', class: 'art art-hilo' }, h('div', { class: 'art-rays' }), h('div', { class: 'hl-card tile-card c1' }, h('span', { class: 'hl-r', text: 'Q' }), h('span', { class: 'hl-s', text: '♥' })), h('div', { class: 'hl-card tile-card c2' }, h('span', { class: 'hl-r', text: '7' }), h('span', { class: 'hl-s', text: '♠' })));
export const artScratch = () => h('div', { 'aria-hidden': 'true', class: 'art art-scratch' }, h('div', { class: 'art-rays' }), h('div', { class: 'sc-tile' }, sym('star', ''), sym('bell', ''), sym('seven', ''), sym('diamond', ''), sym('crown', ''), sym('coin', '')));
export const artPlinko = () => h('div', { 'aria-hidden': 'true', class: 'art art-plinko' }, h('div', { class: 'art-rays' }), h('div', { class: 'pl-tile' }, s('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, [0, 1, 2].flatMap((r) => Array.from({ length: r + 2 }, (_, c) => s('circle', { cx: 50 + (c - (r + 1) / 2) * 18, cy: 18 + r * 16, r: 3.2, fill: '#ffe28a' })))), sym('coin', 'c')));
export const artMines = () => h('div', { 'aria-hidden': 'true', class: 'art art-mines' }, h('div', { class: 'art-rays' }), h('div', { class: 'mn-tile' }, Array.from({ length: 25 }, (_, i) => h('span', { class: 'mn-t' + ([0, 2, 8, 11, 17, 23].includes(i) ? ' gem' : [4, 15].includes(i) ? ' bomb' : '') }))));
export const artKeno = () => h('div', { 'aria-hidden': 'true', class: 'art art-keno' }, h('div', { class: 'art-rays' }), h('div', { class: 'kn-tile' }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => h('span', { class: 'kn-t' + (n % 4 === 0 ? ' on' : '') }))));
// The seven sin tiles: the sin's own symbol large, with a star and a halo on either side, on that sin's colours.
const SIN_TILE = {
  pride: ['#4a3a9a', '#1c1446', 'pride'],
  greed: ['#2a8a5a', '#0c3a24', 'greed'],
  wrath: ['#c0461a', '#4a0e0a', 'wrath'],
  envy: ['#5a9a3a', '#1f4016', 'envy'],
  sloth: ['#3e8a8a', '#163a3c', 'sloth'],
  gluttony: ['#9a4a7a', '#3c1632', 'gluttony'],
  lust: ['#b8265a', '#4a0c24', 'lust'],
};
export const artSin = (id) => () => {
  const [a, b, file] = SIN_TILE[id];
  const sinImg = (n, cls) => h('img', { class: 'sym ' + cls, src: `assets/sins/${n}.svg`, alt: '', draggable: 'false' });
  return h('div', { 'aria-hidden': 'true', class: 'art art-sin sin-' + id, style: `--sin-a:${a};--sin-b:${b}` }, h('div', { class: 'art-rays' }), sinImg('star', 'sin-side l'), sinImg(file, 'sin-main'), sinImg('halo', 'sin-side r'));
};
export const artGirls = () => {
  const gImg = (n, cls) => h('img', { class: 'sym ' + cls, src: `assets/girls/${n}.svg`, alt: '', draggable: 'false' });
  return h('div', { 'aria-hidden': 'true', class: 'art art-girls' }, h('div', { class: 'art-rays' }), gImg('mage', 'girl-side l'), gImg('queen', 'girl-main'), gImg('painter', 'girl-side r'));
};
export const artDragonTiger = () => h('div', { 'aria-hidden': 'true', class: 'art art-dragontiger' }, h('div', { class: 'art-rays' }), h('div', { class: 'dt-tile' }, h('div', { class: 'dt-mini red tilt-l', text: 'Q' }), h('div', { class: 'dt-mini tilt-r', text: 'K' })));
export const artChuck = () => h('div', { 'aria-hidden': 'true', class: 'art art-chuck' }, h('div', { class: 'art-rays' }), h('div', { class: 'ck-tile' }, h('div', { class: 'ck-mini tilt-l', text: '⚄' }), h('div', { class: 'ck-mini', text: '⚂' }), h('div', { class: 'ck-mini tilt-r', text: '⚅' })));
export const artHorses = () => h('div', { 'aria-hidden': 'true', class: 'art art-horses' }, h('div', { class: 'art-rays' }), h('div', { class: 'hr-tile' }, ['#ff5d6c', '#ffd24a', '#22d283', '#7be8ff', '#b07aff', '#ff9ac8'].map((c) => h('span', { style: `background:${c};margin-left:${Math.floor(Math.random() * 40)}px` }))));
export const artBaccarat = () => h('div', { 'aria-hidden': 'true', class: 'art art-baccarat' }, h('div', { class: 'art-rays' }), h('div', { class: 'bac-tile' }, h('div', { class: 'bac-mini tilt-l', text: '9' }), h('div', { class: 'bac-mini red tilt-r', text: '8' })));
export const artGemStack = () => h('div', { 'aria-hidden': 'true', class: 'art art-gemstack' }, h('div', { class: 'art-rays' }), h('div', { class: 'gs-mini' }, h('span'), h('span'), h('span')));
export const artCoinPusher = () => h('div', { 'aria-hidden': 'true', class: 'art art-coinpusher' }, h('div', { class: 'art-rays' }), h('div', { class: 'cp-shelf' }, h('span'), h('span'), h('span'), h('i')));
const crapsDie = (cls, face) => {
  const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  return h('div', { class: 'cr-die ' + cls }, Array.from({ length: 9 }, (_, i) => h('i', { class: PIPS[face].includes(i + 1) ? 'on' : '' })));
};
export const artCraps = () => h('div', { 'aria-hidden': 'true', class: 'art art-craps' }, h('div', { class: 'art-rays' }), h('div', { class: 'cr-dice' }, crapsDie('l', 5), crapsDie('r', 3)));
export const artGemBreaker = () => h('div', { 'aria-hidden': 'true', class: 'art art-breaker' }, h('div', { class: 'art-rays' }), h('div', { class: 'gb-wall' }, ['#ff5d6c', '#ffd24a', '#22d283'].flatMap((c, r) => [0, 1, 2, 3].map((k) => h('span', { style: `background:${c};opacity:${k === 1 && r === 1 ? 0.2 : 1}` })))), h('i', { class: 'gb-ball' }), h('b', { class: 'gb-paddle' }));
export const artThreeCard = () => h('div', { 'aria-hidden': 'true', class: 'art art-threecard' }, h('div', { class: 'art-rays' }), h('div', { class: 'tc-tile' }, h('div', { class: 'tc-mini back tilt-l', text: '♣' }), h('div', { class: 'tc-mini red', text: 'Q' }), h('div', { class: 'tc-mini tilt-r', text: 'K' })));
const pkRow = (n) => h('div', { class: 'pk-row' }, Array.from({ length: n }, () => h('span')));
export const artPachinko = () => h('div', { 'aria-hidden': 'true', class: 'art art-pachinko' }, h('div', { class: 'art-rays' }), h('div', { class: 'pk-board' }, pkRow(4), pkRow(3), pkRow(4)), h('i', { class: 'pk-ball' }));
// Sic Bo: three dice, drawn with the lobby's die helper (the craps dice below were styled only on the Craps route, so this tile was blank)
export const artSicBo = () => h('div', { 'aria-hidden': 'true', class: 'art art-sicbo art-dice art-three' }, h('div', { class: 'art-rays' }), die('l', 2), die('c', 5), die('r', 4));
export const artGemSwap = () => h('div', { 'aria-hidden': 'true', class: 'art art-gemswap' }, h('div', { class: 'art-rays' }), h('div', { class: 'gw-mini' }, ['cherry', 'diamond', 'bell', 'lemon', 'diamond', 'grape', 'bell', 'cherry', 'lemon'].map((g, i) => h('img', { src: `assets/symbols/${g}.svg`, alt: '', class: i % 4 === 3 ? 'dim' : '' }))));
export const artPenalty = () => h('div', { 'aria-hidden': 'true', class: 'art art-penalty' }, h('div', { class: 'art-rays' }), h('div', { class: 'pn-goal' }), h('i', { class: 'pn-ball' }));
export const artLottery = () => h('div', { 'aria-hidden': 'true', class: 'art art-lottery' }, h('div', { class: 'art-rays' }), h('div', { class: 'lt-tile' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('span', { class: [2, 5, 8].includes(n) ? 'on' : '' }))), h('div', { class: 'lt-balls' }, h('i'), h('i'), h('i')));
export const artMarbles = () => h('div', { 'aria-hidden': 'true', class: 'art art-marbles' }, h('div', { class: 'art-rays' }), h('div', { class: 'mr-ramps' }, h('i', { class: 'mr-ramp' }), h('i', { class: 'mr-ramp' }), h('i', { class: 'mr-ramp' }), h('b', { class: 'mr-m' })));
export const artBingo = () => h('div', { 'aria-hidden': 'true', class: 'art art-bingo' }, h('div', { class: 'art-rays' }), h('div', { class: 'bo-card' }, [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => h('span', { class: [0, 4, 8].includes(i) ? 'on' : '' }))), h('i', { class: 'bo-ball' }));
// an ace turned up beside two face-down cards, for Ace First and its Boost (art lane, queue 573 item 167): the game turns cards until the first ace; the tile shared Let It Ride, Card Run and 21 Plus Three's three face-up cards
export const artAceFirst = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('A', '♠', false), h('div', { class: 'mini-card back', 'aria-hidden': 'true' }), h('div', { class: 'mini-card back', 'aria-hidden': 'true' }));
export const artFiveCard = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('A', '♠', false), miniCard('K', '♥', true), miniCard('Q', '♦', true));
// Let It Ride: a pair of jacks and a low card, the hand you ride on (art lane, queue 573 item 169); Card Run keeps A, K, Q, a run
export const artLetItRide = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('J', '♠', false), miniCard('J', '♦', true), miniCard('4', '♣', false));
// 21 Plus Three: three sevens, which add to 21 and are the side bet's three of a kind (art lane, queue 573 item 169)
export const artPlusThree = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('7', '♥', true), miniCard('7', '♠', false), miniCard('7', '♦', true));
// a fan of four or five cards (art lane, 2026-11-24): the cards overlap and fan out, so five fit a 282 px picture (the .art-fan rules in css/scene.css)
const fanCards = (cards) => h('div', { class: `art art-rl art-fan art-fan${cards.length}` }, h('div', { class: 'art-rays' }), cards.map(([r, s, red]) => miniCard(r, s, red)));
export const artFive5 = () => fanCards([['A', '♠', false], ['K', '♥', true], ['5', '♦', true], ['9', '♣', false], ['2', '♥', true]]);
export const artPickBox = () => h('div', { 'aria-hidden': 'true', class: 'art art-keno' }, h('div', { class: 'art-rays' }), h('div', { class: 'kn-tile' }, [1, 2, 3, 4, 5, 6].map((n) => h('span', { class: 'kn-t' + (n === 3 ? ' on' : '') }))));
export const artTriple = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('cherry', 'l'), sym('seven', 'c'), sym('bar', 'r'));
// Nudge Reels: two sevens and a bar, the near miss the game lets you nudge (art lane, queue 573 item 169)
export const artNudge = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('seven', 'l'), sym('seven', 'c'), sym('bar', 'r'));
export const artTwoDice = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 4), die('r', 4));
export const artLucky5 = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('star', 'l'), sym('diamond', 'c'), sym('grape', 'r'));
export const artRedDog = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('4', '♦', true), miniCard('J', '♣', false));
export const artSixSymbols = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), sym('cherry', 'l'), sym('seven', 'c'), sym('diamond', 'r'));
export const artLadder = () => h('div', { 'aria-hidden': 'true', class: 'art art-vault' }, h('div', { class: 'art-rays' }), sym('coin', 'c'), h('span', { class: 'bubble b1', text: '2.93×' }));
export const artOverUnder = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 3), die('r', 4));
export const artSameColour = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('7', '♥', true), miniCard('9', '♠', false));
export const artCoinStreak = () => h('div', { 'aria-hidden': 'true', class: 'art art-vault' }, h('div', { class: 'art-rays' }), h('div', { class: 'streak5' }, [0, 1, 2, 3, 4].map((i) => sym('coin', 'k' + i))), h('span', { class: 'bubble b1', text: '30.72×' })); // five flips
export const artDiceDuel = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 5), die('r', 2));
export const artPickThree = () => h('div', { 'aria-hidden': 'true', class: 'art art-keno' }, h('div', { class: 'art-rays' }), h('div', { class: 'kn-tile' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h('span', { class: 'kn-t' + (n === 3 || n === 7 || n === 9 ? ' on' : '') }))));
export const artDoubles = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 6), die('r', 6));
export const artAceHunt = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('A', '♠', false)); // one card (art lane, 2026-11-24)
export const artSuitHunt = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('Q', '♠', false)); // one card (art lane, 2026-11-24)
export const artPackRip = () => h('div', { 'aria-hidden': 'true', class: 'art art-pr' }, h('div', { class: 'art-rays' }), ...[['sprout', 'cloudreach'], ['ember', 'glowfen'], ['prism', 'starfall']].map(([t, set]) => h('img', { class: 'pr-tp ' + t, src: `assets/packrip/${set}/pack-${t}-200.webp`, alt: '', width: '200', height: '312', draggable: 'false', decoding: 'async' }))); // Pack Rip (art lane, 2026-12-09): three foil packs from three sets (Cloudreach, Glowfen, Starfall), Glowfen's Ember in front, so the tile shows there is more than one set
// the right reel shows a cherry, for Crown Wild Triple Boost's three-cherries pay (art lane, 2026-12-10): the picture had a gem there; the crown is scaled to 0.92 so its drawn area sits within 15% of the row (symbol-area, queue 119)
export const artWildTriple = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('seven', 'l'), sym('crown', 'c', 'transform:scale(0.92)'), sym('cherry', 'r'));
// Crown Wild Triple Boost (art lane, 2026-12-10): the right reel shows a drawn cherry pair, not the game's cherry.svg symbol, which reads as a heart; the game's reels keep cherry.svg
export const artWildTripleBoost = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('seven', 'l'), sym('crown', 'c', 'transform:scale(0.92)'), sym('cherry-fruit', 'r'));
export const artBellBonus = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('bell-gold', 'l'), sym('bell-gold', 'c'), sym('bell-gold', 'r'));
export const artStarDouble = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('star', 'l'), sym('star', 'c'), sym('seven', 'r'));
export const artRising = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('4', '♣', false), miniCard('7', '♥', true), miniCard('K', '♠', false));
export const artTwin = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('8', '♠', false), miniCard('8', '♦', true));
export const artTwoReel = () => h('div', { 'aria-hidden': 'true', class: 'art art-slots' }, h('div', { class: 'art-rays' }), sym('bar', 'l'), sym('bar', 'r'));
export const artNeighbour = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 2), die('r', 3));
export const artAllDiff = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 1), die('r', 5));
export const artRedFive = () => fanCards([['5', '♥', true], ['J', '♦', true], ['8', '♥', true], ['2', '♦', true], ['Q', '♥', true]]); // five cards, mostly red (art lane, 2026-11-24)
export const artFaces = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('J', '♣', false), miniCard('K', '♥', true), miniCard('Q', '♠', false)); // three cards, faces
export const artAces5 = () => fanCards([['A', '♠', false], ['A', '♦', true], ['5', '♣', false], ['K', '♥', true], ['9', '♠', false]]); // five cards, two aces (art lane, 2026-11-24)
export const artThirteen = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('6', '♣', false), miniCard('7', '♥', true));
export const artHighTotal = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 5), die('c', 6), die('r', 4)); // three dice, total 15 (art lane, 2026-11-24)
export const artOddThree = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('3', '♦', true), miniCard('5', '♠', false), miniCard('K', '♥', true)); // three cards (art lane, 2026-11-24)
export const artSameSuit = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('9', '♣', false), miniCard('4', '♣', false));
export const artOver14 = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('K', '♦', true), miniCard('A', '♠', false));
export const artLowDice = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 1), die('r', 3)); // 1 + 3 = 4, the top of the winning range (queue 573 item 170)
export const artTopCard = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('Q', '♥', true)); // one card (art lane, 2026-11-24)
export const artPairParity = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('3', '♣', false), miniCard('5', '♥', true));
export const artOddTotal = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 3), die('r', 6));
export const artLuckySeven = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('2', '♦', true), miniCard('5', '♠', false));
export const artTwinOrSuit = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('7', '♥', true), miniCard('7', '♣', false));
export const artTripleHeads = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l'), sym('coin', 'c'), sym('coin', 'r'));
export const artMajorityCoins = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l'), sym('coin', 'c'), sym('coin', 'r', 'opacity:0.45;filter:grayscale(0.7)')); // two lit coins and one dim: two or three heads win (queue 573 item 170)
export const artDoubleHeads = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l'), sym('coin', 'r'));
export const artBigDie = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('c', 6));
export const artOddDie = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('c', 1)); // an odd face (queue 573 item 170)
export const artBothBig = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 5), die('r', 6));
export const artEitherBig = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 2), die('r', 5));
export const artJustOneBig = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 4), die('r', 1));
export const artMixedCoins = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l'), sym('coin', 'r'));
export const artLoneOne = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 1), die('c', 4), die('r', 3)); // three dice, one 1 (art lane, 2026-11-24)
export const artAnyPair = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 4), die('c', 2), die('r', 4)); // three dice, a pair (art lane, 2026-11-24)
export const artAllSame = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 6), die('c', 6), die('r', 6)); // three dice, all alike (art lane, 2026-11-24)
export const artDoubleAce = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('A', '♠', false), miniCard('A', '♣', false));
export const artQuadHeads = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus art-coins4' }, h('div', { class: 'art-rays' }), sym('coin', 'l'), sym('coin'), sym('coin'), sym('coin', 'r')); // four coins (art lane, 2026-11-24)
export const artFlushThree = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('5', '♥', true), miniCard('9', '♥', true), miniCard('2', '♥', true)); // three cards of one suit
export const artSmallDoubles = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 1), die('r', 1));
export const artNoSix = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 2), die('c', 4), die('r', 3)); // three dice, no six (art lane, 2026-11-24)
export const artDiceThirteen = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 4), die('c', 5), die('r', 4)); // three dice, total 13 (art lane, 2026-11-24)
export const artBothBlack = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('K', '♠', false), miniCard('Q', '♣', false));
export const artPickCoin = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l', 'opacity:0.45;filter:grayscale(0.7)'), sym('coin', 'c'), sym('coin', 'r', 'opacity:0.45;filter:grayscale(0.7)')); // one lit coin between two dim ones: the pick (queue 573 item 170)
export const artPickRank = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('K', '♣', false), miniCard('K', '♦', true)); // two cards that match (art lane, 2026-11-24)
export const artPickCard = () => fanCards([['?', '♠', false], ['?', '♥', true], ['?', '♦', true], ['?', '♣', false]]); // four cards, one to pick (art lane, 2026-11-24)
export const artFacePick = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('c', 6, 'transform:translateY(16px) rotate(-14deg) scale(1.06)')); // a six turned on its side, so it differs from Big Die's upright six (queue 573 item 170)
export const artTwoFaces = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('c', 2)); // one die (art lane, 2026-11-24)
export const artThreeFaces = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('c', 3)); // one die, the face named by the game (queue 573 item 170)
export const artFourFaces = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('c', 4)); // one die, the face named by the game (queue 573 item 170)
export const artFivefaces = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('c', 5)); // one die (art lane, 2026-11-24)
export const artHeadsHigh = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l', 'transform:scale(0.9)'), h('div', { style: 'transform:scale(1.15)' }, die('r', 6))); // coin 0.9x, die 1.15x in a wrapper: balanced drawn area (art lane, queue 129; the die's class tilt is kept)
// coin and red card balanced by measured drawn area (art lane, queue 121): the coin was 35% under the pair's mean, the card 35% over; the coin is drawn 1.2x and the card 0.9x
export const artHeadsRed = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l', 'transform:scale(1.2)'), h('div', { style: 'transform:scale(0.9)' }, miniCard('7', '♦', true)));
// coin and die balanced by measured drawn area (art lane, queue 123): the coin was 28% over the pair's mean, the die 28% under; the coin is drawn 0.86x and the die 1.34x (its box lays out at 86 px, not 100, measured)
export const artTailsEven = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'c', 'transform:scale(0.86)'), h('div', { style: 'transform:scale(1.34)' }, die('r', 4)));  // die scale on a wrapper, so the die keeps its class tilt (queue 129)
export const artAceOrKing = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('A', '♠', false), miniCard('K', '♥', true)); // an ace and a king (queue 573 item 170)
export const artBothLow = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('2', '♣', false), miniCard('4', '♦', true));
export const artBothHigh = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), miniCard('Q', '♠', false), miniCard('K', '♦', true));
export const artSevenOrEleven = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 1), die('r', 6)); // 1 + 6 = 7 (queue 573 item 170)
export const artSameHalf = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 4), die('r', 6)); // both in the high half (queue 573 item 170)
export const artCoinMatch3 = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l', 'margin-right:-22px'), sym('coin', 'c'), sym('coin', 'r', 'margin-left:-22px')); // three coins overlapping, all the same (queue 573 item 170)
export const artExactlyTwo = () => h('div', { 'aria-hidden': 'true', class: 'art art-bonus' }, h('div', { class: 'art-rays' }), sym('coin', 'l'), sym('coin', 'c'), sym('coin', 'r')); // three coins (art lane, 2026-11-24)
export const artLowThree = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 1), die('c', 2), die('r', 4)); // three dice, total 7 or less (art lane, 2026-11-24)
export const artDiceRun = () => h('div', { 'aria-hidden': 'true', class: 'art art-dice' }, h('div', { class: 'art-rays' }), die('l', 3), die('c', 4), die('r', 5)); // three dice in a row (art lane, 2026-11-24)
export const artRoulette = () => h('div', { 'aria-hidden': 'true', class: 'art art-rl' }, h('div', { class: 'art-rays' }), h('div', { class: 'mini-wheel mini-wheel-3d' }));

// "Jump back in": the last few games opened on this device. It is a convenience kept in this browser only.
const RECENT_KEY = 'freeplay.recent';
const RECENT_MAX = 4;
export function recentIds() {
  try {
    const ids = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export function rememberGame(id) {
  try {
    const ids = [id, ...recentIds().filter((x) => x !== id)].slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_KEY, JSON.stringify(ids));
  } catch {
    /* storage blocked: the row just does not appear */
  }
}

// UI-W430-1: the category the player last chose survives a visit to a game and back (the lobby is rebuilt on each visit).
let lastFilter = 'all';

// UI-W61-1: the search text survives a visit to a game and back (the lobby is rebuilt on each visit), like the category above.
let lastQuery = '';

// UI-W436-1: the page height the player left the lobby at. Back from a game lands here, not at the top (the lobby is rebuilt on each visit).
let lastLobbyY = 0;

export function mount(root, ctx) {
  const { store, games } = ctx;
  let filter = lastFilter;

  // UI-V9c-2: Left and Right move between the tiles in a row; the ends stop (no wrap into the next row)
  // UI-V9g-5: the search names the grid it filters (aria-controls)
  const tiles = h('div', {
    class: 'tiles',
    id: 'game-tiles',
    role: 'group', // UI-W400-1: the grid is named, so a screen reader says what the list is
    'aria-label': 'Games',
    onkeydown: (e) => {
      // UI-V9d-5: ArrowUp from the first tile returns to the search field, with its query intact
      // UI-V9e-1: Up and Down move to the tile in the same column of the row above or below
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const list = [...tiles.querySelectorAll('.tile')];
        const cur = e.target.closest?.('.tile');
        if (!cur || !list.includes(cur)) return;
        e.preventDefault();
        if (e.key === 'ArrowUp' && cur === list[0]) return search.focus();
        const up = e.key === 'ArrowUp';
        const rows = list.filter((t) => (up ? t.offsetTop < cur.offsetTop : t.offsetTop > cur.offsetTop));
        if (!rows.length) return;
        const target = up ? Math.max(...rows.map((t) => t.offsetTop)) : Math.min(...rows.map((t) => t.offsetTop));
        const row = rows.filter((t) => t.offsetTop === target);
        const best = row.reduce((a, b) => (Math.abs(b.offsetLeft - cur.offsetLeft) < Math.abs(a.offsetLeft - cur.offsetLeft) ? b : a));
        best.focus();
        return;
      }
      // UI-V9f-3: Escape on a tile returns to the search field, with its text kept
      if (e.key === 'Escape' && e.target.closest?.('.tile')) {
        e.preventDefault();
        search.focus();
        return;
      }
      // UI-V9f-1: Home and End go to the first and last game shown
      if (e.key === 'Home' || e.key === 'End') {
        const list = tiles.querySelectorAll('.tile');
        if (!e.target.closest?.('.tile') || !list.length) return;
        e.preventDefault();
        (e.key === 'Home' ? list[0] : list[list.length - 1]).focus();
        return;
      }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const cur = e.target.closest?.('.tile');
      if (!cur || !tiles.contains(cur)) return;
      const sibling = e.key === 'ArrowLeft' ? cur.previousElementSibling : cur.nextElementSibling;
      if (!sibling || !sibling.classList.contains('tile')) return;
      e.preventDefault();
      sibling.focus();
    },
  });
  const claim = h('div', { class: 'claim' });
  const filterBar = h('div', { class: 'filters', role: 'tablist', 'aria-label': 'Game categories' /* UI-W415-5: the tablist is named */ });
  let query = lastQuery.toLowerCase();
  let shownGames = []; // the games the tiles show now (UI-V9b-2)
  let queryShown = lastQuery; // UI-W224b-1: the query as typed (trimmed), for the messages; `query` stays lowercase for matching
  const search = h('input', {
    class: 'game-search',
    type: 'search',
    // UI-W191b-1: the placeholder names the scope (the catalogue size)
    // UI-V9b-5: on desktop widths the placeholder names the "/" key (a phone has no such key)
    placeholder: `Search ${games.length} games${matchMedia('(min-width: 1024px)').matches ? ' (press /)' : ''}`,
    'aria-label': 'Search games',
    'aria-controls': 'game-tiles',
    'aria-describedby': 'search-count', // UI-V9ar-3: the count is read when focus enters the field
    // UI-V9z-2..4: the phone's action key reads Search; no browser suggestions of old queries; game names are not spell-checked
    enterkeyhint: 'search',
    autocomplete: 'off',
    spellcheck: 'false',
    oninput: (e) => {
      queryShown = e.target.value.trim();
      query = queryShown.toLowerCase();
      lastQuery = queryShown; // UI-W61-1
      renderTiles();
    },
    // UI-V9b-2: Enter opens the game when the search leaves exactly one; with more than one, Enter does nothing
    onkeydown: (e) => {
      // UI-V9c-3: Escape clears a typed search; in an empty field it leaves the field (so the lobby keys work again)
      if (e.key === 'Escape') {
        e.preventDefault();
        if (search.value) { search.value = ''; query = ''; queryShown = ''; lastQuery = ''; renderTiles(); }
        else search.blur();
        return;
      }
      // UI-V9c-1: ArrowDown moves from the field to the first tile shown
      if (e.key === 'ArrowDown') {
        const first = tiles.querySelector('.tile');
        if (first) { e.preventDefault(); first.focus(); }
        return;
      }
      if (e.key !== 'Enter' || !query || shownGames.length !== 1) return;
      e.preventDefault();
      location.hash = '#/' + shownGames[0].id;
    },
  });
  search.value = queryShown; // UI-W61-1: the field shows the query the player left it with
  // UI-V8-2: the empty result offers a way back: clears the field and the query, then returns focus to the field
  const clearSearch = h('button', { class: 'btn no-match-clear', type: 'button', text: 'Clear search', onclick: () => { search.value = ''; query = ''; queryShown = ''; lastQuery = ''; renderTiles(); search.focus(); } });
  // UI-W184b-2: the line names the search it found nothing for
  const noMatchText = h('span', { text: 'No games match that search. ' });
  const noMatch = h('p', { class: 'muted no-match', hidden: true, 'aria-live': 'polite' }, noMatchText, clearSearch);
  // UI-V9-1: "/" moves to the search from anywhere on the lobby, the common shortcut. Not while a field has focus or a dialog is open,
  // and the listener removes itself once the lobby has been replaced.
  const slashKey = (e) => {
    if (!search.isConnected) return document.removeEventListener('keydown', slashKey);
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target?.closest?.('input, textarea, select, [contenteditable]') || document.querySelector('.modal-backdrop')) return;
    e.preventDefault();
    search.focus();
  };
  document.addEventListener('keydown', slashKey);
  // UI-W180b-3: a polite count under the field while a search is typed ("68 games match “dice”")
  // UI-S940-1: the line keeps its place (visibility, not hidden), so typing the first letter does not push the games down
  const countLine = h('p', { id: 'search-count', class: 'search-count', 'aria-live': 'polite', style: 'visibility: hidden' });

  // Today's arcade pick: a small pill on the artwork, top right. Only the pick carries it.
  // The pick pill says what the pick is worth today: "+10 XP" until its bonus is claimed, then "claimed".
  const pickPill = (g) => {
    if (g.id !== dailyPickId(store.today())) return null;
    const claimed = store.getState().pickDay === store.today();
    return h('span', { class: 'tile-pick', text: claimed ? "Today's pick · claimed" : `Today's pick · +${PICK_XP} XP` });
  };
  // A mini-game's best score is a small pill on the artwork, so the text under the picture keeps its height. Table games have no best.
  const bestPill = (g) => {
    const best = store.getState().arcade?.best?.[g.id];
    if (best == null) return null;
    // Lockpick's pill names the guesses behind the best ("Best 80 · 3 guesses"); the other games show the score alone.
    const guesses = ['lockpick', 'memory', 'reaction', 'echo'].includes(g.id) ? bestNote(g.id, best).replace(/^ \(|\)$/g, '') : '';
    // Stack Tower's pill names its unit ("Best 12 slabs"); the points games keep the bare score.
    const unit = g.id === 'stack' ? ' slabs' : '';
    return h('span', { class: 'tile-best', text: `Best ${best.toLocaleString('en-US')}${unit}${guesses ? ` · ${guesses}` : ''}` });
  };
  // A tile's art (its pictures are a few dozen elements) is built when the tile nears the screen, not all 263 at once (section 120).
  // The placeholder is the art's height (.art-slot in css/app.css), so the tiles lay out as before.
  const artWaiting = new Map();
  const artIO = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      const make = artWaiting.get(en.target);
      artIO.unobserve(en.target);
      artWaiting.delete(en.target);
      if (make) en.target.replaceWith(make());
    }
  }, { rootMargin: '600px 0px' }) : null;
  const tile = (g) => {
    const artSlot = h('div', { class: 'art-slot' });
    if (artIO) { artWaiting.set(artSlot, g.art); artIO.observe(artSlot); }
    return h(
      'a',
      { class: 'tile', href: '#/' + g.id, 'data-cat': g.cat },
      h('div', { class: 'tile-frame' }, artIO ? artSlot : g.art(), h('span', { class: 'badge', text: g.badge || BADGE[g.id] || 'PLAY' }), bestPill(g), pickPill(g), h('span', { class: 'shine' })),
      h('div', { class: 'tile-info' }, h('div', { class: 'tile-title' }, markQuery(g.name)), h('div', { class: 'tile-blurb', text: g.blurb.replace(/ · /g, '\u00a0· ').replace(/ (\S+)$/, '\u00a0$1') }), h('span', { class: 'tile-play', 'aria-hidden': 'true', text: 'ENTER' })), // UI-V9au-3: the name is read, not the cue
    );
  };

  // UI-W222b-1: the query's first match in a name is wrapped in <mark> (the name's own text is unchanged)
  function markQuery(text) {
    if (!query) return text;
    // UI-1787-1: the name's last space is a non-breaking space (the tile keeps its last two words together), so the match reads the name with plain spaces. The length is the same, so the slice points at the same letters.
    const i = text.replace(/ /g, ' ').toLowerCase().indexOf(query);
    if (i < 0) return text;
    return [text.slice(0, i), h('mark', { class: 'q-mark', text: text.slice(i, i + query.length) }), text.slice(i + query.length)];
  }

  // UI-L301-3: a name whose joined last two words are wider than the title column (European Roulette, Penalty Shootout) runs its ENTER button past the card;
  // such a tile takes the button on its own row (the class tile-long, css/app.css). Measured after layout, so only the overhanging tiles change.
  const fitEnterPills = () => {
    for (const t of tiles.querySelectorAll('.tile')) {
      t.classList.remove('tile-long');
      const pl = t.querySelector('.tile-play');
      // UI-X634-1: a name that cannot break (its last two words are joined with a no-break space) can run under ENTER beside it, e.g. "Penalty Shootout" at 390 px with a 120% root; the title is then too wide for its column, so ENTER takes its own row
      const ti = t.querySelector('.tile-title');
      if (pl && pl.getBoundingClientRect().right > t.getBoundingClientRect().right - 8) t.classList.add('tile-long');
      else if (pl && ti && ti.scrollWidth > ti.clientWidth + 1) t.classList.add('tile-long');
    }
  };
  // The tile pictures are drawn for a tile about 306 px wide. The denser grid (light theme, 2026-12-13) scales each picture to its tile:
  // one number for the whole grid, since every tile in it has the same width (css/theme.css reads --art-zoom).
  const fitArt = () => { const w = tiles.querySelector('.tile')?.clientWidth; if (w) tiles.style.setProperty('--art-zoom', Math.min(1, w / 306).toFixed(3)); };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { fitArt(); requestAnimationFrame(fitEnterPills); }).observe(tiles);
  function renderTiles() {
    for (const el of tiles.querySelectorAll('.art-slot')) { artIO?.unobserve(el); artWaiting.delete(el); }
    const shown = games.filter((g) => (filter === 'all' || g.cat === filter) && (!query || `${g.name} ${g.blurb}${(g.badge || BADGE[g.id]) === 'NEW' ? ' new' : ''}`.toLowerCase().includes(query)));
    shownGames = shown; // UI-V9b-2: Enter in the search opens the one game shown
    tiles.replaceChildren(...shown.map(tile));
    fitArt();
    requestAnimationFrame(fitEnterPills);
    noMatch.hidden = shown.length > 0;
    // UI-V9b-4: with a category chip on, the line names the category too ("in Slots")
    const catLabel = { slots: 'Slots', table: 'Table games', bonus: 'Player-favored', arcade: 'Free play' }[filter];
    noMatchText.textContent = query ? `No games match “${queryShown}”${catLabel ? ` in ${catLabel}` : ''}. ` : 'No games match that search. ';
    // UI-W191b-2: on no match the no-match line speaks, so the count is hidden (one message, not two)
    countLine.style.visibility = query ? '' : 'hidden'; // UI-W428-1: a zero-result count shows too, above the field, so the player sees the result while typing
    // UI-S939-1: on zero results the no-match line is the one announcement, so the count line stops being a live region (it stays visible)
    countLine.setAttribute('aria-live', shown.length ? 'polite' : 'off');
    // UI-V9ar-1: with a category chip on, the count names it too ("in Slots"), like the no-match line
    countLine.textContent = query ? `${shown.length} ${shown.length === 1 ? 'game matches' : 'games match'} “${queryShown}”${catLabel ? ` in ${catLabel}` : ''}` : '';
  }

  function renderFilters() {
    filterBar.replaceChildren(
      ...[
        ['all', 'All games'],
        ['slots', 'Slots'],
        ['table', 'Table games'],
        ['bonus', 'Player-favored'],
        ['arcade', 'Free play'],
      ].map(([id, label]) =>
        h('button', {
          class: 'filter' + (filter === id ? ' on' : ''),
          role: 'tab',
          'aria-controls': 'game-tiles', // UI-W391-1: each tab names the grid it filters
          'aria-selected': filter === id ? 'true' : 'false',
          tabindex: filter === id ? '0' : '-1', // UI-W70-1: roving tabindex, so Tab lands on the selected tab only (the tabs pattern)
          text: `${label} · ${id === 'all' ? games.length : games.filter((g) => g.cat === id).length}`,
          onclick: () => {
            filter = id; lastFilter = id;
            renderFilters();
            renderTiles();
            // UI-V9d-1: the chip is rebuilt on each click, so focus goes back to the chip that was pressed
            filterBar.querySelector(`.filter:nth-child(${['all', 'slots', 'table', 'bonus', 'arcade'].indexOf(id) + 1})`)?.focus({ preventScroll: true });
          },
          // the tabs pattern: Left and Right move to the neighbour and select it; Home and End go to the ends
          onkeydown: (e) => {
            const order = ['all', 'slots', 'table', 'bonus', 'arcade'];
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            const next = step ? order[(order.indexOf(id) + step + order.length) % order.length] : e.key === 'Home' ? order[0] : e.key === 'End' ? order[order.length - 1] : null;
            if (!next) return;
            e.preventDefault();
            filter = next; lastFilter = next;
            renderFilters();
            renderTiles();
            filterBar.querySelector(`.filter:nth-child(${order.indexOf(next) + 1})`)?.focus();
          },
        }),
      ),
    );
  }

  // A featured game for the day: the same pick all day, a different one tomorrow. It is only a shortcut to a game.
  const featured = () => {
    const f = games[Math.floor(Date.now() / 86400000) % games.length];
    return h('a', { class: 'featured', href: '#/' + f.id, 'aria-label': 'Featured: ' + f.name + '. Today’s feature' /* UI-W409-1: distinct from the tile for this game in a links list */ },h('span', { class: 'label', text: 'TODAY’S FEATURE' }), ' ', h('span', { class: 'featured-name', text: f.name }), ' ', h('span', { class: 'featured-blurb', text: f.blurb.replace(/ (\S+)$/, '\u00a0$1') }));
  };

  const mascot = (cls) => h('img', { class: cls, src: 'assets/ui/mascot.svg', alt: '', draggable: 'false' });
  function renderClaim() {
    // The Add button: under the daily amount the purse can take TOP_UP_COINS at any time, so it can go above ₿100.00.
    const add = store.canTopUp()
      ? [
          h('button', {
            class: 'btn btn-ghost',
            text: `Add ${fmt(TOP_UP_COINS)}`,
            onclick: () => {
              const gained = store.topUp();
              toast(gained ? `+${fmt(gained)} in tokens` : 'Your purse is already at the daily amount or more.');
              renderClaim();
            },
          }),
          h('p', { class: 'muted small', text: `Under ${fmt(DAILY_COINS)} you can add ${fmt(TOP_UP_COINS)} at any time.` }),
        ]
      : [];
    if (store.canClaimDaily()) {
      claim.replaceChildren(
        mascot('claim-mascot'),
        h('div', { class: 'claim-title', text: 'Daily tokens' }),
        h('p', { class: 'muted', text: `Your purse is topped up to ${fmt(DAILY_COINS)}, once a day. No streaks, no pressure.` }),
        h('button', {
          class: 'btn btn-primary',
          text: 'COLLECT',
          onclick: () => {
            const gained = store.claimDaily();
            toast(gained ? `+${fmt(gained)} in tokens` : 'You already have more than the daily amount.');
            renderClaim();
          },
        }),
        ...add,
        featured(),
      );
    } else {
      claim.replaceChildren(
        mascot('claim-mascot'),
        h('div', { class: 'claim-title', text: 'Daily tokens collected' }),
        h('p', { class: 'muted', text: 'Today’s allowance is in your purse. The next arrives tomorrow.' }),
        ...add,
        featured(),
      );
    }
  }

  renderFilters();
  renderTiles();
  renderClaim();
  const progress = progressCard();

  // ---- The featured banner (light theme, 2026-12-13): a greeting and four games that cross-fade. It replaces the "Welcome to the House" card.
  // It moves on by itself every 7 s, waits while the pointer or the focus is on it, and has a pause button (WCAG 2.2.2).
  // With reduced motion asked for it never moves by itself.
  const toGames = () => document.querySelector('.section-head')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const featuredGames = ['gumdropfalls', 'blackjack', 'roulette', 'plinko'].map((id) => games.find((g) => g.id === id)).filter(Boolean);
  const slides = [
    h(
      'div',
      { class: 'fb-slide fb-hello' },
      h('div', { class: 'fb-copy' }, h('span', { class: 'fb-eyebrow', text: 'FREE TO PLAY · JUST FOR FUN' }), h('h1', { class: 'fb-title', text: 'Welcome to Freeplay!' }), h('p', { class: 'fb-blurb', text: `${games.length} games, free tokens every day, and nothing to buy.` }), h('button', { class: 'fb-cta', type: 'button', text: 'Browse the games', onclick: toGames })),
      h('div', { class: 'fb-art', 'aria-hidden': 'true' }, h('span', { class: 'fb-coin fb-coin1' }), h('span', { class: 'fb-coin fb-coin2' }), h('span', { class: 'fb-star fb-star1' }), h('span', { class: 'fb-star fb-star2' }), mascot('fb-mascot')),
    ),
    ...featuredGames.map((g, i) =>
      h(
        'a',
        { class: `fb-slide fb-game fb-c${i + 1}`, href: '#/' + g.id, 'aria-label': `Featured game: ${g.name}. ${g.blurb}` },
        h('div', { class: 'fb-copy' }, h('span', { class: 'fb-eyebrow', text: (g.badge || BADGE[g.id]) === 'NEW' ? 'NEW GAME' : 'FEATURED' }), h('span', { class: 'fb-title', text: g.name }), h('span', { class: 'fb-blurb', text: g.blurb }), h('span', { class: 'fb-cta', text: 'Play now' })),
        h('div', { class: 'fb-art', 'aria-hidden': 'true' }, h('div', { class: 'fb-frame' }, g.art())),
      ),
    ),
  ];
  const dots = slides.map(() => h('span', { class: 'fb-dot' }));
  let slideAt = 0;
  const showSlide = (n) => {
    slideAt = (n + slides.length) % slides.length;
    slides.forEach((el, i) => { el.classList.toggle('on', i === slideAt); el.inert = i !== slideAt; });
    dots.forEach((d, i) => d.classList.toggle('on', i === slideAt));
  };
  const autoSlides = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let slidesPaused = !autoSlides;
  const pauseBtn = h('button', { class: 'fb-btn fb-pause', type: 'button', 'aria-label': 'Pause the banner', 'aria-pressed': 'false', onclick: () => { slidesPaused = !slidesPaused; pauseBtn.setAttribute('aria-pressed', slidesPaused ? 'true' : 'false'); pauseBtn.setAttribute('aria-label', slidesPaused ? 'Play the banner' : 'Pause the banner'); pauseBtn.classList.toggle('paused', slidesPaused); } });
  const banner = h(
    'div',
    { class: 'fb', role: 'region', 'aria-roledescription': 'carousel', 'aria-label': 'Featured' },
    ...slides,
    h(
      'div',
      { class: 'fb-nav' },
      h('button', { class: 'fb-btn fb-prev', type: 'button', 'aria-label': 'Previous slide', onclick: () => showSlide(slideAt - 1) }),
      h('span', { class: 'fb-dots', 'aria-hidden': 'true' }, ...dots),
      h('button', { class: 'fb-btn fb-next', type: 'button', 'aria-label': 'Next slide', onclick: () => showSlide(slideAt + 1) }),
      autoSlides ? pauseBtn : null,
    ),
  );
  showSlide(0);
  // the banner's mascot, coins and stars rest while it is scrolled out of view (css/theme.css, .fb.away): most of a visit is spent below it
  const bannerSeen = typeof IntersectionObserver === 'function' ? new IntersectionObserver((entries) => banner.classList.toggle('away', !entries[entries.length - 1].isIntersecting)) : null;
  bannerSeen?.observe(banner);
  // The banner starts to move only once the visitor has done something (moved the pointer, touched, pressed a key): a page nobody is
  // using stays still, and so do the headless checks that read the first slide.
  let slidesAwake = false;
  const wakeSlides = () => { slidesAwake = true; };
  for (const ev of ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel']) window.addEventListener(ev, wakeSlides, { once: true, passive: true });
  const slideTimer = autoSlides ? setInterval(() => { if (slidesAwake && !slidesPaused && !document.hidden && !banner.matches(':hover, :focus-within')) showSlide(slideAt + 1); }, 7000) : 0;

  // ---- Shelves: rows that scroll sideways, one per kind of game, above the full list. "See all" sets the list below to that kind.
  const badgeOf = (g) => g.badge || BADGE[g.id] || '';
  const byId = (ids) => ids.map((id) => games.find((g) => g.id === id)).filter(Boolean);
  const seeAll = (cat, q = '') => {
    filter = cat; lastFilter = cat;
    search.value = q; queryShown = q; query = q.toLowerCase(); lastQuery = q;
    renderFilters();
    renderTiles();
    toGames();
    filterBar.querySelector('.filter.on')?.focus({ preventScroll: true });
  };
  const newest = games.filter((g) => badgeOf(g) === 'NEW');
  const shelfList = [
    { id: 'new', title: 'New games', list: [...byId(['gumdropfalls']), ...newest.filter((g) => g.id !== 'gumdropfalls').reverse()].slice(0, 16), all: () => seeAll('all', 'new') },
    // hand-picked: the site keeps no play counts, so there is no "popular" row
    { id: 'picks', title: 'Our picks', list: byId(['slots', 'blackjack', 'roulette', 'plinko', 'crash', 'mines', 'keno', 'vaultrush', 'hilo', 'dice', 'scratch', 'baccarat', 'packrip', 'clusterpop', 'coinflip', 'horses']) },
    { id: 'slots', title: 'Slots', list: games.filter((g) => g.cat === 'slots'), all: () => seeAll('slots') },
    { id: 'table', title: 'Table games', list: games.filter((g) => g.cat === 'table' && !/dice/i.test(g.name)).slice(0, 16), all: () => seeAll('table') },
    { id: 'dice', title: 'Dice', list: games.filter((g) => /dice|craps|sic bo/i.test(g.name) && g.cat === 'table').slice(0, 16), all: () => seeAll('all', 'dice') },
    { id: 'bonus', title: 'Player-favored', list: games.filter((g) => g.cat === 'bonus').slice(0, 16), all: () => seeAll('bonus') },
    { id: 'arcade', title: 'Arcade', list: games.filter((g) => g.cat === 'arcade'), all: () => seeAll('arcade') },
  ].filter((sh) => sh.list.length);
  const shelfCard = (g, title) => {
    const slot = h('div', { class: 'art-slot' });
    if (artIO) { artWaiting.set(slot, g.art); artIO.observe(slot); }
    return h('a', { class: 'shelf-card', href: '#/' + g.id, 'aria-label': `${g.name}, in ${title}` }, h('div', { class: 'shelf-art' }, artIO ? slot : g.art()), h('span', { class: 'shelf-name', text: g.name }));
  };
  const shelves = h(
    'div',
    { class: 'shelves' },
    ...shelfList.map((sh) => {
      const row = h('div', { class: 'shelf-row', role: 'group', 'aria-label': sh.title, 'data-gutter-ignore': '' }, ...sh.list.map((g) => shelfCard(g, sh.title)));
      const step = (dir) => row.scrollBy({ left: dir * Math.max(200, row.clientWidth * 0.8), behavior: 'smooth' });
      return h(
        'section',
        { class: 'shelf shelf-' + sh.id },
        h(
          'div',
          { class: 'shelf-head' },
          h('h2', { class: 'shelf-title', text: sh.title }),
          sh.all ? h('button', { class: 'shelf-all', type: 'button', text: 'See all', 'aria-label': `See all: ${sh.title}`, onclick: sh.all }) : null,
          h('button', { class: 'shelf-step shelf-back', type: 'button', 'aria-label': `Scroll ${sh.title} back`, onclick: () => step(-1) }),
          h('button', { class: 'shelf-step shelf-fwd', type: 'button', 'aria-label': `Scroll ${sh.title} forward`, onclick: () => step(1) }),
        ),
        row,
      );
    }),
  );

  const recent = recentIds()
    .map((id) => games.find((g) => g.id === id))
    .filter(Boolean);
  const jump = recent.length
    ? h(
        'div',
        { class: 'jump' },
        h('span', { class: 'label', text: 'JUMP BACK IN' }),
        h('div', { class: 'jump-list', role: 'group', 'aria-label': 'Recently played' /* UI-W404-2: the list is named */ }, recent.map((g) => h('a', { class: 'jump-chip', href: '#/' + g.id }, h('span', { class: 'jump-name', text: g.name }), h('span', { class: 'jump-cat', text: g.cat === 'slots' ? 'Slots' : g.cat === 'table' ? 'Table' : g.cat === 'arcade' ? 'Free play' : 'Player-favored' })))),
      )
    : null;

  root.append(
    h(
      'section',
      { class: 'lobby' },
      h(
        'div',
        { class: 'hero' },
        banner,
        claim,
      ),
      h('button', {
        class: 'btn btn-ghost jump-floor',
        type: 'button',
        text: 'Jump to the games',
        // UI-W208-5: a short phone sees the games only after the hero and the progress cards; this scrolls to the floor (no route change)
        onclick: () => document.querySelector('.section-head')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      }),
      jump,
      progress.el,
      shelves,
      h('div', { class: 'section-head' }, h('h2', { class: 'section-title', text: 'All games' }), filterBar),
      countLine, // UI-W428-1: the count sits above the field, so a result is in view while typing on a phone (it was below the fold)
      h('div', { class: 'search-row' }, search),
      noMatch,
      tiles,
    ),
  );

  // UI-V9dd-1: on a short landscape phone (a phone held sideways) the games come before the progress card, so the games are nearer the top.
  // Set 1039 (item 851): the same move on a short desktop window (900 px wide or more, 820 px tall or less), where the first tile sat 929 px down at 1280 by 800.
  // The card moves in the DOM, not only in CSS, so the keyboard order follows what is on screen. Portrait keeps the card above the games.
  const shortLandscape = matchMedia('((orientation: landscape) and (max-height: 500px)), ((min-width: 900px) and (max-height: 820px))');
  const placeProgress = () => {
    const sec = root.querySelector('.lobby');
    const sh = sec?.querySelector('.section-head');
    const tl = sec?.querySelector('#game-tiles');
    if (!sh || !tl) return;
    if (shortLandscape.matches) tl.after(progress.el);
    else sh.before(progress.el);
  };
  placeProgress();
  shortLandscape.addEventListener?.('change', placeProgress);

  let alive = true;
  const rememberY = () => { if (alive) lastLobbyY = scrollY; };
  window.addEventListener('scroll', rememberY, { passive: true });
  // captured now: the router scrolls to the top after mount, and that scroll event would overwrite the saved value before the restore runs
  const restoreY = lastLobbyY;
  if (restoreY > 0) requestAnimationFrame(() => window.scrollTo(0, restoreY));
  return {
    unmount() {
      alive = false;
      window.removeEventListener('scroll', rememberY);
      clearInterval(slideTimer);
      bannerSeen?.disconnect();
      progress.dispose();
    },
  };
}

// The play-money page: the one place the salon says what its tokens are. Every screen links to it from the footer.
export const playMoney = {
  mount(root) {
    root.replaceChildren(
      h(
        'section',
        { class: 'pm-page' },
        h('h1', { class: 'pm-title', text: 'Play money' }),
        h('p', { class: 'pm-lede', text: 'The crypto tokens on this site are play money. They have no cash value.' }),
        h(
          'ul',
          { class: 'pm-list' },
          h('li', { text: 'No store, no way to buy tokens, no cash‑out and no prizes.' }),
          h('li', { text: 'The daily allowance tops your purse up once a day. The Add button under your balance is the only other top‑up.' }),
          h('li', { text: 'Free play games hold no tokens and pay nothing.' }),
          h('li', { text: 'Balances and history stay in this browser. Nothing leaves your machine.' }),
        ),
        h('a', { class: 'btn btn-primary pm-back', href: '#/', text: 'Back to the games' }),
      ),
    );
    return null;
  },
};
