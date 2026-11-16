/*!
 * cjf.js v0.6 - classless JSON form
 * model: JSON Schema 2020-12 subset (type/format/enum)
 * view:  form / fieldset / field tree, bind = data path
 * data:  plain object
 */
((w, d) => {
  'use strict';

  let M, D, R;
  const q = s => R.querySelector(s);
  const qa = (s, r = R) => r.querySelectorAll(s);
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
    if (s.readOnly) a += t === 'checkbox' ? ' disabled' : ' readonly';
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
    let h = `<select id="${id}" name="${p}"${s.readOnly ? ' disabled' : ''}><option value=""></option>`;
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
      let h = `<fieldset><legend${r ? ' data-req' : ''}>${esc(n.title || '')}</legend>`;
      for (let i = 0; i < arr.length; i++) {
        const q = p + '.' + i, id = q.replace(/[^\w-]/g, '-');
        h += `<row><label for="${id}">${i + 1}</label>${ctrl(s.items, q, id)}</row>`;
      }
      return `${h}</fieldset>`;
    }
    const id = p.replace(/[^\w-]/g, '-');
    const lab = `<label${r ? ' data-req' : ''} for="${id}">${esc(n.title || '')}</label>`;
    return `<row>${lab}${ctrl(s, p, id)}</row>`;
  };

  const nodes = list => {
    let h = '', open = 1;
    for (const n of list) {
      if (n.elements) {
        h += n.type === 'accordion'
          ? `<details${open-- > 0 ? ' open' : ''}><summary>${esc(n.title || '')}</summary>${nodes(n.elements)}</details>`
          : nodes(n.elements);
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
      h += `<input type="${t}" value="${esc(b.title || (t === 'reset' ? 'Reset' : 'Save'))}">`;
    }
    return `${h}</div>`;
  };

  const formHTML = (f, i) => {
    const c = f.type.startsWith('form-aligned-') ? f.type.slice(13).replace('-', 'fr ') + 'fr' : '';
    return `<form id="form-${i}" data-layout="${f.type.slice(5)}"${c ? ` style="--cols:${c}"` : ''}${i ? ' hidden' : ''}>${nodes(f.elements)}${actions(f.buttons)}</form>`;
  };

  const collect = form => {
    const out = {};
    for (const el of qa('[name]', form)) {
      const p = el.name;
      if (el.type === 'checkbox') set(out, p, el.checked);
      else if (el.type === 'number') {
        if (el.value !== '') set(out, p, +el.value);
      } else set(out, p, el.value);
    }
    return out;
  };

  const render = (root, model, view, data, options = {}) => {
    M = model; D = data; R = root;
    const title = view.forms[0].title;
    const nav = view.forms.map(f => `<button>${esc(f.title)}</button>`).join('');
    root.innerHTML = `<header><button id="menu" aria-label="menu">☰</button><h1 id="title">${esc(title)}</h1><nav id="nav">${nav}</nav></header>` +
      view.forms.map(formHTML).join('');
    d.title = view.title;

    const list = q('#nav');
    q('#menu').onclick = () => list.classList.toggle('open');
    qa('#nav button').forEach((b, i) => b.onclick = () => {
      qa('form').forEach((f, j) => f.hidden = i !== j);
      q('#title').textContent = b.textContent;
      list.classList.remove('open');
    });

    if (!root.__cjf) {
      root.__cjf = 1;
      root.addEventListener('submit', e => {
        e.preventDefault();
        const out = {};
        qa('form').forEach(f => Object.assign(out, collect(f)));
        options.onSubmit && options.onSubmit(out, e.target);
      });
    }
    return root;
  };

  w.CJF = { render, collect };
})(window, document);
