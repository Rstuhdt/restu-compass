/* ==========================================================================
   RESTU COMPASS - Adaptive Mobile Viewport & iOS Safari Collapsing Engine
   Zero External Dependencies | Strict CSP Compatible (CSSOM + Class Toggles)
   ========================================================================== */
(function (global) {
  'use strict';

  var MOBILE_BREAKPOINT = 1023;
  var _savedScrollY = 0;
  var _isLocked = false;
  var _lockReasons = Object.create(null);

  var _lastScrollY = 0;
  var _isCompactTabbar = false;
  var _scrollRaf = 0;
  var _keyboardOpen = false;
  var _vvRaf = 0;

  function isMobileViewport() {
    var w = global.innerWidth || (document.documentElement && document.documentElement.clientWidth) || 0;
    return w <= MOBILE_BREAKPOINT;
  }

  function prefersReducedMotion() {
    return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function getScrollTop() {
    if (isMobileViewport()) {
      if (_isLocked) return _savedScrollY;
      return Math.max(
        0,
        global.scrollY ||
          global.pageYOffset ||
          (document.documentElement && document.documentElement.scrollTop) ||
          0
      );
    }
    var mw = document.getElementById('main-wrapper');
    if (mw) return Math.max(0, mw.scrollTop || 0);
    return Math.max(0, global.scrollY || 0);
  }

  function scrollToTop(smooth) {
    var wantSmooth = smooth !== false && !prefersReducedMotion();
    var behavior = wantSmooth ? 'smooth' : 'auto';
    if (isMobileViewport()) {
      try {
        global.scrollTo({ top: 0, left: 0, behavior: behavior });
      } catch (_) {
        global.scrollTo(0, 0);
      }
      setCompactTabbar(false);
      _lastScrollY = 0;
      return;
    }
    var mw = document.getElementById('main-wrapper');
    if (mw && typeof mw.scrollTo === 'function') {
      try {
        mw.scrollTo({ top: 0, left: 0, behavior: behavior });
      } catch (_) {
        mw.scrollTop = 0;
      }
      return;
    }
    try {
      global.scrollTo({ top: 0, left: 0, behavior: behavior });
    } catch (_) {
      global.scrollTo(0, 0);
    }
  }

  function syncThemeColor(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    var color = t === 'dark' ? '#0B0F1A' : '#F2F6FC';
    var meta = document.getElementById('rc-theme-color') || document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', color);
    }
    return color;
  }

  function setCompactTabbar(compact) {
    var tabbar = document.getElementById('mobile-tabbar');
    var next = Boolean(compact) && isMobileViewport() && !_keyboardOpen && !_isLocked;
    _isCompactTabbar = next;
    if (tabbar) {
      tabbar.classList.toggle('rc-tabbar-compact', next);
    }
  }

  function lockBodyScroll(reason) {
    if (document.documentElement.classList.contains('rc-auth-locked')) return;
    var key = reason || 'default';
    _lockReasons[key] = true;

    if (!isMobileViewport()) return;
    if (_isLocked) return;

    _savedScrollY = Math.max(
      0,
      global.scrollY ||
        global.pageYOffset ||
        (document.documentElement && document.documentElement.scrollTop) ||
        0
    );
    _isLocked = true;
    document.documentElement.style.setProperty('--rc-scroll-lock-top', '-' + _savedScrollY + 'px');
    document.documentElement.classList.add('rc-scroll-locked');
    if (document.body) document.body.classList.add('rc-scroll-locked');
  }

  function unlockBodyScroll(reason, forceAll) {
    if (forceAll) {
      _lockReasons = Object.create(null);
    } else if (reason) {
      delete _lockReasons[reason];
    } else {
      _lockReasons = Object.create(null);
    }

    if (Object.keys(_lockReasons).length > 0) return;
    if (!_isLocked) return;

    var restoreY = _savedScrollY;
    _isLocked = false;
    document.documentElement.classList.remove('rc-scroll-locked');
    if (document.body) document.body.classList.remove('rc-scroll-locked');
    document.documentElement.style.setProperty('--rc-scroll-lock-top', '0px');

    var prevBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    try {
      global.scrollTo({ top: restoreY, left: 0, behavior: 'instant' });
    } catch (_) {
      global.scrollTo(0, restoreY);
    }
    document.documentElement.style.scrollBehavior = prevBehavior;
    _lastScrollY = restoreY;
  }

  function evaluateTabbarScroll() {
    _scrollRaf = 0;
    if (!isMobileViewport()) {
      if (_isCompactTabbar) setCompactTabbar(false);
      return;
    }
    if (_isLocked || _keyboardOpen) return;

    var curY = Math.max(
      0,
      global.scrollY ||
        global.pageYOffset ||
        (document.documentElement && document.documentElement.scrollTop) ||
        0
    );
    var delta = curY - _lastScrollY;

    if (curY <= 24) {
      if (_isCompactTabbar) setCompactTabbar(false);
    } else if (curY > 48 && delta >= 10) {
      if (!_isCompactTabbar) setCompactTabbar(true);
    } else if (delta <= -8) {
      if (_isCompactTabbar) setCompactTabbar(false);
    }
    _lastScrollY = curY;
  }

  function onWindowScroll() {
    if (_scrollRaf) return;
    _scrollRaf = global.requestAnimationFrame(evaluateTabbarScroll);
  }

  function updateVisualViewport() {
    _vvRaf = 0;
    var vv = global.visualViewport;
    if (!isMobileViewport()) {
      if (_keyboardOpen) {
        _keyboardOpen = false;
        document.documentElement.style.setProperty('--rc-keyboard-offset', '0px');
        document.documentElement.classList.remove('rc-keyboard-open');
        if (document.body) document.body.classList.remove('rc-keyboard-open');
      }
      return;
    }

    var kbHeight = 0;
    if (vv) {
      var scale = Number(vv.scale) || 1;
      if (scale <= 1.05) {
        kbHeight = Math.max(0, Math.round((global.innerHeight || 0) - vv.height - (vv.offsetTop || 0)));
      }
    }

    var isOpen = kbHeight > 120;
    _keyboardOpen = isOpen;
    document.documentElement.style.setProperty('--rc-keyboard-offset', isOpen ? kbHeight + 'px' : '0px');
    document.documentElement.classList.toggle('rc-keyboard-open', isOpen);
    if (document.body) document.body.classList.toggle('rc-keyboard-open', isOpen);
  }

  function scheduleVisualViewportUpdate() {
    if (_vvRaf) return;
    _vvRaf = global.requestAnimationFrame(updateVisualViewport);
  }

  function onWindowResize() {
    if (!isMobileViewport() && _isLocked) {
      unlockBodyScroll(null, true);
    }
    if (!isMobileViewport() && _isCompactTabbar) {
      setCompactTabbar(false);
    }
    scheduleVisualViewportUpdate();
  }

  function bindEvents() {
    global.addEventListener('scroll', onWindowScroll, { passive: true });
    global.addEventListener('resize', onWindowResize, { passive: true });
    if (global.visualViewport) {
      global.visualViewport.addEventListener('resize', scheduleVisualViewportUpdate, { passive: true });
      global.visualViewport.addEventListener('scroll', scheduleVisualViewportUpdate, { passive: true });
    }
  }

  bindEvents();

  global.RC_VIEWPORT = {
    isMobileViewport: isMobileViewport,
    getScrollTop: getScrollTop,
    scrollToTop: scrollToTop,
    lockBodyScroll: lockBodyScroll,
    unlockBodyScroll: unlockBodyScroll,
    syncThemeColor: syncThemeColor,
    refreshTabbarScrollState: evaluateTabbarScroll
  };
})(window);
