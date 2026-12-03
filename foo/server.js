#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const EXAMPLE = path.join(ROOT, 'example', 'index.json');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.map': 'application/json; charset=utf-8'
};

const typeOf = file => TYPES[path.extname(file)] || 'application/octet-stream';

const send = (res, status, body, type) => {
  res.writeHead(status, {
    'Content-Type': type || 'text/plain; charset=utf-8',
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(body);
};

const sendFile = (res, file, type = typeOf(file)) => {
  fs.readFile(file, (err, body) => {
    if (err) {
      send(res, 404, 'not found');
      return;
    }
    send(res, 200, body, type);
  });
};

const serveStatic = (root, pathname, res) => {
  let file = path.normalize(path.join(root, pathname));
  if (!file.startsWith(root)) {
    send(res, 403, 'forbidden');
    return;
  }
  if (pathname === '/' || pathname.endsWith('/')) file = path.join(file, 'index.html');
  sendFile(res, file);
};

const output = dir => (req, res) => {
  if (req.method !== 'GET') {
    send(res, 405, 'method not allowed');
    return;
  }
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }
  if (pathname === '/example/index.json') {
    sendFile(res, EXAMPLE, 'application/json; charset=utf-8');
    return;
  }
  serveStatic(path.join(__dirname, dir), pathname, res);
};

const apps = [
  [3002, 'React Material', output('react-material-dist-new')]
];

for (const [port, name, handler] of apps) {
  const server = http.createServer(handler);
  server.on('error', err => {
    console.error(`${name} on ${port} failed: ${err.message}`);
  });
  server.listen(port, () => {
    console.log(`${name.padEnd(16)} http://localhost:${port}/`);
  });
}
