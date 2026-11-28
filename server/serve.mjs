// Production launcher: serves dist/ on loopback and relays /vs/* to the engine.
//   npm run build && npm start   →  http://127.0.0.1:5181
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { engineProxy, ENGINE_URL } from './engine-proxy.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const port = Number(process.env.PORT || 5181);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.ico': 'image/x-icon' };
const proxy = engineProxy();

const server = http.createServer((req, res) => {
  proxy(req, res, () => {
    const clean = decodeURIComponent((req.url || '/').split('?')[0]);
    let file = path.join(root, clean);
    if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(400); return res.end(); }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    res.writeHead(200, {
      'content-type': TYPES[path.extname(file)] || 'application/octet-stream',
      'x-content-type-options': 'nosniff',
      'content-security-policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' blob:",
    });
    fs.createReadStream(file).pipe(res);
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Voice Magazine → http://127.0.0.1:${port}  (engine ${ENGINE_URL})`);
});
