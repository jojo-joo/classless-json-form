/*!
 * cjf.js v0.4 - classless JSON form
 * model: JSON Schema 2020-12 subset (type/format/enum/required/bounds)
 * view:  form / fieldset / field tree, bind = JSON Pointer into model
 * data:  plain object
 */
(function (w, d) {
  'use strict';

  var M, D, FMT = { email: 'email', uri: 'url', date: 'date' };

  function esc(v) {
    return (v == null ? '' : String(v))
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function get(o, p) {
    var a = p.split('.'), i;
    for (i = 0; i < a.length && o; i++) o = o[a[i]];
    return o;
  }

  function set(o, p, v) {
    var a = p.split('.'), i, k;
    for (i = 0; i < a.length - 1; i++) {
      k = a[i];
      if (!o[k] || typeof o[k] !== 'object') o[k] = {};
      o = o[k];
    }
    o[a[a.length - 1]] = v;
  }

  function ptr(p) {
    return p.replace(/^#\//, '').split('/').map(function (s) {
      return s.replace(/~1/g, '/').replace(/~0/g, '~');
    });
  }

  function at(o, a) {
    for (var i = 0; i < a.length && o; i++) o = o[a[i]];
    return o;
  }

  function dpath(a) {
    var o = [], i;
    for (i = 0; i < a.length; i++) if (a[i] !== 'properties') o.push(a[i]);
    return o.join('.');
  }

  function reqOf(a) {
    var k = a[a.length - 1], p = at(M, a.slice(0, -2));
    return !!(p && p.required && p.required.indexOf(k) >= 0);
  }

  function inputHTML(s, p, id, r) {
    var t = s.type === 'boolean' ? 'checkbox'
      : s.type === 'number' ? 'number'
      : FMT[s.format] || 'text';
    var v = get(D, p);
    var a = ' type="' + t + '" id="' + id + '" data-path="' + p + '"';
    if (r && t !== 'checkbox') a += ' required';
    if (t === 'number') {
      if (s.minimum !== undefined) a += ' min="' + s.minimum + '"';
      if (s.maximum !== undefined) a += ' max="' + s.maximum + '"';
      a += ' step="' + (s.multipleOf !== undefined ? s.multipleOf : 1) + '"';
    } else if (t === 'text' || t === 'email' || t === 'url') {
      if (s.minLength !== undefined) a += ' minlength="' + s.minLength + '"';
      if (s.maxLength !== undefined) a += ' maxlength="' + s.maxLength + '"';
      if (s.pattern) a += ' pattern="' + esc(s.pattern) + '"';
    }
    if (t === 'checkbox') {
      if (v === true) a += ' checked';
    } else if (v !== undefined) {
      a += ' value="' + esc(v) + '"';
    }
    return '<input' + a + '>';
  }

  function selectHTML(s, p, id, r) {
    var cur = get(D, p), h = '<select id="' + id + '" data-path="' + p + '"' + (r ? ' required' : '') + '>';
    if (!r) h += '<option value=""></option>';
    for (var i = 0; i < s.enum.length; i++) {
      var v = s.enum[i];
      h += '<option value="' + esc(v) + '"' + (String(v) === String(cur) ? ' selected' : '') + '>' + esc(v) + '</option>';
    }
    return h + '</select>';
  }

  function checksHTML(s, p) {
    var cur = get(D, p) || [], h = '<div data-inline>';
    for (var i = 0; i < s.items.enum.length; i++) {
      var v = s.items.enum[i];
      h += '<label><input type="checkbox" data-path="' + p + '" data-multi value="' + esc(v) + '"' +
        (cur.indexOf(v) >= 0 ? ' checked' : '') + '>' + esc(v) + '</label>';
    }
    return h + '</div>';
  }

  function ctrl(s, p, id, r) {
    if (s.type === 'array') return checksHTML(s, p);
    if (s.enum) return selectHTML(s, p, id, r);
    return inputHTML(s, p, id, r);
  }

  function fieldHTML(n) {
    var a = ptr(n.bind), s = at(M, a);
    if (!s) throw new Error('cjf: bad bind ' + n.bind);
    var p = dpath(a), id = 'cjf-' + p.replace(/[^\w-]/g, '-'), r = reqOf(a);
    var g = s.type === 'array';
    var lab = '<label' + (r ? ' data-req' : '') + (g ? '' : ' for="' + id + '"') + '>' + esc(n.label || '') + '</label>';
    return '<row>' + lab + ctrl(s, p, id, r) + '</row>';
  }

  function nodes(list) {
    var h = '';
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.children) {
        h += '<fieldset>' + (n.label ? '<legend>' + esc(n.label) + '</legend>' : '') + nodes(n.children) + '</fieldset>';
      } else if (n.bind) {
        h += fieldHTML(n);
      }
    }
    return h;
  }

  function actions(list) {
    if (!list) return '';
    var h = '<div data-actions>';
    for (var i = 0; i < list.length; i++) {
      var b = list[i], t = b.type === 'reset' ? 'reset' : 'submit';
      h += '<input type="' + t + '" value="' + esc(b.label || (t === 'reset' ? 'Reset' : 'Save')) + '">';
    }
    return h + '</div>';
  }

  function formHTML(f, i) {
    var h = '<form id="cjf-form-' + i + '">';
    if (f.title) h += '<h2>' + esc(f.title) + '</h2>';
    return h + nodes(f.children || []) + actions(f.buttons) + '</form>';
  }

  function collect(form) {
    var out = {}, els = form.querySelectorAll('[data-path]'), i, el, p, v, arr;
    for (i = 0; i < els.length; i++) {
      el = els[i];
      if (el.disabled) continue;
      p = el.getAttribute('data-path');
      if (el.type === 'checkbox') {
        if (el.hasAttribute('data-multi')) {
          arr = get(out, p);
          if (!Array.isArray(arr)) { arr = []; set(out, p, arr); }
          if (el.checked) arr.push(el.value);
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
  }

  var CSS = `:root{color-scheme:light dark}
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

  function inject() {
    if (d.getElementById('cjf-css')) return;
    var s = d.createElement('style');
    s.id = 'cjf-css';
    s.textContent = CSS;
    (d.head || d.documentElement).appendChild(s);
  }

  function render(target, model, view, data, options) {
    var root = typeof target === 'string' ? d.querySelector(target) : target;
    if (!root) throw new Error('cjf: target not found');
    M = model; D = data || {}; options = options || {};
    var h = '';
    for (var i = 0; i < view.forms.length; i++) h += formHTML(view.forms[i], i);
    root.innerHTML = h;
    if (view.forms[0] && view.forms[0].title) d.title = view.forms[0].title;
    if (!root.__cjf) {
      root.__cjf = 1;
      root.addEventListener('submit', function (e) {
        e.preventDefault();
        if (options.onSubmit) options.onSubmit(collect(e.target), e.target);
      }, false);
    }
    inject();
    return root;
  }

  w.CJF = { render: render, collect: collect };
})(window, document);
