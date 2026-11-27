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

  const esc = v => (v == null ? '' : String(v))
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const humanize = s => String(s)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\s*./, c => c.toUpperCase())
    .trim();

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

  const idOf = p => 'cjf' + SEQ + '-' + p.map(v => String(v).replace(/[^\w-]/g, '-')).join('-');
  const nameOf = p => p.join('.');

  const labelOf = (n, s, key) => {
    if (n.label === false) return '';
    if (typeof n.label === 'string') return n.label;
    if (s && typeof s.title === 'string') return s.title;
    return key == null ? '' : humanize(key);
  };

  const isReadOnly = (n, ctx, s) =>
    !!(ctx.readonly || (n.options && n.options.readonly === true) || (s && s.readOnly));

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
    const number = s.type === 'number' || s.type === 'integer' ? ' data-type="number"' : '';
    let h = `<select id="${id}" name="${nameOf(path)}"${number}`;
    if (opts.aria) h += ` aria-label="${esc(opts.aria)}"`;
    if (opts.ro) h += ' disabled data-lock';
    h += '><option value=""></option>';
    for (const v of s.enum) {
      h += `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(v)}</option>`;
    }
    return `${h}</select>`;
  };

  const radioBody = (s, path, id, ro) => {
    const cur = get(D, path);
    const number = s.type === 'number' || s.type === 'integer' ? ' data-type="number"' : '';
    let h = '<h role="radiogroup">';
    s.enum.forEach((v, i) => {
      h += `<label><input type="radio" id="${id}-${i}" name="${nameOf(path)}"${number} value="${esc(v)}"` +
        `${String(v) === String(cur) ? ' checked' : ''}${ro ? ' disabled data-lock' : ''}> ${esc(v)}</label>`;
    });
    return `${h}</h>`;
  };

  const scalarHTML = (s, path, id, opts) => {
    if (s.enum && opts.radio) return radioBody(s, path, id, opts.ro);
    return s.enum ? selectHTML(s, path, id, opts) : inputHTML(s, path, id, opts);
  };

  const conditionAttrs = (n, ctx) => {
    const c = n.hide || n.disable;
    if (!c) return '';
    const act = n.hide ? 'hide' : 'disable';
    const p = typeof c.if === 'string' && c.if.charAt(0) === '#'
      ? resolve(ctx.schema, ctx.path, c.if).path
      : String(c.if).split('.');
    return ` data-act="${act}" data-if="${esc(p.join('.'))}" data-eq="${esc(c.eq)}"`;
  };

  const controlHTML = (n, ctx) => {
    if (!n.scope) throw new Error('CJF: every Control needs a "scope"');

    const r = resolve(ctx.schema, ctx.path, n.scope);
    const s = r.schema;
    const label = labelOf(n, s, r.key);
    const ro = isReadOnly(n, ctx, s);

    if (s.type === 'array' || s.items) {
      return arrayHTML(n, s, r.path, label, r.required, ro);
    }
    if (s.type === 'object' || s.properties) {
      return objectHTML(label, r.required, s, r.path, ro);
    }

    const id = idOf(r.path);
    const radio = !!(n.options && n.options.format === 'radio');
    const sw = !!(n.options && n.options.switch === true);
    const body = scalarHTML(s, r.path, id, {ro, radio, switch: sw});
    const forAttr = radio && s.enum ? '' : ` for="${id}"`;
    return `<v${conditionAttrs(n, ctx)}${label ? '' : ' data-alone'}>` +
      `${label ? `<label${r.required ? ' data-req' : ''}${forAttr}>${esc(label)}</label>` : ''}` +
      `${body}</v>`;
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

  const objectHTML = (label, required, s, path, ro) => {
    return `<fieldset>${label ? `<legend${required ? ' data-req' : ''}>${esc(label)}</legend>` : ''}` +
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
    return s.enum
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

  const arrayHTML = (n, s, path, label, required, ro) => {
    const arr = get(D, path) || [];
    const detail = n.options && n.options.detail;
    let body;

    if (detail && typeof detail === 'object') {
      body = arrayCards(s, path, arr, ro, detail);
    } else {
      const mode = typeof detail === 'string' ? detail.toUpperCase() : 'DEFAULT';
      body = mode === 'DEFAULT' ? arrayTable(s, path, arr, ro) : arrayCards(s, path, arr, ro, null);
    }

    return `<fieldset>${label ? `<legend${required ? ' data-req' : ''}>${esc(label)}</legend>` : ''}` +
      `${body}</fieldset>`;
  };

  const groupHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const label = n.label === false ? '' : (n.label || '');
    const body = (n.elements || []).map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro})
    ).join('');
    return `<fieldset>${label ? `<legend>${esc(label)}</legend>` : ''}${body}</fieldset>`;
  };

  const categoryHTML = (n, ctx) => groupHTML(n, ctx);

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
        `${selected ? ' aria-current="page"' : ''}>` +
        `${selected ? `<u>${esc(label)}</u>` : esc(label)}</button>`;
    }).join('');

    const panels = categories.map((e, i) => {
      const body = (e.elements || []).map(child =>
        viewHTML(child, {schema: ctx.schema, path: ctx.path, readonly: ro})
      ).join('');
      return `<div data-tab-panel="${i}"${i === 0 ? '' : ' hidden'}>${body}</div>`;
    }).join('');

    return `<div data-layout="categorization"><nav data-tabs>${tabs}</nav>${panels}</div>`;
  };

  const verticalHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    return (n.elements || []).map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro})
    ).join('');
  };

  const horizontalHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const elements = n.elements || [];
    const body = elements.map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro})
    ).join('');
    return `<div data-layout="horizontal" style="--n:${elements.length || 1}">${body}</div>`;
  };

  const viewHTML = (n, ctx) => {
    if (!n || typeof n !== 'object') return '';
    switch (n.type) {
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
      default:
        throw new Error(`CJF: unknown view element "${n.type}"`);
    }
  };

  const formHTML = (view, seq, options) => {
    const ro = !!(options && options.readonly) ||
      !!(view.options && view.options.readonly === true);
    const stacked = !(view.options && view.options.stacked === false);
    const ctx = {schema: M, path: [], readonly: ro};
    const body = viewHTML(view, ctx);
    const url = view.url
      ? ` data-url="${esc(view.url)}" data-method="${esc(view.method || 'POST')}"`
      : '';

    return `<form id="cjf-form-${seq}" data-layout="${stacked ? 'stacked' : 'aligned'}"${url}>${body}</form>`;
  };

  const collect = form => {
    const formEl = form && form.form ? form.form : form;
    const out = {};
    for (const el of qa('input,select,textarea', formEl)) {
      if (!el.name) continue;
      const path = el.name.split('.');
      if (el.type === 'radio') {
        if (el.checked) set(out, path, el.dataset.type === 'number' ? +el.value : el.value);
      } else if (el.type === 'checkbox') {
        set(out, path, el.checked);
      } else if (el.type === 'number' || el.dataset.type === 'number') {
        if (el.value !== '') set(out, path, +el.value);
      } else {
        set(out, path, el.value);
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

  const refresh = form => {
    const data = collect(form);
    qa('[data-if]', form).forEach(el => {
      const on = String(get(data, el.dataset.if.split('.'))) === el.dataset.eq;
      if (el.dataset.act === 'hide') {
        el.hidden = on;
      } else {
        qa('input,select', el).forEach(x => {
          if (x.hasAttribute('data-lock')) return;
          x.disabled = on;
        });
      }
    });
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

  w.CJF = {render, collect, send, version: '0.3.0'};
})(window, document);
