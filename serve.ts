import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const gameRoot = fileURLToPath(new URL('./game/', import.meta.url));
const formats = new Map([
  ['.html', 'text/html'], ['.css', 'text/css'], ['.js', 'text/javascript'],
]);

// Also used by the offline browser tests that supply a request through a pipe.
export async function gameFile(url: string) {
  const name = decodeURIComponent(new URL(url, 'http://localhost/').pathname);
  const path = resolve(gameRoot, name === '/' ? 'index.html' : '.' + name);
  const type = formats.get(extname(path));
  if (!type || !path.startsWith(resolve(gameRoot) + sep)) throw Error('Unknown file');
  return { body: await readFile(path), contentType: type + '; charset=utf-8' };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const flag = process.argv.indexOf('--port');
  const port = flag > 0 ? Number(process.argv[flag + 1]) : 8080;
  createServer(async (request, response) => {
    try {
      const file = await gameFile(request.url || '/');
      response.writeHead(200, { 'Content-Type': file.contentType, 'Cache-Control': 'no-store' });
      response.end(file.body);
    } catch {
      response.writeHead(404).end('Not found');
    }
  }).listen(port, '127.0.0.1', () => console.log('Swordflight Rally • http://127.0.0.1:' + port));
}
