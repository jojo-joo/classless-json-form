'use strict';

let M, D, SEQ = 0, CATEGORY_SEQ = 0;
const q = s => document.querySelector(s);
const qa = (s, r) => r.querySelectorAll(s);
const FMT = {email: 'email', uri: 'url', date: 'date', 'date-time': 'datetime-local', time: 'time'};

const ESC = {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'};
const esc = v => (v == null ? '' : String(v)).replace(/[&<>"]/g, c => ESC[c]);

const humanize = s => String(s)
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
  .replace(/[_-]+/g, ' ')
  .trim()
  .replace(/\b\w/g, c => c.toUpperCase());

const decode = t => t.replace(/~1/g, '/').replace(/~0/g, '~');
const encode = t => String(t).replace(/~/g, '~0').replace(/\//g, '~1');
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const resolve = (base, basePath, scope) => {
  const toks = scope === '#' || scope === '#/' ? [] : scope[0] !== '#' ? [decode(scope)] : scope.slice(2).split('/').map(decode);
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
    } else {
      /* JSON Forms also allows the bare property name as a relative scope. */
      key = t;
      parent = s;
      s = s && (s.properties ? s.properties[t] : s[t]);
      path.push(t);
    }
  }

  const required = !!(parent && parent.required && key != null && parent.required.includes(key));
  return {schema: s, path, required, key};
};

const get = (o, p) => p.reduce((v, k) => v == null ? v : v[k], o);
const set = (o, p, v) => {
  let t = o;
  for (let i = 0; i < p.length; i++) {
    const k = p[i];
    if (i === p.length - 1) return void (t[k] = v);
    if (t[k] == null || typeof t[k] !== 'object') {
      t[k] = typeof p[i + 1] === 'number' || /^\d+$/.test(p[i + 1]) ? [] : {};
    }
    t = t[k];
  }
};

const unset = (o, p) => {
  let t = o;
  for (let i = 0; i < p.length - 1; i++) t = t == null ? undefined : t[p[i]];
  if (t != null) delete t[p[p.length - 1]];
};

const clone = v => JSON.parse(JSON.stringify(v));

const idOf = p => SEQ + '-' + p.join('-').replace(/[^\w-]/g, '-');
const nameOf = p => p.join('.');

const labelOf = (n, s, key) => {
  if (n.label === false) return '';
  if (typeof n.label === 'string') return n.label;
  if (s && typeof s.title === 'string') return s.title;
  return key == null ? '' : humanize(key);
};

const enumOptions = s =>
  Array.isArray(s.enum) ? s.enum.map(v => ({value: v, label: String(v)}))
    : Array.isArray(s.oneOf) && s.oneOf.every(item => item && has(item, 'const'))
      ? s.oneOf.map(item => ({
        value: item.const,
        label: typeof item.title === 'string' ? item.title : String(item.const)
      }))
      : [];

const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);

const matchesSchema = (schema, value) => {
  if (schema === true) return true;
  if (schema === false) return false;
  if (!isObject(schema)) return true;
  if (has(schema, 'const') && value !== schema.const) return false;
  if (has(schema, 'not') && matchesSchema(schema.not, value)) return false;
  return true;
};

const ruleAttrs = (n, ctx) => {
  if (!n.rule) return '';
  const rule = n.rule;
  const effect = String(rule.effect || '').toUpperCase();

  const c = rule.condition;

  const path = resolve(ctx.schema, ctx.path, c.scope).path;
  return ` data-rule="${esc(JSON.stringify([effect, path, c.schema, c.failWhenUndefined === true]))}"`;
};
const isNum = s => s.type === 'number';
const req = on => on ? ' data-req' : '';
const inputHTML = (s, path, id, opts) => {
  const type = opts.slider ? 'range'
    : s.type === 'boolean' ? 'checkbox' : isNum(s) ? 'number' : FMT[s.format] || 'text';
  const v = get(D, path);
  let a = ` type="${type}" id="${id}" name="${nameOf(path)}"`;

  if (opts.aria) a += ` aria-label="${esc(opts.aria)}"`;
  if (opts.switch && type === 'checkbox') a += ' role="switch"';
  if (opts.ro) a += type === 'checkbox' || type === 'range' ? ' disabled data-lock' : ' readonly data-lock';
  if (opts.slider) {
    const step = typeof s.multipleOf === 'number' && Number.isFinite(s.multipleOf) && s.multipleOf > 0
      ? s.multipleOf : 'any';
    a += ` min="${esc(s.minimum)}" max="${esc(s.maximum)}" step="${esc(step)}" data-type="number"`;
  }
  if (type === 'datetime-local' || type === 'time') a += ' step="1"';
  if (type === 'checkbox') {
    if (v === true) a += ' checked';
  } else if (v != null) {
    a += ` value="${esc(v)}"`;
  }
  return `<input${a}>`;
};

const selectHTML = (s, path, id, opts) => {
  const cur = get(D, path);
  const aria = (opts.aria ? ` aria-label="${esc(opts.aria)}"` : '') + (opts.ro ? ' disabled data-lock' : '');
  return `<select id="${id}" name="${nameOf(path)}"${isNum(s) ? ' data-type="number"' : ''}${aria}><option value=""></option>` +
    enumOptions(s).map(o =>
      `<option value="${esc(o.value)}"${String(o.value) === String(cur) ? ' selected' : ''}>${esc(o.label)}</option>`
    ).join('') + '</select>';
};

const radioBody = (s, path, id, ro, label) => {
  const cur = get(D, path);
  const number = isNum(s) ? ' data-type="number"' : '';
  return `<fieldset>${label ? `<legend class="cjf-sr">${esc(label)}</legend>` : ''}` +
    enumOptions(s).map((option, i) =>
      `<label><input type="radio" id="${id}-${i}" name="${nameOf(path)}"${number} value="${esc(option.value)}"` +
      `${String(option.value) === String(cur) ? ' checked' : ''}${ro ? ' disabled data-lock' : ''}> ${esc(option.label)}</label>`
    ).join('') + '</fieldset>';
};

const actionAttrs = (action, path) =>
  action === 'upload' || action === 'download'
    ? ` data-action="${action}" data-scope="${esc(JSON.stringify(path))}"`
    : '';

const buttonBody = (s, path, key, ro, action) =>
  '<h>' + enumOptions(s).map(option => {
    let a = ` type="button" value="${esc(option.label)}"`;
    if (action === 'upload') {
      a += ` data-action="upload" data-scope="${esc(JSON.stringify(path))}"` +
        ` data-key="${esc(key == null ? '' : key)}"` +
        ` data-value="${esc(JSON.stringify(option.value))}"`;
    }
    if (ro) a += ' disabled data-lock';
    return `<input${a}>`;
  }).join('') + '</h>';

const vHTML = (label, body, attrs, required, forId) =>
  `<v${attrs}>${label ? `<label${req(required)}${forId ? ` for="${forId}"` : ''}>${esc(label)}</label>` : ''}${body}</v>`;

const controlHTML = (n, ctx) => {

  const r = resolve(ctx.schema, ctx.path, n.scope);
  const s = r.schema;
  const label = labelOf(n, s, r.key);
  const ro = roOf(n, ctx) || !!(s && s.readOnly);
  const attrs = ruleAttrs(n, ctx);

  const format = n.options && n.options.format;
  const action = n.options && n.options.action;
  if (format === 'button') {
    return `<v${attrs}><input type="button" value="${esc(n.title)}"${actionAttrs(action, r.path)}` +
      `${ro ? ' disabled data-lock' : ''}></v>`;
  }
  if (format === 'buttons') {
    return vHTML(label, buttonBody(s, r.path, r.key, ro, action), attrs, r.required, '');
  }

  if (s.type === 'array' || s.items) {
    return arrayHTML(n, s, r.path, label, r.required, ro, attrs);
  }
  if (s.type === 'object' || s.properties) {
    return objectHTML(label, r.required, s, r.path, ro, attrs);
  }

  const id = idOf(r.path);
  const options = enumOptions(s);
  const radio = format === 'radio';
  const radioGroup = options.length > 0 && radio;
  if (radioGroup) {
    return `<v${attrs}>` +
      `${label ? `<span class="cjf-lbl"${req(r.required)} aria-hidden="true">${esc(label)}</span>` : ''}` +
      `<h>${radioBody(s, r.path, id, ro, label)}</h></v>`;
  }
  const body = format === 'slider'
    ? inputHTML(s, r.path, id, {ro, slider: true})
    : options.length ? selectHTML(s, r.path, id, {ro})
      : inputHTML(s, r.path, id, {ro, switch: format === 'switch'});
  return vHTML(label, body, attrs, r.required, id);
};

const autoFields = (s, path, ro) => {
  if (!s.properties) return '';
  return Object.keys(s.properties).map(k =>
    controlHTML({scope: '#/properties/' + encode(k)}, {schema: s, path, readonly: ro})).join('');
};

const fieldsetHTML = (label, body, attrs, required) =>
  `<fieldset${attrs}>${label ? `<legend${req(required)}>${esc(label)}</legend>` : ''}${body}</fieldset>`;

const objectHTML = (label, required, s, path, ro, attrs) =>
  fieldsetHTML(label, autoFields(s, path, ro), attrs, required);

const tableLabel = (s, key) => labelOf({}, s, key);

const cellHTML = (s, path, ro, label) => {
  if (s.type === 'object' || s.items) {
    const v = get(D, path);
    return `<input type="text" value="${esc(JSON.stringify(v ?? null))}" readonly data-lock` +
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
  const head = (obj && props.length)
    ? props.map(k => `<th${req(item.required && item.required.includes(k))}>${esc(tableLabel(item.properties[k], k))}</th>`).join('')
    : `<th>${esc(tableLabel(item, 'Value'))}</th>`;
  const rows = arr.map((v, i) => {
    const base = path.concat(i);
    const cells = (obj && props.length)
      ? props.map(k => `<td>${cellHTML(item.properties[k], base.concat(k), ro, tableLabel(item.properties[k], k))}</td>`).join('')
      : `<td>${cellHTML(item, base, ro, tableLabel(item, 'Value'))}</td>`;
    return `<tr><td>${i + 1}</td>${cells}</tr>`;
  }).join('');
  return `<table><thead><tr><th>#</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
};

const arrayCards = (s, path, arr, ro, detail) => {
  const item = s.items || {};
  return arr.map((v, i) => {
    const base = path.concat(i);
    const inner = detail
      ? viewHTML(detail, {schema: item, path: base, readonly: ro})
      : (item.type === 'object' || item.properties)
        ? autoFields(item, base, ro)
        : controlHTML({scope: '#', label: 'Value'}, {schema: item, path: base, readonly: ro});
    return `<details${i ? '' : ' open'}><summary>${i + 1}</summary>${inner}</details>`;
  }).join('');
};

const arrayHTML = (n, s, path, label, required, ro, attrs) => {
  const arr = get(D, path) || [];
  const detail = n.options && n.options.detail;
  const cards = detail && typeof detail === 'object';
  const table = !cards && (typeof detail !== 'string' || detail.toUpperCase() === 'DEFAULT');
  return fieldsetHTML(label,
    table ? arrayTable(s, path, arr, ro) : arrayCards(s, path, arr, ro, cards ? detail : null),
    attrs, required);
};

const roOf = (n, ctx) => !!(ctx.readonly || (n.options && n.options.readonly === true));
const labelText = n => n.label === false ? '' : (n.label || '');

const childrenHTML = (n, ctx) => {
  const ro = roOf(n, ctx);
  return (n.elements || []).map(e => viewHTML(e, {...ctx, readonly: ro})).join('');
};

const groupHTML = (n, ctx) =>
  fieldsetHTML(labelText(n), childrenHTML(n, ctx), ruleAttrs(n, ctx), false);

const categoryHTML = (n, ctx, open) =>
  `<details${open ? ' open' : ''}${ctx.categoryGroup ? ` name="${esc(ctx.categoryGroup)}"` : ''}${ruleAttrs(n, ctx)}><summary>${esc(labelText(n))}</summary>${childrenHTML(n, ctx)}</details>`;

const categorizationHTML = (n, ctx) => {
  const ro = roOf(n, ctx);
  const group = `cjf-cat-${++CATEGORY_SEQ}`;
  const body = (n.elements || []).map((e, i) => {
    return categoryHTML(e, {...ctx, readonly: ro, categoryGroup: group}, i === 0);
  }).join('');
  return `<div data-layout="categorization"${ruleAttrs(n, ctx)}>${body}</div>`;
};

const verticalHTML = (n, ctx) => {
  const attrs = ruleAttrs(n, ctx);
  const body = childrenHTML(n, ctx);
  return attrs ? `<div data-layout="vertical"${attrs}>${body}</div>` : body;
};

const horizontalHTML = (n, ctx) => {
  const elements = n.elements || [];
  return `<div data-layout="horizontal"${ruleAttrs(n, ctx)} style="--n:${elements.length || 1}">${childrenHTML(n, ctx)}</div>`;
};

const VIEWS = {
  Control: controlHTML,
  VerticalLayout: verticalHTML,
  HorizontalLayout: horizontalHTML,
  Group: groupHTML,
  Categorization: categorizationHTML,
  Category: categoryHTML
};

const viewHTML = (n, ctx) => {
  const type = n.type || 'Control';
  return VIEWS[type](n, ctx);
};

const formHTML = view => {
  const opts = view.options || {};
  const form = opts.form === undefined ? 'stacked' : opts.form;
  const ratio = /^aligned-(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(form);
  let layout = 'stacked';
  let style = '';

  if (form === 'aligned' || ratio) {
    layout = 'aligned';
    if (ratio) style = ` style="--cols:${ratio[1]}fr ${ratio[2]}fr"`;
  }

  const ctx = {schema: M, path: [], readonly: !!(view.options && view.options.readonly === true)};
  return `<form data-layout="${layout}"${style}>${viewHTML(view, ctx)}</form>`;
};

const collect = (form, base) => {
  const out = base ? clone(base) : {};
  const radios = {};

  for (const el of qa('input,select', form)) {
    if (!el.name) continue;
    const path = el.name.split('.');
    if (el.type === 'radio') {
      if (el.checked) {
        radios[el.name] = true;
        set(out, path, el.dataset.type === 'number' ? +el.value : el.value);
      } else if (!radios[el.name]) {
        radios[el.name] = false;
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
    for (const name in radios) {
      if (!radios[name]) unset(out, name.split('.'));
    }
  }

  return out;
};

const applyRule = (el, data) => {
  let rule;
  try {
    rule = JSON.parse(el.dataset.rule);
  } catch {
    return;
  }

  const [effect, path, schema, failWhenUndefined] = rule;
  const value = get(data, path);
  const on = value === undefined ? !failWhenUndefined : matchesSchema(schema, value);

  if (effect === 'HIDE') {
    el.hidden = on;
  } else if (effect === 'SHOW') {
    el.hidden = !on;
  } else {
    const disabled = effect === 'DISABLE' ? on : !on;
    qa('input,select', el).forEach(x => {
      if (!x.hasAttribute('data-lock')) x.disabled = disabled;
    });
  }
};

const refresh = form => {
  const data = collect(form, form.__cjfData);
  form.__cjfData = data;
  qa('[data-rule]', form).forEach(el => applyRule(el, data));
};

const readData = async (res, label) => {
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.text()).trim(); } catch {}
    console.error(`CJF: ${label} failed: HTTP ${res.status}${detail ? ' ' + detail.slice(0, 200) : ''}`);
    return null;
  }
  if (res.status === 204) return {has: false};
  const text = await res.text();
  if (!text.trim()) return {has: false};
  try {
    return {has: true, value: JSON.parse(text)};
  } catch (err) {
    console.error(`CJF: ${label} returned invalid JSON`, err);
    return null;
  }
};

const applyScopeData = (form, path, value) => {
  const meta = form.__cjfMeta;
  if (!meta || meta.root.__cjfGen !== form.__cjfGen) return;
  refresh(form);
  let data = form.__cjfData;
  if (!path.length) {
    data = value;
  } else {
    data = clone(data);
    set(data, path, value);
  }
  renderForm(meta.root, meta.model, meta.view, data, meta.config, true);
};

const doRequest = async (form, direction, payload, path) => {
  const meta = form.__cjfMeta;
  const endpoint = meta && meta.config && meta.config[direction];
  if (!endpoint || !endpoint.url) return;
  const method = String(endpoint.method || '').toUpperCase();
  const init = {method, headers: {'Accept': 'application/json'}};
  if (payload !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(payload);
  }
  try {
    const res = await fetch(endpoint.url, init);
    const result = await readData(res, `${method} ${endpoint.url}`);
    if (result && result.has) applyScopeData(form, path, result.value);
  } catch (err) {
    console.error(`CJF: ${method} ${endpoint.url} failed`, err);
  }
};

const renderForm = (root, model, view, data, config, noAuto) => {
  if (typeof root === 'string') root = q(root);
  if (!root) throw new Error('CJF: no target');

  M = model;
  D = data && typeof data === 'object' ? data : {};

  ++SEQ;
  root.__cjfGen = (root.__cjfGen || 0) + 1;
  root.innerHTML = formHTML(view);
  const form = root.firstElementChild;
  form.__cjfData = clone(D);
  form.__cjfGen = root.__cjfGen;
  form.__cjfMeta = {
    root,
    model,
    view,
    config: {
      upload: config && config.upload,
      download: config && config.download
    }
  };
  refresh(form);

  if (!root.__cjf) {
    root.__cjf = 1;
    for (const type of ['input', 'change']) {
      root.addEventListener(type, e => {
        if (e.target.form) refresh(e.target.form);
      });
    }
    root.addEventListener('click', e => {
      const button = e.target.closest('input[type=button][data-action]');
      if (!button) return;
      const form = button.form;
      if (!form || !form.__cjfMeta) return;
      let path;
      try {
        path = JSON.parse(button.dataset.scope || '[]');
      } catch (err) {
        return;
      }
      if (!Array.isArray(path)) return;
      if (button.dataset.action === 'download') {
        doRequest(form, 'download', undefined, path);
      } else if (button.dataset.action === 'upload') {
        if (button.hasAttribute('data-value')) {
          let value;
          try {
            value = JSON.parse(button.dataset.value);
          } catch (err) {
            return;
          }
          const key = button.dataset.key;
          doRequest(form, 'upload', key ? {[key]: value} : value, path);
        } else {
          refresh(form);
          const data = form.__cjfData || {};
          const value = path.length ? get(data, path) : data;
          doRequest(form, 'upload', value === undefined ? null : value, path);
        }
      }
    });
  }

  const download = form.__cjfMeta.config.download;
  if (!noAuto && download && download.auto !== false) doRequest(form, 'download', undefined, []);

  return form;
};

/* ---- start here ---- */

const cfg = window.CJF_CONFIG;

if (cfg) {
  const app = q('main');
  const forms = cfg.forms || [];

  if (forms.length > 1) {
    app.innerHTML = `<nav>${forms.map(form => `<a href="#" onclick="event.preventDefault()">${esc(form.name || '')}</a>`).join('')}</nav>` +
      '<div hidden></div>'.repeat(forms.length);
    const nav = app.firstElementChild;
    const tabs = [...nav.children];
    const panels = [...app.children].slice(1);

    const activate = index => {
      tabs.forEach((tab, i) => tab.setAttribute('aria-current', i === index ? 'page' : 'false'));
      panels.forEach((panel, i) => { panel.hidden = i !== index; });
    };

    nav.onclick = event => {
      const tab = event.target.closest('a');
      if (tab) activate(tabs.indexOf(tab));
    };

    activate(0);
  }

  forms.forEach((entry, i) => {
    const panel = forms.length > 1 ? app.children[i + 1] : app;
    renderForm(panel, entry.model, entry.view, clone(entry.data || {}), entry);
  });
}

window.CJF = {render: renderForm, collect};
