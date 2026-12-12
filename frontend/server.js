import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, 'dist');
const indexFile = path.join(root, 'index.html');
const runtimeApiUrl = (process.env.VITE_API_URL || process.env.API_URL || '').trim();
const mime = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp'
};

const server = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end('Bad request'); return; }

  const candidate = path.resolve(root, `.${pathname}`);
  if (candidate !== root && !candidate.startsWith(root + path.sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  let file = candidate;
  try {
    if (!(await stat(file)).isFile()) file = indexFile;
  } catch {
    file = indexFile;
  }

  try {
    if (file === indexFile && runtimeApiUrl) {
      const html = await readFile(indexFile, 'utf8');
      const script = `<script>window.__API_URL__=${JSON.stringify(runtimeApiUrl).replace(/</g, '\\u003c')};</script>`;
      const body = Buffer.from(html.includes('</head>') ? html.replace('</head>', `${script}</head>`) : `${script}${html}`);
      res.writeHead(200, { 'Content-Type': mime['.html'], 'Content-Length': body.length });
      if (req.method === 'HEAD') res.end();
      else res.end(body);
      return;
    }

    const info = await stat(file);
    res.writeHead(200, {
      'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
      'Content-Length': info.size
    });
    if (req.method === 'HEAD') res.end();
    else createReadStream(file).pipe(res);
  } catch {
    res.writeHead(503).end('Frontend build is missing. Run npm run build first.');
  }
});

const port = Number(process.env.PORT || 10000);
server.listen(port, '0.0.0.0', () => console.log(`Frontend listening on port ${port}`));
