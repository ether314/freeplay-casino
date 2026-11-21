// Renders SVG files to PNG with the Chromium that Playwright already has (ImageMagick here has no SVG renderer).
// Usage: node tools/assets/render-svg.cjs <width> <height> <out-dir> <file.svg> [more.svg ...]
// Output: <out-dir>/<name>.png at the given size. Used to preview backdrops and the girl illustrations.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

(async () => {
  const [w, h, outDir, ...files] = process.argv.slice(2);
  if (!files.length) throw new Error('usage: render-svg.cjs <width> <height> <out-dir> <file.svg>...');
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: +w, height: +h } });
    for (const f of files) {
      const svg = fs.readFileSync(f, 'utf8');
      await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace(/width="[^"]*"\s*height="[^"]*"/, `width="${w}" height="${h}"`)}</body></html>`);
      await page.setViewportSize({ width: +w, height: +h });
      const out = path.join(outDir, path.basename(f, '.svg') + '.png');
      await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: +w, height: +h } });
      console.log('RENDERED', out);
    }
  } finally {
    await browser.close();
  }
})();
