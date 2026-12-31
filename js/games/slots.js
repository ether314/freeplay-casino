// "Gem Rush": 5 reels x 3 rows, 10 paylines, wild crown, scatter star. Math lives in slots-math.js.
// (Internal symbol keys keep their original names; the art and labels are gems.)
import { owedRound } from './owed.js';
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
// queue 978 (art lane, cross-lane change for the games lane, 2026-12-09): the five biggest sharp symbols draw at 234 device px on the 1440 by 900 at 2x reel strip; the 288 copy is a downscale there (46 KB), a lossless 234 copy is 33 KB and reads 70.8 dB (amethyst). Their 234 copies take that box.
const EXACT_234 = new Set(['ruby', 'topaz', 'amethyst', 'emerald', 'crown']);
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
// 117 and 146 at every density, and the 64 copy read 39.4 (star) and 40.8 (seven gem) dB at 0.52 to 0.67x, one interval per class). Queue 573 item 65 joined adjacent intervals that take the same copy whatever their box (REEL_BANDS 638 entries to 261, PAYTABLE_BANDS 58 to 9). Queue 573 item 68 rounded each band end that is a box edge outward (it had been pulled in a hundred-thousandth, so a density that is exactly a box edge, 1.25x on the 117.2 px picture, fell between two bands and read 40.4 dB) and made each band's copy read 41 dB at the box across that edge too (REEL_BANDS 261 entries to 243); `--check` now also reads every density that is a multiple of 0.01. Left alone on purpose: the 0.00002 wide strips at each interval edge, where the box changes.
const REEL_CLASSES = {
  A: '(min-width: 901px) and (min-height: 501px) and (max-height: 740px)',
  B1: '(min-width: 901px) and (min-height: 741px) and (max-height: 800px)',
  B2: '(min-width: 901px) and (min-height: 801px) and (max-height: 900px)',
  C: '(min-width: 901px) and (min-height: 901px)',
};
const REEL_BANDS = {
  A: {
    crown: [[1.1, 1.10588, 106.533], [1.10587, 1.11111, 106.902], [1.11112, 1.11636, 106.398], [1.11635, 1.12159, 106.795], [1.1216, 1.12683, 106.296], [1.12684, 1.13208, 105.803], [1.13209, 1.13732, 105.314], [1.13731, 1.14255, 106.585], [1.14256, 1.1478, 106.097], [1.15789, 1.15829, 104.914], [1.16842, 1.16877, 105.682], [1.16876, 1.17924, 106.474], [1.17925, 1.18973, 105.531], [1.2, 1.20021, 112.907], [1.21052, 1.2107, 111.927], [1.22105, 1.22118, 110.964], [1.23157, 1.23166, 110.018], [1.2631, 1.26316, 107.273], [1.27358, 1.27369, 106.388], [1.28406, 1.28422, 105.518], [1.29454, 1.29474, 104.662], [1.30503, 1.31552, 103.413], [1.32599, 1.34737, 101.371], [1.38888, 1.43605, 106.197], [1.43606, 1.48323, 102.765], [1.48322, 1.49372, 105.477], [1.50419, 1.50527, 104.338], [1.51467, 1.52516, 103.295], [1.53563, 1.54613, 101.89], [1.54612, 1.60902, 120.438], [1.61949, 1.67191, 115.452], [1.68238, 1.68422, 112.874], [2.21698, 2.30084, 101.376], [2.31132, 2.34277, 98.408], [2.35324, 2.3579, 97.216], [2.36373, 2.37422, 110.174], [2.38469, 2.39518, 109.208], [2.41614, 2.44759, 107.325], [2.45807, 2.46316, 106.071], [2.99266, 3.0, 98.788]],
    gems: [[1.16876, 1.22118, 103.35], [1.23157, 1.24214, 99.85], [1.28406, 1.33648, 103.414], [1.34696, 1.34737, 100.582], [1.42033, 1.49372, 104.322], [1.50419, 1.50527, 101.015], [1.51467, 1.51579, 100.315], [1.61949, 1.67191, 116.668], [1.68238, 1.68422, 114.062], [2.2589, 2.2694, 101.142], [2.27987, 2.30084, 99.985], [2.31132, 2.3579, 98.089], [2.42662, 2.44759, 107.094], [2.45807, 2.46316, 106.071]],
    diamond: [[0.50838, 0.53983, 115.435], [0.53984, 0.57128, 108.899], [0.57127, 0.59225, 136.654], [0.6, 0.66562, 125.63], [0.88574, 0.99057, 127.378], [1.0, 1.00105, 119.437], [1.34696, 1.49372, 112.649], [1.50419, 1.50527, 106.331], [1.51467, 1.51579, 105.595], [1.69287, 1.82915, 104.485], [1.82914, 1.83963, 105.485], [1.8501, 1.85264, 99.386], [1.86058, 1.87107, 103.707], [1.87106, 1.92348, 105.678], [1.92349, 1.9759, 102.837], [1.97589, 1.99686, 107.231], [1.99685, 2.00734, 100.145], [2.01781, 2.03879, 105.014], [2.04926, 2.13313, 101.856], [2.13312, 2.14361, 103.35], [2.1436, 2.15409, 99.123], [2.16457, 2.17506, 101.852], [2.17505, 2.18554, 117.415], [2.19601, 2.30084, 113.857], [2.31132, 2.32181, 110.508], [2.33228, 2.34277, 109.518], [2.35324, 2.3579, 108.679], [2.91928, 2.92977, 101.213], [2.95073, 2.98219, 99.782], [2.99266, 3.0, 98.788]],
    star: [[0.65513, 0.66562, 120.386], [0.98008, 0.98532, 97.181], [0.98533, 0.99057, 96.665]],
    sevengem: [[0.64465, 0.65514, 123.097]],
  },
  B1: {
    crown: [[1.07692, 1.08079, 114.473], [1.0808, 1.08467, 114.063], [1.08466, 1.09402, 114.748], [1.49001, 1.49324, 127.378], [1.50243, 1.55161, 124.425], [2.05745, 2.13528, 109.237], [2.145, 2.17419, 106.038], [2.18391, 2.18537, 104.823], [2.19364, 2.20338, 118.717], [2.21309, 2.22283, 117.676], [2.24228, 2.27147, 115.647], [2.28119, 2.28293, 114.37], [2.77731, 2.79678, 106.206], [2.8065, 2.80976, 105.408], [2.93296, 2.95243, 108.744], [2.96214, 2.96586, 107.962]],
    gems: [[1.50296, 1.55161, 125.713], [2.09636, 2.1061, 108.984], [2.11582, 2.13528, 107.737], [2.145, 2.18537, 105.765], [2.25201, 2.27147, 115.398], [2.28119, 2.28293, 114.37], [2.78704, 2.79678, 108.886], [2.8065, 2.80976, 108.257]],
    diamond: [[0.5, 0.53018, 117.455], [0.53017, 0.54963, 147.249], [0.55609, 0.61773, 135.455], [0.822, 0.91929, 137.255], [0.92682, 0.92902, 128.783], [1.25003, 1.38623, 121.384], [1.39512, 1.39596, 114.651], [1.57105, 1.69753, 112.587], [1.69752, 1.70725, 113.664], [1.71697, 1.71708, 107.162], [1.7267, 1.73644, 111.748], [1.73643, 1.78507, 113.872], [1.78508, 1.83372, 110.81], [1.83371, 1.85317, 115.545], [1.85316, 1.8629, 107.91], [1.87262, 1.89208, 113.156], [1.9018, 1.97963, 109.753], [1.97962, 1.98936, 111.364], [1.98935, 1.99909, 106.809], [2.00881, 2.01855, 109.749], [2.01854, 2.02827, 126.519], [2.03799, 2.13528, 122.686], [2.145, 2.15474, 119.077], [2.16446, 2.17419, 118.009], [2.18391, 2.18537, 117.182], [2.70922, 2.71896, 109.06], [2.7384, 2.7676, 107.519], [2.77731, 2.79678, 106.206], [2.8065, 2.80976, 105.408], [2.93296, 2.95243, 106.025], [2.96214, 2.96586, 105.263]],
    star: [[0.60799, 0.61773, 129.72], [0.90955, 0.91442, 104.717], [0.91443, 0.91929, 104.16]],
    sevengem: [[0.59826, 0.608, 132.641]],
  },
  B2: {
    crown: [[0.5, 0.54181, 153.579], [0.72952, 0.81485, 133.388], [0.83191, 0.83618, 132.487], [0.83619, 0.84045, 131.811], [0.84044, 0.85751, 132.513], [0.8575, 0.8607, 133.279], [0.86071, 0.8639, 132.784], [0.86391, 0.8671, 132.293], [0.86711, 0.8703, 131.805], [0.87031, 0.87351, 131.321], [0.87352, 0.87671, 130.84], [0.87672, 0.87991, 130.363], [0.87992, 0.88311, 129.89], [0.8831, 0.88737, 131.603], [0.88738, 0.89164, 130.971], [0.89163, 0.8959, 131.466], [0.89591, 0.90018, 130.84], [0.90017, 0.90444, 131.33], [0.90445, 0.90871, 130.711], [0.9087, 0.91296, 131.199], [0.91297, 0.91723, 130.587], [0.91724, 0.9215, 129.98], [0.92151, 0.92577, 129.379], [0.92576, 0.93003, 130.942], [0.93004, 0.93431, 130.34], [0.94017, 0.94284, 129.049], [0.94871, 0.95137, 129.995], [0.95136, 0.9599, 130.804], [0.95991, 0.96844, 129.645], [0.97435, 0.97697, 138.88], [0.9829, 0.9855, 137.675], [0.99145, 0.99403, 136.491], [1.0, 1.00256, 135.327], [1.00854, 1.0111, 134.182], [1.01709, 1.01963, 133.057], [1.02564, 1.02816, 131.951], [1.03418, 1.03669, 130.863], [1.04273, 1.04523, 129.792], [1.05128, 1.05376, 128.739], [1.05982, 1.07082, 127.192], [1.07692, 1.09402, 124.831], [1.13054, 1.16894, 130.464], [1.16895, 1.20734, 126.247], [1.20733, 1.21588, 129.58], [1.22222, 1.22441, 128.34], [1.23076, 1.24147, 127.011], [1.24786, 1.25854, 125.279], [1.25853, 1.30973, 147.96], [1.31623, 1.36093, 141.941], [1.8046, 1.87287, 124.542], [1.88034, 1.907, 120.929], [1.92406, 1.9326, 135.35], [1.94112, 1.94966, 134.163], [1.96672, 1.99233, 131.85], [2.436, 2.45308, 121.086], [2.57252, 2.5896, 123.98], [2.59812, 2.5983, 123.162], [2.85409, 2.86263, 125.946], [2.87116, 2.8718, 125.371]],
    gems: [[0.5, 0.54181, 153.579], [0.77218, 0.81485, 134.213], [0.95136, 0.99403, 126.967], [1.0, 1.0111, 122.818], [1.04522, 1.08789, 127.045], [1.15614, 1.21588, 128.161], [1.22222, 1.22441, 124.253], [1.31825, 1.36093, 143.327], [1.83873, 1.84727, 124.254], [1.8558, 1.87287, 122.832], [1.88139, 1.91453, 120.656], [1.97525, 1.99233, 131.566], [2.44453, 2.45308, 124.142], [2.73464, 2.73505, 128.709]],
    diamond: [[0.5, 0.54181, 152.619], [0.72098, 0.80632, 156.485], [0.81196, 0.81485, 146.913], [1.09641, 1.21588, 138.391], [1.22222, 1.22441, 130.792], [1.37798, 1.48891, 128.362], [1.4889, 1.49745, 129.59], [1.5145, 1.52304, 127.406], [1.52303, 1.5657, 129.827], [1.56571, 1.60837, 126.336], [1.60836, 1.62543, 131.734], [1.62542, 1.63396, 123.03], [1.64102, 1.65956, 129.068], [1.66808, 1.73635, 125.131], [1.73634, 1.74489, 126.967], [1.74488, 1.75342, 121.773], [1.76194, 1.77048, 125.127], [1.77047, 1.77902, 144.246], [1.78754, 1.87287, 139.875], [1.88034, 1.88994, 135.799], [1.89743, 1.907, 134.58], [2.37627, 2.38482, 124.341], [2.40187, 2.42748, 122.584], [2.436, 2.45308, 121.086], [2.57252, 2.5896, 120.881], [2.59812, 2.5983, 120.083], [2.70904, 2.72611, 129.527], [2.73464, 2.73505, 128.709]],
    star: [[0.53327, 0.54181, 147.896], [0.79778, 0.80205, 119.388], [0.80206, 0.80632, 118.753]],
    sevengem: [[0.52474, 0.53328, 151.226]],
  },
  C: {
    crown: [[0.58401, 0.65233, 166.621], [0.66598, 0.6694, 165.496], [0.66941, 0.67282, 164.651], [0.67281, 0.68648, 165.528], [0.68647, 0.68903, 166.485], [0.68904, 0.69159, 165.866], [0.6916, 0.69416, 165.252], [0.69417, 0.69672, 164.643], [0.69673, 0.69929, 164.038], [0.6993, 0.70185, 163.437], [0.70186, 0.70441, 162.842], [0.70442, 0.70697, 162.251], [0.70696, 0.71038, 164.392], [0.71039, 0.7138, 163.602], [0.71379, 0.71721, 164.221], [0.71722, 0.72063, 163.438], [0.72062, 0.72404, 164.052], [0.72405, 0.72746, 163.278], [0.72745, 0.73087, 163.887], [0.73088, 0.73429, 163.121], [0.7343, 0.73771, 162.363], [0.73772, 0.74113, 161.612], [0.74112, 0.74454, 163.564], [0.74455, 0.74796, 162.813], [0.75342, 0.75479, 161.118], [0.76027, 0.76162, 162.298], [0.76161, 0.76844, 163.393], [0.76845, 0.77528, 161.945], [0.78082, 0.78211, 173.392], [0.78767, 0.78894, 171.888], [0.79452, 0.79577, 170.409], [0.80136, 0.8026, 168.957], [0.80821, 0.80943, 167.528], [0.81506, 0.81626, 166.123], [0.82191, 0.82309, 164.742], [0.82876, 0.82992, 163.383], [0.83561, 0.83675, 162.046], [0.84246, 0.84358, 160.732], [0.84931, 0.85725, 158.799], [0.86301, 0.87672, 155.771], [0.90505, 0.93579, 162.969], [0.9358, 0.96654, 157.701], [0.96653, 0.97337, 161.864], [0.97945, 0.9802, 160.233], [0.9863, 0.99386, 158.573], [1.0, 1.00752, 156.412], [1.00751, 1.0485, 184.824], [1.05479, 1.08949, 177.216], [1.44467, 1.49932, 155.571], [1.50614, 1.52664, 151.017], [1.53346, 1.53425, 149.297], [1.5403, 1.54714, 169.072], [1.55396, 1.5608, 167.589], [1.57445, 1.59495, 164.7], [1.60177, 1.60274, 162.895], [1.95013, 1.9638, 151.255], [1.97062, 1.97261, 150.131], [2.05942, 2.07309, 154.87], [2.07991, 2.0822, 153.768], [2.28483, 2.29167, 157.325], [2.29849, 2.30137, 156.527]],
    gems: [[0.61816, 0.65233, 167.652], [0.76161, 0.79577, 158.6], [0.80136, 0.80943, 153.341], [0.83674, 0.87091, 158.698], [0.92554, 0.97337, 160.092], [0.97945, 0.9802, 155.13], [1.05532, 1.08949, 179.037], [1.47199, 1.47883, 155.211], [1.48565, 1.49932, 153.435], [1.50614, 1.53425, 150.639], [1.58128, 1.59495, 164.346], [1.60177, 1.60274, 162.895], [1.95696, 1.9638, 155.072], [1.97062, 1.97261, 154.188], [2.1892, 2.19179, 160.694]],
    diamond: [[0.57718, 0.6455, 195.472], [0.65068, 0.65233, 183.421], [0.87773, 0.97337, 172.87], [0.97945, 0.9802, 163.294], [1.10314, 1.19194, 160.343], [1.19193, 1.19878, 161.877], [1.21243, 1.21927, 159.148], [1.21926, 1.25341, 162.173], [1.25342, 1.28757, 157.813], [1.28756, 1.30123, 164.556], [1.30122, 1.30807, 153.682], [1.31489, 1.32856, 161.153], [1.33538, 1.39003, 156.307], [1.39002, 1.39686, 158.6], [1.39685, 1.40369, 152.114], [1.41051, 1.41735, 156.302], [1.41734, 1.42419, 180.185], [1.43101, 1.49932, 174.724], [1.50614, 1.51298, 169.586], [1.5198, 1.52664, 168.065], [1.53346, 1.53425, 166.9], [1.90232, 1.90916, 155.32], [1.92281, 1.94331, 153.125], [1.95013, 1.9638, 151.255], [1.97062, 1.97261, 150.131], [2.05942, 2.07309, 150.998], [2.07991, 2.0822, 149.924], [2.16871, 2.18238, 161.799], [2.1892, 2.19179, 160.694]],
    star: [[0.63866, 0.64208, 149.133], [0.64209, 0.6455, 148.339]],
  },
};
// queue 573 item 92 (art lane, cross-lane change for the games lane): a window 901 px wide and up and 500 px high or less (a phone held sideways: 915 by 412, 932 by 430) draws the reel at class A's 95.4 CSS px (measured at 360 to 500 px high, 901 to 1100 wide), but class A began at 501 px high,
// so that window asked the old 95 px clause and the diamond took `diamond-192` at 191 device px at 2x (36.8 dB, under the bar). The reel's own bands drop the minimum height of class A; the win pictures (WIN_BAND_SIZES) keep REEL_CLASSES.
const REEL_MEDIA = { ...REEL_CLASSES, A: '(min-width: 901px) and (max-height: 740px)' };
const REEL_SIZES = Object.fromEntries(['crown', 'gems', 'diamond', 'star', 'sevengem'].map((group) => [group, Object.entries(REEL_BANDS).flatMap(([cls, groups]) => (groups[group] || []).map(([lo, hi, px]) => `(min-resolution: ${lo}dppx) and (max-resolution: ${hi}dppx) and ${REEL_MEDIA[cls]} ${px}px`)).join(', ')]));
// queue 573 item 60 (art lane, cross-lane change for the games lane, 2026-12-06): density bands for the Paytable's icons on a window over 480 px wide. The icon is 48 CSS px there (css/app.css: 40 px up to 480 px wide, 36 up to 360)
// (the `sizes` below ask 48, and 52 from 1.2x to 1.4x; they asked 40 up to 600 px wide, so a 481 to 600 px window at 1.5x drew the 64 copy at 72 px, 34.1 dB), so its box is 48 times the density; at 1.18 to 1.23x the crown drew 58 px from the 64 copy (40.0 to 40.5 dB) and the
// 96 copy at 86 to 95 px (1.78 to 1.99x) read 36.0 dB (crown) and 35.3 (diamond), the four gems 37.2 to 38.4. Each entry is [lowest density, highest density, request in CSS px] for one
// group (crown, gems = the four gems, the bars and the seven gem, diamond), generated and checked by tools/assets/reel-bands.py (`--check` fails when this table differs from the
// model): the request draws the smallest srcset copy at or above the box that reads 41.5 dB or better, from 0.5x to 3.0x. No copy is added; a phone (480 px wide and under) is unchanged.
const PAYTABLE_BANDS = {
  crown: [[1.17708, 1.19999, 67.31], [1.2, 1.23077, 65.823], [1.78125, 1.98959, 63.646], [2.80208, 2.98959, 58.014]],
  gems: [[1.21875, 1.23077, 65.319], [1.88541, 1.98959, 61.935], [2.88541, 2.98959, 57.191]],
  diamond: [[1.78125, 1.98959, 63.646], [2.69791, 2.98959, 59.077]],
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
    crown: [[1.27369, 1.28406, 150.132], [1.28422, 1.29454, 148.909], [1.31552, 1.32599, 145.371], [2.65723, 2.6782, 101.96], [2.68867, 2.69474, 101.051]],
    gems: [[2.66771, 2.6782, 119.718], [2.68867, 2.69474, 118.884]],
    star: [[2.98218, 2.99267, 112.471]],
  },
  B1: {
    crown: [[2.46602, 2.48549, 109.865], [2.4952, 2.49757, 108.958]],
    gems: [[2.47575, 2.48549, 129.0], [2.4952, 2.49757, 128.185]],
    star: [[2.76759, 2.77732, 121.192], [2.78704, 2.79678, 120.348], [2.8065, 2.80976, 119.653]],
  },
  B2: {
    crown: [[1.03669, 1.04273, 184.667], [1.04523, 1.05128, 183.162], [1.07082, 1.07692, 178.793], [2.16296, 2.18004, 125.259]],
    gems: [[2.1715, 2.18004, 147.074]],
    star: [[2.42747, 2.43601, 138.173], [2.44453, 2.45308, 137.21]],
  },
  C: {
    crown: [[0.82992, 0.83561, 230.557], [0.83675, 0.84246, 228.679], [0.85725, 0.86301, 223.222], [1.73155, 1.74522, 156.467], [1.75204, 1.75343, 155.186]],
    gems: [[1.73838, 1.74522, 183.718], [1.75204, 1.75343, 182.572]],
    star: [[1.9433, 1.95014, 172.598], [1.95696, 1.9638, 171.395], [1.97062, 1.97261, 170.419]],
  },
};
// art lane, queues 1022 and 1031 (cross-lane change for the games lane): the star burst on 801 to 900 by 1001 to 1200 at 2x draws 256 to 311 device px boxes; a 152 CSS px request (304 device px) takes the lossless 304 copy there.
const WIN_STAR_TABLET_SIZES = '(min-width: 801px) and (max-width: 900px) and (min-height: 1001px) and (max-height: 1200px) and (min-resolution: 1.99dppx) and (max-resolution: 2.01dppx) 152px';
// art lane, queue 1046 (cross-lane change for the games lane): the crown on the 2x phone and 428 windows (401 to 460 wide, 851 px high and up) draws 126 to 135 px boxes, and the 128 copy reads 37.8 to 41.7 dB there; a 136 device px request takes the 288 copy, a downscale that reads higher. It sits ahead of WIN_PHONE_SIZES, whose MID_2X clause asks 64 CSS px and would win first.
const WIN_CROWN_PHONE_SIZES = '(min-width: 401px) and (max-width: 460px) and (min-height: 851px) and (min-resolution: 1.99dppx) and (max-resolution: 2.01dppx) 68px';
// art lane, queue 1052 (cross-lane change for the games lane): on the 1x phone at 401 to 460 wide the win pictures draw 61 px boxes, where the 64 halo copies read 39.4 to 41.5 dB; a 90 device px request takes the 128 copy (or the 288 copy for the halos that have no 128 copy), downscaled there.
const WIN_PHONE_1X_SIZES = '(min-width: 401px) and (max-width: 460px) and (min-height: 851px) and (max-resolution: 1.49dppx) 90px';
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
// queue 573 item 120 (art lane, cross-lane change for the games lane): the same five halos also have a lossless 256 copy (`<name>-256.webp`, 48 to 58 KB), which a sideways 3x phone (180 to 191 px) and a 1x or 2x laptop (up to 256 px) draw in place of the 65 to 80 KB master or the 288
const WIN_256 = new Set(['emerald-halo', 'topaz-halo', 'ruby-halo', 'amethyst-halo', 'crown-halo']);
// queue 573 item 125 (art lane, cross-lane change for the games lane): the halos whose lossless 288 copy is heavier than the 384 master drop the 288 rung (diamond 58,012 against 19,406 bytes, bars 60,406 against 42,280, seven 23,698 against 14,814, and the four gems 70 to 80 KB against 65 to 73 KB); the master is the reference, so what the 288 served the master serves, in fewer bytes. The crown (80,488 against 80,650) and the star burst (30,196 against 42,644) keep it
const WIN_NO_288 = new Set(['diamond-halo', 'bars-halo', 'seven-halo', 'emerald-halo', 'topaz-halo', 'ruby-halo', 'amethyst-halo']);
// queue 573 items 121 and 122 (art lane, cross-lane change for the games lane): the drawn box of a reel on a window held sideways, 480 to 900 px wide, as the smaller of two lines of the width in each height class (T: 331 to 430 px high, S: 240 to 330 px high;
// the stage frame is zoomed 0.62 and 0.5 there, css/app.css UI-set-1720 and 1722), times a margin: the lines are the model's (tools/assets/tablet-reel-bands.py SIDE_T_LINES and SIDE_S_LINES, a fit to 0.008 px) in `vw` and `px`
const SIDE_MEDIA = { T: '(orientation: landscape) and (min-width: 480px) and (max-width: 900px) and (min-height: 331px) and (max-height: 430px)', S: '(orientation: landscape) and (min-width: 480px) and (max-width: 900px) and (min-height: 240px) and (max-height: 330px)' };
// queue 573 item 123: T2 and S2 are the same two classes on a window 901 px wide and up (the desktop stage zoom of css/scene.css applies there too): one line of the width up to a cap (a window 1,061 and 1,085 px wide and wider draws the reel at 85.83 and 95.97 CSS px), the lines of tools/assets/tablet-reel-bands.py SIDE2_T and SIDE2_S
SIDE_MEDIA.T2 = '(orientation: landscape) and (min-width: 901px) and (min-height: 331px) and (max-height: 430px)';
SIDE_MEDIA.S2 = '(orientation: landscape) and (min-width: 901px) and (min-height: 240px) and (max-height: 330px)';
const SIDE_LINES = { T: [[9.089, 11.2357], [8.545, 8.3339]], S: [[10.001, 10.4134], [9.4, 7.2047]], T2: [[8.984, 9.468]], S2: [[9.876, 8.8006]] };
const SIDE_CAP = { T2: 85.828, S2: 95.969 };
const sideBox = (cls, k) => `${SIDE_MEDIA[cls]} min(${[...SIDE_LINES[cls].map(([a, c]) => `calc(${(a * k).toFixed(3)}vw - ${(c * k).toFixed(3)}px)`), ...(SIDE_CAP[cls] ? [`${(SIDE_CAP[cls] * k).toFixed(3)}px`] : [])].join(', ')})`;
// the margin each win picture takes on such a window (the smallest on a grid of 0.01 that leaves no width from 480 to 900 and no density from 1.0x to 4.0x under 41 dB, with 0.03 added to the two that pass at 1.00 so a box one pixel off still reads;
// tools/assets/tablet-reel-bands.py --winside, --check): they come first in a win cell's `sizes`, ahead of WIN_PHONE_SIZES, which asked a fixed 90, 57 or 72 px there and drew the halos at 2 to 3 times their box
const WIN_SIDE_K = { 'crown-halo': 1.08, 'amethyst-halo': 1.1, 'emerald-halo': 1.1, 'topaz-halo': 1.1, 'ruby-halo': 1.1, 'bars-halo': 1.03, 'diamond-halo': 1.14, 'seven-halo': 1.03, 'star-burst': 1.03 };
// the crown's halo has no 64 rung (queue 397 item 2, art lane, cross-lane change for the games lane): at 390 by 844, 1x its 64 copy reads 38.1 dB at 63 px, under the bar,
// and its 128 copy reads 51.0. At 2x (114 px) the 128 copy reads 43.9, the range the four gem halos above already accept, and it replaces the 80 KB 288 there.
const NO_64 = new Set(['crown-halo']);
// queue 573 item 83 (art lane, cross-lane change for the games lane, 2026-12-08): the five phone clauses below (and `bands`' 57 px for the rest of a window up to 600 px wide) were the reel's request on a phone, and are moved here
// from the symbol builder unchanged. The reel now asks for its layout box (PHONE_BOX, 320 to 600 px wide), so on a phone these serve two other things: a window under 320 px wide, and the Gem Rush win pictures (a winning cell keeps the
// reel's `sizes` and draws the halo's own srcset, 64, 128 for five halos, 288 and 384: they keep the request they had, since the halo reading on a phone is not modelled and the box margin would send some to a larger file).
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
const WIN_PHONE_SIZES = [SHORT, PHONE_1X, NARROW_2X, MID_2X, PHONE_2X, '(max-width: 600px) 57px'].join(', ');
// the `sizes` a win picture takes when its cell has none (the sins' SVG cells): a 57 px phone reel and the 146 px desktop reel
const WIN_SIZES = '(max-width: 600px) 57px, 146px';

// the colour the reel window takes a faint wash of on a win: the winning symbol's own halo colour (art lane, Vision item 3)
export const WIN_WASH = { crown: '200, 150, 255', star: '120, 240, 255', /* a star win is teal, as its tag and its stars are (round-forty-four OD, OH) */ seven: '190, 40, 80', cherry: '255, 80, 110', lemon: '255, 150, 60', grape: '160, 100, 255', bell: '120, 255, 170', bar: '255, 214, 90', diamond: '230, 245, 255' };
let washTimer = 0;

// three of these on the middle line of the first three drums is the anticipation cue (see spin)
const TOP_SYMBOLS = ['seven', 'diamond', 'bar'];

// Gem Rush's wins (art lane, 2026-11-23): coins lift off the winning cells and fly to the WIN counter, a few ringing as they land
// the timers the machines start for their coins, the landing flare and the spin's tension cue: a screen left cancels them
const pendingFx = new Set();
function afterFx(ms, fn) {
  const id = setTimeout(() => { pendingFx.delete(id); fn(); }, ms);
  pendingFx.add(id);
}
function cancelFx() {
  for (const id of pendingFx) clearTimeout(id);
  pendingFx.clear();
}

function flyCoins(rl, wins, target) {
  if (reducedMotion()) return;
  const cells = [...new Map(wins.flatMap((w) => w.cells).map(([reel, row]) => [reel * 3 + row, [reel, row]])).values()].slice(0, 8);
  // when the last coin lands, the WIN cell flares once (css/motion.css, .landed)
  const cell = target.closest('.hud-cell');
  if (cell) {
    const lastLanding = 820 + (cells.length - 1) * 70;
    afterFx(lastLanding, () => {
      cell.classList.add('landed');
      afterFx(800, () => cell.classList.remove('landed'));
    });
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
    if (i < 4) afterFx(820 + i * 70, () => sfx('coin')); // the first four land with a ring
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
  // queue 573 item 61e (art lane, cross-lane change for the games lane, 2026-12-06): the clauses written one window class at a time for a window 601 to 900 px wide and 500 px high or less
  // (SIDEWAYS_1X_601, SIDEWAYS_1X_701, SIDEWAYS_2X_701, SIDEWAYS_125_601, SIDEWAYS_125_731, SIDEWAYS_119_601, SHARP_119_601, DIAMOND_119_601, SIDEWAYS_25_601, SIDEWAYS_125_SHARP_601,
  // SHARP_1375_680, SHARP_14_670, DIAMOND_601_129, DIAMOND_13_601_620, DIAMOND_601_1375; queue 420 items 6 to 35 and queue 430) are gone: the reel box is `0.17599 * width - 9.992` at every height from 320 up
  // (measured at 320, 360, 390, 500 and 1000 px high), so `TABLET_BOX` below, which comes first, asks for it at every height, and those clauses never matched. On a sideways window 601 to 900 wide, 241 of 2,167
  // reel pairs read under 41 dB with them (the scan at 390 px high: 17 widths, 8 densities, two routes) and none with the one clause. Their history and measurements are in git (the commit before queue 573 item 61e).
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
  // queue 573 item 61 (art lane, cross-lane change for the games lane, 2026-12-06): a window 601 to 900 px wide (an upright tablet, a half-width desktop window and, from queue 573 item 61e, a phone or tablet held sideways: the box is the same from 320 px high up) draws the reel at
  // 0.17599 of the width less 9.99 px (96 CSS px at 601, 146.4 from 900, the cap), whatever the height, but every clause asked for a fixed 125 or 130 px, so the
  // browser took the same copy at 601 and at 768 wide: 7 to 16 percent of the width-and-density pairs (36,900 on a 1-px, 1-percent grid, five symbols' worth) read 39 to 41 dB, and the
  // crown, diamond and sharp gems read 36 to 40.9 dB at 640 to 700 wide. This clause asks for the box itself, times a margin (TABLET_K): the browser takes the smallest copy
  // at or above the request, and a request under the box takes a copy that is upscaled. The margins are the smallest that leave no width from 601 to 900 and no density from 1.0x to
  // 3.0x under 41 dB, one pixel and one percent apart (tools/assets/tablet-reel-bands.py): 1.07 for the gems and bars (1.05 leaves 136 pairs, 1.06 none), 1.14 for the crown and the
  // diamond (1.11 leaves 204, 1.12 leaves 22, 1.13 none), and none for the star and the seven gem: their srcset (64, 96, 144, 192, 288, 384) has wide gaps, a request 1 percent over the box
  // sends 56 of 6,700 pairs to a copy 1.5 times the box or more, 5 percent sends 256, and at exactly the box every pair reads 41 dB or better. The layout box matches the formula to
  // 0.02 px (tools/playtest/tablet-reel.cjs reads it).
  const TABLET_K = file === 'crown' ? 1.22 : file === 'diamond' ? 1.12 : file === 'star' || file === 'seven-gem' ? 1.0 : 1.07;   // the diamond 1.12 since queue 573 item 110 (1.11 leaves 97 pairs under 41; at 1.14 the 820 px tablet at 2x asked 306 px and took the 384 master where the 304 copy serves it, 14 KB lighter); the crown 1.22 since queue 573 item 107: at 1.14 `crown-128` was drawn at 107 to 112 px (40.5 to 39.3 dB) on 601 to 660 px windows at 1.11x to 1.17x, 160 pairs under 41
  const TABLET_BOX = `(min-width: 601px) and (max-width: 900px) min(calc(${(17.599 * TABLET_K).toFixed(3)}vw - ${(9.992 * TABLET_K).toFixed(3)}px), ${(146.39 * TABLET_K).toFixed(2)}px)`;
  // queue 573 item 83 (art lane, cross-lane change for the games lane, 2026-12-08): the same for a phone window, 320 to 600 px wide, at any density from 1x to 4x. The phone clauses (now WIN_PHONE_SIZES, above) asked 57, 52 or 72 px, fixed per width class and
  // density class, but the reel box is `min(0.188 * width - 16.3975, 0.17599 * width - 9.992)` (43.8 CSS px at 320, 56.9 at 390, 61.0 at 412, 64.4 at 430, 95.6 at 600; 141 widths read to 0.05 px; tools/playtest/tablet-reel.cjs with PHONE=1 reads it), so a 2.625x
  // phone at 412 wide drew the crown's 154 copy at 160 px (37.2 dB) and a 3x phone at 430 drew the diamond's 192 copy at 193 px (36.6 dB): of 3,855 reel pairs (26 widths, nine densities, two routes) 1,640 read under 41 dB, lowest 26.4. The request is the box times a margin
  // (PHONE_K), the smallest on a grid of 0.01 that leaves no width from 320 to 600 and no density from 1.0x to 4.0x under 41 dB (tools/assets/tablet-reel-bands.py --phone, 761,229 pairs): 1.10 for the gems and bars (1.09 leaves 35 pairs), 1.18 for the crown and the diamond (1.15 leaves 89,
  // 1.17 leaves 13), 1.05 for the star and the seven gem (1.04 leaves 10, the star alone passes at 1.03). Queue 751 (art lane, 2026-12-09, against today's copy set): the crown is 1.22 (1.18 leaves 715 pairs under 41 dB, 1.22 leaves none); the diamond stays 1.18 (none); the star and seven gem stay 1.05 (none). Under 320 px it keeps the old requests (the clauses after it); a width between 600 and 601 px (a zoomed window) takes the 125 px request as before.
  const PHONE_K = file === 'crown' ? 1.22 : file === 'diamond' ? 1.18 : file === 'star' || file === 'seven-gem' ? 1.05 : 1.1;
  const PHONE_BOX = `(min-width: 320px) and (max-width: 600px) min(calc(${(18.8 * PHONE_K).toFixed(3)}vw - ${(16.3975 * PHONE_K).toFixed(3)}px), calc(${(17.599 * PHONE_K).toFixed(3)}vw - ${(9.992 * PHONE_K).toFixed(3)}px))`;
  // queue 573 item 121 (art lane, cross-lane change for the games lane, 2026-12-10): a phone or small tablet held sideways, 480 to 900 px wide, draws the reel far under the width formulas above. `body .stage .cabinet > .frame` is zoomed 0.62 on a landscape window 331 to 430 px high and 0.5 on one 330 px
  // high or less (css/app.css, UI-set-1720 and 1722), so 844 by 390 draws the reel at 63.8 CSS px (191 device px at 3x), not the 138.5 TABLET_BOX asks for (the layout box the formulas describe; the browser's request is in CSS px of the page, so a zoom has to be put into it by hand): the 384 master was
  // drawn at 2.0 to 2.8 times its box on every sideways phone (844 by 390 at 3x: 319 KB for six symbols). The drawn box is the smaller of two lines in each height class (a least-squares fit to every width from 480 to 900, largest miss 0.008 px; tools/assets/tablet-reel-bands.py SIDE_T_LINES and
  // SIDE_S_LINES), and the request is that box times PHONE_K: the smallest margins that leave no width from 480 to 900 and no density from 1.0x to 4.0x under 41 dB are the phone's (gems 1.10, crown 1.22, diamond 1.18, star 1.03, seven gem 1.05; bars 1.03, which PHONE_K rounds up to the gems' 1.10).
  const SIDE_T_BOX = sideBox('T', PHONE_K);
  const SIDE_S_BOX = sideBox('S', PHONE_K);
  const SIDE_T2_BOX = sideBox('T2', PHONE_K);
  const SIDE_S2_BOX = sideBox('S2', PHONE_K);
  const baseSizes = SHARP_AT_1X.has(file)
    ? `${SIDE_T_BOX}, ${SIDE_S_BOX}, ${TABLET_BOX}, ${PHONE_BOX}, (min-resolution: 1.1dppx) and (max-resolution: 1.49dppx) and (min-width: 901px) and (max-height: 740px) 95px, (max-resolution: 1.49dppx) and (min-width: 901px) and (max-height: 900px) 117px, ${SHORT}, ${PHONE_1X}, ${NARROW_2X}, ${MID_2X}, ${PHONE_2X}, (min-width: 500px) and (max-width: 900px) and (max-resolution: 1.1dppx) 190px, ${bands}`
    : `${SIDE_T_BOX}, ${SIDE_S_BOX}, ${TABLET_BOX}, ${PHONE_BOX}, ${SHORT}, ${PHONE_1X}, ${NARROW_2X}, ${MID_2X}, ${PHONE_2X}, ${bands}`;
  // the desktop reel's density bands (REEL_BANDS) come first. The bars share the gems' table (queue 573 item 48, art lane, cross-lane change for the games lane,
  // 2026-12-06): without it they read 40.0 to 40.9 dB at 255 of 10,001 densities from 1.0x to 2.0x on windows up to 740 px high and 192 on 801 to 900 px high.
  const reelBands = file === 'diamond' ? REEL_SIZES.diamond : file === 'crown' ? REEL_SIZES.crown : file === 'star' ? REEL_SIZES.star : file === 'seven-gem' ? REEL_SIZES.sevengem : SHARP_AT_1X.has(file) ? REEL_SIZES.gems : '';
  // queue 573 item 123: the sideways clauses for a window 901 px wide and up come before the desktop density bands, which assume the desktop zoom
  const sizes = reelBands ? `${SIDE_T2_BOX}, ${SIDE_S2_BOX}, ${reelBands}, ${baseSizes}` : `${SIDE_T2_BOX}, ${SIDE_S2_BOX}, ${baseSizes}`;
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
    ? `${file === 'crown' ? `${base}-57.webp 57w, ` : ''}${base}-64.webp 64w, ${base}-96.webp 96w, ${(file === 'emerald' || file === 'amethyst' || file === 'topaz') ? `${base}-117.webp 117w, ${base}-119.webp 119w, ` : ''}${base}-128.webp 128w, ${base}-143.webp 143w, ${base}-144.webp 144w, ${base}-160.webp 160w, ${file === 'crown' ? `${base}-110.webp 110w, ${base}-111.webp 111w,${base}-114.webp 114w, ${base}-115.webp 115w, ${base}-116.webp 116w, ${base}-117.webp 117w,${base}-118.webp 118w, ${base}-119.webp 119w, ${base}-120.webp 120w, ${base}-121.webp 121w, ${base}-122.webp 122w, ${base}-123.webp 123w, ${base}-124.webp 124w, ${base}-126.webp 126w, ${base}-146.webp 146w, ${base}-154.webp 154w, ${base}-220.webp 220w, ` : ''}${base}-224.webp 224w, ${EXACT_234.has(file) ? `${base}-234.webp 234w, ` : ''}${base}-288.webp 288w, ${file === 'crown' ? `${base}-304.webp 304w, ${base}-336.webp 336w, ` : `${base}-320.webp 320w, `}${base}.webp 384w`
    : file === 'diamond'
      ? `${base}-57.webp 57w, ${base}-64.webp 64w, ${base}-95.webp 95w, ${base}-96.webp 96w, ${base}-143.webp 143w, ${base}-144.webp 144w, ${base}-176.webp 176w, ${base}-192.webp 192w, ${base}-195.webp 195w, ${base}-206.webp 206w, ${base}-220.webp 220w, ${base}-222.webp 222w, ${base}-224.webp 224w, ${base}-288.webp 288w, ${base}-304.webp 304w, ${base}-320.webp 320w, ${base}.webp 384w`
      : `${base}-64.webp 64w, ${file === 'star' ? `${base}-95.webp 95w, ` : ''}${base}-96.webp 96w, ${base}-144.webp 144w, ${base}-192.webp 192w, ${base}-288.webp 288w, ${base}.webp 384w`;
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
  // a machine may bring its own pictures (js/games/sins.js): ctx.picture(file, alt, sym, small) makes the <img>, ctx.winSrcset(sym) its winning copy
  const img = gemRush
    ? (name) => spriteImg(GEM_SPRITES[name] ?? name, labels[name] || name, name)
    : ctx.picture
    ? (name) => ctx.picture(files[name] ?? name, labels[name] || name, name)
    : (name) => h('img', { src: `${dir}/${files[name] ?? name}.svg`, alt: labels[name] || name, draggable: 'false', 'data-sym': name });
  const heading = ctx.heading ?? (title === 'GEM RUSH' ? 'Gem Rush' : 'Gem Rush Boost');
  const { store } = ctx;
  const owed = owedRound(); // what a spin in flight still owes (js/games/owed.js)
  let betIdx = 2;
  let busy = false;
  let leftScreen = false;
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
  const keepLine = pay === GEM_PAYTABLE ? 'On average the machine pays back about ₿101 for every ₿100 you put through it.' : pay !== PAYTABLE ? 'On average the machine pays back about ₿102 for every ₿100 you put through it.' : 'On average the machine keeps about ₿1 of every ₿100 you put through it.';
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
    // the round is decided now: leaving while the reels turn pays it (js/games/owed.js)
    const result = evaluate(next, bet, pay, scatterPay);
    owed.set(() => {
      if (result.total > 0) store.payout(result.total);
      controls.finish({ auto });
    });
    if (anticipate) {
      kit.cabinet.classList.add('anticipate');
      afterFx(base + 4 * p.stagger, () => sfx('tension', slow));
    }
    await Promise.all(next.map((col, i) => rl.spinReel(i, col, grid[i], base + i * p.stagger + (i === 4 ? slow : 0))));
    kit.cabinet.classList.remove('anticipate');
    grid = next;
    owed.pay();
    if (leftScreen) return; // the screen was left: the round was paid on the way out (owed.close), so no win sound or coin follows

    if (result.total > 0) {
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
            if (picture && ctx.winSrcset) {
              cell.srcset = ctx.winSrcset(cell.dataset.sym);
              if (ctx.winSizes) cell.sizes = ctx.winSizes; // a sin's win cell asks for the copy its pulse needs (sins.js)
              cell.src = picture;
            } else if (picture) {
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
                WIN_256.has(name) ? `${picture.replace('-288.webp', '-256.webp')} 256w` : null,
                cell.dataset.sym === 'star' ? `${picture.replace('-288.webp', '-304.webp')} 304w` : null,
                WIN_NO_288.has(name) ? null : `${picture} 288w`,
                `${master} 384w`,
              ];
              cell.srcset = ladder.filter(Boolean).join(', ');
              // queue 573 item 64 (art lane): the win picture's own density bands (WIN_BANDS) come ahead of the reel symbol's `sizes`, kept in `data-reel-sizes` so a cell that
              // two wins pay through is not prefixed twice (the next spin builds new cells)
              // queue 573 item 83 (art lane): on a phone the win picture keeps the request the reel made before PHONE_BOX (WIN_PHONE_SIZES), ahead of the desktop bands and the reel's own `sizes`
              // queue 573 item 122: on a window held sideways the win picture asks its own box, ahead of every other clause
              const sideWin = WIN_SIDE_K[name] ? ['T2', 'S2', 'T', 'S'].map((cls) => sideBox(cls, WIN_SIDE_K[name])).join(', ') : '';
              const winBands = gemRush ? [sideWin, cell.dataset.sym === 'crown' ? WIN_CROWN_PHONE_SIZES : '', WIN_PHONE_1X_SIZES, WIN_PHONE_SIZES, cell.dataset.sym === 'star' ? WIN_STAR_TABLET_SIZES : '', WIN_BAND_SIZES[WIN_GROUP[cell.dataset.sym]]].filter(Boolean).join(', ') : '';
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
      h('tr', {}, h('td', {}, gemRush && n === 'crown' ? payCrown() : gemRush ? spriteImg(GEM_SPRITES[n] ?? n, labels[n] || n, n, true) : ctx.picture ? ctx.picture(files[n] ?? n, labels[n] || n, n, true) : img(n)), h('td', { text: labels[n] + (n === WILD ? ' (wild)' : '') }), ...[3, 4, 5].map((k) => h('td', { text: '×' + pay[n][k] }))),
    );
    modal({
      title: `${heading} paytable`,
      className: 'wide',
      body: h(
        'div',
        { class: gemRush ? 'paytable gem-paytable' + (title === 'GEM RUSH BOOST' ? ' gem-boost' : '') : 'paytable' }, // the Gem Rush gems get a gold halo (css/scene.css), as the lit reels have; Boost's halo is amber (gem-boost, art lane round-fifty-three UZ)
        h('table', {}, h('thead', {}, h('tr', {}, h('th'), h('th', { text: 'Symbol' }), h('th', { text: '3' }), h('th', { text: '4' }), h('th', { text: '5' }))), h('tbody', {}, rows)),
        h('p', { class: 'muted', text: `Values multiply the line bet (your bet ÷ ${LINES}). Lines pay from the left. The ${labels.crown || 'Crown'} is wild and replaces every symbol except the ${labels.star || 'Star'}.` }),
        h('p', { class: 'muted star-note', text: `${labels.star || 'Star'} pays anywhere on the reels, as a multiple of your whole bet: 3 → ×${scatterPay[3]}, 4 → ×${scatterPay[4]}, 5 → ×${scatterPay[5]}.` }),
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
      h('div', { class: 'game-head' }, h('a', { class: 'back', href: '#/', text: '← Lobby' }), h('h1', { class: 'sr', text: heading }), ctx.returnPct ? h('span', { class: 'muted small', text: `${ctx.returnPct}% return` }) : null, h('button', { class: 'link', text: 'Paytable', onclick: showPaytable })),
      kit.stage,
      h('p', { class: 'hint', text: 'Space to spin · Turbo and Auto spins are optional and come with limits' }),
    ),
  );

  return {
    unmount() {
      leftScreen = true;
      cancelFx();
      owed.close();
      controls.destroy();
      kit.destroy();
      document.removeEventListener('keydown', onKey);
    },
  };
}
