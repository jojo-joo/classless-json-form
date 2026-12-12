#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { minify } = require('html-minifier-terser');
const Ajv2020 = require('ajv/dist/2020');

const root = __dirname;
const srcPath = path.join(root, 'index.html');
const htmlPath = path.join(root, 'index.min.html');
const brPath = htmlPath + '.br';
const gzPath = htmlPath + '.gz';

/* ---- schema / view validation (dev-time only) ---- */

const EFFECTS = ['HIDE', 'SHOW', 'DISABLE', 'ENABLE'];
const LAYOUTS = ['VerticalLayout', 'HorizontalLayout', 'Group', 'Categorization', 'Category'];
const FORM_RATIO = /^aligned-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/;

const errors = [];
const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });

const decode = token => token.replace(/~1/g, '/').replace(/~0/g, '~');
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const fail = (where, message) => errors.push(`${where}: ${message}`);

const scopeTokens = (scope, where) => {
  if (typeof scope !== 'string' || !scope) {
    fail(where, 'scope must be a JSON Pointer or a property name');
    return null;
  }
  return scope === '#' || scope === '#/'
    ? []
    : scope[0] !== '#' ? [decode(scope)] : scope.slice(2).split('/').map(decode);
};

const resolveScope = (base, basePath, scope, where) => {
  const tokens = scopeTokens(scope, where);
  if (!tokens) return null;
  let schema = base;
  const scopePath = basePath.slice();
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token === 'properties') {
      const key = tokens[++i];
      schema = schema && schema.properties && schema.properties[key];
      scopePath.push(key);
    } else if (token === 'items') {
      schema = schema && schema.items;
    } else {
      schema = schema && (schema.properties ? schema.properties[token] : schema[token]);
      scopePath.push(token);
    }
    if (!schema) {
      fail(where, `scope ${JSON.stringify(scope)} does not resolve in the model`);
      return null;
    }
  }
  return { schema, path: scopePath };
};

const enumValues = schema => {
  if (Array.isArray(schema.enum)) return schema.enum;
  if (Array.isArray(schema.oneOf) && schema.oneOf.every(item => item && own(item, 'const'))) {
    return schema.oneOf;
  }
  return [];
};

const validateRule = (rule, base, basePath, where) => {
  if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
    fail(where, '"rule" must be an object');
    return;
  }
  const effect = String(rule.effect || '').toUpperCase();
  if (!EFFECTS.includes(effect)) fail(where, `invalid rule effect ${JSON.stringify(rule.effect)}`);
  const condition = rule.condition;
  if (!condition || typeof condition !== 'object' || Array.isArray(condition)) {
    fail(where, 'rule needs a "condition" object');
    return;
  }
  if (typeof condition.scope !== 'string' || !condition.scope || !own(condition, 'schema')) {
    fail(where, 'rule.condition needs "scope" and "schema"');
    return;
  }
  if (condition.failWhenUndefined !== undefined && typeof condition.failWhenUndefined !== 'boolean') {
    fail(where, 'rule.condition.failWhenUndefined must be a boolean');
  }
  resolveScope(base, basePath, condition.scope, where);
};

const walkView = (element, base, basePath, where) => {
  if (!element || typeof element !== 'object' || Array.isArray(element)) {
    fail(where, 'view elements must be objects');
    return;
  }
  if (element.rule !== undefined) validateRule(element.rule, base, basePath, where);

  const type = element.type || 'Control';
  if (type === 'Control') {
    if (typeof element.scope !== 'string' || !element.scope) {
      fail(where, 'every Control needs a "scope"');
      return;
    }
    const target = resolveScope(base, basePath, element.scope, where);
    if (!target) return;
    const schema = target.schema;
    const format = element.options && element.options.format;
    if (format === 'button') {
      if (target.path.length === 0) {
        if (typeof element.title !== 'string' || !element.title) {
          fail(where, 'submit button needs a "title"');
        }
      } else if (!['boolean', 'number', 'string'].includes(schema.type) || !enumValues(schema).length) {
        fail(where, 'format "button" needs boolean/number/string with enum');
      }
    }
    const detail = element.options && element.options.detail;
    if (detail && typeof detail === 'object') {
      if (!schema.items) {
        fail(where, 'options.detail needs an array scope');
        return;
      }
      walkView(detail, schema.items, target.path.concat(0), `${where}.detail`);
    }
    return;
  }

  if (!LAYOUTS.includes(type)) {
    fail(where, `unknown view element ${JSON.stringify(type)}`);
    return;
  }
  if (!Array.isArray(element.elements)) {
    fail(where, `layout "${type}" needs an "elements" array`);
    return;
  }
  if (type === 'Categorization') {
    element.elements.forEach((child, index) => {
      if (!child || child.type !== 'Category') {
        fail(`${where}.elements[${index}]`, 'Categorization may only contain Category elements');
      }
    });
  }
  element.elements.forEach((child, index) => {
    walkView(child, base, basePath, `${where}.elements[${index}]`);
  });
};

const validateView = (view, model, where) => {
  if (!view || typeof view !== 'object' || Array.isArray(view)) {
    fail(where, 'view must be an object');
    return;
  }
  const options = view.options || {};
  if (options.form !== undefined) {
    const form = options.form;
    if (typeof form !== 'string' || !(form === 'stacked' || form === 'aligned' || FORM_RATIO.test(form))) {
      fail(where, `invalid form layout ${JSON.stringify(form)}`);
    }
  }
  if (options.post !== undefined && (typeof options.post !== 'string' || !options.post)) {
    fail(where, 'options.post must be a non-empty string');
  }
  walkView(view, model, [], where);
};

const readJSON = file => JSON.parse(
  fs.readFileSync(path.join(root, file), 'utf8').replace(/^\uFEFF/, '')
);

const collectDemos = () => {
  const demos = [];
  for (const dir of ['example', 'test']) {
    for (const name of fs.readdirSync(path.join(root, dir)).sort()) {
      if (!name.endsWith('.json')) continue;
      const file = `${dir}/${name}`;
      const payload = readJSON(file);
      demos.push({ file, model: payload.model, view: payload.view, data: payload.data });
    }
  }
  for (const name of fs.readdirSync(path.join(root, 'docs/demos')).sort()) {
    if (!name.endsWith('.json')) continue;
    const file = `docs/demos/${name}`;
    const payload = readJSON(file);
    if (!Array.isArray(payload.models)) continue;
    payload.models.forEach((model, index) => {
      demos.push({ file: `${file}[${index}]`, model, view: payload.views[index], data: payload.data[index] });
    });
  }
  return demos;
};

const validateDemos = () => {
  const demos = collectDemos();
  for (const demo of demos) {
    if (!demo.model || typeof demo.model !== 'object' || Array.isArray(demo.model)) {
      fail(demo.file, 'model must be an object');
      continue;
    }
    if (!ajv.validateSchema(demo.model)) {
      fail(demo.file, `invalid model schema: ${ajv.errorsText(ajv.errors)}`);
    }
    validateView(demo.view, demo.model, demo.file);
  }
  if (errors.length) {
    console.error('[build] schema/view validation failed:');
    for (const message of errors) console.error(`  ${message}`);
    process.exit(1);
  }
  console.log(`[build] validated ${demos.length} form(s)`);
};

/* ---- build ---- */

(async () => {
  validateDemos();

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
  // Maximum Brotli effort: quality 11 (best), text mode, full window and size hint.
  const brotli = zlib.brotliCompressSync(data, {
    params: {
      [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
      [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
      [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
      [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length
    }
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
