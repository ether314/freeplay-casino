// Test of tools/ui/serve.cjs, the file server of the tools/ui checks: it listens on loopback, serves nothing outside its root, and
// no other script here makes a server of its own. No browser needed. Usage: node tools/ui/serve-test.cjs (exits 1 on a failure).
const assert = require('assert'), fs = require('fs'), http = require('http'), os = require('os'), path = require('path');
const { repoServer, listen } = require('./serve.cjs');

(async () => {
  // a root with a secret beside it, one in a sibling folder whose name starts with the root's name
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'serve-test-'));
  const root = path.join(dir, 'site');
  for (const [file, text] of [['site/index.html', 'home'], ['site/css/app.css', 'css'], ['secret', 's'], ['site-sibling/secret', 's']]) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.writeFileSync(path.join(dir, file), text);
  }
  const srv = repoServer(root);
  try {
    await listen(srv);
    assert.strictEqual(srv.address().address, '127.0.0.1', 'the server listens on loopback only');
    // http.get sends the path as written, so an encoded '..' reaches the server undecoded.
    const status = (url) => new Promise((ok, no) => {
      http.get({ host: '127.0.0.1', port: srv.address().port, path: url, agent: false }, (r) => { r.resume(); ok(r.statusCode); }).on('error', no);
    });
    const cases = [
      ['/', 200], ['/index.html?x=1', 200], ['/css/app.css', 200], ['/no-such-file', 404], ['/css', 404],
      ['/..%2Fsecret', 403], ['/css%2F..%2F..%2Fsecret', 403], ['/..%2Fsite-sibling%2Fsecret', 403], ['/..%2F', 403],
      ['/%2Fetc%2Fpasswd', 404], ['/%zz', 400], ['/%00', 400], ['//', 400],
    ];
    for (const [url, want] of cases) assert.strictEqual(await status(url), want, `GET ${url}`);
    const own = fs.readdirSync(__dirname).filter((f) => f.endsWith('.cjs') && f !== 'serve.cjs' && !f.endsWith('-test.cjs'))
      .filter((f) => /createServer|\.listen\(/.test(fs.readFileSync(path.join(__dirname, f), 'utf8')));
    assert.deepStrictEqual(own, [], 'every tools/ui script serves through serve.cjs');
    console.log(`serve-test: passed (${cases.length} requests)`);
  } finally {
    srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((e) => { console.error(e.message); process.exit(1); });
