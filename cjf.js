/*!
 * cjf.js v0.6 - classless JSON form
 * model: JSON Schema 2020-12 subset (type/format/enum/required/bounds)
 * view:  form / fieldset / field tree, bind = data path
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
      if (!s) break;
      if (s.items) { r = false; s = s.items; }
      else { r = !!(s.required && s.required.includes(k)); s = s.properties[k]; }
    }
    return [s, r];
  };

  const inputHTML = (s, p, id, r) => {
    const t = s.type === 'boolean' ? 'checkbox'
      : s.type === 'number' ? 'number'
        : FMT[s.format] || 'text';
    const v = get(D, p);
    let a = ` type="${t}" id="${id}" name="${p}"`;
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
    let h = `<select id="${id}" name="${p}"${r ? ' required' : ''}>`;
    if (!r) h += '<option value=""></option>';
    for (const v of s.enum) {
      h += `<option value="${esc(v)}"${String(v) === String(cur) ? ' selected' : ''}>${esc(v)}</option>`;
    }
    return `${h}</select>`;
  };

  const ctrl = (s, p, id, r) => s.enum ? selectHTML(s, p, id, r) : inputHTML(s, p, id, r);

  const fieldHTML = n => {
    const p = n.bind, [s, r] = fieldAt(p);
    if (!s) throw new Error(`cjf: bad bind ${p}`);
    if (s.items) {
      const arr = get(D, p) || [];
      let h = `<fieldset><legend${r ? ' data-req' : ''}>${esc(n.label || '')}</legend>`;
      for (let i = 0; i < arr.length; i++) {
        const q = p + '.' + i, id = `cjf-${q.replace(/[^\w-]/g, '-')}`;
        h += `<row><label for="${id}">${i + 1}</label>${ctrl(s.items, q, id, true)}</row>`;
      }
      return `${h}</fieldset>`;
    }
    const id = `cjf-${p.replace(/[^\w-]/g, '-')}`;
    const lab = `<label${r ? ' data-req' : ''} for="${id}">${esc(n.label || '')}</label>`;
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
    for (const el of form.querySelectorAll('[name]')) {
      if (el.disabled) continue;
      const p = el.name;
      if (el.type === 'checkbox') set(out, p, el.checked);
      else if (el.type === 'number') {
        if (el.value !== '') set(out, p, +el.value);
      } else set(out, p, el.value);
    }
    return out;
  };

  const CSS = `:root{color-scheme:light dark}
body{max-width:720px;margin:0 auto;padding:16px;font:16px/1.5 system-ui,sans-serif}
h2{font-size:1.35em;margin:.2em 0 1em}
fieldset{border:1px solid #8884;border-radius:8px;padding:.6em 1em;margin:0 0 1em}
legend{font-weight:600;padding:0 .4em}
legend[data-req]::after,label[data-req]::after{content:" *";color:#c33}
row{display:grid;grid-template-columns:1fr 2fr;gap:12px;align-items:center;margin:.45em 0}
row>label{text-align:right}
row>label,row>input,row>select{min-width:0}
input,select{font:inherit;padding:.4em .5em;box-sizing:border-box;width:100%}
input[type=checkbox]{width:1.25rem;height:1.25rem;margin:0;justify-self:start}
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
