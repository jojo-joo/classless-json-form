/*!
 * cjf.js v0.3 - classless JSON form
 * model: JSON Schema 2020-12 subset (type/format/enum/required/readOnly)
 * view:  JSON Forms-style UI schema: Control = scope + label, plus layouts
 * data:  plain object
 * api:   CJF.render(target, model, view, data[, options]) -> one form instance
 */
((w, d) => {
  'use strict';

  let M, D, R, SEQ = 0;
  const q = (s, r = R) => r.querySelector(s);
  const qa = (s, r = R) => r.querySelectorAll(s);
  const FMT = {email: 'email', uri: 'url', date: 'date', 'date-time': 'datetime-local', time: 'time'};

  const CSS = `
    [hidden]{display:none}
    form[data-layout=stacked] v{display:block}
    form[data-layout=stacked] v>label{display:block;text-align:left;margin-bottom:4px}
    legend{font-weight:600;padding:0 .4em}
    legend[data-req]::after,label[data-req]::after,th[data-req]::after{content:" *";color:#c33}
    v{display:grid;grid-template-columns:var(--cols,1fr 2fr);gap:1em;align-items:center;margin:.25em 0}
    v>label{text-align:right}
    v>label,v>input,v>select{min-width:0}
    input,select{font:inherit;box-sizing:border-box;width:100%}
    input[type=checkbox]:not([role=switch]){width:1.25rem;height:1.25rem;margin:0;justify-self:start}
    input[type=radio]{width:auto;height:auto;margin:0}
    input[role=switch]{appearance:none;width:2.5rem;height:1.35rem;border:0;border-radius:999px;padding:0;background:radial-gradient(circle at .65rem 50%,Canvas .45rem,transparent .46rem),#8884}
    input[role=switch]:checked{background:radial-gradient(circle at 1.85rem 50%,Canvas .45rem,transparent .46rem),#2a7ae2}
    input:disabled,select:disabled,input[readonly]{opacity:.65;cursor:default}
    v>:only-child{grid-column:1/-1}
    v>button{width:100%;box-sizing:border-box}
    v>h{display:flex;gap:8px;min-width:0;flex-wrap:wrap}
    v>h>label{display:inline-flex;align-items:center;gap:.35em;white-space:nowrap}
    fieldset{margin:.75em 0;padding:.5em 1em 1em;border:1px solid #8884;border-radius:8px}
    details{margin:.75em 0;padding:.5em .9em;border:1px solid #8884;border-radius:8px}
    summary{font-weight:600;cursor:pointer}
    table{width:100%;border-collapse:collapse;margin:.5em 0}
    th,td{padding:.35em .5em;text-align:left;vertical-align:middle;border-bottom:1px solid #8883}
    th{font-weight:600}
    td>input,td>select{min-width:8em}
    [data-layout=horizontal]{display:grid;grid-template-columns:repeat(var(--n,1),minmax(0,1fr));gap:1em;align-items:start}
    [data-layout=categorization]{display:grid;gap:1em}
    [data-tabs]{display:flex;flex-wrap:wrap;align-items:center;gap:1em;margin:0}
    [data-tabs] button{appearance:none;width:auto;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;line-height:inherit;cursor:pointer}
    [data-tabs] button[aria-current=page]{cursor:default}
  `;

  const injectCSS = () => {
    if (d.getElementById('cjf-style')) return;
    const style = d.createElement('style');
    style.id = 'cjf-style';
    style.textContent = CSS;
    (d.head || d.documentElement).appendChild(style);
  };

  const esc = v => (v == null ? '' : String(v))
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const humanize = s => String(s)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, c => c.toUpperCase());

  const decode = t => t.replace(/~1/g, '/').replace(/~0/g, '~');
  const encode = t => String(t).replace(/~/g, '~0').replace(/\//g, '~1');

  const pointer = scope => {
    if (typeof scope !== 'string' || !scope) {
      throw new Error('CJF: Control "scope" must be a JSON Pointer or a property name');
    }
    if (scope === '#') return [];
    if (scope.charAt(0) !== '#') return [decode(scope)];
    if (scope.slice(0, 2) !== '#/') {
      throw new Error(`CJF: scope must be a JSON Pointer like "#/properties/name", got ${JSON.stringify(scope)}`);
    }
    return scope.slice(2).split('/').map(decode);
  };

  /* Resolve a scope against a schema. `path` is the matching data path. */
  const resolve = (base, basePath, scope) => {
    const toks = pointer(scope);
    let s = base, parent = null, key = null;
    const path = basePath.slice();

    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t === 'properties') {
        key = toks[++i];
        parent = s;
        s = s && s.properties && s.properties[key];
        path.push(key);
      } else if (t === 'items') {
        parent = s;
        key = null;
        s = s && s.items;
      } else if (t === 'prefixItems') {
        key = +toks[++i];
        parent = s;
        s = s && s.prefixItems && s.prefixItems[key];
        path.push(key);
      } else {
        /* JSON Forms also allows the bare property name as a relative scope. */
        key = t;
        parent = s;
        s = s && (s.properties ? s.properties[t] : s[t]);
        path.push(t);
      }
      if (!s) throw new Error(`CJF: scope "${scope}" does not resolve in the model`);
    }

    const required = !!(parent && parent.required && key != null && parent.required.indexOf(key) !== -1);
    return {schema: s, path, required, key};
  };

  const get = (o, p) => {
    let v = o;
    for (const k of p) {
      if (v == null) return undefined;
      v = v[k];
    }
    return v;
  };

  const set = (o, p, v) => {
    let t = o;
    for (let i = 0; i < p.length; i++) {
      const k = p[i];
      if (i === p.length - 1) {
        t[k] = v;
        return;
      }
      if (t[k] == null || typeof t[k] !== 'object') {
        t[k] = typeof p[i + 1] === 'number' || /^\d+$/.test(p[i + 1]) ? [] : {};
      }
      t = t[k];
    }
  };

  const unset = (o, p) => {
    let t = o;
    for (let i = 0; i < p.length - 1; i++) {
      t = t == null ? undefined : t[p[i]];
    }
    if (t != null) delete t[p[p.length - 1]];
  };

  const clone = v => JSON.parse(JSON.stringify(v));

  const idOf = p => 'cjf' + SEQ + '-' + p.map(v => String(v).replace(/[^\w-]/g, '-')).join('-');
  const nameOf = p => p.join('.');

  const labelOf = (n, s, key) => {
    if (n.label === false) return '';
    if (typeof n.label === 'string') return n.label;
    if (s && typeof s.title === 'string') return s.title;
    return key == null ? '' : humanize(key);
  };

  /* JSON Forms supports oneOf/const/title as an enum with custom labels. */
  const enumOptions = s => {
    if (Array.isArray(s.enum)) {
      return s.enum.map(v => ({value: v, label: String(v)}));
    }
    if (Array.isArray(s.oneOf)) {
      const out = [];
      for (const item of s.oneOf) {
        if (!item || !Object.prototype.hasOwnProperty.call(item, 'const')) return [];
        out.push({
          value: item.const,
          label: typeof item.title === 'string' ? item.title : String(item.const)
        });
      }
      return out;
    }
    return [];
  };

  const isReadOnly = (n, ctx, s) =>
    !!(ctx.readonly || (n.options && n.options.readonly === true) || (s && s.readOnly));

  const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

  const same = (a, b) => {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every((v, i) => same(v, b[i]));
    }
    if (isObject(a) && isObject(b)) {
      const ak = Object.keys(a), bk = Object.keys(b);
      return ak.length === bk.length && ak.every(k => same(a[k], b[k]));
    }
    return false;
  };

  const isType = (type, value) => {
    if (Array.isArray(type)) return type.some(t => isType(t, value));
    if (type === 'null') return value === null;
    if (type === 'array') return Array.isArray(value);
    if (type === 'object') return isObject(value);
    if (type === 'integer') return typeof value === 'number' && isFinite(value) && Math.floor(value) === value;
    if (type === 'number') return typeof value === 'number' && isFinite(value);
    return typeof value === type;
  };

  /* Minimal JSON Schema validator for rule conditions. */
  const matchesSchema = (schema, value) => {
    if (schema === true) return true;
    if (schema === false) return false;
    if (!isObject(schema)) return true;

    const own = k => Object.prototype.hasOwnProperty.call(schema, k);

    if (own('const') && !same(schema.const, value)) return false;
    if (schema.enum && !schema.enum.some(v => same(v, value))) return false;
    if (schema.type && !isType(schema.type, value)) return false;
    if (own('not') && matchesSchema(schema.not, value)) return false;

    if (schema.allOf && !schema.allOf.every(s => matchesSchema(s, value))) return false;
    if (schema.anyOf && !schema.anyOf.some(s => matchesSchema(s, value))) return false;
    if (schema.oneOf && schema.oneOf.filter(s => matchesSchema(s, value)).length !== 1) return false;

    if (own('if')) {
      if (matchesSchema(schema.if, value)) {
        if (own('then') && !matchesSchema(schema.then, value)) return false;
      } else if (own('else') && !matchesSchema(schema.else, value)) {
        return false;
      }
    }

    if (typeof value === 'number') {
      if (schema.minimum !== undefined && !(value >= schema.minimum)) return false;
      if (schema.maximum !== undefined && !(value <= schema.maximum)) return false;
      if (schema.exclusiveMinimum !== undefined) {
        if (typeof schema.exclusiveMinimum === 'boolean') {
          if (schema.exclusiveMinimum && schema.minimum !== undefined && !(value > schema.minimum)) return false;
        } else if (!(value > schema.exclusiveMinimum)) {
          return false;
        }
      }
      if (schema.exclusiveMaximum !== undefined) {
        if (typeof schema.exclusiveMaximum === 'boolean') {
          if (schema.exclusiveMaximum && schema.maximum !== undefined && !(value < schema.maximum)) return false;
        } else if (!(value < schema.exclusiveMaximum)) {
          return false;
        }
      }
      if (schema.multipleOf !== undefined) {
        const q = value / schema.multipleOf;
        if (!isFinite(q) || Math.abs(q - Math.round(q)) > 1e-9) return false;
      }
    }

    if (typeof value === 'string') {
      if (schema.minLength !== undefined && value.length < schema.minLength) return false;
      if (schema.maxLength !== undefined && value.length > schema.maxLength) return false;
      if (schema.pattern !== undefined) {
        try {
          if (!new RegExp(schema.pattern).test(value)) return false;
        } catch (e) {
          return false;
        }
      }
    }

    if (Array.isArray(value)) {
      if (schema.minItems !== undefined && value.length < schema.minItems) return false;
      if (schema.maxItems !== undefined && value.length > schema.maxItems) return false;
      if (schema.uniqueItems) {
        for (let i = 0; i < value.length; i++) {
          for (let j = i + 1; j < value.length; j++) {
            if (same(value[i], value[j])) return false;
          }
        }
      }
      if (schema.contains !== undefined && !value.some(v => matchesSchema(schema.contains, v))) return false;
      if (schema.items !== undefined && !Array.isArray(schema.items) && !value.every(v => matchesSchema(schema.items, v))) return false;
      if (schema.prefixItems) {
        for (let i = 0; i < schema.prefixItems.length && i < value.length; i++) {
          if (!matchesSchema(schema.prefixItems[i], value[i])) return false;
        }
      }
    }

    if (isObject(value)) {
      if (schema.required) {
        for (const k of schema.required) {
          if (!(k in value)) return false;
        }
      }
      if (schema.properties) {
        for (const k in schema.properties) {
          if (k in value && !matchesSchema(schema.properties[k], value[k])) return false;
        }
      }
      if (schema.additionalProperties === false) {
        const known = schema.properties || {};
        for (const k in value) {
          if (!(k in known)) return false;
        }
      }
      if (schema.minProperties !== undefined && Object.keys(value).length < schema.minProperties) return false;
      if (schema.maxProperties !== undefined && Object.keys(value).length > schema.maxProperties) return false;
    }

    return true;
  };

  const RULE_EFFECTS = ['HIDE', 'SHOW', 'DISABLE', 'ENABLE'];

  const ruleAttrs = (n, ctx) => {
    if (!n.rule) return '';
    const rule = n.rule;
    const effect = String(rule.effect || '').toUpperCase();
    if (RULE_EFFECTS.indexOf(effect) === -1) {
      throw new Error(`CJF: invalid rule effect "${rule.effect}"`);
    }

    const c = rule.condition;
    if (!c || typeof c !== 'object' || typeof c.scope !== 'string' || !c.scope ||
      !Object.prototype.hasOwnProperty.call(c, 'schema')) {
      throw new Error('CJF: rule.condition needs "scope" and "schema"');
    }

    const path = resolve(ctx.schema, ctx.path, c.scope).path;
    return ` data-rule="${esc(JSON.stringify({
      effect,
      path,
      schema: c.schema,
      failWhenUndefined: c.failWhenUndefined === true
    }))}"`;
  };

  const inputHTML = (s, path, id, opts) => {
    const type = s.type === 'boolean' ? 'checkbox'
      : s.type === 'number' || s.type === 'integer' ? 'number'
        : FMT[s.format] || 'text';
    const v = get(D, path);
    let a = ` type="${type}" id="${id}" name="${nameOf(path)}"`;

    if (opts.aria) a += ` aria-label="${esc(opts.aria)}"`;
    if (opts.switch && type === 'checkbox') a += ' role="switch"';
    if (opts.ro) a += type === 'checkbox' ? ' disabled data-lock' : ' readonly data-lock';
    if (type === 'datetime-local' || type === 'time') a += ' step="1"';
    if (type === 'checkbox') {
      if (v === true) a += ' checked';
    } else if (v !== undefined && v !== null) {
      a += ` value="${esc(v)}"`;
    }
    return `<input${a}>`;
  };

  const selectHTML = (s, path, id, opts) => {
    const cur = get(D, path);
    const options = enumOptions(s);
    const number = s.type === 'number' || s.type === 'integer' ? ' data-type="number"' : '';
    let h = `<select id="${id}" name="${nameOf(path)}"${number}`;
    if (opts.aria) h += ` aria-label="${esc(opts.aria)}"`;
    if (opts.ro) h += ' disabled data-lock';
    h += '><option value=""></option>';
    for (const option of options) {
      h += `<option value="${esc(option.value)}"${String(option.value) === String(cur) ? ' selected' : ''}>${esc(option.label)}</option>`;
    }
    return `${h}</select>`;
  };

  const radioBody = (s, path, id, ro) => {
    const cur = get(D, path);
    const options = enumOptions(s);
    const number = s.type === 'number' || s.type === 'integer' ? ' data-type="number"' : '';
    let h = '<h role="radiogroup">';
    options.forEach((option, i) => {
      h += `<label><input type="radio" id="${id}-${i}" name="${nameOf(path)}"${number} value="${esc(option.value)}"` +
        `${String(option.value) === String(cur) ? ' checked' : ''}${ro ? ' disabled data-lock' : ''}> ${esc(option.label)}</label>`;
    });
    return `${h}</h>`;
  };

  const scalarHTML = (s, path, id, opts) => {
    const options = enumOptions(s);
    if (options.length && opts.radio) return radioBody(s, path, id, opts.ro);
    return options.length ? selectHTML(s, path, id, opts) : inputHTML(s, path, id, opts);
  };

  const vHTML = (label, body, attrs, required, forId) => {
    const req = required ? ' data-req' : '';
    const forAttr = forId ? ` for="${forId}"` : '';
    return `<v${attrs || ''}>${label ? `<label${req}${forAttr}>${esc(label)}</label>` : ''}${body}</v>`;
  };

  const controlHTML = (n, ctx) => {
    if (!n.scope) throw new Error('CJF: every Control needs a "scope"');

    const r = resolve(ctx.schema, ctx.path, n.scope);
    const s = r.schema;
    const label = labelOf(n, s, r.key);
    const ro = isReadOnly(n, ctx, s);
    const attrs = ruleAttrs(n, ctx);

    if (s.type === 'array' || s.items) {
      return arrayHTML(n, s, r.path, label, r.required, ro, attrs);
    }
    if (s.type === 'object' || s.properties) {
      return objectHTML(label, r.required, s, r.path, ro, attrs);
    }

    const id = idOf(r.path);
    const radio = !!(n.options && n.options.format === 'radio');
    const sw = !!(n.options && n.options.switch === true);
    const body = scalarHTML(s, r.path, id, {ro, radio, switch: sw});
    const forId = radio && enumOptions(s).length ? '' : id;
    return vHTML(label, body, attrs, r.required, forId);
  };

  const autoFields = (s, path, ro) => {
    if (!s.properties) return '';
    return Object.keys(s.properties).map(k =>
      controlHTML({type: 'Control', scope: '#/properties/' + encode(k)}, {
        schema: s,
        path,
        readonly: ro
      })
    ).join('');
  };

  const objectHTML = (label, required, s, path, ro, attrs) => {
    return `<fieldset${attrs}>${label ? `<legend${required ? ' data-req' : ''}>${esc(label)}</legend>` : ''}` +
      `${autoFields(s, path, ro)}</fieldset>`;
  };

  const tableLabel = (s, key) => (s && typeof s.title === 'string') ? s.title : humanize(key);

  const cellHTML = (s, path, ro, label) => {
    if (s.type === 'object' || s.items) {
      const v = get(D, path);
      return `<input type="text" value="${esc(JSON.stringify(v == null ? null : v))}" readonly data-lock` +
        ` aria-label="${esc(label)}">`;
    }
    const id = idOf(path);
    return enumOptions(s).length
      ? selectHTML(s, path, id, {ro, aria: label})
      : inputHTML(s, path, id, {ro, aria: label});
  };

  const arrayTable = (s, path, arr, ro) => {
    const item = s.items || {};
    const obj = !!(item.type === 'object' || item.properties);
    const props = obj ? Object.keys(item.properties || {}) : null;
    let head = '<th>#</th>';

    if (obj && props.length) {
      for (const k of props) {
        const required = !!(item.required && item.required.indexOf(k) !== -1);
        head += `<th${required ? ' data-req' : ''}>${esc(tableLabel(item.properties[k], k))}</th>`;
      }
    } else {
      head += `<th>${esc(tableLabel(item, 'Value'))}</th>`;
    }

    let rows = '';
    arr.forEach((v, i) => {
      const base = path.concat(i);
      let cells = `<td>${i + 1}</td>`;
      if (obj && props.length) {
        for (const k of props) {
          cells += `<td>${cellHTML(item.properties[k], base.concat(k), ro, tableLabel(item.properties[k], k))}</td>`;
        }
      } else {
        cells += `<td>${cellHTML(item, base, ro, tableLabel(item, 'Value'))}</td>`;
      }
      rows += `<tr>${cells}</tr>`;
    });

    return `<table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
  };

  const arrayCards = (s, path, arr, ro, detail) => {
    const item = s.items || {};
    let out = '';
    arr.forEach((v, i) => {
      const base = path.concat(i);
      const inner = detail
        ? viewHTML(detail, {schema: item, path: base, readonly: ro})
        : (item.type === 'object' || item.properties)
          ? autoFields(item, base, ro)
          : controlHTML({type: 'Control', scope: '#', label: 'Value'}, {
            schema: item,
            path: base,
            readonly: ro
          });
      out += `<details${i === 0 ? ' open' : ''}><summary>${i + 1}</summary>${inner}</details>`;
    });
    return out;
  };

  const arrayHTML = (n, s, path, label, required, ro, attrs) => {
    const arr = get(D, path) || [];
    const detail = n.options && n.options.detail;
    let body;

    if (detail && typeof detail === 'object') {
      body = arrayCards(s, path, arr, ro, detail);
    } else {
      const mode = typeof detail === 'string' ? detail.toUpperCase() : 'DEFAULT';
      body = mode === 'DEFAULT' ? arrayTable(s, path, arr, ro) : arrayCards(s, path, arr, ro, null);
    }

    return `<fieldset${attrs}>${label ? `<legend${required ? ' data-req' : ''}>${esc(label)}</legend>` : ''}` +
      `${body}</fieldset>`;
  };

  const groupHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const label = n.label === false ? '' : (n.label || '');
    const body = (n.elements || []).map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro})
    ).join('');
    return `<fieldset${ruleAttrs(n, ctx)}>${label ? `<legend>${esc(label)}</legend>` : ''}${body}</fieldset>`;
  };

  const categoryHTML = (n, ctx) => groupHTML(n, ctx);

  const buttonHTML = (n, ctx) => {
    const title = typeof n.title === 'string' && n.title ? n.title : 'Button';
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const opts = n.options || {};
    const hasData = Object.prototype.hasOwnProperty.call(opts, 'data');
    const hasScope = Object.prototype.hasOwnProperty.call(opts, 'scope');
    const wantsAction = opts.url !== undefined || opts.method !== undefined || hasData || hasScope;
    let attrs = '';

    if (wantsAction) {
      const method = String(opts.method || 'GET').toUpperCase();
      if (method !== 'GET' && method !== 'POST') {
        throw new Error(`CJF: invalid Button method "${opts.method}"`);
      }
      if (typeof opts.url !== 'string' || !opts.url) {
        throw new Error('CJF: Button options.url is required');
      }
      if (hasData && hasScope) {
        throw new Error('CJF: Button cannot use both options.data and options.scope');
      }
      if (method === 'GET' && (hasData || hasScope)) {
        throw new Error('CJF: Button GET cannot use options.data or options.scope');
      }
      if (hasScope && (typeof opts.scope !== 'string' || !opts.scope)) {
        throw new Error('CJF: Button options.scope must be a data path');
      }

      attrs = ` data-action="${method}" data-url="${esc(opts.url)}"`;
      if (hasScope) attrs += ` data-scope="${esc(opts.scope)}"`;
      if (hasData) attrs += ` data-payload="${esc(JSON.stringify(opts.data))}"`;
    }

    return vHTML('', `<button type="button"${ro ? ' disabled data-lock' : ''}${attrs}>${esc(title)}</button>`,
      ruleAttrs(n, ctx));
  };

  const categorizationHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const categories = n.elements || [];

    const tabs = categories.map((e, i) => {
      if (!e || e.type !== 'Category') {
        throw new Error('CJF: Categorization may only contain Category elements');
      }
      const label = e.label === false ? '' : (e.label || '');
      const selected = i === 0;
      return `<button type="button" data-tab="${i}" data-label="${esc(label)}"` +
        `${ruleAttrs(e, ctx)}${selected ? ' aria-current="page"' : ''}>` +
        `${selected ? `<u>${esc(label)}</u>` : esc(label)}</button>`;
    }).join('');

    const panels = categories.map((e, i) => {
      const body = (e.elements || []).map(child =>
        viewHTML(child, {schema: ctx.schema, path: ctx.path, readonly: ro})
      ).join('');
      return `<div data-tab-panel="${i}"${ruleAttrs(e, ctx)}${i === 0 ? '' : ' hidden'}>${body}</div>`;
    }).join('');

    return `<div data-layout="categorization"${ruleAttrs(n, ctx)}><nav data-tabs>${tabs}</nav>${panels}</div>`;
  };

  const verticalHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const attrs = ruleAttrs(n, ctx);
    const body = (n.elements || []).map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro})
    ).join('');
    return attrs ? `<div data-layout="vertical"${attrs}>${body}</div>` : body;
  };

  const horizontalHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const elements = n.elements || [];
    const body = elements.map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro})
    ).join('');
    return `<div data-layout="horizontal"${ruleAttrs(n, ctx)} style="--n:${elements.length || 1}">${body}</div>`;
  };

  const viewHTML = (n, ctx) => {
    if (!n || typeof n !== 'object') return '';
    const type = n.type || 'Control';
    switch (type) {
      case 'Control':
        return controlHTML(n, ctx);
      case 'VerticalLayout':
        return verticalHTML(n, ctx);
      case 'HorizontalLayout':
        return horizontalHTML(n, ctx);
      case 'Group':
        return groupHTML(n, ctx);
      case 'Categorization':
        return categorizationHTML(n, ctx);
      case 'Category':
        return categoryHTML(n, ctx);
      case 'Button':
        return buttonHTML(n, ctx);
      default:
        throw new Error(`CJF: unknown view element "${type}"`);
    }
  };

  const formHTML = (view, seq, options) => {
    const ro = !!(options && options.readonly) ||
      !!(view.options && view.options.readonly === true);
    const opts = view.options || {};
    const form = opts.form === undefined ? 'stacked' : opts.form;
    if (typeof form !== 'string') throw new Error(`CJF: invalid form layout ${JSON.stringify(opts.form)}`);
    const ratio = /^aligned-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(form);
    let layout = 'stacked';
    let style = '';

    if (form === 'aligned' || ratio) {
      layout = 'aligned';
      if (ratio) style = ` style="--cols:${ratio[1]}fr ${ratio[2]}fr"`;
    } else if (form !== 'stacked') {
      throw new Error(`CJF: invalid form layout "${form}"`);
    }

    const ctx = {schema: M, path: [], readonly: ro};
    const body = viewHTML(view, ctx);
    const url = view.url
      ? ` data-url="${esc(view.url)}" data-method="${esc(view.method || 'POST')}"`
      : '';

    return `<form id="cjf-form-${seq}" data-layout="${layout}"${style}${url}>${body}</form>`;
  };

  const collect = (form, base) => {
    const formEl = form && form.form ? form.form : form;
    const out = base ? clone(base) : {};
    const radioNames = {};
    const radioChecked = {};

    for (const el of qa('input,select,textarea', formEl)) {
      if (!el.name) continue;
      const path = el.name.split('.');
      if (el.type === 'radio') {
        radioNames[el.name] = true;
        if (el.checked) {
          radioChecked[el.name] = true;
          set(out, path, el.dataset.type === 'number' ? +el.value : el.value);
        }
      } else if (el.type === 'checkbox') {
        set(out, path, el.checked);
      } else if (el.type === 'number' || el.dataset.type === 'number') {
        if (el.value !== '') set(out, path, +el.value);
        else if (base) unset(out, path);
      } else {
        set(out, path, el.value);
      }
    }

    if (base) {
      for (const name in radioNames) {
        if (!radioChecked[name]) unset(out, name.split('.'));
      }
    }

    return out;
  };

  const send = b => {
    const f = b.form;
    const url = f && f.dataset.url;
    if (!url) return false;
    const data = collect(f);
    const path = b.dataset.path;
    const body = path ? get(data, path.split('.')) : data;
    fetch(url, {
      method: f.dataset.method || 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body === undefined ? null : body)
    });
    return false;
  };

  const runButton = btn => {
    const action = btn.dataset.action;
    const url = btn.dataset.url;
    if (!action || !url) return;

    const form = btn.form || btn.closest('form');

    if (action === 'GET') {
      const navigate = form && form.__cjfNavigate;
      if (typeof navigate === 'function') navigate(url);
      else w.location.href = url;
      return;
    }

    let payload;

    if (btn.hasAttribute('data-scope')) {
      const scope = btn.dataset.scope;
      const data = form ? collect(form, form.__cjfData) : {};
      payload = get(data, pointer(scope));
      if (payload === undefined) {
        throw new Error(`CJF: Button scope "${scope}" does not resolve in the form data`);
      }
    } else if (btn.hasAttribute('data-payload')) {
      payload = JSON.parse(btn.dataset.payload);
    } else {
      payload = form ? collect(form, form.__cjfData) : {};
    }

    fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(payload)
    }).catch(err => {
      console.error(`CJF: Button POST ${url} failed`, err);
    });
  };

  const activateTab = (group, index) => {
    group.querySelectorAll('button[data-tab]').forEach((b, i) => {
      const label = b.dataset.label || '';
      b.innerHTML = i === index ? `<u>${esc(label)}</u>` : esc(label);
      if (i === index) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    group.querySelectorAll('[data-tab-panel]').forEach((p, i) => {
      p.hidden = i !== index;
    });
  };

  const applyRule = (el, data) => {
    let rule;
    try {
      rule = JSON.parse(el.dataset.rule);
    } catch (e) {
      return;
    }

    const value = get(data, rule.path);
    const on = value === undefined
      ? !rule.failWhenUndefined
      : matchesSchema(rule.schema, value);

    if (rule.effect === 'HIDE') {
      el.hidden = on;
    } else if (rule.effect === 'SHOW') {
      el.hidden = !on;
    } else {
      const disabled = rule.effect === 'DISABLE' ? on : !on;
      const targets = [];
      if (el.matches && el.matches('input,select,textarea,button')) targets.push(el);
      qa('input,select,textarea,button', el).forEach(x => targets.push(x));
      targets.forEach(x => {
        if (x.hasAttribute('data-lock')) return;
        x.disabled = disabled;
      });
    }
  };

  const refresh = form => {
    const data = collect(form, form.__cjfData);
    form.__cjfData = data;
    qa('[data-rule]', form).forEach(el => applyRule(el, data));
  };

  const render = (root, model, view, data, options) => {
    if (typeof root === 'string') root = d.querySelector(root);
    if (!root) throw new Error('CJF: render target not found');
    if (!model || typeof model !== 'object' || Array.isArray(model)) {
      throw new Error('CJF: model must be an object');
    }
    if (!view || typeof view !== 'object' || Array.isArray(view)) {
      throw new Error('CJF: view must be an object');
    }

    M = model;
    D = data && typeof data === 'object' ? data : {};
    R = root;

    const seq = ++SEQ;
    root.innerHTML = formHTML(view, seq, options);
    const form = q('form', root);
    form.__cjfData = clone(D);
    form.__cjfNavigate = options && typeof options.navigate === 'function' ? options.navigate : null;
    refresh(form);

    if (!root.__cjf) {
      root.__cjf = 1;
      root.addEventListener('input', e => {
        if (e.target.form) refresh(e.target.form);
      });
      root.addEventListener('change', e => {
        if (e.target.form) refresh(e.target.form);
      });
      root.addEventListener('click', e => {
        if (!e.target || !e.target.closest) return;

        const action = e.target.closest('button[data-action]');
        if (action) {
          e.preventDefault();
          try {
            runButton(action);
          } catch (err) {
            console.error(err.message);
          }
          return;
        }

        const tab = e.target.closest('button[data-tab]');
        if (!tab) return;
        const group = tab.closest('[data-layout="categorization"]');
        if (!group) return;
        e.preventDefault();
        activateTab(group, +tab.dataset.tab);
      });
    }

    return {
      form,
      model,
      view,
      data: D,
      collect: () => collect(form),
      refresh: () => refresh(form),
      destroy: () => {
        root.innerHTML = '';
      }
    };
  };

  injectCSS();
  w.CJF = {render, collect, send, version: '0.3.0'};
})(window, document);
