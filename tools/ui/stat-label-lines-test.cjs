// Test of tools/ui/stat-label-lines.cjs without a browser: its file server listens on loopback and serves nothing outside the repo,
// and a KNOWN wrap excuses the wrap only, never an overflow. Usage: node tools/ui/stat-label-lines-test.cjs (exits 1 on a failure).
const assert = require('assert'), fs = require('fs'), http = require('http'), path = require('path');
const { ROOT, srv, listen, judge, KNOWN_WRAPS } = require('./stat-label-lines.cjs');

// http.get sends the path as written, so an encoded '..' reaches the server undecoded.
const status = (url) => new Promise((ok, no) => {
  http.get({ host: '127.0.0.1', port: srv.address().port, path: url, agent: false }, (r) => { r.resume(); ok(r.statusCode); }).on('error', no);
});

(async () => {
  await listen();
  assert.strictEqual(srv.address().address, '127.0.0.1', 'the server listens on loopback only');
  const cases = [
    ['/', 200], ['/index.html?x=1', 200], ['/css/app.css', 200], ['/no-such-file', 404], ['/css', 404],
    ['/..%2F..%2F..%2F..%2F..%2F..%2F..%2F..%2Fetc%2Fpasswd', 403],
    ['/css%2F..%2F..%2F..%2F..%2F..%2F..%2F..%2F..%2Fetc%2Fpasswd', 403],
    ['/%2Fetc%2Fpasswd', 404],
    [`/..%2F${encodeURIComponent(path.basename(ROOT))}-sibling%2Fsecret`, 403],
    ['/..%2F', 403], ['/%zz', 400], ['/%00', 400], ['//', 400],
  ];
  for (const [url, want] of cases) assert.strictEqual(await status(url), want, `GET ${url}`);
  srv.close();

  const kinds = (id, text, lines, textW) => {
    const v = judge(id, { text, lines, textW, inner: 100 }, 320);
    return [v.rows.map((r) => r.split(' ')[0]), v.known.length];
  };
  for (const k of KNOWN_WRAPS) {
    assert.deepStrictEqual(kinds(k.id, k.text, 2, 90), [[], 1], `${k.id}: the KNOWN wrap is excused`);
    assert.deepStrictEqual(kinds(k.id, k.text, 2, 120), [['OVERFLOW'], 1], `${k.id}: a KNOWN wrap that overflows still fails`);
    assert.deepStrictEqual(kinds(k.id, k.text, 1, 120), [['OVERFLOW'], 0], `${k.id}: a KNOWN label on one line that overflows fails`);
    assert.deepStrictEqual(kinds(k.id, 'ANOTHER LABEL', 2, 90), [['WRAP'], 0], `${k.id}: another label still fails`);
    assert.deepStrictEqual(kinds('dice', k.text, 2, 120), [['WRAP', 'OVERFLOW'], 0], 'the same text on another route still fails');
  }
  assert.deepStrictEqual(kinds('dice', 'PROFIT', 1, 100), [[], 0], 'a label that fits is no finding');
  // The narrow twodice label (also used by twodiceboost, which mounts it) keeps the ₿1 stake its payout figure is for.
  const twodice = fs.readFileSync(path.join(ROOT, 'js/games/twodice.js'), 'utf8');
  assert.match(twodice, /class: 'lbl-narrow', text: 'PAYS ON ₿1 WIN'/, 'the narrow twodice label names the ₿1 stake');
  assert.match(twodice, /class: 'lbl-wide', text: 'PAYS ON A WIN \(FOR A ₿1 STAKE\)'/, 'the wide twodice label names the ₿1 stake');
  console.log(`stat-label-lines-test: passed (${cases.length} requests, ${KNOWN_WRAPS.length} KNOWN entries)`);
})().catch((e) => { console.error(e.message); process.exit(1); });
