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
const labelOf = name => name.split(/[-_]/)
  .filter(Boolean)
  .map(part => part[0].toUpperCase() + part.slice(1))
  .join(' ');

const FORMS = [];
for (const name of fs.readdirSync(DEMO_DIR)) {
  if (!name.endsWith('.json')) continue;
  const key = name.slice(0, -5);
  if (!key) continue;
  const file = path.join(DEMO_DIR, name);
  const cfg = parseJSON(fs.readFileSync(file, 'utf8'));
  FORMS.push({name: labelOf(key), model: cfg.model, view: cfg.view, file});
}
if (!FORMS.length) {
  console.error(`No forms found in ${DEMO_DIR}`);
  process.exit(1);
}

const FORM_SCHEMAS = FORMS.map(({name, model, view}) => ({name, model, view}));
const MATERIA_CSS = path.join(ROOT, '..', 'classless-materia-css', 'classless.materia.css');
const CAPSULE_CSS = path.join(ROOT, '..', 'classless-capsule-css', 'classless.capsule.css');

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
      if (err.code === 'ENOENT') sendJSON(res, 404, {error: 'not found'});
      else sendJSON(res, 500, {error: 'read failed'});
      return;
    }
    send(res, 200, data, type, cache);
  });
};

const sendData = res => {
  Promise.all(FORMS.map(form =>
    fs.promises.readFile(form.file, 'utf8').then(source => ({
      name: form.name,
      data: parseJSON(source).data || {}
    }))
  )).then(data => sendJSON(res, 200, data))
    .catch(() => sendJSON(res, 500, {error: 'read failed'}));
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
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch (err) {
    sendJSON(res, 400, {error: 'bad path'});
    return;
  }
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, '');

  console.log(`${req.method} ${pathname}`);

  if (req.method === 'GET' && pathname === '/forms.json') {
    sendJSON(res, 200, FORM_SCHEMAS);
    return;
  }

  if (req.method === 'GET' && pathname === '/data.json') {
    sendData(res);
    return;
  }

  if (req.method === 'POST' && pathname.startsWith('/api/')) {
    let body;
    try {
      body = await readBody(req);
    } catch (err) {
      sendJSON(res, 413, {error: err.message});
      return;
    }

    let payload;
    try {
      payload = body ? parseJSON(body) : null;
    } catch (err) {
      sendJSON(res, 400, {error: 'invalid JSON'});
      return;
    }

    console.log('POST payload:', JSON.stringify(payload));
    sendJSON(res, 200, {ok: true, url: pathname, received: payload});
    return;
  }

  if (req.method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
    sendFile(res, path.join(ROOT, 'index.html'), 'text/html; charset=utf-8', 'no-cache');
    return;
  }

  if (req.method === 'GET' && pathname === '/pico.css') {
    sendFile(res, path.join(ROOT, 'pico.css'), 'text/css; charset=utf-8', 'public, max-age=3600');
    return;
  }

  if (req.method === 'GET' && (pathname === '/materia.css' || pathname === '/classless-materia-css/classless.materia.css')) {
    sendFile(res, MATERIA_CSS, 'text/css; charset=utf-8', 'no-cache');
    return;
  }

  if (req.method === 'GET' && pathname === '/classless-capsule-css/classless.capsule.css') {
    sendFile(res, CAPSULE_CSS, 'text/css; charset=utf-8', 'no-cache');
    return;
  }

  if (req.method === 'GET' && pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  sendJSON(res, 404, {error: 'not found'});
});

server.on('error', err => {
  console.error(`CJF demo server failed: ${err.message}`);
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`CJF ${DEMO} demo: http://localhost:${PORT}/`);
  console.log(`Forms: ${FORMS.map(form => form.name).join(', ')}`);
});
