#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { minify } = require('html-minifier-terser');
const Ajv2020 = require('ajv/dist/2020');

const root = __dirname;
const cssDir = path.join(root, 'css');
const examplesDir = path.join(root, 'example');

const EFFECTS = ['HIDE', 'SHOW', 'DISABLE', 'ENABLE'];
const LAYOUTS = ['VerticalLayout', 'HorizontalLayout', 'Group', 'Categorization', 'Category'];
const FORM_RATIO = /^aligned-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/;

const errors = [];
const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });

const decode = token => token.replace(/~1/g, '/').replace(/~0/g, '~');
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const fail = (where, message) => errors.push(`${where}: ${message}`);
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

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
  if (!isObject(rule)) {
    fail(where, '"rule" must be an object');
    return;
  }
  const effect = String(rule.effect || '').toUpperCase();
  if (!EFFECTS.includes(effect)) fail(where, `invalid rule effect ${JSON.stringify(rule.effect)}`);
  const condition = rule.condition;
  if (!isObject(condition)) {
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

const walkView = (element, base, basePath, where, io) => {
  if (!isObject(element)) {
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
    const action = element.options && element.options.action;
    if (format === 'button') {
      if (typeof element.title !== 'string' || !element.title) {
        fail(where, 'format "button" needs a non-empty "title"');
      }
    } else if (format === 'buttons') {
      if (!['boolean', 'number', 'string'].includes(schema.type) || !enumValues(schema).length) {
        fail(where, 'format "buttons" needs boolean/number/string with enum');
      }
    } else if (format === 'slider') {
      if (schema.type !== 'number') {
        fail(where, 'format "slider" needs a number schema');
      } else if (typeof schema.minimum !== 'number' || !Number.isFinite(schema.minimum) ||
        typeof schema.maximum !== 'number' || !Number.isFinite(schema.maximum)) {
        fail(where, 'format "slider" needs numeric minimum and maximum');
      } else if (schema.minimum >= schema.maximum) {
        fail(where, 'format "slider" needs minimum < maximum');
      }
    }
    if (action !== undefined) {
      if (format === 'button') {
        if (action !== 'upload' && action !== 'download') {
          fail(where, `invalid button action ${JSON.stringify(action)}`);
        } else if (action === 'upload' && !io.upload) {
          fail(where, 'action "upload" needs a form upload config');
        } else if (action === 'download' && !io.download) {
          fail(where, 'action "download" needs a form download config');
        }
      } else if (format === 'buttons') {
        if (action !== 'upload') {
          fail(where, 'format "buttons" only supports action "upload"');
        } else if (!io.upload) {
          fail(where, 'action "upload" needs a form upload config');
        }
      } else {
        fail(where, `format ${JSON.stringify(format)} does not support "action"`);
      }
    }
    const detail = element.options && element.options.detail;
    if (detail && typeof detail === 'object') {
      if (!schema.items) {
        fail(where, 'options.detail needs an array scope');
        return;
      }
      walkView(detail, schema.items, target.path.concat(0), `${where}.detail`, io);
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
    walkView(child, base, basePath, `${where}.elements[${index}]`, io);
  });
};

const validateView = (view, model, where, io) => {
  if (!isObject(view)) {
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
  walkView(view, model, [], where, io || {});
};

const normalizeCompression = value => {
  const text = String(value || 'brotli').toLowerCase();
  if (text === 'gz' || text === 'gzip') return 'gz';
  if (text === 'br' || text === 'brotli') return 'brotli';
  return null;
};

const normalizeUploadMethod = value => {
  const text = String(value || '').toLowerCase();
  return text === 'post' || text === 'put' ? text.toUpperCase() : null;
};

const normalizeDownloadMethod = value => String(value || '').toLowerCase() === 'get' ? 'GET' : null;

const validateUpload = (value, where) => {
  if (!isObject(value)) {
    fail(where, 'upload must be an object');
    return null;
  }
  if (typeof value.url !== 'string' || !value.url) {
    fail(where, 'upload.url must be a non-empty string');
  }
  const method = normalizeUploadMethod(value.method);
  if (!method) fail(where, 'upload.method must be POST or PUT');
  return {url: value.url, method};
};

const validateDownload = (value, where) => {
  if (!isObject(value)) {
    fail(where, 'download must be an object');
    return null;
  }
  if (typeof value.url !== 'string' || !value.url) {
    fail(where, 'download.url must be a non-empty string');
  }
  const method = normalizeDownloadMethod(value.method);
  if (!method) fail(where, 'download.method must be GET');
  if (own(value, 'payload')) fail(where, 'download.payload is not supported');
  if (value.auto !== undefined && typeof value.auto !== 'boolean') {
    fail(where, 'download.auto must be a boolean');
  }
  return {url: value.url, method, auto: value.auto !== false};
};

const validateExample = (name, payload, file) => {
  const where = file;
  if (!isObject(payload)) {
    fail(where, 'build.json must be an object');
    return null;
  }
  if (!Array.isArray(payload.forms) || !payload.forms.length) {
    fail(where, 'expected a non-empty "forms" array');
    return null;
  }

  payload.forms.forEach((form, index) => {
    const at = `${where}[forms ${index}]`;
    if (!isObject(form)) {
      fail(at, 'form must be an object');
      return;
    }
    if (form.name !== undefined && (typeof form.name !== 'string' || !form.name)) {
      fail(at, 'form.name must be a non-empty string');
    }
    if (form.data !== undefined && !isObject(form.data)) {
      fail(at, 'form.data must be an object');
    }
    if (own(form, 'url')) fail(at, 'form.url is no longer supported; use form.upload');
    if (own(form, 'method')) fail(at, 'form.method is no longer supported; use form.upload.method');
    const io = {upload: false, download: false};
    if (form.upload !== undefined) {
      io.upload = !!validateUpload(form.upload, `${at}.upload`);
    }
    if (form.download !== undefined) {
      io.download = !!validateDownload(form.download, `${at}.download`);
    }
    if (!isObject(form.model)) {
      fail(at, 'form.model must be an object');
      return;
    }
    if (!ajv.validateSchema(form.model)) {
      fail(at, `invalid model schema: ${ajv.errorsText(ajv.errors)}`);
    }
    validateView(form.view, form.model, at, io);
  });

  const options = payload.options;
  if (!isObject(options)) {
    fail(where, 'expected an "options" object');
    return null;
  }
  if (typeof options.classless !== 'string' || !options.classless) {
    fail(where, 'options.classless must be a css file name');
  } else if (path.basename(options.classless) !== options.classless ||
    !fs.existsSync(path.join(cssDir, options.classless))) {
    fail(where, `css/${options.classless} not found`);
  }
  if (options.compression !== undefined && !normalizeCompression(options.compression)) {
    fail(where, `invalid options.compression ${JSON.stringify(options.compression)}`);
  }
  if (own(options, 'url')) fail(where, 'options.url is no longer supported; use a form upload config');
  if (own(options, 'method')) fail(where, 'options.method is no longer supported; use a form upload config');
  if (own(options, 'post')) fail(where, 'options.post is no longer supported; use a form upload config');
  if (own(options, 'upload') || own(options, 'download')) {
    fail(where, 'upload/download must be configured on each form, not in options');
  }

  return {
    name,
    forms: payload.forms,
    options: {
      classless: options.classless,
      compression: normalizeCompression(options.compression)
    }
  };
};

const loadExamples = () => {
  const examples = [];
  for (const name of fs.readdirSync(examplesDir).sort()) {
    const dir = path.join(examplesDir, name);
    if (!fs.statSync(dir).isDirectory()) continue;
    const file = path.join(dir, 'build.json');
    if (!fs.existsSync(file)) continue;
    const where = `example/${name}/build.json`;
    let payload;
    try {
      payload = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    } catch (error) {
      fail(where, error.message);
      continue;
    }
    const example = validateExample(name, payload, where);
    if (example) examples.push(example);
  }
  return examples;
};

const titleOf = name => name
  .replace(/[_-]+/g, ' ')
  .trim()
  .replace(/\b\w/g, character => character.toUpperCase());

const htmlOptions = {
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
  // The theme CSS files are already minified; re-minifying them with a
  // nesting-unaware CSS minifier corrupts nested rules (materia uses them).
  minifyCSS: false,
  minifyJS: {
    compress: { passes: 2 },
    mangle: { toplevel: true },
    format: { comments: false }
  }
};

const brotli = data => zlib.brotliCompressSync(data, {
  params: {
    [zlib.constants.BROTLI_PARAM_QUALITY]: 11,
    [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_TEXT,
    [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
    [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length
  }
});

const buildExample = async example => {
  const template = fs.readFileSync(path.join(root, 'cjf.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'cjf.css'), 'utf8');
  const js = fs.readFileSync(path.join(root, 'cjf.js'), 'utf8');
  const theme = fs.readFileSync(path.join(cssDir, example.options.classless), 'utf8');
  const config = JSON.stringify({ forms: example.forms, options: example.options })
    .replace(/<\/script/gi, '<\\/script');

  const html = template
    .replace('__CJF_TITLE__', () => titleOf(example.name))
    .replace('__CJF_THEME__', () => theme)
    .replace('__CJF_CSS__', () => css)
    .replace('__CJF_CONFIG__', () => config)
    .replace('__CJF_JS__', () => js.replace(/<\/script/gi, '<\\/script'));

  const minified = await minify(html, htmlOptions);
  const outDir = path.join(examplesDir, example.name);
  const outFile = path.join(outDir, 'index.html');
  fs.writeFileSync(outFile, minified);

  const data = Buffer.from(minified);
  const compressed = example.options.compression === 'gz'
    ? zlib.gzipSync(data, { level: 9 })
    : brotli(data);
  const ext = example.options.compression === 'gz' ? '.gz' : '.br';
  fs.writeFileSync(outFile + ext, compressed);
  const stale = path.join(outDir, 'index.html' + (ext === '.gz' ? '.br' : '.gz'));
  if (fs.existsSync(stale)) fs.unlinkSync(stale);

  return {
    name: example.name,
    raw: Buffer.byteLength(html),
    min: data.length,
    compressed: compressed.length,
    ext
  };
};

(async () => {
  const examples = loadExamples();
  if (errors.length) {
    console.error('[build] schema/view validation failed:');
    for (const message of errors) console.error(`  ${message}`);
    process.exit(1);
  }
  if (!examples.length) {
    console.error('[build] no example/*/build.json found');
    process.exit(1);
  }

  const results = [];
  for (const example of examples) results.push(await buildExample(example));

  console.log(`[build] built ${results.length} example(s)`);
  for (const result of results) {
    console.log(`  ${result.name.padEnd(24)} ${String(result.min).padStart(7)} B  ${result.ext} ${String(result.compressed).padStart(6)} B`);
  }
  const totalMin = results.reduce((sum, result) => sum + result.min, 0);
  const totalCompressed = results.reduce((sum, result) => sum + result.compressed, 0);
  console.log(`  ${'total'.padEnd(24)} ${String(totalMin).padStart(7)} B       ${String(totalCompressed).padStart(6)} B`);
})().catch(error => {
  console.error(error.message);
  process.exit(1);
});
