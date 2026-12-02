/* ==========================================================================
   RESTU COMPASS · Core UI, App Shell, Icons, Inspector & Spotlight Search
   Apple Liquid Glass (iOS 27 / macOS Sequoia 15.8) · Zero External Dependencies
   ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Brand Logo SVG (Liquid Glass Crystal Squircle + Compass Needle)
     ------------------------------------------------------------------------ */
  var RC_LOGO_SVG = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64" role="img" aria-label="RESTU COMPASS Logo">',
    '<defs>',
    '  <linearGradient id="rcLogoGrad" x1="0" y1="0" x2="1" y2="1">',
    '    <stop offset="0%" stop-color="#8FD4FF"/>',
    '    <stop offset="50%" stop-color="#0A84FF"/>',
    '    <stop offset="100%" stop-color="#0055D4"/>',
    '  </linearGradient>',
    '  <linearGradient id="rcNeedleNorth" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#FFFFFF"/>',
    '    <stop offset="100%" stop-color="#E5F2FF"/>',
    '  </linearGradient>',
    '  <linearGradient id="rcNeedleSouth" x1="0" y1="0" x2="0" y2="1">',
    '    <stop offset="0%" stop-color="#CBE6FF"/>',
    '    <stop offset="100%" stop-color="#7FC2FF"/>',
    '  </linearGradient>',
    '</defs>',
    /* Apple Liquid Glass Circular Compass Emblem */
    '<circle cx="32" cy="32" r="30" fill="url(#rcLogoGrad)"/>',
    '<circle cx="32" cy="32" r="29" fill="none" stroke="rgba(255,255,255,0.48)" stroke-width="1.25"/>',
    /* Subtle Compass Degree Ring & Cardinal Ticks */
    '<circle cx="32" cy="32" r="21.5" fill="none" stroke="rgba(255,255,255,0.34)" stroke-width="1"/>',
    '<circle cx="32" cy="32" r="17.5" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="0.75" stroke-dasharray="1.5 3.1"/>',
    '<line x1="32" y1="9" x2="32" y2="12.5" stroke="rgba(255,255,255,0.75)" stroke-width="1.3" stroke-linecap="round"/>',
    '<line x1="32" y1="51.5" x2="32" y2="55" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" stroke-linecap="round"/>',
    '<line x1="9" y1="32" x2="12.5" y2="32" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" stroke-linecap="round"/>',
    '<line x1="51.5" y1="32" x2="55" y2="32" stroke="rgba(255,255,255,0.45)" stroke-width="1.2" stroke-linecap="round"/>',
    /* Symmetric Compass Needle (24 deg bearing) */
    '<g transform="rotate(24 32 32)">',
    '  <polygon points="32,12.5 37.5,32 26.5,32" fill="url(#rcNeedleNorth)"/>',
    '  <polygon points="32,51.5 37.5,32 26.5,32" fill="url(#rcNeedleSouth)" opacity="0.92"/>',
    '  <line x1="26.5" y1="32" x2="37.5" y2="32" stroke="rgba(0,68,175,0.28)" stroke-width="0.8"/>',
    '</g>',
    /* Center Pivot */
    '<circle cx="32" cy="32" r="4.2" fill="#FFFFFF"/>',
    '<circle cx="32" cy="32" r="1.8" fill="#0055D4"/>',
    '</svg>'
  ].join('');

  global.RC_LOGO_SVG = RC_LOGO_SVG;
  global.RC_LOGO_DATA_URI = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(RC_LOGO_SVG);
  var RC_DEFAULT_AVATAR_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="18" fill="#0A84FF"/><circle cx="32" cy="24" r="11" fill="#FFFFFF" opacity="0.92"/><path d="M14 54c2-10 9-16 18-16s16 6 18 16" fill="#FFFFFF" opacity="0.92"/></svg>';
  var RC_DEFAULT_AVATAR_URI = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(RC_DEFAULT_AVATAR_SVG);
  var RC_AVATAR_DATA_URI = RC_DEFAULT_AVATAR_URI;
  global.RC_DEFAULT_AVATAR_URI = RC_DEFAULT_AVATAR_URI;
  global.RC_AVATAR_DATA_URI = RC_AVATAR_DATA_URI;
  function getAvatarUri() {
    if (global.RC_DATA && global.RC_DATA.avatarDataUri) return global.RC_DATA.avatarDataUri;
    if (global.RC_AVATAR_DATA_URI && global.RC_AVATAR_DATA_URI !== RC_DEFAULT_AVATAR_URI) return global.RC_AVATAR_DATA_URI;
    return RC_DEFAULT_AVATAR_URI;
  }

  /* ------------------------------------------------------------------------
     2. Inline SF-Symbols-Style SVG Icon Registry (window.RC_ICONS)
     ------------------------------------------------------------------------ */
  function svgIcon(paths) {
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  global.RC_ICONS = {
    dashboard: svgIcon('<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>'),
    calendar: svgIcon('<rect x="3" y="4" width="18" height="17" rx="3"/><line x1="16" y1="2.5" x2="16" y2="6"/><line x1="8" y1="2.5" x2="8" y2="6"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><circle cx="8.5" cy="14" r="1" fill="currentColor" stroke="none"/><circle cx="12" cy="14" r="1" fill="currentColor" stroke="none"/><circle cx="15.5" cy="14" r="1" fill="currentColor" stroke="none"/>'),
    gantt: svgIcon('<line x1="4" y1="6" x2="4" y2="18"/><rect x="7" y="5" width="7" height="3.5" rx="1.5"/><rect x="10" y="10.25" width="9" height="3.5" rx="1.5"/><rect x="7" y="15.5" width="11" height="3.5" rx="1.5"/>'),
    trophy: svgIcon('<path d="M6 4h12v5a6 6 0 0 1-12 0V4z"/><path d="M6 6H4a2 2 0 0 0-2 2v1a4 4 0 0 0 4 4"/><path d="M18 6h2a2 2 0 0 1 2 2v1a4 4 0 0 1-4 4"/><line x1="12" y1="15" x2="12" y2="19"/><path d="M8 21h8"/>'),
    award: svgIcon('<circle cx="12" cy="9" r="6"/><path d="M9 14.3L7.5 21l4.5-2.3L16.5 21 15 14.3"/>'),
    scholarship: svgIcon('<path d="M2 10l10-5 10 5-10 5-10-5z"/><path d="M6 12.2v4.6c0 1.4 2.7 2.7 6 2.7s6-1.3 6-2.7v-4.6"/><line x1="21" y1="10.5" x2="21" y2="16.5"/>'),
    users: svgIcon('<circle cx="9" cy="8" r="3.5"/><path d="M3 19.5c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="16.5" cy="9" r="2.5"/><path d="M16.5 14.5c2.5.3 4.5 2 4.5 4.5"/>'),
    briefcase: svgIcon('<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="3" y1="12.5" x2="21" y2="12.5"/>'),
    building: svgIcon('<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><line x1="9" y1="10" x2="9" y2="10.01"/><line x1="15" y1="10" x2="15" y2="10.01"/><line x1="9" y1="14" x2="9" y2="14.01"/><line x1="15" y1="14" x2="15" y2="14.01"/><path d="M10 21v-4h4v4"/>'),
    search: svgIcon('<circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/>'),
    sun: svgIcon('<circle cx="12" cy="12" r="4"/><line x1="12" y1="2.5" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21.5"/><line x1="4.9" y1="4.9" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.1" y2="19.1"/><line x1="2.5" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21.5" y2="12"/><line x1="4.9" y1="19.1" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.1" y2="4.9"/>'),
    moon: svgIcon('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>'),
    download: svgIcon('<path d="M12 3v12"/><polyline points="7 11 12 16 17 11"/><path d="M4 19.5h16"/>'),
    upload: svgIcon('<path d="M12 16V4"/><polyline points="7 9 12 4 17 9"/><path d="M4 19.5h16"/>'),
    plus: svgIcon('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'),
    close: svgIcon('<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>'),
    chevronLeft: svgIcon('<polyline points="15 18 9 12 15 6"/>'),
    chevronRight: svgIcon('<polyline points="9 18 15 12 9 6"/>'),
    externalLink: svgIcon('<path d="M14 4h6v6"/><line x1="10" y1="14" x2="20" y2="4"/><path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/>'),
    check: svgIcon('<polyline points="5 12.5 10 17.5 19 6.5"/>'),
    clock: svgIcon('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>'),
    warning: svgIcon('<path d="M10.3 3.9L2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9.5" x2="12" y2="13.5"/><circle cx="12" cy="17" r="0.8" fill="currentColor" stroke="none"/>'),
    shield: svgIcon('<path d="M12 2.5l8 3.2v5.8c0 5-3.4 9.1-8 10.5-4.6-1.4-8-5.5-8-10.5V5.7l8-3.2z"/><polyline points="9 12 11.2 14.2 15.5 9.8"/>'),
    sliders: svgIcon('<line x1="4" y1="7" x2="20" y2="7"/><circle cx="9" cy="7" r="2" fill="var(--bg-surface, #fff)"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2" fill="var(--bg-surface, #fff)"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="11" cy="17" r="2" fill="var(--bg-surface, #fff)"/>'),
    sparkles: svgIcon('<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15z"/>'),
    fileText: svgIcon('<path d="M14 2.5H6.5A2.5 2.5 0 0 0 4 5v14a2.5 2.5 0 0 0 2.5 2.5h11A2.5 2.5 0 0 0 20 19V8.5L14 2.5z"/><polyline points="14 2.5 14 8.5 20 8.5"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13.5" y2="17"/>'),
    filter: svgIcon('<polygon points="3 4.5 21 4.5 14 12.8 14 18.5 10 20.5 10 12.8 3 4.5"/>'),
    grid: svgIcon('<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>'),
    list: svgIcon('<line x1="8" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="20" y2="12"/><line x1="8" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4.5" cy="18" r="1" fill="currentColor" stroke="none"/>'),
    sidebarToggle: svgIcon('<rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="9" y1="4" x2="9" y2="20"/>'),
    menu: svgIcon('<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/>'),
    spreadsheet: svgIcon('<rect x="3" y="4" width="18" height="16" rx="2.5"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><line x1="9" y1="9.5" x2="9" y2="20"/><line x1="3" y1="14.5" x2="21" y2="14.5"/>'),
    trash: svgIcon('<polyline points="3.5 6 20.5 6"/><path d="M8.5 6V4a1.5 1.5 0 0 1 1.5-1.5h4A1.5 1.5 0 0 1 15.5 4v2"/><path d="M6 6l1 13.5A2 2 0 0 0 9 21h6a2 2 0 0 0 2-1.5L18 6"/>'),
    edit: svgIcon('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>'),
    target: svgIcon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>'),
    compass: svgIcon('<circle cx="12" cy="12" r="9.5"/><polygon points="15.8 8.2 13.6 13.6 8.2 15.8 10.4 10.4 15.8 8.2"/>'),
    cloud: svgIcon('<path d="M17.5 19H7a5 5 0 0 1-.5-9.98A6 6 0 0 1 18.2 7.5 4.5 4.5 0 0 1 17.5 19z"/>')
  };

  /* ------------------------------------------------------------------------
     3. Module View Registry
     ------------------------------------------------------------------------ */
  global.RC_VIEWS = global.RC_VIEWS || {};

  /* ------------------------------------------------------------------------
     4. Store Adapter Helpers (Resilient to parallel Wave-1 RC_STORE APIs)
     ------------------------------------------------------------------------ */
  var STORAGE_KEY = 'restu_compass_state_v1';

  var DEFAULT_STATE = {
    theme: 'light',
    activeView: 'dashboard',
    globalTrackFilter: 'ALL',
    itemStatuses: {},
    timeboxBlocks: [],
    documentVault: {},
    customNotes: {},
    certStudyHours: {}
  };

  function getStore() {
    return global.RC_STORE || null;
  }

  function getState() {
    var s = getStore();
    if (s) {
      if (typeof s.getState === 'function') return s.getState();
      if (s.state && typeof s.state === 'object') return s.state;
      if (typeof s.activeView === 'string') return s;
    }
    try {
      if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.vaultGetItem === 'function') {
        var raw = global.RC_CRYPTO_VAULT.vaultGetItem(STORAGE_KEY);
        if (raw) {
          return Object.assign({}, DEFAULT_STATE, RC_SAFE_JSON.safeJsonParse(raw));
        }
      }
    } catch (_) {}
    return Object.assign({}, DEFAULT_STATE);
  }

  function fallbackPersist(nextState) {
    try {
      if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.vaultSetItem === 'function') {
        global.RC_CRYPTO_VAULT.vaultSetItem(STORAGE_KEY, JSON.stringify(nextState));
      }
    } catch (_) {}
  }

  function storeCall(methodNames, fallbackFn) {
    var s = getStore();
    if (s) {
      for (var i = 0; i < methodNames.length; i++) {
        var name = methodNames[i];
        if (typeof s[name] === 'function') {
          return { store: s, fn: s[name].bind(s) };
        }
      }
    }
    return { store: s, fn: fallbackFn };
  }

  function setStoreTheme(nextTheme) {
    var call = storeCall(['setTheme'], function (t) {
      var st = getState();
      st.theme = t;
      fallbackPersist(st);
    });
    call.fn(nextTheme);
  }

  function setStoreActiveView(viewKey) {
    var call = storeCall(['setActiveView'], function (v) {
      var st = getState();
      st.activeView = v;
      fallbackPersist(st);
    });
    call.fn(viewKey);
  }

  function setStoreTrackFilter(trackKey) {
    var call = storeCall(['setGlobalTrackFilter', 'setTrackFilter', 'setFilter'], function (t) {
      var st = getState();
      st.globalTrackFilter = t;
      fallbackPersist(st);
    });
    call.fn(trackKey);
  }

  function setStoreItemStatus(id, status) {
    var call = storeCall(['setItemStatus', 'setStatus'], function (itemId, val) {
      var st = getState();
      st.itemStatuses = st.itemStatuses || {};
      st.itemStatuses[itemId] = val;
      fallbackPersist(st);
    });
    call.fn(id, status);
  }

  function setStoreCustomNote(id, text) {
    var call = storeCall(['setCustomNote', 'setNote'], function (itemId, val) {
      var st = getState();
      st.customNotes = st.customNotes || {};
      st.customNotes[itemId] = val;
      fallbackPersist(st);
    });
    call.fn(id, text);
  }

  function getStoreStudyHours(id) {
    var st = getState();
    var map = st.certStudyHours || st.studyHours || {};
    var val = Number(map[id]);
    return Number.isFinite(val) && val >= 0 ? val : 0;
  }

  function setStoreStudyHours(id, hours) {
    var clamped = Math.max(0, Math.round(Number(hours) * 10) / 10);
    var call = storeCall(['setCertStudyHours', 'setStudyHours', 'updateStudyHours'], function (itemId, h) {
      var st = getState();
      st.certStudyHours = st.certStudyHours || {};
      st.certStudyHours[itemId] = h;
      fallbackPersist(st);
    });
    call.fn(id, clamped);
  }

  function addStoreTimeboxBlock(block) {
    var call = storeCall(['addTimeboxBlock'], function (b) {
      var st = getState();
      st.timeboxBlocks = Array.isArray(st.timeboxBlocks) ? st.timeboxBlocks.slice() : [];
      st.timeboxBlocks.push(b);
      fallbackPersist(st);
    });
    return call.fn(block);
  }

  function getData() {
    return global.RC_DATA || {};
  }

  /* ------------------------------------------------------------------------
     5. Navigation Configuration (3 Sections, 9 Modules)
     ------------------------------------------------------------------------ */
  var NAV_SECTIONS = [
    {
      title: 'Overview',
      items: [
        { key: 'dashboard', label: 'Main Dashboard', short: 'Dashboard', icon: 'dashboard', countKey: null },
        { key: 'calendar', label: 'Calendar & Timebox', short: 'Calendar', icon: 'calendar', countKey: 'calendarEvents' },
        { key: 'gantt', label: 'Gantt & Roadmap', short: 'Roadmap', icon: 'gantt', countKey: 'ganttItems' }
      ]
    },
    {
      title: 'Portfolio Builders',
      items: [
        { key: 'competitions', label: 'Competitions', short: 'Lomba', icon: 'trophy', countKey: 'competitions' },
        { key: 'certifications', label: 'Certifications', short: 'Sertifikasi', icon: 'award', countKey: 'certifications' },
        { key: 'scholarships', label: 'Scholarships', short: 'Beasiswa', icon: 'scholarship', countKey: 'scholarships' },
        { key: 'organizations', label: 'Organizations', short: 'Organisasi', icon: 'users', countKey: 'organizations' }
      ]
    },
    {
      title: 'Career Conversion',
      items: [
        { key: 'internships', label: 'Internships', short: 'Magang', icon: 'briefcase', countKey: 'internships' },
        { key: 'recruitment', label: 'Recruitment', short: 'Rekrutmen', icon: 'building', countKey: 'recruitmentInstitutions' }
      ]
    }
  ];

  var VIEW_META = {};
  NAV_SECTIONS.forEach(function (sec) {
    sec.items.forEach(function (item) {
      VIEW_META[item.key] = {
        key: item.key,
        label: item.label,
        short: item.short,
        icon: item.icon,
        section: sec.title,
        countKey: item.countKey
      };
    });
  });

  var TRACK_OPTIONS = [
    { key: 'ALL', short: 'All Tracks', label: 'Semua Jalur', sub: 'Semua 127 aset karier', dot: 'var(--accent-primary)' },
    { key: 'TRACK_1', short: 'Track 1: CPNS', label: 'Jalur 1: CPNS', sub: 'Kemenkeu, BPK, BPKP', dot: '#248A3D' },
    { key: 'TRACK_2', short: 'Track 2: KSSK', label: 'Jalur 2: KSSK', sub: 'PCPM BI, PCAM OJK, LPS', dot: '#5856D6' },
    { key: 'TRACK_3', short: 'Track 3: ODP', label: 'Jalur 3: ODP BUMN', sub: 'BMRI, BRI, BNI, BTN, BSI', dot: '#007AFF' },
    { key: 'TRACK_4', short: 'Track 4: SWF/IDX', label: 'Jalur 4: SWF & IDX', sub: 'Danantara, BEI/IDX, Danareksa', dot: '#FF9500' }
  ];

  /* ------------------------------------------------------------------------
     6. Core Utilities & Formatting
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatIDR(n) {
    var num = Number(n);
    if (!Number.isFinite(num)) return '-';
    var sign = num < 0 ? '-' : '';
    var absVal = Math.round(Math.abs(num));
    return sign + 'Rp' + new Intl.NumberFormat('id-ID').format(absVal);
  }

  function formatCompactIDR(n) {
    var num = Number(n);
    if (!Number.isFinite(num)) return '-';
    var sign = num < 0 ? '-' : '';
    var absVal = Math.abs(num);
    if (absVal >= 1e9) {
      var m = (absVal / 1e9).toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return sign + 'Rp' + m + ' M';
    }
    if (absVal >= 1e6) {
      var jt = (absVal / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',');
      return sign + 'Rp' + jt + ' jt';
    }
    if (absVal >= 1e3) {
      var rb = Math.round(absVal / 1e3);
      return sign + 'Rp' + new Intl.NumberFormat('id-ID').format(rb) + ' rb';
    }
    return formatIDR(num);
  }

  function normalizeTrackCode(t) {
    if (!t) return '';
    var up = String(t).trim().toUpperCase();
    if (up === 'ALL') return 'ALL';
    if (up.indexOf('TRACK_1') !== -1 || up.indexOf('TRACK 1') !== -1 || up === '1' || up === 'CPNS') return 'TRACK_1';
    if (up.indexOf('TRACK_2') !== -1 || up.indexOf('TRACK 2') !== -1 || up === '2' || up === 'KSSK') return 'TRACK_2';
    if (up.indexOf('TRACK_3') !== -1 || up.indexOf('TRACK 3') !== -1 || up === '3' || up.indexOf('ODP') !== -1) return 'TRACK_3';
    if (up.indexOf('TRACK_4') !== -1 || up.indexOf('TRACK 4') !== -1 || up === '4' || up.indexOf('SWF') !== -1 || up.indexOf('IDX') !== -1 || up.indexOf('DANANTARA') !== -1) return 'TRACK_4';
    return up;
  }

  function trackLabel(t) {
    var code = normalizeTrackCode(t);
    if (code === 'TRACK_1') return 'Jalur 1: CPNS';
    if (code === 'TRACK_2') return 'Jalur 2: KSSK';
    if (code === 'TRACK_3') return 'Jalur 3: ODP BUMN';
    if (code === 'TRACK_4') return 'Jalur 4: SWF & IDX';
    if (code === 'ALL') return 'Semua Jalur';
    return String(t || '-');
  }

  function matchesGlobalTrack(tracksArr, filterTrack) {
    var target = normalizeTrackCode(filterTrack);
    if (!target || target === 'ALL') return true;
    if (!tracksArr) return false;
    if (Array.isArray(tracksArr)) {
      for (var i = 0; i < tracksArr.length; i++) {
        if (normalizeTrackCode(tracksArr[i]) === target) return true;
      }
      return false;
    }
    var raw = String(tracksArr).toUpperCase();
    if (raw.indexOf(target) !== -1) return true;
    var num = target.replace('TRACK_', '');
    if (raw.indexOf('TRACK ' + num) !== -1 || raw.indexOf('JALUR ' + num) !== -1) return true;
    return normalizeTrackCode(raw) === target;
  }

  function trackPillClass(trackCode) {
    var c = normalizeTrackCode(trackCode);
    if (c === 'TRACK_1') return 'pill-green';
    if (c === 'TRACK_2') return 'pill-indigo';
    if (c === 'TRACK_3') return 'pill-blue';
    if (c === 'TRACK_4') return 'pill-orange';
    return '';
  }

  function trackBadgeHtml(tracks) {
    if (!tracks || (Array.isArray(tracks) && tracks.length === 0)) {
      return '<span class="apple-pill">Umum</span>';
    }
    var list = Array.isArray(tracks) ? tracks : [tracks];
    return list.map(function (t) {
      var code = normalizeTrackCode(t);
      return '<span class="apple-pill ' + trackPillClass(code) + '">' + escapeHtml(trackLabel(code)) + '</span>';
    }).join(' ');
  }

  function categoryMeta(cat) {
    var raw = String(cat || '').trim().toLowerCase();
    if (raw === 'lomba' || raw === 'competition' || raw === 'competitions') {
      return { label: 'Lomba', cls: 'cat-lomba', pill: 'pill-orange', color: 'var(--apple-orange)' };
    }
    if (raw === 'sertifikasi' || raw === 'certification' || raw === 'certifications' || raw === 'bahasa') {
      return { label: 'Sertifikasi', cls: 'cat-sertifikasi', pill: 'pill-blue', color: 'var(--apple-blue)' };
    }
    if (raw === 'beasiswa' || raw === 'scholarship' || raw === 'scholarships') {
      return { label: 'Beasiswa', cls: 'cat-beasiswa', pill: 'pill-pink', color: 'var(--apple-pink)' };
    }
    if (raw === 'organisasi' || raw === 'organization' || raw === 'organizations' || raw === 'volunteer') {
      return { label: 'Organisasi', cls: 'cat-organisasi', pill: 'pill-purple', color: 'var(--apple-purple)' };
    }
    if (raw === 'magang' || raw === 'internship' || raw === 'internships') {
      return { label: 'Magang', cls: 'cat-magang', pill: 'pill-teal', color: 'var(--apple-teal)' };
    }
    if (raw === 'rekrutmen' || raw === 'recruitment' || raw === 'fasttrack') {
      return { label: 'Rekrutmen', cls: 'cat-rekrutmen', pill: 'pill-indigo', color: 'var(--apple-indigo)' };
    }
    if (raw === 'skripsi' || raw === 'akademik') {
      return { label: 'Skripsi', cls: 'cat-skripsi', pill: 'pill-green', color: 'var(--accent-primary)' };
    }
    if (raw === 'kuliah') {
      return { label: 'Kuliah', cls: 'cat-kuliah', pill: '', color: 'var(--label-secondary)' };
    }
    if (raw === 'kebugaran') {
      return { label: 'Kebugaran', cls: 'cat-kebugaran', pill: 'pill-green', color: 'var(--apple-green)' };
    }
    return { label: cat ? String(cat) : 'Agenda', cls: 'cat-skripsi', pill: 'pill-green', color: 'var(--accent-primary)' };
  }

  function getCollectionCount(countKey) {
    var data = getData();
    if (!countKey) return null;
    if (countKey === 'recruitmentInstitutions') {
      var rec = data.recruitmentInstitutions || data.recruitment || [];
      return Array.isArray(rec) ? rec.length : null;
    }
    if (countKey === 'calendarEvents') {
      var cal = Array.isArray(data.calendarEvents) ? data.calendarEvents : (Array.isArray(data.calendar) ? data.calendar : []);
      var customList = [];
      var delMap = (global.RC_CAL_DB && typeof global.RC_CAL_DB.getDeletedEventMap === 'function')
        ? global.RC_CAL_DB.getDeletedEventMap()
        : {};
      try {
        if (global.RC_CAL_DB && typeof global.RC_CAL_DB.getCustomEvents === 'function') {
          customList = global.RC_CAL_DB.getCustomEvents();
        } else if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.vaultGetJson === 'function') {
          var parsedEv = global.RC_CRYPTO_VAULT.vaultGetJson('rc_custom_calendar_events_v1', []);
          if (Array.isArray(parsedEv)) customList = parsedEv.filter(function (x) { return x && !x.deleted_at; });
        }
      } catch (_) {}
      var seenIds = new Set();
      customList.forEach(function (e) { if (e && e.id) seenIds.add(e.id); });
      var baseUniq = cal.filter(function (e) { return e && e.id && !seenIds.has(e.id) && !delMap[e.id]; }).length;
      return baseUniq + customList.length;
    }
    if (countKey === 'ganttItems') {
      var g = data.ganttItems || data.gantt || [];
      return Array.isArray(g) ? g.length : null;
    }
    var arr = data[countKey];
    return Array.isArray(arr) ? arr.length : null;
  }

  /* ------------------------------------------------------------------------
     7. Toast Notification Engine
     ------------------------------------------------------------------------ */
  function showToast(message, type) {
    var container = document.getElementById('toast-container');
    if (!container) return;

    var iconHtml = global.RC_ICONS.check;
    var iconColor = 'var(--accent-primary)';
    if (type === 'warning') {
      iconHtml = global.RC_ICONS.warning;
      iconColor = 'var(--apple-orange)';
    } else if (type === 'error' || type === 'danger') {
      iconHtml = global.RC_ICONS.warning;
      iconColor = 'var(--apple-red)';
    } else if (type === 'info') {
      iconHtml = global.RC_ICONS.sparkles;
      iconColor = 'var(--apple-blue)';
    }

    var toast = document.createElement('div');
    toast.className = 'rc-toast';
    RC_SAFE_DOM.setSafeHtml(toast, '<span style="display:inline-flex;color:' + iconColor + ';flex-shrink:0;">' + iconHtml + '</span>' +
      '<span>' + escapeHtml(message) + '</span>');

    // Liquid Glass Stack (Max 3 Simultaneous)
    var existing = container.querySelectorAll('.rc-toast:not(.is-leaving)');
    for (var ti = 0; ti < existing.length; ti++) {
      if (ti <= existing.length - 3) {
        if (existing[ti].parentNode) existing[ti].parentNode.removeChild(existing[ti]);
      } else {
        existing[ti].classList.add('rc-toast-stacked');
      }
    }
    container.appendChild(toast);

    setTimeout(function () {
      if (!toast.parentNode) return;
      toast.classList.add('is-leaving');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 240);
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     8. Apple Sliding Segmented Control Engine
     ------------------------------------------------------------------------ */
  function positionSegmentedThumb(segEl) {
    if (!segEl) return;
    if (global.RC_MOTION && typeof global.RC_MOTION.moveLiquidThumb === 'function') {
      global.RC_MOTION.moveLiquidThumb(segEl, null, { immediate: false });
      return;
    }
    var thumb = segEl.querySelector('.rc-segmented-thumb');
    if (!thumb) {
      thumb = document.createElement('span');
      thumb.className = 'rc-segmented-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      segEl.insertBefore(thumb, segEl.firstChild);
    }
    var activeBtn = segEl.querySelector('.rc-segmented-btn.active') ||
      segEl.querySelector('.rc-segmented-btn[aria-selected="true"]') ||
      segEl.querySelector('.rc-segmented-btn');
    if (!activeBtn) {
      thumb.style.width = '0px';
      return;
    }
    var left = activeBtn.offsetLeft;
    var top = activeBtn.offsetTop;
    var width = activeBtn.offsetWidth;
    var height = activeBtn.offsetHeight;
    if (width === 0) {
      requestAnimationFrame(function () {
        positionSegmentedThumb(segEl);
      });
      return;
    }
    thumb.style.top = '0px';
    thumb.style.bottom = 'auto';
    thumb.style.width = width + 'px';
    thumb.style.height = height + 'px';
    thumb.style.transform = 'translate3d(' + left + 'px, ' + top + 'px, 0)';
  }

  function initSegmentedControl(segEl) {
    var targets = segEl ? [segEl] : Array.prototype.slice.call(document.querySelectorAll('.rc-segmented'));
    targets.forEach(function (el) {
      positionSegmentedThumb(el);
      if (!el.dataset.rcSegBound) {
        el.dataset.rcSegBound = '1';
        el.addEventListener('click', function (ev) {
          var btn = ev.target && ev.target.closest ? ev.target.closest('.rc-segmented-btn') : null;
          if (!btn || !el.contains(btn)) return;
          var btns = el.querySelectorAll('.rc-segmented-btn');
          for (var i = 0; i < btns.length; i++) {
            btns[i].classList.remove('active');
            btns[i].setAttribute('aria-selected', 'false');
          }
          btn.classList.add('active');
          btn.setAttribute('aria-selected', 'true');
          positionSegmentedThumb(el);
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     9. Navigation & App Shell Rendering
     ------------------------------------------------------------------------ */
  var _activeCleanup = null;
  var _isInternalNav = false;
  var _insideThemeToggle = false;
  var _sidebarCollapsed = true;

  function applyThemeToDOM(theme) {
    var t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    if (global.RC_VIEWPORT && typeof global.RC_VIEWPORT.syncThemeColor === 'function') {
      global.RC_VIEWPORT.syncThemeColor(t);
    }
    return t;
  }

  function syncPillMeta(st) {
    var s = st || (global.RC_SYNC && global.RC_SYNC.getStatus ? global.RC_SYNC.getStatus() : { state: 'local', queuedCount: 0 });
    var state = s.state || 'local';
    var q = Number(s.queuedCount) || 0;
    var label = 'Lokal';
    if (state === 'synced') label = 'Tersinkron';
    else if (state === 'syncing') label = 'Menyimpan...';
    else if (state === 'offline') label = q > 0 ? 'Offline (' + q + ')' : 'Offline';
    else if (state === 'needs_pairing') label = 'Lokal';
    else if (state === 'needs_passphrase' || state === 'locked') label = 'Vault Terkunci';
    else if (state === 'error') label = 'Sync Error';
    return { state: state, label: label };
  }

  function renderSyncPillHtml(id) {
    var m = syncPillMeta();
    return (
      '<button type="button" id="' + id + '" class="rc-sync-pill is-' + escapeHtml(m.state) + '" title="Cloud Sync & Perangkat">' +
      '  <span class="rc-sync-dot" aria-hidden="true"></span>' +
      '  <span class="rc-sync-label">' + escapeHtml(m.label) + '</span>' +
      '</button>'
    );
  }

  function updateSyncPillsUI(st) {
    var m = syncPillMeta(st);
    ['rc-sync-pill', 'rc-mobile-sync-pill'].forEach(function (id) {
      var btn = document.getElementById(id);
      if (!btn) return;
      btn.className = 'rc-sync-pill is-' + m.state;
      var lbl = btn.querySelector('.rc-sync-label');
      if (lbl) lbl.textContent = m.label;
    });
  }

  function renderSidebar() {
    var el = document.getElementById('sidebar');
    if (!el) return;
    var shellEl = document.getElementById('app-shell');
    if (shellEl) shellEl.classList.toggle('sidebar-collapsed', _sidebarCollapsed);
    var st = getState();
    var activeView = st.activeView || 'dashboard';
    var activeTrack = normalizeTrackCode(st.globalTrackFilter || 'ALL') || 'ALL';
    var isDark = st.theme === 'dark';
    var countsSig = [];
    NAV_SECTIONS.forEach(function (sec) {
      sec.items.forEach(function (it) {
        countsSig.push(getCollectionCount(it.countKey));
      });
    });
    var sig = activeTrack + '|' + (_sidebarCollapsed ? '1' : '0') + '|' + countsSig.join(',');

    // Preserve .rc-nav-active-lens in place across navigation clicks so sliding spring never drops frames
    if (el.dataset && el.dataset.rcSbSig === sig && el.querySelector('.rc-nav-item[data-nav-view]')) {
      el.querySelectorAll('[data-nav-view].rc-nav-item').forEach(function (navBtn) {
        var isAct = navBtn.getAttribute('data-nav-view') === activeView;
        navBtn.classList.toggle('active', isAct);
        navBtn.setAttribute('aria-current', isAct ? 'page' : 'false');
      });
      var inPlaceThemeBtn = document.getElementById('rc-theme-toggle-btn');
      if (inPlaceThemeBtn) {
        RC_SAFE_DOM.setSafeHtml(inPlaceThemeBtn, (isDark ? global.RC_ICONS.sun : global.RC_ICONS.moon) +
          '<span class="rc-hide-collapsed">' + (isDark ? 'Light Mode' : 'Dark Mode') + '</span>');
      }
      if (global.RC_MOTION && typeof global.RC_MOTION.syncNavLens === 'function') {
        global.RC_MOTION.syncNavLens(el, { immediate: false });
      }
      return;
    }
    if (el.dataset) el.dataset.rcSbSig = sig;

    var trackSelectHtml = TRACK_OPTIONS.map(function (t) {
      return '<option value="' + t.key + '"' + (activeTrack === t.key ? ' selected' : '') + '>' + escapeHtml(t.short) + '</option>';
    }).join('');

    var activeTrackObj = TRACK_OPTIONS.filter(function (t) { return t.key === activeTrack; })[0] || TRACK_OPTIONS[0];

    var navHtml = NAV_SECTIONS.map(function (sec) {
      var itemsHtml = sec.items.map(function (item) {
        var count = getCollectionCount(item.countKey);
        var isActive = activeView === item.key;
        return (
          '<button type="button" class="rc-nav-item' + (isActive ? ' active' : '') + '" ' +
          'data-nav-view="' + item.key + '" title="' + escapeHtml(item.label) + '" ' +
          'aria-current="' + (isActive ? 'page' : 'false') + '">' +
          '<span class="rc-nav-item-left">' +
          '<span class="rc-nav-icon">' + (global.RC_ICONS[item.icon] || '') + '</span>' +
          '<span class="rc-nav-label rc-hide-collapsed">' + escapeHtml(item.label) + '</span>' +
          '</span>' +
          (count !== null && count > 0
            ? '<span class="rc-nav-badge rc-hide-collapsed">' + count + '</span>'
            : '') +
          '</button>'
        );
      }).join('');

      return (
        '<div>' +
        '<div class="rc-nav-section-label rc-hide-collapsed">' + escapeHtml(sec.title) + '</div>' +
        '<div class="rc-nav-list">' + itemsHtml + '</div>' +
        '</div>'
      );
    }).join('');

    RC_SAFE_DOM.setSafeHtml(el, [
      '<div class="rc-sidebar-inner">',
      '  <div class="rc-brand-row">',
      '    <div class="rc-brand-identity" style="cursor:pointer;" data-nav-view="dashboard">',
      '      <span class="rc-brand-logo">' + global.RC_LOGO_SVG + '</span>',
      '      <div class="rc-brand-titles rc-hide-collapsed">',
      '        <div class="rc-brand-name">RESTU COMPASS</div>',
      '      </div>',
      '    </div>',
      '    <button type="button" class="apple-btn apple-btn-ghost apple-btn-icon" id="rc-sidebar-collapse-btn" title="' + (_sidebarCollapsed ? 'Lebarkan Sidebar' : 'Ciutkan Sidebar') + '" aria-label="Toggle Sidebar" aria-expanded="' + (!_sidebarCollapsed ? 'true' : 'false') + '">',
      '      ' + global.RC_ICONS.sidebarToggle,
      '    </button>',
      '  </div>',
      '  <div class="rc-profile-card rc-hide-collapsed">',
      '    <img class="rc-avatar-photo" src="' + getAvatarUri() + '" alt="' + escapeHtml((getData().profile && getData().profile.name) || 'Akun Pribadi') + '" />',
      '    <div class="rc-profile-text">',
      '      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
      '        <div class="rc-profile-name">' + escapeHtml((getData().profile && getData().profile.name) || 'Akun Pribadi') + '</div>',
      '        ' + renderSyncPillHtml('rc-sync-pill'),
      '      </div>',
      '      <div class="rc-profile-meta tabular-nums">' + escapeHtml((getData().profile && getData().profile.program) || 'Akuntansi • Career Roadmap') + '</div>',
      '    </div>',
      '  </div>',
      '  <button type="button" class="rc-spotlight-btn" id="rc-sidebar-spotlight-btn" title="Spotlight Search (Cmd/Ctrl + K)">',
      '    <span class="rc-spotlight-btn-left">' + global.RC_ICONS.search + '<span class="rc-hide-collapsed">Search…</span></span>',
      '    <span class="rc-kbd rc-hide-collapsed">⌘K</span>',
      '  </button>',
      '  <div class="rc-sidebar-track-box rc-hide-collapsed">',
      '    <div class="rc-sidebar-track-head">',
      '      <span>Jalur Karier</span>',
      '      <span class="rc-track-dot" style="background:' + activeTrackObj.dot + ';"></span>',
      '    </div>',
      '    <select id="rc-sidebar-track-select" class="rc-sidebar-track-select" aria-label="Filter Jalur Karier">',
      '      ' + trackSelectHtml,
      '    </select>',
      '  </div>',
      '  <nav class="rc-nav-scroll" aria-label="Modul Navigasi">' + navHtml + '</nav>',
      '  <div class="rc-sidebar-footer">',
      '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-sidebar-quickbox-btn" style="width:100%;">',
      '      ' + global.RC_ICONS.plus + '<span class="rc-hide-collapsed">Quick Timebox</span>',
      '    </button>',
      '    <button type="button" class="rc-sidebar-util-btn rc-sidebar-auto-btn" id="rc-sidebar-auto-cal-btn" title="Add Calendar Automatic (.xlsx)" style="width:100%;">',
      '      ' + global.RC_ICONS.spreadsheet + '<span class="rc-hide-collapsed">Add Calendar Auto</span>',
      '    </button>',
      '    <button type="button" class="rc-sidebar-util-btn" id="rc-theme-toggle-btn" title="Ubah Mode Terang / Gelap" style="width:100%;">',
      '      ' + (isDark ? global.RC_ICONS.sun : global.RC_ICONS.moon),
      '      <span class="rc-hide-collapsed">' + (isDark ? 'Light Mode' : 'Dark Mode') + '</span>',
      '    </button>',
      '  </div>',
      '</div>'
    ].join('\n'));

    el.querySelectorAll('[data-nav-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-nav-view'), { interactive: true });
      });
    });

    if (global.RC_MOTION && typeof global.RC_MOTION.syncNavLens === 'function') {
      global.RC_MOTION.syncNavLens(el, { immediate: false });
    }

    var collapseBtn = document.getElementById('rc-sidebar-collapse-btn');
    if (collapseBtn) {
      collapseBtn.addEventListener('click', function () {
        _sidebarCollapsed = !_sidebarCollapsed;
        var shell = document.getElementById('app-shell');
        if (shell) shell.classList.toggle('sidebar-collapsed', _sidebarCollapsed);
        collapseBtn.setAttribute('aria-expanded', !_sidebarCollapsed ? 'true' : 'false');
        collapseBtn.setAttribute('title', _sidebarCollapsed ? 'Lebarkan Sidebar' : 'Ciutkan Sidebar');
        setTimeout(function () {
          try { global.dispatchEvent(new Event('resize')); } catch (_) {}
        }, 300);
      });
    }

    var spotBtn = document.getElementById('rc-sidebar-spotlight-btn');
    if (spotBtn) spotBtn.addEventListener('click', function () { openSpotlight(); });

    var trackSel = document.getElementById('rc-sidebar-track-select');
    if (trackSel) {
      trackSel.addEventListener('change', function () {
        var nextTrack = trackSel.value || 'ALL';
        setStoreTrackFilter(nextTrack);
        renderSidebar();
        refreshActiveView();
        showToast('Filter Jalur: ' + trackLabel(nextTrack), 'info');
      });
    }

    var qbSideBtn = document.getElementById('rc-sidebar-quickbox-btn');
    if (qbSideBtn) qbSideBtn.addEventListener('click', function () { openQuickTimeboxModal(); });

    var themeBtn = document.getElementById('rc-theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', function () {
        var cur = getState().theme === 'dark' ? 'light' : 'dark';
        var applyThemeChange = function () {
          _insideThemeToggle = true;
          try {
            setStoreTheme(cur);
            applyThemeToDOM(cur);
            renderSidebar();
            refreshActiveView();
          } finally {
            _insideThemeToggle = false;
          }
          showToast(cur === 'dark' ? 'Dark Mode aktif' : 'Light Mode aktif', 'info');
        };
        if (global.RC_MOTION && typeof global.RC_MOTION.toggleThemeSmooth === 'function') {
          global.RC_MOTION.toggleThemeSmooth(applyThemeChange);
        } else {
          applyThemeChange();
        }
      });
    }

    var autoCalBtn = document.getElementById('rc-sidebar-auto-cal-btn');
    if (autoCalBtn) autoCalBtn.addEventListener('click', openAutoCalendarModal);

    var syncPillBtn = document.getElementById('rc-sync-pill');
    if (syncPillBtn) syncPillBtn.addEventListener('click', function () { openCloudSyncModal('koneksi'); });
  }

  function setMobileSheetDepth(isOpen) {
    if (!document || !document.body) return;
    if (global.RC_MOTION && typeof global.RC_MOTION.setSheetDepth === 'function') {
      global.RC_MOTION.setSheetDepth(isOpen);
      return;
    }
    if (isOpen) {
      if (global.RC_VIEWPORT && typeof global.RC_VIEWPORT.lockBodyScroll === 'function') {
        global.RC_VIEWPORT.lockBodyScroll('sheet');
      }
      if (global.innerWidth <= 1023) {
        document.body.classList.add('rc-sheet-depth-active');
      }
    } else {
      var sheetOpen = document.getElementById('mobile-sheet-modal')?.classList.contains('open');
      var inspOpen = document.getElementById('inspector-drawer')?.classList.contains('open');
      var qbOpen = document.getElementById('quickbox-modal')?.classList.contains('open');
      var syncOpen = document.getElementById('sync-modal')?.classList.contains('open');
      var spotOpen = document.getElementById('spotlight-modal')?.classList.contains('open');
      if (!sheetOpen && !inspOpen && !qbOpen && !syncOpen && !spotOpen) {
        document.body.classList.remove('rc-sheet-depth-active');
        if (global.RC_VIEWPORT && typeof global.RC_VIEWPORT.unlockBodyScroll === 'function') {
          global.RC_VIEWPORT.unlockBodyScroll('sheet');
        }
      }
    }
  }

  function bindBottomSheetSwipe(sheetEl, closeFn) {
    if (!sheetEl) return;
    if (global.RC_MOTION && typeof global.RC_MOTION.attachSwipeDismiss === 'function') {
      var bdMap = {
        'mobile-sheet-modal': 'mobile-sheet-backdrop',
        'spotlight-modal': 'spotlight-backdrop',
        'quickbox-modal': 'quickbox-backdrop',
        'sync-modal': 'sync-backdrop',
        'inspector-drawer': 'inspector-backdrop'
      };
      var backdropEl = document.getElementById(bdMap[sheetEl.id] || '') || null;
      var axis = sheetEl.id === 'inspector-drawer' ? 'auto' : 'y';
      global.RC_MOTION.attachSwipeDismiss(sheetEl, backdropEl, axis, closeFn);
    }
    if (sheetEl.dataset.rcSwipeBound === '1') return;
    sheetEl.dataset.rcSwipeBound = '1';
    var startX = 0;
    var startY = 0;
    var startT = 0;
    var dragging = false;
    var activeY = 0;

    sheetEl.addEventListener('touchstart', function (ev) {
      if (sheetEl.classList.contains('rc-sheet-is-swiping')) return;
      if (global.innerWidth > 767 || !ev.touches || ev.touches.length !== 1) return;
      var t = ev.touches[0];
      var rect = sheetEl.getBoundingClientRect();
      var fromTopZone = (t.clientY - rect.top) <= 110;
      var onGrabber = ev.target && ev.target.closest && ev.target.closest('.rc-sheet-grabber, .rc-inspector-grabber, .rc-inspector-header');
      if (!onGrabber && (!fromTopZone || sheetEl.scrollTop > 4)) return;
      startX = t.clientX;
      startY = t.clientY;
      activeY = 0;
      startT = Date.now();
      dragging = true;
    }, { passive: true });

    sheetEl.addEventListener('touchmove', function (ev) {
      if (sheetEl.classList.contains('rc-sheet-is-swiping')) { dragging = false; return; }
      if (!dragging || !ev.touches || ev.touches.length !== 1) return;
      var t = ev.touches[0];
      var dy = t.clientY - startY;
      var dx = t.clientX - startX;
      if (dy <= 0 || Math.abs(dy) < Math.abs(dx)) {
        if (activeY > 0) {
          activeY = 0;
          sheetEl.style.transform = '';
        }
        return;
      }
      if (dy > 8) {
        activeY = dy;
        sheetEl.style.transition = 'none';
        sheetEl.style.transform = 'translateY(' + Math.round(dy) + 'px)';
      }
    }, { passive: true });

    var finishSwipe = function () {
      if (!dragging) return;
      dragging = false;
      var elapsed = Math.max(1, Date.now() - startT);
      var velocity = activeY / elapsed;
      sheetEl.style.transition = '';
      sheetEl.style.transform = '';
      if (activeY > 84 || (activeY > 38 && velocity > 0.45)) {
        if (typeof closeFn === 'function') closeFn();
      }
      activeY = 0;
    };

    sheetEl.addEventListener('touchend', finishSwipe, { passive: true });
    sheetEl.addEventListener('touchcancel', finishSwipe, { passive: true });
  }

  var _lastMobileTabGeo = null;
  function positionMobileTabThumb(el) {
    if (!el) return;
    var thumb = el.querySelector('.rc-mobile-tab-thumb');
    var activeTab = el.querySelector('.rc-mobile-tab.active');
    if (!thumb || !activeTab) return;
    var width = activeTab.offsetWidth;
    var left = activeTab.offsetLeft;
    if (width === 0) {
      requestAnimationFrame(function () { positionMobileTabThumb(el); });
      return;
    }
    var vpW = global.innerWidth || 0;
    var prev = _lastMobileTabGeo;
    var reduced = global.RC_MOTION && typeof global.RC_MOTION.isReducedMotion === 'function' && global.RC_MOTION.isReducedMotion();
    var canGlide = Boolean(prev && !reduced && prev.vpW === vpW && Math.abs(prev.left - left) > 1);
    _lastMobileTabGeo = { left: left, width: width, vpW: vpW };

    if (!canGlide) {
      thumb.style.transition = 'none';
      thumb.style.width = width + 'px';
      thumb.style.transform = 'translate3d(' + left + 'px, 0, 0)';
      void thumb.offsetWidth;
      thumb.style.transition = '';
      return;
    }

    var sx = Math.max(0.6, Math.min(1.6, prev.width / width));
    thumb.style.transition = 'none';
    thumb.style.width = width + 'px';
    thumb.style.transform = 'translate3d(' + prev.left + 'px, 0, 0) scaleX(' + sx.toFixed(4) + ')';
    void thumb.offsetWidth;
    thumb.classList.add('is-gliding');
    thumb.style.transition = '';
    thumb.style.transform = 'translate3d(' + left + 'px, 0, 0) scaleX(1)';
    setTimeout(function () { thumb.classList.remove('is-gliding'); }, 360);
  }

  function renderMobileTabbar() {
    var el = document.getElementById('mobile-tabbar');
    if (!el) return;
    var activeView = getState().activeView || 'dashboard';
    var dbViews = ['competitions', 'certifications', 'scholarships', 'organizations', 'internships'];
    var isDbActive = dbViews.indexOf(activeView) !== -1;

    var tabs = [
      { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', active: activeView === 'dashboard' },
      { key: 'calendar', label: 'Calendar', icon: 'calendar', active: activeView === 'calendar' },
      { key: 'gantt', label: 'Roadmap', icon: 'gantt', active: activeView === 'gantt' },
      { key: 'databases', label: 'Menu', icon: 'grid', active: isDbActive },
      { key: 'recruitment', label: 'Rekrutmen', icon: 'building', active: activeView === 'recruitment' }
    ];

    RC_SAFE_DOM.setSafeHtml(el, '<span class="rc-mobile-tab-thumb" aria-hidden="true"></span>' + tabs.map(function (t) {
      return (
        '<button type="button" class="rc-mobile-tab' + (t.active ? ' active' : '') + '" data-mob-tab="' + t.key + '">' +
        '<span>' + (global.RC_ICONS[t.icon] || '') + '</span>' +
        '<span>' + escapeHtml(t.label) + '</span>' +
        '</button>'
      );
    }).join(''));

    positionMobileTabThumb(el);

    if (!el.dataset.rcResizeBound) {
      el.dataset.rcResizeBound = '1';
      global.addEventListener('resize', function () {
        positionMobileTabThumb(el);
        document.querySelectorAll('.rc-segmented').forEach(positionSegmentedThumb);
      });
    }

    el.querySelectorAll('[data-mob-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-mob-tab');
        if (key === 'databases') {
          openDatabasesActionSheet();
        } else {
          navigate(key, { interactive: true });
        }
      });
    });
  }

  function closeDatabasesActionSheet() {
    var backdrop = document.getElementById('mobile-sheet-backdrop');
    var modal = document.getElementById('mobile-sheet-modal');
    if (backdrop) backdrop.classList.remove('open');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      modal.style.transform = '';
      modal.style.transition = '';
    }
    setMobileSheetDepth(false);
  }

  function openDatabasesActionSheet() {
    var backdrop = document.getElementById('mobile-sheet-backdrop');
    var modal = document.getElementById('mobile-sheet-modal');
    if (!modal || !backdrop) return;

    var st = getState();
    var isDark = st.theme === 'dark';
    var activeTrack = normalizeTrackCode(st.globalTrackFilter || 'ALL') || 'ALL';
    var trackSelectHtml = TRACK_OPTIONS.map(function (t) {
      return '<option value="' + t.key + '"' + (activeTrack === t.key ? ' selected' : '') + '>' + escapeHtml(t.short) + '</option>';
    }).join('');

    var dbs = [
      { key: 'competitions', label: 'Competitions', sub: '27 Lomba', icon: 'trophy', countKey: 'competitions' },
      { key: 'certifications', label: 'Certifications', sub: '20 Lisensi', icon: 'award', countKey: 'certifications' },
      { key: 'scholarships', label: 'Scholarships', sub: '29 Beasiswa & 6 Playbook', icon: 'scholarship', countKey: 'scholarships' },
      { key: 'organizations', label: 'Organizations', sub: '8 Entitas & Cap 12j', icon: 'users', countKey: 'organizations' },
      { key: 'internships', label: 'Internships', sub: '18 Program & 20 SKS', icon: 'briefcase', countKey: 'internships' }
    ];

    RC_SAFE_DOM.setSafeHtml(modal, [
      '<div class="rc-sheet-grabber"></div>',
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">',
      '  <div class="type-headline">Menu &amp; Databases</div>',
      '  <div style="display:flex;align-items:center;gap:8px;">',
      '    ' + renderSyncPillHtml('rc-mobile-sync-pill'),
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" id="rc-sheet-close-btn" aria-label="Tutup">' + global.RC_ICONS.close + '</button>',
      '  </div>',
      '</div>',
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;">',
      '  <select id="rc-sheet-track-select" class="apple-select" style="flex:1;" aria-label="Filter Jalur Karier">' + trackSelectHtml + '</select>',
      '  <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-sheet-quickbox-btn">' + global.RC_ICONS.plus + '<span>Timebox</span></button>',
      '</div>',
      '<div style="display:flex;flex-direction:column;gap:7px;margin-bottom:12px;">',
      dbs.map(function (db) {
        var count = getCollectionCount(db.countKey);
        var active = st.activeView === db.key;
        return (
          '<button type="button" class="apple-tile" data-sheet-view="' + db.key + '" style="display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;cursor:pointer;padding:10px 12px;' + (active ? 'border-color:var(--accent-primary);background:var(--accent-tint-bg);' : '') + '">' +
          '  <span style="display:flex;align-items:center;gap:10px;min-width:0;">' +
          '    <span style="color:var(--accent-primary);display:inline-flex;">' + global.RC_ICONS[db.icon] + '</span>' +
          '    <span><strong style="display:block;font-size:13.5px;">' + escapeHtml(db.label) + '</strong><span style="font-size:11.5px;color:var(--label-secondary);">' + escapeHtml(db.sub) + '</span></span>' +
          '  </span>' +
          (count !== null ? '<span class="apple-pill pill-green tabular-nums">' + count + '</span>' : '') +
          '</button>'
        );
      }).join(''),
      '</div>',
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">',
      '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-sheet-spotlight-btn">' + global.RC_ICONS.search + '<span>Search</span></button>',
      '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-sheet-theme-btn">' + (isDark ? global.RC_ICONS.sun : global.RC_ICONS.moon) + '<span>' + (isDark ? 'Light Mode' : 'Dark Mode') + '</span></button>',
      '  <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-sheet-auto-cal-btn" style="grid-column:1 / -1;">' + global.RC_ICONS.spreadsheet + '<span>Add Calendar Automatic (.xlsx)</span></button>',
      '</div>'
    ].join('\n'));

    backdrop.classList.add('open');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    setMobileSheetDepth(true);
    bindBottomSheetSwipe(modal, closeDatabasesActionSheet);

    var closeBtn = document.getElementById('rc-sheet-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeDatabasesActionSheet);

    var mobSyncPill = document.getElementById('rc-mobile-sync-pill');
    if (mobSyncPill) mobSyncPill.addEventListener('click', function () { closeDatabasesActionSheet(); openCloudSyncModal('koneksi'); });

    var shTrack = document.getElementById('rc-sheet-track-select');
    if (shTrack) {
      shTrack.addEventListener('change', function () {
        var nextTrack = shTrack.value || 'ALL';
        setStoreTrackFilter(nextTrack);
        renderSidebar();
        refreshActiveView();
        showToast('Filter Jalur: ' + trackLabel(nextTrack), 'info');
      });
    }

    var shQb = document.getElementById('rc-sheet-quickbox-btn');
    if (shQb) shQb.addEventListener('click', function () { closeDatabasesActionSheet(); openQuickTimeboxModal(); });

    modal.querySelectorAll('[data-sheet-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = btn.getAttribute('data-sheet-view');
        closeDatabasesActionSheet();
        navigate(v);
      });
    });

    var spot = document.getElementById('rc-sheet-spotlight-btn');
    if (spot) spot.addEventListener('click', function () { closeDatabasesActionSheet(); openSpotlight(); });

    var thm = document.getElementById('rc-sheet-theme-btn');
    if (thm) thm.addEventListener('click', function () {
      var next = getState().theme === 'dark' ? 'light' : 'dark';
      var applySheetTheme = function () {
        _insideThemeToggle = true;
        try {
          setStoreTheme(next);
          applyThemeToDOM(next);
          closeDatabasesActionSheet();
          renderSidebar();
          refreshActiveView();
        } finally {
          _insideThemeToggle = false;
        }
      };
      if (global.RC_MOTION && typeof global.RC_MOTION.toggleThemeSmooth === 'function') {
        global.RC_MOTION.toggleThemeSmooth(applySheetTheme);
      } else {
        applySheetTheme();
      }
    });

    var autoCalSheet = document.getElementById('rc-sheet-auto-cal-btn');
    if (autoCalSheet) autoCalSheet.addEventListener('click', function () { closeDatabasesActionSheet(); openAutoCalendarModal(); });
  }

  function renderMissingModuleFallback(container, viewKey) {
    var meta = VIEW_META[viewKey] || { label: viewKey, section: 'Modul' };
    RC_SAFE_DOM.setSafeHtml(container, [
      '<div class="apple-card" style="padding:32px;text-align:center;max-width:560px;margin:40px auto;">',
      '  <div style="width:48px;height:48px;margin:0 auto 14px auto;border-radius:14px;background:var(--accent-tint-bg);color:var(--accent-primary);display:flex;align-items:center;justify-content:center;">' + global.RC_ICONS.compass + '</div>',
      '  <h2 class="type-title-2" style="margin-bottom:6px;">' + escapeHtml(meta.label) + '</h2>',
      '  <p class="type-body" style="color:var(--label-secondary);margin:0 0 18px 0;">Modul tampilan <code>window.RC_VIEWS.' + escapeHtml(viewKey) + '</code> belum terpasang atau sedang disiapkan.</p>',
      '  <button type="button" class="apple-btn apple-btn-primary" data-rc-nav="dashboard">Kembali ke Dashboard</button>',
      '</div>'
    ].join(''));
  }

  var _lastRenderedViewKey = null;
  var _insideNavigate = false;

  function renderCurrentView(opts) {
    var container = document.getElementById('view-container');
    if (!container) return;
    var st = getState();
    var viewKey = VIEW_META[st.activeView] ? st.activeView : 'dashboard';
    var prevView = _lastRenderedViewKey;
    _lastRenderedViewKey = viewKey;

    if (typeof _activeCleanup === 'function') {
      try { _activeCleanup(); } catch (_) {}
      _activeCleanup = null;
    }

    global.RC_NAV_CONTEXT = opts || null;

    var doRender = function () {
      var renderer = global.RC_VIEWS && typeof global.RC_VIEWS[viewKey] === 'function'
        ? global.RC_VIEWS[viewKey]
        : null;

      if (renderer) {
        try {
          var cleanup = renderer(container, getStore() || st, opts);
          if (typeof cleanup === 'function') _activeCleanup = cleanup;
        } catch (err) {
          RC_SAFE_DOM.setSafeHtml(container, '<div class="rc-audit-banner rc-audit-danger" style="margin:24px 0;">' +
            '<div><strong>Terjadi kesalahan saat merender modul ' + escapeHtml(viewKey) + '</strong><div style="margin-top:4px;font-family:var(--font-mono);font-size:12px;">' + escapeHtml(err && err.message ? err.message : String(err)) + '</div></div>' +
            '</div>');
        }
      } else {
        renderMissingModuleFallback(container, viewKey);
      }

      if (opts && opts.inspectType && opts.inspectId && global.RC_INSPECTOR) {
        setTimeout(function () {
          global.RC_INSPECTOR.open(opts.inspectType, opts.inspectId, opts.inspectPayload);
        }, 60);
      }
    };

    if (global.RC_MOTION && typeof global.RC_MOTION.transitionView === 'function') {
      global.RC_MOTION.transitionView(prevView, viewKey, doRender, {
        containerEl: container,
        useViewTransition: Boolean(opts && opts.interactive),
        staggerSelector: '.rc-kpi-card, .rc-bento-card, .rc-card-item'
      });
    } else {
      container.classList.remove('rc-view-enter');
      void container.offsetWidth;
      container.classList.add('rc-view-enter');
      doRender();
    }
  }

  function refreshActiveView() {
    renderCurrentView({ preserveScroll: true });
  }

  function navigate(viewKey, opts) {
    var targetKey = VIEW_META[viewKey] ? viewKey : 'dashboard';
    opts = opts || {};

    _insideNavigate = true;
    try {
      if (!opts.skipStore) {
        setStoreActiveView(targetKey);
      }
    } finally {
      _insideNavigate = false;
    }

    if (global.location.hash !== '#' + targetKey) {
      _isInternalNav = true;
      global.location.hash = '#' + targetKey;
      setTimeout(function () { _isInternalNav = false; }, 30);
    }

    var shell = document.getElementById('app-shell');
    if (shell) shell.classList.remove('sidebar-mobile-open');

    renderSidebar();
    renderMobileTabbar();
    renderCurrentView(opts);

    if (!opts.preserveScroll) {
      if (global.RC_VIEWPORT && typeof global.RC_VIEWPORT.scrollToTop === 'function') {
        global.RC_VIEWPORT.scrollToTop(true);
      } else {
        var mw = document.getElementById('main-wrapper');
        if (mw && global.innerWidth >= 1024) mw.scrollTo({ top: 0, behavior: 'smooth' });
        else global.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  /* ------------------------------------------------------------------------
     10. Spotlight Search (Cmd+K / Ctrl+K)
     ------------------------------------------------------------------------ */
  var _spotSelectedIndex = 0;
  var _spotFlatResults = [];

  function buildSpotlightIndex() {
    var data = getData();
    var items = [];

    function pushList(list, groupLabel, viewKey, inspectType, titleFn, subFn, textFn) {
      if (!Array.isArray(list)) return;
      for (var i = 0; i < list.length; i++) {
        var row = list[i];
        if (!row) continue;
        var title = titleFn(row);
        if (!title) continue;
        var id = row.id || row.code || (inspectType + '-' + (row.no || row.rank || (i + 1)));
        items.push({
          group: groupLabel,
          viewKey: viewKey,
          inspectType: inspectType,
          id: id,
          title: title,
          subtitle: subFn(row) || '',
          searchText: (title + ' ' + (subFn(row) || '') + ' ' + (textFn ? textFn(row) : '')).toLowerCase(),
          payload: row
        });
      }
    }

    pushList(data.competitions, 'Competitions (27)', 'competitions', 'competition',
      function (r) { return r.name; },
      function (r) { return (r.organizer || '') + (r.targetSemester ? ' • ' + r.targetSemester : ''); },
      function (r) { return [r.source, r.detailsAndRubric, r.costAndBenefit, (r.tracks || []).join(' ')].join(' '); }
    );

    pushList(data.certifications, 'Certifications (20)', 'certifications', 'certification',
      function (r) { return r.name; },
      function (r) { return (r.issuer || '') + (r.costScheme ? ' • ' + r.costScheme : ''); },
      function (r) { return [r.syllabus, r.targetSemester, (r.tracks || []).join(' ')].join(' '); }
    );

    pushList(data.scholarships, 'Scholarships (29)', 'scholarships', 'scholarship',
      function (r) { return r.name; },
      function (r) { return (r.provider || '') + (r.targetSemester ? ' • ' + r.targetSemester : ''); },
      function (r) { return [r.category, r.benefitSummary, r.antiDoubleRule].join(' '); }
    );

    pushList(data.organizations, 'Organizations (8)', 'organizations', 'organization',
      function (r) { return r.name; },
      function (r) { return (r.scope || '') + (r.targetRoleEscalation ? ' • ' + r.targetRoleEscalation : ''); },
      function (r) { return [r.currentStatus, (r.divisions || []).join(' '), r.swot ? (r.swot.S + ' ' + r.swot.O) : ''].join(' '); }
    );

    pushList(data.internships, 'Internships (18)', 'internships', 'internship',
      function (r) { return r.name; },
      function (r) { return (r.host || '') + (r.sector ? ' • ' + r.sector : ''); },
      function (r) { return [r.targetSemester, r.stipendAndBenefits, r.eligibilityAndFit, (r.tracks || []).join(' ')].join(' '); }
    );

    pushList(data.recruitmentInstitutions || data.recruitment, 'Recruitment (15)', 'recruitment', 'recruitment',
      function (r) { return (r.name || '') + (r.program ? ' · ' + r.program : ''); },
      function (r) { return (r.entryPosition || '') + (r.track ? ' • ' + trackLabel(r.track) : ''); },
      function (r) { return [r.legalBasis, r.stagesSummary, r.coreValues, r.interviewTraps].join(' '); }
    );

    pushList(data.fastTrackUNAIR || data.fastTrack, 'UNAIR Fast-Track (10)', 'recruitment', 'fasttrack',
      function (r) { return r.name || r.program; },
      function (r) { return (r.provider || r.host || 'UNAIR') + (r.targetSemester ? ' • ' + r.targetSemester : ''); },
      function (r) { return [r.requirement, r.benefit, r.status, r.notes].join(' '); }
    );

    pushList(data.calendarEvents || data.calendar, 'Calendar Agenda', 'calendar', 'calendar',
      function (r) { return r.title; },
      function (r) { return (r.date || '') + (r.category ? ' • ' + r.category : '') + (r.source ? ' • ' + r.source : ''); },
      function (r) { return [r.semester, r.auditNote, (r.tracks || []).join(' ')].join(' '); }
    );

    pushList(data.regulationsRegistry || data.regulations, 'Regulations & Reference URLs', 'recruitment', 'regulation',
      function (r) { return r.title || r.name || r.code; },
      function (r) { return r.category || r.track || 'Referensi Hukum & Portal'; },
      function (r) { return [r.summary, r.description, r.url].join(' '); }
    );

    return items;
  }

  function renderSpotlightResults(query) {
    var resultsEl = document.getElementById('rc-spotlight-results');
    if (!resultsEl) return;

    var q = String(query || '').trim().toLowerCase();
    var index = buildSpotlightIndex();
    var matched;

    if (!q) {
      var quickActions = [
        { group: 'Quick Navigation', viewKey: 'dashboard', inspectType: null, id: 'nav-dash', title: 'Main Dashboard · Power BI Analytics', subtitle: '4 KPI Hero, 6+ Grafik, Up Next 30 Hari' },
        { group: 'Quick Navigation', viewKey: 'calendar', inspectType: null, id: 'nav-cal', title: 'Apple Calendar (2027-2030) & Timeboxing', subtitle: '5 Mode Tampilan + Add Calendar Automatic (.xlsx)' },
        { group: 'Quick Navigation', viewKey: 'gantt', inspectType: null, id: 'nav-gantt', title: 'Gantt Chart & 8-Semester Roadmap', subtitle: 'Linimasa Bi-Monthly & Target Trajectory' },
        { group: 'Quick Navigation', viewKey: 'recruitment', inspectType: null, id: 'nav-rec', title: 'Recruitment Command Center (15 Instansi)', subtitle: 'SKD 460+ Simulator, Kompensasi & Document Vault' }
      ];
      matched = quickActions.concat(index.slice(0, 12));
    } else {
      var tokens = q.split(/\s+/).filter(Boolean);
      matched = index.filter(function (entry) {
        for (var i = 0; i < tokens.length; i++) {
          if (entry.searchText.indexOf(tokens[i]) === -1) return false;
        }
        return true;
      }).slice(0, 36);
    }

    _spotFlatResults = matched;
    if (_spotSelectedIndex >= matched.length) _spotSelectedIndex = 0;

    if (matched.length === 0) {
      RC_SAFE_DOM.setSafeHtml(resultsEl, '<div style="padding:28px 16px;text-align:center;color:var(--label-secondary);">' +
        '<div class="type-headline" style="margin-bottom:4px;">Tidak ada hasil untuk "' + escapeHtml(query) + '"</div>' +
        '<div class="type-footnote">Coba kata kunci lain seperti "Danantara", "KBMK", "PSAK 109", "BULPS", atau "KSPM".</div>' +
        '</div>');
      return;
    }

    var groups = {};
    var groupOrder = [];
    matched.forEach(function (item, idx) {
      item._flatIdx = idx;
      if (!groups[item.group]) {
        groups[item.group] = [];
        groupOrder.push(item.group);
      }
      groups[item.group].push(item);
    });

    RC_SAFE_DOM.setSafeHtml(resultsEl, groupOrder.map(function (gName) {
      var rowsHtml = groups[gName].map(function (item) {
        var isSel = item._flatIdx === _spotSelectedIndex;
        return (
          '<button type="button" class="rc-spotlight-item' + (isSel ? ' active' : '') + '" data-spot-idx="' + item._flatIdx + '">' +
          '  <span style="min-width:0;">' +
          '    <span style="display:block;font-size:13.5px;font-weight:600;color:var(--label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(item.title) + '</span>' +
          '    <span style="display:block;font-size:12px;color:var(--label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + escapeHtml(item.subtitle) + '</span>' +
          '  </span>' +
          '  <span class="apple-pill" style="flex-shrink:0;">' + escapeHtml(VIEW_META[item.viewKey] ? VIEW_META[item.viewKey].short : item.viewKey) + '</span>' +
          '</button>'
        );
      }).join('');
      return '<div><div class="rc-spotlight-group-title">' + escapeHtml(gName) + '</div>' + rowsHtml + '</div>';
    }).join(''));

    resultsEl.querySelectorAll('[data-spot-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-spot-idx'));
        activateSpotlightItem(idx);
      });
    });

    if (global.RC_MOTION && typeof global.RC_MOTION.syncSpotlightLens === 'function') {
      global.RC_MOTION.syncSpotlightLens(resultsEl);
    }
  }

  function activateSpotlightItem(idx) {
    var item = _spotFlatResults[idx];
    if (!item) return;
    closeSpotlight();
    navigate(item.viewKey, item.inspectType ? {
      inspectType: item.inspectType,
      inspectId: item.id,
      inspectPayload: item.payload
    } : {});
  }

  function openSpotlight() {
    var backdrop = document.getElementById('spotlight-backdrop');
    var modal = document.getElementById('spotlight-modal');
    if (!backdrop || !modal) return;

    _spotSelectedIndex = 0;
    RC_SAFE_DOM.setSafeHtml(modal, [
      '<div class="rc-spotlight-input-row">',
      '  <span style="color:var(--label-secondary);display:inline-flex;">' + global.RC_ICONS.search + '</span>',
      '  <input type="text" class="rc-spotlight-input" id="rc-spotlight-input" placeholder="Cari lomba, sertifikasi, beasiswa, instansi, regulasi, atau agenda…" autocomplete="off" />',
      '  <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" id="rc-spotlight-esc-btn">ESC</button>',
      '</div>',
      '<div class="rc-spotlight-results" id="rc-spotlight-results"></div>',
      '<div style="padding:8px 16px;border-top:0.5px solid var(--separator);display:flex;justify-content:space-between;font-size:11.5px;color:var(--label-secondary);">',
      '  <span>↑↓ Navigasi • Enter Buka Modul & Inspector</span>',
      '  <span class="tabular-nums">⌘K / Ctrl+K</span>',
      '</div>'
    ].join('\n'));

    backdrop.classList.add('open');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    setMobileSheetDepth(true);
    bindBottomSheetSwipe(modal, closeSpotlight);

    renderSpotlightResults('');

    var input = document.getElementById('rc-spotlight-input');
    var escBtn = document.getElementById('rc-spotlight-esc-btn');
    if (escBtn) escBtn.addEventListener('click', closeSpotlight);

    if (input) {
      setTimeout(function () { input.focus(); }, 30);
      input.addEventListener('input', function () {
        _spotSelectedIndex = 0;
        renderSpotlightResults(input.value);
      });
      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown') {
          ev.preventDefault();
          if (_spotFlatResults.length > 0) {
            _spotSelectedIndex = (_spotSelectedIndex + 1) % _spotFlatResults.length;
            renderSpotlightResults(input.value);
            var activeEl = modal.querySelector('.rc-spotlight-item.active');
            if (activeEl && activeEl.scrollIntoView) activeEl.scrollIntoView({ block: 'nearest' });
          }
        } else if (ev.key === 'ArrowUp') {
          ev.preventDefault();
          if (_spotFlatResults.length > 0) {
            _spotSelectedIndex = (_spotSelectedIndex - 1 + _spotFlatResults.length) % _spotFlatResults.length;
            renderSpotlightResults(input.value);
            var activeUp = modal.querySelector('.rc-spotlight-item.active');
            if (activeUp && activeUp.scrollIntoView) activeUp.scrollIntoView({ block: 'nearest' });
          }
        } else if (ev.key === 'Enter') {
          ev.preventDefault();
          activateSpotlightItem(_spotSelectedIndex);
        }
      });
    }
  }

  function closeSpotlight() {
    var backdrop = document.getElementById('spotlight-backdrop');
    var modal = document.getElementById('spotlight-modal');
    if (backdrop) {
      backdrop.classList.remove('open');
      backdrop.style.opacity = '';
    }
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      modal.style.transform = '';
    }
    setMobileSheetDepth(false);
  }

  /* ------------------------------------------------------------------------
     11. Quick Timebox Modal
     ------------------------------------------------------------------------ */
  function defaultQuickDate() {
    if (global.RC_CALENDAR && global.RC_CALENDAR.state && global.RC_CALENDAR.state.activeDate) {
      return global.RC_CALENDAR.state.activeDate;
    }
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function hourStringToMinutes(hhmm) {
    var parts = String(hhmm || '09:00').split(':');
    var h = parseInt(parts[0], 10) || 9;
    var m = parseInt(parts[1], 10) || 0;
    return h * 60 + m;
  }

  function closeCloudSyncModal() {
    var bd = document.getElementById('sync-backdrop');
    var md = document.getElementById('sync-modal');
    if (bd) {
      bd.classList.remove('open');
      bd.style.opacity = '';
    }
    if (md) {
      md.classList.remove('open');
      md.setAttribute('aria-hidden', 'true');
      md.style.transform = '';
    }
    setMobileSheetDepth(false);
  }

  function openCloudSyncModal(initialTab) {
    var bd = document.getElementById('sync-backdrop');
    var md = document.getElementById('sync-modal');
    if (!bd || !md) return;

    var tab = initialTab || 'koneksi';
    var sync = global.RC_SYNC || null;

    function renderSyncModal() {
      var st = sync && sync.getStatus ? sync.getStatus() : { state: 'local', queuedCount: 0, cursor: 0, lastSyncAt: 0, deviceId: '' };
      var cfg = sync && sync.getConfig ? sync.getConfig() : { adapter: 'cloudflare', apiUrl: '', workspaceId: 'ws_restu_hidayat_2026' };
      var pill = syncPillMeta(st);
      var lastStr = st.lastSyncAt ? new Date(st.lastSyncAt).toLocaleString('id-ID') : 'Belum pernah';
      var conflicts = sync && sync.getConflictHistory ? sync.getConflictHistory() : [];
      var vaultUnlocked = Boolean(global.RC_CRYPTO_VAULT && global.RC_CRYPTO_VAULT.isUnlocked());
      var authAuthed = Boolean(global.RC_AUTH_CLIENT && global.RC_AUTH_CLIENT.isAuthenticated());
      var pendingPair = sync && sync.getPendingPairing ? sync.getPendingPairing() : null;
      var activePairUrl = sync && sync.buildPairingUrl ? sync.buildPairingUrl() : '';

      var bodyHtml = '';
      if (tab === 'koneksi') {
        bodyHtml = [
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;background:var(--bg-surface-secondary);border:0.5px solid var(--separator);">',
          '  <div>',
          '    <div style="font-size:12.5px;font-weight:700;color:var(--label-primary);">Status: ' + escapeHtml(pill.label) + ' · Vault ' + (vaultUnlocked ? 'Terbuka (AES-256-GCM)' : 'Terkunci') + '</div>',
          '    <div class="tabular-nums" style="font-size:11px;color:var(--label-secondary);">Cursor #' + (st.cursor || 0) + ' · Antre ' + (st.queuedCount || 0) + ' · ' + escapeHtml(lastStr) + '</div>',
          (st.lastError ? '<div style="font-size:11px;color:var(--apple-red);margin-top:2px;">' + escapeHtml(st.lastError) + '</div>' : ''),
          '  </div>',
          '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-sync-now-btn">Sinkronkan</button>',
          '</div>',
          '<div>',
          '  <label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);" for="rc-sync-url">Cloudflare Workers Zero-Trust API URL</label>',
          '  <input type="url" id="rc-sync-url" class="apple-input" placeholder="https://rc-api.subdomain.workers.dev" value="' + escapeHtml(cfg.apiUrl || '') + '" />',
          '  <div style="font-size:11px;color:var(--label-secondary);margin-top:4px;">Autentikasi memakai token JWT in-memory + Passkey/TOTP (tanpa sync_key di URL/storage).</div>',
          '</div>',
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:4px;flex-wrap:wrap;">',
          '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-vault-lock-now-btn">Kunci Vault Sekarang</button>',
          '  <button type="button" class="apple-btn apple-btn-primary" id="rc-sync-save-btn">Simpan API &amp; Sinkronkan</button>',
          '</div>'
        ].join('\n');
      } else if (tab === 'pairing') {
        var pairSections = [];
        if (pendingPair && pendingPair.pairingId) {
          pairSections.push([
            '<div class="apple-tile" style="padding:12px;display:flex;flex-direction:column;gap:8px;">',
            '  <div style="font-weight:700;font-size:13px;">Klaim Tautan Pairing Ephemeral (ECDH P-256)</div>',
            '  <div style="font-size:12px;color:var(--label-secondary);">Sesi ID: <code>' + escapeHtml(pendingPair.pairingId) + '</code></div>',
            '  <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-pair-claim-btn">Klaim &amp; Hitung Kode SAS 6-Digit</button>',
            '  <div id="rc-pair-claim-result" style="font-size:12.5px;"></div>',
            '</div>'
          ].join('\n'));
        }
        if (authAuthed && cfg.apiUrl) {
          var qrSvg = activePairUrl && sync && sync.generateQRCodeSVG ? sync.generateQRCodeSVG(activePairUrl, 196) : '';
          pairSections.push([
            '<div style="display:flex;flex-direction:column;gap:10px;">',
            '  <div style="font-size:12px;color:var(--label-secondary);">QR Pairing hanya menerbitkan token ephemeral berumur 120 detik (single-use) dengan pertukaran kunci ECDH + verifikasi SAS 6-digit.</div>',
            '  <div style="display:flex;gap:8px;align-items:center;">',
            '    <input type="text" id="rc-pair-stepup-otp" class="apple-input" placeholder="Kode TOTP 6-digit (Step-Up Auth)" maxlength="6" style="flex:1;" />',
            '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-pair-create-btn">Buat QR 120 dtk</button>',
            '  </div>',
            (activePairUrl ? [
              '<div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:6px;">',
              '  <div class="rc-sync-qr-frame">' + qrSvg + '</div>',
              '  <div style="display:flex;gap:8px;width:100%;align-items:center;">',
              '    <input type="text" id="rc-sync-pair-url" class="apple-input tabular-nums" readonly value="' + escapeHtml(activePairUrl) + '" style="flex:1;font-size:11.5px;" />',
              '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-sync-copy-pair">Salin</button>',
              '  </div>',
              '  <div id="rc-pair-host-status" style="font-size:12px;color:var(--label-secondary);">Menunggu perangkat baru memindai...</div>',
              '</div>'
            ].join('\n') : ''),
            '</div>'
          ].join('\n'));
        } else {
          pairSections.push('<div class="apple-tile" style="padding:16px;text-align:center;color:var(--label-secondary);font-size:13px;">Login ke Cloudflare Zero-Trust API terlebih dahulu untuk membuat QR Pairing ephemeral 120 detik.</div>');
        }
        bodyHtml = pairSections.join('\n');
      } else {
        bodyHtml = [
          '<div id="rc-sync-devices-box" class="apple-tile" style="padding:12px;font-size:12.5px;color:var(--label-secondary);">' + (authAuthed ? 'Memuat daftar perangkat...' : 'Mode Offline / Lokal (belum login API).') + '</div>',
          '<div class="apple-tile" style="padding:12px;display:flex;flex-direction:column;gap:8px;">',
          '  <div style="display:flex;align-items:center;justify-content:space-between;">',
          '    <strong style="font-size:13px;color:var(--label-primary);">Zero-Knowledge Vault &amp; Passkey</strong>',
          '    <span class="apple-pill pill-accent pill-compact">AES-256-GCM</span>',
          '  </div>',
          (authAuthed ? '<button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-passkey-reg-btn">+ Daftarkan Passkey (Face ID / Touch ID / Windows Hello)</button>' : ''),
          '  <div style="display:flex;gap:8px;">',
          '    <input type="password" id="rc-sync-e2ee-pass" class="apple-input" placeholder="Passphrase Vault Baru (min 16 karakter)" style="flex:1;" />',
          '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-sync-e2ee-btn">Rotasi Kunci</button>',
          '  </div>',
          '  <div id="rc-recovery-kit-box" style="display:none;padding:8px 10px;border-radius:10px;background:var(--bg-surface-secondary);font-size:11.5px;word-break:break-word;"></div>',
          '</div>',
          '<div class="apple-tile" style="padding:12px;display:flex;flex-direction:column;gap:8px;">',
          '  <strong style="font-size:13px;color:var(--label-primary);">Kontrol Darurat &amp; UU PDP</strong>',
          '  <div style="display:flex;gap:8px;flex-wrap:wrap;">',
          '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-logout-all-btn">Logout Semua Perangkat</button>',
          '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-erase-toggle-btn" style="color:var(--apple-red);">Hapus Permanen Data</button>',
          '  </div>',
          '  <div id="rc-erase-confirm-box" style="display:none;flex-direction:column;gap:8px;padding-top:6px;">',
          '    <input type="text" id="rc-erase-confirm-input" class="apple-input" placeholder="Ketik HAPUS untuk konfirmasi penghapusan permanen" />',
          '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-erase-execute-btn">Eksekusi Hapus Permanen</button>',
          '  </div>',
          '</div>',
          (conflicts.length ? '<details class="apple-tile" style="padding:10px 12px;font-size:12px;"><summary style="cursor:pointer;font-weight:600;color:var(--label-primary);">Riwayat Resolusi Konflik (' + conflicts.length + ')</summary><div style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">' + conflicts.slice(0, 6).map(function (c) { return '<div style="color:var(--label-secondary);">' + escapeHtml((c.table || '') + ' ' + (c.pk || '') + ' (' + (c.reason || '') + ')') + '</div>'; }).join('') + '</div></details>' : '')
        ].join('\n');
      }

      RC_SAFE_DOM.setSafeHtml(md, [
        '<div style="padding:18px 22px 12px 22px;border-bottom:0.5px solid var(--separator);display:flex;align-items:center;justify-content:space-between;gap:10px;">',
        '  <div style="display:flex;align-items:center;gap:8px;">',
        '    <span style="color:var(--accent-primary);display:inline-flex;">' + global.RC_ICONS.shield + '</span>',
        '    <h3 class="type-title-3">Zero-Trust Vault &amp; Sync</h3>',
        '  </div>',
        '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" id="rc-sync-close" aria-label="Tutup">' + global.RC_ICONS.close + '</button>',
        '</div>',
        '<div style="padding:12px 22px 0 22px;display:flex;gap:6px;">',
        '  <button type="button" class="apple-btn apple-btn-sm ' + (tab === 'koneksi' ? 'apple-btn-primary' : 'apple-btn-secondary') + '" data-sync-tab="koneksi" style="flex:1;">Koneksi</button>',
        '  <button type="button" class="apple-btn apple-btn-sm ' + (tab === 'pairing' ? 'apple-btn-primary' : 'apple-btn-secondary') + '" data-sync-tab="pairing" style="flex:1;">QR Ephemeral</button>',
        '  <button type="button" class="apple-btn apple-btn-sm ' + (tab === 'devices' ? 'apple-btn-primary' : 'apple-btn-secondary') + '" data-sync-tab="devices" style="flex:1;">Vault &amp; Akun</button>',
        '</div>',
        '<div style="padding:16px 22px 22px 22px;display:flex;flex-direction:column;gap:12px;">' + bodyHtml + '</div>'
      ].join('\n'));

      var closeBtn = document.getElementById('rc-sync-close');
      if (closeBtn) closeBtn.addEventListener('click', closeCloudSyncModal);

      md.querySelectorAll('[data-sync-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          tab = b.getAttribute('data-sync-tab');
          renderSyncModal();
        });
      });

      var nowBtn = document.getElementById('rc-sync-now-btn');
      if (nowBtn) nowBtn.addEventListener('click', function () {
        if (!sync) return;
        sync.syncNow('manual').then(function (res) {
          showToast(res && res.ok ? 'Sinkronisasi berhasil' : ('Sync: ' + ((res && res.error) || 'Cek koneksi')), res && res.ok ? 'success' : 'warning');
          renderSyncModal();
        });
      });

      var lockNowBtn = document.getElementById('rc-vault-lock-now-btn');
      if (lockNowBtn) lockNowBtn.addEventListener('click', function () {
        closeCloudSyncModal();
        if (global.RC_CRYPTO_VAULT) global.RC_CRYPTO_VAULT.lockVault('manual_lock');
      });

      var saveBtn = document.getElementById('rc-sync-save-btn');
      if (saveBtn) saveBtn.addEventListener('click', function () {
        if (!sync) return;
        var apiVal = ((document.getElementById('rc-sync-url') || {}).value || '').trim();
        try {
          sync.setConfig({ adapter: 'cloudflare', apiUrl: apiVal }).then(function () {
            return sync.syncNow('config_save');
          }).then(function (r) {
            showToast(r && r.ok ? 'Konfigurasi API disimpan' : ((r && r.error) || 'Tersimpan lokal'), r && r.ok ? 'success' : 'info');
            renderSyncModal();
          });
        } catch (err) {
          showToast((err && err.message) || 'URL API tidak valid', 'warning');
        }
      });

      var pairCreateBtn = document.getElementById('rc-pair-create-btn');
      if (pairCreateBtn && sync) pairCreateBtn.addEventListener('click', function () {
        var otp = ((document.getElementById('rc-pair-stepup-otp') || {}).value || '').trim();
        Promise.resolve().then(function () {
          if (otp && global.RC_AUTH_CLIENT) return global.RC_AUTH_CLIENT.requestStepUpToken(otp);
          return '';
        }).then(function (stepUp) {
          return sync.initEphemeralPairing(stepUp);
        }).then(function (pRes) {
          showToast('QR Ephemeral 120 detik dibuat', 'success');
          renderSyncModal();
          var stBox = document.getElementById('rc-pair-host-status');
          if (stBox && pRes && pRes.pairingId) {
            var checks = 0;
            var pollId = setInterval(function () {
              checks++;
              if (checks > 24 || !document.getElementById('rc-pair-host-status')) {
                clearInterval(pollId);
                return;
              }
              sync.pollHostPairingStatus(pRes.pairingId).then(function (ps) {
                if (ps && ps.sas_code && document.getElementById('rc-pair-host-status')) {
                  clearInterval(pollId);
                  RC_SAFE_DOM.setSafeHtml(document.getElementById('rc-pair-host-status'),
                    '<div>Kode Verifikasi SAS: <strong>' + escapeHtml(ps.sas_code) + '</strong></div>' +
                    '<button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-pair-confirm-btn" style="margin-top:6px;">Konfirmasi SAS Cocok</button>'
                  );
                  var cBtn = document.getElementById('rc-pair-confirm-btn');
                  if (cBtn) cBtn.addEventListener('click', function () {
                    sync.confirmEphemeralPairing(pRes.pairingId, true, ps.sas_code).then(function () {
                      showToast('Perangkat baru berhasil dipasangkan', 'success');
                      renderSyncModal();
                    });
                  });
                }
              }).catch(function () {});
            }, 3000);
          }
        }).catch(function (err) {
          showToast((err && err.message) || 'Gagal membuat pairing ephemeral', 'warning');
        });
      });

      var claimBtn = document.getElementById('rc-pair-claim-btn');
      if (claimBtn && sync) claimBtn.addEventListener('click', function () {
        sync.claimPendingPairing().then(function (res) {
          var box = document.getElementById('rc-pair-claim-result');
          if (box) {
            RC_SAFE_DOM.setSafeHtml(box, 'Kode SAS 6-Digit Anda: <strong>' + escapeHtml(res.sas_code || '') + '</strong>. Cocokkan dan konfirmasi di perangkat utama.');
          }
        }).catch(function (err) {
          showToast((err && err.message) || 'Klaim pairing gagal/kedaluwarsa', 'warning');
        });
      });

      var copyBtn = document.getElementById('rc-sync-copy-pair');
      if (copyBtn) copyBtn.addEventListener('click', function () {
        var inp = document.getElementById('rc-sync-pair-url');
        if (!inp) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(inp.value).then(function () { showToast('Tautan pairing disalin', 'success'); });
        }
      });

      var pkBtn = document.getElementById('rc-passkey-reg-btn');
      if (pkBtn && global.RC_AUTH_CLIENT) pkBtn.addEventListener('click', function () {
        global.RC_AUTH_CLIENT.registerPasskey('Perangkat Ini').then(function () {
          showToast('Passkey WebAuthn berhasil didaftarkan', 'success');
        }).catch(function (err) {
          showToast((err && err.message) || 'Gagal mendaftarkan Passkey', 'warning');
        });
      });

      var e2Btn = document.getElementById('rc-sync-e2ee-btn');
      if (e2Btn) e2Btn.addEventListener('click', function () {
        var pv = (document.getElementById('rc-sync-e2ee-pass') || {}).value || '';
        if (!global.RC_CRYPTO_VAULT) return;
        global.RC_CRYPTO_VAULT.rotateVaultPassphrase(pv).then(function (rk) {
          showToast('Kunci Vault berhasil dirotasi (v' + rk.keyVersion + ')', 'success');
          var rBox = document.getElementById('rc-recovery-kit-box');
          if (rBox && rk && rk.recoveryWords) {
            rBox.style.display = 'block';
            rBox.textContent = 'Emergency Recovery Kit (24 Kata Baru): ' + rk.recoveryWords.join(' ');
          }
          if (sync) sync.pushNow();
        }).catch(function (err) {
          showToast((err && err.message) || 'Passphrase minimal 16 karakter kuat', 'warning');
        });
      });

      var loBtn = document.getElementById('rc-logout-all-btn');
      if (loBtn) loBtn.addEventListener('click', function () {
        closeCloudSyncModal();
        Promise.resolve(global.RC_AUTH_CLIENT ? global.RC_AUTH_CLIENT.logoutAll() : null).then(function () {
          showToast('Seluruh sesi perangkat telah dicabut (Zero-Trace Logout)', 'info');
          initAuthGate();
        });
      });

      var eraseTog = document.getElementById('rc-erase-toggle-btn');
      if (eraseTog) eraseTog.addEventListener('click', function () {
        var box = document.getElementById('rc-erase-confirm-box');
        if (box) box.style.display = box.style.display === 'flex' ? 'none' : 'flex';
      });

      var eraseExec = document.getElementById('rc-erase-execute-btn');
      if (eraseExec) eraseExec.addEventListener('click', function () {
        var txt = ((document.getElementById('rc-erase-confirm-input') || {}).value || '').trim();
        if (txt !== 'HAPUS') {
          showToast('Ketik tepat HAPUS untuk menghapus permanen data', 'warning');
          return;
        }
        closeCloudSyncModal();
        Promise.resolve().then(function () {
          if (global.RC_AUTH_CLIENT && global.RC_AUTH_CLIENT.isAuthenticated()) {
            return global.RC_AUTH_CLIENT.eraseAllData();
          }
          if (global.RC_CRYPTO_VAULT) return global.RC_CRYPTO_VAULT.zeroTraceLogout();
        }).then(function () {
          showToast('Seluruh data berhasil dihapus permanen', 'info');
          initAuthGate();
        }).catch(function (err) {
          showToast((err && err.message) || 'Penghapusan gagal', 'warning');
        });
      });

      var devBox = document.getElementById('rc-sync-devices-box');
      if (devBox && sync && authAuthed) {
        sync.listDevices().then(function (res) {
          var list = (res && res.devices) || [];
          var myId = sync.getDeviceId ? sync.getDeviceId() : '';
          if (!list.length) {
            RC_SAFE_DOM.setSafeHtml(devBox, '<div style="text-align:center;">Belum ada perangkat cloud terhubung.</div>');
            return;
          }
          RC_SAFE_DOM.setSafeHtml(devBox, '<div style="font-weight:700;color:var(--label-primary);margin-bottom:8px;">Perangkat Terhubung (' + list.length + ')</div>' +
            list.map(function (d) {
              var isMe = d.device_id === myId;
              var revoked = Number(d.is_revoked) === 1;
              return (
                '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:0.5px solid var(--separator);">' +
                '  <div style="min-width:0;">' +
                '    <div style="font-weight:600;color:var(--label-primary);">' + escapeHtml(d.device_name || d.device_id) + (isMe ? ' <span class="apple-pill pill-accent pill-compact">Perangkat Ini</span>' : '') + '</div>' +
                '    <div style="font-size:11px;color:var(--label-secondary);">' + escapeHtml(d.device_type || 'device') + ' · ' + (revoked ? 'Dicabut' : 'Aktif') + '</div>' +
                '  </div>' +
                (!isMe && !revoked ? '<button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-revoke-dev="' + escapeHtml(d.device_id) + '">Cabut</button>' : '') +
                '</div>'
              );
            }).join(''));
          devBox.querySelectorAll('[data-revoke-dev]').forEach(function (rb) {
            rb.addEventListener('click', function () {
              var tid = rb.getAttribute('data-revoke-dev');
              sync.revokeDevice(tid).then(function () {
                showToast('Akses perangkat dicabut', 'info');
                renderSyncModal();
              });
            });
          });
        }).catch(function () {
          RC_SAFE_DOM.setSafeHtml(devBox, '<div>Tidak dapat memuat daftar perangkat saat offline.</div>');
        });
      }
    }

    bd.classList.add('open');
    md.classList.add('open');
    md.setAttribute('aria-hidden', 'false');
    setMobileSheetDepth(true);
    bindBottomSheetSwipe(md, closeCloudSyncModal);
    renderSyncModal();
  }

  function closeQuickTimeboxModal() {
    var backdrop = document.getElementById('quickbox-backdrop');
    var modal = document.getElementById('quickbox-modal');
    if (backdrop) {
      backdrop.classList.remove('open');
      backdrop.style.opacity = '';
    }
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
      modal.style.transform = '';
    }
    setMobileSheetDepth(false);
  }

  function openQuickTimeboxModal(prefill) {
    prefill = prefill || {};
    var backdrop = document.getElementById('quickbox-backdrop');
    var modal = document.getElementById('quickbox-modal');
    if (!backdrop || !modal) return;

    var initDate = prefill.date || defaultQuickDate();
    var initHour = prefill.startHour || '09:00';
    var initDur = Number(prefill.durationMin || prefill.durationMinutes || 60);
    var initCat = prefill.category || 'Sertifikasi';
    var initTitle = prefill.title || '';
    var initNotes = prefill.notes || '';

    var hourOptions = [];
    for (var h = 5; h <= 22; h++) {
      for (var m = 0; m < 60; m += 30) {
        var val = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
        hourOptions.push('<option value="' + val + '"' + (val === initHour ? ' selected' : '') + '>' + val + '</option>');
      }
    }

    var categories = ['Lomba', 'Sertifikasi', 'Beasiswa', 'Organisasi', 'Magang', 'Rekrutmen', 'Skripsi', 'Kuliah', 'Kebugaran'];
    var catOptions = categories.map(function (c) {
      return '<option value="' + c + '"' + (c === initCat ? ' selected' : '') + '>' + c + '</option>';
    }).join('');

    var durations = [30, 60, 90, 120, 150, 180];
    var durOptions = durations.map(function (d) {
      return '<option value="' + d + '"' + (d === initDur ? ' selected' : '') + '>' + d + ' menit</option>';
    }).join('');

    RC_SAFE_DOM.setSafeHtml(modal, [
      '<div style="padding:20px 22px 14px 22px;border-bottom:0.5px solid var(--separator);display:flex;align-items:center;justify-content:space-between;">',
      '  <div>',
      '    <div class="type-caption-2" style="color:var(--accent-primary);">Timeboxing Engine</div>',
      '    <h3 class="type-title-3" style="margin-top:2px;">Tambah Blok Timebox</h3>',
      '  </div>',
      '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" id="rc-qb-close" aria-label="Tutup">' + global.RC_ICONS.close + '</button>',
      '</div>',
      '<form id="rc-qb-form" style="padding:18px 22px 22px 22px;display:flex;flex-direction:column;gap:14px;">',
      '  <div>',
      '    <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-qb-title">Judul Tugas / Sesi Fokus</label>',
      '    <input type="text" id="rc-qb-title" class="apple-input" required placeholder="Contoh: Modul Bloomberg BMC / Latihan TIU-TWK" value="' + escapeHtml(initTitle) + '" />',
      '  </div>',
      '  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-qb-date">Tanggal</label>',
      '      <input type="date" id="rc-qb-date" class="apple-input tabular-nums" required value="' + escapeHtml(initDate) + '" />',
      '    </div>',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-qb-cat">Kategori</label>',
      '      <select id="rc-qb-cat" class="apple-select">' + catOptions + '</select>',
      '    </div>',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-qb-hour">Jam Mulai</label>',
      '      <select id="rc-qb-hour" class="apple-select tabular-nums">' + hourOptions.join('') + '</select>',
      '    </div>',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-qb-dur">Durasi</label>',
      '      <select id="rc-qb-dur" class="apple-select tabular-nums">' + durOptions + '</select>',
      '    </div>',
      '  </div>',
      '  <div>',
      '    <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-qb-notes">Catatan Singkat (Opsional)</label>',
      '    <textarea id="rc-qb-notes" class="apple-textarea" style="min-height:66px;" placeholder="Target output sesi ini…">' + escapeHtml(initNotes) + '</textarea>',
      '  </div>',
      '  <div style="display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;padding-top:4px;">',
      '    <button type="button" class="apple-btn apple-btn-secondary" id="rc-qb-save-stay">Simpan Blok</button>',
      '    <button type="submit" class="apple-btn apple-btn-primary">Simpan &amp; Buka Timebox</button>',
      '  </div>',
      '</form>'
    ].join('\n'));

    backdrop.classList.add('open');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    setMobileSheetDepth(true);
    bindBottomSheetSwipe(modal, closeQuickTimeboxModal);

    function collectAndSave(goToCalendar) {
      var titleEl = document.getElementById('rc-qb-title');
      var dateEl = document.getElementById('rc-qb-date');
      var hourEl = document.getElementById('rc-qb-hour');
      var durEl = document.getElementById('rc-qb-dur');
      var catEl = document.getElementById('rc-qb-cat');
      var notesEl = document.getElementById('rc-qb-notes');

      var title = titleEl ? titleEl.value.trim() : '';
      if (!title) {
        if (titleEl) titleEl.focus();
        showToast('Judul tugas wajib diisi', 'warning');
        return;
      }

      var date = (dateEl && dateEl.value) || initDate;
      var startHour = (hourEl && hourEl.value) || '09:00';
      var durationMin = parseInt((durEl && durEl.value) || '60', 10) || 60;
      var category = (catEl && catEl.value) || 'Sertifikasi';
      var notes = notesEl ? notesEl.value.trim() : '';

      var block = {
        id: 'TB-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        date: date,
        startHour: startHour,
        startMinute: hourStringToMinutes(startHour),
        durationMin: durationMin,
        durationMinutes: durationMin,
        title: title,
        category: category,
        notes: notes,
        completed: false,
        linkedEventId: prefill.linkedEventId || null
      };

      addStoreTimeboxBlock(block);
      closeQuickTimeboxModal();
      showToast('Blok Timebox "' + title + '" tersimpan (' + startHour + ', ' + durationMin + 'm)');

      if (goToCalendar) {
        if (global.RC_CALENDAR && global.RC_CALENDAR.state) {
          global.RC_CALENDAR.state.mode = 'timebox';
          global.RC_CALENDAR.state.activeDate = date;
        }
        navigate('calendar', { mode: 'timebox', activeDate: date });
      } else {
        refreshActiveView();
      }
    }

    var closeBtn = document.getElementById('rc-qb-close');
    if (closeBtn) closeBtn.addEventListener('click', closeQuickTimeboxModal);

    var stayBtn = document.getElementById('rc-qb-save-stay');
    if (stayBtn) stayBtn.addEventListener('click', function () { collectAndSave(false); });

    var form = document.getElementById('rc-qb-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        collectAndSave(true);
      });
    }

    var titleInput = document.getElementById('rc-qb-title');
    if (titleInput) setTimeout(function () { titleInput.focus(); }, 40);
  }

  /* ------------------------------------------------------------------------
     12. Shared Blob Downloader & Auto Calendar Navigation Helper
     ------------------------------------------------------------------------ */
  function triggerDownloadBlob(filename, content, mimeType) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mimeType || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function openAutoCalendarModal() {
    var openOnCal = function () {
      if (global.RC_CALENDAR && typeof global.RC_CALENDAR.openAutoXlsxModal === 'function') {
        global.RC_CALENDAR.openAutoXlsxModal();
      }
    };
    if (getState().activeView !== 'calendar') {
      navigate('calendar', { openAutoXlsx: true });
      setTimeout(function () {
        if (!document.getElementById('rc-xlsx-download-tpl-btn')) openOnCal();
      }, 60);
    } else {
      openOnCal();
    }
  }

  /* ------------------------------------------------------------------------
     13. Unified Slide-Over Inspector Drawer (window.RC_INSPECTOR)
     ------------------------------------------------------------------------ */
  var _inspectorCurrent = null;
  var _noteDebounceTimer = null;

  function canonicalInspectorType(t) {
    var raw = String(t || '').trim().toLowerCase();
    var map = {
      competition: 'competition',
      competitions: 'competition',
      lomba: 'competition',
      certification: 'certification',
      certifications: 'certification',
      sertifikasi: 'certification',
      scholarship: 'scholarship',
      scholarships: 'scholarship',
      beasiswa: 'scholarship',
      organization: 'organization',
      organizations: 'organization',
      organisasi: 'organization',
      internship: 'internship',
      internships: 'internship',
      magang: 'internship',
      recruitment: 'recruitment',
      recruitmentinstitution: 'recruitment',
      recruitmentinstitutions: 'recruitment',
      rekrutmen: 'recruitment',
      fasttrack: 'fasttrack',
      fasttrackunair: 'fasttrack',
      calendar: 'calendar',
      calendarevent: 'calendar',
      calendarevents: 'calendar',
      gantt: 'gantt',
      ganttitem: 'gantt',
      ganttitems: 'gantt',
      regulation: 'regulation',
      regulations: 'regulation',
      regulationsregistry: 'regulation',
      audit: 'audit',
      auditlog: 'audit'
    };
    return map[raw] || raw || 'item';
  }

  function getCollectionForType(cType) {
    var d = getData();
    var st = getState();
    if (cType === 'competition') {
      var baseComps = Array.isArray(d.competitions) ? d.competitions : [];
      var extraComps = Array.isArray(st.customCompetitions) ? st.customCompetitions : [];
      return baseComps.concat(extraComps);
    }
    if (cType === 'certification') return d.certifications || [];
    if (cType === 'scholarship') return d.scholarships || [];
    if (cType === 'organization') return d.organizations || [];
    if (cType === 'internship') return d.internships || [];
    if (cType === 'recruitment') return d.recruitmentInstitutions || d.recruitment || [];
    if (cType === 'fasttrack') return d.fastTrackUNAIR || d.fastTrack || [];
    if (cType === 'calendar') {
      var baseCal = Array.isArray(d.calendarEvents) ? d.calendarEvents : (Array.isArray(d.calendar) ? d.calendar : []);
      var extraCal = [];
      var delCalMap = (global.RC_CAL_DB && typeof global.RC_CAL_DB.getDeletedEventMap === 'function')
        ? global.RC_CAL_DB.getDeletedEventMap()
        : {};
      try {
        if (global.RC_CAL_DB && typeof global.RC_CAL_DB.getCustomEvents === 'function') {
          extraCal = global.RC_CAL_DB.getCustomEvents();
        } else if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.vaultGetJson === 'function') {
          var parsedCal = global.RC_CRYPTO_VAULT.vaultGetJson('rc_custom_calendar_events_v1', []);
          if (Array.isArray(parsedCal)) extraCal = parsedCal;
        }
      } catch (_) {}
      var overIds = new Set();
      extraCal.forEach(function (x) { if (x && x.id) overIds.add(x.id); });
      return extraCal.concat(baseCal.filter(function (x) { return x && x.id && !overIds.has(x.id) && !delCalMap[x.id]; }));
    }
    if (cType === 'gantt') return d.ganttItems || d.gantt || [];
    if (cType === 'regulation') return d.regulationsRegistry || d.regulations || [];
    if (cType === 'audit') {
      if (Array.isArray(d.auditLog)) return d.auditLog;
      if (d.auditLog && typeof d.auditLog === 'object') {
        return []
          .concat(d.auditLog.duplications || [])
          .concat(d.auditLog.scheduleConflicts || [])
          .concat(d.auditLog.excludedItems || []);
      }
      return d.auditConflicts || d.auditResolutions || [];
    }
    return [];
  }

  function findInspectorItem(cType, id, extraPayload) {
    var list = getCollectionForType(cType);
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item) continue;
      if (String(item.id) === String(id) ||
          (item.code && String(item.code) === String(id)) ||
          (item.name && String(item.name) === String(id))) {
        return item;
      }
    }
    if (cType === 'calendar' && extraPayload && extraPayload.linkedEntity) {
      return extraPayload;
    }
    return extraPayload || null;
  }

  function typeToCategoryName(cType, item) {
    if (item && item.category) return item.category;
    var map = {
      competition: 'Lomba',
      certification: 'Sertifikasi',
      scholarship: 'Beasiswa',
      organization: 'Organisasi',
      internship: 'Magang',
      recruitment: 'Rekrutmen',
      fasttrack: 'Rekrutmen',
      calendar: 'Agenda',
      gantt: 'Roadmap',
      regulation: 'Regulasi',
      audit: 'Audit'
    };
    return map[cType] || 'Detail';
  }

  function renderMetaGridCells(pairs) {
    var valid = pairs.filter(function (p) {
      return p && p.value !== undefined && p.value !== null && String(p.value).trim() !== '';
    });
    if (valid.length === 0) return '';
    return (
      '<div class="rc-inspector-meta-grid">' +
      valid.map(function (p) {
        return (
          '<div class="rc-meta-cell">' +
          '  <div class="rc-meta-label">' + escapeHtml(p.label) + '</div>' +
          '  <div class="rc-meta-val">' + escapeHtml(String(p.value)) + '</div>' +
          '</div>'
        );
      }).join('') +
      '</div>'
    );
  }

  function renderNarrativeBlock(title, text, accentBorder) {
    if (!text) return '';
    return (
      '<div class="apple-tile" style="' + (accentBorder ? 'border-left:3px solid ' + accentBorder + ';' : '') + '">' +
      '  <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:5px;">' + escapeHtml(title) + '</div>' +
      '  <div class="type-body" style="color:var(--label-primary);white-space:pre-line;">' + escapeHtml(text) + '</div>' +
      '</div>'
    );
  }

  function closeInspector() {
    var backdrop = document.getElementById('inspector-backdrop');
    var drawer = document.getElementById('inspector-drawer');
    if (backdrop) backdrop.classList.remove('open');
    if (drawer) {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
      drawer.style.transform = '';
      drawer.style.transition = '';
    }
    setMobileSheetDepth(false);
    _inspectorCurrent = null;
  }

  function openInspector(type, id, extraPayload) {
    var cType = canonicalInspectorType(type);
    var item = findInspectorItem(cType, id, extraPayload);
    var drawer = document.getElementById('inspector-drawer');
    var backdrop = document.getElementById('inspector-backdrop');
    if (!drawer || !backdrop) return;

    if (!item) {
      item = { id: id || 'UNKNOWN', name: String(id || 'Item Detail'), description: 'Data detail belum tersedia.' };
    }

    var itemId = item.id || String(id || cType);
    _inspectorCurrent = { type: cType, id: itemId, item: item };

    var st = getState();
    var currentStatus = (st.itemStatuses && st.itemStatuses[itemId]) || 'planned';
    var catName = typeToCategoryName(cType, item);
    var catInfo = categoryMeta(catName);
    var title = item.name || item.title || item.program || item.label || itemId;
    var subtitle = item.organizer || item.issuer || item.provider || item.host || item.program || item.scope || item.sector || item.semester || '';
    var rankOrNo = item.rank ? 'Rank #' + item.rank : (item.no ? 'No. ' + item.no : '');

    var tracksSource = item.tracks || (item.track ? [item.track] : null);
    var metaPairs = [];

    if (cType === 'competition') {
      metaPairs = [
        { label: 'Target Semester', value: item.targetSemester },
        { label: 'Jadwal / Window', value: item.scheduleWindow },
        { label: 'Status Gantt', value: item.ganttStatus },
        { label: 'Sumber Sinergi', value: item.source },
        { label: 'Urgensi / Impact / Fit', value: [item.urgencyScore, item.impactScore, item.fitScore].filter(function (v) { return v !== undefined; }).join(' / ') },
        { label: 'Biaya & Hadiah', value: item.costAndBenefit }
      ];
    } else if (cType === 'certification') {
      metaPairs = [
        { label: 'Target Semester', value: item.targetSemester },
        { label: 'Status Gantt', value: item.ganttStatus },
        { label: 'Durasi Belajar', value: item.studyHours ? item.studyHours + ' jam' : '' },
        { label: 'Skema Biaya', value: item.costScheme },
        { label: 'Skor Prioritas', value: item.priorityScore },
        { label: 'Masa Berlaku', value: item.validityYears }
      ];
    } else if (cType === 'scholarship') {
      metaPairs = [
        { label: 'Target Semester', value: item.targetSemester },
        { label: 'Estimasi Tanggal', value: item.estimatedDates },
        { label: 'Prioritas', value: item.priorityBadge },
        { label: 'Estimasi Nilai Total', value: item.financialValueIDR ? formatIDR(item.financialValueIDR) : '' },
        { label: 'Min. IPK / SKS', value: (item.minGPA || '-') + ' / ' + (item.minSKS || 0) + ' SKS' },
        { label: 'Urgensi / Impact', value: [item.urgencyScore, item.impactScore].filter(function (v) { return v !== undefined; }).join(' / ') }
      ];
    } else if (cType === 'organization') {
      metaPairs = [
        { label: 'Lingkup', value: item.scope },
        { label: 'Status Saat Ini', value: item.currentStatus },
        { label: 'Target Eskalasi', value: item.targetRoleEscalation },
        { label: 'Beban Mingguan', value: item.weeklyHours !== undefined ? item.weeklyHours + ' jam/mgg' : '' },
        { label: 'Rekrutmen', value: item.recruitmentWindow },
        { label: 'Skor Rata-rata', value: item.trackScores && item.trackScores.avg ? item.trackScores.avg + ' / 5,00' : '' }
      ];
    } else if (cType === 'internship') {
      metaPairs = [
        { label: 'Sektor', value: item.sector },
        { label: 'Target Semester', value: item.targetSemester },
        { label: 'Benchmark Buka', value: item.benchmarkDates },
        { label: 'Prioritas', value: item.priority },
        { label: 'Durasi', value: item.durationMonths },
        { label: 'Impact Score', value: item.impactScore }
      ];
    } else if (cType === 'recruitment') {
      metaPairs = [
        { label: 'Posisi Masuk (S1)', value: item.entryPosition },
        { label: 'Kuota Benchmark 2026', value: item.quota2026 },
        { label: 'IPK Min / Usia Maks', value: (item.minGPA || '-') + ' / ' + (item.maxAgeS1 ? item.maxAgeS1 + ' thn' : '-') },
        { label: 'Syarat Bahasa', value: item.languageReq },
        { label: 'Fit Score Restu', value: item.fitScore ? item.fitScore + ' / 100' : '' },
        { label: 'Siklus Buka', value: item.openingCycle },
        { label: 'Total Tahun ke-1', value: item.compYear1Total ? formatIDR(item.compYear1Total) : '' },
        { label: 'Proyeksi Thn 3–5/Bln', value: item.compYear3to5Monthly ? formatIDR(item.compYear3to5Monthly) : '' }
      ];
    } else if (cType === 'calendar') {
      var calStart = item.startTime || (item.start_minute != null ? (String(Math.floor(Number(item.start_minute) / 60)).padStart(2, '0') + ':' + String(Number(item.start_minute) % 60).padStart(2, '0')) : '');
      var calDur = Number(item.durationMinutes || item.duration_minutes) || 60;
      var calTimeVal = '';
      if (calStart && /^\d{2}:\d{2}/.test(calStart)) {
        var spParts = calStart.slice(0, 5).split(':').map(Number);
        var endTotal = spParts[0] * 60 + spParts[1] + calDur;
        var endStr = String(Math.floor(endTotal / 60) % 24).padStart(2, '0') + ':' + String(endTotal % 60).padStart(2, '0');
        calTimeVal = calStart.slice(0, 5) + ' - ' + endStr + ' WIB (' + calDur + ' mnt)';
      }
      metaPairs = [
        { label: 'Tanggal', value: item.date },
        { label: 'Jam & Durasi', value: calTimeVal || 'All-Day' },
        { label: 'Semester', value: item.semester },
        { label: 'Kategori', value: item.category },
        { label: 'Sumber Agenda', value: item.source },
        { label: 'Urgensi', value: item.urgency ? item.urgency + ' / 5' : '' },
        { label: 'Impact', value: item.impact ? item.impact + ' / 5' : '' }
      ];
    } else {
      metaPairs = [
        { label: 'ID Referensi', value: itemId },
        { label: 'Semester / Periode', value: item.targetSemester || item.semester || item.period || item.date },
        { label: 'Status', value: item.status || item.ganttStatus || item.priorityBadge },
        { label: 'Kategori', value: catName }
      ];
    }

    /* Special Certification Study Hours Tracker + Credential ID Vault */
    var studyTrackerHtml = '';
    if (cType === 'certification') {
      var targetHours = Number(item.studyHours) || 20;
      var loggedHours = getStoreStudyHours(itemId);
      var pct = Math.min(100, Math.round((loggedHours / targetHours) * 100));
      var credEntry = (st.certCredentials && st.certCredentials[itemId]) || { examDate: '', credId: '', expiry: '' };
      studyTrackerHtml = [
        '<div class="apple-tile">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">',
        '    <span class="type-caption-2" style="color:var(--label-secondary);">Study Hours Tracker</span>',
        '    <span class="type-footnote tabular-nums" id="rc-ins-hours-label"><strong>' + loggedHours + '</strong> / ' + targetHours + ' jam (' + pct + '%)</span>',
        '  </div>',
        '  <div class="rc-progress-track" style="margin-bottom:10px;"><div class="rc-progress-fill" id="rc-ins-hours-bar" style="width:' + pct + '%;"></div></div>',
        '  <input type="range" min="0" max="' + Math.max(targetHours, Math.ceil(loggedHours)) + '" step="0.5" value="' + loggedHours + '" id="rc-ins-hours-slider" class="rc-slider" style="width:100%;margin-bottom:10px;" aria-label="Slider jam belajar" />',
        '  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">',
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-hours-delta="-1">-1j</button>',
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-hours-delta="0.5">+30m</button>',
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-hours-delta="1">+1 Jam</button>',
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-hours-delta="2">+2 Jam</button>',
        '    <input type="number" min="0" step="0.5" id="rc-ins-hours-input" class="apple-input tabular-nums" style="width:82px;min-height:28px;padding:3px 8px;margin-left:auto;" value="' + loggedHours + '" aria-label="Jam belajar sertifikasi" />',
        '  </div>',
        '  <div style="margin-top:12px;padding-top:10px;border-top:0.5px solid var(--separator);display:grid;grid-template-columns:1fr 1fr;gap:8px;">',
        '    <div style="grid-column:1 / -1;">',
        '      <label class="type-caption-2" style="color:var(--label-secondary);display:block;margin-bottom:4px;" for="rc-ins-cred-id">Credential Vault · Nomor Sertifikat / License ID</label>',
        '      <input type="text" id="rc-ins-cred-id" class="apple-input" placeholder="Misal: CFA-L1-2030 / WMI-OJK-xxxx" value="' + escapeHtml(credEntry.credId || '') + '" />',
        '    </div>',
        '    <div>',
        '      <label class="type-caption-2" style="color:var(--label-secondary);display:block;margin-bottom:4px;" for="rc-ins-cred-date">Tanggal Lulus / Ujian</label>',
        '      <input type="date" id="rc-ins-cred-date" class="apple-input tabular-nums" value="' + escapeHtml(credEntry.examDate || '') + '" />',
        '    </div>',
        '    <div>',
        '      <label class="type-caption-2" style="color:var(--label-secondary);display:block;margin-bottom:4px;" for="rc-ins-cred-exp">Masa Berlaku</label>',
        '      <input type="text" id="rc-ins-cred-exp" class="apple-input" placeholder="' + escapeHtml(item.validityYears || 'Seumur Hidup') + '" value="' + escapeHtml(credEntry.expiry || '') + '" />',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('\n');
    } else if (cType === 'competition') {
      var compEntry = (st.compChecklists && st.compChecklists[itemId]) || {
        stage: currentStatus === 'completed' ? 'Winner' : (currentStatus === 'in_progress' ? 'Drafting' : 'Planned'),
        steps: [false, false, false, false, false]
      };
      var compStages = ['Planned', 'Registering', 'Drafting', 'Finalist', 'Winner'];
      var compStepsMeta = [
        'Bentuk Tim & Pembagian Peran',
        'Registrasi Portal & Verifikasi Berkas',
        'Riset Data & Model Keuangan/Paper',
        'Review Turnitin / Proofread / Pitching',
        'Submit Final H-1 Deadline'
      ];
      var doneStepsCount = (compEntry.steps || []).filter(Boolean).length;
      studyTrackerHtml = [
        '<div class="apple-tile">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">',
        '    <span class="type-caption-2" style="color:var(--label-secondary);">Progres Kompetisi & Deliverable Checklist</span>',
        '    <span class="apple-pill pill-green tabular-nums" id="rc-ins-comp-done">' + doneStepsCount + ' / 5 Selesai</span>',
        '  </div>',
        '  <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;" role="group" aria-label="Tahap kompetisi">',
        compStages.map(function (stg) {
          var isOn = compEntry.stage === stg;
          return '<button type="button" class="apple-btn apple-btn-sm ' + (isOn ? 'apple-btn-primary' : 'apple-btn-secondary') + '" data-comp-stage="' + escapeHtml(stg) + '">' + escapeHtml(stg) + '</button>';
        }).join(''),
        '  </div>',
        '  <div style="display:flex;flex-direction:column;gap:6px;">',
        compStepsMeta.map(function (lbl, idx) {
          var chk = !!(compEntry.steps && compEntry.steps[idx]);
          return (
            '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:13px;color:var(--label-primary);">' +
            '  <input type="checkbox" data-comp-step="' + idx + '"' + (chk ? ' checked' : '') + ' style="accent-color:var(--accent-primary);width:15px;height:15px;" />' +
            '  <span style="' + (chk ? 'text-decoration:line-through;color:var(--label-secondary);' : '') + '">' + escapeHtml(lbl) + '</span>' +
            '</label>'
          );
        }).join(''),
        '  </div>',
        '</div>'
      ].join('\n');
    } else if (cType === 'internship') {
      var pipeEntry = (st.internshipPipeline && st.internshipPipeline[itemId]) || {
        stage: itemId === 'INT-01' ? 'loa_scheduled' : 'watchlist',
        notes: ''
      };
      var pipeStages = [
        { key: 'watchlist', label: 'Watchlist' },
        { key: 'prep_docs', label: 'Berkas H-2 Bln' },
        { key: 'applied', label: 'Terkirim' },
        { key: 'interview', label: 'Wawancara' },
        { key: 'loa_scheduled', label: 'LoA / Terjadwal' },
        { key: 'completed_sks', label: 'Selesai & 20 SKS' }
      ];
      var intDocsMeta = [
        { key: 'surat_pengantar', label: 'Surat Pengantar Dekan FEB UNAIR (H-2 Bln)' },
        { key: 'proposal', label: 'Proposal Magang / Motivation Letter' },
        { key: 'transkrip', label: 'Transkrip IPK Terakhir (>=3,50)' },
        { key: 'cv_ats', label: 'CV ATS Jalur Karier Terkait' },
        { key: 'sertifikat', label: 'Sertifikat KEC / FMVA / CFA / Bahasa' }
      ];
      var intChecks = (st.internshipChecklists && st.internshipChecklists[itemId]) || {};
      var intDoneCount = intDocsMeta.filter(function (d) { return Boolean(intChecks[d.key]); }).length;
      studyTrackerHtml = [
        '<div class="apple-tile">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">',
        '    <span class="type-caption-2" style="color:var(--label-secondary);">Pipeline &amp; Berkas Magang</span>',
        '    <span class="apple-pill pill-teal tabular-nums" id="rc-ins-int-done">' + intDoneCount + ' / 5 Siap</span>',
        '  </div>',
        '  <div style="margin-bottom:10px;">',
        '    <select id="rc-ins-int-stage" class="apple-select" aria-label="Tahap Pipeline Magang">',
        pipeStages.map(function (ps) {
          return '<option value="' + ps.key + '"' + (pipeEntry.stage === ps.key ? ' selected' : '') + '>' + escapeHtml(ps.label) + '</option>';
        }).join(''),
        '    </select>',
        '  </div>',
        '  <div style="display:flex;flex-direction:column;gap:6px;">',
        intDocsMeta.map(function (docDef) {
          var chk = Boolean(intChecks[docDef.key]);
          return (
            '<label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;color:var(--label-primary);">' +
            '  <input type="checkbox" data-int-doc="' + escapeHtml(docDef.key) + '"' + (chk ? ' checked' : '') + ' style="accent-color:var(--accent-primary);width:15px;height:15px;" />' +
            '  <span style="' + (chk ? 'text-decoration:line-through;color:var(--label-secondary);' : '') + '">' + escapeHtml(docDef.label) + '</span>' +
            '</label>'
          );
        }).join(''),
        '  </div>',
        '</div>'
      ].join('\n');
    }

    /* Deep Narratives & Domain Sections */
    var sectionsHtml = '';
    if (item.detailsAndRubric) sectionsHtml += renderNarrativeBlock('Rubrik, Peran Tim & Strategi', item.detailsAndRubric, 'var(--apple-orange)');
    if (item.syllabus) sectionsHtml += renderNarrativeBlock('Silabus & Materi Teknis', item.syllabus, 'var(--apple-blue)');
    if (item.benefitSummary) sectionsHtml += renderNarrativeBlock('Rincian Manfaat Beasiswa', item.benefitSummary, 'var(--apple-pink)');
    if (item.antiDoubleRule) sectionsHtml += renderNarrativeBlock('Aturan Anti-Ganda (Double-Funding Guard)', item.antiDoubleRule, 'var(--apple-red)');
    if (item.stipendAndBenefits) sectionsHtml += renderNarrativeBlock('Uang Saku, Konversi SKS & Benefit', item.stipendAndBenefits, 'var(--apple-teal)');
    if (item.eligibilityAndFit) sectionsHtml += renderNarrativeBlock('Syarat Berkas & Kesesuaian Profil', item.eligibilityAndFit, 'var(--accent-primary)');

    /* Organization Specific: Divisions, 2x2 SWOT, STAR CV Bullets */
    if (cType === 'organization') {
      if (Array.isArray(item.divisions) && item.divisions.length > 0) {
        sectionsHtml +=
          '<div class="apple-tile">' +
          '  <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:8px;">Divisi & Struktur Internal</div>' +
          '  <div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          item.divisions.map(function (div) { return '<span class="apple-pill">' + escapeHtml(div) + '</span>'; }).join('') +
          '  </div>' +
          '</div>';
      }
      if (item.swot) {
        sectionsHtml +=
          '<div>' +
          '  <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:8px;">Analisis SWOT 2×2</div>' +
          '  <div class="rc-swot-grid">' +
          '    <div class="rc-swot-cell swot-s"><strong>Strengths</strong><div style="margin-top:4px;">' + escapeHtml(item.swot.S || '-') + '</div></div>' +
          '    <div class="rc-swot-cell swot-w"><strong>Weaknesses</strong><div style="margin-top:4px;">' + escapeHtml(item.swot.W || '-') + '</div></div>' +
          '    <div class="rc-swot-cell swot-o"><strong>Opportunities</strong><div style="margin-top:4px;">' + escapeHtml(item.swot.O || '-') + '</div></div>' +
          '    <div class="rc-swot-cell swot-t"><strong>Threats</strong><div style="margin-top:4px;">' + escapeHtml(item.swot.T || '-') + '</div></div>' +
          '  </div>' +
          '</div>';
      }
      if (Array.isArray(item.starBullets) && item.starBullets.length > 0) {
        sectionsHtml +=
          '<div>' +
          '  <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:8px;">Butir CV Berbasis STAR</div>' +
          '  <ul class="rc-star-list">' +
          item.starBullets.map(function (b) { return '<li class="rc-star-item">' + escapeHtml(b) + '</li>'; }).join('') +
          '  </ul>' +
          '</div>';
      }
    }

    /* Recruitment Specific Sections (incl. Kemenkeu 13 Eselon I & Danantara Holdings) */
    if (cType === 'recruitment') {
      if (item.legalBasis) sectionsHtml += renderNarrativeBlock('Landasan Hukum & Regulasi', item.legalBasis, 'var(--accent-primary)');
      if (item.stagesSummary) sectionsHtml += renderNarrativeBlock('Arsitektur Tahapan Seleksi', item.stagesSummary, 'var(--apple-indigo)');
      if (item.eliminationBottleneck) sectionsHtml += renderNarrativeBlock('Bottleneck Eliminasi Kritis', item.eliminationBottleneck, 'var(--apple-orange)');
      if (item.nonFinancialBenefits) sectionsHtml += renderNarrativeBlock('Manfaat Non-Finansial & Akselerasi Karier', item.nonFinancialBenefits, 'var(--apple-teal)');
      if (item.coreValues) sectionsHtml += renderNarrativeBlock('Nilai Inti Institusi', item.coreValues, 'var(--apple-blue)');
      if (item.interviewTraps) sectionsHtml += renderNarrativeBlock('Jebakan Panelis Wawancara', item.interviewTraps, 'var(--apple-red)');

      /* Optional deep arrays or canonical Kemenkeu 13 Eselon I / Danantara / Danareksa IM notes */
      var extraDetails = item.subUnits || item.eselonList || item.holdings || item.deepDive;
      if (Array.isArray(extraDetails) && extraDetails.length > 0) {
        sectionsHtml +=
          '<div class="apple-tile">' +
          '  <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:8px;">Struktur Unit / Holding Terkait</div>' +
          '  <div style="display:flex;flex-wrap:wrap;gap:6px;">' +
          extraDetails.map(function (u) {
            return '<span class="apple-pill">' + escapeHtml(typeof u === 'string' ? u : (u.name || u.title || JSON.stringify(u))) + '</span>';
          }).join('') +
          '  </div>' +
          '</div>';
      } else {
        var upperTitle = String(title).toUpperCase();
        if (upperTitle.indexOf('KEMENKEU') !== -1 || upperTitle.indexOf('KEUANGAN') !== -1) {
          sectionsHtml += renderNarrativeBlock(
            'Struktur 13 Unit Eselon I Kemenkeu (Perpres 158/2024)',
            'Setjen, Ditjen Strategi Ekonomi & Fiskal, Ditjen Anggaran, Ditjen Pajak (DJP), Ditjen Bea & Cukai (DJBC), Ditjen Perbendaharaan (DJPb), Ditjen Kekayaan Negara (DJKN), Ditjen Perimbangan Keuangan (DJPK), Ditjen Pengelolaan Pembiayaan & Risiko (DJPPR), Ditjen Stabilitas & Pengembangan Sektor Keuangan (DJSPSK), Itjen, BPPK, dan LNSW.',
            'var(--accent-primary)'
          );
        } else if (upperTitle.indexOf('DANANTARA') !== -1) {
          sectionsHtml += renderNarrativeBlock(
            'Arsitektur BPI Danantara (UU 1/2025 & PP 10/2025)',
            'Beroperasi melalui dua holding utama: PT Biro Klasifikasi Indonesia / Holding Operasional (pengelolaan aset BUMN) dan Holding Investasi (pengelolaan dividen, private equity & co-investment strategis).',
            'var(--apple-orange)'
          );
        } else if (upperTitle.indexOf('DANAREKSA') !== -1) {
          sectionsHtml += renderNarrativeBlock(
            'Konsolidasi PT Danareksa Investment Management (1 Okt 2026)',
            'Penggabungan usaha BNI Asset Management ke dalam PT Danareksa Investment Management per 1 Oktober 2026 sebagai Manajer Investasi konsolidasi BUMN.',
            'var(--apple-orange)'
          );
        }
      }
    }

    if (item.auditNote) sectionsHtml += renderNarrativeBlock('Log Audit Integrasi & Anti-Bentrok', item.auditNote, 'var(--accent-primary)');
    var calDetailText = (cType === 'calendar') ? (item.detail || item.description) : (!item.detailsAndRubric && !item.syllabus ? item.description : '');
    if (calDetailText) {
      sectionsHtml += renderNarrativeBlock(cType === 'calendar' ? 'Panduan Langkah Detail' : 'Keterangan Lengkap', calDetailText, 'var(--accent-primary)');
    }
    if (cType === 'calendar' && item.deliverable) {
      sectionsHtml += renderNarrativeBlock('Target Output', item.deliverable, 'var(--apple-blue)');
    }
    var isMovableCal = cType === 'calendar' && (item.isCustom || item.movable || /^CAL-(XLSX|USR)-/.test(itemId));
    var calMoveBarHtml = '';
    if (isMovableCal) {
      var curTimeVal = item.startTime || (item.start_minute != null ? (String(Math.floor(Number(item.start_minute) / 60)).padStart(2, '0') + ':' + String(Number(item.start_minute) % 60).padStart(2, '0')) : '');
      calMoveBarHtml = [
        '<div class="apple-tile" id="rc-ins-quick-move-box" style="display:flex;flex-direction:column;gap:10px;border-left:3px solid var(--accent-primary);">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
        '    <span class="type-caption-2" style="color:var(--label-secondary);">Pindah &amp; Atur Cepat</span>',
        '    <div style="display:inline-flex;gap:6px;">',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-ins-move-prev-btn" style="min-height:44px;padding:6px 10px;">&larr; Kemarin (-1H)</button>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-ins-move-next-btn" style="min-height:44px;padding:6px 10px;">Besok (+1H) &rarr;</button>',
        '    </div>',
        '  </div>',
        '  <div style="display:grid;grid-template-columns:1fr 1fr auto;gap:6px;align-items:end;">',
        '    <div>',
        '      <label class="type-footnote" style="display:block;color:var(--label-secondary);margin-bottom:3px;" for="rc-ins-move-date">Tanggal Baru</label>',
        '      <input type="date" id="rc-ins-move-date" class="apple-input tabular-nums" style="min-height:44px;" value="' + escapeHtml(String(item.date || '2027-01-06').slice(0, 10)) + '" />',
        '    </div>',
        '    <div>',
        '      <label class="type-footnote" style="display:block;color:var(--label-secondary);margin-bottom:3px;" for="rc-ins-move-time">Jam (WIB)</label>',
        '      <input type="time" id="rc-ins-move-time" class="apple-input tabular-nums" style="min-height:44px;" value="' + escapeHtml(curTimeVal) + '" />',
        '    </div>',
        '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-ins-move-apply-btn" style="min-height:44px;padding:8px 12px;">Terapkan</button>',
        '  </div>',
        '  <div style="display:flex;flex-wrap:wrap;gap:6px;">',
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-ins-convert-tb-btn" style="flex:1;min-height:44px;">Jadikan Timebox</button>',
        '    <button type="button" class="apple-btn apple-btn-danger apple-btn-sm" id="rc-ins-delete-cal-btn" style="min-height:44px;">Hapus Agenda</button>',
        '  </div>',
        '</div>'
      ].join('\n');
    }
    if (item.summary && cType !== 'recruitment') {
      sectionsHtml += renderNarrativeBlock('Ringkasan', item.summary, 'var(--apple-blue)');
    }
    if (item.requirement || item.benefit || item.notes) {
      var fastNotes = [item.requirement, item.benefit, item.notes].filter(Boolean).join('\n• ');
      sectionsHtml += renderNarrativeBlock('Syarat & Rincian Jalur', '• ' + fastNotes, 'var(--accent-primary)');
    }

    var savedNote = (st.customNotes && st.customNotes[itemId]) || '';
    var hasValidUrl = item.url && /^https?:\/\//i.test(String(item.url));
    var statuses = [
      { key: 'planned', label: 'Planned' },
      { key: 'in_progress', label: 'In Progress' },
      { key: 'completed', label: 'Completed' },
      { key: 'archived', label: 'Archived' }
    ];

    RC_SAFE_DOM.setSafeHtml(drawer, [
      '<div class="rc-inspector-header">',
      '  <div class="rc-inspector-grabber" aria-hidden="true"></div>',
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
      '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">',
      '      <span class="apple-pill ' + catInfo.pill + '">' + escapeHtml(catInfo.label) + '</span>',
      (cType === 'calendar' && item.origin === 'auto-xlsx' ? '<span class="apple-pill pill-green pill-compact">Auto .xlsx</span>' : ''),
      (cType === 'calendar' && item.batchId ? '<span class="apple-pill pill-compact tabular-nums" title="Batch ID">' + escapeHtml(item.batchId) + '</span>' : ''),
      (rankOrNo ? '<span class="apple-pill tabular-nums">' + escapeHtml(rankOrNo) + '</span>' : ''),
      '    </div>',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" id="rc-inspector-close-btn" aria-label="Tutup Inspector">' + global.RC_ICONS.close + '</button>',
      '  </div>',
      '  <h2 class="type-title-3" style="margin:2px 0 0 0;">' + escapeHtml(title) + '</h2>',
      (subtitle ? '<div class="type-subheadline" style="color:var(--label-secondary);">' + escapeHtml(subtitle) + '</div>' : ''),
      (tracksSource ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:2px;">' + trackBadgeHtml(tracksSource) + '</div>' : ''),
      '</div>',
      '<div class="rc-inspector-body">',
      '  <div>',
      '    <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:6px;">Status Eksekusi</div>',
      '    <div class="rc-segmented" id="rc-inspector-status-seg" style="width:100%;justify-content:space-between;">',
      '      <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      statuses.map(function (sOpt) {
        var isAct = currentStatus === sOpt.key;
        return '<button type="button" class="rc-segmented-btn' + (isAct ? ' active' : '') + '" style="flex:1;" data-ins-status="' + sOpt.key + '" aria-selected="' + (isAct ? 'true' : 'false') + '">' + sOpt.label + '</button>';
      }).join(''),
      '    </div>',
      '  </div>',
      renderMetaGridCells(metaPairs),
      studyTrackerHtml,
      calMoveBarHtml,
      sectionsHtml,
      '  <div style="display:flex;flex-wrap:wrap;gap:8px;">',
      '    <button type="button" class="apple-btn apple-btn-secondary" style="flex:1;" id="rc-ins-timebox-btn">' + global.RC_ICONS.clock + '<span>Jadwalkan ke Timebox</span></button>',
      (hasValidUrl
        ? '<a href="' + escapeHtml(RC_SAFE_DOM.sanitizeUrl(item.url)) + '" target="_blank" rel="noopener noreferrer nofollow" class="apple-btn apple-btn-primary" style="flex:1;"><span>Buka Portal Resmi</span>' + global.RC_ICONS.externalLink + '</a>'
        : ''),
      '  </div>',
      '  <div>',
      '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">',
      '      <label class="type-caption-2" style="color:var(--label-secondary);" for="rc-ins-note-area">Catatan Pribadi Restu</label>',
      '      <span class="type-footnote" id="rc-ins-note-saved" style="color:var(--accent-primary);opacity:0;transition:opacity 200ms ease;">Tersimpan otomatis</span>',
      '    </div>',
      '    <textarea id="rc-ins-note-area" class="apple-textarea" placeholder="Tulis strategi, link dokumen, atau target pribadi untuk item ini…">' + escapeHtml(savedNote) + '</textarea>',
      '  </div>',
      '</div>'
    ].join('\n'));

    backdrop.classList.add('open');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    setMobileSheetDepth(true);
    bindBottomSheetSwipe(drawer, closeInspector);

    var segEl = document.getElementById('rc-inspector-status-seg');
    initSegmentedControl(segEl);

    var closeBtn = document.getElementById('rc-inspector-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeInspector);

    drawer.querySelectorAll('[data-ins-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextStatus = btn.getAttribute('data-ins-status');
        setStoreItemStatus(itemId, nextStatus);
        refreshActiveView();
        showToast('Status diperbarui: ' + nextStatus.replace('_', ' '));
      });
    });

    /* Certification Hours & Credential Vault Binding */
    if (cType === 'certification') {
      var targetH = Number(item.studyHours) || 20;
      var hoursInput = document.getElementById('rc-ins-hours-input');
      var hoursSlider = document.getElementById('rc-ins-hours-slider');
      var hoursBar = document.getElementById('rc-ins-hours-bar');
      var hoursLabel = document.getElementById('rc-ins-hours-label');

      var updateHoursUI = function (newH) {
        var clamped = Math.max(0, Math.round(Number(newH) * 10) / 10);
        setStoreStudyHours(itemId, clamped);
        var pctVal = Math.min(100, Math.round((clamped / targetH) * 100));
        if (hoursInput) hoursInput.value = String(clamped);
        if (hoursSlider) {
          if (clamped > Number(hoursSlider.max)) hoursSlider.max = String(Math.ceil(clamped));
          hoursSlider.value = String(clamped);
        }
        if (hoursBar) hoursBar.style.width = pctVal + '%';
        if (hoursLabel) RC_SAFE_DOM.setSafeHtml(hoursLabel, '<strong>' + clamped + '</strong> / ' + targetH + ' jam (' + pctVal + '%)');
      };

      drawer.querySelectorAll('[data-hours-delta]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var delta = Number(btn.getAttribute('data-hours-delta')) || 0;
          updateHoursUI(getStoreStudyHours(itemId) + delta);
        });
      });

      if (hoursSlider) {
        hoursSlider.addEventListener('input', function () {
          updateHoursUI(hoursSlider.value);
        });
      }

      if (hoursInput) {
        hoursInput.addEventListener('change', function () {
          updateHoursUI(hoursInput.value);
        });
      }

      var sObjCert = getStore();
      var saveCred = function () {
        if (!sObjCert || typeof sObjCert.setCertCredential !== 'function') return;
        var cidEl = document.getElementById('rc-ins-cred-id');
        var cdtEl = document.getElementById('rc-ins-cred-date');
        var cexpEl = document.getElementById('rc-ins-cred-exp');
        sObjCert.setCertCredential(itemId, {
          credId: cidEl ? cidEl.value : '',
          examDate: cdtEl ? cdtEl.value : '',
          expiry: cexpEl ? cexpEl.value : ''
        });
      };
      ['rc-ins-cred-id', 'rc-ins-cred-date', 'rc-ins-cred-exp'].forEach(function (elId) {
        var el = document.getElementById(elId);
        if (el) el.addEventListener('change', saveCred);
      });
    } else if (cType === 'competition') {
      var sObjComp = getStore();
      drawer.querySelectorAll('[data-comp-stage]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var stg = btn.getAttribute('data-comp-stage');
          if (sObjComp && typeof sObjComp.setCompChecklist === 'function') {
            sObjComp.setCompChecklist(itemId, { stage: stg });
            openInspector('competition', itemId, item);
            showToast('Tahap kompetisi: ' + stg);
          }
        });
      });
      drawer.querySelectorAll('[data-comp-step]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var idx = Number(cb.getAttribute('data-comp-step'));
          var stNow = getState();
          var curComp = (stNow.compChecklists && stNow.compChecklists[itemId]) || { stage: 'Planned', steps: [false, false, false, false, false] };
          var nextSteps = curComp.steps.slice(0, 5);
          while (nextSteps.length < 5) nextSteps.push(false);
          nextSteps[idx] = !!cb.checked;
          if (sObjComp && typeof sObjComp.setCompChecklist === 'function') {
            sObjComp.setCompChecklist(itemId, { steps: nextSteps });
            var lblSpan = cb.parentElement ? cb.parentElement.querySelector('span') : null;
            if (lblSpan) {
              lblSpan.style.textDecoration = cb.checked ? 'line-through' : '';
              lblSpan.style.color = cb.checked ? 'var(--label-secondary)' : '';
            }
            var cntEl = document.getElementById('rc-ins-comp-done');
            if (cntEl) cntEl.textContent = nextSteps.filter(Boolean).length + ' / 5 Selesai';
          }
        });
      });
    } else if (cType === 'internship') {
      var sObjInt = getStore();
      var stageSel = document.getElementById('rc-ins-int-stage');
      if (stageSel) {
        stageSel.addEventListener('change', function () {
          if (sObjInt && typeof sObjInt.setInternshipPipeline === 'function') {
            sObjInt.setInternshipPipeline(itemId, { stage: stageSel.value });
            showToast('Tahap pipeline diperbarui');
          }
        });
      }
      drawer.querySelectorAll('[data-int-doc]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var dKey = cb.getAttribute('data-int-doc');
          if (sObjInt && typeof sObjInt.toggleInternshipDoc === 'function') {
            sObjInt.toggleInternshipDoc(itemId, dKey);
            var lblSpan = cb.parentElement ? cb.parentElement.querySelector('span') : null;
            if (lblSpan) {
              lblSpan.style.textDecoration = cb.checked ? 'line-through' : '';
              lblSpan.style.color = cb.checked ? 'var(--label-secondary)' : '';
            }
            var cntEl = document.getElementById('rc-ins-int-done');
            if (cntEl) {
              var checkedNow = drawer.querySelectorAll('[data-int-doc]:checked').length;
              cntEl.textContent = checkedNow + ' / 5 Siap';
            }
          }
        });
      });
    }

    /* Quick Move Bar & Delete Bindings for Custom / Auto .xlsx Calendar Events */
    if (isMovableCal) {
      var shiftIsoDay = function (isoStr, deltaDays) {
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoStr || ''));
        if (!m) return isoStr;
        var dt = new Date(Date.UTC(parseInt(m[1], 10), parseInt(m[2], 10) - 1, parseInt(m[3], 10) + deltaDays));
        return dt.getUTCFullYear() + '-' + String(dt.getUTCMonth() + 1).padStart(2, '0') + '-' + String(dt.getUTCDate()).padStart(2, '0');
      };
      var applyCalMove = function (nextDate, nextTime) {
        if (global.RC_CALENDAR && typeof global.RC_CALENDAR.moveCustomEvent === 'function') {
          var updatedEv = global.RC_CALENDAR.moveCustomEvent(itemId, nextDate, nextTime);
          if (updatedEv) openInspector('calendar', itemId, updatedEv);
        }
      };
      var mPrev = document.getElementById('rc-ins-move-prev-btn');
      if (mPrev) mPrev.addEventListener('click', function () {
        var dtIn = document.getElementById('rc-ins-move-date');
        var tmIn = document.getElementById('rc-ins-move-time');
        applyCalMove(shiftIsoDay((dtIn && dtIn.value) || item.date, -1), tmIn ? tmIn.value : undefined);
      });
      var mNext = document.getElementById('rc-ins-move-next-btn');
      if (mNext) mNext.addEventListener('click', function () {
        var dtIn = document.getElementById('rc-ins-move-date');
        var tmIn = document.getElementById('rc-ins-move-time');
        applyCalMove(shiftIsoDay((dtIn && dtIn.value) || item.date, 1), tmIn ? tmIn.value : undefined);
      });
      var mApp = document.getElementById('rc-ins-move-apply-btn');
      if (mApp) mApp.addEventListener('click', function () {
        var dtIn = document.getElementById('rc-ins-move-date');
        var tmIn = document.getElementById('rc-ins-move-time');
        applyCalMove(dtIn ? dtIn.value : item.date, tmIn ? tmIn.value : '');
      });
      var cvBtn = document.getElementById('rc-ins-convert-tb-btn');
      if (cvBtn) cvBtn.addEventListener('click', function () {
        if (global.RC_CALENDAR && typeof global.RC_CALENDAR.convertEventToTimebox === 'function') {
          global.RC_CALENDAR.convertEventToTimebox(itemId);
          closeInspector();
        }
      });
      var delCalBtn = document.getElementById('rc-ins-delete-cal-btn');
      var delCalArmed = false;
      if (delCalBtn) delCalBtn.addEventListener('click', function () {
        if (!delCalArmed) {
          delCalArmed = true;
          delCalBtn.textContent = 'Yakin Hapus?';
          return;
        }
        if (global.RC_CALENDAR && typeof global.RC_CALENDAR.deleteCustomEventWithUndo === 'function') {
          global.RC_CALENDAR.deleteCustomEventWithUndo(itemId);
        }
        closeInspector();
      });
    }

    /* Schedule to Timebox Button */
    var tbBtn = document.getElementById('rc-ins-timebox-btn');
    if (tbBtn) {
      tbBtn.addEventListener('click', function () {
        openQuickTimeboxModal({
          title: title,
          category: catInfo.label,
          date: item.date || undefined,
          durationMin: 90,
          notes: subtitle || '',
          linkedEventId: itemId
        });
      });
    }

    /* Auto-saving Personal Notes */
    var noteArea = document.getElementById('rc-ins-note-area');
    var savedBadge = document.getElementById('rc-ins-note-saved');
    if (noteArea) {
      noteArea.addEventListener('input', function () {
        clearTimeout(_noteDebounceTimer);
        _noteDebounceTimer = setTimeout(function () {
          setStoreCustomNote(itemId, noteArea.value);
          if (savedBadge) {
            savedBadge.style.opacity = '1';
            setTimeout(function () { savedBadge.style.opacity = '0'; }, 1600);
          }
        }, 250);
      });
    }
  }

  global.RC_INSPECTOR = {
    open: openInspector,
    close: closeInspector
  };

  /* ------------------------------------------------------------------------
     14. Zero-Trust Liquid Glass Auth + Zero-Knowledge Vault Gate
     ------------------------------------------------------------------------ */
  var _vaultLockHookBound = false;

  function isSessionAuthenticated() {
    if (global.self !== global.top) return false;
    var vaultOk = Boolean(global.RC_CRYPTO_VAULT && global.RC_CRYPTO_VAULT.isUnlocked());
    var hasApi = Boolean(global.RC_AUTH_CLIENT && global.RC_AUTH_CLIENT.getApiBase());
    var authOk = hasApi ? Boolean(global.RC_AUTH_CLIENT && global.RC_AUTH_CLIENT.isAuthenticated()) : true;
    return vaultOk && authOk;
  }

  function clearDecryptedRuntimeState() {
    if (global.RC_DATA) {
      global.RC_DATA.profile = {};
      global.RC_DATA.calendarEvents = [];
      global.RC_DATA.avatarDataUri = '';
    }
    global.RC_AVATAR_DATA_URI = RC_DEFAULT_AVATAR_URI;
    if (global.RC_AUTH_CLIENT) global.RC_AUTH_CLIENT.clearSession();
    document.documentElement.classList.add('rc-auth-locked');
    var shell = document.getElementById('app-shell');
    if (shell) {
      shell.inert = true;
      shell.setAttribute('inert', '');
      shell.setAttribute('aria-hidden', 'true');
    }
  }

  function unlockAppFromAuth(overlayEl) {
    if (global.self !== global.top) return;
    Promise.resolve().then(function () {
      if (global.RC_CRYPTO_VAULT && global.RC_CRYPTO_VAULT.isUnlocked()) {
        return global.RC_CRYPTO_VAULT.hydrateRamKvFromIdb().then(function () {
          return global.RC_CRYPTO_VAULT.purgeLegacyPlaintextStorage();
        });
      }
    }).then(function () {
      if (global.RC_SYNC && typeof global.RC_SYNC.init === 'function') {
        return Promise.resolve(global.RC_SYNC.init()).then(function () {
          if (global.RC_SYNC.loadEncryptedSyncState) global.RC_SYNC.loadEncryptedSyncState();
          if (global.RC_SYNC.hydratePrivateSeedToRuntime) global.RC_SYNC.hydratePrivateSeedToRuntime();
          if (global.RC_STORE && typeof global.RC_STORE.reloadFromVault === 'function') global.RC_STORE.reloadFromVault();
          if (global.RC_AUTH_CLIENT && global.RC_AUTH_CLIENT.isAuthenticated()) {
            if (typeof global.RC_SYNC.syncNow === 'function') global.RC_SYNC.syncNow('login');
            if (global.RC_CAL_DB && typeof global.RC_CAL_DB.syncFromCloud === 'function') {
              global.RC_CAL_DB.syncFromCloud({ reason: 'login' });
            }
          }
        });
      }
    }).then(function () {
      document.documentElement.classList.remove('rc-auth-locked');
      var shell = document.getElementById('app-shell');
      if (shell) {
        shell.inert = false;
        shell.removeAttribute('inert');
        shell.removeAttribute('aria-hidden');
      }
      if (overlayEl) {
        overlayEl.classList.add('is-unlocking');
        overlayEl.setAttribute('aria-hidden', 'true');
        setTimeout(function () {
          overlayEl.classList.remove('is-visible', 'is-unlocking');
          RC_SAFE_DOM.clearEl(overlayEl);
        }, 360);
      }
      renderSidebar();
      renderMobileTabbar();
      refreshActiveView();
    }).catch(function () {});
  }

  function initAuthGate() {
    if (global.self !== global.top) return;
    if (!_vaultLockHookBound && global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.onLock === 'function') {
      _vaultLockHookBound = true;
      global.RC_CRYPTO_VAULT.onLock(function (reason) {
        clearDecryptedRuntimeState();
        initAuthGate();
        if (reason === 'idle_timeout_30m') {
          showToast('Sesi dikunci otomatis (idle 30 menit)', 'info');
        }
      });
    }

    var overlayEl = document.getElementById('auth-gate-overlay');
    var shell = document.getElementById('app-shell');
    if (isSessionAuthenticated()) {
      document.documentElement.classList.remove('rc-auth-locked');
      if (shell) {
        shell.inert = false;
        shell.removeAttribute('inert');
        shell.removeAttribute('aria-hidden');
      }
      if (overlayEl) {
        overlayEl.classList.remove('is-visible', 'is-unlocking');
        overlayEl.setAttribute('aria-hidden', 'true');
        RC_SAFE_DOM.clearEl(overlayEl);
      }
      return;
    }

    document.documentElement.classList.add('rc-auth-locked');
    if (shell) {
      shell.inert = true;
      shell.setAttribute('inert', '');
      shell.setAttribute('aria-hidden', 'true');
    }
    if (!overlayEl) return;

    var curApiUrl = global.RC_AUTH_CLIENT ? global.RC_AUTH_CLIENT.getApiBase() : '';
    var apiConfigured = Boolean(curApiUrl);
    var alreadyAuthed = Boolean(global.RC_AUTH_CLIENT && global.RC_AUTH_CLIENT.isAuthenticated());
    var eyeClosedSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
    var eyeOpenSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.77 21.77 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 7 11 7a21.8 21.8 0 0 1-2.16 3.19"/><line x1="2" y1="2" x2="22" y2="22"/></svg>';

    var existingMeta = [];
    Promise.resolve().then(function () {
      if (global.RC_CRYPTO_VAULT && global.RC_CRYPTO_VAULT.idbGetAllRaw) {
        return global.RC_CRYPTO_VAULT.idbGetAllRaw('vault_meta');
      }
      return [];
    }).then(function (metaList) {
      existingMeta = Array.isArray(metaList) ? metaList : [];
      var hasLocalVault = existingMeta.some(function (m) {
        return m && (m.key === 'vault_header' || m.id === 'vault_header');
      });

      RC_SAFE_DOM.setSafeHtml(overlayEl, [
        '<section class="rc-auth-card" id="rc-auth-card" aria-labelledby="rc-auth-title">',
        '  <div class="rc-auth-header">',
        '    <div class="rc-auth-logo"><img src="' + global.RC_LOGO_DATA_URI + '" width="52" height="52" alt="" aria-hidden="true" style="display:block;width:100%;height:100%;object-fit:contain;" /></div>',
        '    <h1 class="rc-auth-title" id="rc-auth-title">RESTU COMPASS</h1>',
        '    <div style="font-size:12px;color:var(--label-secondary);text-align:center;margin-top:4px;">Zero-Trust Auth &amp; Zero-Knowledge AES-256-GCM Vault</div>',
        '  </div>',
        '  <form class="rc-auth-form" id="rc-auth-form" novalidate>',
        (apiConfigured && !alreadyAuthed ? [
          '    <button type="button" class="apple-btn apple-btn-secondary" id="rc-auth-passkey-btn" style="width:100%;justify-content:center;">Masuk dengan Passkey (Face ID / Touch ID)</button>',
          '    <div class="rc-auth-field">',
          '      <label class="rc-auth-label" for="rc-auth-email">Email Akun</label>',
          '      <input type="email" class="rc-auth-input" id="rc-auth-email" name="email" placeholder="Email pemilik" autocomplete="username" autocapitalize="off" spellcheck="false" />',
          '    </div>',
          '    <div class="rc-auth-field">',
          '      <label class="rc-auth-label" for="rc-auth-password">Password Server</label>',
          '      <div class="rc-auth-input-wrap">',
          '        <input type="password" class="rc-auth-input has-toggle" id="rc-auth-password" name="password" placeholder="Password autentikasi" autocomplete="current-password" />',
          '        <button type="button" class="rc-auth-eye-btn" id="rc-auth-eye" aria-label="Tampilkan password">' + eyeClosedSvg + '</button>',
          '      </div>',
          '    </div>',
          '    <div class="rc-auth-field">',
          '      <label class="rc-auth-label" for="rc-auth-totp">Kode MFA TOTP (6 Digit)</label>',
          '      <input type="text" inputmode="numeric" maxlength="6" class="rc-auth-input" id="rc-auth-totp" name="totp" placeholder="000000" autocomplete="one-time-code" />',
          '    </div>'
        ].join('\n') : ''),
        '    <div class="rc-auth-field">',
        '      <label class="rc-auth-label" for="rc-auth-vault-pass">' + (hasLocalVault ? 'Master Vault Passphrase' : 'Buat Master Vault Passphrase (min 16 karakter)') + '</label>',
        '      <div class="rc-auth-input-wrap">',
        '        <input type="password" class="rc-auth-input has-toggle" id="rc-auth-vault-pass" name="vaultPass" placeholder="Minimal 16 karakter unik..." autocomplete="off" required />',
        '        <button type="button" class="rc-auth-eye-btn" id="rc-auth-vault-eye" aria-label="Tampilkan passphrase">' + eyeClosedSvg + '</button>',
        '      </div>',
        '    </div>',
        '    <details style="font-size:11.5px;color:var(--label-secondary);">',
        '      <summary style="cursor:pointer;">Opsi Lanjutan &amp; Zero-Trust API (Opsional)</summary>',
        '      <input type="url" class="rc-auth-input" id="rc-auth-api-url" placeholder="https://rc-api.subdomain.workers.dev" value="' + escapeHtml(curApiUrl) + '" style="margin-top:6px;font-size:12px;" />',
        (hasLocalVault ? '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-auth-reset-local-btn" style="margin-top:8px;width:100%;justify-content:center;color:var(--apple-red);">Reset Vault Lokal di Browser Ini</button>' : ''),
        '    </details>',
        '    <div class="rc-auth-error" id="rc-auth-error" role="alert"></div>',
        '    <div id="rc-auth-recovery-wrap" style="display:none;padding:10px;border-radius:10px;background:var(--bg-surface-secondary);font-size:11.5px;"></div>',
        '    <button type="submit" class="rc-auth-submit" id="rc-auth-submit">' + (hasLocalVault ? 'Buka Vault' : 'Inisialisasi Vault') + '</button>',
        '  </form>',
        '</section>'
      ].join('\n'));

      overlayEl.classList.add('is-visible');
      overlayEl.setAttribute('aria-hidden', 'false');

      var cardEl = document.getElementById('rc-auth-card');
      var formEl = document.getElementById('rc-auth-form');
      var emailEl = document.getElementById('rc-auth-email');
      var passEl = document.getElementById('rc-auth-password');
      var totpEl = document.getElementById('rc-auth-totp');
      var vaultEl = document.getElementById('rc-auth-vault-pass');
      var apiEl = document.getElementById('rc-auth-api-url');
      var errEl = document.getElementById('rc-auth-error');
      var passkeyBtn = document.getElementById('rc-auth-passkey-btn');

      function showErr(msg) {
        if (errEl) {
          errEl.textContent = msg;
          errEl.classList.add('is-open');
        }
        if (cardEl) {
          cardEl.classList.remove('is-shake');
          void cardEl.offsetWidth;
          cardEl.classList.add('is-shake');
        }
      }

      function clearError() {
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.remove('is-open');
        }
      }

      function bindEye(btnId, inp) {
        var b = document.getElementById(btnId);
        if (!b || !inp) return;
        b.addEventListener('click', function () {
          var reveal = inp.type === 'password';
          inp.type = reveal ? 'text' : 'password';
          RC_SAFE_DOM.setSafeHtml(b, reveal ? eyeOpenSvg : eyeClosedSvg);
        });
      }
      bindEye('rc-auth-eye', passEl);
      bindEye('rc-auth-vault-eye', vaultEl);

      if (apiEl) {
        apiEl.addEventListener('change', function () {
          if (!global.RC_AUTH_CLIENT) return;
          try {
            global.RC_AUTH_CLIENT.setApiBase(apiEl.value.trim());
            initAuthGate();
          } catch (e) {
            showErr((e && e.message) || 'URL API harus HTTPS');
          }
        });
      }

      var resetLocalBtn = document.getElementById('rc-auth-reset-local-btn');
      if (resetLocalBtn && global.RC_CRYPTO_VAULT) {
        var resetArmed = false;
        resetLocalBtn.addEventListener('click', function () {
          if (!resetArmed) {
            resetArmed = true;
            resetLocalBtn.textContent = 'Klik sekali lagi untuk konfirmasi reset Vault lokal';
            return;
          }
          global.RC_CRYPTO_VAULT.zeroTraceLogout().then(function () {
            initAuthGate();
          });
        });
      }

      if (passkeyBtn && global.RC_AUTH_CLIENT) {
        passkeyBtn.addEventListener('click', function () {
          clearError();
          var vPass = vaultEl ? vaultEl.value : '';
          global.RC_AUTH_CLIENT.loginWithPasskey({
            deviceId: global.RC_SYNC ? global.RC_SYNC.getDeviceId() : 'dev_web'
          }).then(function () {
            if (!vPass) {
              showErr('Passkey terverifikasi. Sekarang masukkan Master Vault Passphrase.');
              if (vaultEl) vaultEl.focus();
              return false;
            }
            return true;
          }).then(function (readyToUnlock) {
            if (!readyToUnlock || !global.RC_CRYPTO_VAULT) return;
            if (hasLocalVault) return global.RC_CRYPTO_VAULT.unlockWithPassphrase(vPass);
            return global.RC_CRYPTO_VAULT.createNewVault(vPass);
          }).then(function (unlocked) {
            if (unlocked) unlockAppFromAuth(overlayEl);
          }).catch(function (err) {
            showErr((err && err.message) || 'Autentikasi Passkey gagal.');
          });
        });
      }

      if (formEl) {
        formEl.addEventListener('submit', function (ev) {
          ev.preventDefault();
          clearError();
          var targetApi = apiEl ? apiEl.value.trim() : curApiUrl;
          if (targetApi && global.RC_AUTH_CLIENT && targetApi !== curApiUrl) {
            try {
              global.RC_AUTH_CLIENT.setApiBase(targetApi);
            } catch (e) {
              showErr((e && e.message) || 'URL API tidak valid');
              return;
            }
          }

          var vPass = vaultEl ? vaultEl.value : '';
          if (!vPass || vPass.length < 16) {
            showErr('Master Vault Passphrase wajib minimal 16 karakter.');
            if (vaultEl) vaultEl.focus();
            return;
          }

          var submitBtn = document.getElementById('rc-auth-submit');
          if (submitBtn) submitBtn.disabled = true;

          Promise.resolve().then(function () {
            if (targetApi && global.RC_AUTH_CLIENT && !global.RC_AUTH_CLIENT.isAuthenticated()) {
              var em = emailEl ? emailEl.value : '';
              var pw = passEl ? passEl.value : '';
              var otp = totpEl ? totpEl.value : '';
              if (!em || !pw || !otp) {
                throw new Error('Isi Email, Password Server, dan Kode MFA TOTP (6 digit).');
              }
              return global.RC_AUTH_CLIENT.loginWithPassword({
                email: em,
                password: pw,
                totpCode: otp,
                deviceId: global.RC_SYNC ? global.RC_SYNC.getDeviceId() : 'dev_web'
              });
            }
          }).then(function () {
            if (!global.RC_CRYPTO_VAULT) throw new Error('CryptoVault belum tersedia.');
            if (hasLocalVault) {
              return global.RC_CRYPTO_VAULT.unlockWithPassphrase(vPass).then(function () {
                unlockAppFromAuth(overlayEl);
              });
            }
            return global.RC_CRYPTO_VAULT.createNewVault(vPass).then(function (kit) {
              var recBox = document.getElementById('rc-auth-recovery-wrap');
              if (recBox && kit && Array.isArray(kit.recoveryWords)) {
                recBox.style.display = 'block';
                RC_SAFE_DOM.setSafeHtml(recBox,
                  '<div style="font-weight:700;margin-bottom:4px;">Emergency Recovery Kit (24 Kata):</div>' +
                  '<div style="word-break:break-word;margin-bottom:8px;">' + escapeHtml(kit.recoveryWords.join(' ')) + '</div>' +
                  '<button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-auth-recovery-ok">Saya Sudah Menyimpan &amp; Masuk</button>'
                );
                var okBtn = document.getElementById('rc-auth-recovery-ok');
                if (okBtn) {
                  okBtn.addEventListener('click', function () {
                    unlockAppFromAuth(overlayEl);
                  });
                  return;
                }
              }
              unlockAppFromAuth(overlayEl);
            });
          }).catch(function (err) {
            showErr((err && err.message) || 'Autentikasi atau dekripsi Vault gagal.');
          }).finally(function () {
            if (submitBtn) submitBtn.disabled = false;
          });
        });
      }

      setTimeout(function () {
        if (vaultEl && alreadyAuthed) vaultEl.focus();
        else if (emailEl) emailEl.focus();
        else if (vaultEl) vaultEl.focus();
      }, 60);
    });
  }

  /* ------------------------------------------------------------------------
     15. Global Bootstrapper (boot)
     ------------------------------------------------------------------------ */
  var _booted = false;
  var _lastSnapshot = null;

  function ensureFavicon() {
    var existing = document.querySelector('link[rel="icon"]');
    if (!existing) {
      existing = document.createElement('link');
      existing.rel = 'icon';
      existing.type = 'image/svg+xml';
      document.head.appendChild(existing);
    }
    if (!existing.href || existing.href.indexOf('data:image/svg+xml') === -1) {
      existing.href = global.RC_LOGO_DATA_URI;
    }
  }

  function bindGlobalListeners() {
    var inspBackdrop = document.getElementById('inspector-backdrop');
    if (inspBackdrop) inspBackdrop.addEventListener('click', closeInspector);

    var spotBackdrop = document.getElementById('spotlight-backdrop');
    if (spotBackdrop) spotBackdrop.addEventListener('click', closeSpotlight);

    var qbBackdrop = document.getElementById('quickbox-backdrop');
    if (qbBackdrop) qbBackdrop.addEventListener('click', closeQuickTimeboxModal);

    var sheetBackdrop = document.getElementById('mobile-sheet-backdrop');
    if (sheetBackdrop) sheetBackdrop.addEventListener('click', closeDatabasesActionSheet);

    var syncBackdrop = document.getElementById('sync-backdrop');
    if (syncBackdrop) syncBackdrop.addEventListener('click', closeCloudSyncModal);

    global.addEventListener('rc:sync:status', function (ev) {
      updateSyncPillsUI(ev && ev.detail ? ev.detail : null);
    });
    document.addEventListener('rc-sync-status', function (ev) {
      updateSyncPillsUI(ev && ev.detail ? ev.detail : null);
    });

    var mobBackdrop = document.getElementById('sidebar-mobile-backdrop');
    if (mobBackdrop) {
      mobBackdrop.addEventListener('click', function () {
        var shell = document.getElementById('app-shell');
        if (shell) shell.classList.remove('sidebar-mobile-open');
      });
    }

    document.addEventListener('click', function (ev) {
      var navBtn = ev.target && ev.target.closest ? ev.target.closest('[data-rc-nav]') : null;
      if (navBtn) {
        var nv = navBtn.getAttribute('data-rc-nav');
        if (nv) navigate(nv);
        return;
      }
      var kpiExp = ev.target && ev.target.closest ? ev.target.closest('.rc-kpi-card[data-kpi-expandable]') : null;
      if (kpiExp && !(ev.target.closest && ev.target.closest('button, a, select, input'))) {
        kpiExp.classList.toggle('is-expanded');
        kpiExp.setAttribute('aria-expanded', kpiExp.classList.contains('is-expanded') ? 'true' : 'false');
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (document.documentElement.classList.contains('rc-auth-locked')) return;
      if ((ev.metaKey || ev.ctrlKey) && String(ev.key).toLowerCase() === 'k') {
        ev.preventDefault();
        var spotModal = document.getElementById('spotlight-modal');
        if (spotModal && spotModal.classList.contains('open')) {
          closeSpotlight();
        } else {
          openSpotlight();
        }
        return;
      }

      if (ev.key === 'Escape') {
        var spot = document.getElementById('spotlight-modal');
        if (spot && spot.classList.contains('open')) { closeSpotlight(); return; }
        var qb = document.getElementById('quickbox-modal');
        if (qb && qb.classList.contains('open')) { closeQuickTimeboxModal(); return; }
        var sy = document.getElementById('sync-modal');
        if (sy && sy.classList.contains('open')) { closeCloudSyncModal(); return; }
        var sheet = document.getElementById('mobile-sheet-modal');
        if (sheet && sheet.classList.contains('open')) { closeDatabasesActionSheet(); return; }
        var insp = document.getElementById('inspector-drawer');
        if (insp && insp.classList.contains('open')) { closeInspector(); return; }
        var shell = document.getElementById('app-shell');
        if (shell && shell.classList.contains('sidebar-mobile-open')) {
          shell.classList.remove('sidebar-mobile-open');
        }
      }
    });

    global.addEventListener('hashchange', function () {
      if (_isInternalNav) return;
      var hashView = String(global.location.hash || '').replace(/^#/, '').trim();
      if (hashView && VIEW_META[hashView]) {
        navigate(hashView, { preserveScroll: false });
      }
    });
  }

  function snapshotState(st) {
    return {
      theme: st.theme,
      activeView: st.activeView,
      globalTrackFilter: st.globalTrackFilter,
      statusesJson: JSON.stringify(st.itemStatuses || {}),
      certHoursJson: JSON.stringify(st.certStudyHours || {}),
      tbJson: JSON.stringify(st.timeboxBlocks || []),
      vaultJson: JSON.stringify(st.documentVault || {}),
      skdJson: JSON.stringify(st.skdSim || {}),
      tpdJson: JSON.stringify(st.tpdSim || {}),
      shlJson: JSON.stringify(st.shlSim || {}),
      orgSimJson: JSON.stringify(st.orgSimulatorRoles || {}),
      orgH30Json: JSON.stringify(st.orgH30Checklist || {}),
      upNextJson: JSON.stringify(st.upNextDone || {}),
      compChkJson: JSON.stringify(st.compChecklists || {}),
      customCompJson: JSON.stringify(st.customCompetitions || []),
      certCredJson: JSON.stringify(st.certCredentials || {}),
      pbChkJson: JSON.stringify(st.playbookChecklists || {}),
      pbAudJson: JSON.stringify(st.playbookAuditScores || {}),
      langJson: JSON.stringify(st.languageScores || {}),
      intPipeJson: JSON.stringify(st.internshipPipeline || {}),
      intChkJson: JSON.stringify(st.internshipChecklists || {}),
      sksSimJson: JSON.stringify(st.sksSimulator || {})
    };
  }

  function boot() {
    if (global.self !== global.top || global.__RC_FRAME_BLOCKED) return;
    if (_booted) return;
    _booted = true;

    ensureFavicon();

    var initialState = getState();
    applyThemeToDOM(initialState.theme);

    var hashView = String(global.location.hash || '').replace(/^#/, '').trim();
    var startView = !isSessionAuthenticated()
      ? 'dashboard'
      : ((hashView && VIEW_META[hashView])
        ? hashView
        : (VIEW_META[initialState.activeView] ? initialState.activeView : 'dashboard'));

    setStoreActiveView(startView);
    _lastSnapshot = snapshotState(getState());

    bindGlobalListeners();
    renderSidebar();
    renderMobileTabbar();

    var s = getStore();
    if (s && typeof s.subscribe === 'function') {
      s.subscribe(function (nextState) {
        var cur = nextState || getState();
        var nextSnap = snapshotState(cur);
        var prev = _lastSnapshot || {};
        _lastSnapshot = nextSnap;

        if (nextSnap.activeView !== prev.activeView) {
          if (_insideNavigate) return;
          if (nextSnap.theme !== prev.theme) applyThemeToDOM(nextSnap.theme);
          renderSidebar();
          renderMobileTabbar();
          renderCurrentView();
          return;
        }
        if (nextSnap.theme !== prev.theme) {
          if (_insideThemeToggle) return;
          applyThemeToDOM(nextSnap.theme);
          renderSidebar();
          refreshActiveView();
          return;
        }
        if (nextSnap.globalTrackFilter !== prev.globalTrackFilter) {
          renderSidebar();
          refreshActiveView();
          return;
        }
        if (
          nextSnap.statusesJson !== prev.statusesJson ||
          nextSnap.certHoursJson !== prev.certHoursJson ||
          nextSnap.tbJson !== prev.tbJson ||
          nextSnap.vaultJson !== prev.vaultJson ||
          nextSnap.skdJson !== prev.skdJson ||
          nextSnap.tpdJson !== prev.tpdJson ||
          nextSnap.shlJson !== prev.shlJson ||
          nextSnap.orgSimJson !== prev.orgSimJson ||
          nextSnap.orgH30Json !== prev.orgH30Json ||
          nextSnap.upNextJson !== prev.upNextJson ||
          nextSnap.compChkJson !== prev.compChkJson ||
          nextSnap.customCompJson !== prev.customCompJson ||
          nextSnap.certCredJson !== prev.certCredJson ||
          nextSnap.pbChkJson !== prev.pbChkJson ||
          nextSnap.pbAudJson !== prev.pbAudJson ||
          nextSnap.langJson !== prev.langJson ||
          nextSnap.intPipeJson !== prev.intPipeJson ||
          nextSnap.intChkJson !== prev.intChkJson ||
          nextSnap.sksSimJson !== prev.sksSimJson
        ) {
          var vc = document.getElementById('view-container');
          var activeEl = document.activeElement;
          var editingInsideView = vc && activeEl && vc.contains(activeEl) && /^(INPUT|TEXTAREA|SELECT)$/.test(activeEl.tagName);
          if (!editingInsideView) {
            refreshActiveView();
          }
        }
      });
    }

    if (isSessionAuthenticated()) {
      renderCurrentView();
    }
    if (global.RC_MOTION && typeof global.RC_MOTION.init === 'function') {
      global.RC_MOTION.init();
    }
    initAuthGate();
  }

  /* ------------------------------------------------------------------------
     16. Public Export (window.RC_UI)
     ------------------------------------------------------------------------ */
  global.RC_UI = {
    escapeHtml: escapeHtml,
    formatIDR: formatIDR,
    formatCompactIDR: formatCompactIDR,
    trackLabel: trackLabel,
    matchesGlobalTrack: matchesGlobalTrack,
    trackBadgeHtml: trackBadgeHtml,
    categoryMeta: categoryMeta,
    showToast: showToast,
    initSegmentedControl: initSegmentedControl,
    navigate: navigate,
    refreshActiveView: refreshActiveView,
    renderSidebar: renderSidebar,
    renderMobileTabbar: renderMobileTabbar,
    openDatabasesActionSheet: openDatabasesActionSheet,
    closeDatabasesActionSheet: closeDatabasesActionSheet,
    openSpotlight: openSpotlight,
    closeSpotlight: closeSpotlight,
    openQuickTimeboxModal: openQuickTimeboxModal,
    closeQuickTimeboxModal: closeQuickTimeboxModal,
    openCloudSyncModal: openCloudSyncModal,
    closeCloudSyncModal: closeCloudSyncModal,
    openAutoCalendarModal: openAutoCalendarModal,
    triggerDownloadBlob: triggerDownloadBlob,
    boot: boot
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    setTimeout(boot, 0);
  }
})(window);
