#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const brotli = require('brotli');
const { minify } = require('terser');

const root = __dirname;
const srcPath = path.join(root, 'cjf.js');
const outPath = path.join(root, 'cjf.min.js');
const brPath = outPath + '.br';

(async () => {
  const src = fs.readFileSync(srcPath, 'utf8');
  const out = await minify(src, {
    ecma: 2015,
    compress: { passes: 2, toplevel: true },
    mangle: { toplevel: true },
    format: { comments: false }
  });
  if (!out.code) throw new Error('terser produced no output');

  fs.writeFileSync(outPath, out.code);
  const br = Buffer.from(brotli.compress(Buffer.from(out.code), { quality: 11 }));
  fs.writeFileSync(brPath, br);

  const raw = Buffer.byteLength(src);
  const min = Buffer.byteLength(out.code);
  console.log(`cjf.js        ${raw} B`);
  console.log(`cjf.min.js    ${min} B (${(100 * min / raw).toFixed(1)}% of source)`);
  console.log(`cjf.min.js.br ${br.length} B (${(100 * br.length / min).toFixed(1)}% of min)`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
