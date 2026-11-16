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

  const inputHTML = (s, p, id, sw) => {
    const t = sw ? 'checkbox'
      : s.type === 'boolean' ? 'checkbox'
      : s.type === 'number' ? 'number'
        : FMT[s.format] || 'text';
    const v = get(D, p);
    let a = ` type="${t}" id="${id}" name="${p}"`;
    if (sw) a += ' role="switch"';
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

  const ctrl = (s, p, id, sw) => s.enum ? selectHTML(s, p, id) : inputHTML(s, p, id, sw);

  const fieldHTML = n => {
    const p = n.bind, [s, r] = fieldAt(p);
    const sw = n.type === 'switch';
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
    const c = n.hide || n.disable;
    const a = n.hide ? 'hide' : n.disable ? 'disable' : '';
    const ca = c ? ` data-act="${a}" data-if="${c.if}" data-eq="${esc(c.eq)}"` : '';
    return `<row${ca}>${lab}${ctrl(s, p, id, sw)}</row>`;
  };

  const nodes = (list, g) => {
    let h = '', open = 1;
    for (const n of list) {
      if (n.elements) {
        h += n.type === 'accordion'
          ? `<details name="a${g}"${open-- > 0 ? ' open' : ''}><summary>${esc(n.title || '')}</summary>${nodes(n.elements, g)}</details>`
          : nodes(n.elements, g);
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
    return `<form id="form-${i}" data-layout="${f.type.slice(5)}"${c ? ` style="--cols:${c}"` : ''}${i ? ' hidden' : ''}>${nodes(f.elements, i)}${actions(f.buttons)}</form>`;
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

  const refresh = form => {
    const d = collect(form);
    qa('[data-if]', form).forEach(el => {
      const on = String(get(d, el.dataset.if)) === el.dataset.eq;
      if (el.dataset.act === 'hide') el.hidden = on;
      else qa('input,select', el).forEach(x => x.disabled = on);
    });
  };

  const CSS = `:root{color-scheme:light dark}
body{max-width:720px;margin:0 auto;padding:16px;font:16px/1.5 system-ui,sans-serif}
main>header{position:sticky;top:0;z-index:9;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;min-height:56px;margin:0 0 1em;background:transparent;border-bottom:1px solid #8884}
#menu{justify-self:start;width:auto;border:0;background:none;color:inherit;font:inherit;cursor:pointer;padding:8px}
#title{justify-self:center;font-size:1em;font-weight:600;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#nav{position:absolute;top:100%;left:0;z-index:10;display:none;background:Canvas;border:1px solid #8884;border-top:0;border-radius:0 0 8px 0;overflow:hidden}
#nav.open{display:block}
#nav button{display:block;width:100%;padding:12px 32px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
#nav button:hover{background:#8881}
[hidden]{display:none}
form[data-layout=stacked] row{display:block}
form[data-layout=stacked] row>label{display:block;text-align:left;margin-bottom:4px}
legend{font-weight:600;padding:0 .4em}
legend[data-req]::after,label[data-req]::after{content:" *";color:#c33}
row{display:grid;grid-template-columns:var(--cols,1fr 2fr);gap:1em;align-items:center;margin:.25em 0}
row>label{text-align:right}
row>label,row>input,row>select{min-width:0}
input,select{font:inherit;box-sizing:border-box;width:100%}
input[type=checkbox]:not([role=switch]){width:1.25rem;height:1.25rem;margin:0;justify-self:start}
input:disabled,select:disabled,input[readonly]{opacity:.65;cursor:default}
[data-actions]{display:flex;gap:.5em;margin-top:1em}
[data-actions] input{width:auto;padding:.5em 1.2em;cursor:pointer}
pre{background:#8881;padding:1em;border-radius:8px;overflow:auto}
@media(max-width:520px){main>header{background:Canvas}}`;

  const inject = () => {
    if (d.getElementById('css')) return;
    const s = d.createElement('style');
    s.id = 'css';
    s.textContent = CSS;
    (d.head || d.documentElement).appendChild(s);
  };

  const FS = [];
  const register = (model, view, data) => FS.push({ model, view, data });

  const render = (root, options = {}) => {
    R = root;
    const title = FS[0].view.title;
    const nav = FS.map(s => `<button>${esc(s.view.title)}</button>`).join('');
    root.innerHTML = `<header><button id="menu" aria-label="menu">☰</button><h1 id="title">${esc(title)}</h1><nav id="nav">${nav}</nav></header>` +
      FS.map((s, i) => {
        M = s.model;
        D = s.data;
        return formHTML(s.view, i);
      }).join('');
    d.title = title;

    const list = q('#nav');
    q('#menu').onclick = () => list.classList.toggle('open');
    qa('#nav button').forEach((b, i) => b.onclick = () => {
      qa('form').forEach((f, j) => f.hidden = i !== j);
      q('#title').textContent = b.textContent;
      list.classList.remove('open');
    });
    qa('form').forEach(refresh);

    if (!root.__cjf) {
      root.__cjf = 1;
      root.addEventListener('input', e => e.target.form && refresh(e.target.form));
      root.addEventListener('reset', e => setTimeout(() => refresh(e.target), 0));
      root.addEventListener('submit', e => {
        e.preventDefault();
        options.onSubmit && options.onSubmit(collect(e.target), +e.target.id.slice(5));
      });
    }
    inject();
    return root;
  };

  w.CJF = { register, render, collect };
})(window, document);
