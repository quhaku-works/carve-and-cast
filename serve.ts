import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('./game/', import.meta.url)));
const port = Number(process.env.PORT || 8000);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
};
createServer(async (request, response) => {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    const pathname = decodeURIComponent((request.url ?? '/').split('?', 1)[0]);
    if (!pathname.startsWith('/') || pathname.split('/').some(segment => segment.startsWith('.'))) {
      throw new Error('Invalid path');
    }
    const relative = pathname.startsWith('/game/') ? pathname.slice('/game'.length) : pathname;
    const file = await realpath(resolve(root, relative === '/' ? 'index.html' : '.' + relative));
    if (!file.startsWith(root + sep)) throw new Error('Path outside server root');
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Carve & Cast at http://127.0.0.1:${port}/`));
