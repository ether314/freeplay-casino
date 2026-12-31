// The one file server of the tools/ui checks: the files under a root folder and nothing else, on loopback only, for the run's
// own browser. Every script here that serves the site uses it (serve-test.cjs checks that).
//   const srv = repoServer(ROOT); await listen(srv); // then http://127.0.0.1:${srv.address().port}/
const http = require('http'), fs = require('fs'), path = require('path');

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.glb': 'model/gltf-binary',
};

// The decoded path must stay under the root: '..%2F' survives URL parsing, so the check comes after decoding.
function repoServer(root) {
  const base = path.resolve(root);
  return http.createServer((q, r) => {
    const end = (status) => { r.writeHead(status); r.end(); };
    let name;
    try { name = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { return end(400); }
    if (name.includes('\0')) return end(400);
    if (name.endsWith('/')) name += 'index.html';
    const p = path.resolve(base, '.' + name);
    if (p !== base && !p.startsWith(base + path.sep)) return end(403);
    fs.readFile(p, (e, d) => {
      if (e) return end(404);
      r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' });
      r.end(d);
    });
  });
}

const listen = (srv) => new Promise((ok, no) => { srv.once('error', no); srv.listen(0, '127.0.0.1', ok); });

module.exports = { repoServer, listen };
