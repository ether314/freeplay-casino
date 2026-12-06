// "Gem Rush": 5 reels x 3 rows, 10 paylines, wild crown, scatter star. Math lives in slots-math.js.
// (Internal symbol keys keep their original names; the art and labels are gems.)
import { h, fmt, modal, countUp, reducedMotion, isModalOpen, toast } from '../ui.js';
import { coinShower, winBanner, resultGlow, spinning } from '../fx.js';
import { randInt } from '../rng.js';
import { sfx } from '../audio.js';
import { SYMBOLS, STRIP_LENGTH, gridAt, evaluate, PAYTABLE, SCATTER_PAY, LINES, WILD, GEM_PAYTABLE, GEM_SCATTER_PAY } from './slots-math.js';
import { createReels, buildStage, clearWins, showWins, labelWins, mostWinsOneCell } from './slotkit.js';
import { createPlayControls, pace, isQuietWin, quietLine } from './playmode.js';

const BETS = [100, 200, 500, 1000, 2500, 5000];
const LABEL = { cherry: 'Ruby', lemon: 'Topaz', grape: 'Amethyst', bell: 'Emerald', bar: 'Gold bars', seven: 'Lucky 7', diamond: 'Diamond', star: 'Star', crown: 'Crown' };

// Symbol art and names come from the context, so the sin machines can reuse this screen with their own pictures.
const rndSym = () => SYMBOLS[randInt(SYMBOLS.length)];

// Gem Rush draws the Blender-rendered sprites (the same ones Gem Rush 3D HD uses), from tools/assets/tile-sprites.sh.
const GEM_SPRITES = { cherry: 'ruby', lemon: 'topaz', grape: 'amethyst', bell: 'emerald', bar: 'bars', seven: 'seven-gem', diamond: 'diamond', star: 'star', crown: 'crown' };
// the sprites that are under the 39 dB bar at 144 px on a 1x desktop (art lane, round 191, item EL); see spriteImg
const SHARP_AT_1X = new Set(['ruby', 'topaz', 'amethyst', 'emerald', 'crown', 'bars']);
// queue 573 items 13, 30 and 46 (art lane, cross-lane change for the games lane, 2026-12-06): density bands for the desktop reel (901 px wide and up).
// The picture is 95.40 CSS px up to 740 px high, 102.797 from 741 to 800, 117.2 from 801 to 900 and 146.4 from 901 (the `bands` below ask 95, 117 or 102.5, 117, 146), so at each
// density the browser draws one copy at one box, and a copy 0 to 4 percent above its box reads 36 to 40 dB against the master (a copy at the box reads 65,
// one 5 percent or more above reads 41 to 48). At 1280 by 720 at 1.33x the crown, amethyst, emerald and topaz drew 127 px from the 128 copy (37.2 to 38.5 dB);
// at 1440 by 900 at 1.2x the crown drew 141 px from the 143 copy (38.2) and the diamond 141 px from the 143 copy (37.7). Each entry below is [lowest density,
// highest density, request in CSS px] for one class of window and one group of symbols: the density interval where the natural pick read under 41 dB, with a
// request that draws the smallest copy at or above the box that reads 41.5 dB or better (the exact copy when one exists), from 0.5x to 2.49x (queue 573 item 47
// added the 901 px class and 1.5x to 2.0x; item 59 added 0.5x to 1.0x, a browser zoomed out to 90, 80, 75 or 67 percent; item 63 added 2.0x to 2.49x, a 2x laptop zoomed in to 125 percent). Nothing outside an interval changes,
// and no copy is added. The table is generated and checked by tools/assets/reel-bands.py (`--check` fails when this table differs from the model); the model
// matches the probe (tools/playtest/machine-draws.cjs) to 0.1 dB. Queue 573 item 62 added the star and the seven gem (groups `star` and `sevengem`: their plain `bands` ask 95, 102.5,
// 117 and 146 at every density, and the 64 copy read 39.4 (star) and 40.8 (seven gem) dB at 0.52 to 0.67x, one interval per class). Queue 573 item 65 joined adjacent intervals that take the same copy whatever their box (REEL_BANDS 638 entries to 261, PAYTABLE_BANDS 58 to 9). Left alone on purpose: the 0.00002 wide strips at each interval edge, where the box changes.
const REEL_CLASSES = {
  A: '(min-width: 901px) and (min-height: 501px) and (max-height: 740px)',
  B1: '(min-width: 901px) and (min-height: 741px) and (max-height: 800px)',
  B2: '(min-width: 901px) and (min-height: 801px) and (max-height: 900px)',
  C: '(min-width: 901px) and (min-height: 901px)',
};
const REEL_BANDS = {
  A: {
    crown: [[1.1, 1.10586, 106.534], [1.10589, 1.11111, 106.901], [1.11112, 1.11634, 106.399], [1.11637, 1.1216, 106.793], [1.12161, 1.12683, 106.296], [1.12684, 1.13207, 105.803], [1.13208, 1.1373, 105.315], [1.13733, 1.14255, 106.585], [1.14256, 1.14778, 106.098], [1.15791, 1.15827, 88.94], [1.16844, 1.16875, 94.558], [1.16878, 1.17924, 106.473], [1.17925, 1.18971, 105.532], [1.20001, 1.20019, 93.742], [1.21054, 1.21068, 94.58], [1.22107, 1.22116, 94.586], [1.23159, 1.23164, 94.591], [1.26312, 1.26314, 95.398], [1.2736, 1.27367, 95.396], [1.28408, 1.2842, 95.395], [1.29456, 1.29472, 95.393], [1.30505, 1.3155, 103.413], [1.32601, 1.33646, 101.785], [1.34698, 1.34735, 100.582], [1.3889, 1.43605, 106.197], [1.43606, 1.48321, 102.765], [1.48324, 1.4937, 105.477], [1.50421, 1.50525, 95.366], [1.51469, 1.52514, 103.295], [1.53565, 1.54611, 101.89], [1.54614, 1.609, 120.438], [1.61951, 1.67189, 115.452], [1.6824, 1.6842, 112.874], [2.217, 2.30082, 113.329], [2.31134, 2.34275, 110.011], [2.35326, 2.35788, 108.679]],
    gems: [[1.28408, 1.33646, 103.414], [1.34698, 1.34735, 100.582], [1.42035, 1.4937, 104.322], [1.50421, 1.50525, 95.366], [1.51469, 1.51577, 100.315], [1.61951, 1.67189, 116.668], [1.6824, 1.6842, 114.062], [2.32182, 2.34275, 109.764], [2.35326, 2.35788, 108.679]],
    diamond: [[0.5084, 0.54507, 114.859], [0.54508, 0.58175, 107.381], [0.58178, 0.59223, 135.433], [0.60001, 0.60271, 47.393], [0.60274, 0.6656, 125.361], [0.88576, 0.99055, 127.378], [1.00001, 1.00103, 79.459], [1.34698, 1.3522, 106.329], [1.35221, 1.35743, 105.918], [1.35746, 1.4937, 117.847], [1.50421, 1.50525, 95.366], [1.51469, 1.51577, 110.874], [1.8606, 2.00732, 106.517], [2.01783, 2.02104, 102.009], [2.16459, 2.17504, 101.852], [2.17507, 2.18552, 117.415], [2.19603, 2.30082, 113.857], [2.31134, 2.32179, 110.508], [2.3323, 2.34275, 109.518], [2.35326, 2.35788, 108.679]],
    star: [[0.65515, 0.6656, 121.143]],
    sevengem: [[0.64467, 0.65512, 123.097]],
  },
  B1: {
    crown: [[1.49001, 1.49322, 127.379], [1.50245, 1.50295, 99.82], [1.50298, 1.55159, 124.404], [2.05747, 2.13526, 122.116], [2.14502, 2.17417, 118.541], [2.18393, 2.18535, 117.182]],
    gems: [[1.50298, 1.55159, 125.713], [2.15475, 2.17417, 118.274], [2.18393, 2.18535, 117.182]],
    diamond: [[0.5, 0.53988, 116.36], [0.53991, 0.54961, 145.936], [0.55611, 0.55934, 51.1], [0.55937, 0.61771, 135.08], [0.82202, 0.91927, 137.255], [0.92684, 0.929, 85.675], [1.25005, 1.2549, 114.573], [1.25491, 1.25975, 114.131], [1.25978, 1.38621, 126.985], [1.39514, 1.39594, 85.63], [1.72672, 1.86288, 114.776], [1.87264, 1.87316, 109.99], [2.00883, 2.01853, 109.749], [2.01856, 2.02825, 126.519], [2.03801, 2.13526, 122.686], [2.14502, 2.15472, 119.077], [2.16448, 2.17417, 118.009], [2.18393, 2.18535, 117.182]],
    star: [[0.60801, 0.61771, 130.536]],
    sevengem: [[0.59828, 0.60798, 132.641]],
  },
  B2: {
    crown: [[0.5, 0.54179, 153.582], [0.72954, 0.81483, 133.388], [0.83193, 0.83618, 132.485], [0.83619, 0.84043, 131.813], [0.84046, 0.85324, 132.845], [0.85325, 0.86603, 130.869], [0.86606, 0.87031, 131.884], [0.87032, 0.87457, 131.24], [0.87458, 0.87883, 130.603], [0.87884, 0.88309, 129.971], [0.88312, 0.88737, 131.602], [0.88738, 0.89162, 130.972], [0.89165, 0.8959, 131.465], [0.89591, 0.90016, 130.841], [0.90019, 0.90444, 131.329], [0.90445, 0.90869, 130.712], [0.90872, 0.91297, 131.197], [0.91298, 0.91723, 130.586], [0.91724, 0.92149, 129.981], [0.9215, 0.92575, 129.382], [0.92578, 0.93003, 130.94], [0.93004, 0.93429, 130.342], [0.94019, 0.94282, 109.399], [0.94873, 0.95135, 116.311], [0.95138, 0.9599, 130.802], [0.95991, 0.96842, 129.646], [0.97437, 0.97695, 115.307], [0.98292, 0.98548, 116.338], [0.99147, 0.99401, 116.345], [1.00001, 1.00254, 116.352], [1.00856, 1.01108, 116.357], [1.01711, 1.01961, 116.364], [1.02566, 1.02814, 116.37], [1.0342, 1.03667, 116.376], [1.04275, 1.04521, 116.382], [1.0513, 1.05374, 116.387], [1.05984, 1.06227, 116.394], [1.0623, 1.0708, 127.045], [1.07694, 1.07934, 115.94], [1.07937, 1.08787, 125.044], [1.13056, 1.16894, 130.463], [1.16895, 1.20732, 126.248], [1.20735, 1.21586, 129.58], [1.22224, 1.22439, 110.765], [1.23078, 1.23292, 116.491], [1.23295, 1.24145, 126.899], [1.24788, 1.24999, 116.099], [1.25001, 1.25852, 125.173], [1.25855, 1.30971, 147.96], [1.31625, 1.31824, 113.874], [1.31827, 1.36091, 141.834], [1.80462, 1.87285, 139.226], [1.88036, 1.88138, 101.017], [1.88141, 1.90698, 135.15], [2.43602, 2.45306, 137.449]],
    gems: [[0.5, 0.54179, 153.582], [0.7722, 0.81483, 141.144], [1.04524, 1.08787, 127.045], [1.15616, 1.21586, 128.161], [1.22224, 1.22439, 110.765], [1.31827, 1.36091, 143.327], [1.88995, 1.90698, 134.846], [2.44455, 2.45306, 137.21]],
    diamond: [[0.5, 0.54179, 152.622], [0.721, 0.8063, 156.485], [0.81198, 0.81483, 97.737], [1.09643, 1.10068, 130.626], [1.10069, 1.10493, 130.122], [1.10496, 1.21586, 144.776], [1.22224, 1.22439, 97.685], [1.51452, 1.63394, 130.858], [1.76196, 1.77046, 125.127], [1.77049, 1.779, 144.246], [1.78756, 1.87285, 139.875], [1.88036, 1.88138, 109.524], [1.88141, 1.88992, 135.761], [1.89745, 1.89845, 116.441], [1.89848, 1.90698, 134.544], [2.37629, 2.3848, 141.144], [2.40189, 2.42746, 139.149], [2.43602, 2.45306, 137.449]],
    star: [[0.53329, 0.54179, 148.826]],
    sevengem: [[0.52476, 0.53326, 151.226]],
  },
  C: {
    crown: [[0.58403, 0.65231, 166.621], [0.666, 0.6694, 165.493], [0.66941, 0.6728, 164.654], [0.67283, 0.68306, 165.943], [0.68307, 0.69329, 163.475], [0.69332, 0.69672, 164.743], [0.69673, 0.70013, 163.939], [0.70014, 0.70354, 163.143], [0.70355, 0.70695, 162.354], [0.70698, 0.71038, 164.39], [0.71039, 0.71378, 163.604], [0.71381, 0.71721, 164.219], [0.71722, 0.72061, 163.441], [0.72064, 0.72404, 164.05], [0.72405, 0.72744, 163.28], [0.72747, 0.73088, 163.884], [0.73089, 0.73429, 163.12], [0.7343, 0.7377, 162.364], [0.73771, 0.74111, 161.615], [0.74114, 0.74454, 163.561], [0.74455, 0.74794, 162.815], [0.75344, 0.75477, 136.586], [0.76029, 0.7616, 145.214], [0.76163, 0.76844, 163.391], [0.76845, 0.77526, 161.948], [0.78084, 0.78209, 143.96], [0.78769, 0.78892, 145.248], [0.79454, 0.79575, 145.257], [0.80138, 0.80258, 145.265], [0.80823, 0.80941, 145.273], [0.81508, 0.81624, 145.281], [0.82193, 0.82307, 145.289], [0.82878, 0.8299, 145.296], [0.83563, 0.83673, 145.304], [0.84248, 0.84356, 145.311], [0.84933, 0.85039, 145.318], [0.85042, 0.85723, 158.698], [0.86303, 0.86406, 144.752], [0.86409, 0.87089, 156.198], [0.90507, 0.93579, 162.967], [0.9358, 0.96652, 157.702], [0.96655, 0.97335, 161.864], [0.97947, 0.98018, 138.29], [0.98632, 0.98701, 145.439], [0.98704, 0.99384, 158.515], [1.00001, 1.00067, 144.951], [1.0007, 1.0075, 156.359], [1.00753, 1.04848, 184.824], [1.05481, 1.05531, 142.172], [1.05534, 1.08947, 177.172], [1.44469, 1.4993, 173.914], [1.50616, 1.52662, 168.822], [1.53348, 1.53423, 166.9], [1.95015, 1.96378, 171.694], [1.97064, 1.97259, 170.419]],
    gems: [[0.61818, 0.65231, 176.31], [0.83676, 0.87089, 158.698], [0.92556, 0.97335, 160.092], [0.97947, 0.98018, 138.29], [1.05534, 1.08947, 179.037], [1.51299, 1.52662, 168.443], [1.53348, 1.53423, 166.9], [1.95698, 1.96378, 171.395], [1.97064, 1.97259, 170.419]],
    diamond: [[0.5772, 0.64548, 195.472], [0.6507, 0.65231, 122.025], [0.87775, 0.88115, 163.17], [0.88116, 0.88455, 162.541], [0.88458, 0.97335, 180.846], [0.97947, 0.98018, 121.961], [1.21245, 1.30805, 163.46], [1.31491, 1.31505, 156.656], [1.41053, 1.41733, 156.302], [1.41736, 1.42417, 180.185], [1.43103, 1.4993, 174.724], [1.50616, 1.51296, 169.586], [1.51982, 1.52662, 168.065], [1.53348, 1.53423, 166.9], [1.90234, 1.90914, 176.309], [1.92283, 1.94329, 173.818], [1.95015, 1.96378, 171.694], [1.97064, 1.97259, 170.419]],
  },
};
const REEL_SIZES = Object.fromEntries(['crown', 'gems', 'diamond', 'star', 'sevengem'].map((group) => [group, Object.entries(REEL_BANDS).flatMap(([cls, groups]) => (groups[group] || []).map(([lo, hi, px]) => `(min-resolution: ${lo}dppx) and (max-resolution: ${hi}dppx) and ${REEL_CLASSES[cls]} ${px}px`)).join(', ')]));
// queue 573 item 60 (art lane, cross-lane change for the games lane, 2026-12-06): density bands for the Paytable's icons on a window over 480 px wide. The icon is 48 CSS px there (css/app.css: 40 px up to 480 px wide, 36 up to 360)
// (the `sizes` below ask 48, and 52 from 1.2x to 1.4x; they asked 40 up to 600 px wide, so a 481 to 600 px window at 1.5x drew the 64 copy at 72 px, 34.1 dB), so its box is 48 times the density; at 1.18 to 1.23x the crown drew 58 px from the 64 copy (40.0 to 40.5 dB) and the
// 96 copy at 86 to 95 px (1.78 to 1.99x) read 36.0 dB (crown) and 35.3 (diamond), the four gems 37.2 to 38.4. Each entry is [lowest density, highest density, request in CSS px] for one
// group (crown, gems = the four gems, the bars and the seven gem, diamond), generated and checked by tools/assets/reel-bands.py (`--check` fails when this table differs from the
// model): the request draws the smallest srcset copy at or above the box that reads 41.5 dB or better, from 0.5x to 3.0x. No copy is added; a phone (480 px wide and under) is unchanged.
const PAYTABLE_BANDS = {
  crown: [[1.1771, 1.19999, 67.309], [1.2, 1.23075, 65.823], [1.78126, 1.98957, 63.646], [2.8021, 2.98957, 58.014]],
  gems: [[1.21876, 1.23075, 65.319], [1.88543, 1.98957, 61.935], [2.88543, 2.98957, 57.191]],
  diamond: [[1.78126, 1.98957, 63.646], [2.69793, 2.98957, 59.077]],
};
const PAYTABLE_GROUP = { crown: 'crown', diamond: 'diamond', amethyst: 'gems', emerald: 'gems', topaz: 'gems', ruby: 'gems', bars: 'gems', 'seven-gem': 'gems' };
const PAYTABLE_SIZES = Object.fromEntries(Object.entries(PAYTABLE_BANDS).map(([group, bands]) => [group, bands.map(([lo, hi, px]) => `(min-width: 481px) and (min-resolution: ${lo}dppx) and (max-resolution: ${hi}dppx) ${px}px`).join(', ')]));
// queue 573 item 64 (art lane, cross-lane change for the games lane, 2026-12-06): density bands for the Gem Rush win pictures on a desktop window (901 px wide and up). A winning
// cell keeps the reel symbol's `sizes` (REEL_BANDS above) and takes the halo's own srcset (the ladder in `mount`: 64, 128, 288 and the 384 master, by halo), so the reel's request
// drew the 128 copy of the crown halo at 122 and 126 px (40.8 and 39.1 dB), the 288 copy of the diamond halo at 252 to 285 px (39.0 to 40.9 dB) and of the star burst at 285 to 289 px
// (40.5 to 41 dB). Each entry is [lowest density, highest density, request in CSS px] for one class of window and one group (crown, diamond, star), generated and checked by
// tools/assets/reel-bands.py (`--check` fails when this table differs from the model): the request draws the smallest copy at or above the box that reads 41.5 dB or better, and
// the win code puts these clauses ahead of the cell's own `sizes`. No copy is added. The 0.00003 wide slivers at the edges of the reel's own bands are left alone, as the reel table
// leaves its strips.
const WIN_BANDS = {
  A: {
    crown: [[1.2736, 1.29453, 161.986], [1.3155, 1.32601, 157.486]],
  },
  B1: {
    diamond: [[2.40767, 2.41737, 139.273], [2.42713, 2.49, 136.665]],
  },
  B2: {
    crown: [[1.0367, 1.05374, 199.001], [1.0708, 1.07937, 193.473]],
    diamond: [[2.11179, 2.12029, 158.787], [2.12885, 2.37629, 149.163], [2.3848, 2.40189, 140.389], [2.42746, 2.43602, 138.173]],
    star: [[2.42749, 2.43599, 138.173], [2.44455, 2.45306, 137.21]],
  },
  C: {
    crown: [[0.82993, 0.84356, 248.582], [0.85723, 0.86409, 241.675]],
    diamond: [[1.69059, 1.69739, 198.348], [1.70425, 1.90234, 186.326], [1.90914, 1.92283, 175.367], [1.94329, 1.95015, 172.598]],
    star: [[1.94332, 1.95012, 172.598], [1.95698, 1.96378, 171.395], [1.97064, 1.97259, 170.419]],
  },
};
const WIN_GROUP = { crown: 'crown', diamond: 'diamond', star: 'star', cherry: 'gems', lemon: 'gems', grape: 'gems', bell: 'gems', bar: 'bars', seven: 'seven' };
const WIN_BAND_SIZES = Object.fromEntries(['crown', 'diamond', 'star', 'gems', 'bars', 'seven'].map((group) => [group, Object.entries(WIN_BANDS).flatMap(([cls, groups]) => (groups[group] || []).map(([lo, hi, px]) => `(min-resolution: ${lo}dppx) and (max-resolution: ${hi}dppx) and ${REEL_CLASSES[cls]} ${px}px`)).join(', ')]));
// The Gem Rush win pictures: each winning symbol's halo or burst, built by the tools/assets/gemrush-*.sh recipes
const GEM_WIN_PICTURES = Object.fromEntries(
  Object.entries({ crown: 'crown-halo', star: 'star-burst', seven: 'seven-halo', cherry: 'ruby-halo', lemon: 'topaz-halo', grape: 'amethyst-halo', bell: 'emerald-halo', bar: 'bars-halo', diamond: 'diamond-halo' }).map(
    ([sym, name]) => [sym, `assets/symbols-3d/webp/${name}-288.webp`],
  ),
);

// the halos that also have a 128 px copy (`<name>-128.webp`), for the 114 device px cell of a 2x phone (sixty-third queue, item 1)
const WIN_128 = new Set(['emerald-halo', 'topaz-halo', 'ruby-halo', 'amethyst-halo', 'crown-halo']);
// the crown's halo has no 64 rung (queue 397 item 2, art lane, cross-lane change for the games lane): at 390 by 844, 1x its 64 copy reads 38.1 dB at 63 px, under the bar,
// and its 128 copy reads 51.0. At 2x (114 px) the 128 copy reads 43.9, the range the four gem halos above already accept, and it replaces the 80 KB 288 there.
const NO_64 = new Set(['crown-halo']);
// the `sizes` a win picture takes when its cell has none (the sins' SVG cells): a 57 px phone reel and the 146 px desktop reel
const WIN_SIZES = '(max-width: 600px) 57px, 146px';

// the colour the reel window takes a faint wash of on a win: the winning symbol's own halo colour (art lane, Vision item 3)
export const WIN_WASH = { crown: '200, 150, 255', star: '120, 240, 255', /* a star win is teal, as its tag and its stars are (round-forty-four OD, OH) */ seven: '190, 40, 80', cherry: '255, 80, 110', lemon: '255, 150, 60', grape: '160, 100, 255', bell: '120, 255, 170', bar: '255, 214, 90', diamond: '230, 245, 255' };
let washTimer = 0;

// three of these on the middle line of the first three drums is the anticipation cue (see spin)
const TOP_SYMBOLS = ['seven', 'diamond', 'bar'];

// Gem Rush's wins (art lane, 2026-11-23): coins lift off the winning cells and fly to the WIN counter, a few ringing as they land
function flyCoins(rl, wins, target) {
  if (reducedMotion()) return;
  const cells = [...new Map(wins.flatMap((w) => w.cells).map(([reel, row]) => [reel * 3 + row, [reel, row]])).values()].slice(0, 8);
  // when the last coin lands, the WIN cell flares once (css/motion.css, .landed)
  const cell = target.closest('.hud-cell');
  if (cell) {
    const lastLanding = 820 + (cells.length - 1) * 70;
    setTimeout(() => {
      cell.classList.add('landed');
      setTimeout(() => cell.classList.remove('landed'), 800);
    }, lastLanding);
  }
  const to = target.getBoundingClientRect();
  const tx = to.left + to.width / 2 - 20;
  const ty = to.top + to.height / 2 - 20;
  cells.forEach(([reel, row], i) => {
    const r = rl.reels[reel].el.getBoundingClientRect();
    const cellH = r.height / 3;
    const x0 = r.left + r.width / 2 - 20;
    const y0 = r.top + cellH * row + cellH / 2 - 20;
    // the Blender-rendered gold coin turning over: eight frames in one strip (tools/assets/gemrush-coin-spin.py), stepped through during the flight
    const coin = h('div', { class: wins.every((w) => w.type === 'scatter') ? 'gr-coin star' : 'gr-coin', 'aria-hidden': 'true' }); // a win of stars alone flies teal coins (round-forty-four OC)
    // the 2x screen takes the 640 px strip (each frame is 80 device px there; the 1024 px strip was 1.6 times that): the 1x and 3x screens keep the
    // 1024 px strip, the smallest one that holds the bar frame by frame (art lane, round 193, item EV; tools/assets/coin-spin-640.py)
    coin.style.backgroundImage = "image-set(url('assets/machine/coin-spin.webp') 1x, url('assets/machine/coin-spin-640.webp') 2x, url('assets/machine/coin-spin.webp') 3x)";
    coin.style.backgroundSize = '800% 100%';
    coin.style.backgroundRepeat = 'no-repeat';
    coin.style.left = `${x0}px`;
    coin.style.top = `${y0}px`;
    document.body.append(coin);
    const dx = tx - x0;
    const dy = ty - y0;
    const anim = coin.animate(
      [
        { transform: 'translate(0, 0) scale(0.5)', opacity: 0 },
        { transform: `translate(${dx * 0.2}px, -70px) scale(1.15)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.6)`, opacity: 1 },
      ],
      { duration: 820, delay: i * 70, easing: 'cubic-bezier(.35, 0, .4, 1)', fill: 'both' },
    );
    anim.onfinish = () => coin.remove();
    // the strip turns over once in the flight (reduced motion keeps the first frame)
    if (!reducedMotion()) coin.animate([{ backgroundPosition: '0% 50%' }, { backgroundPosition: '100% 50%' }], { duration: 820, delay: i * 70, easing: 'steps(7, end)', fill: 'both' });
    if (i < 4) setTimeout(() => sfx('coin'), 820 + i * 70); // the first four land with a ring
  });
}

// data-sym names the symbol, so the motion for the star and the crown can target them (css/motion.css)
const spriteImg = (file, alt, sym, forPaytable = false) => {
  const base = `assets/symbols-3d/webp/${file}`;
  // fifty-sixth queue, item 1 (art lane, 2026-12-03): the Paytable's icons are 48 CSS px, but the reel bands above sent them to the 384 master at
  // 1920 by 1080, 2x (4 times). They take their own `sizes` and their own URLs (`?pt`), so the browser's copy of a file is not shared with a reel
  // (the two rejected `sizes` changes leaked into the reels through one shared URL). The static server ignores the query.
  if (forPaytable) {
    const c = (s, w) => `${base}${s}.webp?pt ${w}w`;
    // art lane, cross-lane change for the games lane (queue 393 item 1): a 36 px phone icon at 2.625 dppx is 95 device px, and the 36 px sizes picked the 96 copy at 1.01 times
    // (six icons read 35 to 38 dB at 412 by 915). 40 px picks the 144 copy there (1.37 times); 1x, 2x and 3x pick the same copies as before (64, 96, 144).
    return h('img', { src: `${base}-96.webp?pt`, srcset: [file === 'diamond' ? null : c('-64', 64), c('-96', 96), c('-144', 144), c('-192', 192), c('-288', 288), c('', 384)].filter(Boolean).join(', '), sizes: (PAYTABLE_SIZES[PAYTABLE_GROUP[file]] ? PAYTABLE_SIZES[PAYTABLE_GROUP[file]] + ', ' : '') + '(max-width: 480px) 40px, (min-resolution: 1.2dppx) and (max-resolution: 1.4dppx) 52px, 48px', alt, draggable: 'false', 'data-sym': sym });
  }
  // the reel cell's drawn width, by band, so the browser picks the smallest copy that is not upscaled at 2x (art lane, round one hundred and
  // forty-seven SI). The zoom bands of Gem Rush (css/scene.css, 0.65 to 0.8 at 901 px and wider) shrink the cell, which the browser cannot see:
  // at 1280 by 800 the cell is 103 CSS px, and the old 160 px sizes picked the 384 px file (1.9 times). Measured: 57 px on a phone,
  // 95 px at 1280 by 720, 103 px at 1280 by 800 and 1024 by 768, 117 px at 1280 by 900, 125 px on a 768 by 1024 tablet, 146 px at 1920 by 1080
  // On a 1x desktop or tablet these five draw at 103 to 125 device px, and their 144 px copies measure 34.5 to 36.3 dB against the source
  // (the bar is 39 dB): they take the 192 px copy there, as the lobby's symbols do (art lane, round 191, item EL; tools/assets/sym-1x-psnr.py).
  // The 1x rule is first, so it wins on a 1x screen wider than a phone; the other screens keep the sizes below.
  const bands = '(max-width: 600px) 57px, (min-width: 901px) and (max-height: 740px) 95px, (min-width: 901px) and (max-height: 800px) 102.5px, (min-width: 901px) and (max-height: 900px) 117px, (max-width: 900px) 125px, 146px';
  // round 205, item ZU: the 568 by 320 window draws the reel's symbols at 90 CSS px, not 57, so its 2x copy was the 144 px file at 0.8 times
  // (30.7 dB). The SHORT band sends it to the 192 px copy (1.07 times at 2x). The sharp symbols also get a 128 px lossless copy on the 1x
  // desktops and the 1x tablet (the 117 and 125 px bands, 1.02 to 1.42 times). The phone bands keep the 144 px copy: a 1x phone is 130 px so
  // the 128 px copy is not picked, and a 2x phone is 72 px, which is 144 device px.
  const SHORT = '(min-width: 500px) and (max-width: 600px) and (max-height: 500px) 90px';
  // ninety-second queue, item 2 (art lane, 2026-12-03): the 1x phones draw the reel at 44 (320 wide), 51 (360) and 57 (390) device px, not 130,
  // so the 130 px band sent them to the 144 px copy (2.5 to 3.3 times). 57 px sends them to the 64 px copy (1.1 to 1.45 times).
  const PHONE_1X = '(max-resolution: 1.49dppx) and (max-width: 600px) 57px';
  const PHONE_2X = '(max-resolution: 2.49dppx) and (max-width: 600px) 72px';
  // twenty-fifth queue, item 2 (art lane, 2026-12-03): a 2x phone from 361 to 430 wide draws the reel at about 57 to 63 CSS px (56.9 at 390). The
  // 72 px band above sent it to the 144 copies, and at 114 device px the sharp symbols' 144 copies measure 34.3 dB (ruby) and 35.4 dB (amethyst).
  // Their 128 copies measure 42.8 to 44.3 dB at 114 px (ruby 44.3, amethyst 42.9, topaz 43.3, emerald 42.8), so this band sends them to 128.
  // The other symbols have no 128 copy and keep the 144 (diamond 43.3, bars 39.1, seven-gem 42.0, star 41.5 at 114 px).
  const MID_2X = '(min-resolution: 1.5dppx) and (max-resolution: 2.49dppx) and (min-width: 361px) and (max-width: 430px) 57px';
  // round 241, item XG (art lane): a 320 CSS px phone at 2x draws the symbols at 43.75 px (87.5 device px), so the 144 px copy was 1.65 times
  // that. The 96 px copies (tools/assets/symbol-96.py, lossless, 39.5 to 44.7 dB at 88 px) read 1.09 times there. This band comes before the
  // 2x phone band, so the narrow 2x phones take the 96 px copy and wider 2x phones keep the 144 px copy.
  const NARROW_2X = '(min-resolution: 1.5dppx) and (max-resolution: 2.49dppx) and (max-width: 360px) 52px';
  // queue 420 item 6 (art lane, cross-lane change for the games lane, 2026-12-04): a sideways 1x phone 601 to 700 wide draws the sharp symbols at 107 px
  // (0.16 of the width), and the 190 px clause below sent them to the 192 copies, 1.79 times. The 128 copies read 43.8 to 48.1 dB at 107 px (crown 43.8,
  // emerald 45.3, topaz 45.8, ruby 46.4, amethyst 45.2, bars 48.1), so this clause sends them to 128. At 139 px (an 844 wide phone) the 128 and 144 copies
  // read 35.9 to 41.5 dB, under the target, so the 844 wide phone keeps the 192 copies through the 190 px clause.
  const SIDEWAYS_1X_601 = '(min-width: 601px) and (max-width: 700px) and (max-resolution: 1.49dppx) and (max-height: 500px) 107px';
  // queue 430 item 9 (art lane, cross-lane change for the games lane, 2026-12-04): a 1x sideways phone from 701 to 900 px wide (844 by 390, a 139 device px
  // reel box) asked for 125 px through `bands`, so the diamond drew its 144 copy (38.8 dB, under the bar), and the sharp symbols' 190 px clause drew the 224
  // copies at 1.62 times. This clause asks for 146 px, so the 160 copies draw the reel at 1.15 times.
  const SIDEWAYS_1X_701 = '(min-width: 701px) and (max-width: 900px) and (max-resolution: 1.09dppx) and (max-height: 500px) 146px';
  // queue 430 item 24 (art lane, cross-lane change for the games lane, 2026-12-04): on a sideways window 701 to 760 px wide at density 1.5 and up, the reel's
  // box is 0.163 of the window's width (113 CSS px at 700, 124 at 760), and the diamond's `bands` clause (125 px) drew its 224 copy at 222 device px (1.01 times,
  // 38.6 dB, under the bar). This clause sizes the diamond at 16.3vw, and the 222 copy in its srcset is the copy for the 760 px window at 1.79. Only the diamond.
  // The 601 to 700 windows keep the 125 px request: at 1.5 the 16.3vw size would take the 160 copy (41.4 dB) where the 224 reads 51.1.
  const SIDEWAYS_2X_701 = '(min-resolution: 1.5dppx) and (min-width: 701px) and (max-width: 760px) and (max-height: 500px) 16.3vw';
  // queue 430 item 23 (art lane, cross-lane change for the games lane, 2026-12-04): on a sideways window 601 to 760 px wide at density 1.25 to 1.49 the reel's
  // box is 0.163 of the window's width (96 CSS px at 601, 124 at 760). The star and the seven gem asked for 125 px through `bands`, and their 192 copies drew
  // 120 device px on 601 by 340 at 1.25x, 1.6 times (picture-sizes). 16.3vw sends them to the 144 copies there (1.2 times) and keeps 192 at 760 (1.24 times).
  // Not the diamond: 16.3vw sent it to its 144 copy at 700 by 390 (37.4 dB, under the bar; its 160 copy reads 41.9), so the diamond keeps `bands`.
  const SIDEWAYS_125_601 = '(min-resolution: 1.25dppx) and (max-resolution: 1.49dppx) and (min-width: 601px) and (max-width: 760px) and (max-height: 500px) 16.3vw';
  // queue 430 item 34f (art lane, cross-lane change for the games lane, 2026-12-05): on 601 to 700 px sideways windows at density 1.15 to 1.24 the diamond, the
  // seven-gem and the star fell through to `bands` (125 px, 1.19 times their 16vw box), so the browser took the 192 copy at 1.57 times its 122 device px box
  // (640 by 340 at 1.19x; the 192 copies read 49.7 to 54.8 dB there, so the ratio was the flag, not the quality). 16vw is the box; the 144 copy is the smallest
  // candidate that holds it, so the sizes clause asks for that box and no more.
  // The clause stops at 1.19x: at 1.24x (700 by 390) the diamond's 143 copy is 1 to 3 percent off its 140 px box and reads 39.6 dB, so 1.2x and up keep the 192 copies.
  // The diamond has its own clause up to 645 wide (below): at 700 by 390 at 1.19x its 143 copy reads 39.6 dB at 135 px, where the 192 copy read 48.1.
  // queue 430 item 34k (art lane, cross-lane change for the games lane, 2026-12-05): on 601 to 700 px sideways windows at density 1.15 to 1.19 the sharp symbols'
  // sizes clause (`SIDEWAYS_1X_601`) asks 107 px, but the reel box is 16vw (135 device px at 700 by 390 at 1.19x), so the 128 copy drew at 1.05 times and read
  // 37.0 to 38.2 dB (the 128 copies). This clause asks the box for the sharp symbols; the 143 copy is the candidate it takes there.
  // From 641 wide: at 601 to 640 the 16vw box is 114 to 122 device px, and the browser takes the crown's 117 copy at 114 px (38.8 dB, under the bar, where its 128 copy read 42.3).
  const SHARP_119_601 = '(min-resolution: 1.15dppx) and (max-resolution: 1.19dppx) and (min-width: 641px) and (max-width: 700px) and (max-height: 500px) 16vw';
  const SIDEWAYS_119_601 = '(min-resolution: 1.15dppx) and (max-resolution: 1.19dppx) and (min-width: 601px) and (max-width: 700px) and (max-height: 500px) 16vw';
  const DIAMOND_119_601 = '(min-resolution: 1.15dppx) and (max-resolution: 1.19dppx) and (min-width: 601px) and (max-width: 645px) and (max-height: 500px) 16vw';
  // queue 430 item 35 (art lane, cross-lane change for the games lane, 2026-12-04): at density 2.5 to 2.79 on a sideways window 601 to 700 wide the reel is 98 to 114 CSS px
  // (245 to 318 device px), and bands asked for 125 px, so the 384 copy drew at 1.6 times its box at 601 by 340 at 2.5x. The 288 copy is in every srcset and reads
  // 1.18 times its box at 601 and 0.91 at 700 by 390 at 2.79x (the ratio floor is 0.9).
  const SIDEWAYS_25_601 = '(min-resolution: 2.5dppx) and (max-resolution: 2.79dppx) and (min-width: 601px) and (max-width: 700px) and (max-height: 500px) 16.3vw';
  // queue 430 item 25 (art lane, cross-lane change for the games lane, 2026-12-04): the diamond on a sideways window 731 to 760 px wide at density 1.25 to 1.49
  // draws 148 to 155 device px. Its 160 copy drew 155 px at 1.03 times (39.0 dB, under the bar), and a 155 copy drew 148 to 150 px at 1.03 to 1.05 times (39.0 to 39.7 dB).
  // A 130 px request (162.5 device px at 1.25) is above the 160 copy, so the browser takes the 222 copy there, 1.43 to 1.50 times the box: 50.5 to 51.2 dB at
  // 148 to 155 px. The 730 window and below keep `bands`. Only the diamond.
  const SIDEWAYS_125_731 = '(min-resolution: 1.25dppx) and (max-resolution: 1.49dppx) and (min-width: 731px) and (max-width: 760px) and (max-height: 500px) 130px';
  // queue 430 item 26 (art lane, cross-lane change for the games lane, 2026-12-04): the sharp symbols on a sideways window 601 to 700 wide at density 1.25 to 1.49
  // asked for 107 px (`SIDEWAYS_1X_601`, which has no density floor), so at 1.25x the 144 copies drew the reel at 1.01 times (crown 38.4 dB at 142 px on 700 by 390),
  // and at 1.49x the 160 copies drew it at 0.95 times, upscaled (crown 37.6, emerald 38.1 at 169 px). 116 px asks for 145 device px at 1.25x (the 160 copy, 1.13 times
  // at 700 by 390). Measured at 1.49x the 224 copy reads 48 to 55 dB, but at 601 wide it is 1.57 times the box (picture-sizes), so the clause stops at 1.37x:
  // density 1.375 and up keep `SIDEWAYS_1X_601` (107 px), as before. The 700 by 390 at 1.49x read under the bar (37.6 to 38.7 dB) and is a new queue item.
  // Density 1 and below keep `SIDEWAYS_1X_601`.
  const SIDEWAYS_125_SHARP_601 = '(min-resolution: 1.25dppx) and (max-resolution: 1.37dppx) and (min-width: 601px) and (max-width: 700px) and (max-height: 500px) 116px';
  // queue 430 item 27 (art lane, cross-lane change for the games lane, 2026-12-04), revised for item 29 (2026-12-04): the diamond on a sideways window 601 to 645 wide
  // asked for 125 CSS px, and the srcset has no 160 copy now (art queue 421 put the 192 there), so bands took the 192 copy at 1.25x, 1.5 to 1.6 times at 601 to 625 wide.
  // 107 px takes the 144 copy where its box is at least 1.1 times (1.25 to 1.29x on 601 to 645 wide, and 1.3 to 1.374x on 601 to 620 wide: 645 by 360 at 1.33x read 39.0 dB
  // at 1.04 times), and the 192 copy above 1.375x (1.2 to 1.5 times). 1.3 to 1.374x on 621 to 645 wide keeps bands (the 192 copy at 1.4 to 1.5 times). Only the diamond.
  const DIAMOND_601_129 = '(min-resolution: 1.25dppx) and (max-resolution: 1.29dppx) and (min-width: 601px) and (max-width: 645px) and (max-height: 500px) 107px';
  const DIAMOND_13_601_620 = '(min-resolution: 1.3dppx) and (max-resolution: 1.374dppx) and (min-width: 601px) and (max-width: 620px) and (max-height: 500px) 107px';
  const DIAMOND_601_1375 = '(min-resolution: 1.375dppx) and (max-resolution: 1.49dppx) and (min-width: 601px) and (max-width: 645px) and (max-height: 500px) 107px';
  // queue 430 item 28 (art lane, cross-lane change for the games lane, 2026-12-04): the sharp six on a sideways window 670 to 700 wide at density 1.375 to 1.49
  // drew their 160 copies at 1.03 to 1.1 times at 1.375x (crown 40.4, emerald 40.5 at 156 px at 700 wide) and upscaled at 1.49x (emerald, amethyst, topaz and crown 37.5 to
  // 38.8 dB at 161 px at 670 wide). 125 px asks for 172 to 186 device px, so the 224 copy draws the reel at 1.33 to 1.49 times. Below 670 wide the 224 copy is 1.5 times
  // or more (picture-sizes; the box is 0.162 of the width times the density). From 680 wide at 1.375x the 224 copy is 1.48 times; at 670 to 679 wide it needs 1.4x or
  // more (1.46 to 1.48 times), and 1.375 to 1.399x there keeps the 160 copy (41.4 to 46.0 dB at 148 px on 670 wide). Only the sharp six.
  const SHARP_1375_680 = '(min-resolution: 1.375dppx) and (max-resolution: 1.49dppx) and (min-width: 680px) and (max-width: 700px) and (max-height: 500px) 125px';
  const SHARP_14_670 = '(min-resolution: 1.4dppx) and (max-resolution: 1.49dppx) and (min-width: 670px) and (max-width: 679px) and (max-height: 500px) 125px';
  // queue 421 item 1 (art lane, cross-lane change for the games lane, 2026-12-04): at 1.25x on a 1920 by 1080 window the sharp symbols draw 146 CSS px
  // (183 device px). The 190 px clause below was written for 1x, and at 1.25x it asked for 237 device px, so the browser took the 288 copy (1.57 times).
  // Its density is now 1x only (max 1.1 dppx), so 1.25x takes the `bands` box: 146 px at 1920 by 1080, and the 192 copies there read 40.5 to 44.7 dB
  // at 183 px (1.05 times; crown 40.5 is under the 41 target and over the 39 bar).
  // queue 421 item 5 (art lane, cross-lane change for the games lane, 2026-12-04): at 1.25x on a 1280 by 720 window the zoom of 0.65 (css/scene.css,
  // windows up to 740 px high) draws the sharp symbols at 95 CSS px, 119 device px, but the 117 px clause below asked for 146 device px and took the 192
  // copy, 1.61 times. A 1.1 to 1.49 density clause for 901 px wide and up to 740 px high sends them the 95 px box instead, so the 128 copy draws them at
  // 1.08 times: crown 40.6, emerald 41.5, amethyst 41.6, topaz 42.0, ruby 43.1 and bars 44.8 dB at 119 px. The 1x clause is unchanged.
  // queue 430 item 1 (art lane, cross-lane change for the games lane, 2026-12-04): the 190 px clause caught every 1x window 500 px wide and up, so a
  // 1920 by 1080 window at 1x asked for 190 px and drew the sharp symbols at 146 device px. With the 224 copy that is 1.53 times (over the 1.5 limit);
  // the 192 copy had served it at 1.32 times. The clause now stops at 900 px, so a 1x desktop above 900 px takes the 146 px fallback (the 160 copy,
  // 1.10 times). Tablets from 601 to 900 px keep the 190 px request.
  // queue 430 item 10 (art lane, cross-lane change for the games lane, 2026-12-04): a 1x tablet (601 to 900 px wide, 501 px tall and up) asked the sharp
  // symbols for 125 px, and their 128 copies read 39.3 to 43.0 dB there (crown 39.3, topaz 40.9, amethyst 40.4, emerald 40.3, ruby 41.6, bars 43.0). 130 px
  // takes the 144 copies (1.15 times), which read 42.9 to 47.3 dB at 125 px. Density 1.09 or less only: the 1.25x tablet keeps its 125 px request.
  const baseSizes = SHARP_AT_1X.has(file)
    ? `(min-resolution: 1.1dppx) and (max-resolution: 1.49dppx) and (min-width: 901px) and (max-height: 740px) 95px, (max-resolution: 1.49dppx) and (min-width: 901px) and (max-height: 900px) 117px, (max-resolution: 1.09dppx) and (min-width: 601px) and (max-width: 900px) and (min-height: 501px) 130px, (max-resolution: 1.49dppx) and (min-width: 601px) and (max-width: 900px) and (min-height: 501px) 125px, ${SHORT}, ${PHONE_1X}, ${NARROW_2X}, ${MID_2X}, ${PHONE_2X}, ${SIDEWAYS_125_SHARP_601}, ${SHARP_1375_680}, ${SHARP_14_670}, ${SHARP_119_601}, ${SIDEWAYS_1X_601}, ${SIDEWAYS_1X_701}, (min-width: 500px) and (max-width: 900px) and (max-resolution: 1.1dppx) 190px, ${SIDEWAYS_25_601}, ${bands}`
    : `${SHORT}, ${PHONE_1X}, ${NARROW_2X}, ${MID_2X}, ${PHONE_2X}, ${SIDEWAYS_1X_701}, ${file === 'diamond' ? `${SIDEWAYS_125_731}, ${SIDEWAYS_2X_701}, ${DIAMOND_601_129}, ${DIAMOND_13_601_620}, ${DIAMOND_601_1375}, ` : `${SIDEWAYS_125_601}, `}${SIDEWAYS_25_601}, ${file === 'diamond' ? DIAMOND_119_601 : SIDEWAYS_119_601}, ${bands}`;
  // the desktop reel's density bands (REEL_BANDS) come first. The bars share the gems' table (queue 573 item 48, art lane, cross-lane change for the games lane,
  // 2026-12-06): without it they read 40.0 to 40.9 dB at 255 of 10,001 densities from 1.0x to 2.0x on windows up to 740 px high and 192 on 801 to 900 px high.
  const reelBands = file === 'diamond' ? REEL_SIZES.diamond : file === 'crown' ? REEL_SIZES.crown : file === 'star' ? REEL_SIZES.star : file === 'seven-gem' ? REEL_SIZES.sevengem : SHARP_AT_1X.has(file) ? REEL_SIZES.gems : '';
  const sizes = reelBands ? `${reelBands}, ${baseSizes}` : baseSizes;
  // ninety-second queue, item 3 (art lane): the 64 px copy serves the 1x phone's 57 device px reel (1.12 times), where the 96 px copy was 1.68
  // queue 428 item 11 (art lane, cross-lane change for the games lane, 2026-12-04): the sharp symbols and the diamond drop their 192 copy. At 191 device px
  // (1280 by 720 at 2x) the 192 copies read under 39 dB; the 224 copy reads 44.9 to 49.8 dB there, and the 160 copy serves the 145 to 160
  // boxes (42.2 to 46.3 dB at 145 px). The new copies are lossless and checked by tools/assets/symbol-160-224.py; the diamond's 224 is the lobby's copy, measured as it stands.
  // queue 430 item 14 (art lane, cross-lane change for the games lane, 2026-12-04): the diamond at 95 device px (1280 by 720 at 1x) drew the 96 copy
  // resampled by 1 percent, which reads 35.3 dB; the lossless 95 copy reads 67.3 dB there, and 39.1 dB at 88 px (the 96 copy: 39.5). Only the diamond.
  // queue 430 item 37 (art lane, cross-lane change for the games lane, 2026-12-04): the crown at 111 device px (1280 by 720 at 1.16x) drew the 114 copy
  // resampled by 2.7 percent, which reads 38.5 dB there. A lossless 111 copy (crown-111.webp, tools/assets/crown-111-lossless.py) is added to the crown's
  // sharp srcset only, ahead of the 114 copy; it reads 65.4 dB at 111 px.
  // queue 570 item 1 (art lane, cross-lane change for the games lane, 2026-12-05): the crown at 126 device px (680 by 380 at 1.15x) took the 128 copy, resampled
  // by 1.6 percent, and read 37.8 dB, under the bar; the crown at 135 (700 by 390 at 1.19x) took the 143 copy and read 40.6. Exact 124 and 126 copies (131 and 135 were tried and taken out: see the sentence below)
  // (crown-124 and -126 .webp, tools/assets/crown-124-126-lossless.py) are added to the sharp srcset. A 131 or 135 copy cannot be added: at 700 by 390 at 1.15x the request is 128.8 px and the box 130, and at 680 by 380 at 1.19x the request is 129.5 and the box 131, so the smallest candidate at or above each request is the copy drawn at the wrong size (a 131 copy at 130 px read 37.0 dB, a 135 copy at 130 px 39.6 and at 131 px 39.8). The 700 by 390 crown at 1.19x (135 px, 40.6 dB) stays on the 143 copy until a sizes split by density exists.
  // queue 573 item 18 (art lane, cross-lane change for the games lane, 2026-12-05): the crown at 118 device px (1280 by 720 at 1.235 and 1.24x) took the 119 copy,
  // resampled by 1.7 percent, and at 123 px (1280 by 720 at 1.29x) the 124 copy, resampled by 0.8 percent; both read 36.9 dB. Exact 118 and 123 copies
  // (crown-118 to -123 .webp, tools/assets/crown-118-123-lossless.py) are added to the sharp srcset. The box is the request rounded up, so an exact copy at each box serves it:
  // a 123 copy alone read 39.1, 37.8 and 37.0 dB at the 120, 121 and 122 boxes (1.255x, 1.27x, 1.28x). The 124 copy keeps its 124 box (1.295x reads 66.1 dB).
  // queue 573 item 32 (art lane, cross-lane change for the games lane, 2026-12-05): the sideways crown at 115 and 116 device px (1280 by 720 at 1.21x and 1.22x,
  // 95 CSS px times the density) took the 117 copy, resampled by 1.7 and 0.9 percent, and read 37.3 and 36.7 dB. Exact 115 and 116 copies
  // (crown-115 and -116 .webp, tools/assets/crown-115-116-lossless.py) are added to the sharp srcset, so the 115 and 116 requests take their own boxes.
  const srcset = SHARP_AT_1X.has(file)
    ? `${file === 'crown' ? `${base}-57.webp 57w, ` : ''}${base}-64.webp 64w, ${base}-96.webp 96w, ${base}-128.webp 128w, ${base}-143.webp 143w, ${base}-144.webp 144w, ${base}-160.webp 160w, ${file === 'crown' ? `${base}-110.webp 110w, ${base}-111.webp 111w,${base}-114.webp 114w, ${base}-115.webp 115w, ${base}-116.webp 116w, ${base}-117.webp 117w,${base}-118.webp 118w, ${base}-119.webp 119w, ${base}-120.webp 120w, ${base}-121.webp 121w, ${base}-122.webp 122w, ${base}-123.webp 123w, ${base}-124.webp 124w, ${base}-126.webp 126w, ${base}-146.webp 146w, ${base}-154.webp 154w, ${base}-220.webp 220w, ` : ''}${base}-224.webp 224w, ${base}-288.webp 288w, ${base}.webp 384w`
    : file === 'diamond'
      ? `${base}-57.webp 57w, ${base}-64.webp 64w, ${base}-95.webp 95w, ${base}-96.webp 96w, ${base}-143.webp 143w, ${base}-144.webp 144w, ${base}-192.webp 192w, ${base}-220.webp 220w, ${base}-222.webp 222w, ${base}-224.webp 224w, ${base}-288.webp 288w, ${base}.webp 384w`
      : `${base}-64.webp 64w, ${base}-96.webp 96w, ${base}-144.webp 144w, ${base}-192.webp 192w, ${base}-288.webp 288w, ${base}.webp 384w`;
  return h('img', { src: `${base}-288.webp`, srcset, sizes, alt, draggable: 'false', 'data-sym': sym });
};

// a sin machine's seal (its scatter) rings the chime of its own note, so each sin sounds different; other wins sound as the kit does
const sinSound = (wins, idx) => {
  if (wins.every((w) => w.type === 'scatter')) sfx('chime', idx);
  else sfx(wins.some((w) => w.type === 'line' && w.symbol === 'crown') ? 'bonus' : 'win', wins.length);
};
export function mount(root, ctx) {
  const title = ctx.title ?? 'GEM RUSH';
  // Gem Rush returns 101% (GEM_PAYTABLE); the boosted variant passes its own paytable (102%); the other default machines keep 99%
  const pay = ctx.pay ?? (title === 'GEM RUSH' ? GEM_PAYTABLE : PAYTABLE);
  const scatterPay = ctx.scatterPay ?? (title === 'GEM RUSH' ? GEM_SCATTER_PAY : SCATTER_PAY);
  const labels = ctx.labels ?? LABEL;
  const files = ctx.files ?? {};
  const dir = ctx.assetDir ?? 'assets/symbols';
  // The base Gem Rush and its Boost (the same machine, its own title and paytable) get the HD sprites and the machine dressing;
  // the sins keep their own symbols and look.
  const gemRush = title === 'GEM RUSH' || title === 'GEM RUSH BOOST';
  const sinIndex = typeof ctx.sinIndex === 'number' ? ctx.sinIndex : null; // set by a sin's machine (js/games/sins.js)
  const img = gemRush
    ? (name) => spriteImg(GEM_SPRITES[name] ?? name, labels[name] || name, name)
    : (name) => h('img', { src: `${dir}/${files[name] ?? name}.svg`, alt: labels[name] || name, draggable: 'false', 'data-sym': name });
  const heading = ctx.heading ?? (title === 'GEM RUSH' ? 'Gem Rush' : 'Gem Rush Boost');
  const { store } = ctx;
  let betIdx = 2;
  let busy = false;
  let grid = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));

  const rl = createReels({ img, filler: rndSym, onStop: gemRush ? (i) => sfx('reelstop', i) : null });
  grid.forEach((col, i) => rl.rest(i, col));

  const betEl = h('span', { class: 'bet-amount', text: fmt(BETS[betIdx]) });
  const winEl = h('span', { class: 'win-amount', text: fmt(0) });
  const spinBtn = h('button', { class: 'btn-spin', text: 'SPIN', onclick: () => controls.press() });

  // the TOTAL BET stack shows one coin on the low bets and three on the middle ones; the five-coin stack is the default (art lane, round-sixty-one item PV; css/scene.css)
  function syncStack() {
    if (!gemRush) return;
    const cell = betEl.closest('.hud-cell');
    const bet = BETS[betIdx];
    cell?.classList.toggle('stack-1', bet <= 200);
    cell?.classList.toggle('stack-3', bet >= 500 && bet <= 1000);
  }
  function setBet(delta) {
    if (busy || controls.isAuto()) return;
    betIdx = Math.max(0, Math.min(BETS.length - 1, betIdx + delta));
    betEl.textContent = fmt(BETS[betIdx]);
    syncStack();
    if (gemRush) {
      // the bet's coin stack shines once on each change (css/scene.css, .bumped; art lane, round-three item J)
      const cell = betEl.closest('.hud-cell');
      cell?.classList.remove('bumped');
      void cell?.offsetWidth; // restart the shine on a quick second change
      cell?.classList.add('bumped');
    }
  }

  // the Auto spins note says what the machine keeps: Gem Rush pays back more than it takes (101%), so the note says so
  const keepLine = pay === GEM_PAYTABLE ? 'On average the machine pays back about ₿101 for every ₿100 you put through it.' : pay !== PAYTABLE ? 'On average the machine pays back about ₿102 for every ₿100 you put through it.' : undefined;
  const controls = createPlayControls({ ctx, spin, spinBtn, getBet: () => BETS[betIdx], keepLine });
  // Boost's stage carries the class boost, for its own warm backdrop (round-forty-eight RA; css/scene.css)
  const kit = buildStage({ theme: (ctx.theme ?? 'gem') + (title === 'GEM RUSH BOOST' ? ' boost' : ''), title, tagline: ctx.tagline ?? 'Match 3 or more from the left on any of 10 lines.', reelsEl: rl.reelsEl, winEl, betEl, spinBtn, bump: setBet, store, tools: controls.el });
  syncStack(); // the stack's size for the starting bet
  if (gemRush) {
    kit.stage.classList.add('machine-gem-rush');
    // the title is a picture now (tools/assets/gemrush-logo.py): the text is decoration, and the screen-reader heading (h1.sr) names the game
    kit.stage.querySelector('.logo')?.setAttribute('aria-hidden', 'true');
  }
  controls.attach(kit.cabinet);

  // the count and its name stay on one line when the win line wraps (a no-break space, art lane round-eighty item V82-B)
  const describe = (w) => (w.type === 'scatter' ? `${w.count} ${labels.star ?? 'Stars'}` : `${w.count}× ${labels[w.symbol]}`);
  // a win of stars alone is titled by its count under the card's title, "5 Stars" (round-thirty-nine item IE)
  const starSub = (wins) => (wins.length && wins.every((w) => w.type === 'scatter') ? `${wins[0].count} Stars` : null);

  // Gem Rush's win sounds (art lane, 2026-11-23): a star scatter shimmers, the crown wild fanfares, and any other win rings its
  // top gem and stings by how big it is (x3 and up, x10, x30).
  const GEM_RING = { cherry: 0, lemon: 1, grape: 2, bell: 3, diamond: 4 };
  const gemWinSound = (wins, mult) => {
    if (wins.every((w) => w.type === 'scatter')) return sfx('shimmer');
    if (wins.some((w) => w.type === 'line' && w.symbol === 'crown')) return sfx('royal');
    const top = wins.filter((w) => w.type === 'line').reduce((a, w) => (SYMBOLS.indexOf(w.symbol) > SYMBOLS.indexOf(a) ? w.symbol : a), 'cherry');
    sfx('gemring', GEM_RING[top] ?? 4);
    sfx('tier', mult >= 30 ? 4 : mult >= 10 ? 3 : mult >= 3 ? 2 : 1);
  };

  /** Plays one round. Resolves { spun, bet, total, feature } so an Auto run can decide whether to keep going. */
  async function spin({ auto = false } = {}) {
    if (busy) return { spun: false };
    if (!ctx.ensurePlayable()) return { spun: false };
    const bet = BETS[betIdx];
    if (!store.placeBet(bet)) {
      toast('Not enough crypto tokens for that bet. Lower it.');
      return { spun: false };
    }
    busy = true;
    controls.busy(true);
    spinning(kit.cabinet, true);
    clearWins(kit, rl);
    // the WIN counter's coin heap stays on after its big win, until the next spin clears it (art lane, round 161 WA)
    kit.cabinet.classList.remove('crown-win', 'star-win', 'pile-s', 'pile-m', 'pile-l');
    kit.winLines.textContent = 'Spinning…';
    kit.winLines.classList.remove('star');
    countUp(winEl, 0, 200);

    const p = pace();
    const next = gridAt([0, 0, 0, 0, 0].map(() => randInt(STRIP_LENGTH)));
    const base = reducedMotion() ? Math.min(120, p.reel) : p.reel;
    // anticipation (Gem Rush): the top symbols across the first three drums on the middle line make the last drum turn slowly,
    // with a riser under it. It is a cue only: the result is the same whether or not it plays.
    const anticipate = gemRush && !reducedMotion() && TOP_SYMBOLS.some((sym) => next.slice(0, 3).every((col) => col[1] === sym || col[1] === 'crown'));
    const slow = anticipate ? 900 : 0;
    if (gemRush) sfx('ratchet', base + 4 * p.stagger + slow); // the drum ratchets until the last reel stops
    if (anticipate) {
      kit.cabinet.classList.add('anticipate');
      setTimeout(() => sfx('tension', slow), base + 4 * p.stagger);
    }
    await Promise.all(next.map((col, i) => rl.spinReel(i, col, grid[i], base + i * p.stagger + (i === 4 ? slow : 0))));
    kit.cabinet.classList.remove('anticipate');
    grid = next;

    const result = evaluate(grid, bet, pay, scatterPay);
    if (result.total > 0) {
      store.payout(result.total);
      const quiet = isQuietWin(result.total, bet);
      showWins(kit, rl, result.wins, { quiet, sound: gemRush ? (w) => gemWinSound(w, result.total / bet) : sinIndex !== null ? (w) => sinSound(w, sinIndex) : null });
      if (gemRush) labelWins(kit, rl, result.wins, fmt, quiet); // the amount of each line win, on its middle cell (the art lane's target 3)
      if (gemRush && !quiet) {
        // the reel window takes a faint wash of the top line win's colour, which fades back (css/scene.css, .reels.wash)
        // a win of stars alone washes teal (round-forty-four OH)
        const top = result.wins.filter((w) => w.type === 'line').sort((a, b) => b.amount - a.amount)[0] ?? (result.wins.length && result.wins.every((w) => w.type === 'scatter') ? { symbol: 'star' } : undefined);
        if (top && WIN_WASH[top.symbol]) {
          rl.reelsEl.style.setProperty('--wash', WIN_WASH[top.symbol]);
          rl.reelsEl.classList.remove('wash');
          void rl.reelsEl.offsetWidth; // restart the wash if one is still fading
          rl.reelsEl.classList.add('wash');
          clearTimeout(washTimer);
          washTimer = setTimeout(() => rl.reelsEl.classList.remove('wash'), 2100);
        }
      }
      // a winning symbol shows its picture: the gems' halos and the crown, star and seven (gemrush-*.sh), or a sin machine's own glow
      // (ctx.winPictures, from sins.js); srcset is dropped so the new src is used
      const winPictures = ctx.winPictures ?? (gemRush ? GEM_WIN_PICTURES : null);
      if (winPictures) {
        for (const w of result.wins) {
          for (const [reel, row] of w.cells) {
            const cell = rl.cell(reel, row);
            const picture = winPictures[cell?.dataset.sym];
            if (picture) {
              cell.removeAttribute('srcset');
              cell.src = picture;
              // sixty-third queue, item 1 (art lane): a win picture takes a srcset of its own. The 128 copy only for the four halos that have one
              // (WIN_128: at 390 by 844, 2x the halo draws 114 device px, where their 288 reads 38.8 to 39.7 dB; the 128 copy reads 43.8 to 46.2).
              // Every picture ends in its 384 master: at 1920 by 1080, 2x the 288 draws 293 to 322 px and reads 33.6 to 38.1 dB, while the master
              // is in band there (1.19 to 1.31 times). The master is `<name>.webp` or the sin's `<name>-win.webp`, the 288 name with its size dropped.
              const name = picture.split('/').pop().replace('-288.webp', '');
              const master = picture.replace('-288.webp', '.webp');
              // sixty-sixth queue, item 1 (art lane): at 1366 by 768, 2x a halo draws 206 device px, where its 288 reads 35.6 to 40.2 dB (diamond 38.0).
              // The Gem Rush halos (`-halo`) therefore skip the 288: their 192 copy (51 to 54 dB at 103 and 114 px) covers the sizes below 192,
              // and anything 206 px or above takes the 384 master, which is the reference. The star burst and the sins keep the 288 rung.
              const isHalo = name.endsWith('-halo');
              // seventy-first queue, item 1 (art lane): the halos' 64 copy serves the 320 and 390 1x cells (44 and 57 device px, 41.6 to 52.1 dB),
              // where the 128 and 192 copies were 2.2 to 4.4 times; each 64 copy is 5.7 to 7.2 KB against 20 to 40 KB for those.
              const ladder = [
                isHalo && !NO_64.has(name) ? `${picture.replace('-288.webp', '-64.webp')} 64w` : null,
                WIN_128.has(name) ? `${picture.replace('-288.webp', '-128.webp')} 128w` : null,
                // art lane, queue 164 (cross-lane change): the diamond halo's 192 copy reads 36 to 37 dB at 191 to 206 px (sharp edges, a sub-pixel
                // shift at any width but 192), so the diamond takes its lossless 288 (43 to 54 dB from 103 to 234 px) in that slot instead.
                // art lane, queues 170 and 174 (cross-lane change): every halo takes its lossless 288 in this slot. Their 192 copies read 33 to 41 dB
                // against the truth from 103 to 234 px (the 192 grid misaligns at any width but 192), and the lossy masters read 33 to 40 dB at 234 to 293 px;
                // the lossless 288 and 384 master read 48 to 55 dB and exact, so the halos draw from them.
                `${picture} 288w`,
                `${master} 384w`,
              ];
              cell.srcset = ladder.filter(Boolean).join(', ');
              // queue 573 item 64 (art lane): the win picture's own density bands (WIN_BANDS) come ahead of the reel symbol's `sizes`, kept in `data-reel-sizes` so a cell that
              // two wins pay through is not prefixed twice (the next spin builds new cells)
              const winBands = gemRush ? WIN_BAND_SIZES[WIN_GROUP[cell.dataset.sym]] : '';
              if (winBands) {
                cell.dataset.reelSizes ??= cell.getAttribute('sizes') ?? '';
                cell.setAttribute('sizes', cell.dataset.reelSizes ? `${winBands}, ${cell.dataset.reelSizes}` : winBands);
              }
              // seventy-fourth queue, item 1 (art lane): the sins' cells are SVG symbols with no `sizes`, so the browser took the glow as 100 vw
              // wide and drew the 384 master on a 320 px phone (a 7 times ratio). A cell without `sizes` takes the reel's band here.
              if (!cell.hasAttribute('sizes')) cell.setAttribute('sizes', WIN_SIZES);
            }
          }
        }
      }
      // a big win (ten times the bet or more) makes the whole cabinet rumble (css/motion.css, .big-win)
      // a crown wild line tints the plaque's halo gold and violet, so the wild stands apart (css/motion.css, .crown-win)
      if (gemRush && result.wins.some((w) => w.type === 'line' && w.symbol === 'crown')) kit.cabinet.classList.add('crown-win');
      // a win of stars alone glows the WIN counter teal, as a crown win glows it violet (round-forty-four OE)
      if (gemRush && result.wins.length && result.wins.every((w) => w.type === 'scatter')) kit.cabinet.classList.add('star-win');
      if (gemRush && result.total >= bet * 10) {
        kit.cabinet.classList.remove('big-win', 'pile-s', 'pile-m', 'pile-l');
        void kit.cabinet.offsetWidth; // restart the rumble if one is already running
        kit.cabinet.classList.add('big-win');
        // the coin heap on the WIN counter is sized by the win: small under 30x the bet, medium under 100x, and the large picture from 100x (tools/assets/gemrush-pile.py)
        const pile = result.total >= bet * 100 ? 'pile-l' : result.total >= bet * 30 ? 'pile-m' : 'pile-s';
        if (pile) kit.cabinet.classList.add(pile);
        // the rumble ends at 2.2 s; the heap stays until the next spin (the big-win card covers the counter for 3.8 s, so a heap that cleared with the rumble was never seen)
        setTimeout(() => kit.cabinet.classList.remove('big-win'), 2200);
      }
      countUp(winEl, result.total, p.count);
      if (gemRush) flyCoins(rl, result.wins, winEl);
      if (quiet) {
        kit.winLines.textContent = quietLine(result.total, bet);
        kit.winLines.classList.remove('star');
      } else {
        const shown = result.wins.slice(0, 3).map(describe).join(' · ');
        // a cell that several wins pay through says so, since its one tag is their sum (round-forty-one item KD)
        const oneCell = gemRush ? mostWinsOneCell(result.wins) : 0;
        kit.winLines.textContent = shown + (result.wins.length > 3 ? ` · +${result.wins.length - 3} more` : '') + (oneCell >= 2 ? ` · ${oneCell}\u00a0wins on one cell` : '');
        kit.winLines.classList.toggle('star', result.wins.every((w) => w.type === 'scatter')); // a win of stars alone sets its line in the star's teal (round-forty-four OR)
        const mult = result.total / bet;
        if (mult >= 10) {
          coinShower(mult >= 30 ? 150 : 90, result.wins.length && result.wins.every((w) => w.type === 'scatter') ? 'star' : null); // a win of stars alone showers teal coins (round-forty-six PC)
          // the card's rays take the top line win's colour (the same table as the reel wash)
          // a win of stars alone takes the star's teal (round-forty-four OD)
          const topSym = result.wins.filter((w) => w.type === 'line').sort((a, b) => b.amount - a.amount)[0]?.symbol ?? (result.wins.length && result.wins.every((w) => w.type === 'scatter') ? 'star' : undefined);
          // Gem Rush has a third tier: SUPERB WIN from 100 times the bet (round twenty-two, QA); the other machines keep two
          const tier = gemRush && mult >= 100 ? 'SUPERB WIN' : mult >= 30 ? 'MEGA WIN' : 'BIG WIN';
          winBanner(tier, result.total, gemRush ? WIN_WASH[topSym] ?? null : null, starSub(result.wins));
          // the Gem Rush banner carries its own winged crest (css/scene.css, .bw.gem-tier): tag the banner this game just made
          if (gemRush) [...document.querySelectorAll('.bw')].pop()?.classList.add('gem-tier');
        }
      }
    } else {
      kit.winLines.textContent = 'No win this spin.';
      kit.winLines.classList.remove('star');
      sfx('lose');
    }
    controls.finish({ auto });
    busy = false;
    spinning(kit.cabinet, false);
    resultGlow(kit.cabinet, result.total, bet);
    controls.busy(false);
    return { spun: true, bet, total: result.total, feature: false };
  }

  // twenty-third queue, item 1 (art lane, 2026-12-03): the Paytable's crown is drawn at 72 device px on a 390 by 844, 2x phone, and its 144 copy
  // measures 38.8 dB there (the bar is 39); the 96 copy measures 46.0 dB. A plain src, with no srcset, keeps the 96 file for this one icon, so
  // the reels' srcset (and its shared copies) is unchanged. Two `sizes` changes to the whole Paytable row leaked into the reels (art lane, Blocked).
  // fifty-sixth queue, item 3 (art lane): the crown takes the Paytable path like the other gem icons (its own `?pt` URLs and sizes). The plain
  // crown-96 src it had drew 2.67 times at a 1x phone's 36 px (crown-96 50.6 dB there); the 64 copy reads 48.9 dB at 36 px (1.78 times).
  const payCrown = () => spriteImg('crown', labels.crown || 'Crown', 'crown', true);

  function showPaytable() {
    const rows = ['crown', 'diamond', 'seven', 'bar', 'bell', 'grape', 'lemon', 'cherry'].map((n) =>
      h('tr', {}, h('td', {}, gemRush && n === 'crown' ? payCrown() : gemRush ? spriteImg(GEM_SPRITES[n] ?? n, labels[n] || n, n, true) : img(n)), h('td', { text: labels[n] + (n === WILD ? ' (wild)' : '') }), ...[3, 4, 5].map((k) => h('td', { text: '×' + pay[n][k] }))),
    );
    modal({
      title: `${heading} paytable`,
      className: 'wide',
      body: h(
        'div',
        { class: gemRush ? 'paytable gem-paytable' + (title === 'GEM RUSH BOOST' ? ' gem-boost' : '') : 'paytable' }, // the Gem Rush gems get a gold halo (css/scene.css), as the lit reels have; Boost's halo is amber (gem-boost, art lane round-fifty-three UZ)
        h('table', {}, h('thead', {}, h('tr', {}, h('th'), h('th', { text: 'Symbol' }), h('th', { text: '3' }), h('th', { text: '4' }), h('th', { text: '5' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted', text: `Values multiply the line bet (your bet ÷ ${LINES}). Lines pay from the left. The Crown is wild and replaces every symbol except the Star.` }),
        h('p', { class: 'muted star-note', text: `Star pays anywhere on the reels, as a multiple of your whole bet: 3 → ×${scatterPay[3]}, 4 → ×${scatterPay[4]}, 5 → ×${scatterPay[5]}.` }),
        h('p', { class: 'honest', text: pay === PAYTABLE
          ? 'Long-run return is 99%: on average the machine keeps about ₿1 of every ₿100 wagered. Any single session swings far from that, and the more you play, the closer you get to it.'
          : pay === GEM_PAYTABLE
            ? 'Long-run return is 101%: on average the machine pays back ₿101 for every ₿100 wagered. Any single session swings far from that, and the more you play, the closer you get to it.'
            // the boosted variant passes its own paytable, which returns 102% (slots-math.js: scaled by 1.02 / 0.99)
            : 'Long-run return is 102%: on average the machine pays back ₿102 for every ₿100 wagered. Any single session swings far from that, and the more you play, the closer you get to it.' }),
      ),
      actions: [{ label: 'Close', value: true, primary: true }],
    });
  }

  const onKey = (e) => {
    if (e.code === 'Space' && e.target === document.body && !isModalOpen()) {
      e.preventDefault();
      if (!e.repeat) controls.press(); // one press, one spin: holding the key does not repeat
    }
  };
  document.addEventListener('keydown', onKey);

  root.append(
    h(
      'section',
      { class: 'game slots' },
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { class: 'sr', text: heading }), h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      kit.stage,
      h('p', { class: 'hint', text: 'Space to spin · Turbo and Auto spins are optional and come with limits' }),
    ),
  );

  return {
    unmount() {
      controls.destroy();
      kit.destroy();
      document.removeEventListener('keydown', onKey);
    },
  };
}
