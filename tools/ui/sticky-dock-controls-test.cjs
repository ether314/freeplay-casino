// Test of tools/ui/sticky-dock-controls.cjs: its file server listens on loopback and serves nothing outside the repo, and its
// in-page verdict fires on each way a dock can cover a control. Usage: node tools/ui/sticky-dock-controls-test.cjs (exits 1 on a failure).
const assert = require('assert'), http = require('http'), path = require('path');
const { chromium } = require('playwright');
const { ROOT, srv, listen, measure } = require('./sticky-dock-controls.cjs');

// http.get sends the path as written, so an encoded '..' reaches the server undecoded.
const status = (url) => new Promise((ok, no) => {
  http.get({ host: '127.0.0.1', port: srv.address().port, path: url, agent: false }, (r) => { r.resume(); ok(r.statusCode); }).on('error', no);
});

// a 100 by 60 px in-flow button at 200-260 px of a 320 by 568 screen, plus the case's own markup
const BUTTON = '<button style="position:absolute;left:100px;top:200px;width:100px;height:60px">Spin</button>';
const box = (css, attrs = '') => `<div ${attrs} style="position:fixed;background:#000;${css}"></div>`;
const CASES = [
  ['no dock', '', []],
  ['a dock under the control', box('left:0;right:0;top:400px;bottom:0'), []],
  ['a dock over the whole control', box('left:0;right:0;top:190px;height:100px'), ['Spin']],
  ['a dock over the bottom third', box('left:0;right:0;top:240px;height:100px'), ['Spin']],
  ['a dock over the top third', box('left:0;right:0;top:120px;height:100px'), ['Spin']],
  ['a dock over one corner', box('left:180px;width:60px;top:245px;height:60px'), ['Spin']],
  ['a 2 px sliver', box('left:0;right:0;top:258px;height:100px'), []],
  ['a dock taller than half the screen', box('left:0;right:0;top:150px;bottom:0'), ['Spin']],
  ['a dock taller than the screen', box('left:0;right:0;top:-40px;bottom:0'), ['Spin']],
  ['a top bar', box('left:0;right:0;top:0;height:230px'), []],
  ['a modal', box('left:0;right:0;top:150px;bottom:0', 'role="dialog"'), []],
];

(async () => {
  await listen();
  assert.strictEqual(srv.address().address, '127.0.0.1', 'the server listens on loopback only');
  const urls = [
    ['/', 200], ['/index.html?x=1', 200], ['/no-such-file', 404], ['/css', 404],
    ['/..%2F..%2F..%2F..%2F..%2F..%2F..%2F..%2Fetc%2Fpasswd', 403],
    ['/css%2F..%2F..%2F..%2F..%2F..%2F..%2F..%2F..%2Fetc%2Fpasswd', 403],
    ['/%2Fetc%2Fpasswd', 404],
    [`/..%2F${encodeURIComponent(path.basename(ROOT))}-sibling%2Fsecret`, 403],
    ['/..%2F', 403], ['/%zz', 400], ['/%00', 400], ['//', 400],
  ];
  for (const [url, want] of urls) assert.strictEqual(await status(url), want, `GET ${url}`);
  srv.close();

  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 320, height: 568 } });
  for (const [name, dock, want] of CASES) {
    await pg.setContent(`<!doctype html><body style="margin:0"><div class="game">${BUTTON}</div>${dock}</body>`);
    assert.deepStrictEqual((await pg.evaluate(measure)).out.map((o) => o.control), want, name);
  }
  await b.close();
  console.log(`STICKY-DOCK-CONTROLS-TEST: passed (${urls.length} requests, ${CASES.length} dock cases)`);
})().catch((e) => { console.error(e); process.exit(1); });
