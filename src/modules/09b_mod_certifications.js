/* ==========================================================================
   RESTU COMPASS · Modul 5: Certification Database & Apple Credential Wallet
   Registers: window.RC_VIEWS.certifications(rootEl, store)
   Canonical Data: window.RC_DATA.certifications (20 items: CERT-01..CERT-20)
   ========================================================================== */
(function (global) {
  'use strict';

  global.RC_VIEWS = global.RC_VIEWS || {};

  var MODULE_STYLE_ID = 'rc-style-certifications';
  var TARGET_CORE_HOURS = 795;

  var CRITICAL_LICENSES = [
    { id: 'CERT-01', short: 'BMC' },
    { id: 'CERT-02', short: 'PL-300' },
    { id: 'CERT-04', short: 'FMVA' },
    { id: 'CERT-09', short: 'Brevet AB' },
    { id: 'CERT-11', short: 'WMI' },
    { id: 'CERT-12', short: 'CFA L1' }
  ];

  var LADDER_STAGES = [
    {
      key: 'sem2',
      stepNo: 1,
      semLabel: 'Sem 2',
      title: 'Foundation',
      period: 'Jan–Mei 2027',
      expectedCount: 1,
      ids: ['CERT-01'],
      accent: '#D99B00',
      note: 'Akses Terminal Bloomberg Perpus UNAIR (100% Gratis) · fondasi riset KBMK & pasar modal.',
      prereqNext: 'Menjadi bekal riset untuk analitik Sem 3'
    },
    {
      key: 'sem3',
      stepNo: 2,
      semLabel: 'Sem 3',
      title: 'Analytics & Simulations',
      period: 'Jul–Des 2027',
      expectedCount: 2,
      ids: ['CERT-02', 'CERT-03'],
      accent: '#007AFF',
      note: 'Sertifikasi Microsoft BI (PL-300) + 5 simulasi firma global Forage sebelum masuk pemodelan berat.',
      prereqNext: 'Forage IB/M&A membuka akselerasi FMVA Sem 4'
    },
    {
      key: 'sem4',
      stepNo: 3,
      semLabel: 'Sem 4',
      title: 'Modeling, ERP & Capital Market',
      period: 'Jan–Jun 2028',
      expectedCount: 4,
      ids: ['CERT-04', 'CERT-05', 'CERT-06', 'CERT-07'],
      accent: '#007AFF',
      note: 'Program Besar FMVA + ERP SAP S/4HANA #1 + Alteryx SparkED + Sekolah Pasar Modal BEI.',
      prereqNext: 'SPM BEI & FMVA menjadi landasan WMI OJK Sem 6'
    },
    {
      key: 'sem5',
      stepNo: 4,
      semLabel: 'Sem 5',
      title: 'Tax & Enterprise Cloud',
      period: 'Jul–Des 2028',
      expectedCount: 3,
      ids: ['CERT-08', 'CERT-09', 'CERT-10'],
      accent: '#30B0C7',
      note: 'Brevet Pajak AB (tuntas Nov 2028 sebelum Deloitte Tax Challenge Jan 2029) + Renjani DJP + SAP SAC #2.',
      prereqNext: 'Tuntas tepat waktu sebelum rekrutmen & Deloitte Tax Sem 6'
    },
    {
      key: 'sem6',
      stepNo: 5,
      semLabel: 'Sem 6',
      title: 'OJK Regulatory License',
      period: 'Feb–Mei 2029',
      expectedCount: 1,
      ids: ['CERT-11'],
      accent: '#0D9488',
      note: 'Lisensi hukum resmi Pasar Modal POJK 31/2018 (Wakil Manajer Investasi / WPPE TICMI).',
      prereqNext: 'Melengkapi profil menuju jalur Danantara & CFA L1'
    },
    {
      key: 'sem7_8',
      stepNo: 6,
      semLabel: 'Sem 7–8',
      title: 'Global Gold Standard',
      period: 'Agu 2029 – Feb 2030',
      expectedCount: 1,
      ids: ['CERT-12'],
      accent: '#5856D6',
      note: 'CFA Level I (Access Scholarship) diambil tepat pada jendela resmi <= 23 bulan sebelum wisuda Jun 2030.',
      prereqNext: 'Kredensial puncak 4 jalur karier saat wisuda'
    }
  ];

  var STATUS_OPTIONS = [
    { key: 'planned', label: 'Planned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'completed', label: 'Completed' },
    { key: 'archived', label: 'Archived' }
  ];

  var STATUS_LABELS = {
    planned: 'Planned',
    in_progress: 'In Progress',
    completed: 'Completed',
    archived: 'Archived'
  };

  var _modState = {
    search: '',
    ganttFilter: 'ALL',   // ALL | ACTIVE | MAJOR | RESERVE
    costFilter: 'ALL',    // ALL | FREE | SCHOLARSHIP_DISCOUNT | PAID_SUBSIDY
    domainFilter: 'ALL',  // ALL | CAPITAL_MARKETS | DATA_ERP | TAX_PUBLIC | RISK_ACCOUNTING
    sort: 'rank',         // rank | priority | hours | progress
    viewMode: 'wallet',   // wallet | table | ladder
    ladderReserveExpanded: false
  };

  var _renderToken = 0;

  /* ------------------------------------------------------------------------
     1. Idempotent Stylesheet Injection (<style id="rc-style-certifications">)
     ------------------------------------------------------------------------ */
  function ensureCertificationStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(MODULE_STYLE_ID)) return;

    /* Style block extracted to src/styles/mod_certifications.css (strict CSP style-src self) */
  }

  /* ------------------------------------------------------------------------
     2. Safe Store, UI & Icon Adapters
     ------------------------------------------------------------------------ */
  function ui() {
    return global.RC_UI || {};
  }

  function icons() {
    return global.RC_ICONS || {};
  }

  function esc(s) {
    var U = ui();
    if (typeof U.escapeHtml === 'function') return U.escapeHtml(s);
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(val, decimals) {
    var n = Number(val);
    if (!Number.isFinite(n)) return '0';
    var d = typeof decimals === 'number' ? decimals : (n % 1 ? 1 : 0);
    return n.toFixed(d).replace('.', ',');
  }

  function resolveStore(storeArg) {
    if (storeArg && typeof storeArg.getState === 'function') return storeArg;
    if (global.RC_STORE && typeof global.RC_STORE.getState === 'function') return global.RC_STORE;
    return null;
  }

  function readState(store) {
    var s = resolveStore(store);
    if (s && typeof s.getState === 'function') return s.getState() || {};
    if (store && typeof store === 'object') return store;
    return {
      theme: 'light',
      globalTrackFilter: 'ALL',
      itemStatuses: {},
      certStudyHours: {},
      certCredentials: {},
      timeboxBlocks: []
    };
  }

  function getItemStatus(st, id) {
    return (st.itemStatuses && st.itemStatuses[id]) || 'planned';
  }

  function getCertHours(st, id) {
    var map = (st && (st.certStudyHours || st.studyHours)) || {};
    var n = Number(map[id]);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function getCertCredential(st, id) {
    var map = (st && st.certCredentials) || {};
    var entry = map[id];
    if (!entry || typeof entry !== 'object') return null;
    var credId = entry.credId ? String(entry.credId).trim() : '';
    var examDate = entry.examDate ? String(entry.examDate).trim() : '';
    var expiry = entry.expiry ? String(entry.expiry).trim() : '';
    if (!credId && !examDate && !expiry) return null;
    return { credId: credId, examDate: examDate, expiry: expiry };
  }

  function mutateHours(store, id, delta) {
    var s = resolveStore(store);
    if (s && typeof s.logCertHours === 'function') {
      return s.logCertHours(id, delta);
    }
    var cur = getCertHours(readState(store), id);
    var next = Math.max(0, Math.round((cur + delta) * 10) / 10);
    if (s && typeof s.setCertHours === 'function') return s.setCertHours(id, next);
    if (s && typeof s.setCertStudyHours === 'function') return s.setCertStudyHours(id, next);
    return null;
  }

  function mutateStatus(store, id, status) {
    var s = resolveStore(store);
    if (s && typeof s.setItemStatus === 'function') {
      return s.setItemStatus(id, status);
    }
    return null;
  }

  function mutateAddTimebox(store, block) {
    var s = resolveStore(store);
    if (s && typeof s.addTimeboxBlock === 'function') {
      return s.addTimeboxBlock(block);
    }
    return null;
  }

  function matchesTrack(tracks, globalTrack) {
    var filter = globalTrack || 'ALL';
    if (filter === 'ALL') return true;
    var U = ui();
    if (typeof U.matchesGlobalTrack === 'function') {
      return U.matchesGlobalTrack(tracks, filter);
    }
    return Array.isArray(tracks) && tracks.indexOf(filter) !== -1;
  }

  function trackBadges(tracks) {
    var U = ui();
    if (typeof U.trackBadgeHtml === 'function') return U.trackBadgeHtml(tracks);
    if (!Array.isArray(tracks) || !tracks.length) return '<span class="apple-pill">Umum</span>';
    return tracks.map(function (t) {
      return '<span class="apple-pill">' + esc(t) + '</span>';
    }).join(' ');
  }

  function trackLabel(track) {
    var U = ui();
    if (typeof U.trackLabel === 'function') return U.trackLabel(track);
    return String(track || 'Semua Jalur');
  }

  function toast(msg, type) {
    var U = ui();
    if (typeof U.showToast === 'function') U.showToast(msg, type);
  }

  function initSeg(el) {
    var U = ui();
    if (el && typeof U.initSegmentedControl === 'function') {
      U.initSegmentedControl(el);
    }
  }

  function openInspector(id) {
    if (global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
      global.RC_INSPECTOR.open('certification', id);
    }
  }

  function stopBubble(ev) {
    if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
  }

  /* ------------------------------------------------------------------------
     3. Domain, Cost, Publisher Theme & Classification Helpers
     ------------------------------------------------------------------------ */
  function isMajorCert(cert) {
    var raw = ((cert.ganttRaw || '') + ' ' + (cert.name || '')).toUpperCase();
    return raw.indexOf('BESAR') !== -1;
  }

  function isActiveGantt(cert) {
    return String(cert.ganttStatus || '').toUpperCase() === 'TERPILIH';
  }

  function classifyCostBucket(cert) {
    var scheme = String(cert.costScheme || '').toLowerCase();
    var target = String(cert.targetSemester || '').toLowerCase();
    var id = String(cert.id || '');

    // 100% Gratis langsung / kampus / open access / bonus paket gratis
    if (id === 'CERT-04' || id === 'CERT-12' || id === 'CERT-13' || id === 'CERT-15' || id === 'CERT-02') {
      return 'SCHOLARSHIP_DISCOUNT';
    }
    if (id === 'CERT-07' || id === 'CERT-09' || id === 'CERT-11') {
      return 'PAID_SUBSIDY';
    }
    if (/gratis|100%\s*gratis/.test(scheme) || /gratis/.test(target)) {
      return 'FREE';
    }
    if (/beasiswa|scholarship|diskon/.test(scheme) || /beasiswa|diskon/.test(target)) {
      return 'SCHOLARSHIP_DISCOUNT';
    }
    return 'PAID_SUBSIDY';
  }

  function isFullFreeOrFullScholarship(cert) {
    var b = classifyCostBucket(cert);
    return b === 'FREE' || cert.id === 'CERT-04' || cert.id === 'CERT-15';
  }

  function getCostBadgeMeta(cert) {
    var id = String(cert.id || '');
    var bucket = classifyCostBucket(cert);
    if (bucket === 'FREE') {
      return { label: '100% GRATIS', cls: 'pill-green' };
    }
    if (id === 'CERT-04') {
      return { label: 'BEASISWA 100%', cls: 'pill-emerald' };
    }
    if (id === 'CERT-15') {
      return { label: 'BEASISWA PENUH', cls: 'pill-teal' };
    }
    if (id === 'CERT-02') {
      return { label: 'DISKON 45%', cls: 'pill-blue' };
    }
    if (id === 'CERT-12') {
      return { label: 'ACCESS SCHOLARSHIP', cls: 'pill-indigo' };
    }
    if (id === 'CERT-13') {
      return { label: 'BEASISWA / PROFESI', cls: 'pill-blue' };
    }
    if (id === 'CERT-07') {
      return { label: 'RP0–100RB RDN', cls: 'pill-teal' };
    }
    if (id === 'CERT-09') {
      return { label: 'TARIF MAHASISWA', cls: 'pill-orange' };
    }
    if (id === 'CERT-11') {
      return { label: 'LISENSI OJK', cls: 'pill-orange' };
    }
    return { label: bucket === 'SCHOLARSHIP_DISCOUNT' ? 'BEASISWA / DISKON' : 'SUBSIDI / PROFESI', cls: 'pill-orange' };
  }

  function classifyDomain(cert) {
    var id = String(cert.id || '');
    var map = {
      'CERT-01': 'CAPITAL_MARKETS',
      'CERT-03': 'CAPITAL_MARKETS',
      'CERT-04': 'CAPITAL_MARKETS',
      'CERT-07': 'CAPITAL_MARKETS',
      'CERT-11': 'CAPITAL_MARKETS',
      'CERT-12': 'CAPITAL_MARKETS',
      'CERT-17': 'CAPITAL_MARKETS',
      'CERT-18': 'CAPITAL_MARKETS',
      'CERT-02': 'DATA_ERP',
      'CERT-05': 'DATA_ERP',
      'CERT-06': 'DATA_ERP',
      'CERT-10': 'DATA_ERP',
      'CERT-20': 'DATA_ERP',
      'CERT-08': 'TAX_PUBLIC',
      'CERT-09': 'TAX_PUBLIC',
      'CERT-16': 'TAX_PUBLIC',
      'CERT-19': 'TAX_PUBLIC',
      'CERT-13': 'RISK_ACCOUNTING',
      'CERT-14': 'RISK_ACCOUNTING',
      'CERT-15': 'RISK_ACCOUNTING'
    };
    if (map[id]) return map[id];

    var blob = [cert.name, cert.issuer, cert.careerPathRaw, cert.syllabus].join(' ').toLowerCase();
    if (/pajak|brevet|djp|kemenkeu|klc|ojk|fiskal|imf/.test(blob)) return 'TAX_PUBLIC';
    if (/power bi|sap|alteryx|datacamp|sql|python|erp/.test(blob)) return 'DATA_ERP';
    if (/risk|frm|garp|chartered accountant|cma|ima/.test(blob)) return 'RISK_ACCOUNTING';
    return 'CAPITAL_MARKETS';
  }

  function domainLabel(key) {
    var labels = {
      CAPITAL_MARKETS: 'Pasar Modal & Valuasi',
      DATA_ERP: 'Data & ERP',
      TAX_PUBLIC: 'Pajak & Sektor Publik',
      RISK_ACCOUNTING: 'Risiko & Akuntansi'
    };
    return labels[key] || 'Umum';
  }

  function getPublisherTheme(cert) {
    var blob = (String(cert.issuer || '') + ' ' + String(cert.name || '')).toLowerCase();
    if (/bloomberg/.test(blob)) {
      return {
        tag: 'BLOOMBERG L.P.',
        mono: 'BBG',
        grad: 'linear-gradient(135deg, #1A1A1D 0%, #3E3012 58%, #8E6B13 100%)',
        accent: '#D99B00'
      };
    }
    if (/microsoft|pl-300/.test(blob)) {
      return {
        tag: 'MICROSOFT LEARN',
        mono: 'MS',
        grad: 'linear-gradient(135deg, #005FB8 0%, #0078D4 100%)',
        accent: '#0078D4'
      };
    }
    if (/forage/.test(blob)) {
      return {
        tag: 'FORAGE GLOBAL',
        mono: 'FRG',
        grad: 'linear-gradient(135deg, #1B365D 0%, #2C5282 100%)',
        accent: '#2C5282'
      };
    }
    if (/corporate finance institute|cfi/.test(blob)) {
      return {
        tag: 'CFI INSTITUTE',
        mono: 'CFI',
        grad: 'linear-gradient(135deg, #126142 0%, #1F8A5B 100%)',
        accent: '#1F8A5B'
      };
    }
    if (/sap/.test(blob)) {
      return {
        tag: 'SAP SE',
        mono: 'SAP',
        grad: 'linear-gradient(135deg, #0055B8 0%, #0A84FF 100%)',
        accent: '#0070F2'
      };
    }
    if (/alteryx/.test(blob)) {
      return {
        tag: 'ALTERYX SPARKED',
        mono: 'AYX',
        grad: 'linear-gradient(135deg, #0B2545 0%, #1D5FA8 100%)',
        accent: '#1D5FA8'
      };
    }
    if (/bursa efek|idx/.test(blob)) {
      return {
        tag: 'BURSA EFEK ID',
        mono: 'IDX',
        grad: 'linear-gradient(135deg, #0E5E4F 0%, #16876F 100%)',
        accent: '#16876F'
      };
    }
    if (/djp|renjani|kemenkeu|bppk|klc/.test(blob)) {
      return {
        tag: 'KEMENKEU / DJP',
        mono: 'KMK',
        grad: 'linear-gradient(135deg, #0F5266 0%, #1B809B 100%)',
        accent: '#1B809B'
      };
    }
    if (/ikatan akuntan|iai|brevet/.test(blob)) {
      return {
        tag: 'IAI • FEB UNAIR',
        mono: 'IAI',
        grad: 'linear-gradient(135deg, #7B341E 0%, #B7521E 100%)',
        accent: '#B7521E'
      };
    }
    if (/ticmi|ojk|lmsku/.test(blob)) {
      return {
        tag: 'TICMI • OJK',
        mono: 'OJK',
        grad: 'linear-gradient(135deg, #0D5C54 0%, #188B7E 100%)',
        accent: '#188B7E'
      };
    }
    if (/cfa institute/.test(blob)) {
      return {
        tag: 'CFA INSTITUTE',
        mono: 'CFA',
        grad: 'linear-gradient(135deg, #2D2A87 0%, #5856D6 100%)',
        accent: '#5856D6'
      };
    }
    if (/ima/.test(blob)) {
      return {
        tag: 'IMA GLOBAL',
        mono: 'IMA',
        grad: 'linear-gradient(135deg, #7A1C3E 0%, #AF2E5E 100%)',
        accent: '#AF2E5E'
      };
    }
    if (/garp/.test(blob)) {
      return {
        tag: 'GARP RISK',
        mono: 'FRM',
        grad: 'linear-gradient(135deg, #4A2574 0%, #7C44B8 100%)',
        accent: '#7C44B8'
      };
    }
    if (/s&p|capital iq/.test(blob)) {
      return {
        tag: 'S&P GLOBAL',
        mono: 'SPG',
        grad: 'linear-gradient(135deg, #8B1A1A 0%, #C62828 100%)',
        accent: '#C62828'
      };
    }
    return {
      tag: 'DATACAMP • GITHUB',
      mono: 'SQL',
      grad: 'linear-gradient(135deg, #1E293B 0%, #334155 100%)',
      accent: '#334155'
    };
  }

  /* ------------------------------------------------------------------------
     4. Apple Fitness Circular SVG Ring Builder
     ------------------------------------------------------------------------ */
  function buildSvgRing(size, strokeWidth, pct, colorVar, labelText) {
    var c = size / 2;
    var r = c - strokeWidth;
    var circ = 2 * Math.PI * r;
    var cleanPct = Math.min(100, Math.max(0, Math.round(pct)));
    var visualPct = cleanPct > 0 && cleanPct < 4 ? 4 : cleanPct;
    var offset = circ * (1 - visualPct / 100);
    var strokeColor = cleanPct >= 100 ? 'var(--accent-primary)' : (colorVar || 'var(--apple-blue)');

    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true">' +
      '  <circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="var(--bg-surface-tertiary)" stroke-width="' + strokeWidth + '" />' +
      '  <circle cx="' + c + '" cy="' + c + '" r="' + r + '" fill="none" stroke="' + strokeColor + '" stroke-width="' + strokeWidth + '" stroke-linecap="round" ' +
      '    stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" ' +
      '    transform="rotate(-90 ' + c + ' ' + c + ')" style="transition:stroke-dashoffset 320ms var(--spring-snappy), stroke 200ms ease;" />' +
      '</svg>' +
      (labelText !== undefined ? '<span class="rc-cert-ring-label">' + esc(labelText) + '</span>' : '')
    );
  }

  /* ------------------------------------------------------------------------
     5. Filtering & Sorting Engine
     ------------------------------------------------------------------------ */
  function getFilteredItems(allItems, st) {
    var q = String(_modState.search || '').trim().toLowerCase();
    var gf = _modState.ganttFilter || 'ALL';
    var cf = _modState.costFilter || 'ALL';
    var df = _modState.domainFilter || 'ALL';
    var trackFilter = st.globalTrackFilter || 'ALL';

    var list = allItems.filter(function (item) {
      if (!matchesTrack(item.tracks, trackFilter)) return false;

      if (gf === 'ACTIVE' && !isActiveGantt(item)) return false;
      if (gf === 'MAJOR' && !isMajorCert(item)) return false;
      if (gf === 'RESERVE' && isActiveGantt(item)) return false;

      if (cf !== 'ALL' && classifyCostBucket(item) !== cf) return false;
      if (df !== 'ALL' && classifyDomain(item) !== df) return false;

      if (q) {
        var hay = [
          item.id,
          item.name,
          item.issuer,
          item.careerPathRaw,
          item.targetSemester,
          item.costScheme,
          item.syllabus,
          item.ganttRaw,
          domainLabel(classifyDomain(item)),
          (item.tracks || []).join(' ')
        ].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }

      return true;
    });

    var sortKey = _modState.sort || 'rank';
    list = list.slice().sort(function (a, b) {
      if (sortKey === 'priority') {
        return (Number(b.priorityScore) || 0) - (Number(a.priorityScore) || 0) || (a.rank - b.rank);
      }
      if (sortKey === 'hours') {
        return (Number(b.studyHours) || 0) - (Number(a.studyHours) || 0) || (a.rank - b.rank);
      }
      if (sortKey === 'progress') {
        var pa = (Number(a.studyHours) || 0) > 0 ? getCertHours(st, a.id) / Number(a.studyHours) : 0;
        var pb = (Number(b.studyHours) || 0) > 0 ? getCertHours(st, b.id) / Number(b.studyHours) : 0;
        return pb - pa || (a.rank - b.rank);
      }
      return (Number(a.rank) || 999) - (Number(b.rank) || 999);
    });

    return list;
  }

  /* ------------------------------------------------------------------------
     6. Zona A: KPI Strip + Zero-Cost Optimizer Banner Renderers
     ------------------------------------------------------------------------ */
  function buildKpiStripHtml(allItems, st) {
    var trackFilter = st.globalTrackFilter || 'ALL';
    var trackItems = allItems.filter(function (c) { return matchesTrack(c.tracks, trackFilter); });
    var scopeItems = trackFilter === 'ALL' ? allItems : trackItems;

    var totalCount = scopeItems.length;
    var activeCount = scopeItems.filter(isActiveGantt).length;
    var reserveCount = totalCount - activeCount;

    var loggedTotal = scopeItems.reduce(function (sum, c) {
      return sum + getCertHours(st, c.id);
    }, 0);
    var activeTargetSum = scopeItems.filter(isActiveGantt).reduce(function (sum, c) {
      return sum + (Number(c.studyHours) || 0);
    }, 0);
    var ringDenominator = trackFilter === 'ALL' ? TARGET_CORE_HOURS : Math.max(1, activeTargetSum || TARGET_CORE_HOURS);
    var ringPct = Math.min(100, Math.round((loggedTotal / ringDenominator) * 100));

    var freeOrFullScholCount = scopeItems.filter(isFullFreeOrFullScholarship).length;
    var freePct = totalCount > 0 ? Math.round((freeOrFullScholCount / totalCount) * 100) : 0;

    var byId = {};
    allItems.forEach(function (c) { byId[c.id] = c; });

    var critDoneOrActive = 0;
    var miniBadgesHtml = CRITICAL_LICENSES.map(function (m) {
      var item = byId[m.id];
      var status = getItemStatus(st, m.id);
      var logged = getCertHours(st, m.id);
      var target = item ? (Number(item.studyHours) || 1) : 1;
      var pct = Math.min(100, Math.round((logged / target) * 100));
      var cred = getCertCredential(st, m.id);
      var isDone = status === 'completed' || pct >= 100 || !!(cred && cred.credId);
      var isActive = !isDone && (status === 'in_progress' || logged > 0);
      if (isDone || isActive) critDoneOrActive++;

      var cls = isDone ? 'is-done' : (isActive ? 'is-active' : '');
      var suffix = isDone ? ' ✓' : (logged > 0 ? ' ' + pct + '%' : '');
      return (
        '<button type="button" class="rc-cert-mini-pill ' + cls + '" data-kpi-inspect="' + esc(m.id) + '" ' +
        'title="' + esc(item ? item.name : m.short) + ' (' + esc(logged) + '/' + esc(target) + ' jam)">' +
        '<span>' + esc(m.short + suffix) + '</span>' +
        '</button>'
      );
    }).join('');

    return [
      '<div class="rc-cert-kpi-grid" data-cert-kpis="1">',
      '  <div class="rc-kpi-card rc-cert-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Total Sertifikasi Terverifikasi</span>',
      '      <span class="apple-pill pill-blue">Terverifikasi</span>',
      '    </div>',
      '    <div class="rc-kpi-value tabular-nums">' + esc(totalCount) + ' Program</div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">' + esc(activeCount) + ' Aktif Gantt • ' + esc(reserveCount) + ' Cadangan</div></div></div>',
      '  </div>',

      '  <div class="rc-kpi-card rc-cert-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Total Jam Belajar Terekam</span>',
      '      <span class="apple-pill ' + (loggedTotal > 0 ? 'pill-green' : '') + ' tabular-nums">' + ringPct + '%</span>',
      '    </div>',
      '    <div class="rc-cert-kpi-ring-row">',
      '      <div class="rc-cert-kpi-ring-wrap" data-cert-kpi-ring="1">',
      buildSvgRing(54, 5, ringPct, 'var(--accent-primary)'),
      '        <span class="rc-cert-kpi-ring-pct">' + ringPct + '%</span>',
      '      </div>',
      '      <div style="min-width:0;flex:1;">',
      '        <div class="rc-kpi-value tabular-nums" style="font-size:21px;line-height:1.15;" data-cert-kpi-hours="1">' + fmtNum(loggedTotal) + ' / ~795 Jam</div>',
      '        <div class="type-footnote tabular-nums" style="color:var(--label-secondary);margin-top:2px;">Target Gantt: ' + esc(activeTargetSum) + 'j inti</div>',
      '      </div>',
      '    </div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Progres jam belajar aktif &amp; log sertifikasi via tombol +1j.</div></div></div>',
      '  </div>',

      '  <div class="rc-kpi-card rc-cert-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Skema Gratis &amp; Beasiswa</span>',
      '      <span class="apple-pill pill-green tabular-nums">' + freePct + '%</span>',
      '    </div>',
      '    <div class="rc-kpi-value tabular-nums">' + esc(freeOrFullScholCount) + ' dari ' + esc(totalCount) + ' Program</div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">' + esc(freePct) + '% Gratis / Beasiswa Penuh · Menghemat estimasi &gt; Rp35.000.000</div></div></div>',
      '  </div>',

      '  <div class="rc-kpi-card rc-cert-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Lisensi Kritis Pasar Modal &amp; Global</span>',
      '      <span class="apple-pill pill-indigo tabular-nums">' + critDoneOrActive + ' / 6 Aktif</span>',
      '    </div>',
      '    <div class="rc-cert-mini-badges">' + miniBadgesHtml + '</div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">6 lisensi strategis: WPPE, WMI, CFA Level 1, CPA, FMVA &amp; Bloomberg BMC.</div></div></div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function buildSavingsBannerHtml(allItems) {
    var I = icons();
    var freeCount = allItems.filter(function (c) { return classifyCostBucket(c) === 'FREE'; }).length;
    return [
      '<details class="rc-disclosure-bar" data-cert-savings-banner="1">',
      '  <summary>',
      '    <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">',
      '      <span class="rc-cert-savings-icon">' + (I.sparkles || I.award || '') + '</span>',
      '      <strong style="font-size:13px;color:var(--label-primary);">Zero-Cost Optimizer (Hemat &gt; Rp35 jt)</strong>',
      '    </span>',
      '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">',
      '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm rc-no-inspect" data-cert-quick-free="1">Gratis (' + esc(freeCount) + ')</button>',
      '      <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm rc-no-inspect" data-cert-quick-major="1">Program Besar (2)</button>',
      '    </div>',
      '  </summary>',
      '  <div class="rc-disclosure-body">',
      '    Akses gratis terkurasi: Bloomberg UNAIR, SAP ×2 <code>@unair.ac.id</code>, Alteryx SparkED, Forage Virtual Experience, Beasiswa CFI FMVA, KLC2 Kemenkeu &amp; LMSKU OJK.',
      '  </div>',
      '</details>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     7. Shared Card Action Bar & Badge Builders
     ------------------------------------------------------------------------ */
  function renderStatusSelectHtml(cert, status) {
    var st = STATUS_LABELS[status] ? status : 'planned';
    return (
      '<select class="rc-cert-status-select is-' + esc(st) + ' rc-no-inspect" ' +
      'data-cert-status="' + esc(cert.id) + '" aria-label="Status ' + esc(cert.name) + '">' +
      STATUS_OPTIONS.map(function (opt) {
        return '<option value="' + opt.key + '"' + (st === opt.key ? ' selected' : '') + '>' + esc(opt.label) + '</option>';
      }).join('') +
      '</select>'
    );
  }

  function renderPortalLinkHtml(url, label) {
    if (!url || !/^https?:\/\//i.test(String(url))) return '';
    return (
      '<a href="' + esc(RC_SAFE_DOM.sanitizeUrl(url)) + '" target="_blank" rel="noopener noreferrer nofollow" ' +
      'class="apple-btn apple-btn-secondary apple-btn-sm rc-cert-quick-btn rc-no-inspect" data-cert-ext="1" ' +
      'title="Buka portal resmi sertifikasi">' +
      '<span>' + esc(label || 'Portal ↗') + '</span>' +
      '</a>'
    );
  }

  function renderVaultBadgeHtml(cred) {
    if (!cred) return '';
    var I = icons();
    var parts = [];
    if (cred.credId) parts.push('ID: ' + cred.credId);
    if (cred.examDate) parts.push('Ujian: ' + cred.examDate);
    if (cred.expiry) parts.push('Berlaku: ' + cred.expiry);
    return (
      '<div class="rc-cert-vault-badge" data-cert-vault-badge="1">' +
      '  <span class="rc-cert-vault-left">' +
      (I.shield || I.check || '') +
      '    <span>Credential Vault: ' + esc(parts.join(' • ')) + '</span>' +
      '  </span>' +
      '  <span class="apple-pill pill-green" style="font-size:10px;padding:1px 6px;">TERSIMPAN</span>' +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     8. View 1: Credential Wallet (Apple Wallet Pass Cards)
     ------------------------------------------------------------------------ */
  function renderWalletPassCard(cert, st) {
    var I = icons();
    var theme = getPublisherTheme(cert);
    var costMeta = getCostBadgeMeta(cert);
    var status = getItemStatus(st, cert.id);
    var logged = getCertHours(st, cert.id);
    var target = Number(cert.studyHours) || 20;
    var pct = target > 0 ? Math.min(100, Math.round((logged / target) * 100)) : 0;
    var cred = getCertCredential(st, cert.id);
    var domKey = classifyDomain(cert);
    var ganttBadge = isMajorCert(cert) ? 'BESAR • ' + (cert.ganttRaw || cert.ganttStatus) : (cert.ganttRaw || cert.ganttStatus);

    return (
      '<article class="apple-card apple-card-interactive rc-cert-pass" ' +
      'data-inspect-id="' + esc(cert.id) + '" data-cert-item-id="' + esc(cert.id) + '" tabindex="0">' +
      '  <div>' +
      '    <div class="rc-cert-pass-strip" style="background:' + theme.grad + ';">' +
      '      <div class="rc-cert-pass-brand">' +
      '        <span class="rc-cert-pass-monogram">' + esc(theme.mono) + '</span>' +
      '        <span class="rc-cert-pass-issuer-tag">' + esc(theme.tag) + '</span>' +
      '      </div>' +
      '      <div class="rc-cert-pass-strip-right">' +
      '        <span class="rc-cert-strip-pill">#' + esc(cert.rank) + '</span>' +
      '        <span class="rc-cert-strip-pill">' + esc(ganttBadge) + '</span>' +
      '      </div>' +
      '    </div>' +
      '    <div class="rc-cert-pass-body">' +
      '      <div>' +
      '        <h3 class="rc-cert-pass-title">' + esc(cert.name) + '</h3>' +
      '        <div class="rc-cert-pass-sub">' + esc(cert.issuer) + ' • ' + esc(cert.targetSemester) + ' • Skor ' + fmtNum(cert.priorityScore, 1) + '</div>' +
      '      </div>' +
      '      <div class="rc-cert-badges-row">' +
      '        <span class="apple-pill rc-cert-cost-pill ' + costMeta.cls + '">' + esc(costMeta.label) + '</span>' +
      '        <span class="apple-pill">' + esc(domainLabel(domKey)) + '</span>' +
      '      </div>' +
      '      <div class="rc-cert-ring-panel">' +
      '        <div class="rc-cert-ring-box" data-cert-ring="' + esc(cert.id) + '">' +
      buildSvgRing(54, 5, pct, theme.accent, pct + '%') +
      '        </div>' +
      '        <div class="rc-cert-ring-meta">' +
      '          <div class="rc-cert-hours-line" data-cert-hours="' + esc(cert.id) + '"><strong>' + fmtNum(logged) + '</strong> / ' + esc(target) + ' jam</div>' +
      '          <div class="type-footnote" style="color:var(--label-secondary);">' + esc(cert.costScheme) + '</div>' +
      '          <div class="type-footnote" style="color:var(--label-tertiary);">Berlaku: ' + esc(cert.validityYears) + '</div>' +
      '        </div>' +
      '      </div>' +
      renderVaultBadgeHtml(cred) +
      '    </div>' +
      '  </div>' +
      '  <div class="rc-cert-pass-footer">' +
      '    <div class="rc-cert-actions-top">' +
      '      <button type="button" class="apple-btn apple-btn-sm rc-cert-quick-btn rc-cert-add-hour-btn rc-no-inspect" ' +
      '        data-cert-add-hour="' + esc(cert.id) + '">' + (I.plus || '+') + '<span>+1 Jam Belajar</span></button>' +
      '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm rc-cert-quick-btn rc-no-inspect" ' +
      '        data-cert-timebox="' + esc(cert.id) + '" title="Tambah blok belajar 60 menit ke Timebox">' + (I.clock || '') + '<span>+ Timebox</span></button>' +
      '    </div>' +
      '    <div class="rc-cert-actions-bottom">' +
      renderStatusSelectHtml(cert, status) +
      renderPortalLinkHtml(cert.url, 'Portal ↗') +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  function renderWalletView(list, st) {
    return (
      '<div class="rc-card-grid rc-cert-wallet-grid">' +
      list.map(function (cert) {
        return renderWalletPassCard(cert, st);
      }).join('\n') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     9. View 2: macOS Numbers Table View (10 Columns)
     ------------------------------------------------------------------------ */
  function renderTableView(list, st) {
    var headers = [
      { label: 'Rank' },
      { label: 'Sertifikasi & Penerbit' },
      { label: 'Target Sem & Status Gantt' },
      { label: 'Skema Biaya' },
      { label: 'Silabus' },
      { label: 'Progress Belajar' },
      { label: 'Skor Prioritas', cls: 'num' },
      { label: 'Berlaku' },
      { label: 'Status' },
      { label: 'Link ↗' }
    ];

    var rowsHtml = list.map(function (cert) {
      var status = getItemStatus(st, cert.id);
      var logged = getCertHours(st, cert.id);
      var target = Number(cert.studyHours) || 20;
      var pct = target > 0 ? Math.min(100, Math.round((logged / target) * 100)) : 0;
      var costMeta = getCostBadgeMeta(cert);
      var cred = getCertCredential(st, cert.id);
      var isAct = isActiveGantt(cert);

      return (
        '<tr class="is-clickable" data-inspect-id="' + esc(cert.id) + '" data-cert-item-id="' + esc(cert.id) + '" tabindex="0">' +
        '  <td class="tabular-nums" style="white-space:nowrap;">' +
        '    <div style="font-weight:700;">#' + esc(cert.rank) + '</div>' +
        '    <span class="apple-pill ' + (isMajorCert(cert) ? 'pill-indigo' : (isAct ? 'pill-blue' : 'pill-orange')) + '" style="margin-top:4px;">' + esc(cert.ganttStatus) + '</span>' +
        '  </td>' +
        '  <td style="min-width:185px;max-width:230px;">' +
        '    <div style="font-weight:600;color:var(--label-primary);">' + esc(cert.name) + '</div>' +
        '    <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(cert.issuer) + '</div>' +
        (cred && cred.credId ? '    <div style="margin-top:4px;"><span class="apple-pill pill-green">ID: ' + esc(cred.credId) + '</span></div>' : '') +
        '  </td>' +
        '  <td style="min-width:130px;max-width:165px;">' +
        '    <div style="font-weight:600;font-size:12.5px;">' + esc(cert.targetSemester) + '</div>' +
        '    <div class="type-footnote" style="color:var(--label-secondary);margin-top:3px;">' + esc(cert.ganttRaw || cert.statusLabel) + '</div>' +
        '  </td>' +
        '  <td style="min-width:140px;max-width:180px;">' +
        '    <span class="apple-pill rc-cert-cost-pill ' + costMeta.cls + '">' + esc(costMeta.label) + '</span>' +
        '    <div class="type-footnote" style="color:var(--label-secondary);margin-top:4px;">' + esc(cert.costScheme) + '</div>' +
        '  </td>' +
        '  <td>' +
        '    <div class="rc-cert-table-clamp" style="max-width:170px;-webkit-line-clamp:1;" title="' + esc(cert.syllabus) + '">' + esc(cert.syllabus) + '</div>' +
        '  </td>' +
        '  <td>' +
        '    <div class="rc-cert-table-progress">' +
        '      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;" class="tabular-nums">' +
        '        <span><strong>' + fmtNum(logged) + '</strong> / ' + esc(target) + 'j</span>' +
        '        <span style="font-weight:600;color:' + (pct >= 100 ? 'var(--accent-primary)' : 'var(--label-secondary)') + ';">' + pct + '%</span>' +
        '      </div>' +
        '      <div class="rc-progress-track"><div class="rc-progress-fill" style="width:' + pct + '%;"></div></div>' +
        '      <div style="display:flex;gap:4px;">' +
        '        <button type="button" class="apple-btn apple-btn-sm rc-cert-quick-btn rc-cert-add-hour-btn rc-no-inspect" data-cert-add-hour="' + esc(cert.id) + '">+1 Jam Belajar</button>' +
        '      </div>' +
        '    </div>' +
        '  </td>' +
        '  <td class="num tabular-nums" style="white-space:nowrap;">' +
        '    <div style="font-weight:700;font-size:14px;color:var(--accent-primary);">' + fmtNum(cert.priorityScore, 1) + '</div>' +
        '    <div class="type-footnote" style="color:var(--label-secondary);">U:' + esc(cert.urgencyScore) + ' • I:' + esc(cert.impactScore) + '</div>' +
        '  </td>' +
        '  <td style="min-width:125px;font-size:12px;color:var(--label-secondary);">' + esc((cred && cred.expiry) || cert.validityYears) + '</td>' +
        '  <td>' + renderStatusSelectHtml(cert, status) + '</td>' +
        '  <td>' + renderPortalLinkHtml(cert.url, '↗') + '</td>' +
        '</tr>'
      );
    }).join('\n');

    return [
      '<div class="rc-table-wrap">',
      '  <table class="rc-table rc-cert-table">',
      '    <thead><tr>' + headers.map(function (h) {
        return '<th' + (h.cls ? ' class="' + h.cls + '"' : '') + '>' + esc(h.label) + '</th>';
      }).join('') + '</tr></thead>',
      '    <tbody>' + rowsHtml + '</tbody>',
      '  </table>',
      '</div>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     10. View 3: Chronological Learning Ladder (Sem 2 -> Sem 8 + Reserve Shelf)
     ------------------------------------------------------------------------ */
  function renderLadderItemCard(cert, st, stageAccent) {
    var I = icons();
    var costMeta = getCostBadgeMeta(cert);
    var status = getItemStatus(st, cert.id);
    var logged = getCertHours(st, cert.id);
    var target = Number(cert.studyHours) || 20;
    var pct = target > 0 ? Math.min(100, Math.round((logged / target) * 100)) : 0;
    var cred = getCertCredential(st, cert.id);
    var theme = getPublisherTheme(cert);

    return (
      '<article class="rc-cert-ladder-card" style="--stage-accent:' + esc(stageAccent || theme.accent) + ';" ' +
      'data-inspect-id="' + esc(cert.id) + '" data-cert-item-id="' + esc(cert.id) + '" tabindex="0">' +
      '  <div style="display:flex;flex-direction:column;gap:8px;">' +
      '    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">' +
      '      <span class="apple-pill tabular-nums">#' + esc(cert.rank) + ' • ' + esc(theme.mono) + '</span>' +
      '      <span class="apple-pill rc-cert-cost-pill ' + costMeta.cls + '">' + esc(costMeta.label) + '</span>' +
      '    </div>' +
      '    <div>' +
      '      <div style="font-weight:700;font-size:14px;line-height:1.3;color:var(--label-primary);">' + esc(cert.name) + '</div>' +
      '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(cert.issuer) + '</div>' +
      '    </div>' +
      '    <div style="display:flex;align-items:center;gap:10px;">' +
      '      <div class="rc-cert-ring-box" style="width:44px;height:44px;">' +
      buildSvgRing(44, 4, pct, stageAccent || theme.accent, pct + '%') +
      '      </div>' +
      '      <div style="min-width:0;flex:1;">' +
      '        <div class="tabular-nums" style="font-size:12.5px;font-weight:600;color:var(--label-primary);">' + fmtNum(logged) + ' / ' + esc(target) + ' jam</div>' +
      '        <div class="type-footnote" style="color:var(--label-secondary);">' + esc(STATUS_LABELS[status] || status) + ' • Skor ' + fmtNum(cert.priorityScore, 1) + '</div>' +
      '      </div>' +
      '    </div>' +
      renderVaultBadgeHtml(cred) +
      '  </div>' +
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;padding-top:8px;border-top:0.5px solid var(--separator);">' +
      '    <button type="button" class="apple-btn apple-btn-sm rc-cert-quick-btn rc-cert-add-hour-btn rc-no-inspect" data-cert-add-hour="' + esc(cert.id) + '">' + (I.plus || '+') + '<span>+1 Jam Belajar</span></button>' +
      '    <div style="display:flex;align-items:center;gap:5px;">' +
      renderStatusSelectHtml(cert, status) +
      renderPortalLinkHtml(cert.url, '↗') +
      '    </div>' +
      '  </div>' +
      '</article>'
    );
  }

  function renderLadderView(list, st) {
    var I = icons();
    var filteredById = {};
    list.forEach(function (c) { filteredById[c.id] = c; });

    var activeStageBlocks = [];
    var matchedActiveTotal = 0;

    LADDER_STAGES.forEach(function (stage, idx) {
      var stageItems = stage.ids.map(function (id) { return filteredById[id]; }).filter(Boolean);
      matchedActiveTotal += stageItems.length;

      var stageTargetH = stageItems.reduce(function (s, c) { return s + (Number(c.studyHours) || 0); }, 0);
      var stageLoggedH = stageItems.reduce(function (s, c) { return s + getCertHours(st, c.id); }, 0);

      var cardsHtml = stageItems.length > 0
        ? '<div class="rc-cert-stage-grid">' + stageItems.map(function (c) {
          return renderLadderItemCard(c, st, stage.accent);
        }).join('') + '</div>'
        : '<div class="type-footnote" style="color:var(--label-tertiary);padding:6px 0;">Tidak ada sertifikasi pada tahap ini yang cocok dengan filter aktif.</div>';

      activeStageBlocks.push(
        '<section class="rc-cert-ladder-stage" data-ladder-stage="' + esc(stage.key) + '">' +
        '  <div class="rc-cert-stage-head">' +
        '    <div>' +
        '      <div class="rc-cert-stage-title-row">' +
        '        <span class="rc-cert-stage-num" style="background:' + esc(stage.accent) + ';">' + esc(stage.stepNo) + '</span>' +
        '        <span class="apple-pill pill-blue">' + esc(stage.semLabel) + '</span>' +
        '        <h3 class="type-headline" style="margin:0;">' + esc(stage.title) + '</h3>' +
        '        <span class="apple-pill tabular-nums">' + esc(stageItems.length) + ' Program</span>' +
        '      </div>' +
        '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:5px;">' + esc(stage.period) + ' · ' + esc(stage.note) + '</div>' +
        '    </div>' +
        '    <div class="apple-pill tabular-nums">' + fmtNum(stageLoggedH) + ' / ' + esc(stageTargetH) + ' jam</div>' +
        '  </div>' +
        cardsHtml +
        '</section>'
      );

      if (idx < LADDER_STAGES.length - 1) {
        activeStageBlocks.push(
          '<div class="rc-cert-stage-connector">' +
          '  <span class="rc-cert-stage-connector-line" aria-hidden="true"></span>' +
          '  <span>' + esc(stage.prereqNext) + '</span>' +
          '</div>'
        );
      }
    });

    var reserveItems = list.filter(function (c) { return !isActiveGantt(c); });
    var isExpanded = _modState.ladderReserveExpanded || (_modState.ganttFilter === 'RESERVE') || (matchedActiveTotal === 0 && reserveItems.length > 0);

    var reserveShelfHtml = [
      '<section class="rc-cert-reserve-shelf" data-ladder-reserve-shelf="1">',
      '  <button type="button" class="rc-cert-reserve-toggle" data-ladder-toggle-reserve="1" aria-expanded="' + (isExpanded ? 'true' : 'false') + '">',
      '    <div>',
      '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
      '        <span class="apple-pill pill-orange">Cadangan &amp; Pendukung Gratis</span>',
      '        <strong style="font-size:15px;color:var(--label-primary);">Rak Ekspansi Sertifikasi (' + esc(reserveItems.length) + ' Program)</strong>',
      '      </div>',
      '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:3px;">CA IAI • IMA US CMA • GARP FRM • KLC2 Kemenkeu • Bonus CFI • S&amp;P Capital IQ • LMSKU OJK • DataCamp</div>',
      '    </div>',
      '    <span class="apple-btn apple-btn-secondary apple-btn-sm">' + (isExpanded ? 'Tutup Rak' : 'Buka Rak (' + esc(reserveItems.length) + ')') + ' ' + (isExpanded ? (I.chevronLeft || '▲') : (I.chevronRight || '▼')) + '</span>',
      '  </button>',
      (isExpanded
        ? (reserveItems.length > 0
          ? '<div class="rc-cert-stage-grid" data-ladder-reserve-grid="1">' + reserveItems.map(function (c) {
            return renderLadderItemCard(c, st, 'var(--apple-orange)');
          }).join('') + '</div>'
          : '<div class="type-footnote" style="color:var(--label-tertiary);">Tidak ada sertifikasi cadangan yang cocok dengan filter aktif.</div>')
        : ''),
      '</section>'
    ].join('\n');

    return (
      '<div class="rc-cert-ladder">' +
      '  <div class="rc-cert-ladder-steps">' + activeStageBlocks.join('\n') + '</div>' +
      reserveShelfHtml +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     11. Main View Entry Point: window.RC_VIEWS.certifications
     ------------------------------------------------------------------------ */
  global.RC_VIEWS.certifications = function (rootEl, store) {
    if (!rootEl) return;
    ensureCertificationStyles();
    _renderToken += 1;

    var data = global.RC_DATA || {};
    var allItems = Array.isArray(data.certifications) ? data.certifications : [];
    var itemsById = {};
    allItems.forEach(function (c) {
      if (c && c.id) itemsById[c.id] = c;
    });

    var I = icons();
    var st = readState(store);
    var activeCount = allItems.filter(isActiveGantt).length;
    var majorCount = allItems.filter(isMajorCert).length;
    var reserveCount = allItems.length - activeCount;

    var ganttFilters = [
      { key: 'ALL', label: 'Semua (' + allItems.length + ')' },
      { key: 'ACTIVE', label: 'Aktif Gantt (' + activeCount + ')' },
      { key: 'MAJOR', label: 'Program Besar (' + majorCount + ')' },
      { key: 'RESERVE', label: 'Cadangan (' + reserveCount + ')' }
    ];

    var costFilters = [
      { key: 'ALL', label: 'Semua Biaya' },
      { key: 'FREE', label: '100% Gratis' },
      { key: 'SCHOLARSHIP_DISCOUNT', label: 'Beasiswa / Diskon' },
      { key: 'PAID_SUBSIDY', label: 'Berbayar / Tarif Mhs' }
    ];

    var domainFilters = [
      { key: 'ALL', label: 'Semua Domain' },
      { key: 'CAPITAL_MARKETS', label: 'Pasar Modal & Valuasi' },
      { key: 'DATA_ERP', label: 'Data & ERP' },
      { key: 'TAX_PUBLIC', label: 'Pajak & Sektor Publik' },
      { key: 'RISK_ACCOUNTING', label: 'Risiko & Akuntansi' }
    ];

    var sortLabels = {
      rank: 'Rank (#1 → #20)',
      priority: 'Priority Score (Tertinggi)',
      hours: 'Target Jam Belajar',
      progress: 'Progress (%)'
    };

    RC_SAFE_DOM.setSafeHtml(rootEl, [
      '<div class="rc-cert-root">',
      '  <div class="rc-page-header" style="margin-bottom:4px;">',
      '    <div>',
      '      <h1 class="type-large-title">Certification Wallet</h1>',
      '    </div>',
      '  </div>',
      '  <div data-cert-kpi-slot="1"></div>',
      '  <div class="rc-cert-sticky-bar">',
      '    <div class="rc-cert-bar-top">',
      '      <div class="apple-search-wrap">',
      '        <span class="rc-search-icon">' + (I.search || '') + '</span>',
      '        <input type="search" class="apple-input" data-cert-search="1" placeholder="Cari sertifikasi, penerbit, atau silabus…" value="' + esc(_modState.search) + '" aria-label="Cari sertifikasi" />',
      '        <button type="button" class="rc-search-clear" data-cert-search-clear="1" aria-label="Hapus pencarian" style="' + (_modState.search ? '' : 'display:none;') + '">' + (I.close || '×') + '</button>',
      '      </div>',
      '      <div class="rc-cert-bar-controls">',
      '        <select class="apple-select rc-cert-filter-select" data-cert-gantt-select="1" aria-label="Filter status Gantt">',
      ganttFilters.map(function (f) {
        return '<option value="' + esc(f.key) + '"' + (_modState.ganttFilter === f.key ? ' selected' : '') + '>Gantt: ' + esc(f.label) + '</option>';
      }).join(''),
      '        </select>',
      '        <select class="apple-select rc-cert-filter-select" data-cert-cost-select="1" aria-label="Filter biaya">',
      costFilters.map(function (f) {
        return '<option value="' + esc(f.key) + '"' + (_modState.costFilter === f.key ? ' selected' : '') + '>Biaya: ' + esc(f.label) + '</option>';
      }).join(''),
      '        </select>',
      '        <select class="apple-select rc-cert-filter-select" data-cert-domain-select="1" aria-label="Filter domain">',
      domainFilters.map(function (f) {
        return '<option value="' + esc(f.key) + '"' + (_modState.domainFilter === f.key ? ' selected' : '') + '>Domain: ' + esc(f.label) + '</option>';
      }).join(''),
      '        </select>',
      '        <select class="apple-select rc-cert-sort-select" data-cert-sort="1" aria-label="Urutkan sertifikasi">',
      Object.keys(sortLabels).map(function (k) {
        return '<option value="' + esc(k) + '"' + (_modState.sort === k ? ' selected' : '') + '>' + esc(sortLabels[k]) + '</option>';
      }).join(''),
      '        </select>',
      '        <div class="rc-segmented" data-cert-view-seg="1" role="tablist" aria-label="Mode tampilan sertifikasi">',
      '          <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '          <button type="button" class="rc-segmented-btn' + (_modState.viewMode === 'wallet' ? ' active' : '') + '" data-cert-view="wallet" role="tab" aria-selected="' + (_modState.viewMode === 'wallet' ? 'true' : 'false') + '">' + (I.award || I.grid || '') + '<span>Credential Wallet</span></button>',
      '          <button type="button" class="rc-segmented-btn' + (_modState.viewMode === 'table' ? ' active' : '') + '" data-cert-view="table" role="tab" aria-selected="' + (_modState.viewMode === 'table' ? 'true' : 'false') + '">' + (I.list || '') + '<span>Table View</span></button>',
      '          <button type="button" class="rc-segmented-btn' + (_modState.viewMode === 'ladder' ? ' active' : '') + '" data-cert-view="ladder" role="tab" aria-selected="' + (_modState.viewMode === 'ladder' ? 'true' : 'false') + '">' + (I.gantt || '') + '<span>Learning Ladder</span></button>',
      '        </div>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <div class="rc-cert-counter-bar">',
      '    <div data-cert-counter="1"></div>',
      '  </div>',
      '  <div data-cert-results="1"></div>',
      '</div>'
    ].join('\n'));

    var kpiSlot = rootEl.querySelector('[data-cert-kpi-slot]');
    var bannerSlot = rootEl.querySelector('[data-cert-banner-slot]');
    var searchInput = rootEl.querySelector('[data-cert-search]');
    var searchClear = rootEl.querySelector('[data-cert-search-clear]');
    var sortSelect = rootEl.querySelector('[data-cert-sort]');
    var viewSeg = rootEl.querySelector('[data-cert-view-seg]');
    var counterEl = rootEl.querySelector('[data-cert-counter]');
    var resultsEl = rootEl.querySelector('[data-cert-results]');

    var ganttSelect = rootEl.querySelector('[data-cert-gantt-select]');
    var costSelect = rootEl.querySelector('[data-cert-cost-select]');
    var domainSelect = rootEl.querySelector('[data-cert-domain-select]');

    initSeg(viewSeg);

    function syncFilterChips() {
      if (ganttSelect) ganttSelect.value = _modState.ganttFilter;
      if (costSelect) costSelect.value = _modState.costFilter;
      if (domainSelect) domainSelect.value = _modState.domainFilter;
      rootEl.querySelectorAll('[data-cert-view]').forEach(function (b) {
        var active = b.getAttribute('data-cert-view') === _modState.viewMode;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      initSeg(viewSeg);
    }

    function renderKpis() {
      if (!kpiSlot) return;
      RC_SAFE_DOM.setSafeHtml(kpiSlot, buildKpiStripHtml(allItems, readState(store)));
      kpiSlot.querySelectorAll('[data-kpi-inspect]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var cid = btn.getAttribute('data-kpi-inspect');
          if (cid) openInspector(cid);
        });
      });
    }

    function renderBanner() {
      if (!bannerSlot) return;
      RC_SAFE_DOM.setSafeHtml(bannerSlot, buildSavingsBannerHtml(allItems));
      var freeBtn = bannerSlot.querySelector('[data-cert-quick-free]');
      if (freeBtn) {
        freeBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          _modState.costFilter = _modState.costFilter === 'FREE' ? 'ALL' : 'FREE';
          syncFilterChips();
          renderResults();
        });
      }
      var majorBtn = bannerSlot.querySelector('[data-cert-quick-major]');
      if (majorBtn) {
        majorBtn.addEventListener('click', function (ev) {
          ev.preventDefault();
          ev.stopPropagation();
          _modState.ganttFilter = _modState.ganttFilter === 'MAJOR' ? 'ALL' : 'MAJOR';
          syncFilterChips();
          renderResults();
        });
      }
    }

    function resetAllFilters() {
      _modState.search = '';
      _modState.ganttFilter = 'ALL';
      _modState.costFilter = 'ALL';
      _modState.domainFilter = 'ALL';
      if (searchInput) searchInput.value = '';
      if (searchClear) searchClear.style.display = 'none';
      syncFilterChips();
      renderResults();
    }

    function bindResultInteractions() {
      // Prevent inspector open on interactive controls
      resultsEl.querySelectorAll('.rc-no-inspect, [data-cert-ext], [data-cert-status], [data-cert-add-hour], [data-cert-timebox]').forEach(function (el) {
        el.addEventListener('click', stopBubble);
        el.addEventListener('mousedown', stopBubble);
      });

      // Quick +1 Jam Belajar
      resultsEl.querySelectorAll('[data-cert-add-hour]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          stopBubble(ev);
          var certId = btn.getAttribute('data-cert-add-hour');
          var cert = itemsById[certId];
          if (!cert) return;

          var prevToken = _renderToken;
          mutateHours(store, certId, 1);
          var updatedState = readState(store);
          var nextLogged = getCertHours(updatedState, certId);
          toast('+1 jam belajar dicatat untuk ' + cert.name.slice(0, 34) + ' (' + fmtNum(nextLogged) + '/' + cert.studyHours + ' jam)', 'success');

          if (_renderToken === prevToken) {
            renderKpis();
            renderResults();
          }
        });
      });

      // Quick + Timebox (60m study block)
      resultsEl.querySelectorAll('[data-cert-timebox]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          stopBubble(ev);
          var certId = btn.getAttribute('data-cert-timebox');
          var cert = itemsById[certId];
          if (!cert) return;

          var curState = readState(store);
          var calState = global.RC_CALENDAR && global.RC_CALENDAR.state;
          var targetDate = (calState && (calState.selectedDate || calState.activeDate)) || '2027-01-06';
          var existingOnDay = Array.isArray(curState.timeboxBlocks)
            ? curState.timeboxBlocks.filter(function (b) { return b && b.date === targetDate; })
            : [];
          var startMin = 1140; // 19:00 default evening deep work
          while (existingOnDay.some(function (b) { return Math.abs((b.startMinute || 0) - startMin) < 45; }) && startMin < 1320) {
            startMin += 60;
          }
          var hh = String(Math.floor(startMin / 60)).padStart(2, '0');
          var mm = String(startMin % 60).padStart(2, '0');

          var prevToken = _renderToken;
          mutateAddTimebox(store, {
            date: targetDate,
            startMinute: startMin,
            startHour: Number((startMin / 60).toFixed(2)),
            durationMin: 60,
            durationMinutes: 60,
            title: 'Belajar: ' + cert.name,
            category: 'Sertifikasi',
            notes: cert.issuer + ' • Target ' + cert.studyHours + ' jam',
            completed: false,
            linkedEventId: cert.id
          });

          toast('Blok 60m dijadwalkan di Timebox (' + targetDate + ' ' + hh + ':' + mm + ')', 'success');
          if (_renderToken === prevToken) {
            renderKpis();
          }
        });
      });

      // Status pill selector
      resultsEl.querySelectorAll('[data-cert-status]').forEach(function (sel) {
        sel.addEventListener('change', function (ev) {
          stopBubble(ev);
          var certId = sel.getAttribute('data-cert-status');
          var nextStatus = sel.value;
          sel.className = 'rc-cert-status-select is-' + nextStatus + ' rc-no-inspect';

          var prevToken = _renderToken;
          mutateStatus(store, certId, nextStatus);
          var cert = itemsById[certId];
          toast((cert ? cert.name.slice(0, 34) : certId) + ' • ' + (STATUS_LABELS[nextStatus] || nextStatus), nextStatus === 'completed' ? 'success' : 'info');

          if (_renderToken === prevToken) {
            renderKpis();
          }
        });
      });

      // Learning Ladder reserve shelf toggle
      var reserveToggle = resultsEl.querySelector('[data-ladder-toggle-reserve]');
      if (reserveToggle) {
        reserveToggle.addEventListener('click', function () {
          _modState.ladderReserveExpanded = !_modState.ladderReserveExpanded;
          renderResults();
        });
      }
    }

    function renderResults() {
      var curState = readState(store);
      var prevTableWrap = resultsEl.querySelector('.rc-table-wrap');
      var prevScrollLeft = prevTableWrap ? prevTableWrap.scrollLeft : 0;

      var list = getFilteredItems(allItems, curState);
      var hasActiveFilters = Boolean(
        _modState.search ||
        _modState.ganttFilter !== 'ALL' ||
        _modState.costFilter !== 'ALL' ||
        _modState.domainFilter !== 'ALL'
      );

      if (counterEl) {
        var resetHtml = hasActiveFilters
          ? ' <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" data-cert-reset="1" style="min-height:22px;padding:1px 8px;margin-left:6px;">Reset Filter</button>'
          : '';
        RC_SAFE_DOM.setSafeHtml(counterEl, 'Menampilkan <strong>' + esc(list.length) + '</strong> dari <strong>' + esc(allItems.length) + '</strong> sertifikasi' +
          resetHtml);
        var rstBtn = counterEl.querySelector('[data-cert-reset]');
        if (rstBtn) rstBtn.addEventListener('click', resetAllFilters);
      }

      if (list.length === 0) {
        RC_SAFE_DOM.setSafeHtml(resultsEl, [
          '<div class="apple-card rc-cert-empty">',
          '  <div class="type-headline" style="margin-bottom:6px;">Tidak ada sertifikasi yang sesuai filter</div>',
          '  <p class="type-subheadline" style="color:var(--label-secondary);margin:0 0 14px 0;">Ubah kata kunci, filter Gantt, skema biaya, domain, atau filter jalur di bilah atas.</p>',
          '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-cert-empty-reset="1">Tampilkan Semua (' + esc(allItems.length) + ')</button>',
          '</div>'
        ].join('\n'));
        var empReset = resultsEl.querySelector('[data-cert-empty-reset]');
        if (empReset) empReset.addEventListener('click', resetAllFilters);
        return;
      }

      if (_modState.viewMode === 'table') {
        RC_SAFE_DOM.setSafeHtml(resultsEl, renderTableView(list, curState));
        var nextTableWrap = resultsEl.querySelector('.rc-table-wrap');
        if (nextTableWrap && prevScrollLeft > 0) nextTableWrap.scrollLeft = prevScrollLeft;
      } else if (_modState.viewMode === 'ladder') {
        RC_SAFE_DOM.setSafeHtml(resultsEl, renderLadderView(list, curState));
      } else {
        RC_SAFE_DOM.setSafeHtml(resultsEl, renderWalletView(list, curState));
      }

      bindResultInteractions();
    }

    // Delegated card/row click -> RC_INSPECTOR.open('certification', id)
    resultsEl.addEventListener('click', function (ev) {
      var target = ev.target;
      if (!target) return;
      if (target.closest && target.closest('.rc-no-inspect, button, select, input, a, label, [data-ladder-toggle-reserve]')) {
        return;
      }
      var carrier = target.closest ? target.closest('[data-inspect-id]') : null;
      if (!carrier) return;
      var id = carrier.getAttribute('data-inspect-id');
      if (id) openInspector(id);
    });

    resultsEl.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var target = ev.target;
      if (!target || /^(BUTTON|SELECT|INPUT|A|TEXTAREA)$/.test(target.tagName)) return;
      var id = target.getAttribute && target.getAttribute('data-inspect-id');
      if (id) {
        ev.preventDefault();
        openInspector(id);
      }
    });

    // Search & Filters Listeners
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        _modState.search = searchInput.value;
        if (searchClear) searchClear.style.display = _modState.search ? '' : 'none';
        renderResults();
      });
    }

    if (searchClear) {
      searchClear.addEventListener('click', function () {
        _modState.search = '';
        if (searchInput) {
          searchInput.value = '';
          searchInput.focus();
        }
        searchClear.style.display = 'none';
        renderResults();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        _modState.sort = sortSelect.value;
        renderResults();
      });
    }

    rootEl.querySelectorAll('[data-cert-view]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _modState.viewMode = btn.getAttribute('data-cert-view') || 'wallet';
        syncFilterChips();
        renderResults();
      });
    });

    if (ganttSelect) {
      ganttSelect.addEventListener('change', function () {
        _modState.ganttFilter = ganttSelect.value || 'ALL';
        renderResults();
      });
    }

    if (costSelect) {
      costSelect.addEventListener('change', function () {
        _modState.costFilter = costSelect.value || 'ALL';
        renderResults();
      });
    }

    if (domainSelect) {
      domainSelect.addEventListener('change', function () {
        _modState.domainFilter = domainSelect.value || 'ALL';
        renderResults();
      });
    }

    renderKpis();
    renderResults();
  };
})(typeof window !== 'undefined' ? window : globalThis);
