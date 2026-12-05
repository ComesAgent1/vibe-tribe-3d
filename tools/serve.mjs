// Serves the island world and proxies the Vibe Tribe backend on the same origin, so the 3D
// view reads real rooms, votes, guestbooks and live events with the visitor's session.
//   node tools/serve.mjs            (world on :8766, backend expected on :8790)
//   PORT=8766 BACKEND=http://localhost:8790 node tools/serve.mjs
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const PORT = +(process.env.PORT || 8766);
const BACKEND = new URL(process.env.BACKEND || 'http://localhost:8790');
const PROXY = [/^\/api\//, /^\/media\//, /^\/studio/, /^\/admin/, /^\/mcp/, /^\/oauth/, /^\/\.well-known\//, /^\/assets\//, /^\/favicon\.svg/, /^\/register/, /^\/authorize/, /^\/token/];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.svg': 'image/svg+xml', '.css': 'text/css' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (PROXY.some(r => r.test(url.pathname))) {
    const up = http.request({ host: BACKEND.hostname, port: BACKEND.port, path: req.url, method: req.method, headers: req.headers }, r => {   // Host is kept so MCP and share links use this origin
      res.writeHead(r.statusCode, r.headers); r.pipe(res);
    });
    // if the backend drops mid-response (e.g. a live SSE stream while it restarts) just close; headers are already out
    up.on('error', () => { if (res.headersSent) return res.destroy(); res.writeHead(502, { 'content-type': 'application/json' }); res.end('{"error":"backend offline"}'); });
    req.pipe(up);
    return;
  }
  let p = decodeURIComponent(url.pathname);
  const share = p.match(/^\/p\/([\w-]+)/);   // shared profile link: open the world centred on that island
  if (share) { res.writeHead(302, { location: '/#/p/' + share[1] }); return res.end(); }
  if (p === '/') p = '/world.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`island world on http://localhost:${PORT}  (backend ${BACKEND.href})`));
