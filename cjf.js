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
    if (scope === '#') return [];
    if (typeof scope !== 'string' || scope.slice(0, 2) !== '#/') {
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
    if (n.bind !== undefined) {
      throw new Error('CJF: "bind" is not supported in v0.3; use "scope"');
    }
    if (!n.scope) throw new Error('CJF: every Control needs a "scope"');

    const r = resolve(ctx.schema, ctx.path, n.scope);
    const s = r.schema;
    const label = labelOf(n, s, r.key);
    const ro = isReadOnly(n, ctx, s);

    if (s.type === 'array' || s.items) {
      return arrayHTML(n, s, r.path, label, r.required, ro, ctx);
    }
    if (s.type === 'object' || s.properties) {
      return objectHTML(label, r.required, s, r.path, ro, ctx);
    }

    const id = idOf(r.path);
    const radio = !!(n.options && n.options.format === 'radio');
    const sw = !!(n.options && (n.options.switch === true || n.options.format === 'switch'));
    const body = scalarHTML(s, r.path, id, {ro, radio, switch: sw});
    const forAttr = radio && s.enum ? '' : ` for="${id}"`;
    return `<v${conditionAttrs(n, ctx)}${label ? '' : ' data-alone'}>` +
      `${label ? `<label${r.required ? ' data-req' : ''}${forAttr}>${esc(label)}</label>` : ''}` +
      `${body}</v>`;
  };

  const autoFields = (s, path, ro, ctx) => {
    if (!s.properties) return '';
    return Object.keys(s.properties).map(k =>
      controlHTML({type: 'Control', scope: '#/properties/' + encode(k)}, {
        schema: s,
        path,
        readonly: ro,
        state: ctx.state
      })
    ).join('');
  };

  const objectHTML = (label, required, s, path, ro, ctx) => {
    return `<fieldset>${label ? `<legend${required ? ' data-req' : ''}>${esc(label)}</legend>` : ''}` +
      `${autoFields(s, path, ro, ctx)}</fieldset>`;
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

  const arrayCards = (s, path, arr, ro, ctx, detail) => {
    const item = s.items || {};
    let out = '';
    arr.forEach((v, i) => {
      const base = path.concat(i);
      const inner = detail
        ? viewHTML(detail, {schema: item, path: base, readonly: ro, state: ctx.state})
        : (item.type === 'object' || item.properties)
          ? autoFields(item, base, ro, ctx)
          : controlHTML({type: 'Control', scope: '#', label: 'Value'}, {
            schema: item,
            path: base,
            readonly: ro,
            state: ctx.state
          });
      out += `<details${i === 0 ? ' open' : ''}><summary>${i + 1}</summary>${inner}</details>`;
    });
    return out;
  };

  const arrayHTML = (n, s, path, label, required, ro, ctx) => {
    const arr = get(D, path) || [];
    const detail = n.options && n.options.detail;
    let body;

    if (detail && typeof detail === 'object') {
      body = arrayCards(s, path, arr, ro, ctx, detail);
    } else {
      const mode = typeof detail === 'string' ? detail.toUpperCase() : 'DEFAULT';
      body = mode === 'DEFAULT' ? arrayTable(s, path, arr, ro) : arrayCards(s, path, arr, ro, ctx, null);
    }

    return `<fieldset>${label ? `<legend${required ? ' data-req' : ''}>${esc(label)}</legend>` : ''}` +
      `${body}</fieldset>`;
  };

  const groupHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const label = n.label === false ? '' : (n.label || '');
    const body = (n.elements || []).map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro, state: ctx.state})
    ).join('');
    return `<fieldset>${label ? `<legend>${esc(label)}</legend>` : ''}${body}</fieldset>`;
  };

  const accordionHTML = (n, ctx) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    let open = '';
    if (!ctx.state.opened) {
      ctx.state.opened = true;
      open = ' open';
    }
    const body = (n.elements || []).map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro, state: ctx.state})
    ).join('');
    return `<details name="cjf${SEQ}-acc"${open}><summary>${esc(n.title || n.label || '')}</summary>${body}</details>`;
  };

  const buttonHTML = (n, ctx) => {
    let path = '';
    if (n.scope) path = resolve(ctx.schema, ctx.path, n.scope).path.join('.');
    return `<input type="button" value="${esc(n.title || n.label || 'Button')}"` +
      `${path ? ` data-path="${esc(path)}"` : ''} onclick="return CJF.send(this)">`;
  };

  const horizontalHTML = (n, ctx, legacy) => {
    const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
    const body = (n.elements || []).map(e =>
      viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro, state: ctx.state})
    ).join('');
    if (legacy) {
      const label = n.label ? `<label>${esc(n.label)}</label>` : '';
      return `<v${label ? '' : ' data-alone'}>${label}<h>${body}</h></v>`;
    }
    return `<div data-layout="horizontal">${body}</div>`;
  };

  const viewHTML = (n, ctx) => {
    if (!n || typeof n !== 'object') return '';
    if (n.bind !== undefined) {
      throw new Error('CJF: "bind" is not supported in v0.3; use "scope"');
    }
    const type = n.type || (n.scope ? 'Control' : null);
    switch (type) {
      case 'Control':
      case 'control':
        return controlHTML(n, ctx);
      case 'VerticalLayout':
      case 'vertical': {
        const ro = !!(ctx.readonly || (n.options && n.options.readonly === true));
        return (n.elements || []).map(e =>
          viewHTML(e, {schema: ctx.schema, path: ctx.path, readonly: ro, state: ctx.state})
        ).join('');
      }
      case 'Group':
      case 'group':
        return groupHTML(n, ctx);
      case 'horizontal':
        return horizontalHTML(n, ctx, true);
      case 'HorizontalLayout':
        return horizontalHTML(n, ctx, false);
      case 'accordion':
        return accordionHTML(n, ctx);
      case 'button':
        return buttonHTML(n, ctx);
      default:
        throw new Error(`CJF: unknown view element "${type}"`);
    }
  };

  const formHTML = (view, seq, options) => {
    const form = typeof view.type === 'string' && view.type.slice(0, 5) === 'form-';
    let layout = 'stacked', style = '';
    let elements;

    if (form) {
      elements = view.elements || [];
      if (view.type === 'form-aligned') {
        layout = 'aligned';
      } else if (view.type.slice(0, 13) === 'form-aligned-') {
        layout = 'aligned';
        const cols = view.type.slice(13).split('-');
        style = ` style="--cols:${cols[0] || 1}fr ${cols[1] || 1}fr"`;
      }
    } else {
      /* A JSON Forms UI schema is a single element or a layout at the root. */
      elements = [view];
    }

    const ro = !!(options && options.readonly) ||
      !!(view.options && view.options.readonly === true);
    const ctx = {schema: M, path: [], readonly: ro, state: {opened: false}};
    const body = elements.map(e => viewHTML(e, ctx)).join('');
    const url = form && view.url
      ? ` data-url="${esc(view.url)}" data-method="${esc(view.method || 'POST')}"`
      : '';

    return `<form id="cjf-form-${seq}" data-layout="${layout}"${style}${url}>${body}</form>`;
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
