/*!
 * cjf.js v0.6 - classless JSON form
 * model: JSON Schema 2020-12 subset (type/format/enum)
 * view:  form / field / accordion / horizontal tree; label = field, title = other
 * data:  plain object
 */
((w, d) => {
  'use strict';

  let M, D, R;
  const q = s => R.querySelector(s);
  const qa = (s, r = R) => r.querySelectorAll(s);
  const FMT = {email: 'email', uri: 'url', date: 'date', 'date-time': 'datetime-local', time: 'time'};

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

  const arrayHTML = (n, p, s, r) => {
    const arr = get(D, p) || [];
    let h = `<fieldset><legend${r ? ' data-req' : ''}>${esc(n.label || '')}</legend>`;
    for (let i = 0; i < arr.length; i++) {
      const q = p + '.' + i, id = q.replace(/[^\w-]/g, '-');
      h += `<v><label for="${id}">${i + 1}</label>${ctrl(s.items, q, id)}</v>`;
    }
    return `${h}</fieldset>`;
  };

  const nodes = (list, g, flat) => {
    let h = '', open = 1;
    for (const n of list) {
      if (n.elements) {
        if (n.type === 'horizontal') {
          const lab = n.label ? `<label>${esc(n.label)}</label>` : '';
          h += `<v${lab ? '' : ' data-alone'}>${lab}<h>${nodes(n.elements, g, 1)}</h></v>`;
        } else if (n.type === 'accordion') {
          h += `<details name="a${g}"${open-- > 0 ? ' open' : ''}><summary>${esc(n.title || '')}</summary>${nodes(n.elements, g)}</details>`;
        } else {
          h += nodes(n.elements, g, flat);
        }
        continue;
      }

      let lab = '', body = '', ca = '';
      if (n.type === 'submit' || n.type === 'button') {
        const db = n.bind ? ` data-bind="${n.bind}"` : '';
        body = `<input type="${n.type}" value="${esc(n.title || (n.type === 'submit' ? 'Save' : 'Button'))}"${db} onclick="return CJF.send(this)">`;
      } else if (n.bind) {
        const p = n.bind, [s, r] = fieldAt(p);
        if (s.items) {
          h += arrayHTML(n, p, s, r);
          continue;
        }
        const id = p.replace(/[^\w-]/g, '-');
        lab = `<label${r ? ' data-req' : ''} for="${id}">${esc(n.label || '')}</label>`;
        body = ctrl(s, p, id, n.type === 'switch');
        const c = n.hide || n.disable;
        const a = n.hide ? 'hide' : n.disable ? 'disable' : '';
        ca = c ? ` data-act="${a}" data-if="${c.if}" data-eq="${esc(c.eq)}"` : '';
      }

      if (body) h += flat ? body : `<v${ca}${lab ? '' : ' data-alone'}>${lab}${body}</v>`;
    }
    return h;
  };

  const formHTML = (f, i) => {
    const c = f.type.startsWith('form-aligned-') ? f.type.slice(13).replace('-', 'fr ') + 'fr' : '';
    const a = f.url ? ` data-url="${esc(f.url)}" data-method="${esc(f.method || 'POST')}"` : '';
    return `<form id="form-${i}" data-layout="${f.type.slice(5)}"${c ? ` style="--cols:${c}"` : ''}${a}${i ? ' hidden' : ''}>${nodes(f.elements, i)}</form>`;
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

  const send = b => {
    const f = b.form, url = f && f.dataset.url;
    if (!url) return true;
    const d = collect(f);
    const body = b.dataset.bind ? get(d, b.dataset.bind) : d;
    fetch(url, {
      method: f.dataset.method || 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    return b.type !== 'submit';
  };

  const refresh = form => {
    const d = collect(form);
    qa('[data-if]', form).forEach(el => {
      const on = String(get(d, el.dataset.if)) === el.dataset.eq;
      if (el.dataset.act === 'hide') el.hidden = on;
      else qa('input,select', el).forEach(x => x.disabled = on);
    });
  };

  const FS = [];
  const register = (model, view, data) => FS.push({ model, view, data });
  const render = (root) => {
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
    }
    return root;
  };

  w.CJF = { register, render, collect, send };
})(window, document);
