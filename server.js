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
const DEMO_DIR = path.join(ROOT, DEMO === 'test_materia' ? 'test' : 'example');

if (DEMO !== 'index' && DEMO !== 'test_materia') {
  console.error(`Unknown demo "${DEMO}". Use --demo=index or --demo=test_materia.`);
  process.exit(1);
}

const parseJSON = source => JSON.parse(String(source).replace(/^\uFEFF/, ''));

const SCHEMAS = {};
const DATA_FILES = {};
for (const name of fs.readdirSync(DEMO_DIR)) {
  if (!name.endsWith('.json')) continue;
  const route = name.slice(0, -5);
  if (!route) continue;
  const source = path.join(DEMO_DIR, name);
  const cfg = parseJSON(fs.readFileSync(source, 'utf8'));
  SCHEMAS[route] = { title: cfg.title, model: cfg.model, view: cfg.view };
  DATA_FILES[route] = source;
}
if (SCHEMAS.index) {
  SCHEMAS['index.html'] = SCHEMAS.index;
  DATA_FILES['index.html'] = DATA_FILES.index;
}
console.log(`Routes: ${Object.keys(DATA_FILES).filter(route => route !== 'index.html').join(', ')}`);

const STATIC = {
  '/pico.css': ['pico.css', 'text/css; charset=utf-8', 'public, max-age=3600']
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

const sendData = (res, file) => {
  fs.readFile(file, (err, body) => {
    if (err) {
      if (err.code === 'ENOENT') sendJSON(res, 404, { error: 'not found' });
      else sendJSON(res, 500, { error: 'read failed' });
      return;
    }
    let cfg;
    try {
      cfg = parseJSON(body);
    } catch (parseError) {
      sendJSON(res, 500, { error: 'invalid JSON' });
      return;
    }
    sendJSON(res, 200, cfg.data === undefined ? {} : cfg.data);
  });
};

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

  if (req.method === 'GET' && pathname === '/schemas.json') {
    sendJSON(res, 200, SCHEMAS);
    return;
  }

  if (req.method === 'GET' && pathname === '/schema.json') {
    const route = url.searchParams.get('route') || 'index';
    const schema = SCHEMAS[route];
    if (!schema) {
      sendJSON(res, 404, { error: `unknown route: ${route}` });
      return;
    }
    sendJSON(res, 200, schema);
    return;
  }

  if (req.method === 'GET' && pathname === '/data.json') {
    const route = url.searchParams.get('route') || 'index';
    const file = DATA_FILES[route];
    if (!file) {
      sendJSON(res, 404, { error: `unknown route: ${route}` });
      return;
    }
    sendData(res, file);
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

  if (req.method === 'GET' &&
    (pathname === '/' || pathname === '/index.html' || DATA_FILES[pathname.slice(1)])) {
    sendFile(res, path.join(ROOT, 'index.html'), 'text/html; charset=utf-8', 'no-cache');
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
