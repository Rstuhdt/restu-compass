/* ==========================================================================
   RESTU COMPASS · Module 01: Main Dashboard (Power BI x Apple HIG)
   Semantic Engine: window.RC_BI_ENGINE (10 Reactive DAX-Equivalent Measures)
   Dual Chart Engine: window.RC_CHARTS (Chart.js 4.4.7 + Pure Inline SVG Fallback)
   View Entrypoint:   window.RC_VIEWS.dashboard(rootEl, store)
   Deliverable:       fragments/06_mod_dashboard.js
   ========================================================================== */
(function (global) {
  'use strict';

  var doc = typeof global.document !== 'undefined' ? global.document : null;

  var _uiState = {
    semester: 'ALL',         // 'ALL' | 'SEM_2' .. 'SEM_8'
    source: 'ALL',           // 'ALL' | 'PERSONAL' | 'TEAM'
    status: 'ALL',           // 'ALL' | 'GANTT_ACTIVE' | 'IN_PROGRESS' | 'COMPLETED'
    filtersOpen: (typeof global.innerWidth === 'number' ? global.innerWidth >= 768 : true), // Collapsed on mobile first-fold, expanded on desktop
    profileOpen: false,      // Toggleable greeting details below h1
    expandedKpi: null,       // 'assets' | 'gantt' | 'audit' | 'recruitment-comp' | null
    openInsights: {},        // { bi01: true, ... }
    bi01Metric: 'year1',     // 'year1' | 'year3to5' | 'both'
    bi01Sort: 'desc',        // 'desc' | 'track'
    bi03ShowPrep: false,     // false (Org only) | true (+ Study/Prep hours)
    bi06Category: 'ALL',     // 'ALL' | 'Lomba' | 'Sertifikasi' | 'Beasiswa'
    bi08Metric: 'all',       // 'all' | 'ipk' | 'skd' | 'toefl' | 'riset'
    upNextAnchor: 'today',   // 'today' | 'kickoff'
    zoneETab: 'scholarships',// 'scholarships' | 'audit'
    auditSubTab: 'all',      // 'all' | 'duplications' | 'scheduleConflicts' | 'excludedItems'
    enginePref: 'auto'       // 'auto' | 'svg'
  };

  var _renderGen = 0;
  var _hasInitialAnimated = false;
  var _prevKpiValues = {
    assets: 0,
    execPct: 0,
    conflicts: 0,
    topComp: 0
  };
  var _activeRafIds = [];
  var _resizeObserver = null;
  var _activeBindings = null;
  var _lastDashboardCtx = null;

  /* ------------------------------------------------------------------------
     1. Idempotent Dashboard Styles (<style id="rc-style-dashboard">)
     ------------------------------------------------------------------------ */
  function injectDashboardStyles() {
    if (!doc || !doc.head) return;
    if (doc.getElementById('rc-style-dashboard')) return;

    /* Style block extracted to src/styles/mod_dashboard.css (strict CSP style-src self) */
  }

  /* ------------------------------------------------------------------------
     2. Shared Utilities, Formatting & Filter Predicates
     ------------------------------------------------------------------------ */
  function getUI() {
    return global.RC_UI || {};
  }

  function getLocalTodayISO() {
    var now = new Date();
    return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
  }

  function getIcons() {
    return global.RC_ICONS || {};
  }

  function getStore(storeArg) {
    if (storeArg && typeof storeArg.getState === 'function') return storeArg;
    if (global.RC_STORE && typeof global.RC_STORE.getState === 'function') return global.RC_STORE;
    return null;
  }

  function readState(storeArg) {
    var s = getStore(storeArg);
    if (s) return s.getState() || {};
    if (storeArg && typeof storeArg === 'object') return storeArg;
    return {};
  }

  function esc(str) {
    var ui = getUI();
    if (typeof ui.escapeHtml === 'function') return ui.escapeHtml(str);
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtIDR(n) {
    var ui = getUI();
    if (typeof ui.formatIDR === 'function') return ui.formatIDR(n);
    var num = Number(n);
    if (!Number.isFinite(num)) return 'Rp0';
    return (num < 0 ? '-' : '') + 'Rp' + new Intl.NumberFormat('id-ID').format(Math.round(Math.abs(num)));
  }

  function fmtCompactIDR(n) {
    var num = Number(n);
    if (!Number.isFinite(num)) return 'Rp0';
    var abs = Math.abs(num);
    var sign = num < 0 ? '-' : '';
    if (abs >= 1e9) {
      return sign + 'Rp' + (abs / 1e9).toFixed(1).replace(/\.0$/, '').replace('.', ',') + ' M';
    }
    if (abs >= 1e6) {
      return sign + 'Rp' + (abs / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',') + ' jt';
    }
    if (abs >= 1e3) {
      return sign + 'Rp' + new Intl.NumberFormat('id-ID').format(Math.round(abs / 1e3)) + ' rb';
    }
    return fmtIDR(num);
  }

  function fmtDec(n, digits) {
    var num = Number(n);
    if (!Number.isFinite(num)) return '0';
    var d = digits === undefined ? 1 : digits;
    return num.toFixed(d).replace('.', ',');
  }

  function fmtInt(n) {
    var num = Number(n);
    if (!Number.isFinite(num)) return '0';
    return new Intl.NumberFormat('id-ID').format(Math.round(num));
  }

  function clamp(num, min, max) {
    var n = Number(num);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '#007AFF').replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return 'rgba(0, 122, 255, ' + alpha + ')';
    }
    var r = parseInt(clean.slice(0, 2), 16);
    var g = parseInt(clean.slice(2, 4), 16);
    var b = parseInt(clean.slice(4, 6), 16);
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }

  function normalizeTrackCode(raw) {
    if (!raw) return 'ALL';
    var up = String(raw).trim().toUpperCase();
    if (up === 'ALL' || up === 'SEMUA') return 'ALL';
    if (up.indexOf('TRACK_1') !== -1 || up.indexOf('TRACK 1') !== -1 || up === '1' || up === 'CPNS') return 'TRACK_1';
    if (up.indexOf('TRACK_2') !== -1 || up.indexOf('TRACK 2') !== -1 || up === '2' || up === 'KSSK') return 'TRACK_2';
    if (up.indexOf('TRACK_3') !== -1 || up.indexOf('TRACK 3') !== -1 || up === '3' || up.indexOf('ODP') !== -1) return 'TRACK_3';
    if (up.indexOf('TRACK_4') !== -1 || up.indexOf('TRACK 4') !== -1 || up === '4' || up.indexOf('SWF') !== -1 || up.indexOf('IDX') !== -1 || up.indexOf('DANANTARA') !== -1) return 'TRACK_4';
    return 'ALL';
  }

  function matchesTrack(tracksArr, activeTrack) {
    if (!activeTrack || activeTrack === 'ALL') return true;
    var ui = getUI();
    if (typeof ui.matchesGlobalTrack === 'function') {
      return ui.matchesGlobalTrack(tracksArr, activeTrack);
    }
    if (!tracksArr) return false;
    var list = Array.isArray(tracksArr) ? tracksArr : [tracksArr];
    for (var i = 0; i < list.length; i++) {
      if (normalizeTrackCode(list[i]) === activeTrack) return true;
    }
    return false;
  }

  function normalizeSemesterFilter(raw) {
    if (!raw) return 'ALL';
    var up = String(raw).trim().toUpperCase();
    if (up === 'ALL' || up === 'SEMUA') return 'ALL';
    var m = up.match(/(?:SEM(?:ESTER)?[_\s-]*)([1-8])/);
    if (m) return 'SEM_' + m[1];
    if (/^[1-8]$/.test(up)) return 'SEM_' + up;
    return 'ALL';
  }

  function semesterNumFromFilter(semKey) {
    var m = String(semKey || '').match(/SEM_([1-8])/);
    return m ? Number(m[1]) : null;
  }

  function extractSemesterNumbers(text) {
    var str = String(text || '');
    if (!str) return [];
    var nums = {};
    // Match ranges like "Sem 2-3", "Sem 5 - 7", "Sem 4–6"
    var rangeRe = /(\d)\s*[-–]\s*(\d)/g;
    var rm;
    while ((rm = rangeRe.exec(str)) !== null) {
      var a = Number(rm[1]);
      var b = Number(rm[2]);
      if (a >= 1 && b <= 8 && a <= b) {
        for (var k = a; k <= b; k++) nums[k] = true;
      }
    }
    // Match slash pairs like "Sem 3/5", "Sem 2/4"
    var slashRe = /(\d)\s*\/\s*(\d)/g;
    var sm;
    while ((sm = slashRe.exec(str)) !== null) {
      var s1 = Number(sm[1]);
      var s2 = Number(sm[2]);
      if (s1 >= 1 && s1 <= 8) nums[s1] = true;
      if (s2 >= 1 && s2 <= 8) nums[s2] = true;
    }
    // Match "Sem X" or "Semester X"
    var singleRe = /(?:Sem(?:ester)?\s*)([1-8])/gi;
    var gm;
    while ((gm = singleRe.exec(str)) !== null) {
      nums[Number(gm[1])] = true;
    }
    if (/pasca[\s-]*lulus|2030[\s-]*2031|rekrutmen/i.test(str)) {
      nums[8] = true;
    }
    return Object.keys(nums).map(Number).sort(function (x, y) { return x - y; });
  }

  function matchesSemester(item, semFilter, defaultSemNum) {
    if (!semFilter || semFilter === 'ALL') return true;
    var targetNum = semesterNumFromFilter(semFilter);
    if (!targetNum) return true;
    var rawSem = item.targetSemester || item.targetSem || item.semester || item.openingCycle || '';
    var extracted = extractSemesterNumbers(rawSem);
    if (extracted.length === 0 && defaultSemNum) {
      extracted = [defaultSemNum];
    }
    return extracted.indexOf(targetNum) !== -1;
  }

  function normalizeSourceFilter(raw) {
    if (!raw) return 'ALL';
    var up = String(raw).trim().toUpperCase();
    if (up === 'ALL' || up === 'SEMUA') return 'ALL';
    if (up === 'PERSONAL' || up === 'PRIBADI' || up.indexOf('RESTU') !== -1) return 'PERSONAL';
    if (up === 'TEAM' || up === 'TIM' || up.indexOf('SINERGI') !== -1) return 'TEAM';
    return 'ALL';
  }

  function matchesSource(item, srcFilter, collectionKey) {
    if (!srcFilter || srcFilter === 'ALL') return true;
    var rawSrc = String(item.source || '');
    if (rawSrc) {
      var isPersonal = /restu pribadi/i.test(rawSrc);
      var isTeam = !isPersonal && /tim|sinergi/i.test(rawSrc);
      return srcFilter === 'PERSONAL' ? isPersonal : isTeam;
    }
    if (collectionKey === 'organizations') {
      // Organizations combine personal roles & team collaborations
      return srcFilter === 'PERSONAL' || /tim|panitia|kspm/i.test(String(item.name || ''));
    }
    if (collectionKey === 'fastTrack') {
      var isTeamFt = /tim|kec|cfa rc/i.test(String(item.program || '') + ' ' + String(item.eligibility || ''));
      return srcFilter === 'TEAM' ? isTeamFt : true;
    }
    // Scholarships, Internships, Recruitment are individual Restu pathways
    return srcFilter === 'PERSONAL';
  }

  function normalizeStatusFilter(raw) {
    if (!raw) return 'ALL';
    var up = String(raw).trim().toUpperCase();
    if (up === 'ALL' || up === 'SEMUA') return 'ALL';
    if (up === 'GANTT_ACTIVE' || up === 'TERPILIH' || up === 'GANTT') return 'GANTT_ACTIVE';
    if (up === 'IN_PROGRESS' || up === 'BERJALAN') return 'IN_PROGRESS';
    if (up === 'COMPLETED' || up === 'SELESAI' || up === 'TERCAPAI') return 'COMPLETED';
    return 'ALL';
  }

  function getEffectiveStatus(item, storeStatuses) {
    if (!item) return 'planned';
    var stMap = storeStatuses || {};
    if (item.id && stMap[item.id]) return stMap[item.id];
    if (item.status === 'completed' || item.status === 'in_progress') return item.status;
    if (item.ganttStatus === 'TERCAPAI') return 'completed';
    if (/TERJADWAL/i.test(String(item.priority || ''))) return 'in_progress';
    return 'planned';
  }

  function isGanttActiveItem(item, collectionKey) {
    if (!item) return false;
    if (collectionKey === 'competitions') {
      return item.ganttStatus === 'TERPILIH' || item.ganttStatus === 'TERCAPAI';
    }
    if (collectionKey === 'certifications') {
      return item.ganttStatus === 'TERPILIH';
    }
    if (collectionKey === 'scholarships') {
      return Boolean(item.isGanttPriority);
    }
    if (collectionKey === 'internships') {
      return !/OPSIONAL|AUDIT|JARING/i.test(String(item.priority || ''));
    }
    if (collectionKey === 'organizations') {
      return true;
    }
    if (collectionKey === 'fastTrack') {
      return item.status === 'completed' || /TERCAPAI|WAJIB/i.test(String(item.priority || ''));
    }
    if (collectionKey === 'recruitment') {
      return true;
    }
    return false;
  }

  function matchesStatus(item, statusFilter, storeStatuses, collectionKey) {
    if (!statusFilter || statusFilter === 'ALL') return true;
    var eff = getEffectiveStatus(item, storeStatuses);
    if (statusFilter === 'COMPLETED') return eff === 'completed';
    if (statusFilter === 'IN_PROGRESS') return eff === 'in_progress';
    if (statusFilter === 'GANTT_ACTIVE') return isGanttActiveItem(item, collectionKey);
    return true;
  }

  function getThemeTokens(themeArg) {
    var rootEl = doc && doc.documentElement ? doc.documentElement : null;
    var isDark = themeArg === 'dark' || (!themeArg && rootEl && rootEl.getAttribute('data-theme') === 'dark');
    var cs = null;
    try {
      if (rootEl && typeof global.getComputedStyle === 'function') {
        cs = global.getComputedStyle(rootEl);
      }
    } catch (_) {}

    function pick(varName, lightFallback, darkFallback) {
      if (cs && typeof cs.getPropertyValue === 'function') {
        var v = String(cs.getPropertyValue(varName) || '').trim();
        if (v) return v;
      }
      return isDark ? darkFallback : lightFallback;
    }

    return {
      isDark: isDark,
      bgSurface: pick('--bg-surface', '#FFFFFF', '#1C1C1E'),
      bgSecondary: pick('--bg-surface-secondary', '#F2F2F7', '#2C2C2E'),
      labelPrimary: pick('--label-primary', '#1D1D1F', '#F5F5F7'),
      labelSecondary: pick('--label-secondary', '#6E6E73', '#98989D'),
      labelTertiary: pick('--label-tertiary', '#AEAEB2', '#636366'),
      separator: pick('--separator', 'rgba(60, 60, 67, 0.14)', 'rgba(84, 84, 88, 0.45)'),
      gridLine: isDark ? 'rgba(235, 235, 245, 0.10)' : 'rgba(60, 60, 67, 0.08)',
      accentPrimary: pick('--accent-primary', '#007AFF', '#0A84FF'),
      green: isDark ? '#30D158' : '#28A745',
      indigo: isDark ? '#5E5CE6' : '#5856D6',
      blue: isDark ? '#0A84FF' : '#007AFF',
      orange: isDark ? '#FF9F0A' : '#FF9500',
      pink: isDark ? '#FF375F' : '#FF2D55',
      teal: isDark ? '#40C8E0' : '#30B0C7',
      red: isDark ? '#FF453A' : '#FF3B30',
      purple: isDark ? '#BF5AF2' : '#AF52DE',
      yellow: isDark ? '#FFD60A' : '#D99B00'
    };
  }

  function trackColor(trackCode, tokens) {
    var code = normalizeTrackCode(trackCode);
    if (code === 'TRACK_1') return tokens.green;
    if (code === 'TRACK_2') return tokens.indigo;
    if (code === 'TRACK_3') return tokens.blue;
    if (code === 'TRACK_4') return tokens.orange;
    return tokens.accentPrimary;
  }

  function trackShortLabel(trackCode) {
    var code = normalizeTrackCode(trackCode);
    if (code === 'TRACK_1') return 'Track 1: CPNS';
    if (code === 'TRACK_2') return 'Track 2: KSSK';
    if (code === 'TRACK_3') return 'Track 3: ODP';
    if (code === 'TRACK_4') return 'Track 4: SWF/IDX';
    return 'Semua Jalur';
  }

  function semesterLabel(semKey) {
    var map = {
      ALL: 'Semua Periode (2026–2031)',
      SEM_2: 'Sem 2 (Jan–Jun 2027)',
      SEM_3: 'Sem 3 (Jul–Des 2027)',
      SEM_4: 'Sem 4 (Jan–Jun 2028)',
      SEM_5: 'Sem 5 (Jul–Des 2028)',
      SEM_6: 'Sem 6 (Jan–Jun 2029)',
      SEM_7: 'Sem 7 (Jul–Des 2029)',
      SEM_8: 'Sem 8 & Rekrutmen (2030–2031)'
    };
    return map[semKey] || 'Semua Periode';
  }

  function shortInstitutionName(name) {
    var s = String(name || '');
    if (/Kementerian Keuangan/i.test(s)) return 'Kemenkeu (DJP)';
    if (/Badan Pemeriksa Keuangan/i.test(s)) return 'BPK RI';
    if (/BPKP/i.test(s)) return 'BPKP';
    if (/Bank Indonesia/i.test(s)) return 'BI · PCPM';
    if (/Otoritas Jasa Keuangan/i.test(s)) return 'OJK · PCAM';
    if (/Lembaga Penjamin Simpanan/i.test(s)) return 'LPS · PCP';
    if (/Mandiri/i.test(s)) return 'Bank Mandiri ODP';
    if (/Rakyat Indonesia/i.test(s)) return 'Bank BRI BFLP';
    if (/Negara Indonesia/i.test(s)) return 'Bank BNI ODP';
    if (/Syariah Indonesia/i.test(s)) return 'Bank BSI ODP';
    if (/Tabungan Negara/i.test(s)) return 'Bank BTN ODP';
    if (/Danantara/i.test(s)) return 'BPI Danantara';
    if (/Bursa Efek/i.test(s)) return 'IDX / BEI';
    if (/Danareksa/i.test(s)) return 'Danareksa IM';
    if (/Private & Global AM/i.test(s)) return 'Private & Global AM';
    return s.slice(0, 22);
  }

  function shortFastTrackName(ft) {
    var p = String((ft && ft.program) || '');
    if (/KEC Kemenkeu/i.test(p)) return 'KEC Kemenkeu 2026';
    if (/BULPS/i.test(p)) return 'BULPS LPS';
    if (/GenBI/i.test(p)) return 'GenBI BI UNAIR';
    if (/BSI Scholarship Prestasi/i.test(p)) return 'BSI Prestasi';
    if (/BNI Early/i.test(p)) return 'BNI ERP';
    if (/BRILiaN/i.test(p)) return 'BRILiaN BRI';
    if (/BSI Scholarship Talenta/i.test(p)) return 'BSI Talenta';
    if (/Mandiri Future/i.test(p)) return 'Mandiri Future ME';
    if (/CFA Institute/i.test(p)) return 'CFA RC UNAIR';
    if (/IDXternship/i.test(p)) return 'IDXternship BEI';
    return p.slice(0, 22);
  }

  /* ------------------------------------------------------------------------
     3. Semantic Analytics Engine: window.RC_BI_ENGINE
     ------------------------------------------------------------------------ */
  function computeAnalytics(dataArg, stateArg, filtersArg) {
    var data = dataArg || global.RC_DATA || {};
    var state = stateArg || readState() || {};
    var fIn = filtersArg || {};

    var activeTrack = normalizeTrackCode(fIn.track || state.globalTrackFilter || 'ALL');
    var activeSemester = normalizeSemesterFilter(fIn.semester || 'ALL');
    var activeSource = normalizeSourceFilter(fIn.source || 'ALL');
    var activeStatus = normalizeStatusFilter(fIn.status || 'ALL');

    var statuses = state.itemStatuses || {};
    var docVault = state.documentVault || {};
    var certHoursMap = state.certStudyHours || {};
    var orgSim = state.orgSimulatorRoles || {};

    var comps = Array.isArray(data.competitions) ? data.competitions : [];
    var certs = Array.isArray(data.certifications) ? data.certifications : [];
    var schs = Array.isArray(data.scholarships) ? data.scholarships : [];
    var orgs = Array.isArray(data.organizations) ? data.organizations : [];
    var ints = Array.isArray(data.internships) ? data.internships : [];
    var recs = Array.isArray(data.recruitmentInstitutions) ? data.recruitmentInstitutions : [];
    var fts = Array.isArray(data.fastTrackUNAIR) ? data.fastTrackUNAIR : [];
    var cals = Array.isArray(data.calendarEvents) ? data.calendarEvents : [];
    var docItems = Array.isArray(data.documentVaultItems) ? data.documentVaultItems : [];
    var sm = data.summaryMetrics || {};
    var rb = data.readinessBaseline || {};

    function applyFilters(list, colKey, opts) {
      opts = opts || {};
      return list.filter(function (item) {
        if (!item) return false;
        var trackField = item.tracks || (item.track ? [item.track] : ['TRACK_1', 'TRACK_2', 'TRACK_3', 'TRACK_4']);
        if (!matchesTrack(trackField, activeTrack)) return false;
        if (!opts.ignoreSemester && !matchesSemester(item, activeSemester, opts.defaultSem)) return false;
        if (!matchesSource(item, activeSource, colKey)) return false;
        if (!matchesStatus(item, activeStatus, statuses, colKey)) return false;
        return true;
      });
    }

    var fComps = applyFilters(comps, 'competitions');
    var fCerts = applyFilters(certs, 'certifications');
    var fSchs = applyFilters(schs, 'scholarships');
    var fOrgs = applyFilters(orgs, 'organizations');
    var fInts = applyFilters(ints, 'internships');
    var fFts = applyFilters(fts, 'fastTrack');
    var fRecs = applyFilters(recs, 'recruitment', { defaultSem: 8 });
    // For BI-01 & KPI-4 benchmark: keep recruitment matched by track/source/status even when inspecting Sem 2-7
    var fRecsBench = recs.filter(function (item) {
      var trackField = item.track ? [item.track] : item.tracks;
      if (!matchesTrack(trackField, activeTrack)) return false;
      if (!matchesSource(item, activeSource, 'recruitment')) return false;
      if (!matchesStatus(item, activeStatus, statuses, 'recruitment')) return false;
      return true;
    });

    var isUnfiltered =
      activeTrack === 'ALL' &&
      activeSemester === 'ALL' &&
      activeSource === 'ALL' &&
      activeStatus === 'ALL';

    /* Measure 1: M_TotalVerifiedPrograms (baseline = 127) */
    var M_TotalVerifiedPrograms =
      fComps.length +
      fCerts.length +
      fSchs.length +
      fOrgs.length +
      fInts.length +
      fRecs.length +
      fFts.length;

    /* Measure 2 & 3: M_ActiveGanttCount & M_ExecutionCompletionPct */
    var activePairs = [];
    var allFilteredPairs = [];

    function collectCollection(list, colKey) {
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        var stVal = getEffectiveStatus(it, statuses);
        allFilteredPairs.push({ item: it, colKey: colKey, status: stVal });
        if (isGanttActiveItem(it, colKey)) {
          activePairs.push({ item: it, colKey: colKey, status: stVal });
        }
      }
    }

    collectCollection(fComps, 'competitions');
    collectCollection(fCerts, 'certifications');
    collectCollection(fSchs, 'scholarships');
    collectCollection(fOrgs, 'organizations');
    collectCollection(fInts, 'internships');
    collectCollection(fFts, 'fastTrack');

    var M_ActiveGanttCount = activePairs.length;
    var completedCount = 0;
    var inProgressCount = 0;
    for (var pIdx = 0; pIdx < allFilteredPairs.length; pIdx++) {
      if (allFilteredPairs[pIdx].status === 'completed') completedCount++;
      else if (allFilteredPairs[pIdx].status === 'in_progress') inProgressCount++;
    }
    var M_ExecutionCompletionPct =
      M_ActiveGanttCount > 0
        ? clamp(Math.round((completedCount / M_ActiveGanttCount) * 1000) / 10, 0, 100)
        : (completedCount > 0 ? 100 : 0);

    /* Document Vault Readiness (inner ring of KPI-2) */
    var vaultTotal = docItems.length || 8;
    var vaultScoreSum = 0;
    var vaultReadyCount = 0;
    for (var dIdx = 0; dIdx < vaultTotal; dIdx++) {
      var dItem = docItems[dIdx];
      var dId = dItem ? dItem.id : ('DOC-0' + (dIdx + 1));
      var dSt = (docVault[dId] && docVault[dId].status) || (dItem && dItem.defaultStatus) || 'pending';
      if (dSt === 'ready' || dSt === 'completed') {
        vaultReadyCount++;
        vaultScoreSum += 1;
      } else if (dSt === 'in_progress') {
        vaultScoreSum += 0.5;
      }
    }
    var vaultPct = Math.round((vaultScoreSum / Math.max(1, vaultTotal)) * 1000) / 10;

    /* Measure 4: M_AvgRecruitmentFitScore (baseline = 95.3) */
    var recCalcSet = fRecsBench.length > 0 ? fRecsBench : fRecs;
    var M_AvgRecruitmentFitScore = 0;
    if (recCalcSet.length > 0) {
      var fitSum = recCalcSet.reduce(function (s, r) { return s + (Number(r.fitScore) || 0); }, 0);
      M_AvgRecruitmentFitScore = Math.round((fitSum / recCalcSet.length) * 10) / 10;
    }

    /* Measure 5 & 6: M_TopYear1CompIDR (baseline = 333000000; Track 4 = 288000000) & M_AvgYear1CompIDR (baseline = 221021613) */
    var topCompRow = null;
    var M_TopYear1CompIDR = 0;
    if (recCalcSet.length > 0) {
      var sortedByY1 = recCalcSet.slice().sort(function (a, b) {
        return (Number(b.compYear1Total) || 0) - (Number(a.compYear1Total) || 0);
      });
      topCompRow = sortedByY1[0];
      M_TopYear1CompIDR = Number(topCompRow.compYear1Total) || 0;
    }

    var M_AvgYear1CompIDR = 0;
    if (isUnfiltered || (activeTrack === 'ALL' && recCalcSet.length === recs.length && recs.length === 15)) {
      M_AvgYear1CompIDR = Number(sm.avgYear1CompIDR) || 221021613;
    } else if (recCalcSet.length > 0) {
      var compSum = recCalcSet.reduce(function (s, r) { return s + (Number(r.compYear1Total) || 0); }, 0);
      M_AvgYear1CompIDR = Math.round(compSum / recCalcSet.length);
    }

    /* Measure 7: M_PeakWeeklyOrgHours (baseline = 12, avg = 7.8) */
    var baseWorkload = Array.isArray(rb.weeklyWorkload8Sem) ? rb.weeklyWorkload8Sem : [];
    var workloadRows = baseWorkload.map(function (row, idx) {
      var semNum = idx + 1;
      var semKey = 'SEM_' + semNum;
      var overrideHours = orgSim[semKey] !== undefined ? orgSim[semKey] : orgSim[row.sem];
      var orgHrs = typeof overrideHours === 'number' && Number.isFinite(overrideHours)
        ? overrideHours
        : (Number(row.orgHours) || 0);
      var kuliah = Number(row.kuliahHours) || 0;
      var lomba = Number(row.lombaRisetHours) || 0;
      var sertif = Number(row.sertifSkdHours) || 0;
      var orgCap = Number(row.orgCap) || 12;
      return {
        sem: row.sem,
        semKey: semKey,
        semNum: semNum,
        period: row.period,
        orgHours: orgHrs,
        kuliahHours: kuliah,
        lombaRisetHours: lomba,
        sertifSkdHours: sertif,
        prepHours: lomba + sertif,
        totalHours: kuliah + orgHrs + lomba + sertif,
        orgCap: orgCap,
        isOverCap: orgHrs > orgCap,
        isSelected: activeSemester !== 'ALL' && activeSemester === semKey
      };
    });

    var scopedWorkload = activeSemester !== 'ALL'
      ? workloadRows.filter(function (w) { return w.semKey === activeSemester; })
      : workloadRows;

    var M_PeakWeeklyOrgHours = scopedWorkload.length > 0
      ? scopedWorkload.reduce(function (m, w) { return Math.max(m, w.orgHours); }, 0)
      : 0;

    var avgWeeklyOrgHours = scopedWorkload.length > 0
      ? Math.round((scopedWorkload.reduce(function (s, w) { return s + w.orgHours; }, 0) / scopedWorkload.length) * 10) / 10
      : 0;
    if (activeSemester === 'ALL' && Object.keys(orgSim).length === 0 && sm.organizationsAvgWeeklyHours) {
      avgWeeklyOrgHours = Number(sm.organizationsAvgWeeklyHours) || 7.8;
    }

    /* Measure 8: M_TrackReadiness (Reactive per Track + Certs/Lang + Org/Intern) */
    var baseCurr = rb.current2026 || { TRACK_1: 35, TRACK_2: 28, TRACK_3: 32, TRACK_4: 42, certsAndLang: 25, orgAndIntern: 48 };
    var baseTgt = rb.target2030 || { TRACK_1: 95, TRACK_2: 94, TRACK_3: 94, TRACK_4: 96, certsAndLang: 95, orgAndIntern: 95 };

    function computeTrackScore(tKey, baseVal) {
      var tComps = comps.filter(function (x) { return matchesTrack(x.tracks, tKey); });
      var tCerts = certs.filter(function (x) { return matchesTrack(x.tracks, tKey); });
      var tOrgsInts = orgs.concat(ints).filter(function (x) { return matchesTrack(x.tracks, tKey); });
      var tFts = fts.filter(function (x) { return matchesTrack(x.tracks, tKey); });

      function ratio(list, defaultDoneIds) {
        if (!list.length) return 0;
        var extra = 0;
        for (var i = 0; i < list.length; i++) {
          var stv = getEffectiveStatus(list[i], statuses);
          var isSeed = defaultDoneIds.indexOf(list[i].id) !== -1;
          if (stv === 'completed') extra += isSeed ? 0 : 1;
          else if (stv === 'in_progress') extra += isSeed ? 0 : 0.45;
        }
        return clamp(extra / Math.max(1, list.length), 0, 1);
      }

      var seedDone = ['COMP-18', 'FT-01', 'ORG-01', 'INT-01'];
      var compLift = ratio(tComps, seedDone) * 30;
      var certLift = ratio(tCerts, seedDone) * 25;
      var oiLift = ratio(tOrgsInts, seedDone) * 20;
      var ftLift = ratio(tFts, seedDone) * 15;
      var vaultLift = (vaultReadyCount / Math.max(1, vaultTotal)) * 10;
      return Math.round(clamp(Number(baseVal) + compLift + certLift + oiLift + ftLift + vaultLift, 0, 100));
    }

    var loggedCertHours = Object.keys(certHoursMap).reduce(function (s, k) {
      return s + (Number(certHoursMap[k]) || 0);
    }, 0);
    var certDoneExtra = certs.filter(function (c) { return getEffectiveStatus(c, statuses) === 'completed'; }).length;
    var certsAndLangScore = Math.round(clamp(
      (Number(baseCurr.certsAndLang) || 25) + certDoneExtra * 4 + Math.min(20, loggedCertHours * 0.15) + (vaultReadyCount * 1.5),
      0, 100
    ));

    var oiDoneExtra = orgs.concat(ints).filter(function (x) {
      return getEffectiveStatus(x, statuses) === 'completed' && x.id !== 'ORG-01' && x.id !== 'INT-01';
    }).length;
    var orgAndInternScore = Math.round(clamp(
      (Number(baseCurr.orgAndIntern) || 48) + oiDoneExtra * 3.5 + (vaultReadyCount * 1.2),
      0, 100
    ));

    var trackScoresMap = {
      TRACK_1: computeTrackScore('TRACK_1', baseCurr.TRACK_1),
      TRACK_2: computeTrackScore('TRACK_2', baseCurr.TRACK_2),
      TRACK_3: computeTrackScore('TRACK_3', baseCurr.TRACK_3),
      TRACK_4: computeTrackScore('TRACK_4', baseCurr.TRACK_4),
      certsAndLang: certsAndLangScore,
      orgAndIntern: orgAndInternScore
    };
    trackScoresMap.overallPct = Math.round((
      (trackScoresMap.TRACK_1 + trackScoresMap.TRACK_2 + trackScoresMap.TRACK_3 +
       trackScoresMap.TRACK_4 + trackScoresMap.certsAndLang + trackScoresMap.orgAndIntern) / 6
    ) * 10) / 10;

    /* Measure 9: M_DaysToGraduation2030 */
    var gradTargetDate = new Date('2030-06-30T00:00:00+07:00');
    var M_DaysToGraduation2030 = Math.max(0, Math.ceil((gradTargetDate.getTime() - Date.now()) / 86400000));

    /* Measure 10: M_ScholarshipConflictCount (Dual-restricted anti-double-funding check) */
    var activeDualBySem = {};
    for (var sIdx = 0; sIdx < schs.length; sIdx++) {
      var sch = schs[sIdx];
      if (!sch || !sch.isDualRestricted) continue;
      var schEff = getEffectiveStatus(sch, statuses);
      if (schEff === 'in_progress' || schEff === 'completed') {
        var sems = extractSemesterNumbers(sch.targetSemester);
        var primarySem = sems.length > 0 ? ('SEM_' + sems[0]) : 'GENERAL';
        activeDualBySem[primarySem] = (activeDualBySem[primarySem] || 0) + 1;
      }
    }
    var M_ScholarshipConflictCount = 0;
    Object.keys(activeDualBySem).forEach(function (semK) {
      if (activeDualBySem[semK] > 1) {
        M_ScholarshipConflictCount += activeDualBySem[semK] - 1;
      }
    });

    /* --- Chart Datasets (BI-01 .. BI-08) --- */
    // BI-01: 15-Institution Compensation Benchmark
    var bi01Rows = recCalcSet.map(function (r) {
      var y1 = Number(r.compYear1Total) || 0;
      var y3m = Number(r.compYear3to5Monthly) || 0;
      return {
        id: r.id,
        no: r.no,
        name: r.name,
        shortName: shortInstitutionName(r.name),
        program: r.program,
        track: r.track,
        trackLabel: r.trackLabel || trackShortLabel(r.track),
        entryGrade: r.entryGrade,
        fitScore: Number(r.fitScore) || 0,
        quota2026: r.quota2026,
        compYear1Total: y1,
        compYear3to5Monthly: y3m,
        compYear3to5Annualized: y3m * 12,
        y1Millions: Math.round((y1 / 1e6) * 10) / 10,
        y3mMillions: Math.round((y3m / 1e6) * 10) / 10,
        y3aMillions: Math.round(((y3m * 12) / 1e6) * 10) / 10
      };
    });

    // BI-02: 6-Axis Readiness Radar (concise axis labels to prevent edge clipping)
    var axisShortMap = {
      TRACK_1: 'Track 1: CPNS',
      TRACK_2: 'Track 2: KSSK',
      TRACK_3: 'Track 3: ODP',
      TRACK_4: 'Track 4: SWF',
      certsAndLang: 'Cert & Bahasa',
      orgAndIntern: 'Org & Magang'
    };
    var radarAxes = Array.isArray(rb.radarAxes) && rb.radarAxes.length === 6
      ? rb.radarAxes
      : [
          { key: 'TRACK_1', label: 'Track 1: CPNS' },
          { key: 'TRACK_2', label: 'Track 2: KSSK' },
          { key: 'TRACK_3', label: 'Track 3: ODP' },
          { key: 'TRACK_4', label: 'Track 4: SWF' },
          { key: 'certsAndLang', label: 'Cert & Bahasa' },
          { key: 'orgAndIntern', label: 'Org & Magang' }
        ];

    var bi02 = {
      axes: radarAxes,
      labels: radarAxes.map(function (a) { return axisShortMap[a.key] || a.label; }),
      fullLabels: radarAxes.map(function (a) { return a.label; }),
      keys: radarAxes.map(function (a) { return a.key; }),
      currentValues: radarAxes.map(function (a) { return trackScoresMap[a.key] || 0; }),
      targetValues: radarAxes.map(function (a) { return Number(baseTgt[a.key]) || 95; }),
      activeTrack: activeTrack
    };

    // BI-03: 8-Semester Workload Guardrail
    var bi03 = {
      rows: workloadRows,
      cap: 12,
      peak: M_PeakWeeklyOrgHours,
      avgOrg: avgWeeklyOrgHours
    };

    // BI-04: 7-Semester Activity Distribution
    var baseSemDist = Array.isArray(data.semesterDistribution) ? data.semesterDistribution : [];
    var isOnlySemOrAll = activeTrack === 'ALL' && activeSource === 'ALL' && activeStatus === 'ALL';
    var bi04Rows = baseSemDist.map(function (row, idx) {
      var semNum = idx + 2;
      var semKey = 'SEM_' + semNum;
      var lCnt = Number(row.lombaCount) || 0;
      var sCnt = Number(row.sertifCount) || 0;
      var bCnt = Number(row.beasiswaCount) || 0;
      if (!isOnlySemOrAll) {
        lCnt = fComps.filter(function (c) {
          return isGanttActiveItem(c, 'competitions') && matchesSemester(c, semKey);
        }).length;
        sCnt = fCerts.filter(function (c) {
          return isGanttActiveItem(c, 'certifications') && matchesSemester(c, semKey);
        }).length;
        bCnt = fSchs.filter(function (s) {
          return isGanttActiveItem(s, 'scholarships') && matchesSemester(s, semKey);
        }).length;
      }
      return {
        sem: row.sem,
        semKey: semKey,
        period: row.period,
        lombaCount: lCnt,
        sertifCount: sCnt,
        beasiswaCount: bCnt,
        totalCount: lCnt + sCnt + bCnt,
        focusNote: row.focusNote,
        isSelected: activeSemester === semKey,
        isDimmed: activeSemester !== 'ALL' && activeSemester !== semKey
      };
    });

    // BI-05: Career Portfolio Conversion Funnel
    var funnelPctGantt = M_TotalVerifiedPrograms > 0
      ? Math.round((M_ActiveGanttCount / M_TotalVerifiedPrograms) * 1000) / 10
      : 0;
    var funnelPctInProg = M_ActiveGanttCount > 0
      ? Math.round((inProgressCount / M_ActiveGanttCount) * 1000) / 10
      : 0;
    var funnelPctDone = M_ActiveGanttCount > 0
      ? Math.round((completedCount / M_ActiveGanttCount) * 1000) / 10
      : 0;

    var bi05Stages = [
      { key: 'ALL', label: 'Database Terverifikasi', shortLabel: 'Verified Assets', count: M_TotalVerifiedPrograms, pctOfTotal: 100, convLabel: '100,0%', filterStatus: 'ALL' },
      { key: 'GANTT_ACTIVE', label: 'Terpilih Roadmap Gantt', shortLabel: 'Aktif Gantt', count: M_ActiveGanttCount, pctOfTotal: funnelPctGantt, convLabel: fmtDec(funnelPctGantt, 1) + '%', filterStatus: 'GANTT_ACTIVE' },
      { key: 'IN_PROGRESS', label: 'Sedang Berjalan', shortLabel: 'In Progress', count: inProgressCount, pctOfTotal: M_TotalVerifiedPrograms > 0 ? Math.round((inProgressCount / M_TotalVerifiedPrograms) * 1000) / 10 : 0, convLabel: fmtDec(funnelPctInProg, 1) + '% Gantt', filterStatus: 'IN_PROGRESS' },
      { key: 'COMPLETED', label: 'Selesai / Tercapai', shortLabel: 'Completed', count: completedCount, pctOfTotal: M_TotalVerifiedPrograms > 0 ? Math.round((completedCount / M_TotalVerifiedPrograms) * 1000) / 10 : 0, convLabel: fmtDec(funnelPctDone, 1) + '% Gantt', filterStatus: 'COMPLETED' }
    ];

    // BI-06: Urgency vs Impact Bubble Quadrant (27 Lomba + 20 Sertif + 29 Beasiswa)
    var bubblePoints = [];
    var quadCounts = { I: 0, II: 0, III: 0, IV: 0 };

    function pushBubbles(list, catLabel, inspectType, getPriority) {
      for (var i = 0; i < list.length; i++) {
        var it = list[i];
        var rawU = Number(it.urgencyScore);
        var rawI = Number(it.impactScore);
        var u = Number.isFinite(rawU) ? clamp(rawU, 62, 100) : 82;
        var imp = Number.isFinite(rawI) ? clamp(rawI, 76, 100) : 85;
        var prio = Number(getPriority(it)) || 88;
        // Deterministic micro-jitter inside same quadrant to separate overlapping coordinates cleanly
        var angle = ((i * 137.5) % 360) * (Math.PI / 180);
        var jX = u + Math.cos(angle) * 0.45;
        var jY = imp + Math.sin(angle) * 0.45;
        jX = u >= 85 ? clamp(jX, 85.25, 100.4) : clamp(jX, 62.5, 84.75);
        jY = imp >= 85 ? clamp(jY, 85.25, 100.4) : clamp(jY, 76.5, 84.75);

        var quad = (u >= 85 && imp >= 85) ? 'I' : (u < 85 && imp >= 85) ? 'II' : (u < 85 && imp < 85) ? 'III' : 'IV';
        quadCounts[quad]++;

        bubblePoints.push({
          id: it.id,
          inspectType: inspectType,
          category: catLabel,
          name: it.name,
          subtitle: it.organizer || it.issuer || it.provider || '',
          urgency: u,
          impact: imp,
          plotX: Math.round(jX * 100) / 100,
          plotY: Math.round(jY * 100) / 100,
          priorityScore: Math.round(prio * 10) / 10,
          radius: Math.round(clamp(((prio - 72) / 28) * 9 + 5, 5, 14) * 10) / 10,
          tracks: it.tracks || [],
          targetSemester: it.targetSemester || '',
          status: getEffectiveStatus(it, statuses),
          quadrant: quad
        });
      }
    }

    pushBubbles(fComps, 'Lomba', 'competition', function (c) { return c.fitScore || c.impactScore; });
    pushBubbles(fCerts, 'Sertifikasi', 'certification', function (c) { return c.priorityScore || c.impactScore; });
    pushBubbles(fSchs, 'Beasiswa', 'scholarship', function (s) { return s.totalScore || s.fitScore; });

    // BI-07: 10 UNAIR Fast-Track Matrix
    var bi07Items = fts.map(function (ft) {
      var eff = getEffectiveStatus(ft, statuses);
      var trackField = ft.tracks || [];
      var matchesAll =
        matchesTrack(trackField, activeTrack) &&
        matchesSemester({ targetSemester: ft.targetSem }, activeSemester) &&
        matchesSource(ft, activeSource, 'fastTrack') &&
        matchesStatus(ft, activeStatus, statuses, 'fastTrack');
      var ringPct = eff === 'completed' ? 100 : (eff === 'in_progress' ? 58 : 18);
      var badgeText = eff === 'completed' ? 'TERCAPAI' : (eff === 'in_progress' ? 'BERJALAN' : (ft.priority || 'PRIORITAS'));
      return {
        id: ft.id,
        no: ft.no,
        program: ft.program,
        shortName: shortFastTrackName(ft),
        sponsor: ft.sponsor,
        targetSem: ft.targetSem,
        tracks: trackField,
        primaryTrack: trackField[0] || 'TRACK_3',
        status: eff,
        ringPct: ringPct,
        badgeText: badgeText,
        privileges: ft.privileges,
        conversionImpact: ft.conversionImpact,
        matchesFilter: matchesAll
      };
    });

    // BI-08: 8-Semester Academic & Exam Target Trajectory (from phases9[0..7])
    var rawPhases = (data.gantt && Array.isArray(data.gantt.phases9)) ? data.gantt.phases9.slice(0, 8) : [];
    var bi08Phases = rawPhases.map(function (p, idx) {
      var semNum = idx + 1;
      var ipk = Number(p.targetIPK) || 3.8;
      var skd = Number(p.targetSKD) || 310;
      var toefl = Number(p.targetTOEFL) || 500;
      var riset = Number(p.targetRiset) || 1;
      return {
        semNum: semNum,
        semKey: 'SEM_' + semNum,
        label: 'Sem ' + semNum + ' (' + String(p.phase || '').replace(/^Fase \d+:\s*/i, '') + ')',
        shortLabel: 'Sem ' + semNum,
        phase: p.phase,
        semester: p.semester,
        ipk: ipk,
        skd: skd,
        toefl: toefl,
        riset: riset,
        normIpk: Math.round(clamp(((ipk - 3.76) / (3.88 - 3.76)) * 100, 0, 100) * 10) / 10,
        normSkd: Math.round(clamp(((skd - 280) / (460 - 280)) * 100, 0, 100) * 10) / 10,
        normToefl: Math.round(clamp(((toefl - 480) / (595 - 480)) * 100, 0, 100) * 10) / 10,
        normRiset: Math.round(clamp(((riset - 0) / (20 - 0)) * 100, 0, 100) * 10) / 10,
        focusAcademic: p.focusAcademic,
        focusSkill: p.focusSkill,
        focusCert: p.focusCert
      };
    });

    /* --- Zona E: Up Next, Top 8 Scholarships & Audit Monitor --- */
    var filteredCal = cals.filter(function (ev) {
      if (!ev) return false;
      if (!matchesTrack(ev.tracks, activeTrack)) return false;
      if (!matchesSemester({ semester: ev.semester }, activeSemester)) return false;
      if (!matchesSource(ev, activeSource, 'calendar')) return false;
      if (activeStatus === 'COMPLETED') return Boolean((state.upNextDone || {})[ev.id]);
      if (activeStatus === 'IN_PROGRESS') return !((state.upNextDone || {})[ev.id]) && Boolean(ev.isCritical);
      return true;
    }).slice().sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || ''));
    });

    var todayISO = getLocalTodayISO();
    var milestoneCal = filteredCal.filter(function (ev) { return !ev.isRoutine; });
    var calPool = milestoneCal.length >= 7 ? milestoneCal : filteredCal;
    var kickoffList = calPool.filter(function (ev) { return String(ev.date || '') >= '2027-01-01'; }).slice(0, 7);
    if (kickoffList.length === 0) kickoffList = calPool.slice(0, 7);

    var todayList = calPool.filter(function (ev) { return String(ev.date || '') >= todayISO; }).slice(0, 7);
    if (todayList.length === 0) {
      todayList = calPool.filter(function (ev) { return ev.isCritical; }).slice(0, 7);
    }

    // Top 8 Priority Scholarships (Tab 1 Tabel 3: BU, BULPS, GenBI, Sobat Bumi, BNI ERP, BRILiaN, BSI, KSE)
    var top8Ids = ['SCH-01', 'SCH-02', 'SCH-03', 'SCH-04', 'SCH-09', 'SCH-08', 'SCH-07', 'SCH-13'];
    var top8Base = top8Ids.map(function (id) {
      for (var i = 0; i < schs.length; i++) {
        if (schs[i].id === id) return schs[i];
      }
      return null;
    }).filter(Boolean);

    var topScholarships = top8Base.filter(function (s) {
      if (!matchesTrack(s.tracks, activeTrack)) return false;
      if (!matchesSemester(s, activeSemester)) return false;
      if (!matchesSource(s, activeSource, 'scholarships')) return false;
      if (!matchesStatus(s, activeStatus, statuses, 'scholarships')) return false;
      return true;
    });
    if (topScholarships.length === 0 && fSchs.length > 0) {
      topScholarships = fSchs.slice(0, 8);
    }

    var auditLog = data.auditLog || {};
    var auditDup = Array.isArray(auditLog.duplications) ? auditLog.duplications : [];
    var auditCon = Array.isArray(auditLog.scheduleConflicts) ? auditLog.scheduleConflicts : [];
    var auditExc = Array.isArray(auditLog.excludedItems) ? auditLog.excludedItems : [];

    var measuresObj = {
      M_TotalVerifiedPrograms: M_TotalVerifiedPrograms,
      M_ActiveGanttCount: M_ActiveGanttCount,
      M_ExecutionCompletionPct: M_ExecutionCompletionPct,
      M_AvgRecruitmentFitScore: M_AvgRecruitmentFitScore,
      M_TopYear1CompIDR: M_TopYear1CompIDR,
      M_AvgYear1CompIDR: M_AvgYear1CompIDR,
      M_PeakWeeklyOrgHours: M_PeakWeeklyOrgHours,
      M_TrackReadiness: trackScoresMap,
      M_DaysToGraduation2030: M_DaysToGraduation2030,
      M_ScholarshipConflictCount: M_ScholarshipConflictCount
    };

    return Object.assign({}, measuresObj, {
      measures: measuresObj,
      filters: {
        track: activeTrack,
        semester: activeSemester,
        source: activeSource,
        status: activeStatus,
        isUnfiltered: isUnfiltered
      },
      summary: {
        cpnsQuota: Number(sm.cpns2026TotalQuota) || 4874,
        avgWeeklyOrgHours: avgWeeklyOrgHours,
        orgCapHours: 12,
        isOrgSafe: M_PeakWeeklyOrgHours <= 12,
        topCompRow: topCompRow,
        completedCount: completedCount,
        inProgressCount: inProgressCount,
        vaultReadyCount: vaultReadyCount,
        vaultTotalCount: vaultTotal,
        vaultPct: vaultPct,
        breakdown: {
          competitions: fComps.length,
          certifications: fCerts.length,
          scholarships: fSchs.length,
          organizations: fOrgs.length,
          internships: fInts.length,
          recruitment: fRecs.length,
          fastTrack: fFts.length
        }
      },
      charts: {
        bi01: {
          rows: bi01Rows,
          avgYear1: M_AvgYear1CompIDR,
          avgYear3to5: recCalcSet.length > 0
            ? Math.round(recCalcSet.reduce(function (s, r) { return s + (Number(r.compYear3to5Monthly) || 0); }, 0) / recCalcSet.length)
            : 0
        },
        bi02: bi02,
        bi03: bi03,
        bi04: { rows: bi04Rows },
        bi05: { stages: bi05Stages },
        bi06: { points: bubblePoints, quadCounts: quadCounts },
        bi07: { items: bi07Items },
        bi08: { phases: bi08Phases }
      },
      zoneE: {
        upNextKickoff: kickoffList,
        upNextToday: todayList,
        todayISO: todayISO,
        topScholarships: topScholarships,
        auditSummary: {
          duplicateCount: Number(auditLog.duplicateCount) || 0,
          dailyConflictCount: Number(auditLog.dailyConflictCount) || 0,
          totalResolutions: Number(auditLog.totalResolutions) || (auditDup.length + auditCon.length + auditExc.length),
          scholarshipConflicts: M_ScholarshipConflictCount,
          duplications: auditDup,
          scheduleConflicts: auditCon,
          excludedItems: auditExc
        }
      }
    });
  }

  global.RC_BI_ENGINE = {
    compute: computeAnalytics
  };

  /* ------------------------------------------------------------------------
     4. Custom External HTML Apple Glass Tooltip (#rc-chart-tooltip)
     ------------------------------------------------------------------------ */
  function ensureTooltipEl() {
    if (!doc || !doc.body) return null;
    var el = doc.getElementById('rc-chart-tooltip');
    if (!el) {
      el = doc.createElement('div');
      el.id = 'rc-chart-tooltip';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(el);
    }
    return el;
  }

  function hideGlassTooltip() {
    if (!doc) return;
    var el = doc.getElementById('rc-chart-tooltip');
    if (el) {
      el.classList.remove('visible');
      el.setAttribute('aria-hidden', 'true');
    }
  }

  function showGlassTooltip(clientX, clientY, title, subtitle, rows, footerHint) {
    var el = ensureTooltipEl();
    if (!el) return;

    var html = '<div style="font-size:13px;font-weight:600;color:var(--label-primary);line-height:1.3;">' + esc(title) + '</div>';
    if (subtitle) {
      html += '<div style="font-size:11px;color:var(--label-secondary);margin-top:2px;line-height:1.3;">' + esc(subtitle) + '</div>';
    }
    if (Array.isArray(rows) && rows.length > 0) {
      html += '<div style="height:0.5px;background:var(--separator);margin:8px 0;"></div>';
      html += '<div style="display:flex;flex-direction:column;gap:5px;">';
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        html +=
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px;">' +
          '  <span style="display:inline-flex;align-items:center;gap:6px;color:var(--label-secondary);">' +
          '    <span style="width:8px;height:8px;border-radius:9999px;background:' + esc(r.color || 'var(--accent-primary)') + ';flex-shrink:0;"></span>' +
          '    <span>' + esc(r.label) + '</span>' +
          '  </span>' +
          '  <strong style="color:var(--label-primary);font-variant-numeric:tabular-nums;text-align:right;">' + esc(r.value) + '</strong>' +
          '</div>';
      }
      html += '</div>';
    }

    RC_SAFE_DOM.setSafeHtml(el, html);
    el.classList.add('visible');
    el.setAttribute('aria-hidden', 'false');

    var vw = global.innerWidth || 1280;
    var vh = global.innerHeight || 800;
    var pad = 12;
    var w = el.offsetWidth || 240;
    var h = el.offsetHeight || 115;
    var x = Number(clientX) || 0;
    var y = Number(clientY) || 0;
    var left = x + 14;
    var top = y - 14;
    if (left + w + pad > vw) left = Math.max(pad, x - w - 14);
    if (top + h + pad > vh) top = Math.max(pad, vh - h - pad);
    if (top < pad) top = pad;
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function buildChartJsExternalTooltip(payloadBuilder) {
    return function externalTooltip(context) {
      var tooltipModel = context && context.tooltip;
      if (!tooltipModel || tooltipModel.opacity === 0) {
        hideGlassTooltip();
        return;
      }
      var dataPoints = tooltipModel.dataPoints || [];
      if (dataPoints.length === 0) {
        hideGlassTooltip();
        return;
      }
      var info = payloadBuilder(dataPoints, tooltipModel, context.chart);
      if (!info) {
        hideGlassTooltip();
        return;
      }
      var canvas = context.chart && context.chart.canvas;
      var rect = canvas && typeof canvas.getBoundingClientRect === 'function'
        ? canvas.getBoundingClientRect()
        : { left: 0, top: 0 };
      var cx = rect.left + (Number(tooltipModel.caretX) || 0);
      var cy = rect.top + (Number(tooltipModel.caretY) || 0);
      showGlassTooltip(cx, cy, info.title, info.subtitle, info.rows, info.footerHint);
    };
  }

  function bindSvgTooltipEvents(containerEl, resolver) {
    if (!containerEl || typeof containerEl.querySelectorAll !== 'function') return;
    containerEl.querySelectorAll('[data-tip-idx]').forEach(function (node) {
      node.addEventListener('mouseenter', function (ev) {
        var idx = node.getAttribute('data-tip-idx');
        var info = resolver(idx, node);
        if (info) showGlassTooltip(ev.clientX, ev.clientY, info.title, info.subtitle, info.rows, info.footerHint);
      });
      node.addEventListener('mousemove', function (ev) {
        var idx = node.getAttribute('data-tip-idx');
        var info = resolver(idx, node);
        if (info) showGlassTooltip(ev.clientX, ev.clientY, info.title, info.subtitle, info.rows, info.footerHint);
      });
      node.addEventListener('mouseleave', hideGlassTooltip);
    });
  }

  /* ------------------------------------------------------------------------
     5. Dual Chart Engine: window.RC_CHARTS (Chart.js 4.4.7 + Pure Inline SVG)
     ------------------------------------------------------------------------ */
  function isChartJsAvailable() {
    return typeof global.Chart === 'function' && _uiState.enginePref !== 'svg';
  }

  function activeEngineLabel() {
    return isChartJsAvailable() ? 'Chart.js 4.4' : 'Pure SVG';
  }

  function prepareBi01Rows(bi01Data) {
    var rows = (bi01Data && Array.isArray(bi01Data.rows)) ? bi01Data.rows.slice() : [];
    if (_uiState.bi01Sort === 'track') {
      rows.sort(function (a, b) {
        var tc = String(a.track || '').localeCompare(String(b.track || ''));
        return tc !== 0 ? tc : b.compYear1Total - a.compYear1Total;
      });
    } else if (_uiState.bi01Metric === 'year3to5') {
      rows.sort(function (a, b) { return b.compYear3to5Monthly - a.compYear3to5Monthly; });
    } else {
      rows.sort(function (a, b) { return b.compYear1Total - a.compYear1Total; });
    }
    return rows;
  }

  function prepareBi06Points(bi06Data) {
    var pts = (bi06Data && Array.isArray(bi06Data.points)) ? bi06Data.points : [];
    if (_uiState.bi06Category === 'ALL') return pts;
    return pts.filter(function (p) { return p.category === _uiState.bi06Category; });
  }

  function buildStageMarkup(stageEl, isCanvas) {
    if (!stageEl) return null;
    if (isCanvas) {
      var canvas = stageEl.querySelector('canvas');
      if (!canvas) {
        RC_SAFE_DOM.setSafeHtml(stageEl, '<canvas aria-label="' + esc(stageEl.getAttribute('aria-label') || 'Grafik') + '"></canvas>');
        canvas = stageEl.querySelector('canvas');
      }
      return canvas;
    }
    return stageEl;
  }

  function svgGridLines(x0, x1, ticks, yFn, tokens, suffix, formatter) {
    return ticks.map(function (t) {
      var y = yFn(t);
      var lbl = formatter ? formatter(t) : (fmtInt(t) + (suffix || ''));
      return (
        '<line x1="' + x0 + '" y1="' + y.toFixed(1) + '" x2="' + x1 + '" y2="' + y.toFixed(1) + '" stroke="' + tokens.gridLine + '" stroke-width="1"/>' +
        '<text x="' + (x0 - 8) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" fill="' + tokens.labelTertiary + '" font-size="10.5" style="font-variant-numeric:tabular-nums;">' + esc(lbl) + '</text>'
      );
    }).join('');
  }

  /* --- BI-01: 15-Institution Compensation Benchmark --- */
  function buildBi01Config(rows, avgYear1, tokens) {
    var metric = _uiState.bi01Metric;
    var labels = rows.map(function (r) { return r.shortName; });
    var datasets = [];

    if (metric === 'year1') {
      datasets.push({
        label: 'Kompensasi Tahun 1 (Rp jt/thn)',
        data: rows.map(function (r) { return r.y1Millions; }),
        backgroundColor: rows.map(function (r) { return hexToRgba(trackColor(r.track, tokens), 0.88); }),
        borderColor: rows.map(function (r) { return trackColor(r.track, tokens); }),
        borderWidth: 1,
        borderRadius: 6,
        barThickness: rows.length <= 5 ? 24 : 13
      });
    } else if (metric === 'year3to5') {
      datasets.push({
        label: 'Proyeksi Thn 3–5 (Rp jt/bln)',
        data: rows.map(function (r) { return r.y3mMillions; }),
        backgroundColor: rows.map(function (r) { return hexToRgba(trackColor(r.track, tokens), 0.88); }),
        borderColor: rows.map(function (r) { return trackColor(r.track, tokens); }),
        borderWidth: 1,
        borderRadius: 6,
        barThickness: rows.length <= 5 ? 24 : 13
      });
    } else {
      datasets.push({
        label: 'Tahun 1 (Rp jt/thn)',
        data: rows.map(function (r) { return r.y1Millions; }),
        backgroundColor: rows.map(function (r) { return hexToRgba(trackColor(r.track, tokens), 0.88); }),
        borderRadius: 5,
        barThickness: rows.length <= 5 ? 14 : 8
      });
      datasets.push({
        label: 'Thn 3–5 Disetahunkan (Rp jt/thn)',
        data: rows.map(function (r) { return r.y3aMillions; }),
        backgroundColor: hexToRgba(tokens.teal, 0.78),
        borderRadius: 5,
        barThickness: rows.length <= 5 ? 14 : 8
      });
    }

    var avgMil = Math.round((avgYear1 / 1e6) * 10) / 10;
    var refLinePlugin = {
      id: 'rcBi01AvgLine',
      afterDatasetsDraw: function (chart) {
        var meta = chart.$rcMeta || {};
        var m = meta.metric || metric;
        var aM = meta.avgMil !== undefined ? meta.avgMil : avgMil;
        var tks = meta.tokens || tokens;
        if (m === 'year3to5' || !aM) return;
        var xScale = chart.scales && chart.scales.x;
        var area = chart.chartArea;
        if (!xScale || !area) return;
        var px = xScale.getPixelForValue(aM);
        if (!Number.isFinite(px) || px < area.left || px > area.right) return;
        var ctx = chart.ctx;
        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = tks.labelSecondary;
        ctx.lineWidth = 1.2;
        ctx.moveTo(px, area.top);
        ctx.lineTo(px, area.bottom);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = tks.labelSecondary;
        ctx.font = '600 10px ' + (doc ? 'system-ui, sans-serif' : 'sans-serif');
        ctx.textAlign = 'left';
        ctx.fillText('Avg Rp' + fmtDec(aM, 1) + ' jt', Math.min(px + 4, area.right - 78), area.top - 7);
        ctx.restore();
      }
    };

    return {
      type: 'bar',
      $rcMeta: { rows: rows, avgMil: avgMil, metric: metric, tokens: tokens },
      data: { labels: labels, datasets: datasets },
      plugins: [refLinePlugin],
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        layout: { padding: { top: 20, right: 14 } },
        scales: {
          x: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: tokens.gridLine },
            ticks: {
              color: tokens.labelSecondary,
              font: { size: 11 },
              callback: function (v) { return 'Rp' + v + ' jt'; }
            }
          },
          y: {
            border: { display: false },
            grid: { display: false },
            ticks: { autoSkip: false, color: tokens.labelPrimary, font: { size: 11.5, weight: '600' } }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: buildChartJsExternalTooltip(function (dps, _tm, chart) {
              var meta = (chart && chart.$rcMeta) || {};
              var rList = meta.rows || rows;
              var tks = meta.tokens || tokens;
              var idx = dps[0].dataIndex;
              var row = rList[idx];
              if (!row) return null;
              return {
                title: row.name,
                subtitle: row.trackLabel + ' • ' + (row.entryGrade || row.program),
                rows: [
                  { label: 'Total Tahun 1', value: fmtIDR(row.compYear1Total) + '/thn', color: trackColor(row.track, tks) },
                  { label: 'Proyeksi Thn 3–5', value: fmtCompactIDR(row.compYear3to5Monthly) + '/bln', color: tks.teal },
                  { label: 'Fit Score Restu', value: row.fitScore + ' / 100', color: tks.green }
                ],
                footerHint: 'Klik untuk buka detail lengkap →'
              };
            })
          }
        }
      }
    };
  }

  function renderBi01Svg(stageEl, rows, avgYear1, tokens, handlers) {
    if (!rows.length) {
      RC_SAFE_DOM.setSafeHtml(stageEl, '<div style="text-align:center;padding:36px;color:var(--label-secondary);font-size:13px;">Tidak ada instansi yang cocok dengan filter aktif.</div>');
      return;
    }
    var metric = _uiState.bi01Metric;
    var W = 620;
    var rowH = rows.length <= 5 ? 46 : 21;
    var padT = 18;
    var padB = 26;
    var padL = 132;
    var padR = 72;
    var H = padT + padB + rows.length * rowH;
    var plotW = W - padL - padR;

    var maxVal = rows.reduce(function (m, r) {
      var v = metric === 'year3to5'
        ? r.y3mMillions
        : (metric === 'both' ? Math.max(r.y1Millions, r.y3aMillions) : r.y1Millions);
      return Math.max(m, v);
    }, 10);
    maxVal = Math.ceil(maxVal / 50) * 50 || 400;
    if (metric === 'year3to5') maxVal = Math.max(35, Math.ceil(maxVal / 5) * 5);
    var xFor = function (v) { return padL + (v / maxVal) * plotW; };

    var barsHtml = rows.map(function (r, idx) {
      var y = padT + idx * rowH + 2;
      var col = trackColor(r.track, tokens);
      var val1 = metric === 'year3to5' ? r.y3mMillions : r.y1Millions;
      var w1 = Math.max(4, (val1 / maxVal) * plotW);
      var lbl1 = metric === 'year3to5'
        ? ('Rp' + fmtDec(r.y3mMillions, 1) + ' jt/b')
        : ('Rp' + fmtDec(r.y1Millions, 0) + ' jt');

      if (metric === 'both') {
        var bh = Math.max(6, Math.floor((rowH - 6) / 2));
        var w2 = Math.max(4, (r.y3aMillions / maxVal) * plotW);
        return (
          '<g class="rc-svg-hit" data-tip-idx="' + idx + '" data-bi01-rec="' + esc(r.id) + '">' +
          '  <text x="' + (padL - 8) + '" y="' + (y + bh + 2) + '" text-anchor="end" fill="' + tokens.labelPrimary + '" font-size="10.5" font-weight="600">' + esc(r.shortName) + '</text>' +
          '  <rect x="' + padL + '" y="' + y + '" width="' + w1.toFixed(1) + '" height="' + bh + '" rx="4" fill="' + col + '" opacity="0.9"/>' +
          '  <rect x="' + padL + '" y="' + (y + bh + 1.5) + '" width="' + w2.toFixed(1) + '" height="' + bh + '" rx="4" fill="' + tokens.teal + '" opacity="0.82"/>' +
          '  <text x="' + (padL + Math.max(w1, w2) + 6).toFixed(1) + '" y="' + (y + bh + 2) + '" fill="' + tokens.labelSecondary + '" font-size="10" style="font-variant-numeric:tabular-nums;">' + esc(lbl1) + '</text>' +
          '</g>'
        );
      }

      var barH = Math.min(20, rowH - 5);
      return (
        '<g class="rc-svg-hit" data-tip-idx="' + idx + '" data-bi01-rec="' + esc(r.id) + '">' +
        '  <text x="' + (padL - 8) + '" y="' + (y + barH * 0.72).toFixed(1) + '" text-anchor="end" fill="' + tokens.labelPrimary + '" font-size="11" font-weight="600">' + esc(r.shortName) + '</text>' +
        '  <rect x="' + padL + '" y="' + y + '" width="' + w1.toFixed(1) + '" height="' + barH + '" rx="5" fill="' + col + '" opacity="0.9"/>' +
        '  <text x="' + (padL + w1 + 6).toFixed(1) + '" y="' + (y + barH * 0.72).toFixed(1) + '" fill="' + tokens.labelSecondary + '" font-size="10.5" font-weight="600" style="font-variant-numeric:tabular-nums;">' + esc(lbl1) + '</text>' +
        '</g>'
      );
    }).join('');

    var avgMil = Math.round((avgYear1 / 1e6) * 10) / 10;
    var avgLineHtml = '';
    if (metric !== 'year3to5' && avgMil > 0 && avgMil <= maxVal) {
      var ax = xFor(avgMil);
      avgLineHtml =
        '<line x1="' + ax.toFixed(1) + '" y1="' + padT + '" x2="' + ax.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + tokens.labelSecondary + '" stroke-width="1.2" stroke-dasharray="4 4"/>' +
        '<text x="' + Math.min(ax + 4, W - 75).toFixed(1) + '" y="' + (padT - 5) + '" fill="' + tokens.labelSecondary + '" font-size="10" font-weight="600">Avg Rp' + fmtDec(avgMil, 1) + ' jt</text>';
    }

    var xTicks = metric === 'year3to5' ? [0, 10, 20, 30] : [0, 100, 200, 300, 400];
    var gridHtml = xTicks.filter(function (v) { return v <= maxVal; }).map(function (v) {
      var x = xFor(v);
      return (
        '<line x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + tokens.gridLine + '" stroke-width="1"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" fill="' + tokens.labelTertiary + '" font-size="10">' + v + ' jt</text>'
      );
    }).join('');

    RC_SAFE_DOM.setSafeHtml(stageEl, '<svg class="rc-svg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Perbandingan Kompensasi 15 Instansi">' +
      gridHtml + avgLineHtml + barsHtml +
      '</svg>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var row = rows[Number(idx)];
      if (!row) return null;
      return {
        title: row.name,
        subtitle: row.trackLabel + ' • ' + (row.entryGrade || row.program),
        rows: [
          { label: 'Total Tahun 1', value: fmtIDR(row.compYear1Total) + '/thn', color: trackColor(row.track, tokens) },
          { label: 'Proyeksi Thn 3–5', value: fmtCompactIDR(row.compYear3to5Monthly) + '/bln', color: tokens.teal },
          { label: 'Fit Score Restu', value: row.fitScore + ' / 100', color: tokens.green }
        ],
        footerHint: 'Klik untuk buka detail lengkap →'
      };
    });

    stageEl.querySelectorAll('[data-bi01-rec]').forEach(function (g) {
      g.addEventListener('click', function () {
        var recId = g.getAttribute('data-bi01-rec');
        if (recId && handlers && typeof handlers.onInspect === 'function') {
          handlers.onInspect('recruitment', recId);
        }
      });
    });
  }

  /* --- BI-02: 4-Track Career Readiness Radar --- */
  function buildBi02Config(bi02Data, tokens) {
    return {
      type: 'radar',
      $rcMeta: { bi02Data: bi02Data, tokens: tokens },
      data: {
        labels: bi02Data.labels,
        datasets: [
          {
            label: 'Kesiapan Aktual & Progres Live',
            data: bi02Data.currentValues,
            backgroundColor: hexToRgba(tokens.accentPrimary, 0.24),
            borderColor: tokens.accentPrimary,
            borderWidth: 2.3,
            pointBackgroundColor: tokens.accentPrimary,
            pointBorderColor: tokens.bgSurface,
            pointBorderWidth: 1.5,
            pointRadius: 4.5,
            pointHoverRadius: 6.5
          },
          {
            label: 'Target Cum Laude 2030',
            data: bi02Data.targetValues,
            backgroundColor: hexToRgba(tokens.indigo, 0.08),
            borderColor: tokens.indigo,
            borderWidth: 1.8,
            borderDash: [5, 4],
            pointBackgroundColor: tokens.indigo,
            pointRadius: 3,
            pointHoverRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        layout: { padding: { top: 6, right: 20, bottom: 6, left: 20 } },
        scales: {
          r: {
            min: 0,
            max: 100,
            beginAtZero: true,
            ticks: {
              stepSize: 25,
              backdropColor: 'transparent',
              color: tokens.labelTertiary,
              font: { size: 10 }
            },
            grid: { color: tokens.gridLine },
            angleLines: { color: tokens.gridLine },
            pointLabels: {
              padding: 6,
              color: tokens.labelPrimary,
              font: { size: 10.5, weight: '600' }
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: buildChartJsExternalTooltip(function (dps, _tm, chart) {
              var meta = (chart && chart.$rcMeta) || {};
              var b2 = meta.bi02Data || bi02Data;
              var tks = meta.tokens || tokens;
              var idx = dps[0].dataIndex;
              var lbl = b2.labels[idx] || '';
              var key = b2.keys[idx];
              var curr = b2.currentValues[idx] || 0;
              var tgt = b2.targetValues[idx] || 95;
              var isTrack = /^TRACK_[1-4]$/.test(key);
              return {
                title: lbl,
                subtitle: isTrack ? 'Jalur Karier Target' : 'Dimensi Kompetensi Pendukung',
                rows: [
                  { label: 'Kesiapan Saat Ini', value: curr + ' / 100', color: tks.green },
                  { label: 'Target Wisuda 2030', value: tgt + ' / 100', color: tks.blue },
                  { label: 'Gap Pengembangan', value: Math.max(0, tgt - curr) + ' pts', color: tks.orange }
                ],
                footerHint: isTrack ? 'Klik titik untuk filter ' + lbl + ' →' : ''
              };
            })
          }
        }
      }
    };
  }

  function renderBi02Svg(stageEl, bi02Data, tokens, handlers) {
    var W = 420;
    var H = 310;
    var cx = W / 2;
    var cy = H / 2 + 4;
    var R = 94;
    var n = bi02Data.labels.length || 6;

    function pt(idx, val) {
      var ang = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
      var r = (clamp(val, 0, 100) / 100) * R;
      return { x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r, ang: ang };
    }

    var ringsHtml = [25, 50, 75, 100].map(function (lv) {
      var pts = [];
      for (var i = 0; i < n; i++) {
        var p = pt(i, lv);
        pts.push(p.x.toFixed(1) + ',' + p.y.toFixed(1));
      }
      return '<polygon points="' + pts.join(' ') + '" fill="none" stroke="' + tokens.gridLine + '" stroke-width="1"/>';
    }).join('');

    var axesHtml = '';
    var currPoly = [];
    var tgtPoly = [];
    var dotsHtml = '';
    var labelsHtml = '';

    for (var i = 0; i < n; i++) {
      var edge = pt(i, 100);
      var lblP = pt(i, 122);
      var cP = pt(i, bi02Data.currentValues[i]);
      var tP = pt(i, bi02Data.targetValues[i]);
      currPoly.push(cP.x.toFixed(1) + ',' + cP.y.toFixed(1));
      tgtPoly.push(tP.x.toFixed(1) + ',' + tP.y.toFixed(1));

      axesHtml += '<line x1="' + cx + '" y1="' + cy + '" x2="' + edge.x.toFixed(1) + '" y2="' + edge.y.toFixed(1) + '" stroke="' + tokens.gridLine + '" stroke-width="1"/>';

      var key = bi02Data.keys[i];
      var isTrack = /^TRACK_[1-4]$/.test(key);
      var isSel = isTrack && bi02Data.activeTrack === key;
      var anchor = Math.abs(lblP.x - cx) < 12 ? 'middle' : (lblP.x > cx ? 'start' : 'end');

      labelsHtml +=
        '<text class="' + (isTrack ? 'rc-svg-hit' : '') + '" data-tip-idx="' + i + '" data-radar-track="' + (isTrack ? key : '') + '" ' +
        'x="' + lblP.x.toFixed(1) + '" y="' + (lblP.y + 4).toFixed(1) + '" text-anchor="' + anchor + '" ' +
        'fill="' + (isSel ? tokens.accentPrimary : tokens.labelPrimary) + '" font-size="11" font-weight="' + (isSel ? '700' : '600') + '">' +
        esc(bi02Data.labels[i]) + '</text>';

      dotsHtml +=
        '<circle class="rc-svg-hit" data-tip-idx="' + i + '" data-radar-track="' + (isTrack ? key : '') + '" ' +
        'cx="' + cP.x.toFixed(1) + '" cy="' + cP.y.toFixed(1) + '" r="5" fill="' + tokens.accentPrimary + '" stroke="' + tokens.bgSurface + '" stroke-width="1.5"/>';
    }

    RC_SAFE_DOM.setSafeHtml(stageEl, '<svg class="rc-svg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Radar Kesiapan 4 Jalur Karier">' +
      ringsHtml + axesHtml +
      '<polygon points="' + tgtPoly.join(' ') + '" fill="' + hexToRgba(tokens.indigo, 0.08) + '" stroke="' + tokens.indigo + '" stroke-width="1.8" stroke-dasharray="5 4"/>' +
      '<polygon points="' + currPoly.join(' ') + '" fill="' + hexToRgba(tokens.accentPrimary, 0.24) + '" stroke="' + tokens.accentPrimary + '" stroke-width="2.2"/>' +
      labelsHtml + dotsHtml +
      '</svg>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var i = Number(idx);
      var lbl = bi02Data.labels[i];
      var key = bi02Data.keys[i];
      var curr = bi02Data.currentValues[i] || 0;
      var tgt = bi02Data.targetValues[i] || 95;
      var isTrack = /^TRACK_[1-4]$/.test(key);
      return {
        title: lbl,
        subtitle: isTrack ? 'Jalur Karier Target' : 'Dimensi Kompetensi Inti',
        rows: [
          { label: 'Kesiapan Saat Ini', value: curr + ' / 100', color: tokens.green },
          { label: 'Target Wisuda 2030', value: tgt + ' / 100', color: tokens.blue }
        ],
        footerHint: isTrack ? 'Klik untuk toggle filter ' + lbl + ' →' : ''
      };
    });

    stageEl.querySelectorAll('[data-radar-track]').forEach(function (el) {
      var tr = el.getAttribute('data-radar-track');
      if (!tr) return;
      el.addEventListener('click', function () {
        if (handlers && typeof handlers.onToggleTrack === 'function') {
          handlers.onToggleTrack(tr);
        }
      });
    });
  }

  /* --- BI-03: 8-Semester Workload & 12h Guardrail --- */
  function buildBi03Config(bi03Data, tokens) {
    var rows = bi03Data.rows || [];
    var showPrep = _uiState.bi03ShowPrep;
    var labels = rows.map(function (r) { return r.sem; });

    var datasets = [
      {
        type: 'bar',
        label: 'Beban Organisasi (jam/mgg)',
        data: rows.map(function (r) { return r.orgHours; }),
        backgroundColor: rows.map(function (r) {
          if (r.isOverCap) return tokens.red;
          return r.isSelected ? tokens.green : hexToRgba(tokens.purple, 0.85);
        }),
        borderRadius: 6,
        stack: 'wk',
        order: 2
      }
    ];

    if (showPrep) {
      datasets.push({
        type: 'bar',
        label: 'Lomba & Riset (jam/mgg)',
        data: rows.map(function (r) { return r.lombaRisetHours; }),
        backgroundColor: hexToRgba(tokens.orange, 0.82),
        borderRadius: 4,
        stack: 'wk',
        order: 2
      });
      datasets.push({
        type: 'bar',
        label: 'Sertifikasi & SKD (jam/mgg)',
        data: rows.map(function (r) { return r.sertifSkdHours; }),
        backgroundColor: hexToRgba(tokens.blue, 0.82),
        borderRadius: 4,
        stack: 'wk',
        order: 2
      });
      datasets.push({
        type: 'bar',
        label: 'Kuliah S1 Akuntansi (jam/mgg)',
        data: rows.map(function (r) { return r.kuliahHours; }),
        backgroundColor: hexToRgba(tokens.teal, 0.72),
        borderRadius: 6,
        stack: 'wk',
        order: 2
      });
    }

    datasets.push({
      type: 'line',
      label: 'Batas Aman Organisasi (12 jam/mgg)',
      data: rows.map(function () { return 12; }),
      borderColor: tokens.red,
      borderWidth: 2,
      borderDash: [6, 4],
      pointRadius: 0,
      fill: false,
      order: 1
    });

    var guardrailPlugin = {
      id: 'rcBi03GuardrailLabel',
      afterDatasetsDraw: function (chart) {
        var tks = (chart.$rcMeta && chart.$rcMeta.tokens) || tokens;
        var yScale = chart.scales && chart.scales.y;
        var area = chart.chartArea;
        if (!yScale || !area) return;
        var py = yScale.getPixelForValue(12);
        var ctx = chart.ctx;
        ctx.save();
        ctx.fillStyle = tks.red;
        ctx.font = '700 10px ' + (doc ? 'system-ui, sans-serif' : 'sans-serif');
        ctx.textAlign = 'right';
        ctx.fillText('Batas Aman Organisasi (12 jam/mgg)', area.right - 4, py - 5);
        ctx.restore();
      }
    };

    return {
      type: 'bar',
      $rcMeta: { rows: rows, tokens: tokens },
      data: { labels: labels, datasets: datasets },
      plugins: [guardrailPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        scales: {
          x: {
            stacked: true,
            border: { display: false },
            grid: { display: false },
            ticks: { color: tokens.labelPrimary, font: { size: 11, weight: '600' } }
          },
          y: {
            stacked: true,
            beginAtZero: true,
            suggestedMax: showPrep ? 56 : 15,
            border: { display: false },
            grid: { color: tokens.gridLine },
            ticks: {
              color: tokens.labelSecondary,
              font: { size: 11 },
              callback: function (v) { return v + 'j'; }
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: buildChartJsExternalTooltip(function (dps, _tm, chart) {
              var meta = (chart && chart.$rcMeta) || {};
              var rList = meta.rows || rows;
              var tks = meta.tokens || tokens;
              var idx = dps[0].dataIndex;
              var row = rList[idx];
              if (!row) return null;
              return {
                title: row.sem + ' (' + row.period + ')',
                subtitle: row.isOverCap ? 'PERINGATAN: Melebihi batas 12 jam/mgg' : 'Status Beban Organisasi Aman (<= 12 j/mgg)',
                rows: [
                  { label: 'Organisasi', value: fmtDec(row.orgHours, 1) + ' jam/mgg', color: row.isOverCap ? tks.red : tks.purple },
                  { label: 'Lomba & Riset', value: fmtDec(row.lombaRisetHours, 1) + ' jam/mgg', color: tks.orange },
                  { label: 'Sertifikasi & SKD', value: fmtDec(row.sertifSkdHours, 1) + ' jam/mgg', color: tks.blue },
                  { label: 'Total Produktif', value: fmtDec(row.totalHours, 1) + ' jam/mgg', color: tks.teal }
                ],
                footerHint: row.semNum >= 2 ? 'Klik batang untuk filter ' + row.sem + ' →' : ''
              };
            })
          }
        }
      }
    };
  }

  function renderBi03Svg(stageEl, bi03Data, tokens, handlers) {
    var rows = bi03Data.rows || [];
    var showPrep = _uiState.bi03ShowPrep;
    var W = 520;
    var H = 250;
    var padL = 42;
    var padR = 16;
    var padT = 20;
    var padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var maxY = showPrep ? 56 : 15;
    var yFor = function (h) { return padT + plotH - (h / maxY) * plotH; };
    var ticks = showPrep ? [0, 12, 25, 40, 55] : [0, 4, 8, 12];

    var gridHtml = svgGridLines(padL, W - padR, ticks, yFor, tokens, 'j');
    var slotW = plotW / Math.max(1, rows.length);
    var barW = Math.min(34, slotW * 0.58);

    var colsHtml = rows.map(function (r, idx) {
      var bx = padL + idx * slotW + (slotW - barW) / 2;
      var rects = '';
      if (!showPrep) {
        var yTop = yFor(r.orgHours);
        var bh = Math.max(2, yFor(0) - yTop);
        var col = r.isOverCap ? tokens.red : (r.isSelected ? tokens.green : tokens.purple);
        rects =
          '<rect x="' + bx.toFixed(1) + '" y="' + yTop.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="5" fill="' + col + '" opacity="0.88"/>' +
          '<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + (yTop - 5).toFixed(1) + '" text-anchor="middle" fill="' + tokens.labelPrimary + '" font-size="10.5" font-weight="700">' + fmtDec(r.orgHours, 0) + 'j</text>';
      } else {
        var cum = 0;
        var segs = [
          { v: r.orgHours, c: r.isOverCap ? tokens.red : tokens.purple },
          { v: r.lombaRisetHours, c: tokens.orange },
          { v: r.sertifSkdHours, c: tokens.blue },
          { v: r.kuliahHours, c: tokens.teal }
        ];
        rects = segs.map(function (sg) {
          var yB = yFor(cum);
          cum += sg.v;
          var yT = yFor(cum);
          return '<rect x="' + bx.toFixed(1) + '" y="' + yT.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(1, yB - yT).toFixed(1) + '" rx="2" fill="' + sg.c + '" opacity="0.86"/>';
        }).join('') +
        '<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + (yFor(cum) - 5).toFixed(1) + '" text-anchor="middle" fill="' + tokens.labelSecondary + '" font-size="10" font-weight="600">' + fmtInt(cum) + 'j</text>';
      }
      return (
        '<g class="rc-svg-hit" data-tip-idx="' + idx + '" data-bi03-sem="' + esc(r.semKey) + '">' +
        rects +
        '<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" fill="' + tokens.labelPrimary + '" font-size="10.5" font-weight="600">' + esc(r.sem) + '</text>' +
        '</g>'
      );
    }).join('');

    var yCap = yFor(12);
    var guardHtml =
      '<line x1="' + padL + '" y1="' + yCap.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yCap.toFixed(1) + '" stroke="' + tokens.red + '" stroke-width="1.8" stroke-dasharray="5 4"/>' +
      '<text x="' + (W - padR - 4) + '" y="' + (yCap - 5).toFixed(1) + '" text-anchor="end" fill="' + tokens.red + '" font-size="10" font-weight="700">Batas Aman Organisasi (12 jam/mgg)</text>';

    RC_SAFE_DOM.setSafeHtml(stageEl, '<svg class="rc-svg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik Beban Organisasi 8 Semester dengan Batas Aman 12 jam/minggu">' +
      gridHtml + colsHtml + guardHtml +
      '</svg>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var row = rows[Number(idx)];
      if (!row) return null;
      return {
        title: row.sem + ' (' + row.period + ')',
        subtitle: row.isOverCap ? 'OVERLOAD > 12 jam/mgg' : 'Aman di bawah batas 12 jam/mgg',
        rows: [
          { label: 'Organisasi', value: fmtDec(row.orgHours, 1) + ' jam/mgg', color: row.isOverCap ? tokens.red : tokens.purple },
          { label: 'Lomba & Riset', value: fmtDec(row.lombaRisetHours, 1) + ' jam/mgg', color: tokens.orange },
          { label: 'Sertif & SKD', value: fmtDec(row.sertifSkdHours, 1) + ' jam/mgg', color: tokens.blue },
          { label: 'Total Produktif', value: fmtDec(row.totalHours, 1) + ' jam/mgg', color: tokens.teal }
        ],
        footerHint: row.semNum >= 2 ? 'Klik untuk filter ' + row.sem + ' →' : ''
      };
    });

    stageEl.querySelectorAll('[data-bi03-sem]').forEach(function (g) {
      g.addEventListener('click', function () {
        var sk = g.getAttribute('data-bi03-sem');
        if (sk && sk !== 'SEM_1' && handlers && typeof handlers.onToggleSemester === 'function') {
          handlers.onToggleSemester(sk);
        }
      });
    });
  }

  /* --- BI-04: 7-Semester Activity Distribution --- */
  function buildBi04Config(bi04Data, tokens) {
    var rows = bi04Data.rows || [];
    var labels = rows.map(function (r) { return r.sem.replace(' (', '\n(').split('\n')[0]; });

    return {
      type: 'bar',
      $rcMeta: { rows: rows, tokens: tokens },
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Lomba Strategis',
            data: rows.map(function (r) { return r.lombaCount; }),
            backgroundColor: rows.map(function (r) { return hexToRgba(tokens.orange, r.isDimmed ? 0.25 : 0.88); }),
            borderRadius: 4,
            stack: 'act'
          },
          {
            label: 'Sertifikasi & Lisensi',
            data: rows.map(function (r) { return r.sertifCount; }),
            backgroundColor: rows.map(function (r) { return hexToRgba(tokens.blue, r.isDimmed ? 0.25 : 0.88); }),
            borderRadius: 4,
            stack: 'act'
          },
          {
            label: 'Beasiswa Prioritas',
            data: rows.map(function (r) { return r.beasiswaCount; }),
            backgroundColor: rows.map(function (r) { return hexToRgba(tokens.pink, r.isDimmed ? 0.25 : 0.88); }),
            borderRadius: 6,
            stack: 'act'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        scales: {
          x: {
            stacked: true,
            border: { display: false },
            grid: { display: false },
            ticks: { color: tokens.labelPrimary, font: { size: 11, weight: '600' } }
          },
          y: {
            stacked: true,
            beginAtZero: true,
            suggestedMax: 12,
            border: { display: false },
            grid: { color: tokens.gridLine },
            ticks: { stepSize: 2, color: tokens.labelSecondary, font: { size: 11 } }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: buildChartJsExternalTooltip(function (dps, _tm, chart) {
              var meta = (chart && chart.$rcMeta) || {};
              var rList = meta.rows || rows;
              var tks = meta.tokens || tokens;
              var idx = dps[0].dataIndex;
              var row = rList[idx];
              if (!row) return null;
              return {
                title: row.sem + ' · ' + row.period,
                subtitle: row.focusNote,
                rows: [
                  { label: 'Lomba', value: String(row.lombaCount) + ' program', color: tks.orange },
                  { label: 'Sertifikasi', value: String(row.sertifCount) + ' lisensi', color: tks.blue },
                  { label: 'Beasiswa', value: String(row.beasiswaCount) + ' target', color: tks.pink },
                  { label: 'Total Semester', value: String(row.totalCount) + ' target', color: tks.green }
                ],
                footerHint: 'Klik kolom untuk Cross-Filter ' + row.sem + ' →'
              };
            })
          }
        }
      }
    };
  }

  function renderBi04Svg(stageEl, bi04Data, tokens, handlers) {
    var rows = bi04Data.rows || [];
    var W = 520;
    var H = 250;
    var padL = 36;
    var padR = 16;
    var padT = 18;
    var padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var maxY = Math.max(11, rows.reduce(function (m, r) { return Math.max(m, r.totalCount + 1); }, 10));
    var yFor = function (v) { return padT + plotH - (v / maxY) * plotH; };
    var gridHtml = svgGridLines(padL, W - padR, [0, 2, 4, 6, 8, 10], yFor, tokens, '');

    var slotW = plotW / Math.max(1, rows.length);
    var barW = Math.min(36, slotW * 0.56);

    var colsHtml = rows.map(function (r, idx) {
      var bx = padL + idx * slotW + (slotW - barW) / 2;
      var op = r.isDimmed ? 0.28 : 0.9;
      var y0 = yFor(0);
      var y1 = yFor(r.lombaCount);
      var y2 = yFor(r.lombaCount + r.sertifCount);
      var y3 = yFor(r.totalCount);
      var lblShort = r.sem.split(' (')[0];

      return (
        '<g class="rc-svg-hit" data-tip-idx="' + idx + '" data-bi04-sem="' + esc(r.semKey) + '">' +
        (r.lombaCount > 0 ? '<rect x="' + bx.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + (y0 - y1).toFixed(1) + '" rx="3" fill="' + tokens.orange + '" opacity="' + op + '"/>' : '') +
        (r.sertifCount > 0 ? '<rect x="' + bx.toFixed(1) + '" y="' + y2.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + (y1 - y2).toFixed(1) + '" rx="3" fill="' + tokens.blue + '" opacity="' + op + '"/>' : '') +
        (r.beasiswaCount > 0 ? '<rect x="' + bx.toFixed(1) + '" y="' + y3.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + (y2 - y3).toFixed(1) + '" rx="5" fill="' + tokens.pink + '" opacity="' + op + '"/>' : '') +
        '<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + (y3 - 5).toFixed(1) + '" text-anchor="middle" fill="' + tokens.labelPrimary + '" font-size="10.5" font-weight="700">' + r.totalCount + '</text>' +
        '<text x="' + (bx + barW / 2).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" fill="' + (r.isSelected ? tokens.green : tokens.labelPrimary) + '" font-size="10.5" font-weight="' + (r.isSelected ? '700' : '600') + '">' + esc(lblShort) + '</text>' +
        '</g>'
      );
    }).join('');

    RC_SAFE_DOM.setSafeHtml(stageEl, '<svg class="rc-svg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Distribusi Aktivitas 7 Semester">' +
      gridHtml + colsHtml +
      '</svg>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var row = rows[Number(idx)];
      if (!row) return null;
      return {
        title: row.sem + ' · ' + row.period,
        subtitle: row.focusNote,
        rows: [
          { label: 'Lomba', value: String(row.lombaCount), color: tokens.orange },
          { label: 'Sertifikasi', value: String(row.sertifCount), color: tokens.blue },
          { label: 'Beasiswa', value: String(row.beasiswaCount), color: tokens.pink }
        ],
        footerHint: 'Klik kolom untuk Cross-Filter ' + row.sem + ' →'
      };
    });

    stageEl.querySelectorAll('[data-bi04-sem]').forEach(function (g) {
      g.addEventListener('click', function () {
        var sk = g.getAttribute('data-bi04-sem');
        if (sk && handlers && typeof handlers.onToggleSemester === 'function') {
          handlers.onToggleSemester(sk);
        }
      });
    });
  }

  /* --- BI-05: Career Portfolio Conversion Funnel --- */
  function funnelColors(tokens) {
    return [tokens.teal, tokens.blue, tokens.orange, tokens.green];
  }

  function buildBi05Config(bi05Data, tokens) {
    var stages = bi05Data.stages || [];
    var cols = funnelColors(tokens);

    return {
      type: 'bar',
      $rcMeta: { stages: stages, cols: cols, tokens: tokens },
      data: {
        labels: stages.map(function (s) { return s.shortLabel; }),
        datasets: [
          {
            label: 'Jumlah Program',
            data: stages.map(function (s) { return s.count; }),
            backgroundColor: cols.map(function (c) { return hexToRgba(c, 0.88); }),
            borderColor: cols,
            borderWidth: 1,
            borderRadius: 8,
            barThickness: 28
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        layout: { padding: { right: 56 } },
        scales: {
          x: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: tokens.gridLine },
            ticks: { color: tokens.labelSecondary, font: { size: 11 } }
          },
          y: {
            border: { display: false },
            grid: { display: false },
            ticks: { autoSkip: false, color: tokens.labelPrimary, font: { size: 11.5, weight: '600' } }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: buildChartJsExternalTooltip(function (dps, _tm, chart) {
              var meta = (chart && chart.$rcMeta) || {};
              var stgList = meta.stages || stages;
              var colList = meta.cols || cols;
              var tks = meta.tokens || tokens;
              var idx = dps[0].dataIndex;
              var stg = stgList[idx];
              if (!stg) return null;
              return {
                title: stg.label,
                subtitle: 'Tahap ' + (idx + 1) + ' Pipeline Konversi Karier',
                rows: [
                  { label: 'Jumlah Entitas', value: fmtInt(stg.count) + ' item', color: colList[idx] },
                  { label: 'Rasio Konversi', value: stg.convLabel, color: tks.accentPrimary }
                ],
                footerHint: 'Klik untuk filter Status "' + stg.shortLabel + '" →'
              };
            })
          }
        }
      },
      plugins: [{
        id: 'rcBi05FunnelLabels',
        afterDatasetsDraw: function (chart) {
          var metaRc = chart.$rcMeta || {};
          var stgList = metaRc.stages || stages;
          var tks = metaRc.tokens || tokens;
          var meta = chart.getDatasetMeta(0);
          if (!meta || !meta.data) return;
          var ctx = chart.ctx;
          ctx.save();
          ctx.font = '700 11px ' + (doc ? 'system-ui, sans-serif' : 'sans-serif');
          ctx.fillStyle = tks.labelPrimary;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          meta.data.forEach(function (bar, i) {
            var stg = stgList[i];
            if (!stg) return;
            ctx.fillText(stg.count + ' (' + stg.convLabel + ')', bar.x + 8, bar.y);
          });
          ctx.restore();
        }
      }]
    };
  }

  function renderBi05Svg(stageEl, bi05Data, tokens, handlers) {
    var stages = bi05Data.stages || [];
    var cols = funnelColors(tokens);
    var W = 440;
    var H = 260;
    var maxCnt = Math.max(1, stages[0] ? stages[0].count : 127);
    var padT = 18;
    var rowH = 58;
    var barMaxW = 240;
    var leftX = 128;

    var rowsHtml = stages.map(function (stg, idx) {
      var y = padT + idx * rowH;
      var w = Math.max(18, (stg.count / maxCnt) * barMaxW);
      var col = cols[idx] || tokens.green;
      return (
        '<g class="rc-svg-hit" data-tip-idx="' + idx + '" data-bi05-status="' + esc(stg.filterStatus) + '">' +
        '  <text x="' + (leftX - 10) + '" y="' + (y + 22) + '" text-anchor="end" fill="' + tokens.labelPrimary + '" font-size="11.5" font-weight="600">' + esc(stg.shortLabel) + '</text>' +
        '  <rect x="' + leftX + '" y="' + (y + 5) + '" width="' + barMaxW + '" height="30" rx="8" fill="' + tokens.bgSecondary + '"/>' +
        '  <rect x="' + leftX + '" y="' + (y + 5) + '" width="' + w.toFixed(1) + '" height="30" rx="8" fill="' + col + '" opacity="0.9"/>' +
        '  <text x="' + (leftX + barMaxW + 10) + '" y="' + (y + 24) + '" fill="' + tokens.labelPrimary + '" font-size="11.5" font-weight="700" style="font-variant-numeric:tabular-nums;">' + stg.count + ' (' + esc(stg.convLabel) + ')</text>' +
        '</g>'
      );
    }).join('');

    RC_SAFE_DOM.setSafeHtml(stageEl, '<svg class="rc-svg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Funnel Konversi Portofolio Karier">' +
      rowsHtml +
      '</svg>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var stg = stages[Number(idx)];
      if (!stg) return null;
      return {
        title: stg.label,
        subtitle: 'Pipeline Konversi Portofolio',
        rows: [
          { label: 'Jumlah Entitas', value: fmtInt(stg.count) + ' item', color: cols[Number(idx)] },
          { label: 'Konversi', value: stg.convLabel, color: tokens.accentPrimary }
        ],
        footerHint: 'Klik untuk filter Status →'
      };
    });

    stageEl.querySelectorAll('[data-bi05-status]').forEach(function (g) {
      g.addEventListener('click', function () {
        var st = g.getAttribute('data-bi05-status');
        if (st && handlers && typeof handlers.onToggleStatus === 'function') {
          handlers.onToggleStatus(st);
        }
      });
    });
  }

  /* --- BI-06: Urgency vs Impact Strategic Quadrant Bubble Chart --- */
  function bubbleCatColor(cat, tokens) {
    if (cat === 'Lomba') return tokens.orange;
    if (cat === 'Sertifikasi') return tokens.blue;
    return tokens.pink;
  }

  function buildBi06Config(points, tokens) {
    var groups = ['Lomba', 'Sertifikasi', 'Beasiswa'];
    var datasets = groups.map(function (grp) {
      var subPts = points.filter(function (p) { return p.category === grp; });
      var c = bubbleCatColor(grp, tokens);
      return {
        label: grp,
        data: subPts.map(function (p) {
          return { x: p.plotX, y: p.plotY, r: p.radius, raw: p };
        }),
        backgroundColor: hexToRgba(c, 0.72),
        borderColor: c,
        borderWidth: 1.4,
        hoverBorderWidth: 2.2
      };
    }).filter(function (ds) { return ds.data.length > 0; });

    var quadrantPlugin = {
      id: 'rcBi06Quadrants',
      beforeDatasetsDraw: function (chart) {
        var tks = (chart.$rcMeta && chart.$rcMeta.tokens) || tokens;
        var xS = chart.scales && chart.scales.x;
        var yS = chart.scales && chart.scales.y;
        var area = chart.chartArea;
        if (!xS || !yS || !area) return;
        var qx = xS.getPixelForValue(85);
        var qy = yS.getPixelForValue(85);
        var ctx = chart.ctx;
        ctx.save();
        // Subtle Quadrant I highlight
        ctx.fillStyle = hexToRgba(tks.green, 0.055);
        ctx.fillRect(qx, area.top, area.right - qx, qy - area.top);

        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = tks.separator;
        ctx.lineWidth = 1.2;
        ctx.moveTo(qx, area.top);
        ctx.lineTo(qx, area.bottom);
        ctx.moveTo(area.left, qy);
        ctx.lineTo(area.right, qy);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '700 9.5px ' + (doc ? 'system-ui, sans-serif' : 'sans-serif');
        ctx.fillStyle = tks.green;
        ctx.textAlign = 'right';
        ctx.fillText('EKSEKUSI MUTLAK', area.right - 6, area.top + 13);

        ctx.fillStyle = tks.labelTertiary;
        ctx.textAlign = 'left';
        ctx.fillText('JADWALKAN STRATEGIS', area.left + 6, area.top + 13);
        ctx.fillText('SELEKTIF / CADANGAN', area.left + 6, area.bottom - 7);
        ctx.textAlign = 'right';
        ctx.fillText('CEPAT & TAKTIS', area.right - 6, area.bottom - 7);
        ctx.restore();
      }
    };

    return {
      type: 'bubble',
      $rcMeta: { tokens: tokens },
      data: { datasets: datasets },
      plugins: [quadrantPlugin],
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        scales: {
          x: {
            min: 62,
            max: 102,
            border: { display: false },
            grid: { color: tokens.gridLine },
            title: { display: true, text: 'Skor Urgensi', color: tokens.labelSecondary, font: { size: 11, weight: '600' } },
            ticks: { color: tokens.labelSecondary, font: { size: 10.5 } }
          },
          y: {
            min: 76,
            max: 102,
            border: { display: false },
            grid: { color: tokens.gridLine },
            title: { display: true, text: 'Skor Impact Karier', color: tokens.labelSecondary, font: { size: 11, weight: '600' } },
            ticks: { color: tokens.labelSecondary, font: { size: 10.5 } }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: buildChartJsExternalTooltip(function (dps, _tm, chart) {
              var tks = (chart && chart.$rcMeta && chart.$rcMeta.tokens) || tokens;
              var dp = dps[0];
              var raw = dp && dp.raw && dp.raw.raw;
              if (!raw) return null;
              var col = bubbleCatColor(raw.category, tks);
              return {
                title: raw.name,
                subtitle: raw.category + (raw.targetSemester ? ' • ' + raw.targetSemester : ''),
                rows: [
                  { label: 'Urgensi', value: raw.urgency + ' / 100', color: col },
                  { label: 'Impact Karier', value: raw.impact + ' / 100', color: tks.green },
                  { label: 'Prioritas / Fit', value: raw.priorityScore + ' / 100', color: tks.indigo }
                ],
                footerHint: 'Klik gelembung untuk buka Inspector →'
              };
            })
          }
        }
      }
    };
  }

  function renderBi06Svg(stageEl, points, tokens, handlers) {
    if (!points.length) {
      RC_SAFE_DOM.setSafeHtml(stageEl, '<div style="text-align:center;padding:36px;color:var(--label-secondary);font-size:13px;">Tidak ada entitas untuk kategori & filter saat ini.</div>');
      return;
    }
    var W = 580;
    var H = 268;
    var padL = 42;
    var padR = 16;
    var padT = 18;
    var padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var minX = 62, maxX = 102, minY = 76, maxY = 102;
    var xFor = function (v) { return padL + ((v - minX) / (maxX - minX)) * plotW; };
    var yFor = function (v) { return padT + plotH - ((v - minY) / (maxY - minY)) * plotH; };

    var qx = xFor(85);
    var qy = yFor(85);

    var gridHtml =
      '<rect x="' + qx.toFixed(1) + '" y="' + padT + '" width="' + (W - padR - qx).toFixed(1) + '" height="' + (qy - padT).toFixed(1) + '" fill="' + hexToRgba(tokens.green, 0.06) + '"/>' +
      [65, 75, 85, 95].map(function (t) {
        var x = xFor(t);
        return '<text x="' + x.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" fill="' + tokens.labelTertiary + '" font-size="10">' + t + '</text>';
      }).join('') +
      svgGridLines(padL, W - padR, [80, 85, 90, 95, 100], yFor, tokens, '') +
      '<line x1="' + qx.toFixed(1) + '" y1="' + padT + '" x2="' + qx.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + tokens.separator + '" stroke-width="1.2" stroke-dasharray="4 4"/>' +
      '<line x1="' + padL + '" y1="' + qy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + qy.toFixed(1) + '" stroke="' + tokens.separator + '" stroke-width="1.2" stroke-dasharray="4 4"/>' +
      '<text x="' + (W - padR - 6) + '" y="' + (padT + 12) + '" text-anchor="end" fill="' + tokens.green + '" font-size="9.5" font-weight="700">EKSEKUSI MUTLAK</text>' +
      '<text x="' + (padL + 6) + '" y="' + (padT + 12) + '" text-anchor="start" fill="' + tokens.labelTertiary + '" font-size="9.5" font-weight="700">JADWALKAN STRATEGIS</text>' +
      '<text x="' + (padL + 6) + '" y="' + (H - padB - 6) + '" text-anchor="start" fill="' + tokens.labelTertiary + '" font-size="9.5" font-weight="700">SELEKTIF / CADANGAN</text>' +
      '<text x="' + (W - padR - 6) + '" y="' + (H - padB - 6) + '" text-anchor="end" fill="' + tokens.labelTertiary + '" font-size="9.5" font-weight="700">CEPAT &amp; TAKTIS</text>';

    var dotsHtml = points.map(function (p, idx) {
      var col = bubbleCatColor(p.category, tokens);
      var r = Math.max(4.5, p.radius * 0.78);
      return (
        '<circle class="rc-svg-hit" data-tip-idx="' + idx + '" data-bi06-type="' + esc(p.inspectType) + '" data-bi06-id="' + esc(p.id) + '" ' +
        'cx="' + xFor(p.plotX).toFixed(1) + '" cy="' + yFor(p.plotY).toFixed(1) + '" r="' + r.toFixed(1) + '" ' +
        'fill="' + hexToRgba(col, 0.72) + '" stroke="' + col + '" stroke-width="1.3"/>'
      );
    }).join('');

    RC_SAFE_DOM.setSafeHtml(stageEl, '<svg class="rc-svg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Matriks Kuadran Urgensi vs Impact">' +
      gridHtml + dotsHtml +
      '</svg>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var p = points[Number(idx)];
      if (!p) return null;
      var col = bubbleCatColor(p.category, tokens);
      return {
        title: p.name,
        subtitle: p.category + (p.targetSemester ? ' • ' + p.targetSemester : ''),
        rows: [
          { label: 'Urgensi', value: p.urgency + ' / 100', color: col },
          { label: 'Impact Karier', value: p.impact + ' / 100', color: tokens.green },
          { label: 'Prioritas / Fit', value: p.priorityScore + ' / 100', color: tokens.indigo }
        ],
        footerHint: 'Klik gelembung untuk buka Inspector →'
      };
    });

    stageEl.querySelectorAll('[data-bi06-id]').forEach(function (node) {
      node.addEventListener('click', function () {
        var tp = node.getAttribute('data-bi06-type');
        var id = node.getAttribute('data-bi06-id');
        if (tp && id && handlers && typeof handlers.onInspect === 'function') {
          handlers.onInspect(tp, id);
        }
      });
    });
  }

  /* --- BI-07: 10 UNAIR Fast-Track Activity Rings Matrix (2x5 Apple Fitness+ Rings) --- */
  function renderBi07Matrix(stageEl, bi07Data, tokens, handlers) {
    if (!stageEl) return;
    var items = (bi07Data && Array.isArray(bi07Data.items)) ? bi07Data.items : [];
    var r = 13;
    var circ = 2 * Math.PI * r;

    var cardsHtml = items.map(function (ft, idx) {
      var col = ft.status === 'completed' ? tokens.green : (ft.status === 'in_progress' ? tokens.blue : trackColor(ft.primaryTrack, tokens));
      var offset = circ * (1 - ft.ringPct / 100);
      var pillCls = ft.status === 'completed' ? 'pill-green' : (ft.status === 'in_progress' ? 'pill-blue' : 'pill-orange');

      return (
        '<button type="button" class="rc-ft-item' + (ft.status === 'completed' ? ' is-completed' : '') + (!ft.matchesFilter ? ' is-dimmed' : '') + '" ' +
        'data-ft-id="' + esc(ft.id) + '" data-tip-idx="' + idx + '">' +
        '  <svg class="rc-ft-ring-svg" viewBox="0 0 36 36" aria-hidden="true">' +
        '    <circle cx="18" cy="18" r="' + r + '" fill="none" stroke="' + hexToRgba(col, 0.18) + '" stroke-width="3.6"/>' +
        '    <circle class="rc-fitness-ring-anim" cx="18" cy="18" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="3.6" stroke-linecap="round" ' +
        '      stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" transform="rotate(-90 18 18)"/>' +
        (ft.status === 'completed'
          ? '<path d="M13.5 18.2l3 3 6-6" fill="none" stroke="' + col + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
          : '<text x="18" y="21.5" text-anchor="middle" fill="' + tokens.labelSecondary + '" font-size="8.5" font-weight="700" style="font-variant-numeric:tabular-nums;">' + ft.no + '</text>') +
        '  </svg>' +
        '  <div class="rc-ft-info">' +
        '    <div class="rc-ft-name">' + esc(ft.shortName) + '</div>' +
        '    <div class="rc-ft-meta">' +
        '      <span>' + esc(ft.targetSem) + '</span>' +
        '      <span class="apple-pill ' + pillCls + '" style="padding:1px 6px;font-size:9.5px;">' + esc(ft.badgeText) + '</span>' +
        '    </div>' +
        '  </div>' +
        '</button>'
      );
    }).join('');

    RC_SAFE_DOM.setSafeHtml(stageEl, '<div class="rc-ft-matrix" role="list" aria-label="10 Jalur Fast-Track UNAIR">' + cardsHtml + '</div>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var ft = items[Number(idx)];
      if (!ft) return null;
      return {
        title: ft.program,
        subtitle: ft.sponsor + ' • ' + ft.targetSem,
        rows: [
          { label: 'Status', value: ft.badgeText, color: ft.status === 'completed' ? tokens.green : trackColor(ft.primaryTrack, tokens) },
          { label: 'Dampak Konversi', value: String(ft.conversionImpact || 'Fast-Track').slice(0, 38), color: tokens.blue }
        ],
        footerHint: 'Klik untuk buka Fast-Track Inspector →'
      };
    });

    stageEl.querySelectorAll('[data-ft-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-ft-id');
        if (id && handlers && typeof handlers.onInspect === 'function') {
          handlers.onInspect('fasttrack', id);
        }
      });
    });
  }

  /* --- BI-08: 8-Semester Academic & Exam Target Trajectory Multi-Line --- */
  function buildBi08Config(bi08Data, tokens) {
    var phases = bi08Data.phases || [];
    var metric = _uiState.bi08Metric;
    var labels = phases.map(function (p) { return p.shortLabel; });
    var datasets = [];

    if (metric === 'all') {
      datasets = [
        {
          label: 'IPK (3,80–3,88)',
          data: phases.map(function (p) { return p.normIpk; }),
          borderColor: tokens.green,
          backgroundColor: hexToRgba(tokens.green, 0.10),
          tension: 0.36,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: false
        },
        {
          label: 'SKD CAT (310–460+)',
          data: phases.map(function (p) { return p.normSkd; }),
          borderColor: tokens.indigo,
          backgroundColor: hexToRgba(tokens.indigo, 0.10),
          tension: 0.36,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: false
        },
        {
          label: 'TOEFL ITP (500–595)',
          data: phases.map(function (p) { return p.normToefl; }),
          borderColor: tokens.blue,
          backgroundColor: hexToRgba(tokens.blue, 0.10),
          tension: 0.36,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: false
        },
        {
          label: 'Riset Ekuitas (1–20)',
          data: phases.map(function (p) { return p.normRiset; }),
          borderColor: tokens.orange,
          backgroundColor: hexToRgba(tokens.orange, 0.10),
          tension: 0.36,
          borderWidth: 2.5,
          pointRadius: 4,
          pointHoverRadius: 6,
          fill: false
        }
      ];
    } else {
      var spec = {
        ipk: { label: 'Target IPK Kumulatif', field: 'ipk', color: tokens.green, min: 3.76, max: 3.90 },
        skd: { label: 'Target Skor SKD CAT', field: 'skd', color: tokens.indigo, min: 290, max: 480 },
        toefl: { label: 'Target TOEFL ITP', field: 'toefl', color: tokens.blue, min: 485, max: 605 },
        riset: { label: 'Portofolio Riset Ekuitas', field: 'riset', color: tokens.orange, min: 0, max: 22 }
      }[metric] || { label: 'Target IPK', field: 'ipk', color: tokens.green, min: 3.76, max: 3.90 };

      datasets = [{
        label: spec.label,
        data: phases.map(function (p) { return p[spec.field]; }),
        borderColor: spec.color,
        backgroundColor: hexToRgba(spec.color, 0.16),
        tension: 0.36,
        borderWidth: 2.8,
        pointRadius: 5,
        pointHoverRadius: 7,
        pointBackgroundColor: spec.color,
        fill: true
      }];
    }

    var yScaleOpts = metric === 'all'
      ? { min: 0, max: 105, callback: function (v) { return v + '%'; } }
      : (metric === 'ipk'
          ? { min: 3.76, max: 3.90, callback: function (v) { return Number(v).toFixed(2).replace('.', ','); } }
          : (metric === 'skd'
              ? { min: 290, max: 480 }
              : (metric === 'toefl'
                  ? { min: 485, max: 605 }
                  : { min: 0, max: 22 })));

    return {
      type: 'line',
      $rcMeta: { phases: phases, tokens: tokens },
      data: { labels: labels, datasets: datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        interaction: { mode: 'index', intersect: false },
        scales: {
          x: {
            border: { display: false },
            grid: { display: false },
            ticks: { color: tokens.labelPrimary, font: { size: 11.5, weight: '600' } }
          },
          y: {
            min: yScaleOpts.min,
            max: yScaleOpts.max,
            border: { display: false },
            grid: { color: tokens.gridLine },
            ticks: {
              color: tokens.labelSecondary,
              font: { size: 11 },
              callback: yScaleOpts.callback || function (v) { return v; }
            }
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: false,
            external: buildChartJsExternalTooltip(function (dps, _tm, chart) {
              var meta = (chart && chart.$rcMeta) || {};
              var phList = meta.phases || phases;
              var tks = meta.tokens || tokens;
              var idx = dps[0].dataIndex;
              var p = phList[idx];
              if (!p) return null;
              return {
                title: p.phase + ' (' + p.semester + ')',
                subtitle: p.focusAcademic,
                rows: [
                  { label: 'Target IPK', value: fmtDec(p.ipk, 2), color: tks.green },
                  { label: 'Tryout SKD CAT', value: String(p.skd) + ' / 550', color: tks.indigo },
                  { label: 'TOEFL ITP', value: String(p.toefl), color: tks.blue },
                  { label: 'Riset Ekuitas', value: String(p.riset) + ' laporan', color: tks.orange }
                ],
                footerHint: p.semNum >= 2 ? 'Klik titik untuk Cross-Filter ' + p.shortLabel + ' →' : ''
              };
            })
          }
        }
      }
    };
  }

  function renderBi08Svg(stageEl, bi08Data, tokens, handlers) {
    var phases = bi08Data.phases || [];
    var metric = _uiState.bi08Metric;
    var W = 940;
    var H = 235;
    var padL = 48;
    var padR = 24;
    var padT = 18;
    var padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var xFor = function (idx) {
      return padL + (idx / Math.max(1, phases.length - 1)) * plotW;
    };

    var seriesList;
    var minY, maxY, ticks, fmtTick;
    if (metric === 'all') {
      minY = 0; maxY = 105; ticks = [0, 25, 50, 75, 100]; fmtTick = function (v) { return v + '%'; };
      seriesList = [
        { name: 'IPK', field: 'normIpk', color: tokens.green },
        { name: 'SKD', field: 'normSkd', color: tokens.indigo },
        { name: 'TOEFL', field: 'normToefl', color: tokens.blue },
        { name: 'Riset', field: 'normRiset', color: tokens.orange }
      ];
    } else {
      var cfg = {
        ipk: { name: 'IPK', field: 'ipk', color: tokens.green, min: 3.76, max: 3.90, ticks: [3.78, 3.82, 3.85, 3.88], fmt: function (v) { return fmtDec(v, 2); } },
        skd: { name: 'SKD', field: 'skd', color: tokens.indigo, min: 300, max: 475, ticks: [310, 360, 410, 460] },
        toefl: { name: 'TOEFL', field: 'toefl', color: tokens.blue, min: 490, max: 605, ticks: [500, 535, 565, 595] },
        riset: { name: 'Riset', field: 'riset', color: tokens.orange, min: 0, max: 22, ticks: [0, 5, 10, 15, 20] }
      }[metric];
      minY = cfg.min; maxY = cfg.max; ticks = cfg.ticks; fmtTick = cfg.fmt;
      seriesList = [{ name: cfg.name, field: cfg.field, color: cfg.color, area: true }];
    }

    var yFor = function (v) { return padT + plotH - ((v - minY) / Math.max(0.001, maxY - minY)) * plotH; };
    var gridHtml = svgGridLines(padL, W - padR, ticks, yFor, tokens, '', fmtTick);

    function smoothPath(pts) {
      if (pts.length === 0) return '';
      if (pts.length === 1) return 'M' + pts[0].x + ',' + pts[0].y;
      var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1);
      for (var i = 0; i < pts.length - 1; i++) {
        var p0 = pts[i];
        var p1 = pts[i + 1];
        var mx = (p0.x + p1.x) / 2;
        d += ' C' + mx.toFixed(1) + ',' + p0.y.toFixed(1) + ' ' + mx.toFixed(1) + ',' + p1.y.toFixed(1) + ' ' + p1.x.toFixed(1) + ',' + p1.y.toFixed(1);
      }
      return d;
    }

    var pathsHtml = seriesList.map(function (sr) {
      var pts = phases.map(function (p, i) { return { x: xFor(i), y: yFor(p[sr.field]) }; });
      var dStr = smoothPath(pts);
      var areaHtml = '';
      if (sr.area && pts.length > 1) {
        var baseY = yFor(minY).toFixed(1);
        var areaD = dStr + ' L' + pts[pts.length - 1].x.toFixed(1) + ',' + baseY + ' L' + pts[0].x.toFixed(1) + ',' + baseY + ' Z';
        areaHtml = '<path d="' + areaD + '" fill="' + hexToRgba(sr.color, 0.14) + '"/>';
      }
      var dots = pts.map(function (pt, idx) {
        return '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="4" fill="' + sr.color + '" stroke="' + tokens.bgSurface + '" stroke-width="1.5"/>';
      }).join('');
      return areaHtml + '<path d="' + dStr + '" fill="none" stroke="' + sr.color + '" stroke-width="2.5" stroke-linecap="round"/>' + dots;
    }).join('');

    var hitColsHtml = phases.map(function (p, idx) {
      var cx = xFor(idx);
      return (
        '<g class="rc-svg-hit" data-tip-idx="' + idx + '" data-bi08-sem="' + esc(p.semKey) + '">' +
        '  <rect x="' + (cx - 28).toFixed(1) + '" y="' + padT + '" width="56" height="' + (plotH + 22) + '" fill="transparent"/>' +
        '  <text x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle" fill="' + tokens.labelPrimary + '" font-size="11" font-weight="600">' + esc(p.label) + '</text>' +
        '</g>'
      );
    }).join('');

    RC_SAFE_DOM.setSafeHtml(stageEl, '<svg class="rc-svg-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Trajektori Target Akademik dan Ujian 8 Semester">' +
      gridHtml + pathsHtml + hitColsHtml +
      '</svg>');

    bindSvgTooltipEvents(stageEl, function (idx) {
      var p = phases[Number(idx)];
      if (!p) return null;
      return {
        title: p.phase + ' (' + p.semester + ')',
        subtitle: p.focusAcademic,
        rows: [
          { label: 'Target IPK', value: fmtDec(p.ipk, 2), color: tokens.green },
          { label: 'Tryout SKD CAT', value: String(p.skd) + ' / 550', color: tokens.indigo },
          { label: 'TOEFL ITP', value: String(p.toefl), color: tokens.blue },
          { label: 'Riset Ekuitas', value: String(p.riset) + ' laporan', color: tokens.orange }
        ],
        footerHint: p.semNum >= 2 ? 'Klik untuk Cross-Filter ' + p.shortLabel + ' →' : ''
      };
    });

    stageEl.querySelectorAll('[data-bi08-sem]').forEach(function (g) {
      g.addEventListener('click', function () {
        var sk = g.getAttribute('data-bi08-sem');
        if (sk && sk !== 'SEM_1' && handlers && typeof handlers.onToggleSemester === 'function') {
          handlers.onToggleSemester(sk);
        }
      });
    });
  }

  /* --- RC_CHARTS Orchestrator (Chart.js + Pure Inline SVG Fallback) --- */
  var _chartHandlers = {};

  function resolveChartStages(containerEl) {
    if (!containerEl || typeof containerEl.querySelector !== 'function') return {};
    var ids = ['bi01', 'bi02', 'bi03', 'bi04', 'bi05', 'bi06', 'bi07', 'bi08'];
    var map = {};
    var hasAny = false;
    ids.forEach(function (k) {
      var found = containerEl.querySelector('#rc-stage-' + k);
      if (found) {
        map[k] = found;
        hasAny = true;
      }
    });
    if (!hasAny) {
      // Standalone RC_CHARTS.renderAll(emptyDiv, ...) auto-scaffold
      RC_SAFE_DOM.setSafeHtml(containerEl, ids.map(function (k) {
        return '<div id="rc-stage-' + k + '" class="chart-stage is-' + k + '" style="min-height:240px;"></div>';
      }).join(''));
      ids.forEach(function (k) {
        map[k] = containerEl.querySelector('#rc-stage-' + k);
      });
    }
    return map;
  }

  function applyChartJsCanvasClick(key, cfg, extraData, handlers) {
    cfg.options = cfg.options || {};
    cfg.$rcMeta = cfg.$rcMeta || {};
    cfg.$rcMeta.extraData = extraData;
    cfg.$rcMeta.handlers = handlers;
    cfg.options.onHover = function (ev, els) {
      if (ev && ev.native && ev.native.target) {
        ev.native.target.style.cursor = els && els.length > 0 ? 'pointer' : 'default';
      }
    };
    cfg.options.onClick = function (ev, els, chart) {
      var meta = (chart && chart.$rcMeta) || cfg.$rcMeta || {};
      var h = meta.handlers || handlers;
      var ex = meta.extraData || extraData;
      if (!h) return;
      if (key === 'bi01' && els && els.length > 0) {
        var row = ex[els[0].index];
        if (row && typeof h.onInspect === 'function') {
          h.onInspect('recruitment', row.id);
        }
      } else if (key === 'bi02') {
        var idx = els && els.length > 0 ? els[0].index : null;
        if (idx === null && chart && chart.chartArea && ev) {
          var cx = (chart.chartArea.left + chart.chartArea.right) / 2;
          var cy = (chart.chartArea.top + chart.chartArea.bottom) / 2;
          var dx = (ev.x || 0) - cx;
          var dy = (ev.y || 0) - cy;
          var ang = Math.atan2(dy, dx) + Math.PI / 2;
          if (ang < 0) ang += Math.PI * 2;
          idx = Math.round(ang / ((Math.PI * 2) / 6)) % 6;
        }
        if (idx !== null && idx >= 0 && idx <= 3 && typeof h.onToggleTrack === 'function') {
          h.onToggleTrack('TRACK_' + (idx + 1));
        }
      } else if (key === 'bi03' && els && els.length > 0) {
        var wkRow = ex[els[0].index];
        if (wkRow && wkRow.semNum >= 2 && typeof h.onToggleSemester === 'function') {
          h.onToggleSemester(wkRow.semKey);
        }
      } else if (key === 'bi04' && els && els.length > 0) {
        var distRow = ex[els[0].index];
        if (distRow && typeof h.onToggleSemester === 'function') {
          h.onToggleSemester(distRow.semKey);
        }
      } else if (key === 'bi05' && els && els.length > 0) {
        var stg = ex[els[0].index];
        if (stg && typeof h.onToggleStatus === 'function') {
          h.onToggleStatus(stg.filterStatus);
        }
      } else if (key === 'bi06' && els && els.length > 0) {
        var el = els[0];
        var ds = chart && chart.data && chart.data.datasets && chart.data.datasets[el.datasetIndex];
        var pt = ds && ds.data && ds.data[el.index] && ds.data[el.index].raw;
        if (pt && typeof h.onInspect === 'function') {
          h.onInspect(pt.inspectType, pt.id);
        }
      } else if (key === 'bi08' && els && els.length > 0) {
        var ph = ex[els[0].index];
        if (ph && ph.semNum >= 2 && typeof h.onToggleSemester === 'function') {
          h.onToggleSemester(ph.semKey);
        }
      }
    };
  }

  function createOrUpdateChartJs(key, stageEl, cfg, extraData, handlers) {
    if (!stageEl) return null;
    var existing = RC_CHARTS.instances[key];
    if (existing && key !== 'bi01' && !existing.isSvg && existing._rcStageEl === stageEl && existing.canvas && existing.canvas.isConnected !== false) {
      applyChartJsCanvasClick(key, cfg, extraData, handlers);
      existing.data = cfg.data;
      existing.options = cfg.options;
      if (existing.config) {
        existing.config.data = cfg.data;
        existing.config.options = cfg.options;
      }
      existing.$rcMeta = cfg.$rcMeta;
      try {
        existing.update('active');
        return existing;
      } catch (_) {
        try { existing.destroy(); } catch (_2) {}
      }
    }
    if (existing && typeof existing.destroy === 'function') {
      try { existing.destroy(); } catch (_3) {}
    }
    var canvas = buildStageMarkup(stageEl, true);
    if (!canvas || typeof canvas.getContext !== 'function') return null;
    applyChartJsCanvasClick(key, cfg, extraData, handlers);
    var ChartCtor = global.Chart;
    var inst = new ChartCtor(canvas.getContext('2d'), cfg);
    inst.$rcMeta = cfg.$rcMeta;
    inst._rcStageEl = stageEl;
    RC_CHARTS.instances[key] = inst;
    return inst;
  }

  var RC_CHARTS = {
    instances: {},

    renderAll: function (containerEl, biModel, theme, handlers) {
      if (!containerEl || !biModel || !biModel.charts) return;
      _chartHandlers = handlers || _chartHandlers || {};
      _lastDashboardCtx = { containerEl: containerEl, biModel: biModel, theme: theme, handlers: _chartHandlers };

      var stages = resolveChartStages(containerEl);
      var tokens = getThemeTokens(theme);
      var useChartJs = isChartJsAvailable();
      var charts = biModel.charts;

      var bi01Rows = prepareBi01Rows(charts.bi01);
      var bi06Pts = prepareBi06Points(charts.bi06);

      if (useChartJs) {
        createOrUpdateChartJs('bi01', stages.bi01, buildBi01Config(bi01Rows, charts.bi01.avgYear1, tokens), bi01Rows, _chartHandlers);
        createOrUpdateChartJs('bi02', stages.bi02, buildBi02Config(charts.bi02, tokens), charts.bi02, _chartHandlers);
        createOrUpdateChartJs('bi03', stages.bi03, buildBi03Config(charts.bi03, tokens), charts.bi03.rows, _chartHandlers);
        createOrUpdateChartJs('bi04', stages.bi04, buildBi04Config(charts.bi04, tokens), charts.bi04.rows, _chartHandlers);
        createOrUpdateChartJs('bi05', stages.bi05, buildBi05Config(charts.bi05, tokens), charts.bi05.stages, _chartHandlers);
        createOrUpdateChartJs('bi06', stages.bi06, buildBi06Config(bi06Pts, tokens), bi06Pts, _chartHandlers);
        createOrUpdateChartJs('bi08', stages.bi08, buildBi08Config(charts.bi08, tokens), charts.bi08.phases, _chartHandlers);
      } else {
        // Pure Inline SVG Fallback Mode
        ['bi01', 'bi02', 'bi03', 'bi04', 'bi05', 'bi06', 'bi08'].forEach(function (k) {
          var prev = RC_CHARTS.instances[k];
          if (prev && !prev.isSvg && typeof prev.destroy === 'function') {
            try { prev.destroy(); } catch (_) {}
          }
        });
        if (stages.bi01) {
          renderBi01Svg(stages.bi01, bi01Rows, charts.bi01.avgYear1, tokens, _chartHandlers);
          RC_CHARTS.instances.bi01 = { isSvg: true, el: stages.bi01, destroy: function () { hideGlassTooltip(); } };
        }
        if (stages.bi02) {
          renderBi02Svg(stages.bi02, charts.bi02, tokens, _chartHandlers);
          RC_CHARTS.instances.bi02 = { isSvg: true, el: stages.bi02, destroy: function () { hideGlassTooltip(); } };
        }
        if (stages.bi03) {
          renderBi03Svg(stages.bi03, charts.bi03, tokens, _chartHandlers);
          RC_CHARTS.instances.bi03 = { isSvg: true, el: stages.bi03, destroy: function () { hideGlassTooltip(); } };
        }
        if (stages.bi04) {
          renderBi04Svg(stages.bi04, charts.bi04, tokens, _chartHandlers);
          RC_CHARTS.instances.bi04 = { isSvg: true, el: stages.bi04, destroy: function () { hideGlassTooltip(); } };
        }
        if (stages.bi05) {
          renderBi05Svg(stages.bi05, charts.bi05, tokens, _chartHandlers);
          RC_CHARTS.instances.bi05 = { isSvg: true, el: stages.bi05, destroy: function () { hideGlassTooltip(); } };
        }
        if (stages.bi06) {
          renderBi06Svg(stages.bi06, bi06Pts, tokens, _chartHandlers);
          RC_CHARTS.instances.bi06 = { isSvg: true, el: stages.bi06, destroy: function () { hideGlassTooltip(); } };
        }
        if (stages.bi08) {
          renderBi08Svg(stages.bi08, charts.bi08, tokens, _chartHandlers);
          RC_CHARTS.instances.bi08 = { isSvg: true, el: stages.bi08, destroy: function () { hideGlassTooltip(); } };
        }
      }

      if (stages.bi07) {
        renderBi07Matrix(stages.bi07, charts.bi07, tokens, _chartHandlers);
        RC_CHARTS.instances.bi07 = { isSvg: true, el: stages.bi07, destroy: function () { hideGlassTooltip(); } };
      }
    },

    updateAll: function (biModel, theme) {
      var ctx = _lastDashboardCtx;
      if (!ctx || !ctx.containerEl) return;
      var targetTheme = theme !== undefined ? theme : ctx.theme;
      RC_CHARTS.renderAll(ctx.containerEl, biModel || ctx.biModel, targetTheme, ctx.handlers);
    },

    destroyAll: function () {
      var keys = Object.keys(RC_CHARTS.instances);
      for (var i = 0; i < keys.length; i++) {
        var inst = RC_CHARTS.instances[keys[i]];
        if (inst && typeof inst.destroy === 'function') {
          try { inst.destroy(); } catch (_) {}
        }
      }
      RC_CHARTS.instances = {};
      hideGlassTooltip();
    }
  };

  global.RC_CHARTS = RC_CHARTS;

  /* ------------------------------------------------------------------------
     6. Count-Up Animation Helper (easeOutExpo)
     ------------------------------------------------------------------------ */
  function cancelActiveAnimations() {
    if (typeof global.cancelAnimationFrame === 'function') {
      for (var i = 0; i < _activeRafIds.length; i++) {
        try { global.cancelAnimationFrame(_activeRafIds[i]); } catch (_) {}
      }
    }
    _activeRafIds = [];
  }

  function animateValue(el, fromVal, toVal, durationMs, formatter) {
    if (!el) return;
    if (typeof global.requestAnimationFrame !== 'function' || fromVal === toVal) {
      el.textContent = formatter(toVal);
      return;
    }
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var elapsed = ts - start;
      var t = Math.min(1, elapsed / Math.max(1, durationMs));
      var eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
      var curr = fromVal + (toVal - fromVal) * eased;
      el.textContent = formatter(curr);
      if (t < 1) {
        var id = global.requestAnimationFrame(step);
        _activeRafIds.push(id);
      } else {
        el.textContent = formatter(toVal);
      }
    }
    var rid = global.requestAnimationFrame(step);
    _activeRafIds.push(rid);
  }

  function runKpiCountUps(rootEl, biModel, isFirstLoad) {
    cancelActiveAnimations();
    var dur = isFirstLoad ? 550 : 220;
    var el1 = rootEl.querySelector('#rc-kpi-val-assets');
    var el2 = rootEl.querySelector('#rc-kpi-val-exec');
    var el3 = rootEl.querySelector('#rc-kpi-val-conflicts');
    var el4 = rootEl.querySelector('#rc-kpi-val-comp');

    var target1 = biModel.M_TotalVerifiedPrograms;
    var target2 = biModel.M_ExecutionCompletionPct;
    var target3 = biModel.M_ScholarshipConflictCount + biModel.zoneE.auditSummary.dailyConflictCount;
    var target4 = biModel.M_TopYear1CompIDR;

    var from1 = isFirstLoad ? 0 : _prevKpiValues.assets;
    var from2 = isFirstLoad ? 0 : _prevKpiValues.execPct;
    var from3 = isFirstLoad ? 0 : _prevKpiValues.conflicts;
    var from4 = isFirstLoad ? 0 : _prevKpiValues.topComp;

    animateValue(el1, from1, target1, dur, function (v) { return fmtInt(Math.round(v)); });
    animateValue(el2, from2, target2, dur, function (v) { return fmtDec(v, 1) + '%'; });
    animateValue(el3, from3, target3, dur, function (v) { return fmtInt(Math.round(v)) + ' Bentrok'; });
    animateValue(el4, from4, target4, dur, function (v) { return v <= 0 ? 'Rp0' : fmtCompactIDR(v); });

    _prevKpiValues = { assets: target1, execPct: target2, conflicts: target3, topComp: target4 };
  }

  /* ------------------------------------------------------------------------
     7. HTML Section Builders (Zona A, B, C, D, E)
     ------------------------------------------------------------------------ */
  function greetingForHour() {
    var h = new Date().getHours();
    if (h >= 4 && h < 11) return 'Selamat Pagi';
    if (h >= 11 && h < 15) return 'Selamat Siang';
    if (h >= 15 && h < 18) return 'Selamat Sore';
    return 'Selamat Malam';
  }

  function renderZonaA(data, biModel) {
    var icons = getIcons();
    var profile = data.profile || {};
    var f = biModel.filters;
    var engineTxt = activeEngineLabel();

    var tracks = [
      { key: 'ALL', label: 'Semua Jalur (4)', dot: 'var(--accent-primary)' },
      { key: 'TRACK_1', label: 'Track 1: CPNS', dot: '#248A3D' },
      { key: 'TRACK_2', label: 'Track 2: KSSK', dot: '#5856D6' },
      { key: 'TRACK_3', label: 'Track 3: ODP BUMN', dot: '#007AFF' },
      { key: 'TRACK_4', label: 'Track 4: Danantara & IDX', dot: '#FF9500' }
    ];

    var semOpts = [
      { key: 'ALL', label: 'Semua Periode' },
      { key: 'SEM_2', label: 'Sem 2 (Jan–Jun 2027)' },
      { key: 'SEM_3', label: 'Sem 3 (Jul–Des 2027)' },
      { key: 'SEM_4', label: 'Sem 4 (Jan–Jun 2028)' },
      { key: 'SEM_5', label: 'Sem 5 (Jul–Des 2028)' },
      { key: 'SEM_6', label: 'Sem 6 (Jan–Jun 2029)' },
      { key: 'SEM_7', label: 'Sem 7 (Jul–Des 2029)' },
      { key: 'SEM_8', label: 'Sem 8 & Rekrutmen (2030–2031)' }
    ];

    var srcOpts = [
      { key: 'ALL', label: 'Semua Sumber' },
      { key: 'PERSONAL', label: 'Restu Pribadi' },
      { key: 'TEAM', label: 'Sinergi Tim' }
    ];

    var stOpts = [
      { key: 'ALL', label: 'Semua Status' },
      { key: 'GANTT_ACTIVE', label: 'Aktif Gantt' },
      { key: 'IN_PROGRESS', label: 'Berjalan' },
      { key: 'COMPLETED', label: 'Selesai' }
    ];

    var activeChips = [];
    if (f.track !== 'ALL') activeChips.push({ kind: 'track', label: 'Jalur: ' + trackShortLabel(f.track) });
    if (f.semester !== 'ALL') activeChips.push({ kind: 'semester', label: 'Periode: ' + semesterLabel(f.semester) });
    if (f.source !== 'ALL') activeChips.push({ kind: 'source', label: 'Sumber: ' + (f.source === 'PERSONAL' ? 'Restu Pribadi' : 'Sinergi Tim') });
    if (f.status !== 'ALL') {
      var stLabel = f.status === 'GANTT_ACTIVE' ? 'Aktif Gantt' : (f.status === 'IN_PROGRESS' ? 'Berjalan' : 'Selesai');
      activeChips.push({ kind: 'status', label: 'Status: ' + stLabel });
    }

    var hasAnyFilter = activeChips.length > 0;
    var chevSvg = '<svg class="rc-dash-hello-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 6 8 10 12 6"/></svg>';
    var fullName = String(profile.name || 'Pemilik Workspace').trim();
    var spIdx = fullName.indexOf(' ');
    var helloNameHtml = spIdx > 0
      ? esc(fullName.slice(0, spIdx)) + '<span class="rc-dash-surname"> ' + esc(fullName.slice(spIdx + 1)) + '</span>'
      : esc(fullName);
    var trackPills = [
      { key: 'ALL', label: 'Semua', dot: 'var(--accent-primary)' },
      { key: 'TRACK_1', label: 'CPNS', dot: 'var(--apple-green)' },
      { key: 'TRACK_2', label: 'KSSK', dot: 'var(--apple-indigo)' },
      { key: 'TRACK_3', label: 'BUMN', dot: 'var(--apple-blue)' },
      { key: 'TRACK_4', label: 'Finance', dot: 'var(--apple-orange)' }
    ];
    return [
      '<section class="rc-dash-header rc-dash-card-anim" style="animation-delay:0ms;" aria-label="Executive Greeting">',
      '  <div class="rc-dash-header-copy">',
      '    <button type="button" class="rc-dash-hello-btn" id="rc-dash-profile-toggle" aria-expanded="' + (_uiState.profileOpen ? 'true' : 'false') + '">',
      '      <h1 class="rc-dash-hello">' + esc(greetingForHour()) + ', ' + helloNameHtml + '</h1>',
      '      ' + chevSvg,
      '    </button>',
      '    <div class="rc-dash-profile-collapse' + (_uiState.profileOpen ? ' is-open' : '') + '" id="rc-dash-profile-collapse">',
      '      <div class="rc-dash-profile-inner">',
      '        <div class="rc-dash-profile-meta">' + (profile.nim ? 'NIM ' + esc(profile.nim) + ' • ' : '') + esc(profile.major || 'S1 Akuntansi') + ' ' + esc(profile.faculty || 'FEB UNAIR') + ' • <span id="rc-dash-os-readiness">Kesiapan OS: ' + fmtDec(biModel.M_TrackReadiness.overallPct, 1) + '%</span> • <span id="rc-dash-countdown-pill">' + fmtInt(biModel.M_DaysToGraduation2030) + 'h ke Wisuda Jun 2030</span></div>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <div class="rc-dash-actions">',
      '    <button type="button" class="rc-header-chip-btn' + (hasAnyFilter ? ' is-filtered' : '') + '" id="rc-dash-slicer-toggle-btn" title="Filter Analitik Dashboard">' + (icons.filter || icons.sliders || '') + '<span>Filter' + (hasAnyFilter ? ' (' + activeChips.length + ')' : '') + '</span></button>',
      '  </div>',
      '</section>',

      '<div class="rc-dash-track-strip rc-dash-card-anim" style="animation-delay:20ms;" role="group" aria-label="Filter Jalur Karier">',
      trackPills.map(function (tp) {
        return '<button type="button" class="rc-dash-track-pill' + (f.track === tp.key ? ' active' : '') + '" data-slicer-track="' + tp.key + '"><span class="rc-dash-track-dot" style="background:' + tp.dot + ';"></span><span>' + tp.label + '</span></button>';
      }).join(''),
      '</div>',

      '<nav id="rc-dash-slicer-bar" class="rc-dash-card-anim' + (_uiState.filtersOpen ? '' : ' is-collapsed') + '" style="animation-delay:35ms;" aria-label="Filter Analitik Dashboard">',
      '  <div class="rc-slicer-row">',
      '    <div class="rc-slicer-controls">',
      '      <select id="rc-slicer-semester" class="rc-slicer-select' + (f.semester !== 'ALL' ? ' has-value' : '') + '" aria-label="Filter Semester">',
      semOpts.map(function (o) {
        return '<option value="' + o.key + '"' + (f.semester === o.key ? ' selected' : '') + '>' + esc(o.label) + '</option>';
      }).join(''),
      '      </select>',
      '      <select id="rc-slicer-source" class="rc-slicer-select' + (f.source !== 'ALL' ? ' has-value' : '') + '" aria-label="Filter Sumber Program">',
      srcOpts.map(function (o) {
        return '<option value="' + o.key + '"' + (f.source === o.key ? ' selected' : '') + '>' + esc(o.label) + '</option>';
      }).join(''),
      '      </select>',
      '      <select id="rc-slicer-status" class="rc-slicer-select' + (f.status !== 'ALL' ? ' has-value' : '') + '" aria-label="Filter Status Eksekusi">',
      stOpts.map(function (o) {
        return '<option value="' + o.key + '"' + (f.status === o.key ? ' selected' : '') + '>' + esc(o.label) + '</option>';
      }).join(''),
      '      </select>',
      '    </div>',
      '  </div>',
      '<div class="rc-slicer-chips-row" id="rc-slicer-chips-wrap" style="' + (activeChips.length === 0 ? 'display:none;' : '') + '">',
      '  <span style="font-size:11.5px;font-weight:600;color:var(--label-secondary);">Filter Aktif:</span>',
      activeChips.map(function (ch) {
        return '<button type="button" class="rc-filter-chip" data-clear-filter="' + ch.kind + '">' + esc(ch.label) + ' <span aria-hidden="true">×</span></button>';
      }).join(''),
      '  <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" id="rc-slicer-reset-all" style="margin-left:auto;">Reset Semua Filter</button>',
      '</div>',
      '</nav>'
    ].join('\n');
  }

  function renderZonaB(biModel) {
    var s = biModel.summary;
    var bd = s.breakdown;
    var total = Math.max(1, biModel.M_TotalVerifiedPrograms);

    var segs = [
      { val: bd.competitions, color: 'var(--apple-orange)', label: 'Lomba' },
      { val: bd.certifications, color: 'var(--apple-blue)', label: 'Sertifikasi' },
      { val: bd.scholarships, color: 'var(--apple-pink)', label: 'Beasiswa' },
      { val: bd.internships, color: 'var(--apple-teal)', label: 'Magang' },
      { val: bd.recruitment, color: 'var(--accent-primary)', label: 'Rekrutmen' },
      { val: bd.organizations + bd.fastTrack, color: 'var(--apple-indigo)', label: 'Org & FT' }
    ];

    // Apple Fitness 2 Concentric SVG Rings for KPI-2
    var outerR = 22;
    var innerR = 14.5;
    var outerC = 2 * Math.PI * outerR;
    var innerC = 2 * Math.PI * innerR;
    var outerOffset = outerC * (1 - clamp(biModel.M_ExecutionCompletionPct, 0, 100) / 100);
    var innerOffset = innerC * (1 - clamp(s.vaultPct, 0, 100) / 100);

    // KPI-3 Horizontal Gauge (7.8 / 12.0 jam/mgg)
    var orgGaugePct = clamp((s.avgWeeklyOrgHours / 12) * 100, 0, 100);
    var orgGaugeColor = s.isOrgSafe ? 'var(--accent-primary)' : 'var(--apple-red)';
    var totalConflict = biModel.M_ScholarshipConflictCount + biModel.zoneE.auditSummary.dailyConflictCount;

    // KPI-4 Mini Trend Sparkline from sorted 15 institutions
    var compSorted = (biModel.charts.bi01.rows || []).slice().sort(function (a, b) {
      return a.compYear1Total - b.compYear1Total;
    });
    var sparkPts = '';
    if (compSorted.length >= 2) {
      var minC = compSorted[0].compYear1Total;
      var maxC = compSorted[compSorted.length - 1].compYear1Total;
      var spanC = Math.max(1, maxC - minC);
      sparkPts = compSorted.map(function (r, idx) {
        var sx = (idx / (compSorted.length - 1)) * 96 + 2;
        var sy = 28 - ((r.compYear1Total - minC) / spanC) * 22;
        return sx.toFixed(1) + ',' + sy.toFixed(1);
      }).join(' ');
    } else {
      sparkPts = '2,18 50,14 98,10';
    }

    var ftDoneCount = biModel.charts.bi07.items.filter(function (x) { return x.status === 'completed'; }).length;

    var expKpi = _uiState.expandedKpi;
    return [
      '<section class="rc-kpi-grid" id="rc-dash-kpi-grid" aria-label="Hero KPI Bento Strip">',
      '  <article class="rc-kpi-card is-clickable rc-dash-card-anim' + (expKpi === 'assets' ? ' is-expanded' : '') + '" style="animation-delay:70ms;" data-kpi-action="assets" aria-expanded="' + (expKpi === 'assets' ? 'true' : 'false') + '" tabindex="0" role="button">',
      '    <div class="rc-kpi-top"><span class="rc-kpi-kicker">TOTAL CAREER ASSETS</span><span class="apple-pill pill-green">6 Dimensi</span></div>',
      '    <div class="rc-kpi-main-row">',
      '      <div class="rc-kpi-value" id="rc-kpi-val-assets">' + fmtInt(biModel.M_TotalVerifiedPrograms) + '</div>',
      '      <div class="rc-kpi-micro" title="Proporsi 127 Aset Karier">',
      '        <div class="rc-kpi-stack-bar">' + segs.map(function (sg) {
                var wPct = Math.max(sg.val > 0 ? 5 : 0, Math.round((sg.val / total) * 100));
                return '<div class="rc-kpi-stack-seg" style="width:' + wPct + '%;background:' + sg.color + ';" title="' + esc(sg.label) + ': ' + sg.val + '"></div>';
              }).join('') + '</div>',
      '      </div>',
      '    </div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">',
      '      <span id="rc-kpi-sub-assets">' + bd.competitions + ' Lomba • ' + bd.certifications + ' Sertif • ' + bd.scholarships + ' Beasiswa • ' + bd.internships + ' Magang • ' + bd.recruitment + ' Instansi</span>',
      '      <button type="button" class="rc-kpi-jump-btn" data-kpi-jump="assets">Funnel Portofolio</button>',
      '    </div></div></div>',
      '  </article>',

      '  <article class="rc-kpi-card is-clickable rc-dash-card-anim' + (expKpi === 'gantt' ? ' is-expanded' : '') + '" style="animation-delay:105ms;" data-kpi-action="gantt" aria-expanded="' + (expKpi === 'gantt' ? 'true' : 'false') + '" tabindex="0" role="button">',
      '    <div class="rc-kpi-top"><span class="rc-kpi-kicker">ROADMAP EXECUTION</span><span class="apple-pill pill-blue tabular-nums">' + biModel.M_ActiveGanttCount + ' Aktif</span></div>',
      '    <div class="rc-kpi-main-row">',
      '      <div class="rc-kpi-value" id="rc-kpi-val-exec">' + fmtDec(biModel.M_ExecutionCompletionPct, 1) + '%</div>',
      '      <div class="rc-kpi-micro" title="Luar: Aktif Gantt • Dalam: Document Vault">',
      '        <svg class="rc-fitness-svg" viewBox="0 0 54 54" aria-hidden="true">',
      '          <circle cx="27" cy="27" r="' + outerR + '" fill="none" stroke="color-mix(in srgb, var(--accent-primary) 18%, transparent)" stroke-width="5"/>',
      '          <circle id="rc-kpi2-ring-outer" class="rc-fitness-ring-anim" cx="27" cy="27" r="' + outerR + '" fill="none" stroke="var(--accent-primary)" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + outerC.toFixed(2) + '" stroke-dashoffset="' + outerOffset.toFixed(2) + '"/>',
      '          <circle cx="27" cy="27" r="' + innerR + '" fill="none" stroke="color-mix(in srgb, var(--apple-blue) 18%, transparent)" stroke-width="5"/>',
      '          <circle id="rc-kpi2-ring-inner" class="rc-fitness-ring-anim" cx="27" cy="27" r="' + innerR + '" fill="none" stroke="var(--apple-blue)" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + innerC.toFixed(2) + '" stroke-dashoffset="' + innerOffset.toFixed(2) + '"/>',
      '        </svg>',
      '      </div>',
      '    </div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">',
      '      <span id="rc-kpi-sub-exec">' + s.completedCount + ' Tercapai • ' + s.inProgressCount + ' Berjalan • Vault ' + fmtDec(s.vaultPct, 0) + '%</span>',
      '      <button type="button" class="rc-kpi-jump-btn" data-kpi-jump="gantt">Gantt Roadmap</button>',
      '    </div></div></div>',
      '  </article>',

      '  <article class="rc-kpi-card is-clickable rc-dash-card-anim' + (expKpi === 'audit' ? ' is-expanded' : '') + '" style="animation-delay:140ms;" data-kpi-action="audit" aria-expanded="' + (expKpi === 'audit' ? 'true' : 'false') + '" tabindex="0" role="button">',
      '    <div class="rc-kpi-top"><span class="rc-kpi-kicker">SCHEDULE &amp; WORKLOAD</span><span class="apple-pill ' + (s.isOrgSafe && totalConflict === 0 ? 'pill-green' : 'pill-red') + '">' + (s.isOrgSafe ? 'AMAN' : 'OVERLOAD') + '</span></div>',
      '    <div class="rc-kpi-main-row">',
      '      <div class="rc-kpi-value" id="rc-kpi-val-conflicts" style="color:' + (totalConflict === 0 ? 'var(--accent-primary)' : 'var(--apple-red)') + ';">' + fmtInt(totalConflict) + ' Bentrok</div>',
      '      <div class="rc-kpi-micro">',
      '        <div class="rc-kpi-gauge-wrap">',
      '          <span style="font-size:11px;font-weight:700;color:var(--label-primary);" class="tabular-nums">' + fmtDec(s.avgWeeklyOrgHours, 1) + ' / 12,0 j</span>',
      '          <div class="rc-kpi-gauge-track"><div class="rc-kpi-gauge-fill" style="width:' + orgGaugePct.toFixed(1) + '%;background:' + orgGaugeColor + ';"></div></div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">',
      '      <span id="rc-kpi-sub-workload">0 Duplikat • Puncak Sem 4: ' + fmtDec(biModel.M_PeakWeeklyOrgHours, 1) + ' j/mgg • Anti-Ganda OK</span>',
      '      <button type="button" class="rc-kpi-jump-btn" data-kpi-jump="audit">Monitor Audit</button>',
      '    </div></div></div>',
      '  </article>',

      '  <article class="rc-kpi-card is-clickable rc-dash-card-anim' + (expKpi === 'recruitment-comp' ? ' is-expanded' : '') + '" style="animation-delay:175ms;" data-kpi-action="recruitment-comp" aria-expanded="' + (expKpi === 'recruitment-comp' ? 'true' : 'false') + '" tabindex="0" role="button">',
      '    <div class="rc-kpi-top"><span class="rc-kpi-kicker">TOP YEAR-1 COMP</span><span class="apple-pill pill-indigo tabular-nums">Fit ' + fmtDec(biModel.M_AvgRecruitmentFitScore, 1) + '</span></div>',
      '    <div class="rc-kpi-main-row">',
      '      <div class="rc-kpi-value" id="rc-kpi-val-comp">' + (biModel.M_TopYear1CompIDR > 0 ? esc(fmtCompactIDR(biModel.M_TopYear1CompIDR)) : 'Rp0') + '</div>',
      '      <div class="rc-kpi-micro">',
      '        <svg class="rc-kpi-spark-svg" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">',
      '          <polyline points="' + sparkPts + '" fill="none" stroke="var(--accent-primary)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
      '        </svg>',
      '      </div>',
      '    </div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">',
      '      <span id="rc-kpi-sub-comp">' + esc(s.topCompRow ? s.topCompRow.shortName : '-') + ' • Avg ' + esc(fmtCompactIDR(biModel.M_AvgYear1CompIDR)) + '/thn</span>',
      '      <button type="button" class="rc-kpi-jump-btn" data-kpi-jump="recruitment-comp">Benchmark Rekrutmen</button>',
      '    </div></div></div>',
      '  </article>',
      '</section>'
    ].join('\n');
  }

  function renderCardHeaderLeft(cardKey, kicker, title, titleId) {
    var isOpen = Boolean(_uiState.openInsights && _uiState.openInsights[cardKey]);
    var chevSvg = '<svg class="rc-card-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 6 8 10 12 6"/></svg>';
    return [
      '      <button type="button" class="rc-bento-head-btn" data-card-insight-toggle="' + esc(cardKey) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">',
      '        <div class="rc-card-kicker">' + esc(kicker) + '</div>',
      '        <span class="rc-card-title-row"><h2 class="rc-card-title"' + (titleId ? ' id="' + esc(titleId) + '"' : '') + '>' + title + '</h2>' + chevSvg + '</span>',
      '      </button>'
    ].join('\n');
  }

  function renderCardInsightDrawer(cardKey, insightId, insightText, navView, navLabel) {
    var isOpen = Boolean(_uiState.openInsights && _uiState.openInsights[cardKey]);
    return [
      '    <div class="rc-bento-insight-collapse' + (isOpen ? ' is-open' : '') + '" data-card-insight-panel="' + esc(cardKey) + '">',
      '      <div class="rc-bento-insight-inner">',
      '        <div class="rc-bento-insight-box">',
      '          <span' + (insightId ? ' id="' + esc(insightId) + '"' : '') + '>' + esc(insightText) + '</span>',
      navView ? '          <button type="button" class="rc-insight-link" data-nav-view="' + esc(navView) + '">' + esc(navLabel || navView) + '</button>' : '',
      '        </div>',
      '      </div>',
      '    </div>'
    ].filter(Boolean).join('\n');
  }

  function renderZonaCD(biModel) {
    var topRec = biModel.summary.topCompRow;
    var bi01Insight = topRec
      ? ('Puncak Tahun 1: ' + topRec.name + ' (' + fmtCompactIDR(topRec.compYear1Total) + '/thn) · Rata-rata ' + fmtCompactIDR(biModel.M_AvgYear1CompIDR) + '/thn.')
      : 'Tidak ada instansi yang cocok dengan filter saat ini.';

    var bi02Insight = 'Skor Kesiapan OS ' + fmtDec(biModel.M_TrackReadiness.overallPct, 1) + '% · tertinggi pada Track 4 SWF/IDX (' + biModel.M_TrackReadiness.TRACK_4 + '/100).';
    var bi03Insight = 'Rata-rata ' + fmtDec(biModel.summary.avgWeeklyOrgHours, 1) + ' jam/mgg, puncak Sem 4 tepat ' + fmtDec(biModel.M_PeakWeeklyOrgHours, 1) + '/12,0 jam/mgg (Aman).';
    var bi04Insight = 'Puncak intensitas di Sem 3 (10 target) & Sem 4 (10 target); Sem 7–8 fokus magang, CFA L1 & skripsi.';
    var bi05Insight = 'Dari ' + biModel.M_TotalVerifiedPrograms + ' entitas, ' + biModel.M_ActiveGanttCount + ' terpilih Gantt (' + fmtDec(biModel.M_TotalVerifiedPrograms ? (biModel.M_ActiveGanttCount / biModel.M_TotalVerifiedPrograms) * 100 : 0, 1) + '%).';
    var bi06Insight = biModel.charts.bi06.quadCounts.I + ' entitas berada pada Kuadran I "EKSEKUSI MUTLAK" (Urgensi >=85 & Impact >=85).';
    var bi08Insight = 'Kurva compounding mastery Sem 1–8: IPK 3,80 ke 3,88 • SKD 310 ke 460+ • TOEFL 500 ke 595 • Riset 1 ke 20.';

    return [
      '<div class="rc-dash-grid" id="rc-dash-charts-grid">',
      /* Row 1: BI-01 (7) + BI-02 (5) */
      '  <article class="rc-bento-card col-span-7 rc-dash-card-anim" id="rc-card-bi01" style="animation-delay:240ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi01', 'BI-01 · Compensation Benchmark', 'Kompensasi 15 Instansi Target (4 Jalur)'),
      '      <div class="rc-card-controls">',
      '        <div class="rc-segmented" id="rc-bi01-metric-seg" role="group" aria-label="Metrik Kompensasi">',
      '          <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi01Metric === 'year1' ? ' active' : '') + '" data-bi01-metric="year1">Tahun 1</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi01Metric === 'year3to5' ? ' active' : '') + '" data-bi01-metric="year3to5">Thn 3–5/Bln</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi01Metric === 'both' ? ' active' : '') + '" data-bi01-metric="both">Keduanya</button>',
      '        </div>',
      '        <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-bi01-sort-btn">' + (_uiState.bi01Sort === 'desc' ? 'Tertinggi' : 'Per Jalur') + '</button>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('bi01', 'rc-bi01-insight', bi01Insight, 'recruitment', 'Rekrutmen 15 Instansi'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi01" id="rc-stage-bi01" aria-label="Grafik BI-01 Kompensasi 15 Instansi"></div>',
      '      <div class="rc-chart-legend">',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-green);"></span>Track 1 CPNS</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-indigo);"></span>Track 2 KSSK</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-blue);"></span>Track 3 ODP BUMN</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-orange);"></span>Track 4 SWF/IDX/AM</span>',
      '      </div>',
      '    </div>',
      '  </article>',

      '  <article class="rc-bento-card col-span-5 rc-dash-card-anim" id="rc-card-bi02" style="animation-delay:275ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi02', 'BI-02 · Career Readiness Radar', 'Kesiapan 4 Jalur &amp; Kompetensi'),
      '      <div class="rc-card-controls">',
      '        <span class="apple-pill pill-green tabular-nums" id="rc-bi02-overall-badge">' + fmtDec(biModel.M_TrackReadiness.overallPct, 1) + '% OS</span>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('bi02', 'rc-bi02-insight', bi02Insight, 'gantt', 'Gantt Roadmap'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi02" id="rc-stage-bi02" aria-label="Grafik BI-02 Radar Kesiapan 4 Jalur"></div>',
      '      <div class="rc-chart-legend">',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--accent-primary);"></span>Aktual Live</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-indigo);"></span>Target 2030 (94–96)</span>',
      '      </div>',
      '    </div>',
      '  </article>',

      /* Row 2: BI-03 (6) + BI-04 (6) */
      '  <article class="rc-bento-card col-span-6 rc-dash-card-anim" id="rc-card-bi03" style="animation-delay:310ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi03', 'BI-03 · Anti-Burnout Guardrail', 'Beban 8 Semester vs Batas 12 Jam/Mgg'),
      '      <div class="rc-card-controls">',
      '        <button type="button" class="apple-btn apple-btn-sm ' + (_uiState.bi03ShowPrep ? 'apple-btn-primary' : 'apple-btn-secondary') + '" id="rc-bi03-prep-btn">Jam Persiapan</button>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('bi03', 'rc-bi03-insight', bi03Insight, 'organizations', 'Workload Organisasi'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi03" id="rc-stage-bi03" aria-label="Grafik BI-03 Beban 8 Semester"></div>',
      '    </div>',
      '  </article>',

      '  <article class="rc-bento-card col-span-6 rc-dash-card-anim" id="rc-card-bi04" style="animation-delay:345ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi04', 'BI-04 · Activity Distribution', 'Distribusi Aktivitas 7 Semester (Sem 2–8)'),
      '    </div>',
      renderCardInsightDrawer('bi04', 'rc-bi04-insight', bi04Insight, 'gantt', 'Gantt Timeline'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi04" id="rc-stage-bi04" aria-label="Grafik BI-04 Distribusi 7 Semester"></div>',
      '      <div class="rc-chart-legend">',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-orange);"></span>Lomba</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-blue);"></span>Sertifikasi</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-pink);"></span>Beasiswa</span>',
      '      </div>',
      '    </div>',
      '  </article>',

      /* Row 3: BI-06 (7) + BI-05 (5) */
      '  <article class="rc-bento-card col-span-7 rc-dash-card-anim" id="rc-card-bi06" style="animation-delay:380ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi06', 'BI-06 · Strategic Quadrant', 'Matriks Kuadran Urgensi vs Impact'),
      '      <div class="rc-card-controls">',
      '        <div class="rc-segmented" id="rc-bi06-cat-seg" role="group" aria-label="Filter Kategori Kuadran">',
      '          <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi06Category === 'ALL' ? ' active' : '') + '" data-bi06-cat="ALL">Semua</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi06Category === 'Lomba' ? ' active' : '') + '" data-bi06-cat="Lomba">Lomba</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi06Category === 'Sertifikasi' ? ' active' : '') + '" data-bi06-cat="Sertifikasi">Sertif</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi06Category === 'Beasiswa' ? ' active' : '') + '" data-bi06-cat="Beasiswa">Beasiswa</button>',
      '        </div>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('bi06', 'rc-bi06-insight', bi06Insight, 'competitions', 'Competitions Hub'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi06" id="rc-stage-bi06" aria-label="Grafik BI-06 Kuadran Urgensi vs Impact"></div>',
      '    </div>',
      '  </article>',

      '  <article class="rc-bento-card col-span-5 rc-dash-card-anim" id="rc-card-bi05" style="animation-delay:415ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi05', 'BI-05 · Conversion Pipeline', 'Funnel Konversi Portofolio Karier'),
      '      <div class="rc-card-controls">',
      '        <span class="apple-pill pill-green tabular-nums" id="rc-bi05-ratio-pill">' + fmtInt(biModel.M_ActiveGanttCount) + ' / ' + fmtInt(biModel.M_TotalVerifiedPrograms) + '</span>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('bi05', 'rc-bi05-insight', bi05Insight, 'gantt', 'Gantt Pipeline'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi05" id="rc-stage-bi05" aria-label="Grafik BI-05 Funnel Konversi Portofolio"></div>',
      '    </div>',
      '  </article>',

      /* Row 4: BI-08 (12) */
      '  <article class="rc-bento-card col-span-12 rc-dash-card-anim" id="rc-card-bi08" style="animation-delay:450ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi08', 'BI-08 · Compounding Mastery Trajectory', 'Trajektori Target Akademik &amp; Ujian 8 Semester (2026–2030)'),
      '      <div class="rc-card-controls">',
      '        <div class="rc-segmented" id="rc-bi08-metric-seg" role="group" aria-label="Metrik Trajektori">',
      '          <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi08Metric === 'all' ? ' active' : '') + '" data-bi08-metric="all">Normalized %</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi08Metric === 'ipk' ? ' active' : '') + '" data-bi08-metric="ipk">IPK 3,80–3,88</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi08Metric === 'skd' ? ' active' : '') + '" data-bi08-metric="skd">SKD 310–460+</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi08Metric === 'toefl' ? ' active' : '') + '" data-bi08-metric="toefl">TOEFL 500–595</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.bi08Metric === 'riset' ? ' active' : '') + '" data-bi08-metric="riset">Riset 1–20</button>',
      '        </div>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('bi08', 'rc-bi08-insight', bi08Insight, 'gantt', 'Gantt & Trajektori'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi08" id="rc-stage-bi08" aria-label="Grafik BI-08 Trajektori Target 8 Semester"></div>',
      '      <div class="rc-chart-legend">',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-green);"></span>IPK Cum Laude</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-indigo);"></span>Skor SKD CAT</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-blue);"></span>TOEFL ITP</span>',
      '        <span class="rc-legend-item"><span class="rc-legend-dot" style="background:var(--apple-orange);"></span>Riset Ekuitas</span>',
      '      </div>',
      '    </div>',
      '  </article>',
      '</div>'
    ].join('\n');
  }

  function formatCountdownLabel(eventDateISO, anchorISO) {
    var d1 = new Date(eventDateISO + 'T00:00:00');
    var d2 = new Date(anchorISO + 'T00:00:00');
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return eventDateISO;
    var diffDays = Math.round((d1.getTime() - d2.getTime()) / 86400000);
    if (diffDays === 0) return 'Hari ini';
    if (diffDays > 0 && diffDays <= 60) return 'H-' + diffDays;
    if (diffDays < 0 && diffDays >= -30) return 'Lewat ' + Math.abs(diffDays) + 'h';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return d1.getDate() + ' ' + months[d1.getMonth()] + ' ' + d1.getFullYear();
  }

  function renderUpNextListHtml(biModel, state) {
    var ui = getUI();
    var icons = getIcons();
    var upDone = (state && state.upNextDone) || {};
    var isKickoff = _uiState.upNextAnchor === 'kickoff';
    var anchorISO = isKickoff ? '2027-01-01' : biModel.zoneE.todayISO;
    var events = isKickoff ? biModel.zoneE.upNextKickoff : biModel.zoneE.upNextToday;

    if (!events || events.length === 0) {
      return '<div style="padding:28px;text-align:center;color:var(--label-secondary);font-size:13px;">Tidak ada agenda dalam rentang filter aktif.</div>';
    }

    return '<div class="rc-upnext-list">' + events.map(function (ev) {
      var done = Boolean(upDone[ev.id]);
      var catMeta = typeof ui.categoryMeta === 'function'
        ? ui.categoryMeta(ev.category)
        : { label: ev.category || 'Agenda', pill: 'pill-green' };
      var cdLabel = formatCountdownLabel(ev.date, anchorISO);
      var isSoon = /^H-\d+$/.test(cdLabel) || cdLabel === 'Hari ini';
      return (
        '<div class="rc-upnext-row' + (done ? ' is-done' : '') + '" data-upnext-row="' + esc(ev.id) + '">' +
        '  <button type="button" class="rc-rem-check' + (done ? ' checked' : '') + '" data-upnext-toggle="' + esc(ev.id) + '" aria-label="Tandai selesai: ' + esc(ev.title) + '" aria-pressed="' + (done ? 'true' : 'false') + '">' +
        (done ? '<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 8.5 6.5 12 13 4.5"/></svg>' : '') +
        '  </button>' +
        '  <div class="rc-upnext-body" data-upnext-open="' + esc(ev.id) + '">' +
        '    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-bottom:3px;">' +
        '      <span class="apple-pill ' + esc(catMeta.pill) + '" style="padding:1px 7px;font-size:10.5px;">' + esc(catMeta.label) + '</span>' +
        '      <span class="apple-pill" style="padding:1px 7px;font-size:10.5px;">' + esc(ev.source || 'Restu Pribadi') + '</span>' +
        (ev.isCritical ? '<span class="apple-pill pill-red" style="padding:1px 7px;font-size:10.5px;">KRITIS</span>' : '') +
        '    </div>' +
        '    <div class="rc-upnext-title">' + esc(ev.title) + '</div>' +
        '    <div class="rc-upnext-sub">' + esc(ev.deliverable || ev.detail) + '</div>' +
        '  </div>' +
        '  <div class="rc-upnext-right">' +
        '    <span class="apple-pill ' + (ev.isCritical || isSoon ? 'pill-orange' : '') + ' tabular-nums" style="font-size:11px;">' + esc(cdLabel) + '</span>' +
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-upnext-timebox="' + esc(ev.id) + '" style="min-height:26px;padding:3px 9px;font-size:11px;">' + (icons.plus || '') + '<span>Timebox</span></button>' +
        '  </div>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  function renderZoneETabBody(biModel, state) {
    var statuses = (state && state.itemStatuses) || {};
    if (_uiState.zoneETab === 'scholarships') {
      var list = biModel.zoneE.topScholarships || [];
      if (!list.length) {
        return '<div style="padding:28px;text-align:center;color:var(--label-secondary);font-size:13px;">Tidak ada beasiswa prioritas yang cocok dengan filter aktif.</div>';
      }
      return [
        '<div class="rc-dash-table-wrap">',
        '  <table class="rc-dash-table" aria-label="Top 8 Beasiswa Prioritas Terverifikasi">',
        '    <thead><tr>',
        '      <th>#</th><th>Program Beasiswa &amp; Penyelenggara</th><th>Semester &amp; Jadwal</th><th>Nilai Manfaat</th><th>Skor</th><th>Aturan Anti-Ganda</th><th>Status</th>',
        '    </tr></thead>',
        '    <tbody>',
        list.map(function (sch) {
          var eff = getEffectiveStatus(sch, statuses);
          var stLabel = eff === 'completed' ? 'Completed' : (eff === 'in_progress' ? 'In Progress' : 'Planned');
          var stPill = eff === 'completed' ? 'pill-green' : (eff === 'in_progress' ? 'pill-blue' : '');
          var antiTxt = sch.isDualRestricted
            ? (/ikatan|fast-track/i.test(String(sch.antiDoubleRule || '')) ? 'Ikatan / Evaluasi' : 'Anti-Ganda Aktif')
            : 'Aman Digabung';
          var antiPill = sch.isDualRestricted ? 'pill-orange' : 'pill-green';
          return (
            '<tr class="is-row-click" data-sch-inspect="' + esc(sch.id) + '">' +
            '  <td><strong class="tabular-nums">#' + esc(sch.rank) + '</strong></td>' +
            '  <td><div style="font-weight:600;color:var(--label-primary);">' + esc(sch.name) + '</div><div style="font-size:11.5px;color:var(--label-secondary);">' + esc(sch.provider) + '</div></td>' +
            '  <td><div style="font-weight:500;">' + esc(sch.targetSemester) + '</div><div style="font-size:11.5px;color:var(--label-secondary);">' + esc(sch.estimatedDates) + '</div></td>' +
            '  <td><strong style="color:var(--accent-primary);">' + esc(fmtCompactIDR(sch.financialValueIDR)) + '</strong></td>' +
            '  <td><span class="apple-pill pill-indigo tabular-nums">' + fmtDec(sch.totalScore, 1) + '</span></td>' +
            '  <td><span class="apple-pill ' + antiPill + '">' + esc(antiTxt) + '</span></td>' +
            '  <td><span class="apple-pill ' + stPill + '">' + esc(stLabel) + '</span></td>' +
            '</tr>'
          );
        }).join(''),
        '    </tbody>',
        '  </table>',
        '</div>'
      ].join('\n');
    }

    // Tab B: Audit Zero-Conflict Monitor
    var aud = biModel.zoneE.auditSummary;
    var items = [];
    if (_uiState.auditSubTab === 'all' || _uiState.auditSubTab === 'duplications') {
      aud.duplications.forEach(function (x) {
        items.push({ kind: 'Duplikasi', pill: 'pill-indigo', id: x.id, title: x.item, decision: x.decision, detail: x.rationale, raw: x });
      });
    }
    if (_uiState.auditSubTab === 'all' || _uiState.auditSubTab === 'scheduleConflicts') {
      aud.scheduleConflicts.forEach(function (x) {
        items.push({ kind: 'Bentrok Jadwal', pill: 'pill-orange', id: x.id, title: x.conflict, decision: x.finalSchedule, detail: x.impactNote, raw: x });
      });
    }
    if (_uiState.auditSubTab === 'all' || _uiState.auditSubTab === 'excludedItems') {
      aud.excludedItems.forEach(function (x) {
        items.push({ kind: 'Eliminasi', pill: 'pill-red', id: x.id, title: x.program, decision: x.decision, detail: x.reason, raw: x });
      });
    }

    return [
      '<div class="rc-audit-kpis">',
      '  <div class="rc-audit-tile"><div style="font-size:20px;font-weight:700;color:var(--accent-primary);">' + fmtInt(aud.duplicateCount) + ' Duplikasi</div><div style="font-size:11.5px;color:var(--label-secondary);">Tersaring lintas 12 tab</div></div>',
      '  <div class="rc-audit-tile"><div style="font-size:20px;font-weight:700;color:var(--accent-primary);">' + fmtInt(aud.dailyConflictCount) + ' Bentrok</div><div style="font-size:11.5px;color:var(--label-secondary);">0 Bentrok Harian Aktif</div></div>',
      '  <div class="rc-audit-tile"><div style="font-size:20px;font-weight:700;color:var(--label-primary);">' + fmtInt(aud.totalResolutions) + ' Resolusi</div><div style="font-size:11.5px;color:var(--label-secondary);">6 Dup • 6 Jadwal • 9 Eliminasi</div></div>',
      '  <div class="rc-audit-tile"><div style="font-size:20px;font-weight:700;color:' + (aud.scholarshipConflicts === 0 ? 'var(--accent-primary)' : 'var(--apple-red)') + ';">' + fmtInt(aud.scholarshipConflicts) + ' Anti-Ganda</div><div style="font-size:11.5px;color:var(--label-secondary);">Guard Beasiswa Per Semester</div></div>',
      '</div>',
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">',
      '  <button type="button" class="rc-slicer-pill' + (_uiState.auditSubTab === 'all' ? ' active' : '') + '" data-audit-sub="all">Semua (' + aud.totalResolutions + ')</button>',
      '  <button type="button" class="rc-slicer-pill' + (_uiState.auditSubTab === 'duplications' ? ' active' : '') + '" data-audit-sub="duplications">Duplikasi (' + aud.duplications.length + ')</button>',
      '  <button type="button" class="rc-slicer-pill' + (_uiState.auditSubTab === 'scheduleConflicts' ? ' active' : '') + '" data-audit-sub="scheduleConflicts">Bentrok Jadwal (' + aud.scheduleConflicts.length + ')</button>',
      '  <button type="button" class="rc-slicer-pill' + (_uiState.auditSubTab === 'excludedItems' ? ' active' : '') + '" data-audit-sub="excludedItems">Eliminasi (' + aud.excludedItems.length + ')</button>',
      '</div>',
      '<div class="rc-audit-list">',
      items.map(function (it) {
        return (
          '<button type="button" class="rc-audit-row" data-audit-inspect="' + esc(it.id) + '">' +
          '  <div style="min-width:0;flex:1;">' +
          '    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px;">' +
          '      <span class="apple-pill ' + it.pill + '" style="font-size:10.5px;">' + esc(it.kind) + '</span>' +
          '      <span class="apple-pill pill-green" style="font-size:10.5px;">' + esc(it.decision) + '</span>' +
          '    </div>' +
          '    <div style="font-size:13.5px;font-weight:600;color:var(--label-primary);">' + esc(it.title) + '</div>' +
          '    <div style="font-size:12px;color:var(--label-secondary);margin-top:2px;">' + esc(it.detail) + '</div>' +
          '  </div>' +
          '  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--label-tertiary);flex-shrink:0;" aria-hidden="true"><polyline points="6 4 10 8 6 12"/></svg>' +
          '</button>'
        );
      }).join(''),
      '</div>'
    ].join('\n');
  }

  function renderZonaE(biModel, state) {
    var ftDone = biModel.charts.bi07.items.filter(function (x) { return x.status === 'completed'; }).length;

    return [
      '<div class="rc-dash-grid" id="rc-dash-zone-e">',
      /* Row 5: BI-07 (5) + Up Next (7) */
      '  <article class="rc-bento-card col-span-5 rc-dash-card-anim" id="rc-card-bi07" style="animation-delay:485ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('bi07', 'BI-07 · Apple Fitness+ Rings', '10 Jalur Fast-Track UNAIR'),
      '      <div class="rc-card-controls">',
      '        <span class="apple-pill pill-green tabular-nums">' + ftDone + ' / 10</span>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('bi07', null, 'KEC 2026 Tercapai · 9 Jalur Aktif 2027–2029 (LPS, BI, BUMN, IDX)', 'recruitment', 'Jalur Fast-Track'),
      '    <div class="rc-bento-card-body">',
      '      <div class="chart-stage is-bi07-stage" id="rc-stage-bi07" aria-label="10 Jalur Fast-Track UNAIR"></div>',
      '    </div>',
      '  </article>',

      '  <article class="rc-bento-card col-span-7 rc-dash-card-anim" id="rc-card-upnext" style="animation-delay:520ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('upnext', 'Action Deck · Apple Reminders', 'Up Next · 30 Hari &amp; Milestone Kritis'),
      '      <div class="rc-card-controls">',
      '        <div class="rc-segmented" id="rc-upnext-anchor-seg" role="group" aria-label="Anchor Tanggal Up Next">',
      '          <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.upNextAnchor === 'today' ? ' active' : '') + '" data-upnext-anchor="today">Hari Ini</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.upNextAnchor === 'kickoff' ? ' active' : '') + '" data-upnext-anchor="kickoff">Kickoff Jan 2027</button>',
      '        </div>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('upnext', null, 'Master Calendar Des 2026–Jun 2031 (' + ((global.RC_DATA && Array.isArray(global.RC_DATA.calendarEvents)) ? global.RC_DATA.calendarEvents.length : 531) + ' agenda terverifikasi)', 'calendar', 'Calendar & Timebox'),
      '    <div class="rc-bento-card-body" id="rc-upnext-container">',
      renderUpNextListHtml(biModel, state),
      '    </div>',
      '  </article>',

      /* Row 6: Bottom Panel (12) */
      '  <article class="rc-bento-card col-span-12 rc-dash-card-anim" id="rc-card-zonee-bottom" style="animation-delay:555ms;">',
      '    <div class="rc-bento-card-header">',
      renderCardHeaderLeft('zonee', 'Governance & Priority Funding', _uiState.zoneETab === 'scholarships' ? 'Top 8 Beasiswa Prioritas Terverifikasi' : 'Audit Zero-Conflict Monitor (0 Duplikasi · 0 Bentrok Harian)', 'rc-zonee-bottom-title'),
      '      <div class="rc-card-controls">',
      '        <div class="rc-segmented" id="rc-zonee-tab-seg" role="tablist" aria-label="Panel Tata Kelola">',
      '          <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.zoneETab === 'scholarships' ? ' active' : '') + '" data-zonee-tab="scholarships" role="tab">Top 8 Beasiswa Prioritas</button>',
      '          <button type="button" class="rc-segmented-btn' + (_uiState.zoneETab === 'audit' ? ' active' : '') + '" data-zonee-tab="audit" role="tab">Audit Zero-Conflict Monitor</button>',
      '        </div>',
      '      </div>',
      '    </div>',
      renderCardInsightDrawer('zonee', 'rc-zonee-insight', _uiState.zoneETab === 'scholarships' ? 'Daftar 8 beasiswa prioritas terverifikasi beserta aturan anti-ganda.' : '0 Duplikasi · 0 Bentrok Harian · 21 Resolusi Terverifikasi', 'scholarships', 'Scholarship DB'),
      '    <div class="rc-bento-card-body" id="rc-zonee-bottom-body">',
      renderZoneETabBody(biModel, state),
      '    </div>',
      '  </article>',
      '</div>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     8. Segmented Init Helper & Inspector/Store Action Helpers
     ------------------------------------------------------------------------ */
  function initAllSegmented(rootEl) {
    var ui = getUI();
    if (typeof ui.initSegmentedControl !== 'function' || !rootEl) return;
    ['#rc-bi01-metric-seg', '#rc-bi06-cat-seg', '#rc-bi08-metric-seg', '#rc-upnext-anchor-seg', '#rc-zonee-tab-seg'].forEach(function (sel) {
      var seg = rootEl.querySelector(sel);
      if (seg) ui.initSegmentedControl(seg);
    });
  }

  function openAuditInspector(auditItem) {
    if (!auditItem || !global.RC_INSPECTOR) return;
    var title = auditItem.item || auditItem.conflict || auditItem.program || auditItem.id;
    var desc = [
      auditItem.originalSource ? ('Sumber Awal: ' + auditItem.originalSource) : '',
      auditItem.originalDate ? ('Tanggal Awal: ' + auditItem.originalDate) : '',
      auditItem.restuTimeline ? ('Timeline Restu: ' + auditItem.restuTimeline) : '',
      auditItem.finalSchedule ? ('Jadwal Final: ' + auditItem.finalSchedule) : '',
      auditItem.decision ? ('Keputusan Audit: ' + auditItem.decision) : '',
      auditItem.rationale || auditItem.impactNote || auditItem.reason || ''
    ].filter(Boolean).join('\n');
    global.RC_INSPECTOR.open('audit', auditItem.id, Object.assign({}, auditItem, {
      name: title,
      category: 'Audit',
      description: desc
    }));
  }

  /* ------------------------------------------------------------------------
     9. Main Dashboard View Entrypoint: window.RC_VIEWS.dashboard
     ------------------------------------------------------------------------ */
  function renderDashboard(rootEl, storeArg) {
    if (!rootEl) return function () {};
    injectDashboardStyles();
    ensureTooltipEl();

    _renderGen++;
    var myGen = _renderGen;
    var store = getStore(storeArg);
    var ui = getUI();
    var data = global.RC_DATA || {};

    function getCurrentFilters(st) {
      return {
        track: normalizeTrackCode((st && st.globalTrackFilter) || 'ALL'),
        semester: _uiState.semester,
        source: _uiState.source,
        status: _uiState.status
      };
    }

    function openEntity(type, id, payload) {
      if (global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
        global.RC_INSPECTOR.open(type, id, payload);
      }
    }

    function navigateTo(viewKey, opts) {
      if (typeof ui.navigate === 'function') {
        ui.navigate(viewKey, opts);
      } else if (store && typeof store.setActiveView === 'function') {
        store.setActiveView(viewKey);
      }
      if (opts && opts.tab === 'compensation') {
        setTimeout(function () {
          var btn = doc && doc.querySelector('#view-container [data-rec-tab="compensation"]');
          if (btn && !btn.classList.contains('active')) {
            btn.click();
          }
        }, 45);
      }
    }

    function applyTrackChange(nextTrack) {
      var prevGen = _renderGen;
      if (store && typeof store.setGlobalTrack === 'function') {
        store.setGlobalTrack(nextTrack);
      } else if (store && typeof store.setGlobalTrackFilter === 'function') {
        store.setGlobalTrackFilter(nextTrack);
      } else if (storeArg && typeof storeArg === 'object') {
        storeArg.globalTrackFilter = nextTrack;
      }
      if (typeof ui.showToast === 'function') {
        ui.showToast('Filter Jalur: ' + trackShortLabel(nextTrack), 'info');
      }
      // If no external store subscriber re-rendered the dashboard, update in-place safely
      if (_renderGen === prevGen && rootEl.isConnected !== false) {
        updateInPlace();
      }
    }

    var chartHandlers = {
      onInspect: function (type, id, payload) {
        openEntity(type, id, payload);
      },
      onToggleTrack: function (trackKey) {
        var st = readState(storeArg);
        var curr = normalizeTrackCode(st.globalTrackFilter || 'ALL');
        var next = curr === trackKey ? 'ALL' : trackKey;
        applyTrackChange(next);
      },
      onToggleSemester: function (semKey) {
        _uiState.semester = _uiState.semester === semKey ? 'ALL' : semKey;
        if (typeof ui.showToast === 'function') {
          ui.showToast(_uiState.semester === 'ALL' ? 'Filter Periode direset' : ('Filter: ' + semesterLabel(_uiState.semester)), 'info');
        }
        updateInPlace();
      },
      onToggleStatus: function (stKey) {
        _uiState.status = _uiState.status === stKey ? 'ALL' : stKey;
        updateInPlace();
      }
    };

    function syncSlicerAndDynamicDom(biModel, st) {
      // Sync Slicer Bar controls & Active Chips without rebuilding chart canvases
      rootEl.querySelectorAll('[data-slicer-track]').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-slicer-track') === biModel.filters.track);
      });
      var semSel = rootEl.querySelector('#rc-slicer-semester');
      if (semSel) semSel.value = biModel.filters.semester;
      var srcSel = rootEl.querySelector('#rc-slicer-source');
      if (srcSel) srcSel.value = biModel.filters.source;
      var stSel = rootEl.querySelector('#rc-slicer-status');
      if (stSel) stSel.value = biModel.filters.status;

      var chipsWrap = rootEl.querySelector('#rc-slicer-chips-wrap');
      if (chipsWrap) {
        var f = biModel.filters;
        var chips = [];
        if (f.track !== 'ALL') chips.push({ kind: 'track', label: 'Jalur: ' + trackShortLabel(f.track) });
        if (f.semester !== 'ALL') chips.push({ kind: 'semester', label: 'Periode: ' + semesterLabel(f.semester) });
        if (f.source !== 'ALL') chips.push({ kind: 'source', label: 'Sumber: ' + (f.source === 'PERSONAL' ? 'Restu Pribadi' : 'Sinergi Tim') });
        if (f.status !== 'ALL') {
          var stLbl = f.status === 'GANTT_ACTIVE' ? 'Aktif Gantt' : (f.status === 'IN_PROGRESS' ? 'Berjalan' : 'Selesai');
          chips.push({ kind: 'status', label: 'Status: ' + stLbl });
        }
        if (chips.length === 0) {
          chipsWrap.style.display = 'none';
          RC_SAFE_DOM.clearEl(chipsWrap);
        } else {
          chipsWrap.style.display = 'flex';
          RC_SAFE_DOM.setSafeHtml(chipsWrap, '<span style="font-size:11.5px;font-weight:600;color:var(--label-secondary);">Filter Aktif:</span>' +
            chips.map(function (ch) {
              return '<button type="button" class="rc-filter-chip" data-clear-filter="' + ch.kind + '">' + esc(ch.label) + ' <span aria-hidden="true">×</span></button>';
            }).join('') +
            '<button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" id="rc-slicer-reset-all" style="margin-left:auto;">Reset Semua Filter</button>');
        }
      }

      // Sync OS Readiness & KPI-2 ring & KPI subtexts
      var osEl = rootEl.querySelector('#rc-dash-os-readiness');
      if (osEl) osEl.textContent = 'Kesiapan OS: ' + fmtDec(biModel.M_TrackReadiness.overallPct, 1) + '%';

      var bd = biModel.summary.breakdown;
      var sub1 = rootEl.querySelector('#rc-kpi-sub-assets');
      if (sub1) sub1.textContent = bd.competitions + ' Lomba • ' + bd.certifications + ' Sertif • ' + bd.scholarships + ' Beasiswa • ' + bd.internships + ' Magang • ' + bd.recruitment + ' Instansi';

      var sub2 = rootEl.querySelector('#rc-kpi-sub-exec');
      if (sub2) sub2.textContent = biModel.summary.completedCount + ' Tercapai • ' + biModel.summary.inProgressCount + ' Berjalan • Vault ' + fmtDec(biModel.summary.vaultPct, 0) + '%';

      var ringOut = rootEl.querySelector('#rc-kpi2-ring-outer');
      if (ringOut) {
        var oC = 2 * Math.PI * 22;
        ringOut.setAttribute('stroke-dashoffset', (oC * (1 - clamp(biModel.M_ExecutionCompletionPct, 0, 100) / 100)).toFixed(2));
      }

      var sub4 = rootEl.querySelector('#rc-kpi-sub-comp');
      if (sub4) sub4.textContent = (biModel.summary.topCompRow ? biModel.summary.topCompRow.shortName : '-') + ' • Avg ' + fmtCompactIDR(biModel.M_AvgYear1CompIDR) + '/thn';

      // Sync Chart insights
      var topRec = biModel.summary.topCompRow;
      var b1Ins = rootEl.querySelector('#rc-bi01-insight');
      if (b1Ins) b1Ins.textContent = topRec ? ('Puncak Tahun 1: ' + topRec.name + ' (' + fmtCompactIDR(topRec.compYear1Total) + '/thn) · Rata-rata ' + fmtCompactIDR(biModel.M_AvgYear1CompIDR) + '/thn.') : 'Tidak ada instansi cocok dengan filter.';

      var b2Badge = rootEl.querySelector('#rc-bi02-overall-badge');
      if (b2Badge) b2Badge.textContent = fmtDec(biModel.M_TrackReadiness.overallPct, 1) + '% OS';

      var b5Pill = rootEl.querySelector('#rc-bi05-ratio-pill');
      if (b5Pill) b5Pill.textContent = fmtInt(biModel.M_ActiveGanttCount) + ' / ' + fmtInt(biModel.M_TotalVerifiedPrograms);

      var b6Ins = rootEl.querySelector('#rc-bi06-insight');
      if (b6Ins) b6Ins.textContent = biModel.charts.bi06.quadCounts.I + ' entitas berada pada Kuadran I "EKSEKUSI MUTLAK" (Urgensi >=85 & Impact >=85).';

      // Sync Zona E Lists
      var upContainer = rootEl.querySelector('#rc-upnext-container');
      if (upContainer) RC_SAFE_DOM.setSafeHtml(upContainer, renderUpNextListHtml(biModel, st));

      var botTitle = rootEl.querySelector('#rc-zonee-bottom-title');
      if (botTitle) {
        botTitle.textContent = _uiState.zoneETab === 'scholarships'
          ? 'Top 8 Beasiswa Prioritas Terverifikasi'
          : 'Audit Zero-Conflict Monitor (0 Duplikasi · 0 Bentrok Harian)';
      }
      var zeIns = rootEl.querySelector('#rc-zonee-insight');
      if (zeIns) {
        zeIns.textContent = _uiState.zoneETab === 'scholarships'
          ? 'Daftar 8 beasiswa prioritas terverifikasi beserta aturan anti-ganda.'
          : '0 Duplikasi · 0 Bentrok Harian · 21 Resolusi Terverifikasi';
      }
      var botBody = rootEl.querySelector('#rc-zonee-bottom-body');
      if (botBody) RC_SAFE_DOM.setSafeHtml(botBody, renderZoneETabBody(biModel, st));

      var engLbl = rootEl.querySelector('#rc-dash-engine-label');
      if (engLbl) engLbl.textContent = activeEngineLabel();

      runKpiCountUps(rootEl, biModel, false);
    }

    function updateInPlace() {
      if (myGen !== _renderGen) return;
      var st = readState(storeArg);
      var biModel = computeAnalytics(data, st, getCurrentFilters(st));
      syncSlicerAndDynamicDom(biModel, st);
      RC_CHARTS.updateAll(biModel, st.theme || 'light');
    }

    /* --- Initial Full DOM Render --- */
    var initState = readState(storeArg);
    var initModel = computeAnalytics(data, initState, getCurrentFilters(initState));
    var isFirst = !_hasInitialAnimated;

    RC_SAFE_DOM.setSafeHtml(rootEl, [
      '<div class="rc-dash-root' + (isFirst ? '' : ' no-stagger') + '" id="rc-dash-root">',
      renderZonaA(data, initModel),
      renderZonaB(initModel),
      renderZonaCD(initModel),
      renderZonaE(initModel, initState),
      '</div>'
    ].join('\n'));

    initAllSegmented(rootEl);
    runKpiCountUps(rootEl, initModel, isFirst);
    _hasInitialAnimated = true;

    RC_CHARTS.destroyAll();
    RC_CHARTS.renderAll(rootEl, initModel, initState.theme || 'light', chartHandlers);

    /* --- Event Delegation & Controls Binding --- */
    var onRootClick = function (ev) {
      var target = ev.target;
      if (!target || !target.closest) return;

      // Slicer bar toggle
      if (target.closest('#rc-dash-slicer-toggle-btn')) {
        _uiState.filtersOpen = !_uiState.filtersOpen;
        var barEl = rootEl.querySelector('#rc-dash-slicer-bar');
        if (barEl) barEl.classList.toggle('is-collapsed', !_uiState.filtersOpen);
        return;
      }

      // Spotlight & Quick Timebox
      if (target.closest('#rc-dash-spotlight-btn')) {
        if (typeof ui.openSpotlight === 'function') ui.openSpotlight();
        return;
      }
      if (target.closest('#rc-dash-quickbox-btn')) {
        if (typeof ui.openQuickTimeboxModal === 'function') ui.openQuickTimeboxModal();
        return;
      }

      // Track Slicer Pill
      var trackBtn = target.closest('[data-slicer-track]');
      if (trackBtn) {
        var nextTr = trackBtn.getAttribute('data-slicer-track') || 'ALL';
        applyTrackChange(nextTr);
        return;
      }

      // Clear Single Filter Chip
      var chipBtn = target.closest('[data-clear-filter]');
      if (chipBtn) {
        var kind = chipBtn.getAttribute('data-clear-filter');
        if (kind === 'track') {
          applyTrackChange('ALL');
        } else {
          if (kind === 'semester') _uiState.semester = 'ALL';
          if (kind === 'source') _uiState.source = 'ALL';
          if (kind === 'status') _uiState.status = 'ALL';
          updateInPlace();
        }
        return;
      }

      // Reset All Filters
      if (target.closest('#rc-slicer-reset-all')) {
        _uiState.semester = 'ALL';
        _uiState.source = 'ALL';
        _uiState.status = 'ALL';
        var stNow = readState(storeArg);
        if (normalizeTrackCode(stNow.globalTrackFilter) !== 'ALL') {
          applyTrackChange('ALL');
        } else {
          updateInPlace();
        }
        return;
      }

      // Profile Greeting Toggle (expandable metadata strip below h1)
      var profBtn = target.closest('#rc-dash-profile-toggle');
      if (profBtn) {
        _uiState.profileOpen = !_uiState.profileOpen;
        profBtn.setAttribute('aria-expanded', _uiState.profileOpen ? 'true' : 'false');
        var profPanel = rootEl.querySelector('#rc-dash-profile-collapse');
        if (profPanel) profPanel.classList.toggle('is-open', _uiState.profileOpen);
        return;
      }

      // Bento Card Title Toggle (expandable chart/deck description & quick nav)
      var insToggle = target.closest('[data-card-insight-toggle]');
      if (insToggle) {
        var cKey = insToggle.getAttribute('data-card-insight-toggle');
        var nextOpen = !(_uiState.openInsights && _uiState.openInsights[cKey]);
        _uiState.openInsights[cKey] = nextOpen;
        insToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        var insPanel = rootEl.querySelector('[data-card-insight-panel="' + cKey + '"]');
        if (insPanel) insPanel.classList.toggle('is-open', nextOpen);
        return;
      }

      // Hero KPI Card Jump Button (inside expanded KPI detail drawer)
      var kpiJump = target.closest('[data-kpi-jump]');
      if (kpiJump) {
        ev.stopPropagation();
        var jAct = kpiJump.getAttribute('data-kpi-jump');
        if (jAct === 'assets') {
          var b5 = rootEl.querySelector('#rc-card-bi05');
          if (b5 && typeof b5.scrollIntoView === 'function') b5.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (jAct === 'gantt') {
          navigateTo('gantt');
        } else if (jAct === 'audit') {
          _uiState.zoneETab = 'audit';
          rootEl.querySelectorAll('[data-zonee-tab]').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-zonee-tab') === 'audit');
          });
          var segZ = rootEl.querySelector('#rc-zonee-tab-seg');
          if (segZ && typeof ui.initSegmentedControl === 'function') ui.initSegmentedControl(segZ);
          updateInPlace();
          var cardZ = rootEl.querySelector('#rc-card-zonee-bottom');
          if (cardZ && typeof cardZ.scrollIntoView === 'function') cardZ.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (jAct === 'recruitment-comp') {
          navigateTo('recruitment', { tab: 'compensation' });
        }
        return;
      }

      // Hero KPI Card Clicks -> Tap to expand/collapse detailed description
      var kpiCard = target.closest('[data-kpi-action]');
      if (kpiCard) {
        var act = kpiCard.getAttribute('data-kpi-action');
        _uiState.expandedKpi = _uiState.expandedKpi === act ? null : act;
        rootEl.querySelectorAll('[data-kpi-action]').forEach(function (c) {
          var isExp = c.getAttribute('data-kpi-action') === _uiState.expandedKpi;
          c.classList.toggle('is-expanded', isExp);
          c.setAttribute('aria-expanded', isExp ? 'true' : 'false');
        });
        return;
      }

      // Mini Status Pills
      var miniNav = target.closest('[data-mini-nav]');
      if (miniNav) {
        navigateTo(miniNav.getAttribute('data-mini-nav'));
        return;
      }
      var miniScroll = target.closest('[data-mini-scroll]');
      if (miniScroll) {
        var elTgt = rootEl.querySelector(miniScroll.getAttribute('data-mini-scroll'));
        if (elTgt && typeof elTgt.scrollIntoView === 'function') elTgt.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      // BI-01 Metric & Sort
      var m01 = target.closest('[data-bi01-metric]');
      if (m01) {
        _uiState.bi01Metric = m01.getAttribute('data-bi01-metric') || 'year1';
        rootEl.querySelectorAll('[data-bi01-metric]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-bi01-metric') === _uiState.bi01Metric);
        });
        var seg01 = rootEl.querySelector('#rc-bi01-metric-seg');
        if (seg01 && typeof ui.initSegmentedControl === 'function') ui.initSegmentedControl(seg01);
        updateInPlace();
        return;
      }
      if (target.closest('#rc-bi01-sort-btn')) {
        _uiState.bi01Sort = _uiState.bi01Sort === 'desc' ? 'track' : 'desc';
        var sortBtn = rootEl.querySelector('#rc-bi01-sort-btn');
        if (sortBtn) sortBtn.textContent = _uiState.bi01Sort === 'desc' ? 'Tertinggi' : 'Per Jalur';
        updateInPlace();
        return;
      }

      // BI-03 Toggle Study Prep
      if (target.closest('#rc-bi03-prep-btn')) {
        _uiState.bi03ShowPrep = !_uiState.bi03ShowPrep;
        var prepBtn = rootEl.querySelector('#rc-bi03-prep-btn');
        if (prepBtn) {
          prepBtn.classList.toggle('apple-btn-primary', _uiState.bi03ShowPrep);
          prepBtn.classList.toggle('apple-btn-secondary', !_uiState.bi03ShowPrep);
        }
        updateInPlace();
        return;
      }

      // BI-06 Category Segmented
      var c06 = target.closest('[data-bi06-cat]');
      if (c06) {
        _uiState.bi06Category = c06.getAttribute('data-bi06-cat') || 'ALL';
        rootEl.querySelectorAll('[data-bi06-cat]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-bi06-cat') === _uiState.bi06Category);
        });
        var seg06 = rootEl.querySelector('#rc-bi06-cat-seg');
        if (seg06 && typeof ui.initSegmentedControl === 'function') ui.initSegmentedControl(seg06);
        updateInPlace();
        return;
      }

      // BI-08 Metric Segmented
      var m08 = target.closest('[data-bi08-metric]');
      if (m08) {
        _uiState.bi08Metric = m08.getAttribute('data-bi08-metric') || 'all';
        rootEl.querySelectorAll('[data-bi08-metric]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-bi08-metric') === _uiState.bi08Metric);
        });
        var seg08 = rootEl.querySelector('#rc-bi08-metric-seg');
        if (seg08 && typeof ui.initSegmentedControl === 'function') ui.initSegmentedControl(seg08);
        updateInPlace();
        return;
      }

      // Up Next Anchor Switch
      var ancBtn = target.closest('[data-upnext-anchor]');
      if (ancBtn) {
        _uiState.upNextAnchor = ancBtn.getAttribute('data-upnext-anchor') || 'today';
        rootEl.querySelectorAll('[data-upnext-anchor]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-upnext-anchor') === _uiState.upNextAnchor);
        });
        var segAnc = rootEl.querySelector('#rc-upnext-anchor-seg');
        if (segAnc && typeof ui.initSegmentedControl === 'function') ui.initSegmentedControl(segAnc);
        updateInPlace();
        return;
      }

      // Up Next Checkbox Toggle -> store.toggleUpNext(id)
      var chkBtn = target.closest('[data-upnext-toggle]');
      if (chkBtn) {
        ev.stopPropagation();
        var evId = chkBtn.getAttribute('data-upnext-toggle');
        var preGen = _renderGen;
        if (store && typeof store.toggleUpNext === 'function') {
          store.toggleUpNext(evId);
        }
        if (_renderGen === preGen) updateInPlace();
        return;
      }

      // Up Next + Timebox -> store.addTimeboxBlock(...)
      var tbBtn = target.closest('[data-upnext-timebox]');
      if (tbBtn) {
        ev.stopPropagation();
        var targetEvId = tbBtn.getAttribute('data-upnext-timebox');
        var calList = Array.isArray(data.calendarEvents) ? data.calendarEvents : [];
        var evObj = null;
        for (var ci = 0; ci < calList.length; ci++) {
          if (calList[ci].id === targetEvId) { evObj = calList[ci]; break; }
        }
        if (evObj && store && typeof store.addTimeboxBlock === 'function') {
          store.addTimeboxBlock({
            date: evObj.date || getLocalTodayISO(),
            startHour: 9,
            durationMin: 90,
            title: evObj.title || evObj.program || 'Agenda Karier',
            category: evObj.category || 'Beasiswa',
            notes: evObj.deliverable || evObj.detail || '',
            linkedEventId: evObj.id
          });
          if (typeof ui.showToast === 'function') {
            ui.showToast('Ditambahkan ke Timebox: ' + (evObj.title || evObj.id), 'success');
          }
        }
        return;
      }

      // Up Next Body -> Open Inspector
      var upOpen = target.closest('[data-upnext-open]');
      if (upOpen) {
        var uid = upOpen.getAttribute('data-upnext-open');
        var cList = Array.isArray(data.calendarEvents) ? data.calendarEvents : [];
        var foundEv = null;
        for (var j = 0; j < cList.length; j++) {
          if (cList[j].id === uid) { foundEv = cList[j]; break; }
        }
        if (foundEv && foundEv.linkedEntity && foundEv.linkedEntity.id) {
          openEntity(foundEv.linkedEntity.type, foundEv.linkedEntity.id, foundEv);
        } else {
          openEntity('calendar', uid, foundEv);
        }
        return;
      }

      // Zone E Bottom 2-Tab Segmented Control
      var zeTab = target.closest('[data-zonee-tab]');
      if (zeTab) {
        _uiState.zoneETab = zeTab.getAttribute('data-zonee-tab') || 'scholarships';
        rootEl.querySelectorAll('[data-zonee-tab]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-zonee-tab') === _uiState.zoneETab);
        });
        var segZe = rootEl.querySelector('#rc-zonee-tab-seg');
        if (segZe && typeof ui.initSegmentedControl === 'function') ui.initSegmentedControl(segZe);
        updateInPlace();
        return;
      }

      // Audit Sub-Tab
      var audSub = target.closest('[data-audit-sub]');
      if (audSub) {
        _uiState.auditSubTab = audSub.getAttribute('data-audit-sub') || 'all';
        updateInPlace();
        return;
      }

      // Scholarship Table Row -> Inspector
      var schRow = target.closest('[data-sch-inspect]');
      if (schRow) {
        openEntity('scholarship', schRow.getAttribute('data-sch-inspect'));
        return;
      }

      // Audit Row -> Inspector
      var audRow = target.closest('[data-audit-inspect]');
      if (audRow) {
        var audId = audRow.getAttribute('data-audit-inspect');
        var aLog = data.auditLog || {};
        var allAud = [].concat(aLog.duplications || [], aLog.scheduleConflicts || [], aLog.excludedItems || []);
        for (var ai = 0; ai < allAud.length; ai++) {
          if (allAud[ai].id === audId) {
            openAuditInspector(allAud[ai]);
            break;
          }
        }
        return;
      }

      // Card Footer Insight Links
      var navLink = target.closest('[data-nav-view]');
      if (navLink) {
        navigateTo(navLink.getAttribute('data-nav-view'));
      }
    };

    var onRootChange = function (ev) {
      var tgt = ev.target;
      if (!tgt) return;
      if (tgt.id === 'rc-slicer-semester') {
        _uiState.semester = tgt.value || 'ALL';
        updateInPlace();
      } else if (tgt.id === 'rc-slicer-source') {
        _uiState.source = tgt.value || 'ALL';
        updateInPlace();
      } else if (tgt.id === 'rc-slicer-status') {
        _uiState.status = tgt.value || 'ALL';
        updateInPlace();
      }
    };

    var onRootKeydown = function (ev) {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target && ev.target.closest) {
        var kpi = ev.target.closest('[data-kpi-action]');
        if (kpi) {
          ev.preventDefault();
          kpi.click();
        }
      }
    };

    // Keyboard shortcuts (1-4 tracks, 0 reset, D theme toggle)
    var onDocKeydown = function (ev) {
      if (doc && doc.documentElement && doc.documentElement.classList.contains('rc-auth-locked')) return;
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      var activeTag = doc && doc.activeElement ? doc.activeElement.tagName : '';
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(activeTag)) return;
      var k = String(ev.key || '').toUpperCase();
      if (k === '1' || k === '2' || k === '3' || k === '4') {
        applyTrackChange('TRACK_' + k);
      } else if (k === '0') {
        applyTrackChange('ALL');
      } else if (k === 'D' && store && typeof store.toggleTheme === 'function') {
        store.toggleTheme();
      }
    };

    var resizeTimer = null;
    var onResize = function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (myGen !== _renderGen) return;
        initAllSegmented(rootEl);
        if (!isChartJsAvailable()) {
          var st = readState(storeArg);
          RC_CHARTS.updateAll(computeAnalytics(data, st, getCurrentFilters(st)), st.theme || 'light');
        }
      }, 120);
    };

    if (typeof global.ResizeObserver === 'function') {
      try {
        _resizeObserver = new global.ResizeObserver(onResize);
        _resizeObserver.observe(rootEl);
      } catch (_) {}
    }
    if (typeof global.addEventListener === 'function') {
      global.addEventListener('resize', onResize);
    }
    if (doc && typeof doc.addEventListener === 'function') {
      doc.addEventListener('keydown', onDocKeydown);
    }

    rootEl.addEventListener('click', onRootClick);
    rootEl.addEventListener('change', onRootChange);
    rootEl.addEventListener('keydown', onRootKeydown);

    _activeBindings = {
      rootEl: rootEl,
      onRootClick: onRootClick,
      onRootChange: onRootChange,
      onRootKeydown: onRootKeydown,
      onDocKeydown: onDocKeydown,
      onResize: onResize
    };

    return function cleanupDashboard() {
      if (_renderGen === myGen) _renderGen++;
      cancelActiveAnimations();
      RC_CHARTS.destroyAll();
      if (resizeTimer) {
        clearTimeout(resizeTimer);
        resizeTimer = null;
      }
      if (_resizeObserver) {
        try { _resizeObserver.disconnect(); } catch (_) {}
        _resizeObserver = null;
      }
      if (_activeBindings) {
        try {
          _activeBindings.rootEl.removeEventListener('click', _activeBindings.onRootClick);
          _activeBindings.rootEl.removeEventListener('change', _activeBindings.onRootChange);
          _activeBindings.rootEl.removeEventListener('keydown', _activeBindings.onRootKeydown);
        } catch (_) {}
        if (doc && typeof doc.removeEventListener === 'function') {
          try { doc.removeEventListener('keydown', _activeBindings.onDocKeydown); } catch (_) {}
        }
        if (typeof global.removeEventListener === 'function') {
          try { global.removeEventListener('resize', _activeBindings.onResize); } catch (_) {}
        }
        _activeBindings = null;
      }
      _lastDashboardCtx = null;
      hideGlassTooltip();
    };
  }

  global.RC_VIEWS = global.RC_VIEWS || {};
  global.RC_VIEWS.dashboard = renderDashboard;
})(typeof window !== 'undefined' ? window : globalThis);
