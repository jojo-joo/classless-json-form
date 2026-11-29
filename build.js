#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { minify } = require('html-minifier-terser');

const root = __dirname;
const srcPath = path.join(root, 'index.html');
const htmlPath = path.join(root, 'index.min.html');
const brPath = htmlPath + '.br';
const gzPath = htmlPath + '.gz';

(async () => {
  const source = fs.readFileSync(srcPath, 'utf8');

  const html = await minify(source, {
    collapseWhitespace: true,
    conservativeCollapse: false,
    removeComments: true,
    removeAttributeQuotes: true,
    removeRedundantAttributes: true,
    removeEmptyAttributes: true,
    removeOptionalTags: true,
    collapseBooleanAttributes: true,
    useShortDoctype: true,
    sortAttributes: true,
    sortClassName: true,
    minifyCSS: true,
    minifyJS: {
      compress: { passes: 2 },
      mangle: { toplevel: true },
      format: { comments: false }
    }
  });

  fs.writeFileSync(htmlPath, html);

  const raw = Buffer.byteLength(source);
  const min = Buffer.byteLength(html);
  const data = Buffer.from(html);
  const brotli = zlib.brotliCompressSync(data, {
    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 }
  });
  const gzip = zlib.gzipSync(data, { level: 9 });
  const useBrotli = brotli.length <= gzip.length;

  if (useBrotli) {
    fs.writeFileSync(brPath, brotli);
    if (fs.existsSync(gzPath)) fs.unlinkSync(gzPath);
  } else {
    fs.writeFileSync(gzPath, gzip);
    if (fs.existsSync(brPath)) fs.unlinkSync(brPath);
  }

  // Older build output; the runtime is now part of index.html.
  for (const stale of ['cjf.min.js', 'cjf.min.js.br', 'cjf.min.js.gz']) {
    const file = path.join(root, stale);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  console.log(`index.html      ${raw} B`);
  console.log(`index.min.html  ${min} B (${(100 * min / raw).toFixed(1)}% of source)`);
  console.log(`brotli          ${brotli.length} B`);
  console.log(`gzip            ${gzip.length} B`);
  console.log(`using           ${useBrotli ? 'brotli' : 'gzip'} (${(100 * (useBrotli ? brotli.length : gzip.length) / min).toFixed(1)}% of minified HTML)`);
})().catch(err => {
  console.error(err.message);
  process.exit(1);
});
