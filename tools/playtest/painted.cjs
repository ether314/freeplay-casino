// Shared by the idle-board checks (cardslots-idle, clusterpop-idle, heap-zigzag-idle, ropeknots-board): a computed style that names a picture proves
// nothing when the file is missing or broken, so the checks load what is painted.
// Any response of 400 or higher on the page is a failure.
function watchLoads(page, route, failures) {
  page.on('response', (r) => { if (r.status() >= 400) failures.push(`${route}: ${r.status()} ${new URL(r.url()).pathname}`); });
}

// Per element matching `selector`: the url() pictures of one computed style (`prop`, of the element or its `pseudo`), or its href (`prop: 'href'`, an SVG
// <image>). Every picture is decoded in the page; `broken` lists the ones that would not decode.
function painted(page, selector, { pseudo = null, prop = 'backgroundImage' } = {}) {
  return page.evaluate(async ([sel, pse, name]) => {
    const each = [...document.querySelectorAll(sel)].map((el) => (name === 'href'
      ? [new URL(el.getAttribute('href'), document.baseURI).href]
      : [...getComputedStyle(el, pse)[name].matchAll(/url\("([^"]+)"\)/g)].map((m) => m[1])));
    const broken = [];
    for (const url of new Set(each.flat())) {
      const img = new Image();
      img.src = url;
      await img.decode().catch(() => broken.push(new URL(url).pathname));
    }
    return { each, broken };
  }, [selector, pseudo, prop]);
}

// what is wrong with the pictures painted on `selector`: not `count` elements, one without the picture `want` names, or one that does not decode
async function wrongPictures(page, selector, want, count, options) {
  const { each, broken } = await painted(page, selector, options);
  const out = [];
  if (each.length !== count) out.push(`${each.length} elements match ${selector}, not ${count}`);
  const without = each.filter((urls, i) => !urls.some((u) => u.endsWith(typeof want === 'function' ? want(i) : want))).length;
  if (without) out.push(`${without} of ${selector} lack their picture`);
  if (broken.length) out.push(`pictures that do not decode: ${broken.join(', ')}`);
  return out;
}

module.exports = { watchLoads, painted, wrongPictures };
