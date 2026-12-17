// Lit-sphere sprites for the canvas games' balls (art lane, 2026-12-15, queue item 12). Pachinko and Marble Race paint each ball a flat color; this draws the sphere's light over it.
// A sheet (assets/balls/chrome.webp, marble.webp; made by tools/assets/ball-sprites.py and ball-sprites-finish.py) is two square layers side by side: on the left a gray SHADING layer
// (mid-gray leaves the color alone), drawn with the canvas "overlay" blend so the ball keeps its hue and gains a rounded, lit look; on the right a white HIGHLIGHT layer, drawn on top.
// Until the sheet has loaded, or if it fails, sphereReady() is false and the game paints its own gradient, so a ball is never missing.
const sheets = new Map();

function sheet(url) {
  let img = sheets.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    sheets.set(url, img);
  }
  return img;
}

/** True once the sheet at `url` has loaded (the first call starts loading it). */
export function sphereReady(url) {
  const img = sheet(url);
  return img.complete && img.naturalWidth > 0;
}

/** Paints the sphere of radius `r` centered on (x, y) over what is already there; false (and nothing painted) while the sheet is not ready. */
export function drawSphere(g, url, x, y, r) {
  if (!sphereReady(url)) return false;
  const img = sheet(url);
  const s = img.naturalHeight;
  const prev = g.globalCompositeOperation;
  g.globalCompositeOperation = 'overlay';
  g.drawImage(img, 0, 0, s, s, x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = 'source-over';
  g.drawImage(img, s, 0, s, s, x - r, y - r, r * 2, r * 2);
  g.globalCompositeOperation = prev;
  return true;
}

const small = new Map();

/**
 * A picture at the size it is drawn, as an offscreen canvas of `px` by `px` device pixels (null until the picture has loaded). A canvas game that draws the same sprite
 * dozens of times a frame (Coin Pusher's coins) draws this copy 1 to 1 instead of scaling the big file down every time. The copy remembers its url in `.spriteUrl`.
 */
export function spriteCanvas(url, px) {
  px = Math.max(1, Math.round(px));
  const key = `${url}|${px}`;
  let c = small.get(key);
  if (c) return c;
  const img = sheet(url);
  if (!img.complete || !img.naturalWidth) return null;
  c = document.createElement('canvas');
  c.width = c.height = px;
  c.spriteUrl = url;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, px, px);
  small.set(key, c);
  return c;
}
