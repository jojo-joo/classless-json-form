#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const ROOT = __dirname;
const arg = name => {
  const prefix = `--${name}=`;
  const value = process.argv.slice(2).find(item => item.startsWith(prefix));
  return value ? value.slice(prefix.length) : undefined;
};
const DEMO = (arg('demo') || process.env.DEMO || 'index').toLowerCase();
const DEFAULT_PORT = DEMO === 'test_materia' ? 3001 : 3000;
const PORT = Number(arg('port') || process.env.PORT) || DEFAULT_PORT;
const DEMO_DIR = path.join(ROOT, 'demo');

if (DEMO !== 'index' && DEMO !== 'test_materia') {
  console.error(`Unknown demo "${DEMO}". Use --demo=index or --demo=test_materia.`);
  process.exit(1);
}

const INDEX_PAGES = new Set(['/config', '/status', '/info']);
const DATA_ROUTES = {
  index: 'index.json',
  'index.html': 'index.json',
  config: 'config.json',
  status: 'status.json',
  info: 'info.json'
};

const STATIC = {
  '/cjf.js': ['cjf.js', 'application/javascript; charset=utf-8', 'no-cache'],
  '/cjf.min.js': ['cjf.min.js', 'application/javascript; charset=utf-8', 'public, max-age=3600'],
  '/pico.css': ['pico.css', 'text/css; charset=utf-8', 'public, max-age=3600'],
  '/test_materia.js': ['test_materia.js', 'application/javascript; charset=utf-8', 'no-cache']
};

const MATERIA_CSS = path.join(ROOT, '..', 'classless-materia-css', 'classless.materia.css');

const send = (res, status, body, type, cache) => {
  res.writeHead(status, {
    'Content-Type': type,
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
};

const sendJSON = (res, status, value) => {
  send(res, status, JSON.stringify(value), 'application/json; charset=utf-8', 'no-store');
};

const sendFile = (res, file, type, cache) => {
  fs.readFile(file, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') sendJSON(res, 404, { error: 'not found' });
      else sendJSON(res, 500, { error: 'read failed' });
      return;
    }
    send(res, 200, data, type, cache);
  });
};

const readBody = req => new Promise((resolve, reject) => {
  let body = '';
  req.on('data', chunk => {
    body += chunk;
    if (body.length > 1024 * 1024) {
      reject(new Error('request body too large'));
      req.destroy();
    }
  });
  req.on('end', () => resolve(body));
  req.on('error', reject);
});

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch (err) {
    sendJSON(res, 400, { error: 'bad url' });
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch (err) {
    sendJSON(res, 400, { error: 'bad path' });
    return;
  }
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, '');

  console.log(`${req.method} ${pathname}${url.search}`);

  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    if (DEMO === 'test_materia') {
      sendFile(res, path.join(ROOT, 'test_materia.html'), 'text/html; charset=utf-8', 'no-cache');
    } else {
      sendFile(res, path.join(ROOT, 'index.html'), 'text/html; charset=utf-8', 'no-cache');
    }
    return;
  }

  if (req.method === 'GET' && INDEX_PAGES.has(pathname)) {
    sendFile(res, path.join(ROOT, 'index.html'), 'text/html; charset=utf-8', 'no-cache');
    return;
  }

  if (req.method === 'GET' && (pathname === '/test_materia' || pathname === '/test_materia.html')) {
    sendFile(res, path.join(ROOT, 'test_materia.html'), 'text/html; charset=utf-8', 'no-cache');
    return;
  }

  if (req.method === 'GET' && pathname === '/data.json') {
    const route = url.searchParams.get('route') || 'index';
    const file = DATA_ROUTES[route];
    if (!file) {
      sendJSON(res, 404, { error: `unknown route: ${route}` });
      return;
    }
    sendFile(res, path.join(DEMO_DIR, file), 'application/json; charset=utf-8', 'no-store');
    return;
  }

  if (req.method === 'POST' && pathname.startsWith('/api/')) {
    let body;
    try {
      body = await readBody(req);
    } catch (err) {
      sendJSON(res, 413, { error: err.message });
      return;
    }

    let payload;
    try {
      payload = body ? JSON.parse(body) : null;
    } catch (err) {
      sendJSON(res, 400, { error: 'invalid JSON' });
      return;
    }

    console.log('POST payload:', JSON.stringify(payload));
    sendJSON(res, 200, { ok: true, url: pathname, received: payload });
    return;
  }

  if (req.method === 'GET' && (pathname === '/materia.css' || pathname === '/classless-materia-css/classless.materia.css')) {
    sendFile(res, MATERIA_CSS, 'text/css; charset=utf-8', 'no-cache');
    return;
  }

  if (req.method === 'GET' && STATIC[pathname]) {
    const [file, type, cache] = STATIC[pathname];
    sendFile(res, path.join(ROOT, file), type, cache);
    return;
  }

  if (req.method === 'GET' && pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  sendJSON(res, 404, { error: 'not found' });
});

server.on('error', err => {
  console.error(`CJF demo server failed: ${err.message}`);
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`CJF ${DEMO} demo: http://localhost:${PORT}/`);
});
