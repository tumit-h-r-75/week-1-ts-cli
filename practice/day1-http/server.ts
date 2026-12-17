// Small API with no framework, to see CORS and caching headers for real.
//   npx tsx practice/day1-http/server.ts      (API on :4310, test page on :4311)
// Then open http://localhost:4311 in a browser and watch DevTools -> Network.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const API_PORT = Number(process.env.API_PORT ?? 4310);
const PAGE_PORT = Number(process.env.PAGE_PORT ?? 4311);
const ALLOWED_ORIGIN = `http://localhost:${PAGE_PORT}`;
let data = { message: 'hello from the API', updatedAt: new Date().toISOString() };

const etagOf = (body: string) => `"${createHash('sha1').update(body).digest('hex').slice(0, 16)}"`;

createServer((req, res) => {
  const origin = req.headers.origin;

  // CORS: the browser only lets the page read the answer if this header names its origin
  if (origin === ALLOWED_ORIGIN) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }

  // Preflight: before a PUT or a request with custom headers, the browser asks first
  if (req.method === 'OPTIONS') {
    if (origin === ALLOWED_ORIGIN) {
      res.setHeader('Access-Control-Allow-Methods', 'GET, PUT');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Demo');
      res.setHeader('Access-Control-Max-Age', '600');
    }
    res.writeHead(204).end();
    return;
  }

  if (req.url === '/api/data' && req.method === 'GET') {
    const body = JSON.stringify(data);
    const etag = etagOf(body);
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'max-age=10'); // fresh for 10 s, then ask again with If-None-Match
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304).end(); // "you already have it", no body sent
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(body);
    return;
  }

  if (req.url === '/api/data' && req.method === 'PUT') {
    let raw = '';
    req.on('data', (chunk: Buffer) => (raw += chunk.toString()));
    req.on('end', () => {
      data = { message: raw || 'updated', updatedAt: new Date().toISOString() };
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(data));
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' }).end('{"error":"not found"}');
}).listen(API_PORT, () => console.log(`API on http://localhost:${API_PORT}/api/data`));

// a page on another origin (another port) that calls the API
const page = readFileSync(new URL('./page.html', import.meta.url), 'utf8');
createServer((_req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page);
}).listen(PAGE_PORT, () => console.log(`Test page on http://localhost:${PAGE_PORT}`));
