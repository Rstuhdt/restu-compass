(function (global) {
  'use strict';

  /* ==========================================================================
     RESTU COMPASS - MODULE 13: window.RC_MOTION ENGINE
     Liquid Glass Sliding Pill, Directional View Transitions, Spring FLIP,
     Depth Scaling & Rubber-Band Swipe-to-Dismiss
     Zero External Dependencies | 100% GPU Compositor Thread
     ========================================================================== */

  var VIEW_ORDER = {
    dashboard: 0,
    calendar: 1,
    gantt: 2,
    roadmap: 2,
    competitions: 3,
    certifications: 4,
    scholarships: 5,
    organizations: 6,
    internships: 7,
    recruitment: 8
  };

  var _initialized = false;
  var _segPrevCache = {};
  var _segCounter = 0;
  var _navPrevGeo = null;
  var _spotPrevGeo = null;
  var _activeVT = null;
  var _activeThemeVT = null;
  var _depthOwners = {};
  var _mutRaf = 0;
  var _resizeRaf = 0;
  var _themeTimer = 0;

  function silenceViewTransition(vt) {
    var noop = function () {};
    if (!vt) return vt;
    if (vt.ready && typeof vt.ready.catch === 'function') vt.ready.catch(noop);
    if (vt.updateCallbackDone && typeof vt.updateCallbackDone.catch === 'function') vt.updateCallbackDone.catch(noop);
    if (vt.finished && typeof vt.finished.catch === 'function') vt.finished.catch(noop);
    return vt;
  }

  function isReducedMotion() {
    try {
      return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (_) {
      return false;
    }
  }

  function nextFrame(fn) {
    if (typeof global.requestAnimationFrame === 'function') {
      return global.requestAnimationFrame(fn);
    }
    return setTimeout(fn, 16);
  }

  function clearTempClassAfter(el, cls, ms) {
    if (!el) return;
    if (el._rcClsTimers && el._rcClsTimers[cls]) {
      clearTimeout(el._rcClsTimers[cls]);
    }
    el._rcClsTimers = el._rcClsTimers || {};
    el._rcClsTimers[cls] = setTimeout(function () {
      try { el.classList.remove(cls); } catch (_) {}
    }, ms);
  }

  function getSegCacheKey(segEl) {
    if (!segEl) return '';
    if (segEl._rcSegKey) return segEl._rcSegKey;
    var explicit = segEl.getAttribute('data-seg-key') || segEl.id || segEl.getAttribute('aria-label');
    if (explicit) {
      segEl._rcSegKey = 'seg:' + explicit;
      return segEl._rcSegKey;
    }
    var btns = segEl.querySelectorAll('.rc-segmented-btn');
    var sig = [];
    for (var i = 0; i < btns.length && i < 6; i++) {
      sig.push((btns[i].textContent || '').trim());
    }
    segEl._rcSegKey = sig.length ? ('seg:' + sig.join('|')) : ('seg:anon:' + (++_segCounter));
    return segEl._rcSegKey;
  }

  /* --------------------------------------------------------------------------
     1. Liquid Glass Sliding Pill Engine (Desktop + Mobile <768px)
     -------------------------------------------------------------------------- */
  function attachScrubbing(segEl) {
    if (!segEl || segEl._rcScrubBound) return;
    segEl._rcScrubBound = true;

    var down = false;
    var scrubbing = false;
    var startX = 0;
    var startY = 0;
    var thumbW = 0;
    var minX = 0;
    var maxX = 0;
    var dragRaf = 0;
    var latestClientX = 0;
    var thumb = null;

    function finishScrub(commit) {
      if (!down) return;
      down = false;
      if (dragRaf) {
        cancelAnimationFrame(dragRaf);
        dragRaf = 0;
      }
      if (!scrubbing) return;
      scrubbing = false;
      if (thumb) thumb.classList.remove('is-scrubbing');

      var segRect = segEl.getBoundingClientRect();
      var localCenter = (latestClientX - segRect.left) + segEl.scrollLeft;
      var btns = segEl.querySelectorAll('.rc-segmented-btn');
      var bestBtn = null;
      var bestDist = Infinity;
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var center = b.offsetLeft + b.offsetWidth / 2;
        var d = Math.abs(localCenter - center);
        if (d < bestDist) {
          bestDist = d;
          bestBtn = b;
        }
      }
      if (commit && bestBtn) {
        if (!bestBtn.classList.contains('active')) {
          bestBtn._rcFromScrub = true;
          bestBtn.click();
        } else {
          moveLiquidThumb(segEl, bestBtn, { immediate: false });
        }
      } else {
        var cur = segEl.querySelector('.rc-segmented-btn.active') || btns[0];
        if (cur) moveLiquidThumb(segEl, cur, { immediate: false });
      }
    }

    segEl.addEventListener('pointerdown', function (ev) {
      if (ev.button && ev.button !== 0) return;
      thumb = segEl.querySelector('.rc-segmented-thumb');
      if (!thumb) return;
      var btns = segEl.querySelectorAll('.rc-segmented-btn');
      if (btns.length < 2) return;
      var firstBtn = btns[0];
      var lastBtn = btns[btns.length - 1];
      down = true;
      scrubbing = false;
      startX = ev.clientX;
      startY = ev.clientY;
      latestClientX = ev.clientX;
      thumbW = thumb.offsetWidth || firstBtn.offsetWidth;
      minX = firstBtn.offsetLeft;
      maxX = Math.max(minX, (lastBtn.offsetLeft + lastBtn.offsetWidth) - thumbW);
    });

    segEl.addEventListener('pointermove', function (ev) {
      if (!down || !thumb) return;
      latestClientX = ev.clientX;
      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;
      if (!scrubbing) {
        if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) return;
        scrubbing = true;
        thumb.classList.add('is-scrubbing');
        try {
          if (segEl.setPointerCapture && ev.pointerId != null) {
            segEl.setPointerCapture(ev.pointerId);
          }
        } catch (_) {}
      }
      if (!dragRaf) {
        dragRaf = nextFrame(function () {
          dragRaf = 0;
          if (!scrubbing || !thumb) return;
          var segRect = segEl.getBoundingClientRect();
          var targetLeft = ((latestClientX - segRect.left) + segEl.scrollLeft) - thumbW / 2;
          var clamped = Math.max(minX, Math.min(maxX, targetLeft));
          thumb.style.transform = 'translate3d(' + clamped.toFixed(1) + 'px, 0, 0) scaleX(1.03)';
        });
      }
    });

    segEl.addEventListener('pointerup', function () { finishScrub(true); });
    segEl.addEventListener('pointercancel', function () { finishScrub(false); });
  }

  function moveLiquidThumb(containerEl, activeBtnEl, opts) {
    if (!containerEl) return;
    opts = opts || {};
    var thumb = containerEl.querySelector('.rc-segmented-thumb');
    if (!thumb) {
      thumb = document.createElement('div');
      thumb.className = 'rc-segmented-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      containerEl.insertBefore(thumb, containerEl.firstChild);
    }

    var activeBtn = activeBtnEl ||
      containerEl.querySelector('.rc-segmented-btn.active') ||
      containerEl.querySelector('.rc-segmented-btn[aria-selected="true"]') ||
      containerEl.querySelector('.rc-segmented-btn');
    if (!activeBtn) return;

    attachScrubbing(containerEl);

    var targetLeft = activeBtn.offsetLeft;
    var targetWidth = activeBtn.offsetWidth;
    if (!targetWidth) return;

    var cacheKey = getSegCacheKey(containerEl);
    var cachedPrev = thumb._rcGeo || _segPrevCache[cacheKey];
    var vpWidth = global.innerWidth || 0;
    var reduced = isReducedMotion();
    var canGlide = Boolean(
      cachedPrev &&
      !opts.immediate &&
      !reduced &&
      cachedPrev.vpWidth === vpWidth &&
      (Math.abs(cachedPrev.left - targetLeft) > 0.5 || Math.abs(cachedPrev.width - targetWidth) > 0.5)
    );

    _segPrevCache[cacheKey] = { left: targetLeft, width: targetWidth, vpWidth: vpWidth };
    thumb._rcGeo = _segPrevCache[cacheKey];

    // Keep mobile horizontal strip cleanly centered on active pill without overflow
    if (vpWidth < 768 && containerEl.scrollWidth > containerEl.clientWidth + 4) {
      var idealScroll = Math.max(0, targetLeft - (containerEl.clientWidth - targetWidth) / 2);
      if (Math.abs(containerEl.scrollLeft - idealScroll) > 12) {
        try {
          containerEl.scrollTo({ left: idealScroll, behavior: reduced ? 'auto' : 'smooth' });
        } catch (_) {
          containerEl.scrollLeft = idealScroll;
        }
      }
    }

    if (!canGlide) {
      var sameGeo = Boolean(
        cachedPrev &&
        Math.abs(cachedPrev.left - targetLeft) <= 0.5 &&
        Math.abs(cachedPrev.width - targetWidth) <= 0.5 &&
        thumb.style.width === targetWidth + 'px'
      );
      if (sameGeo && !opts.immediate) {
        return;
      }
      thumb.classList.remove('is-gliding');
      thumb.style.transition = 'none';
      thumb.style.width = targetWidth + 'px';
      thumb.style.transform = 'translate3d(' + targetLeft + 'px, 0, 0) scaleX(1)';
      void thumb.offsetWidth;
      thumb.style.transition = '';
      return;
    }

    // Compositor-only FLIP glide (Frame 0 invert -> Frame 1 compositor launch)
    var sx = Math.max(0.45, Math.min(2.2, cachedPrev.width / targetWidth));
    var dir = targetLeft >= cachedPrev.left ? 1 : -1;
    var stretchBias = dir * Math.min(4, Math.abs(targetLeft - cachedPrev.left) * 0.03);
    var animSeq = (thumb._rcAnimSeq = (thumb._rcAnimSeq || 0) + 1);

    thumb.classList.remove('is-gliding');
    thumb.style.transition = 'none';
    thumb.style.width = targetWidth + 'px';
    thumb.style.transform = 'translate3d(' + (cachedPrev.left + stretchBias).toFixed(1) + 'px, 0, 0) scaleX(' + sx.toFixed(4) + ') scaleY(0.96)';

    nextFrame(function () {
      if (thumb._rcAnimSeq !== animSeq) return;
      void thumb.offsetWidth;
      thumb.classList.add('is-gliding');
      thumb.style.transition = '';
      thumb.style.transform = 'translate3d(' + targetLeft + 'px, 0, 0) scaleX(1) scaleY(1)';
      clearTempClassAfter(thumb, 'is-gliding', 380);
    });
  }

  /* --------------------------------------------------------------------------
     2. Sidebar Active Floating Liquid Lens & Mobile Tabbar Capsule
     -------------------------------------------------------------------------- */
  function syncNavLens(sidebarRoot, opts) {
    opts = opts || {};
    var sidebar = sidebarRoot || document.getElementById('sidebar');
    if (!sidebar) return;
    var navScroll = sidebar.querySelector('.rc-nav-scroll');
    var navList = sidebar.querySelector('.rc-nav-list');
    var activeItem = sidebar.querySelector('.rc-nav-item.active');
    if (!navScroll || !navList || !activeItem) return;

    var lens = navScroll.querySelector('.rc-nav-active-lens');
    if (!lens) {
      lens = document.createElement('div');
      lens.className = 'rc-nav-active-lens';
      lens.setAttribute('aria-hidden', 'true');
      navScroll.insertBefore(lens, navScroll.firstChild);
    }
    navList.classList.add('has-lens');

    var sRect = navScroll.getBoundingClientRect();
    var iRect = activeItem.getBoundingClientRect();
    if (!iRect.width || !iRect.height) return;

    var x = Math.round(iRect.left - sRect.left);
    var y = Math.round(iRect.top - sRect.top + navScroll.scrollTop);
    var w = Math.round(iRect.width);
    var h = Math.round(iRect.height);
    var vpWidth = global.innerWidth || 0;
    var prev = _navPrevGeo;
    var reduced = isReducedMotion();

    var canGlide = Boolean(
      prev &&
      !opts.immediate &&
      !reduced &&
      prev.vpWidth === vpWidth &&
      Math.abs(prev.w - w) < 24 &&
      (Math.abs(prev.y - y) > 1 || Math.abs(prev.x - x) > 1)
    );

    _navPrevGeo = { x: x, y: y, w: w, h: h, vpWidth: vpWidth };

    if (!canGlide) {
      var sameNavGeo = Boolean(
        prev &&
        Math.abs(prev.x - x) <= 1 &&
        Math.abs(prev.y - y) <= 1 &&
        Math.abs(prev.w - w) <= 1 &&
        lens.classList.contains('is-ready')
      );
      if (sameNavGeo && !opts.immediate) {
        return;
      }
      lens.classList.remove('is-gliding');
      lens.style.transition = 'none';
      lens.style.width = w + 'px';
      lens.style.height = h + 'px';
      lens.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0) scale(1)';
      lens.classList.add('is-ready');
      void lens.offsetWidth;
      lens.style.transition = '';
      return;
    }

    var sy = Math.max(0.75, Math.min(1.25, prev.h / h));
    var navSeq = (lens._rcNavSeq = (lens._rcNavSeq || 0) + 1);
    lens.classList.remove('is-gliding');
    lens.style.transition = 'none';
    lens.style.width = w + 'px';
    lens.style.height = h + 'px';
    lens.style.transform = 'translate3d(' + prev.x + 'px, ' + prev.y + 'px, 0) scaleX(0.985) scaleY(' + sy.toFixed(4) + ')';
    lens.classList.add('is-ready');

    nextFrame(function () {
      if (lens._rcNavSeq !== navSeq) return;
      void lens.offsetWidth;
      lens.classList.add('is-gliding');
      lens.style.transition = '';
      lens.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0) scale(1)';
      clearTempClassAfter(lens, 'is-gliding', 380);
    });
  }

  function syncSpotlightLens(resultsRoot) {
    var root = resultsRoot || document.getElementById('rc-spotlight-results') || document.getElementById('spotlight-results');
    if (!root) return;
    var activeItem = root.querySelector('.rc-spotlight-item.active');
    if (!activeItem) {
      var existing = root.querySelector('.rc-spot-active-lens');
      if (existing) existing.classList.remove('is-ready');
      return;
    }
    var lens = root.querySelector('.rc-spot-active-lens');
    if (!lens) {
      lens = document.createElement('div');
      lens.className = 'rc-spot-active-lens';
      lens.setAttribute('aria-hidden', 'true');
      root.insertBefore(lens, root.firstChild);
    }
    root.classList.add('has-lens');

    var x = activeItem.offsetLeft;
    var y = activeItem.offsetTop;
    var w = activeItem.offsetWidth;
    var h = activeItem.offsetHeight;
    if (!w || !h) return;

    var prev = _spotPrevGeo;
    _spotPrevGeo = { x: x, y: y, w: w, h: h };

    if (!prev || isReducedMotion()) {
      lens.style.transition = 'none';
      lens.style.width = w + 'px';
      lens.style.height = h + 'px';
      lens.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
      lens.classList.add('is-ready');
      nextFrame(function () { lens.style.transition = ''; });
      return;
    }

    lens.style.width = w + 'px';
    lens.style.height = h + 'px';
    lens.classList.add('is-ready');
    lens.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
  }

  function syncSegmentedThumbs(rootEl, opts) {
    opts = opts || {};
    var scope = rootEl || document;
    var segs = scope.querySelectorAll ? scope.querySelectorAll('.rc-segmented') : [];
    for (var i = 0; i < segs.length; i++) {
      moveLiquidThumb(segs[i], null, opts);
    }
    if (!rootEl || rootEl === document || rootEl.id === 'sidebar' || (rootEl.contains && rootEl.contains(document.getElementById('sidebar')))) {
      syncNavLens(document.getElementById('sidebar'), opts);
    }
  }

  /* --------------------------------------------------------------------------
     3. Directional View Transitions & Staggered Bento Cascade
     -------------------------------------------------------------------------- */
  function staggerChildren(containerEl, selector) {
    var root = containerEl || document.getElementById('view-container');
    if (!root) return;
    var sel = selector || '.rc-kpi-card, .rc-bento-card, .rc-card-item';
    var items = root.querySelectorAll(sel);
    if (!items || !items.length) return;
    var reduced = isReducedMotion();
    var limit = Math.min(items.length, 16);

    for (var i = 0; i < limit; i++) {
      var el = items[i];
      var delay = reduced ? 0 : Math.min(i, 8) * 28;
      el.setAttribute('data-rc-stagger-ms', String(delay));
      el.style.setProperty('--rc-stagger-delay', delay + 'ms');
      el.classList.remove('rc-stagger-item');
      el.classList.add('rc-stagger-item');
      clearTempClassAfter(el, 'rc-stagger-item', delay + 360);
    }
  }

  function applyDirectionalClasses(containerEl, dir, usedVT) {
    var el = containerEl || document.getElementById('view-container');
    if (!el) return;
    el.setAttribute('data-motion-dir', dir);
    document.documentElement.setAttribute('data-rc-vt-dir', dir);
    el.classList.remove('rc-view-enter', 'rc-view-enter-fwd', 'rc-view-enter-bwd', 'rc-vt-handled');
    void el.offsetWidth;
    if (usedVT) el.classList.add('rc-vt-handled');
    el.classList.add(dir === 'bwd' ? 'rc-view-enter-bwd' : 'rc-view-enter-fwd');
    clearTempClassAfter(el, 'rc-vt-handled', 420);
    clearTempClassAfter(el, dir === 'bwd' ? 'rc-view-enter-bwd' : 'rc-view-enter-fwd', 420);
  }

  function transitionView(fromView, toView, renderFn, opts) {
    opts = opts || {};
    var fromIdx = Object.prototype.hasOwnProperty.call(VIEW_ORDER, fromView) ? VIEW_ORDER[fromView] : 0;
    var toIdx = Object.prototype.hasOwnProperty.call(VIEW_ORDER, toView) ? VIEW_ORDER[toView] : 0;
    var dir = (fromView && toView && fromView !== toView && toIdx < fromIdx) ? 'bwd' : 'fwd';
    var viewChanged = Boolean(fromView && toView && fromView !== toView);

    var runRender = function (usedVT) {
      if (typeof renderFn === 'function') renderFn();
      var target = opts.containerEl || document.getElementById('view-container');
      if (target) {
        if (viewChanged || opts.forceSlide) {
          applyDirectionalClasses(target, dir, usedVT);
        } else {
          target.setAttribute('data-motion-dir', dir);
        }
        if (viewChanged && !isReducedMotion()) {
          staggerChildren(target, opts.staggerSelector);
        }
        nextFrame(function () {
          syncSegmentedThumbs(target, { immediate: !viewChanged });
          syncNavLens(document.getElementById('sidebar'), { immediate: false });
        });
      }
    };

    var canUseVT = Boolean(
      opts.nativeViewTransition &&
      viewChanged &&
      !isReducedMotion() &&
      typeof document.startViewTransition === 'function'
    );

    if (canUseVT) {
      document.documentElement.setAttribute('data-rc-vt-dir', dir);
      try {
        if (_activeVT && typeof _activeVT.skipTransition === 'function') {
          _activeVT.skipTransition();
        }
        var vt = silenceViewTransition(document.startViewTransition(function () {
          runRender(true);
        }));
        _activeVT = vt;
        if (vt && vt.finished && typeof vt.finished.then === 'function') {
          vt.finished.then(
            function () { if (_activeVT === vt) _activeVT = null; },
            function () { if (_activeVT === vt) _activeVT = null; }
          );
        }
        return vt;
      } catch (_) {
        runRender(false);
        return null;
      }
    }

    runRender(false);
    return null;
  }

  /* --------------------------------------------------------------------------
     4. Calendar Choreography (Period Slide, Mode Zoom Morph, FLIP Reorder)
     -------------------------------------------------------------------------- */
  function animateCalendarSlide(containerEl, direction) {
    var el = containerEl || document.getElementById('rc-cal-body');
    if (!el) return;
    var animTarget = el.querySelector('.rc-cal-month-grid, .rc-cal-week-scroll, .rc-cal-day-wrap, .rc-cal-year-grid, .rc-timebox-wrap') || el;

    var clsMap = {
      next: 'rc-cal-anim-next',
      prev: 'rc-cal-anim-prev',
      'zoom-in': 'rc-cal-anim-zoom-in',
      'zoom-out': 'rc-cal-anim-zoom-out',
      today: 'rc-cal-anim-today'
    };
    var cls = clsMap[direction] || 'rc-cal-anim-next';

    animTarget.classList.remove(
      'rc-cal-anim-next', 'rc-cal-anim-prev',
      'rc-cal-anim-zoom-in', 'rc-cal-anim-zoom-out', 'rc-cal-anim-today'
    );
    void animTarget.offsetWidth;
    animTarget.setAttribute('data-cal-motion', direction || 'next');
    animTarget.classList.add(cls);
    clearTempClassAfter(animTarget, cls, 380);

    if (direction === 'today' && !isReducedMotion()) {
      var todayNodes = el.querySelectorAll('.rc-cal-day-num.is-today, .rc-cal-week-day-num.is-today, .is-today .rc-cal-day-num');
      for (var i = 0; i < todayNodes.length; i++) {
        todayNodes[i].classList.remove('rc-today-ring-ping');
        void todayNodes[i].offsetWidth;
        todayNodes[i].classList.add('rc-today-ring-ping');
        clearTempClassAfter(todayNodes[i], 'rc-today-ring-ping', 760);
      }
    }
  }

  function flipAnimate(elementsOrSelector, mutateFn, opts) {
    opts = opts || {};
    var root = opts.root || document;
    var getList = function () {
      if (typeof elementsOrSelector === 'string') {
        return root.querySelectorAll(elementsOrSelector);
      }
      return elementsOrSelector || [];
    };

    if (isReducedMotion() || typeof mutateFn !== 'function') {
      if (typeof mutateFn === 'function') mutateFn();
      return;
    }

    var beforeList = getList();
    var firstRects = {};
    var getKey = function (el, idx) {
      return el.getAttribute('data-tb-id') ||
             el.getAttribute('data-block-id') ||
             el.getAttribute('data-id') ||
             el.getAttribute('data-ev-id') ||
             el.id ||
             ('idx:' + idx);
    };

    for (var i = 0; i < beforeList.length; i++) {
      var bEl = beforeList[i];
      if (!bEl || !bEl.getBoundingClientRect) continue;
      firstRects[getKey(bEl, i)] = bEl.getBoundingClientRect();
    }

    mutateFn();

    var afterList = (typeof elementsOrSelector === 'string')
      ? getList()
      : (opts.selector ? root.querySelectorAll(opts.selector) : getList());

    var moved = [];
    for (var j = 0; j < afterList.length; j++) {
      var aEl = afterList[j];
      if (!aEl || !aEl.getBoundingClientRect) continue;
      var k = getKey(aEl, j);
      var fRect = firstRects[k];
      if (!fRect) continue;
      var lRect = aEl.getBoundingClientRect();
      var dx = fRect.left - lRect.left;
      var dy = fRect.top - lRect.top;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
        aEl.style.transition = 'none';
        aEl.style.willChange = 'transform';
        aEl.style.transform = 'translate3d(' + dx.toFixed(1) + 'px, ' + dy.toFixed(1) + 'px, 0)';
        moved.push(aEl);
      }
    }

    if (!moved.length) return;
    nextFrame(function () {
      for (var m = 0; m < moved.length; m++) {
        var el = moved[m];
        void el.offsetWidth;
        el.style.transition = 'transform 340ms var(--spring-settle-drop)';
        el.style.transform = 'translate3d(0, 0, 0)';
        (function (targetEl) {
          setTimeout(function () {
            targetEl.style.transition = '';
            targetEl.style.transform = '';
            targetEl.style.willChange = '';
          }, 380);
        })(el);
      }
    });
  }

  /* --------------------------------------------------------------------------
     5. iOS 27.2.1 Background Depth Scaling & PointerEvent Swipe-to-Dismiss
     -------------------------------------------------------------------------- */
  function setSheetDepth(isOpen, ownerKey) {
    var key = ownerKey || '_default';
    if (isOpen) {
      _depthOwners[key] = true;
    } else {
      delete _depthOwners[key];
      if (!ownerKey) {
        var anyOpenOverlay = Boolean(
          document.querySelector('#mobile-sheet-modal.open, #quickbox-modal.open, #sync-modal.open, #spotlight-modal.open, #inspector-drawer.open, .rc-cal-modal-backdrop:not(.is-leaving)')
        );
        if (!anyOpenOverlay) _depthOwners = {};
      }
    }
    var hasAny = Object.keys(_depthOwners).length > 0;
    document.body.classList.toggle('rc-sheet-depth-active', hasAny && !isReducedMotion());
    if (global.RC_VIEWPORT) {
      if (hasAny && typeof global.RC_VIEWPORT.lockBodyScroll === 'function') {
        global.RC_VIEWPORT.lockBodyScroll('modal-depth');
      } else if (!hasAny && typeof global.RC_VIEWPORT.unlockBodyScroll === 'function') {
        global.RC_VIEWPORT.unlockBodyScroll('modal-depth');
      }
    }
  }

  function syncDepthObservers() {
    var anyOpen = Boolean(
      document.querySelector('#mobile-sheet-modal.open, #quickbox-modal.open, #sync-modal.open, #spotlight-modal.open, #inspector-drawer.open, .rc-cal-modal-backdrop:not(.is-leaving)')
    );
    document.body.classList.toggle('rc-sheet-depth-active', anyOpen && !isReducedMotion());
    if (global.RC_VIEWPORT) {
      if (anyOpen && typeof global.RC_VIEWPORT.lockBodyScroll === 'function') {
        global.RC_VIEWPORT.lockBodyScroll('modal-depth');
      } else if (!anyOpen && typeof global.RC_VIEWPORT.unlockBodyScroll === 'function') {
        global.RC_VIEWPORT.unlockBodyScroll('modal-depth');
      }
    }
  }

  function attachSwipeDismiss(sheetEl, backdropEl, axis, onDismiss) {
    if (!sheetEl || sheetEl._rcSwipeBound) return;
    sheetEl._rcSwipeBound = true;

    var resolveAxis = function () {
      if (axis === 'auto') {
        return (global.innerWidth || 0) < 768 ? 'y' : 'x';
      }
      return axis === 'x' ? 'x' : 'y';
    };

    var down = false;
    var activeSwipe = false;
    var curAxis = 'y';
    var startX = 0;
    var startY = 0;
    var startTs = 0;
    var lastDelta = 0;

    var grabber = sheetEl.querySelector('.rc-sheet-grabber');
    if (grabber) grabber.style.touchAction = 'none';

    function resetVisual(animated) {
      sheetEl.classList.remove('rc-sheet-is-swiping');
      if (animated) {
        sheetEl.style.transform = '';
        if (backdropEl) backdropEl.style.opacity = '';
      } else {
        var prevT = sheetEl.style.transition;
        sheetEl.style.transition = 'none';
        sheetEl.style.transform = '';
        if (backdropEl) backdropEl.style.opacity = '';
        nextFrame(function () { sheetEl.style.transition = prevT; });
      }
    }

    sheetEl.addEventListener('pointerdown', function (ev) {
      if (ev.button && ev.button !== 0) return;
      if (!sheetEl.classList.contains('open')) return;
      var tag = ev.target && ev.target.tagName ? ev.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      curAxis = resolveAxis();
      var onGrabber = Boolean(ev.target && ev.target.closest && ev.target.closest('.rc-sheet-grabber, .rc-inspector-header, .rc-sheet-header'));
      if (curAxis === 'y' && !onGrabber) {
        var scrollParent = ev.target && ev.target.closest ? ev.target.closest('.rc-inspector-body, .rc-mobile-sheet-body') : null;
        if (scrollParent && scrollParent.scrollTop > 4) return;
      }

      down = true;
      activeSwipe = false;
      startX = ev.clientX;
      startY = ev.clientY;
      startTs = performance.now ? performance.now() : Date.now();
      lastDelta = 0;
    });

    sheetEl.addEventListener('pointermove', function (ev) {
      if (!down) return;
      var dx = ev.clientX - startX;
      var dy = ev.clientY - startY;

      if (!activeSwipe) {
        if (curAxis === 'y') {
          if (Math.abs(dy) < 7 || Math.abs(dx) > Math.abs(dy)) return;
        } else {
          if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) return;
        }
        activeSwipe = true;
        sheetEl.classList.add('rc-sheet-is-swiping');
        try {
          if (sheetEl.setPointerCapture && ev.pointerId != null) {
            sheetEl.setPointerCapture(ev.pointerId);
          }
        } catch (_) {}
      }

      var raw = curAxis === 'y' ? dy : dx;
      lastDelta = raw;

      var visual = raw >= 0 ? raw : (-Math.pow(Math.abs(raw), 0.72) * 0.45);
      if (curAxis === 'y') {
        sheetEl.style.transform = 'translate3d(0, ' + visual.toFixed(1) + 'px, 0)';
      } else {
        sheetEl.style.transform = 'translate3d(' + visual.toFixed(1) + 'px, 0, 0)';
      }

      if (backdropEl && raw > 0) {
        backdropEl.style.opacity = String(Math.max(0.15, 1 - raw / 320));
      }
    });

    function onEnd() {
      if (!down) return;
      down = false;
      if (!activeSwipe) return;
      activeSwipe = false;

      var elapsed = Math.max(16, (performance.now ? performance.now() : Date.now()) - startTs);
      var velocity = lastDelta / elapsed;
      var threshold = curAxis === 'y' ? 90 : 85;
      var velThreshold = curAxis === 'y' ? 0.55 : 0.50;

      if (lastDelta > threshold || (lastDelta > 52 && velocity > velThreshold)) {
        sheetEl.classList.remove('rc-sheet-is-swiping');
        sheetEl.style.transform = '';
        if (backdropEl) backdropEl.style.opacity = '';
        if (typeof onDismiss === 'function') onDismiss();
      } else {
        resetVisual(true);
      }
    }

    sheetEl.addEventListener('pointerup', onEnd);
    sheetEl.addEventListener('pointercancel', onEnd);
  }

  /* --------------------------------------------------------------------------
     6. Smooth Theme Dissolve (Light <-> Dark Mode Zero Flash)
     -------------------------------------------------------------------------- */
  function toggleThemeSmooth(applyFn) {
    if (typeof applyFn !== 'function') return;
    if (isReducedMotion()) {
      applyFn();
      return;
    }

    if (typeof document.startViewTransition === 'function') {
      try {
        if (_activeThemeVT && typeof _activeThemeVT.skipTransition === 'function') {
          try { _activeThemeVT.skipTransition(); } catch (_) {}
        }
        document.documentElement.classList.add('rc-theme-vt');
        var vt = silenceViewTransition(document.startViewTransition(function () {
          applyFn();
        }));
        _activeThemeVT = vt;
        var finishThemeVt = function () {
          if (_activeThemeVT === vt) {
            _activeThemeVT = null;
            document.documentElement.classList.remove('rc-theme-vt');
          }
          nextFrame(function () {
            syncSegmentedThumbs(document, { immediate: true });
          });
        };
        if (vt && vt.finished && typeof vt.finished.then === 'function') {
          vt.finished.then(finishThemeVt, function () {
            if (_activeThemeVT === vt) {
              _activeThemeVT = null;
              document.documentElement.classList.remove('rc-theme-vt');
            }
          });
        } else {
          setTimeout(function () {
            if (_activeThemeVT === vt) {
              _activeThemeVT = null;
              document.documentElement.classList.remove('rc-theme-vt');
            }
          }, 340);
        }
        return vt;
      } catch (_) {
        _activeThemeVT = null;
        document.documentElement.classList.remove('rc-theme-vt');
      }
    }

    clearTimeout(_themeTimer);
    document.documentElement.classList.add('rc-theme-transitioning');
    applyFn();
    nextFrame(function () {
      syncSegmentedThumbs(document, { immediate: true });
    });
    _themeTimer = setTimeout(function () {
      document.documentElement.classList.remove('rc-theme-transitioning');
    }, 280);
  }

  /* --------------------------------------------------------------------------
     7. Auto-Sync Observers
     -------------------------------------------------------------------------- */
  function initObservers() {
    if (_initialized) return;
    _initialized = true;

    var scheduleSync = function (immediate) {
      if (_mutRaf) return;
      _mutRaf = nextFrame(function () {
        _mutRaf = 0;
        syncSegmentedThumbs(document, { immediate: Boolean(immediate) });
        syncDepthObservers();
      });
    };

    if (typeof global.MutationObserver === 'function') {
      var mo = new global.MutationObserver(function (records) {
        var needsSync = false;
        for (var i = 0; i < records.length; i++) {
          var r = records[i];
          if (r.type === 'childList' && (r.addedNodes.length || r.removedNodes.length)) {
            var tgt = r.target;
            if (tgt && tgt.classList && (tgt.classList.contains('rc-nav-scroll') || tgt.classList.contains('rc-segmented') || tgt.id === 'toast-container')) {
              continue;
            }
            needsSync = true;
            break;
          }
          if (r.type === 'attributes' && r.target && r.target.classList) {
            if (r.target.classList.contains('rc-segmented-btn') ||
                r.target.classList.contains('rc-nav-item') ||
                r.target.classList.contains('rc-spotlight-item') ||
                r.target.id === 'mobile-sheet-modal' ||
                r.target.id === 'inspector-drawer' ||
                r.target.id === 'spotlight-modal' ||
                r.target.id === 'quickbox-modal' ||
                r.target.id === 'sync-modal') {
              needsSync = true;
              break;
            }
          }
        }
        if (needsSync) scheduleSync(false);
      });

      var roots = [
        document.getElementById('main-content'),
        document.getElementById('sidebar'),
        document.getElementById('mobile-tabbar'),
        document.getElementById('spotlight-modal')
      ];
      for (var k = 0; k < roots.length; k++) {
        if (roots[k]) {
          mo.observe(roots[k], {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class', 'aria-selected']
          });
        }
      }
      // Also watch body overlays cleanly
      mo.observe(document.body, {
        childList: false,
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
      });
    }

    if (typeof global.ResizeObserver === 'function') {
      var ro = new global.ResizeObserver(function () {
        if (_resizeRaf) cancelAnimationFrame(_resizeRaf);
        _resizeRaf = nextFrame(function () {
          _resizeRaf = 0;
          syncSegmentedThumbs(document, { immediate: true });
        });
      });
      var appShell = document.getElementById('app-shell');
      if (appShell) ro.observe(appShell);
    } else {
      global.addEventListener('resize', function () {
        if (_resizeRaf) cancelAnimationFrame(_resizeRaf);
        _resizeRaf = nextFrame(function () {
          _resizeRaf = 0;
          syncSegmentedThumbs(document, { immediate: true });
        });
      }, { passive: true });
    }

    syncSegmentedThumbs(document, { immediate: true });
    syncDepthObservers();
  }

  function init() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initObservers, { once: true });
    } else {
      initObservers();
    }
  }

  global.RC_MOTION = {
    version: '13.0.0',
    VIEW_ORDER: VIEW_ORDER,
    init: init,
    syncSegmentedThumbs: syncSegmentedThumbs,
    moveLiquidThumb: moveLiquidThumb,
    syncNavLens: syncNavLens,
    syncSpotlightLens: syncSpotlightLens,
    transitionView: transitionView,
    staggerChildren: staggerChildren,
    animateCalendarSlide: animateCalendarSlide,
    flipAnimate: flipAnimate,
    setSheetDepth: setSheetDepth,
    attachSwipeDismiss: attachSwipeDismiss,
    toggleThemeSmooth: toggleThemeSmooth,
    isReducedMotion: isReducedMotion
  };
})(typeof window !== 'undefined' ? window : this);
