/* RESTU COMPASS Boot Script (External CSP-Safe: Theme Init + Anti-Clickjacking) */
(function () {
  'use strict';
  var docEl = document.documentElement;
  if (!docEl) return;

  // 1. Strict Anti-Clickjacking Frame-Buster (GitHub Pages lacks X-Frame-Options)
  var framed = false;
  try {
    framed = window.self !== window.top;
  } catch (_) {
    framed = true;
  }
  if (framed) {
    window.__RC_FRAME_BLOCKED = true;
    docEl.classList.add('rc-frame-blocked');
    docEl.classList.add('rc-auth-locked');
    try {
      if (window.top && window.top.location !== window.self.location) {
        window.top.location = window.self.location.href;
      }
    } catch (_) {}
    document.addEventListener('DOMContentLoaded', function () {
      var shell = document.getElementById('app-shell');
      if (shell) shell.replaceChildren();
      var overlay = document.getElementById('auth-gate-overlay');
      if (overlay) {
        overlay.replaceChildren();
        var box = document.createElement('div');
        box.className = 'rc-frame-block-banner';
        box.setAttribute('role', 'alert');
        var title = document.createElement('h1');
        title.textContent = 'Akses dalam iframe diblokir demi keamanan';
        var desc = document.createElement('p');
        desc.textContent = 'Buka RESTU COMPASS langsung di jendela browser utama.';
        box.appendChild(title);
        box.appendChild(desc);
        overlay.classList.add('is-visible');
        overlay.setAttribute('aria-hidden', 'false');
        overlay.appendChild(box);
      }
    });
    return;
  }

  // 2. Clean non-PII UI theme initialization (Zero client auth bypass)
  var theme = 'light';
  try {
    var saved = window.localStorage && window.localStorage.getItem('rc_theme_pref');
    if (saved === 'dark' || saved === 'light') {
      theme = saved;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      theme = 'dark';
    }
  } catch (_) {}
  docEl.setAttribute('data-theme', theme);
  var themeMeta = document.getElementById('rc-theme-color') || document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', theme === 'dark' ? '#070A12' : '#E0EBF8');
  }
  try {
    if (!(window.sessionStorage && window.sessionStorage.getItem('rc_auth_session_v1') === 'verified')) {
      docEl.classList.add('rc-auth-locked');
    }
  } catch (_) {
    docEl.classList.add('rc-auth-locked');
  }
})();
