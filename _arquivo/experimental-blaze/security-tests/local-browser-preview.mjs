import { createServer } from 'node:http';
import { access, readFile, realpath } from 'node:fs/promises';
import { basename, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const publicRoot = await realpath(resolve(root, 'public'));
const sdkRoot = await realpath(resolve(root, 'security-tests/node_modules/firebase'));
const host = process.env.ORDINIUM_PREVIEW_HOST || '127.0.0.1';
const port = Number(process.env.ORDINIUM_PREVIEW_PORT || 4173);
if (host !== '127.0.0.1' || !Number.isInteger(port) || port < 1024 || port > 65535) {
  throw new Error('Preview só pode escutar em 127.0.0.1 e porta local válida.');
}

const contentTypes = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.json', 'application/json; charset=utf-8'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'], ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.webp', 'image/webp'],
  ['.ico', 'image/x-icon'], ['.woff2', 'font/woff2'], ['.woff', 'font/woff'], ['.ttf', 'font/ttf'],
]);
const firebaseImport = /https:\/\/www\.gstatic\.com\/firebasejs\/11\.10\.0\//g;
const csp = [
  "default-src 'self' data: blob:",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080 http://127.0.0.1:5001 ws://127.0.0.1:8080 ws://127.0.0.1:5001",
  "worker-src 'none'", "frame-src 'none'", "form-action 'self'", "base-uri 'self'", "object-src 'none'",
].join('; ');

async function resolvePublic(pathname) {
  const decoded = decodeURIComponent(pathname);
  const candidate = resolve(publicRoot, `.${decoded}`);
  if (candidate !== publicRoot && !candidate.startsWith(publicRoot + sep)) return null;
  try {
    const actual = await realpath(candidate);
    if (actual !== publicRoot && !actual.startsWith(publicRoot + sep)) return null;
    await access(actual);
    return actual;
  } catch { return null; }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${host}:${port}`);
  const headers = {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'no-store',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { ...headers, Allow: 'GET, HEAD' }).end();
    return;
  }
  if (request.headers.host !== `${host}:${port}` && request.headers.host !== `${host}`) {
    response.writeHead(421, headers).end('Host inválido.');
    return;
  }
  if ((url.pathname === '/' || url.pathname === '/index.html')
    && url.searchParams.get('ordiniumEmulator') !== 'demo') {
    response.writeHead(403, headers).end('Use somente ?ordiniumEmulator=demo.');
    return;
  }

  let file;
  const sdkPrefix = '/firebasejs/11.10.0/';
  if (url.pathname.startsWith(sdkPrefix)) {
    const name = basename(url.pathname.slice(sdkPrefix.length));
    if (!/^firebase-[a-z0-9-]+\.js$/.test(name)) {
      response.writeHead(404, headers).end();
      return;
    }
    file = resolve(sdkRoot, name);
    if (!file.startsWith(sdkRoot + sep)) {
      response.writeHead(404, headers).end();
      return;
    }
    try { await access(file); } catch {
      response.writeHead(404, headers).end();
      return;
    }
  } else {
    const pathname = url.pathname.endsWith('/') ? `${url.pathname}index.html` : url.pathname;
    file = await resolvePublic(pathname);
    if (!file || file.endsWith(`${sep}sw.js`)) {
      response.writeHead(404, headers).end();
      return;
    }
  }

  let body = await readFile(file);
  if (extname(file) === '.js') body = Buffer.from(body.toString('utf8').replace(firebaseImport, sdkPrefix));
  response.writeHead(200, { ...headers, 'Content-Type': contentTypes.get(extname(file)) || 'application/octet-stream' });
  response.end(request.method === 'HEAD' ? undefined : body);
});

server.listen(port, host, () => {
  console.log(JSON.stringify({ host, port, project: 'demo-ordinium', firebaseSdk: '11.10.0 local npm package', csp: 'loopback emulators only' }));
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
