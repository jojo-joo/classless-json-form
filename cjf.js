/*!
 * cjf.js v0.6 - classless JSON form
 * model: JSON Schema 2020-12 subset (type/format/enum)
 * view:  form / fieldset / field tree, bind = data path
 * data:  plain object
 */
((w, d) => {
  'use strict';

  let M, D;
  const FMT = {
    email: 'email', uri: 'url', date: 'date',
    'date-time': 'datetime-local', time: 'time'
  };

  const esc = v => (v == null ? '' : String(v))
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const get = (o, p) => p.split('.').reduce((o, k) => o && o[k], o);

  const set = (o, p, v) => {
    const a = p.split('.');
    for (let i = 0; i < a.length - 1; i++) {
      const k = a[i];
      if (!o[k] || typeof o[k] !== 'object') {
        o[k] = /^\d+$/.test(a[i + 1]) ? [] : {};
      }
      o = o[k];
    }
    o[a[a.length - 1]] = v;
  };

  const fieldAt = p => {
    const a = p.split('.');
    let s = M, r = false;
    for (const k of a) {
      if (s.items) { r = false; s = s.items; }
      else { r = !!(s.required && s.required.includes(k)); s = s.properties[k]; }
    }
    return [s, r];
  };

  const inputHTML = (s, p, id) => {
    const t = s.type === 'boolean' ? 'checkbox'
      : s.type === 'number' ? 'number'
        : FMT[s.format] || 'text';
    const v = get(D, p);
    let a = ` type="${t}" id="${id}" name="${p}"`;
    if (t === 'datetime-local' || t === 'time') a += ' step="1"';
    if (t === 'checkbox') {
      if (v === true) a += ' checked';
    } else if (v !== undefined) {
      a += ` value="${esc(v)}"`;
    }
    return `<input${a}>`;
  };

  const selectHTML = (s, p, id) => {
    const cur = get(D, p);
    let h = `<select id="${id}" name="${p}"><option value=""></option>`;
    for (const v of s.enum) {
      h += `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(v)}</option>`;
    }
    return `${h}</select>`;
  };

  const ctrl = (s, p, id) => s.enum ? selectHTML(s, p, id) : inputHTML(s, p, id);

  const fieldHTML = n => {
    const p = n.bind, [s, r] = fieldAt(p);
    if (s.items) {
      const arr = get(D, p) || [];
      let h = `<fieldset><legend${r ? ' data-req' : ''}>${esc(n.label || '')}</legend>`;
      for (let i = 0; i < arr.length; i++) {
        const q = p + '.' + i, id = `cjf-${q.replace(/[^\w-]/g, '-')}`;
        h += `<row><label for="${id}">${i + 1}</label>${ctrl(s.items, q, id)}</row>`;
      }
      return `${h}</fieldset>`;
    }
    const id = `cjf-${p.replace(/[^\w-]/g, '-')}`;
    const lab = `<label${r ? ' data-req' : ''} for="${id}">${esc(n.label || '')}</label>`;
    return `<row>${lab}${ctrl(s, p, id)}</row>`;
  };

  const nodes = list => {
    let h = '';
    for (const n of list) {
      if (n.children) {
        h += `<fieldset>${n.label ? `<legend>${esc(n.label)}</legend>` : ''}${nodes(n.children)}</fieldset>`;
      } else if (n.bind) {
        h += fieldHTML(n);
      }
    }
    return h;
  };

  const actions = list => {
    if (!list) return '';
    let h = '<div data-actions>';
    for (const b of list) {
      const t = b.type === 'reset' ? 'reset' : 'submit';
      h += `<input type="${t}" value="${esc(b.label || (t === 'reset' ? 'Reset' : 'Save'))}">`;
    }
    return `${h}</div>`;
  };

  const formHTML = (f, i) =>
    `<form id="cjf-form-${i}"${i ? ' hidden' : ''}>${nodes(f.children || [])}${actions(f.buttons)}</form>`;

  const collect = form => {
    const out = {};
    for (const el of form.querySelectorAll('[name]')) {
      const p = el.name;
      if (el.type === 'checkbox') set(out, p, el.checked);
      else if (el.type === 'number') {
        if (el.value !== '') set(out, p, +el.value);
      } else set(out, p, el.value);
    }
    return out;
  };

  const render = (root, model, view, data, options = {}) => {
    M = model; D = data;
    const title = view.forms[0].title;
    const nav = view.forms.map((f, i) => `<li><a href="#" data-i="${i}">${esc(f.title)}</a></li>`).join('');
    root.innerHTML = `<header><button id="cjf-menu" aria-label="menu">☰</button><h1 id="cjf-title">${esc(title)}</h1><nav id="cjf-nav"><ul>${nav}</ul></nav></header>` +
      view.forms.map(formHTML).join('');
    d.title = view.title;

    const list = root.querySelector('#cjf-nav');
    root.querySelector('#cjf-menu').onclick = () => list.classList.toggle('open');
    list.onclick = e => {
      const a = e.target.closest('a');
      if (!a) return;
      e.preventDefault();
      const i = +a.dataset.i;
      root.querySelectorAll('form').forEach((f, j) => f.hidden = i !== j);
      root.querySelector('#cjf-title').textContent = view.forms[i].title;
      list.classList.remove('open');
    };

    if (!root.__cjf) {
      root.__cjf = 1;
      root.addEventListener('submit', e => {
        e.preventDefault();
        const out = {};
        root.querySelectorAll('form').forEach(f => Object.assign(out, collect(f)));
        options.onSubmit && options.onSubmit(out, e.target);
      });
    }
    return root;
  };

  w.CJF = { render, collect };
})(window, document);
