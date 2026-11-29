#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { spawnSync } = require('child_process');
const { minify } = require('terser');

const root = __dirname;
const appPath = path.join(root, 'index.html');
const outPath = path.join(root, 'cjf.min.js');
const brPath = outPath + '.br';
const exe = process.env.BROTLI ||
  (process.platform === 'win32' ? path.join(root, 'brotli.exe') : 'brotli');

(async () => {
  const html = fs.readFileSync(appPath, 'utf8');
  const match = html.match(/<script id="cjf-lib">([\s\S]*?)<\/script>/);
  if (!match) throw new Error('inline cjf-lib script not found in index.html');
  const src = match[1];
  const out = await minify(src, {
    ecma: 2015,
    compress: { passes: 2, toplevel: true },
    mangle: { toplevel: true },
    format: { comments: false }
  });
  if (!out.code) throw new Error('terser produced no output');

  fs.writeFileSync(outPath, out.code);
  const br = spawnSync(exe, ['-q', '11', '-f', '-o', brPath, outPath], { stdio: 'inherit' });
  if (br.error || br.status !== 0) {
    if (!zlib.brotliCompressSync) {
      throw new Error(`cannot run ${exe}: ${br.error ? br.error.message : `exit ${br.status}`}`);
    }
    console.warn(`cannot run ${exe}, using Node Brotli`);
    fs.writeFileSync(brPath, zlib.brotliCompressSync(Buffer.from(out.code), {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 }
    }));
  }

  const raw = Buffer.byteLength(src);
  const min = Buffer.byteLength(out.code);
  const brSize = fs.statSync(brPath).size;
  console.log(`inline CJF    ${raw} B`);
  console.log(`cjf.min.js    ${min} B (${(100 * min / raw).toFixed(1)}% of source)`);
  console.log(`cjf.min.js.br ${brSize} B (${(100 * brSize / min).toFixed(1)}% of min)`);
})().catch(err => {
  console.error(err.message);
  process.exit(1);
});
