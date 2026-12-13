// Gumdrop Falls: the lobby tile's picture. Three of the game's own rendered sweets (assets/gumdropfalls/sym, made by
// tools/assets/gumdropfalls-symbols.py and gumdropfalls-finish.py) in front of its candy land, under its logo.
import { h } from '../ui.js';

const sweet = (name, cls) => h('img', { class: 'gdf-art-sym ' + cls, src: `assets/gumdropfalls/sym/${name}-144.webp`, srcset: `assets/gumdropfalls/sym/${name}-144.webp 144w, assets/gumdropfalls/sym/${name}-288.webp 288w`, sizes: '112px', alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });

const pic = (cls, file, widths, sizes) => h('img', { class: cls, src: `assets/gumdropfalls/${file}-${widths[0]}.webp`, srcset: widths.map((w) => `assets/gumdropfalls/${file}-${w}.webp ${w}w`).join(', '), sizes, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });
// the candy land the game is played in (tools/assets/gumdropfalls-tile.py cuts it from the game's backdrop), a drifting cloud and the logo
const scene = () => [pic('gdf-art-scene', 'tile-scene', [358, 716], '360px'), h('img', { class: 'gdf-art-cloud', src: 'assets/gumdropfalls/cloud-a.webp', alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' }), pic('gdf-art-logo', 'logo', [320, 560], '170px')];
const pile = (...sweets) => h('div', { class: 'gdf-art-pile' }, sweets);

export const artGumdropFalls = () => h('div', { 'aria-hidden': 'true', class: 'art art-gumdropfalls' }, scene(), pile(sweet('strawberry', 'l'), sweet('gumdrop', 'c'), sweet('lollipop', 'r')));

/** The Boost tile: the same land at sunset, with the gold star, the bomb and a 102% sticker. */
export const artGumdropFallsBoost = () =>
  h('div', { 'aria-hidden': 'true', class: 'art art-gumdropfalls boost' }, scene(), pile(sweet('goldstar', 'l'), sweet('gumdrop', 'c'), sweet('bomb', 'r')), h('span', { class: 'gdf-art-tag', text: '102%' }));
