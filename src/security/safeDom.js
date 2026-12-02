/* RESTU COMPASS - DOMPurify + Trusted Types + CSP Style Extractor (src/security/safeDom.js) */
import DOMPurify from 'dompurify';

(function (global) {
  'use strict';

  var FORBIDDEN_CSS_RE = /expression\s*\(|javascript\s*:|vbscript\s*:|url\s*\(|-moz-binding|@import|behavior\s*:/i;
  var SAFE_PROP_RE = /^(?:--[a-zA-Z0-9_-]+|[a-z-]+)$/;
  var CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]+/g;

  var ALLOWED_WORKER_RE = /^(?:\.\/)?(?:assets\/js\/xlsx-worker\.js|sw\.js)$/;

  var _ttPolicy = null;
  if (typeof global.trustedTypes !== 'undefined' && typeof global.trustedTypes.createPolicy === 'function') {
    try {
      _ttPolicy = global.trustedTypes.createPolicy('rc-safe-html', {
        createHTML: function (safeStr) {
          return safeStr;
        },
        createScriptURL: function (rawScriptUrl) {
          var clean = String(rawScriptUrl || '').trim();
          try {
            var u = new URL(clean, (global.location && global.location.href) || 'https://rstuhdt.github.io/restu-compass/');
            if (global.location && u.origin === global.location.origin && (u.pathname.endsWith('/assets/js/xlsx-worker.js') || u.pathname.endsWith('/sw.js'))) {
              return u.href;
            }
          } catch (_) {}
          if (ALLOWED_WORKER_RE.test(clean)) return clean;
          throw new TypeError('Untrusted Worker script URL rejected: ' + clean);
        }
      });
    } catch (_) {
      try {
        if (global.trustedTypes.defaultPolicy) {
          _ttPolicy = global.trustedTypes.defaultPolicy;
        }
      } catch (__) {}
    }
  }

  function sanitizeUrl(rawUrl, opts) {
    var emptyOnInvalid = Boolean(opts && opts.emptyOnInvalid);
    var allowImageUri = Boolean(opts && opts.allowImageUri);
    var s = String(rawUrl || '').replace(CONTROL_CHARS_RE, '').trim();
    if (!s) return emptyOnInvalid ? '' : '#';

    // Reject protocol-relative //evil.com
    if (s.indexOf('//') === 0) return emptyOnInvalid ? '' : '#';

    // Allow relative safe paths & local fragment anchors
    if (s.charAt(0) === '#' || s.indexOf('./') === 0 || (s.charAt(0) === '/' && s.charAt(1) !== '/')) {
      return s;
    }

    // Controlled data:/blob: strictly for image thumbnails/avatars when opted in
    if (allowImageUri) {
      if (/^blob:(?:https?:|null)/i.test(s) || /^data:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml);/i.test(s)) {
        if (/^data:image\/svg\+xml/i.test(s) && /<script|on[a-z]+\s*=|javascript:/i.test(decodeURIComponent(s))) {
          return emptyOnInvalid ? '' : '#';
        }
        return s;
      }
    }

    try {
      var parsed = new URL(s);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.href;
      }
    } catch (_) {
      // Allow plain relative filename without scheme or colon (e.g. 'icon.svg')
      if (s.indexOf(':') === -1 && s.indexOf('\\') === -1) {
        return s;
      }
    }
    return emptyOnInvalid ? '' : '#';
  }

  function parseDeclarations(styleText) {
    var out = [];
    if (!styleText || FORBIDDEN_CSS_RE.test(styleText)) return out;
    // Split on ';' respecting parentheses/quotes
    var cur = '';
    var paren = 0;
    var quote = '';
    var parts = [];
    for (var i = 0; i < styleText.length; i++) {
      var ch = styleText.charAt(i);
      if (quote) {
        cur += ch;
        if (ch === quote && styleText.charAt(i - 1) !== '\\') quote = '';
      } else if (ch === '\'' || ch === '"') {
        quote = ch;
        cur += ch;
      } else if (ch === '(') {
        paren++;
        cur += ch;
      } else if (ch === ')') {
        if (paren > 0) paren--;
        cur += ch;
      } else if (ch === ';' && paren === 0) {
        if (cur.trim()) parts.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    if (cur.trim()) parts.push(cur.trim());

    for (var j = 0; j < parts.length; j++) {
      var decl = parts[j];
      var colon = decl.indexOf(':');
      if (colon <= 0) continue;
      var prop = decl.slice(0, colon).trim();
      var val = decl.slice(colon + 1).trim();
      if (!SAFE_PROP_RE.test(prop) || !val || FORBIDDEN_CSS_RE.test(val)) continue;
      var priority = '';
      if (/!important\s*$/i.test(val)) {
        priority = 'important';
        val = val.replace(/!important\s*$/i, '').trim();
      }
      if (val) out.push([prop, val, priority]);
    }
    return out;
  }

  function preExtractStyles(rawHtml) {
    var map = Object.create(null);
    var nonce = Math.random().toString(36).slice(2, 9);
    var idx = 0;
    // Remove any attacker-crafted data-rc-s attributes first
    var cleanIn = String(rawHtml || '').replace(/\sdata-rc-s=(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    // Replace legitimate style="..." inside opening tags only with tokenized data-rc-s
    var stripped = cleanIn.replace(/<([a-zA-Z][\w:-]*)(\s[^>]*?)>/g, function (full, tagName, attrs) {
      var replacedAttrs = attrs.replace(/(\s)style\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, function (_m, ws, dq, sq) {
        var rawCss = dq !== undefined ? dq : (sq !== undefined ? sq : '');
        var decodedCss = rawCss
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>');
        var decls = parseDeclarations(decodedCss);
        if (!decls.length) return '';
        var tok = nonce + '_' + (idx++);
        map[tok] = decls;
        return ws + 'data-rc-s="' + tok + '"';
      });
      return '<' + tagName + replacedAttrs + '>';
    });
    return { html: stripped, styleMap: map };
  }

  var _hooksBound = false;
  function ensurePurifyHooks() {
    if (_hooksBound) return;
    _hooksBound = true;
    DOMPurify.addHook('afterSanitizeAttributes', function (node) {
      if (!node || !node.getAttribute) return;
      var tag = (node.tagName || '').toUpperCase();
      if (tag === 'A' || tag === 'AREA') {
        var href = node.getAttribute('href');
        if (href !== null) {
          node.setAttribute('href', sanitizeUrl(href));
        }
        if (node.getAttribute('target') === '_blank') {
          node.setAttribute('rel', 'noopener noreferrer nofollow');
        }
      }
      if (tag === 'IMG') {
        var src = node.getAttribute('src');
        if (src !== null) {
          node.setAttribute('src', sanitizeUrl(src, { allowImageUri: true, emptyOnInvalid: true }));
        }
      }
      if (tag === 'FORM' && node.getAttribute('action') !== null) {
        node.setAttribute('action', sanitizeUrl(node.getAttribute('action')));
      }
    });
  }

  function sanitizeHtmlToTrusted(strippedHtml) {
    ensurePurifyHooks();
    var clean = DOMPurify.sanitize(strippedHtml, {
      USE_PROFILES: { html: true, svg: true, svgFilters: true },
      FORBID_TAGS: ['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'base', 'meta', 'link'],
      FORBID_ATTR: ['style', 'onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur', 'onchange', 'onsubmit', 'onkeydown', 'onkeyup', 'srcdoc'],
      ADD_ATTR: [
        'target', 'rel', 'tabindex', 'role', 'inert', 'data-rc-s',
        'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-expanded',
        'aria-selected', 'aria-current', 'aria-hidden', 'aria-pressed', 'aria-live', 'aria-atomic',
        'viewBox', 'preserveAspectRatio', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset'
      ],
      ALLOW_UNKNOWN_PROTOCOLS: false
    });
    var str = String(clean || '');
    if (_ttPolicy && typeof _ttPolicy.createHTML === 'function') {
      return _ttPolicy.createHTML(str);
    }
    return str;
  }

  function applyExtractedStyles(rootEl, styleMap) {
    if (!rootEl || !styleMap) return;
    var nodes = rootEl.querySelectorAll('[data-rc-s]');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var tok = n.getAttribute('data-rc-s');
      n.removeAttribute('data-rc-s');
      var decls = tok ? styleMap[tok] : null;
      if (decls && n.style && typeof n.style.setProperty === 'function') {
        for (var j = 0; j < decls.length; j++) {
          var d = decls[j];
          try {
            n.style.setProperty(d[0], d[1], d[2] || '');
          } catch (_) {}
        }
      }
    }
  }

  function setSafeHtml(targetEl, rawHtml) {
    if (!targetEl) return;
    if (!rawHtml) {
      targetEl.replaceChildren();
      return;
    }
    var extracted = preExtractStyles(rawHtml);
    var trusted = sanitizeHtmlToTrusted(extracted.html);
    targetEl.innerHTML = trusted;
    applyExtractedStyles(targetEl, extracted.styleMap);
  }

  function appendSafeHtml(targetEl, rawHtml) {
    if (!targetEl || !rawHtml) return;
    var wrap = document.createElement('div');
    setSafeHtml(wrap, rawHtml);
    var frag = document.createDocumentFragment();
    while (wrap.firstChild) {
      frag.appendChild(wrap.firstChild);
    }
    targetEl.appendChild(frag);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setSafeText(targetEl, text) {
    if (!targetEl) return;
    targetEl.textContent = text === null || text === undefined ? '' : String(text);
  }

  function setSafeSvgContent(svgEl, svgInner) {
    if (!svgEl) return;
    if (!svgInner) {
      svgEl.replaceChildren();
      return;
    }
    var wrap = document.createElement('div');
    setSafeHtml(wrap, '<svg xmlns="http://www.w3.org/2000/svg">' + svgInner + '</svg>');
    var parsedSvg = wrap.firstElementChild;
    if (parsedSvg) {
      svgEl.replaceChildren.apply(svgEl, Array.prototype.slice.call(parsedSvg.childNodes));
    } else {
      svgEl.replaceChildren();
    }
  }

  function clearEl(targetEl) {
    if (!targetEl) return;
    targetEl.replaceChildren();
  }

  function toSafeWorkerUrl(rawUrl) {
    var s = String(rawUrl || '').trim();
    if (_ttPolicy && typeof _ttPolicy.createScriptURL === 'function') {
      return _ttPolicy.createScriptURL(s);
    }
    return s;
  }

  function toSafeXml(xmlStr) {
    var txt = String(xmlStr || '');
    if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(txt)) {
      throw new Error('XML mengandung <!DOCTYPE>/<!ENTITY> yang ditolak (Anti-XXE).');
    }
    if (_ttPolicy && typeof _ttPolicy.createHTML === 'function') {
      return _ttPolicy.createHTML(txt);
    }
    return txt;
  }

  var api = {
    setSafeHtml: setSafeHtml,
    setSafeSvgContent: setSafeSvgContent,
    appendSafeHtml: appendSafeHtml,
    setSafeText: setSafeText,
    clearEl: clearEl,
    sanitizeUrl: sanitizeUrl,
    toSafeWorkerUrl: toSafeWorkerUrl,
    toSafeXml: toSafeXml,
    escapeHtml: escapeHtml,
    sanitizeMarkupString: function (rawHtml) {
      return DOMPurify.sanitize(String(rawHtml || ''), { FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'] });
    },
    getPolicy: function () { return _ttPolicy; }
  };

  global.RC_SAFE_DOM = api;
})(typeof window !== 'undefined' ? window : globalThis);
