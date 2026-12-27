// Runs the site on your own computer: npm run dev. With MOCK=1 it fakes Sarvam, for tests only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { installMock } from './mock.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
if (process.env.MOCK) installMock();

export const server = createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  res.status = (c) => { res.statusCode = c; return res; };
  res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
  res.send = (b) => res.end(b);
  try {
    if (/^\/api\/[a-z]+$/.test(u.pathname)) {
      req.query = Object.fromEntries(u.searchParams);
      const parts = []; for await (const c of req) parts.push(c);
      req.body = parts.length ? JSON.parse(Buffer.concat(parts)) : undefined;
      return await (await import(`..${u.pathname}.js`)).default(req, res);
    }
    const file = normalize(u.pathname === '/' ? '/index.html' : u.pathname);
    const body = await readFile(join(root, 'public', file));
    res.setHeader('Content-Type', TYPES[extname(file)] || 'application/octet-stream');
    res.end(body);
  } catch (e) { res.status(404).end(e.code === 'ENOENT' ? 'Not found' : String(e)); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(process.env.PORT || 3000, () => console.log('Open http://localhost:' + (process.env.PORT || 3000)));
