// Backdrops for the canvas games. The board games that draw on a canvas (Pachinko, Coin Pusher) paint their own opaque
// background every frame, so a CSS backdrop cannot show through. paintBackdrop() draws an illustrated SVG (assets/bg-*.svg)
// as that background instead. The SVG is rasterized once per canvas size and pixel ratio, then copied each frame, which is
// cheap; until it has loaded (or if it fails to load) the caller's own `fallback` paints, so a game never shows a blank board.
const images = new Map();
const rasters = new Map();

/** Paints `url` as a "cover" background over a w x h area of `g` (whose transform already includes the pixel ratio), or calls `fallback()`. */
export function paintBackdrop(g, url, w, h, fallback) {
  let img = images.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    images.set(url, img);
  }
  if (!img.complete || !img.naturalWidth) {
    fallback();
    return;
  }
  const dpr = window.devicePixelRatio || 1;
  const key = `${url}|${w}x${h}|${dpr}`;
  let raster = rasters.get(key);
  if (!raster) {
    raster = document.createElement('canvas');
    raster.width = Math.round(w * dpr);
    raster.height = Math.round(h * dpr);
    const scale = Math.max(raster.width / img.naturalWidth, raster.height / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    raster.getContext('2d').drawImage(img, (raster.width - dw) / 2, (raster.height - dh) / 2, dw, dh);
    rasters.set(key, raster);
  }
  g.drawImage(raster, 0, 0, w, h);
}
