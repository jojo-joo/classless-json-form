/*!
 * cjf.js v0.5 - classless JSON form
 * model: JSON Schema 2020-12 subset (type/format/enum/required/bounds)
 * view:  form / fieldset / field tree, bind = JSON Pointer into model
 * data:  plain object
 */
((w, d) => {
  'use strict';

  let M, D;
  const FMT = { email: 'email', uri: 'url', date: 'date' };

  const esc = v => (v == null ? '' : String(v))
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const get = (o, p) => p.split('.').reduce((o, k) => o && o[k], o);

  const set = (o, p, v) => {
    const a = p.split('.');
    for (let i = 0; i < a.length - 1; i++) {
      const k = a[i];
      if (!o[k] || typeof o[k] !== 'object') o[k] = {};
      o = o[k];
    }
    o[a[a.length - 1]] = v;
  };

  const ptr = p => p.slice(2).split('/').map(s =>
    s.replace(/~1/g, '/').replace(/~0/g, '~'));

  const at = (o, a) => a.reduce((o, k) => o && o[k], o);

  const dpath = a => a.filter(k => k !== 'properties').join('.');

  const reqOf = a => {
    const k = a[a.length - 1], p = at(M, a.slice(0, -2));
    return !!(p && p.required && p.required.includes(k));
  };

  const inputHTML = (s, p, id, r) => {
    const t = s.type === 'boolean' ? 'checkbox'
      : s.type === 'number' ? 'number'
        : FMT[s.format] || 'text';
    const v = get(D, p);
    let a = ` type="${t}" id="${id}" data-path="${p}"`;
    if (r && t !== 'checkbox') a += ' required';
    if (t === 'number') {
      if (s.minimum !== undefined) a += ` min="${s.minimum}"`;
      if (s.maximum !== undefined) a += ` max="${s.maximum}"`;
      a += ` step="${s.multipleOf !== undefined ? s.multipleOf : 1}"`;
    } else if (t === 'text' || t === 'email' || t === 'url') {
      if (s.minLength !== undefined) a += ` minlength="${s.minLength}"`;
      if (s.maxLength !== undefined) a += ` maxlength="${s.maxLength}"`;
      if (s.pattern) a += ` pattern="${esc(s.pattern)}"`;
    }
    if (t === 'checkbox') {
      if (v === true) a += ' checked';
    } else if (v !== undefined) {
      a += ` value="${esc(v)}"`;
    }
    return `<input${a}>`;
  };

  const selectHTML = (s, p, id, r) => {
    const cur = get(D, p);
    let h = `<select id="${id}" data-path="${p}"${r ? ' required' : ''}>`;
    if (!r) h += '<option value=""></option>';
    for (const v of s.enum) {
      h += `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(v)}</option>`;
    }
    return `${h}</select>`;
  };

  const checksHTML = (s, p) => {
    const cur = get(D, p) || [];
    let h = '<div data-inline>';
    for (const v of s.items.enum) {
      h += `<label><input type="checkbox" data-path="${p}" data-multi value="${esc(v)}"${cur.includes(v) ? ' checked' : ''}>${esc(v)}</label>`;
    }
    return `${h}</div>`;
  };

  const ctrl = (s, p, id, r) => {
    if (s.type === 'array') return checksHTML(s, p);
    if (s.enum) return selectHTML(s, p, id, r);
    return inputHTML(s, p, id, r);
  };

  const fieldHTML = n => {
    const a = ptr(n.bind), s = at(M, a);
    if (!s) throw new Error(`cjf: bad bind ${n.bind}`);
    const p = dpath(a), id = `cjf-${p.replace(/[^\w-]/g, '-')}`, r = reqOf(a), g = s.type === 'array';
    const lab = `<label${r ? ' data-req' : ''}${g ? '' : ` for="${id}"`}>${esc(n.label || '')}</label>`;
    return `<row>${lab}${ctrl(s, p, id, r)}</row>`;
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
    `<form id="cjf-form-${i}">${f.title ? `<h2>${esc(f.title)}</h2>` : ''}${nodes(f.children || [])}${actions(f.buttons)}</form>`;

  const collect = form => {
    const out = {};
    for (const el of form.querySelectorAll('[data-path]')) {
      if (el.disabled) continue;
      const p = el.getAttribute('data-path');
      if (el.type === 'checkbox') {
        if (el.hasAttribute('data-multi')) {
          const arr = get(out, p);
          if (Array.isArray(arr)) {
            if (el.checked) arr.push(el.value);
          } else {
            set(out, p, el.checked ? [el.value] : []);
          }
        } else {
          set(out, p, el.checked);
        }
      } else if (el.type === 'number') {
        if (el.value !== '') set(out, p, Number(el.value));
      } else {
        set(out, p, el.value);
      }
    }
    return out;
  };

  const CSS = `:root{color-scheme:light dark}
body{max-width:720px;margin:0 auto;padding:16px;font:16px/1.5 system-ui,sans-serif}
h2{font-size:1.35em;margin:.2em 0 1em}
fieldset{border:1px solid #8884;border-radius:8px;padding:.6em 1em;margin:0 0 1em}
legend{font-weight:600;padding:0 .4em}
row{display:grid;grid-template-columns:1fr 2fr;gap:12px;align-items:center;margin:.45em 0}
row>label{text-align:right}
label[data-req]::after{content:" *";color:#c33}
row>label,row>div,row>input,row>select{min-width:0}
[data-inline]{display:flex;flex-wrap:wrap;gap:.4em 1.2em;align-items:center}
[data-inline] label{display:flex;align-items:center;gap:.3em;white-space:nowrap}
input,select{font:inherit;padding:.4em .5em;box-sizing:border-box;width:100%}
input[type=checkbox]{width:auto;margin:0;justify-self:start}
[data-actions]{display:flex;gap:.5em;margin-top:1em}
[data-actions] input{width:auto;padding:.5em 1.2em;cursor:pointer}
pre{background:#8881;padding:1em;border-radius:8px;overflow:auto}
@media(max-width:520px){row{grid-template-columns:1fr}row>label{text-align:left}}`;

  const inject = () => {
    if (d.getElementById('cjf-css')) return;
    const s = d.createElement('style');
    s.id = 'cjf-css';
    s.textContent = CSS;
    (d.head || d.documentElement).appendChild(s);
  };

  const render = (target, model, view, data, options = {}) => {
    const root = typeof target === 'string' ? d.querySelector(target) : target;
    if (!root) throw new Error('cjf: target not found');
    M = model; D = data || {};
    root.innerHTML = view.forms.map(formHTML).join('');
    if (view.forms[0] && view.forms[0].title) d.title = view.forms[0].title;
    if (!root.__cjf) {
      root.__cjf = 1;
      root.addEventListener('submit', e => {
        e.preventDefault();
        options.onSubmit && options.onSubmit(collect(e.target), e.target);
      });
    }
    inject();
    return root;
  };

  w.CJF = { render, collect };
})(window, document);
