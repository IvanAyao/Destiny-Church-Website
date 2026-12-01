/*
 * Tiny runtime that renders the design pages (x-dc templates) with React.
 * Supports {{ holes }}, <sc-for>, <sc-if>, <dc-import>, event handlers and
 * a `class Component extends DCLogic { renderVals() {...} }` logic block.
 */
(function () {
  'use strict';
  var R = window.React;
  var h = R.createElement;
  var HOLE = /\{\{\s*([^}]+?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]+?)\s*\}\}\s*$/;
  var EVENTS = { onclick: 'onClick', onchange: 'onChange', onsubmit: 'onSubmit', oninput: 'onInput', onkeydown: 'onKeyDown', onfocus: 'onFocus', onblur: 'onBlur', onmouseenter: 'onMouseEnter', onmouseleave: 'onMouseLeave' };
  var RENAME = { 'class': 'className', 'for': 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', colspan: 'colSpan', rowspan: 'rowSpan', autocomplete: 'autoComplete', autofocus: 'autoFocus', crossorigin: 'crossOrigin', srcset: 'srcSet', allowfullscreen: 'allowFullScreen', frameborder: 'frameBorder', referrerpolicy: 'referrerPolicy' };
  var BOOL = { required: 1, checked: 1, disabled: 1, selected: 1, multiple: 1, autofocus: 1, readonly: 1, hidden: 1, open: 1, allowfullscreen: 1 };

  function DCLogic(props) { R.Component.call(this, props); }
  DCLogic.prototype = Object.create(R.Component.prototype);
  DCLogic.prototype.constructor = DCLogic;
  DCLogic.prototype.renderVals = function () { return {}; };
  DCLogic.prototype.render = function () {
    var vals = this.renderVals() || {};
    return h.apply(null, [R.Fragment, null].concat(renderNodes(this.__tpl, vals)));
  };
  window.DCLogic = DCLogic;

  function literal(expr) {
    if (expr === 'true') return { ok: true, v: true };
    if (expr === 'false') return { ok: true, v: false };
    if (expr === 'null') return { ok: true, v: null };
    if (/^-?\d+(\.\d+)?$/.test(expr)) return { ok: true, v: Number(expr) };
    if (/^(['"]).*\1$/.test(expr)) return { ok: true, v: expr.slice(1, -1) };
    return { ok: false };
  }
  function lookup(scope, expr) {
    var lit = literal(expr);
    if (lit.ok) return lit.v;
    var parts = expr.split('.');
    var cur = scope;
    for (var i = 0; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }
  function interp(str, scope) {
    return str.replace(HOLE, function (_, e) { var v = lookup(scope, e); return v == null ? '' : String(v); });
  }
  function attrValue(raw, scope) {
    var m = raw.match(WHOLE);
    return m ? lookup(scope, m[1]) : (raw.indexOf('{{') >= 0 ? interp(raw, scope) : raw);
  }
  function camel(s) { return s.replace(/-([a-z])/g, function (_, c) { return c.toUpperCase(); }); }
  function cssToObj(css) {
    var out = {};
    String(css).split(';').forEach(function (decl) {
      var i = decl.indexOf(':');
      if (i < 0) return;
      var k = decl.slice(0, i).trim();
      var v = decl.slice(i + 1).trim();
      if (!k) return;
      out[k.indexOf('--') === 0 ? k : camel(k)] = v;
    });
    return out;
  }

  function buildProps(el, scope) {
    var props = {};
    for (var i = 0; i < el.attributes.length; i++) {
      var a = el.attributes[i];
      var name = a.name;
      var val = attrValue(a.value, scope);
      if (name.indexOf('hint-') === 0) continue;
      if (EVENTS[name]) { if (typeof val === 'function') props[EVENTS[name]] = val; continue; }
      if (name === 'style') { props.style = typeof val === 'object' && val ? val : cssToObj(val); continue; }
      if (BOOL[name] && a.value === '') { props[RENAME[name] || name] = true; continue; }
      if (name === 'value' && WHOLE.test(a.value)) { props.value = val == null ? '' : val; continue; }
      if (name === 'checked') { props.checked = !!val; continue; }
      if (RENAME[name]) { props[RENAME[name]] = val; continue; }
      if (name.indexOf('aria-') === 0 || name.indexOf('data-') === 0) { props[name] = val; continue; }
      props[name.indexOf('-') > 0 ? camel(name) : name] = val;
    }
    if (props.value !== undefined && !props.onChange && (el.localName === 'input' || el.localName === 'textarea')) { props.defaultValue = props.value; delete props.value; }
    if (props.checked !== undefined && !props.onChange) { props.defaultChecked = props.checked; delete props.checked; }
    return props;
  }

  function renderNodes(nodes, scope) {
    var out = [];
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.nodeType === 3) {
        var t = n.nodeValue;
        if (/^\s*$/.test(t) && t.indexOf('\n') >= 0) continue;
        out.push(t.indexOf('{{') >= 0 ? interp(t, scope) : t);
        continue;
      }
      if (n.nodeType !== 1) continue;
      var tag = n.localName;
      if (tag === 'helmet') continue;
      if (tag === 'sc-if') {
        if (attrValue(n.getAttribute('value') || '', scope)) out.push.apply(out, renderNodes(n.childNodes, scope));
        continue;
      }
      if (tag === 'sc-for') {
        var list = attrValue(n.getAttribute('list') || '', scope) || [];
        var as = n.getAttribute('as') || 'item';
        for (var j = 0; j < list.length; j++) {
          var sub = Object.assign({}, scope, { $index: j });
          sub[as] = list[j];
          out.push(h.apply(null, [R.Fragment, { key: j }].concat(renderNodes(n.childNodes, sub))));
        }
        continue;
      }
      if (tag === 'dc-import') {
        var p = {};
        for (var k = 0; k < n.attributes.length; k++) {
          var at = n.attributes[k];
          if (at.name === 'name' || at.name.indexOf('hint-') === 0) continue;
          p[camel(at.name)] = attrValue(at.value, scope);
        }
        out.push(h(DCImport, { key: 'imp' + i, dcName: n.getAttribute('name'), dcProps: p }));
        continue;
      }
      out.push(h.apply(null, [tag, buildProps(n, scope)].concat(renderNodes(n.childNodes, scope))));
    }
    return out;
  }

  var headSeen = {};
  function hoistHelmet(helmet) {
    if (!helmet) return;
    Array.prototype.forEach.call(helmet.children, function (c) {
      var key = c.outerHTML;
      if (headSeen[key]) return;
      headSeen[key] = 1;
      document.head.appendChild(c.cloneNode(true));
    });
  }
  function findXdc(doc) {
    var tpl = doc.querySelector('template[data-dc]');
    return tpl ? tpl.content.querySelector('x-dc') : doc.querySelector('x-dc');
  }
  function define(doc) {
    var xdc = findXdc(doc);
    var script = doc.querySelector('script[data-dc-script]');
    hoistHelmet(xdc.querySelector('helmet'));
    var Comp = script ? new Function('DCLogic', 'React', script.textContent + '\n;return Component;')(DCLogic, R) : DCLogic;
    var Sub = class extends Comp {};
    Sub.prototype.__tpl = Array.prototype.slice.call(xdc.childNodes);
    return Sub;
  }

  var defs = {};
  function loadDef(name) {
    if (!defs[name]) {
      defs[name] = fetch(name + '.html').then(function (r) { return r.text(); }).then(function (html) {
        return define(new DOMParser().parseFromString(html, 'text/html'));
      });
    }
    return defs[name];
  }
  function DCImport(props) {
    var st = R.useState(null);
    R.useEffect(function () {
      var alive = true;
      loadDef(props.dcName).then(function (C) { if (alive) st[1](function () { return C; }); });
      return function () { alive = false; };
    }, [props.dcName]);
    return st[0] ? h(st[0], props.dcProps) : null;
  }

  var Root = define(document);
  var host = document.querySelector('template[data-dc]') || document.querySelector('x-dc');
  var mount = document.createElement('div');
  mount.id = 'app';
  host.parentNode.insertBefore(mount, host);
  ReactDOM.createRoot(mount).render(h(Root, {}));
})();
