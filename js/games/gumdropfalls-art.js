// Gumdrop Falls: the lobby tile's picture. Three of the game's own rendered sweets over its candy sky (assets/gumdropfalls/sym, made by
// tools/assets/gumdropfalls-symbols.py and gumdropfalls-finish.py).
import { h } from '../ui.js';

const sweet = (name, cls) => h('img', { class: 'gdf-art-sym ' + cls, src: `assets/gumdropfalls/sym/${name}-144.webp`, srcset: `assets/gumdropfalls/sym/${name}-144.webp 144w, assets/gumdropfalls/sym/${name}-288.webp 288w`, sizes: '112px', alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' });

export const artGumdropFalls = () => h('div', { 'aria-hidden': 'true', class: 'art art-gumdropfalls' }, h('div', { class: 'art-rays' }), sweet('strawberry', 'l'), sweet('gumdrop', 'c'), sweet('lollipop', 'r'));

/** The Boost tile: the same sweets with the gold star and a 102% sticker. */
export const artGumdropFallsBoost = () =>
  h('div', { 'aria-hidden': 'true', class: 'art art-gumdropfalls boost' }, h('div', { class: 'art-rays' }), sweet('goldstar', 'l'), sweet('gumdrop', 'c'), sweet('bomb', 'r'), h('span', { class: 'gdf-art-tag', text: '102%' }));
