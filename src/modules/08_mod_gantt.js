/* ============================================================================
   RESTU COMPASS · Module 08: Interactive Gantt Chart & 9-Phase Roadmap
   Deliverable: fragments/08_mod_gantt.js
   Apple Timeline Aesthetic (macOS Sequoia / iOS 18) · Zero External Deps
   ============================================================================ */
(function (global) {
  'use strict';

  var doc = global.document;

  /* --------------------------------------------------------------------------
     1. Canonical Module State & Configuration
     -------------------------------------------------------------------------- */
  var _ganttState = {
    viewMode: 'matrix',          // 'matrix' | 'trajectory' | 'critical'
    zoom: 'comfortable',         // 'compact' (46px) | 'comfortable' (64px) | 'expanded' (84px)
    showDeps: true,              // SVG Bezier dependency arrows toggle
    criticalOnly: false,         // Spotlight critical milestones & dim non-critical rows
    horizon: '21',               // '21' (Tab 5: J-F 27..M-J 30) | '24' (Full 2027..2030)
    activeSwimlane: 'ALL',       // 'ALL' | 'competitions' | 'certifications' | 'scholarships' | 'milestones'
    collapsedSwimlanes: {},      // { [swimlaneKey]: boolean }
    yearFilter: 'ALL',           // 'ALL' | '2027' | '2028' | '2029' | '2030'
    search: '',
    activePhaseLegend: null,     // null | 'P' | 'L' | 'S' | 'U' | 'F' | 'B' | 'M' | 'R'
    trajMetric: 'ALL',           // 'ALL' | 'ipk' | 'skd' | 'toefl' | 'riset' | 'shl' | 'org'
    selectedPhaseIdx: 7,         // Default spotlight: Fase 8 (Sem 8 / Lulus)
    highlightedGanttId: null,
    activeDepId: null
  };

  // Backward-compatible property aliases on _ganttState
  Object.defineProperty(_ganttState, 'mode', {
    enumerable: true,
    get: function () { return _ganttState.viewMode; },
    set: function (v) {
      if (v === 'timeline') v = 'matrix';
      if (v === 'matrix' || v === 'trajectory' || v === 'critical') {
        _ganttState.viewMode = v;
      }
    }
  });

  Object.defineProperty(_ganttState, 'catFilter', {
    enumerable: true,
    get: function () { return _ganttState.activeSwimlane; },
    set: function (v) { _ganttState.activeSwimlane = v || 'ALL'; }
  });

  var ZOOM_WIDTHS = {
    compact: 46,
    comfortable: 64,
    expanded: 84
  };

  var SWIMLANE_DEFS = [
    {
      key: 'competitions',
      chipLabel: 'Lomba',
      filterLabel: 'Lomba',
      label: '1. Lomba Sinergi Aktif',
      subtitle: 'Kompetisi Riset, Bisnis, Pasar Modal & Akuntansi (Tanpa Cap)',
      dataKey: 'competitions',
      accent: 'var(--apple-orange)'
    },
    {
      key: 'certifications',
      chipLabel: 'Sertifikasi',
      filterLabel: 'Sertif',
      label: '2. Sertifikasi Strategis Aktif',
      subtitle: 'Terminal Finansial, Data Analytics, Pajak & Lisensi Pasar Modal',
      dataKey: 'certifications',
      accent: 'var(--apple-blue)'
    },
    {
      key: 'scholarships',
      chipLabel: 'Beasiswa & Bahasa',
      filterLabel: 'Beasiswa',
      label: '3. Beasiswa Prioritas & Uji Bahasa',
      subtitle: 'Uji Kompetensi Bahasa Resmi, Beasiswa Eksternal & Hibah Riset',
      dataKey: 'scholarships',
      accent: 'var(--apple-pink)'
    },
    {
      key: 'milestones',
      chipLabel: 'Magang & Rekrutmen',
      filterLabel: 'Karir',
      label: '4. Magang Profesi, Skripsi & Rekrutmen Final',
      subtitle: 'Konversi KEC 2026, MBKM, Skripsi Cum Laude & Seleksi 2030–2031',
      dataKey: 'careerMilestones',
      accent: 'var(--accent-primary)'
    }
  ];

  var PHASE_ORDER = ['P', 'L', 'S', 'U', 'F', 'B', 'M', 'R'];

  var TRACK_DOTS = {
    TRACK_1: { color: '#0A84FF', label: 'Jalur 1: CPNS Fiskal & Audit' },
    TRACK_2: { color: '#5856D6', label: 'Jalur 2: Otoritas KSSK' },
    TRACK_3: { color: '#0284C7', label: 'Jalur 3: ODP Perbankan BUMN' },
    TRACK_4: { color: '#38BDF8', label: 'Jalur 4: SWF Danantara, IDX & AM' }
  };

  var DEP_COLORS = {
    'DEP-01': '#0A84FF',
    'DEP-02': '#6366F1',
    'DEP-03': '#0284C7',
    'DEP-04': '#38BDF8',
    'DEP-05': '#1D4ED8',
    'DEP-06': '#5856D6'
  };

  var TRAJ_METRICS = [
    {
      key: 'ipk',
      field: 'targetIPK',
      label: 'IPK Kumulatif',
      short: 'IPK',
      min: 3.76,
      max: 3.90,
      color: '#007AFF',
      format: function (v) { return Number(v).toFixed(2).replace('.', ','); }
    },
    {
      key: 'skd',
      field: 'targetSKD',
      label: 'Tryout SKD CAT',
      short: 'SKD',
      min: 300,
      max: 480,
      color: '#5856D6',
      format: function (v) { return String(Math.round(Number(v))); }
    },
    {
      key: 'toefl',
      field: 'targetTOEFL',
      label: 'TOEFL ITP',
      short: 'TOEFL',
      min: 485,
      max: 610,
      color: '#007AFF',
      format: function (v) { return String(Math.round(Number(v))); }
    },
    {
      key: 'riset',
      field: 'targetRiset',
      label: 'Portofolio Riset',
      short: 'Riset',
      min: 0,
      max: 24,
      color: '#FF9500',
      format: function (v) { return String(Math.round(Number(v))) + '+'; }
    },
    {
      key: 'shl',
      field: 'targetSHL',
      label: 'SHL / Psikotes',
      short: 'SHL',
      min: 50,
      max: 95,
      color: '#30B0C7',
      format: function (v) { return String(Math.round(Number(v))) + '%'; }
    },
    {
      key: 'org',
      field: 'orgHours',
      label: 'Beban Organisasi',
      short: 'Org/Mgg',
      min: 0,
      max: 14,
      color: '#AF52DE',
      format: function (v) { return String(Math.round(Number(v))) + ' j'; }
    }
  ];

  // Runtime cleanup refs
  var _activeResizeObserver = null;
  var _activeScrollTarget = null;
  var _activeScrollHandler = null;
  var _lastRenderCtx = null;

  /* --------------------------------------------------------------------------
     2. Shared UI / Store Safe Adapters
     -------------------------------------------------------------------------- */
  function escapeHtml(s) {
    if (global.RC_UI && typeof global.RC_UI.escapeHtml === 'function') {
      return global.RC_UI.escapeHtml(s);
    }
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function icon(name) {
    return (global.RC_ICONS && global.RC_ICONS[name]) ? global.RC_ICONS[name] : '';
  }

  function readStoreState(store) {
    if (store && typeof store.getState === 'function') return store.getState() || {};
    if (global.RC_STORE && typeof global.RC_STORE.getState === 'function') return global.RC_STORE.getState() || {};
    if (store && typeof store === 'object') return store;
    return { theme: 'light', globalTrackFilter: 'ALL', itemStatuses: {} };
  }

  function matchesGlobalTrack(tracks, filterTrack) {
    if (!filterTrack || filterTrack === 'ALL') return true;
    if (global.RC_UI && typeof global.RC_UI.matchesGlobalTrack === 'function') {
      return global.RC_UI.matchesGlobalTrack(tracks, filterTrack);
    }
    if (!Array.isArray(tracks)) return false;
    return tracks.indexOf(filterTrack) !== -1;
  }

  function trackLabel(code) {
    if (global.RC_UI && typeof global.RC_UI.trackLabel === 'function') {
      return global.RC_UI.trackLabel(code);
    }
    return String(code || 'Semua Jalur');
  }

  function openInspector(type, id, payload) {
    if (global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
      global.RC_INSPECTOR.open(type, id, payload);
    }
  }

  function showToast(msg, type) {
    if (global.RC_UI && typeof global.RC_UI.showToast === 'function') {
      global.RC_UI.showToast(msg, type);
    }
  }

  function getColWidthPx() {
    return ZOOM_WIDTHS[_ganttState.zoom] || 64;
  }

  function getRowStatus(row, itemStatuses) {
    if (!itemStatuses || !row) return 'planned';
    if (row.entityId && itemStatuses[row.entityId]) return itemStatuses[row.entityId];
    if (row.id && itemStatuses[row.id]) return itemStatuses[row.id];
    return 'planned';
  }

  function getStatusMeta(status) {
    var s = String(status || 'planned');
    if (s === 'completed') return { key: 'completed', label: 'Completed', pill: 'pill-green' };
    if (s === 'in_progress') return { key: 'in_progress', label: 'In Progress', pill: 'pill-blue' };
    if (s === 'archived') return { key: 'archived', label: 'Archived', pill: '' };
    return { key: 'planned', label: 'Planned', pill: '' };
  }

  /* --------------------------------------------------------------------------
     3. Idempotent Scoped Stylesheet (#rc-style-gantt) · Light & Dark Mode
     -------------------------------------------------------------------------- */
  function ensureGanttStyles() {
    if (!doc || !doc.head) return;
    if (doc.getElementById('rc-style-gantt')) return;

    /* Style block extracted to src/styles/mod_gantt.css (strict CSP style-src self) */
  }

  /* --------------------------------------------------------------------------
     4. Floating Frosted-Glass Phase Tooltip
     -------------------------------------------------------------------------- */
  function getOrCreateTooltipEl() {
    if (!doc || !doc.body) return null;
    var el = doc.getElementById('rc-chart-tooltip');
    if (!el) {
      el = doc.createElement('div');
      el.id = 'rc-chart-tooltip';
      el.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(el);
    }
    return el;
  }

  function showPhaseTooltip(pillEl, legendMap) {
    var tip = getOrCreateTooltipEl();
    if (!tip || !pillEl) return;
    var name = pillEl.getAttribute('data-tip-name') || '';
    var colLabel = pillEl.getAttribute('data-tip-col') || '';
    var colMonths = pillEl.getAttribute('data-tip-months') || '';
    var colSem = pillEl.getAttribute('data-tip-sem') || '';
    var phaseCode = pillEl.getAttribute('data-phase') || '';
    var statusLabel = pillEl.getAttribute('data-tip-status') || 'Planned';
    var meaning = (legendMap && legendMap[phaseCode]) ? legendMap[phaseCode] : phaseCode;

    RC_SAFE_DOM.setSafeHtml(tip, [
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;">',
      '  <span class="rc-phase-pill phase-' + escapeHtml(phaseCode) + '" style="width:auto;min-width:26px;padding:0 7px;">' + escapeHtml(phaseCode) + '</span>',
      '  <span class="type-footnote tabular-nums" style="color:var(--label-secondary);">' + escapeHtml(colLabel + ' • ' + colMonths) + '</span>',
      '</div>',
      '<div style="font-size:12.5px;font-weight:700;color:var(--label-primary);line-height:1.35;margin-bottom:4px;">' + escapeHtml(name) + '</div>',
      '<div style="font-size:11.5px;color:var(--label-secondary);">Fase: <strong style="color:var(--label-primary);">' + escapeHtml(meaning) + '</strong></div>',
      '<div style="font-size:11px;color:var(--label-secondary);margin-top:2px;">' + escapeHtml(colSem) + ' • Status: <strong style="color:var(--accent-primary);">' + escapeHtml(statusLabel) + '</strong></div>'
    ].join(''));

    var rect = pillEl.getBoundingClientRect ? pillEl.getBoundingClientRect() : null;
    if (rect && (rect.width > 0 || rect.top > 0 || rect.left > 0)) {
      var left = Math.min(Math.max(12, rect.left + rect.width / 2 - 125), (global.innerWidth || 1200) - 325);
      var top = rect.top > 130 ? (rect.top - 108) : (rect.bottom + 8);
      tip.style.left = Math.round(left) + 'px';
      tip.style.top = Math.round(Math.max(10, top)) + 'px';
    }
    tip.classList.add('visible');
  }

  function hidePhaseTooltip() {
    if (!doc) return;
    var tip = doc.getElementById('rc-chart-tooltip');
    if (tip) tip.classList.remove('visible');
  }

  /* --------------------------------------------------------------------------
     5. Data Computation, Horizon (21 vs 24) & Heatmap Density Engine
     -------------------------------------------------------------------------- */
  function resolveAnchorColKey(cols) {
    if (!Array.isArray(cols) || cols.length === 0) return null;
    var now = new Date();
    var yr = now.getFullYear();
    var mo = now.getMonth() + 1;
    if (yr < 2027) {
      return cols[0].key; // J-F 27 Sem 2 Anchor
    }
    var pair = mo <= 2 ? 'J-F' : (mo <= 4 ? 'M-A' : (mo <= 6 ? 'M-J' : (mo <= 8 ? 'J-A' : (mo <= 10 ? 'S-O' : 'N-D'))));
    var target = pair + ' ' + String(yr).slice(-2);
    for (var i = 0; i < cols.length; i++) {
      if (cols[i].key === target) return target;
    }
    return cols[0].key;
  }

  function getGanttContext(store) {
    var data = global.RC_DATA || {};
    var gantt = data.gantt || {};
    var allColumns = Array.isArray(gantt.columns) ? gantt.columns : [];
    var legend = gantt.legend || {};
    var dependencies = Array.isArray(gantt.dependencies) ? gantt.dependencies : [];
    var phases9 = Array.isArray(gantt.phases9) ? gantt.phases9 : [];
    var semesterDist = Array.isArray(data.semesterDistribution) ? data.semesterDistribution : [];

    var st = readStoreState(store);
    var itemStatuses = st.itemStatuses || {};
    var globalTrack = st.globalTrackFilter || 'ALL';

    // Horizon slicing: 21 Tab 5 columns (J-F 27 .. M-J 30) default vs 24 Full columns
    var horizonColumns = _ganttState.horizon === '24'
      ? allColumns.slice()
      : allColumns.slice(0, 21);

    var visibleColumns = _ganttState.yearFilter === 'ALL'
      ? horizonColumns
      : horizonColumns.filter(function (c) { return String(c.year) === String(_ganttState.yearFilter); });

    var visibleColMap = {};
    visibleColumns.forEach(function (c) { visibleColMap[c.key] = true; });

    var anchorColKey = resolveAnchorColKey(visibleColumns);

    var groups = SWIMLANE_DEFS.map(function (def) {
      var list = Array.isArray(gantt[def.dataKey]) ? gantt[def.dataKey] : [];
      var trackFilteredList = list.filter(function (r) { return r && matchesGlobalTrack(r.tracks, globalTrack); });
      return {
        key: def.key,
        chipLabel: def.chipLabel,
        filterLabel: def.filterLabel || def.chipLabel,
        label: def.label,
        subtitle: def.subtitle,
        accent: def.accent,
        totalCount: list.length,
        trackCount: trackFilteredList.length,
        rows: list
      };
    });

    var allRows = [];
    var rowById = {};
    groups.forEach(function (g) {
      g.rows.forEach(function (r) {
        allRows.push(r);
        if (r && r.id) rowById[r.id] = r;
      });
    });

    var searchTokens = String(_ganttState.search || '').trim().toLowerCase().split(/\s+/).filter(Boolean);

    function rowMatches(row, groupKey) {
      if (!row) return false;
      if (_ganttState.activeSwimlane !== 'ALL' && _ganttState.activeSwimlane !== groupKey) return false;
      if (!matchesGlobalTrack(row.tracks, globalTrack)) return false;

      var phases = row.phases || {};
      if (_ganttState.yearFilter !== 'ALL') {
        var hasColInYear = false;
        Object.keys(phases).forEach(function (k) {
          if (visibleColMap[k]) hasColInYear = true;
        });
        if (!hasColInYear) return false;
      }

      if (_ganttState.activePhaseLegend) {
        var hasCode = false;
        Object.keys(phases).forEach(function (k) {
          if ((_ganttState.yearFilter === 'ALL' || visibleColMap[k]) && phases[k] === _ganttState.activePhaseLegend) {
            hasCode = true;
          }
        });
        if (!hasCode) return false;
      }

      if (searchTokens.length > 0) {
        var hay = [
          row.id,
          row.entityId,
          row.name,
          row.semester,
          row.careerPath,
          row.source,
          (row.tracks || []).join(' ')
        ].join(' ').toLowerCase();
        for (var i = 0; i < searchTokens.length; i++) {
          if (hay.indexOf(searchTokens[i]) === -1) return false;
        }
      }
      return true;
    }

    var filteredGroups = groups.map(function (g) {
      var matched = g.rows.filter(function (r) { return rowMatches(r, g.key); });
      var colCounts = {};
      var maxColCount = 0;
      var totalBlocks = 0;

      visibleColumns.forEach(function (col) {
        var cnt = 0;
        matched.forEach(function (row) {
          if (row.phases && row.phases[col.key]) cnt += 1;
        });
        colCounts[col.key] = cnt;
        if (cnt > maxColCount) maxColCount = cnt;
        totalBlocks += cnt;
      });

      return {
        key: g.key,
        chipLabel: g.chipLabel,
        filterLabel: g.filterLabel || g.chipLabel,
        label: g.label,
        subtitle: g.subtitle,
        accent: g.accent,
        totalCount: g.totalCount,
        trackCount: g.trackCount,
        rows: matched,
        colCounts: colCounts,
        maxColCount: maxColCount,
        totalBlocks: totalBlocks
      };
    });

    var filteredTotal = filteredGroups.reduce(function (acc, g) { return acc + g.rows.length; }, 0);
    var trackMatchedTotal = groups.reduce(function (acc, g) { return acc + g.trackCount; }, 0);

    var grandColCounts = {};
    var grandMaxColCount = 0;
    visibleColumns.forEach(function (col) {
      var sum = 0;
      filteredGroups.forEach(function (g) {
        sum += (g.colCounts[col.key] || 0);
      });
      grandColCounts[col.key] = sum;
      if (sum > grandMaxColCount) grandMaxColCount = sum;
    });

    var phaseCounts = {};
    PHASE_ORDER.forEach(function (p) { phaseCounts[p] = 0; });
    var populatedCellsTotal = 0;
    filteredGroups.forEach(function (g) {
      g.rows.forEach(function (row) {
        var ph = row.phases || {};
        visibleColumns.forEach(function (col) {
          var code = ph[col.key];
          if (code) {
            populatedCellsTotal += 1;
            phaseCounts[code] = (phaseCounts[code] || 0) + 1;
          }
        });
      });
    });

    var criticalRows = allRows.filter(function (r) { return Boolean(r && r.isCritical); });
    var criticalCompleted = 0;
    var ganttCompleted = 0;
    var ganttInProgress = 0;
    allRows.forEach(function (r) {
      var stVal = getRowStatus(r, itemStatuses);
      if (stVal === 'completed') {
        ganttCompleted += 1;
        if (r.isCritical) criticalCompleted += 1;
      } else if (stVal === 'in_progress') {
        ganttInProgress += 1;
      }
    });

    return {
      data: data,
      allColumns: allColumns,
      horizonColumns: horizonColumns,
      visibleColumns: visibleColumns,
      anchorColKey: anchorColKey,
      legend: legend,
      dependencies: dependencies,
      phases9: phases9,
      semesterDist: semesterDist,
      groups: groups,
      filteredGroups: filteredGroups,
      allRows: allRows,
      rowById: rowById,
      criticalRows: criticalRows,
      criticalCompleted: criticalCompleted,
      filteredTotal: filteredTotal,
      trackMatchedTotal: trackMatchedTotal,
      grandColCounts: grandColCounts,
      grandMaxColCount: grandMaxColCount,
      populatedCellsTotal: populatedCellsTotal,
      phaseCounts: phaseCounts,
      itemStatuses: itemStatuses,
      globalTrack: globalTrack,
      ganttCompleted: ganttCompleted,
      ganttInProgress: ganttInProgress
    };
  }

  /* --------------------------------------------------------------------------
     6. Page Header, KPI Cards & Top Sticky Glass Control Bar
     -------------------------------------------------------------------------- */
  function renderHeaderAndKpis(ctx) {
    var totalAll = ctx.allRows.length || 41;
    var compCount = ctx.groups[0] ? ctx.groups[0].totalCount : 17;
    var certCount = ctx.groups[1] ? ctx.groups[1].totalCount : 12;
    var schCount = ctx.groups[2] ? ctx.groups[2].totalCount : 8;
    var milCount = ctx.groups[3] ? ctx.groups[3].totalCount : 4;

    var trackNotice = ctx.globalTrack && ctx.globalTrack !== 'ALL'
      ? '<span class="apple-pill pill-green" style="font-size:11px;padding:2px 8px;">' + escapeHtml(trackLabel(ctx.globalTrack)) + '</span>'
      : '';

    var filteredNote = ctx.filteredTotal !== totalAll
      ? '<span class="rc-gantt-stat-note is-filtered" id="rc-gantt-filtered-pill">' + ctx.filteredTotal + ' tampil</span>'
      : '<span class="rc-gantt-stat-note" id="rc-gantt-filtered-pill">41 / 41 Aktif</span>';

    var horizonLabel = _ganttState.horizon === '24' ? '24 Blok (2027–2030)' : '21 Blok (Sem 2–8)';

    return [
      '<header class="rc-gantt-header">',
      '  <div>',
      '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
      '      <h1 class="type-title-2" style="margin:0;">Gantt &amp; 9-Phase Roadmap</h1>',
      '    </div>',
      '  </div>',
      '  <div class="rc-gantt-header-meta">',
      '    <span class="rc-gantt-anchor-tag"><span class="rc-gantt-anchor-dot" aria-hidden="true"></span>Anchor: ' + escapeHtml(ctx.anchorColKey || 'J-F 27') + '</span>',
      '    <span aria-hidden="true">&middot;</span>',
      '    <span>' + ctx.ganttCompleted + ' / ' + totalAll + ' Selesai</span>',
      '  </div>',
      '</header>',
      '<section class="rc-gantt-stat-row" aria-label="Ringkasan Metrik Gantt Roadmap">',
      '  <div class="rc-gantt-stat-tile">',
      '    <div class="rc-gantt-stat-top">',
      '      <span class="rc-gantt-stat-label">Program Aktif</span>',
      '      ' + filteredNote,
      '    </div>',
      '    <div class="rc-gantt-stat-val">' + totalAll + '</div>',
      '  </div>',
      '  <div class="rc-gantt-stat-tile">',
      '    <div class="rc-gantt-stat-top">',
      '      <span class="rc-gantt-stat-label">Grid Horizon</span>',
      '      <span class="rc-gantt-stat-note" style="color:var(--label-secondary);">' + ctx.visibleColumns.length + ' / ' + ctx.horizonColumns.length + ' Blok</span>',
      '    </div>',
      '    <div class="rc-gantt-stat-val">' + ctx.horizonColumns.length + ' <span>Blok</span></div>',
      '  </div>',
      '  <div class="rc-gantt-stat-tile">',
      '    <div class="rc-gantt-stat-top">',
      '      <span class="rc-gantt-stat-label">Critical Path</span>',
      '      <span class="rc-gantt-stat-note" style="color:var(--apple-orange);">' + ctx.criticalRows.length + ' Milestone</span>',
      '    </div>',
      '    <div class="rc-gantt-stat-val">' + (ctx.dependencies.length || 6) + ' <span>Rantai</span></div>',
      '  </div>',
      '  <div class="rc-gantt-stat-tile">',
      '    <div class="rc-gantt-stat-top">',
      '      <span class="rc-gantt-stat-label">Eksekusi</span>',
      '      <span class="rc-gantt-stat-note">' + ctx.criticalCompleted + ' / ' + ctx.criticalRows.length + ' Kritis</span>',
      '    </div>',
      '    <div class="rc-gantt-stat-val">' + ctx.ganttCompleted + ' <span>/ ' + totalAll + '</span></div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  function renderStickyControlBar(ctx) {
    var modes = [
      { key: 'matrix', label: 'Matrix (' + (_ganttState.horizon === '24' ? '24' : '21') + ' Blok)' },
      { key: 'trajectory', label: '9-Phase Trajectory' },
      { key: 'critical', label: 'Critical Path' }
    ];

    var segHtml = [
      '<div class="rc-segmented" id="rc-gantt-mode-seg" role="tablist" aria-label="Mode Tampilan Gantt Roadmap">',
      '  <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      modes.map(function (m) {
        var active = _ganttState.viewMode === m.key;
        return '<button type="button" role="tab" class="rc-segmented-btn' + (active ? ' active' : '') + '" data-gantt-mode="' + m.key + '" aria-selected="' + (active ? 'true' : 'false') + '">' + escapeHtml(m.label) + '</button>';
      }).join(''),
      '</div>'
    ].join('');

    var isMatrix = _ganttState.viewMode === 'matrix';
    var isCritical = _ganttState.viewMode === 'critical';
    var clearSearchBtn = '<button type="button" class="rc-search-clear" id="rc-gantt-search-clear" aria-label="Bersihkan pencarian" style="' + (_ganttState.search ? '' : 'display:none;') + '">&times;</button>';
    var searchHtml = [
      '<div class="rc-gantt-search-wrap">',
      '  <span class="rc-search-icon">' + icon('search') + '</span>',
      '  <input type="text" id="rc-gantt-search" class="apple-input" placeholder="Cari program…" value="' + escapeHtml(_ganttState.search) + '" aria-label="Cari program Gantt" />',
      '  ' + clearSearchBtn,
      '</div>'
    ].join('');

    var actionsHtml = '';
    if (isMatrix) {
      var zoomOpts = [
        { key: 'compact', label: '46px Compact' },
        { key: 'comfortable', label: '64px Comfort' },
        { key: 'expanded', label: '84px Expanded' }
      ];

      actionsHtml = [
        '<div class="rc-gantt-control-group">',
        '  <button type="button" class="rc-gantt-toggle-chip' + (_ganttState.showDeps ? ' active' : '') + '" id="rc-gantt-deps-toggle" aria-pressed="' + (_ganttState.showDeps ? 'true' : 'false') + '" title="Tampilkan panah SVG Bezier 6 rantai ketergantungan">',
        '    <span class="rc-gantt-toggle-dot"></span>',
        '    <span>Deps</span>',
        '  </button>',
        '  <button type="button" class="rc-gantt-toggle-chip is-critical' + (_ganttState.criticalOnly ? ' active' : '') + '" id="rc-gantt-critical-btn" aria-pressed="' + (_ganttState.criticalOnly ? 'true' : 'false') + '" title="Sorot ' + ctx.criticalRows.length + ' milestone Critical Path &amp; redupkan non-kritis">',
        '    <span style="font-size:11px;line-height:1;">&#9733;</span>',
        '    <span>Critical</span>',
        '  </button>',
        '  <div class="rc-gantt-mini-seg" role="group" aria-label="Horizon Bi-Monthly">',
        '    <button type="button" class="rc-gantt-mini-btn tabular-nums' + (_ganttState.horizon === '21' ? ' active' : '') + '" data-gantt-horizon="21" aria-pressed="' + (_ganttState.horizon === '21' ? 'true' : 'false') + '" title="21 Blok Tab 5 (J-F 27 s.d. M-J 30)">21</button>',
        '    <button type="button" class="rc-gantt-mini-btn tabular-nums' + (_ganttState.horizon === '24' ? ' active' : '') + '" data-gantt-horizon="24" aria-pressed="' + (_ganttState.horizon === '24' ? 'true' : 'false') + '" title="24 Blok Full (2027 s.d. N-D 30)">24 Blok</button>',
        '  </div>',
        '  <select id="rc-gantt-zoom-select" class="rc-gantt-zoom-select" aria-label="Zoom Kolom Gantt">',
        zoomOpts.map(function (z) {
          var sel = _ganttState.zoom === z.key ? ' selected' : '';
          return '<option value="' + z.key + '"' + sel + '>' + escapeHtml(z.label) + '</option>';
        }).join(''),
        '  </select>',
        '  ' + searchHtml,
        '</div>'
      ].join('');
    } else if (isCritical) {
      actionsHtml = '<div class="rc-gantt-control-group">' + searchHtml + '</div>';
    } else {
      actionsHtml = '<span class="type-footnote tabular-nums" style="color:var(--label-secondary);">IPK 3,80 &rarr; 3,88 &bull; 9 Fase Strategis</span>';
    }

    var filterRowHtml = '';
    if (isMatrix || isCritical) {
      var trackActive = ctx.globalTrack && ctx.globalTrack !== 'ALL';
      var allChipCount = trackActive
        ? (ctx.trackMatchedTotal + '/' + ctx.allRows.length)
        : String(ctx.allRows.length);

      var swimlaneChips = [
        { key: 'ALL', label: 'Semua', countText: allChipCount }
      ].concat(ctx.groups.map(function (g) {
        return {
          key: g.key,
          label: g.filterLabel || g.chipLabel,
          countText: trackActive ? (g.trackCount + '/' + g.totalCount) : String(g.totalCount)
        };
      }));

      var yearOptions = [
        { key: 'ALL', label: '27–30', title: 'Semua Tahun (2027–2030)' },
        { key: '2027', label: '27', title: 'Fokus Tahun 2027' },
        { key: '2028', label: '28', title: 'Fokus Tahun 2028' },
        { key: '2029', label: '29', title: 'Fokus Tahun 2029' },
        { key: '2030', label: '30', title: 'Fokus Tahun 2030' }
      ];

      filterRowHtml = [
        '<div class="rc-gantt-control-row is-row-2">',
        '  <div class="rc-toolbar-chips" role="group" aria-label="Filter Swimlane">',
        swimlaneChips.map(function (c) {
          var active = _ganttState.activeSwimlane === c.key;
          return '<button type="button" class="rc-filter-chip' + (active ? ' active' : '') + '" data-gantt-swimlane="' + c.key + '" data-gantt-cat="' + c.key + '" aria-pressed="' + (active ? 'true' : 'false') + '">' +
            escapeHtml(c.label) + ' <span class="tabular-nums" style="opacity:0.75;">(' + escapeHtml(c.countText) + ')</span></button>';
        }).join(''),
        '  </div>',
        (isMatrix
          ? '  <div class="rc-gantt-year-links" role="group" aria-label="Lompat Tahun">' +
            '<span class="rc-gantt-year-label">Tahun:</span>' +
            yearOptions.map(function (y) {
              var active = _ganttState.yearFilter === y.key;
              return '<button type="button" class="rc-gantt-year-link' + (active ? ' active' : '') + '" data-gantt-year="' + y.key + '" aria-pressed="' + (active ? 'true' : 'false') + '" title="' + escapeHtml(y.title) + '">' + escapeHtml(y.label) + '</button>';
            }).join('') +
            '  </div>'
          : ''),
        '</div>'
      ].join('\n');
    }

    return [
      '<div class="rc-gantt-control-bar apple-glass" role="region" aria-label="Kontrol Gantt Chart & Roadmap">',
      '  <div class="rc-gantt-control-row">',
      '    ' + segHtml,
      '    ' + actionsHtml,
      '  </div>',
      filterRowHtml,
      '</div>'
    ].join('\n');
  }

  function renderLegendBar(ctx) {
    var legend = ctx.legend || {};
    var activeCode = _ganttState.activePhaseLegend;
    var shortNames = {
      P: 'P Persiapan',
      L: 'L Lomba',
      S: 'S Studi',
      U: 'U Ujian',
      F: 'F&#9733; Final',
      B: 'B Beasiswa',
      M: 'M Magang',
      R: 'R Rekrutmen'
    };

    var pillsHtml = PHASE_ORDER.map(function (code) {
      var fullLabel = legend[code] || code;
      var count = ctx.phaseCounts[code] || 0;
      var isAct = activeCode === code;
      var textHtml = shortNames[code] || escapeHtml(code + ' ' + fullLabel);
      return [
        '<button type="button" class="rc-gantt-legend-btn' + (isAct ? ' active' : '') + '" data-legend-phase="' + code + '" aria-pressed="' + (isAct ? 'true' : 'false') + '" title="' + escapeHtml(fullLabel + ' (' + count + ' blok)') + '">',
        '  <span class="rc-legend-dot phase-' + code + '" aria-hidden="true"></span>',
        '  <span>' + textHtml + '</span>',
        '</button>'
      ].join('');
    }).join('');

    var rightNote = '';
    if (activeCode) {
      rightNote = '<button type="button" class="rc-gantt-year-link active" id="rc-gantt-legend-reset" style="margin-left:auto;font-size:11.5px;">Reset ' + escapeHtml(activeCode) + ' &times;</button>';
    } else if (_ganttState.criticalOnly) {
      rightNote = '<span class="type-footnote tabular-nums" style="color:var(--apple-red);font-weight:600;margin-left:auto;">&#9733; ' + ctx.criticalRows.length + ' Milestone Kritis</span>';
    }

    return [
      '<div class="rc-gantt-legend-bar" id="rc-gantt-legend-bar">',
      pillsHtml,
      rightNote,
      '</div>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     7. Mode 1: 21/24-Column Sticky Bi-Monthly Gantt Matrix
     -------------------------------------------------------------------------- */
  function heatClass(count, maxCount) {
    if (!count || count <= 0) return 'heat-0';
    var ratio = count / Math.max(1, maxCount);
    if (ratio > 0.72) return 'heat-3';
    if (ratio > 0.42) return 'heat-2';
    return 'heat-1';
  }

  function renderGanttMatrix(ctx) {
    var cols = ctx.visibleColumns;
    var groups = ctx.filteredGroups;
    var legend = ctx.legend;
    var colW = getColWidthPx();

    if (ctx.filteredTotal === 0 || cols.length === 0) {
      return [
        '<div class="apple-card" style="padding:36px 24px;text-align:center;">',
        '  <div style="width:44px;height:44px;margin:0 auto 12px auto;border-radius:12px;background:var(--bg-surface-secondary);color:var(--label-secondary);display:flex;align-items:center;justify-content:center;">' + icon('gantt') + '</div>',
        '  <h3 class="type-headline" style="margin-bottom:6px;">Tidak ada program Gantt yang cocok dengan filter aktif</h3>',
        '  <p class="type-subheadline" style="color:var(--label-secondary);margin:0 0 16px 0;">Sesuaikan swimlane, rentang tahun, kode fase, kata kunci, atau Global Track Filter.</p>',
        '  <button type="button" class="apple-btn apple-btn-primary" id="rc-gantt-reset-all">Reset Filter Timeline</button>',
        '</div>'
      ].join('\n');
    }

    // Tier-1 Header: Group columns by Semester (Sem 2..Sem 8 [+ Rekrutmen 2030])
    var semAccents = {
      'Sem 2 (2027)': '#007AFF',
      'Sem 3 (2027)': '#30B0C7',
      'Sem 4 (2028)': '#FF9500',
      'Sem 5 (2028)': '#5856D6',
      'Sem 6 (2029)': '#007AFF',
      'Sem 7 (2029)': '#AF52DE',
      'Sem 8 (2030)': '#0A84FF',
      'Rekrutmen (2030)': '#FF2D55'
    };

    var semSpans = [];
    cols.forEach(function (c) {
      var last = semSpans[semSpans.length - 1];
      if (last && last.semester === c.semester) {
        last.span += 1;
      } else {
        semSpans.push({
          semester: c.semester,
          year: c.year,
          span: 1,
          label: String(c.semester || '').toUpperCase(),
          accent: semAccents[c.semester] || 'var(--accent-primary)'
        });
      }
    });

    var tier1Headers = semSpans.map(function (ss, idx) {
      var prevYear = idx > 0 ? semSpans[idx - 1].year : ss.year;
      var dividerCls = idx > 0 ? (ss.year !== prevYear ? ' is-year-start' : ' is-sem-start') : '';
      var isActYear = String(_ganttState.yearFilter) === String(ss.year);
      return '<th colspan="' + ss.span + '" class="rc-gantt-sem-head tabular-nums' + dividerCls + (isActYear ? ' is-year-active' : '') + '" style="--sem-accent:' + ss.accent + ';" data-gantt-year-jump="' + ss.year + '" title="Klik untuk fokus / reset tahun ' + ss.year + '">' + escapeHtml(ss.label) + '</th>';
    }).join('');

    var tier2Headers = cols.map(function (c, idx) {
      var prev = idx > 0 ? cols[idx - 1] : c;
      var dividerCls = idx > 0 ? (c.year !== prev.year ? ' is-year-start' : (c.semester !== prev.semester ? ' is-sem-start' : '')) : '';
      var isAnchor = c.key === ctx.anchorColKey;
      var anchorCls = isAnchor ? ' is-anchor-col' : '';
      var pinHtml = isAnchor ? '<div class="rc-gantt-now-pin" aria-hidden="true">Sem 2</div>' : '';
      return '<th class="rc-gantt-col-head tabular-nums' + dividerCls + anchorCls + '" data-col-key="' + escapeHtml(c.key) + '"' + (isAnchor ? ' data-is-anchor="true"' : '') + '>' + pinHtml + '<strong>' + escapeHtml(c.label) + '</strong><span>' + escapeHtml(c.months) + '</span></th>';
    }).join('');

    var colgroupHtml = '<colgroup><col class="rc-gantt-col-sticky" />' + cols.map(function (c) {
      return '<col data-col-key="' + escapeHtml(c.key) + '" style="width:' + colW + 'px;" />';
    }).join('') + '</colgroup>';

    var bodyRowsHtml = [];

    groups.forEach(function (grp) {
      if (grp.rows.length === 0) return;

      var isCollapsed = Boolean(_ganttState.collapsedSwimlanes[grp.key]);
      var countText = grp.rows.length === grp.totalCount
        ? '(' + grp.totalCount + ')'
        : '(' + grp.rows.length + '/' + grp.totalCount + ')';

      // Swimlane Accordion Header
      bodyRowsHtml.push(
        '<tr class="rc-gantt-group-row" style="--group-accent:' + grp.accent + ';" data-swimlane-toggle="' + escapeHtml(grp.key) + '" aria-expanded="' + (isCollapsed ? 'false' : 'true') + '" tabindex="0" role="button">',
        '  <td class="rc-gantt-sticky">',
        '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
        '      <span style="display:inline-flex;align-items:center;gap:7px;min-width:0;">',
        '        <span class="rc-gantt-chevron">' + icon('chevronRight') + '</span>',
        '        <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + escapeHtml(grp.label) + '</span>',
        '      </span>',
        '      <span class="apple-pill tabular-nums" style="padding:1px 7px;font-size:10.5px;">' + escapeHtml(countText) + '</span>',
        '    </div>',
        '  </td>',
        '  <td colspan="' + cols.length + '" style="color:var(--label-secondary);font-size:11px;font-weight:500;">',
        '    <span>' + escapeHtml(grp.subtitle) + '</span>',
        '  </td>',
        '</tr>'
      );

      // Program Rows (omitted when swimlane collapsed)
      if (!isCollapsed) {
        grp.rows.forEach(function (row) {
          var phases = row.phases || {};
          var statusKey = getRowStatus(row, ctx.itemStatuses);
          var statusMeta = getStatusMeta(statusKey);
          var isCompleted = statusKey === 'completed';

          var firstIdx = -1;
          var lastIdx = -1;
          for (var ci = 0; ci < cols.length; ci++) {
            if (phases[cols[ci].key]) {
              if (firstIdx === -1) firstIdx = ci;
              lastIdx = ci;
            }
          }

          var critHtml = row.isCritical
            ? '<span class="rc-gantt-crit-star" title="Milestone Kritis" aria-label="Kritis">&#9733;</span>'
            : '';

          var statusBadgeHtml = isCompleted
            ? '<span class="rc-gantt-done-badge" title="Selesai (Completed)" aria-label="Selesai">' + icon('check') + '</span>'
            : (statusKey === 'in_progress'
                ? '<span class="rc-gantt-prog-dot" title="Sedang Berjalan" aria-label="Sedang Berjalan"></span>'
                : '');

          var shortSem = String(row.semester || '').replace(/\s*\(\d{4}\)/g, '').trim();
          var metaText = [shortSem, row.source, row.careerPath].filter(Boolean).join(' \u2022 ');

          var isHighlighted = _ganttState.highlightedGanttId === row.id;
          var rowClasses = ['rc-gantt-row'];
          if (isHighlighted) rowClasses.push('is-row-highlighted');
          if (isCompleted) rowClasses.push('is-row-completed');
          if (row.isCritical) rowClasses.push('is-critical-highlight');
          else rowClasses.push('is-noncritical-dimmed');

          var cellsHtml = cols.map(function (col, idx) {
            var prev = idx > 0 ? cols[idx - 1] : col;
            var dividerCls = idx > 0 ? (col.year !== prev.year ? ' is-year-start' : (col.semester !== prev.semester ? ' is-sem-start' : '')) : '';
            var anchorCls = col.key === ctx.anchorColKey ? ' is-anchor-col' : '';
            var inSpan = firstIdx !== -1 && idx >= firstIdx && idx <= lastIdx ? ' in-span' : '';
            var code = phases[col.key];

            if (!code) {
              return '<td class="rc-gantt-cell' + dividerCls + anchorCls + inSpan + '" data-row-id="' + escapeHtml(row.id) + '" data-col-key="' + escapeHtml(col.key) + '"></td>';
            }

            var hasPrev = idx > 0 && Boolean(phases[cols[idx - 1].key]);
            var hasNext = idx < cols.length - 1 && Boolean(phases[cols[idx + 1].key]);
            var segCellCls = ' has-pill ' + (!hasPrev && !hasNext ? 'pill-single' : (!hasPrev && hasNext ? 'pill-start' : (hasPrev && hasNext ? 'pill-mid' : 'pill-end')));
            var segPillCls = !hasPrev && !hasNext ? 'is-pill-single' : (!hasPrev && hasNext ? 'is-pill-start' : (hasPrev && hasNext ? 'is-pill-mid' : 'is-pill-end'));

            var meaning = legend[code] || code;
            var nativeTip = row.name + ' | ' + col.label + ' (' + col.months + ' ' + col.year + ', ' + col.semester + ') · ' + code + ': ' + meaning + ' | Status: ' + statusMeta.label;
            var pillInner = code === 'F'
              ? '<span class="rc-pill-code">F</span><span class="rc-pill-star" aria-hidden="true">&#9733;</span>'
              : escapeHtml(code);

            // Note on 21-block Horizon for G-MIL-04 continuation into Jul-Des 30
            var contChip = (_ganttState.horizon === '21' && row.id === 'G-MIL-04' && col.key === 'M-J 30')
              ? '<span class="rc-gantt-cont-chip" title="Berlanjut hingga S-O / N-D 30 (+3 blok)">+30</span>'
              : '';

            return [
              '<td class="rc-gantt-cell' + dividerCls + anchorCls + inSpan + segCellCls + '" data-row-id="' + escapeHtml(row.id) + '" data-col-key="' + escapeHtml(col.key) + '">',
              '  <button type="button" class="rc-phase-pill phase-' + escapeHtml(code) + ' ' + segPillCls + '"',
              '    data-phase="' + escapeHtml(code) + '"',
              '    data-tip-name="' + escapeHtml(row.name) + '"',
              '    data-tip-col="' + escapeHtml(col.label) + '"',
              '    data-tip-months="' + escapeHtml(col.months + ' ' + col.year) + '"',
              '    data-tip-sem="' + escapeHtml(col.semester) + '"',
              '    data-tip-status="' + escapeHtml(statusMeta.label) + '"',
              '    title="' + escapeHtml(nativeTip) + '"',
              '    aria-label="' + escapeHtml(nativeTip) + '">',
              '    ' + pillInner,
              '  </button>',
              contChip,
              '</td>'
            ].join('');
          }).join('');

          bodyRowsHtml.push(
            '<tr class="' + rowClasses.join(' ') + '" data-gantt-row-id="' + escapeHtml(row.id) + '" data-entity-type="' + escapeHtml(row.entityType) + '" data-entity-id="' + escapeHtml(row.entityId) + '" data-critical="' + (row.isCritical ? 'true' : 'false') + '" tabindex="0" role="button" aria-label="Buka detail ' + escapeHtml(row.name) + '">',
            '  <td class="rc-gantt-sticky">',
            '    <div class="rc-gantt-row-stack">',
            '      <div class="rc-gantt-row-line1">',
            '        <span class="rc-gantt-no tabular-nums">#' + escapeHtml(row.no) + '</span>',
            '        <span class="rc-gantt-name" title="' + escapeHtml(row.name) + '">' + escapeHtml(row.name) + '</span>',
            ((critHtml || statusBadgeHtml) ? '        <span class="rc-gantt-row-icons">' + critHtml + statusBadgeHtml + '</span>' : ''),
            '      </div>',
            '      <div class="rc-gantt-meta-line" title="' + escapeHtml(metaText) + '">' + escapeHtml(metaText) + '</div>',
            '    </div>',
            '  </td>',
            cellsHtml,
            '</tr>'
          );
        });
      }

      // Live Heatmap Density Footer Row for EACH Swimlane
      var densityCellsHtml = cols.map(function (col, idx) {
        var prev = idx > 0 ? cols[idx - 1] : col;
        var dividerCls = idx > 0 ? (col.year !== prev.year ? ' is-year-start' : (col.semester !== prev.semester ? ' is-sem-start' : '')) : '';
        var cnt = grp.colCounts[col.key] || 0;
        var hCls = heatClass(cnt, grp.maxColCount);
        return '<td class="rc-density-cell ' + hCls + dividerCls + '" data-density-col="' + escapeHtml(col.key) + '"><span class="rc-density-pill">' + cnt + '</span></td>';
      }).join('');

      bodyRowsHtml.push(
        '<tr class="rc-gantt-density-row" data-swimlane-density="' + escapeHtml(grp.key) + '">',
        '  <td class="rc-gantt-sticky">',
        '    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
        '      <span>TOTAL AKTIF PER BLOK &bull; ' + escapeHtml(grp.chipLabel) + '</span>',
        '      <span class="apple-pill tabular-nums" style="padding:1px 7px;font-size:10px;">Peak ' + grp.maxColCount + '</span>',
        '    </div>',
        '  </td>',
        densityCellsHtml,
        '</tr>'
      );
    });

    // Grand Total Density Footer across visible swimlanes
    var grandCellsHtml = cols.map(function (col, idx) {
      var prev = idx > 0 ? cols[idx - 1] : col;
      var dividerCls = idx > 0 ? (col.year !== prev.year ? ' is-year-start' : (col.semester !== prev.semester ? ' is-sem-start' : '')) : '';
      var cnt = ctx.grandColCounts[col.key] || 0;
      var hCls = heatClass(cnt, ctx.grandMaxColCount);
      return '<td class="rc-density-cell ' + hCls + dividerCls + '" data-grand-col="' + escapeHtml(col.key) + '"><span class="rc-density-pill">' + cnt + '</span></td>';
    }).join('');

    var wrapClasses = ['rc-gantt-matrix-wrap'];
    if (_ganttState.criticalOnly) wrapClasses.push('is-critical-spotlight');

    var wrapAttr = _ganttState.activePhaseLegend
      ? ' data-highlight-phase="' + escapeHtml(_ganttState.activePhaseLegend) + '"'
      : '';

    return [
      '<div class="' + wrapClasses.join(' ') + '" id="rc-gantt-matrix-wrap" data-zoom="' + escapeHtml(_ganttState.zoom) + '" style="--rc-col-w:' + colW + 'px;"' + wrapAttr + '>',
      '  <div class="rc-gantt-scroll" id="rc-gantt-scroll">',
      '    <div class="rc-gantt-canvas-inner" id="rc-gantt-canvas-inner">',
      '      <svg class="rc-gantt-deps-layer" id="rc-gantt-deps-layer" aria-hidden="true"></svg>',
      '      <div class="rc-gantt-now-needle" id="rc-gantt-now-needle" aria-hidden="true" style="display:none;"></div>',
      '      <table class="rc-gantt-table" aria-label="Matriks Gantt Chart ' + cols.length + ' Blok Bi-Monthly">',
      colgroupHtml,
      '        <thead>',
      '          <tr>',
      '            <th rowspan="2" class="rc-gantt-sticky" style="vertical-align:bottom;">',
      '              <div class="type-caption-2" style="color:var(--label-secondary);">Program &amp; Jalur Karier</div>',
      '              <div class="type-footnote tabular-nums" style="color:var(--label-primary);margin-top:3px;">' + ctx.filteredTotal + ' Program &bull; ' + cols.length + ' Blok Bi-Monthly</div>',
      '            </th>',
      tier1Headers,
      '          </tr>',
      '          <tr>',
      tier2Headers,
      '          </tr>',
      '        </thead>',
      '        <tbody>',
      bodyRowsHtml.join('\n'),
      '        </tbody>',
      '        <tfoot>',
      '          <tr class="rc-gantt-grand-density-row" data-grand-density="1">',
      '            <td class="rc-gantt-sticky">',
      '              <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
      '                <span>TOTAL AKTIF PER BLOK (SEMUA)</span>',
      '                <span class="apple-pill pill-orange tabular-nums" style="padding:1px 7px;font-size:10px;">Peak ' + ctx.grandMaxColCount + '</span>',
      '              </div>',
      '            </td>',
      grandCellsHtml,
      '          </tr>',
      '        </tfoot>',
      '      </table>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     8. SVG Bezier Dependency Arrows Overlay & Anchor Needle Positioning
     -------------------------------------------------------------------------- */
  function safeRect(el) {
    if (!el || typeof el.getBoundingClientRect !== 'function') {
      return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 };
    }
    var r = el.getBoundingClientRect() || {};
    return {
      left: Number(r.left) || 0,
      top: Number(r.top) || 0,
      right: Number(r.right) || 0,
      bottom: Number(r.bottom) || 0,
      width: Number(r.width) || 0,
      height: Number(r.height) || 0
    };
  }

  function positionTodayNeedle(rootEl) {
    if (!rootEl) return;
    var needle = rootEl.querySelector('#rc-gantt-now-needle');
    var tableEl = rootEl.querySelector('.rc-gantt-table');
    if (!needle || !tableEl) return;
    var anchorTh = tableEl.querySelector('thead th[data-is-anchor="true"]');
    if (!anchorTh) {
      needle.style.display = 'none';
      return;
    }

    var tRect = safeRect(tableEl);
    var aRect = safeRect(anchorTh);
    if (tRect.width > 0 && aRect.width > 0) {
      var x = Math.round(aRect.left - tRect.left + 2);
      var yTop = Math.max(44, Math.round(aRect.bottom - tRect.top));
      needle.style.left = x + 'px';
      needle.style.top = yTop + 'px';
      needle.style.height = Math.max(0, Math.round(tRect.bottom - aRect.bottom)) + 'px';
      needle.style.display = 'block';
    } else {
      // Zero-box fallback (e.g., Node VM)
      var stickyElN = tableEl && tableEl.querySelector ? tableEl.querySelector('.rc-gantt-sticky') : null;
      var sW = (stickyElN && stickyElN.offsetWidth) || ((global.innerWidth && global.innerWidth < 768) ? 124 : 320);
      needle.style.left = (sW + 2) + 'px';
      needle.style.display = 'block';
    }
  }

  function drawDependencies(svgEl, tableEl) {
    if (!svgEl && doc) svgEl = doc.querySelector('.rc-gantt-deps-layer');
    if (!tableEl && doc) tableEl = doc.querySelector('.rc-gantt-table');
    if (!svgEl || !tableEl) return;

    var data = global.RC_DATA || {};
    var gantt = data.gantt || {};
    var deps = Array.isArray(gantt.dependencies) ? gantt.dependencies : [];
    if (deps.length === 0) {
      RC_SAFE_DOM.setSafeSvgContent(svgEl, '');
      return;
    }

    var tRect = safeRect(tableEl);
    var hasDomBoxes = tRect.width > 0 && tRect.height > 0;

    // Build logical geometry lookup for zero-box fallback (Node VM tests)
    var rowEls = tableEl.querySelectorAll ? Array.prototype.slice.call(tableEl.querySelectorAll('tr[data-gantt-row-id]')) : [];
    var colEls = tableEl.querySelectorAll ? Array.prototype.slice.call(tableEl.querySelectorAll('thead tr:nth-child(2) th[data-col-key]')) : [];
    var rowIdxMap = {};
    rowEls.forEach(function (tr, i) {
      var rid = tr.getAttribute('data-gantt-row-id');
      if (rid) rowIdxMap[rid] = i;
    });
    var colIdxMap = {};
    colEls.forEach(function (th, i) {
      var ck = th.getAttribute('data-col-key');
      if (ck) colIdxMap[ck] = i;
    });
    var colW = getColWidthPx();
    var stickyEl = tableEl.querySelector ? tableEl.querySelector('.rc-gantt-sticky') : null;
    var stickyW = (stickyEl && stickyEl.offsetWidth) || ((global.innerWidth && global.innerWidth < 768) ? 124 : 320);
    var rowH = 46;
    var headH = 74;

    var svgW = hasDomBoxes ? Math.ceil(tRect.width) : (stickyW + Math.max(1, colEls.length) * colW);
    var svgH = hasDomBoxes ? Math.ceil(tRect.height) : (headH + Math.max(1, rowEls.length) * rowH + 60);

    svgEl.setAttribute('width', String(svgW));
    svgEl.setAttribute('height', String(svgH));
    svgEl.setAttribute('viewBox', '0 0 ' + svgW + ' ' + svgH);

    function findCellBox(rowId, colKey) {
      if (!rowId) return null;
      var td = null;
      if (colKey && tableEl.querySelector) {
        td = tableEl.querySelector('td[data-row-id="' + rowId + '"][data-col-key="' + colKey + '"]');
      }
      if (!td && tableEl.querySelector) {
        td = tableEl.querySelector('td[data-row-id="' + rowId + '"].has-pill');
      }
      if (hasDomBoxes && td) {
        var pill = td.querySelector ? td.querySelector('.rc-phase-pill') : null;
        var r = safeRect(pill || td);
        if (r.width > 0 && r.height > 0) {
          var left = r.left - tRect.left;
          var top = r.top - tRect.top;
          return {
            left: left,
            right: left + r.width,
            top: top,
            bottom: top + r.height,
            cx: left + r.width / 2,
            cy: top + r.height / 2
          };
        }
      }
      // Fallback logical coordinates
      var rIdx = rowIdxMap[rowId];
      var cIdx = colKey !== undefined && colIdxMap[colKey] !== undefined ? colIdxMap[colKey] : 0;
      if (rIdx === undefined) return null;
      var fx = stickyW + cIdx * colW + 4;
      var fy = headH + rIdx * rowH + 11;
      var fw = Math.max(20, colW - 8);
      var fh = 24;
      return {
        left: fx,
        right: fx + fw,
        top: fy,
        bottom: fy + fh,
        cx: fx + fw / 2,
        cy: fy + fh / 2
      };
    }

    function buildCurve(src, dst, isKickoffArc) {
      if (!src || !dst) return null;
      var x1, y1, x2, y2, cx1, cy1, cx2, cy2, lx, ly;

      if (isKickoffArc) {
        x1 = src.left + 4;
        y1 = src.top + 4;
        x2 = dst.left + 2;
        y2 = dst.top + 4;
        var lift = Math.max(18, Math.min(34, Math.abs(x2 - x1) * 0.25));
        cx1 = x1 + (x2 - x1) * 0.28;
        cy1 = y1 - lift;
        cx2 = x2 - (x2 - x1) * 0.28;
        cy2 = y2 - lift;
        lx = (x1 + x2) / 2;
        ly = Math.min(y1, y2) - lift * 0.72;
        return {
          d: 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C ' + cx1.toFixed(1) + ' ' + cy1.toFixed(1) + ', ' + cx2.toFixed(1) + ' ' + cy2.toFixed(1) + ', ' + x2.toFixed(1) + ' ' + y2.toFixed(1),
          lx: lx,
          ly: ly
        };
      }

      var dx = dst.left - src.right;
      var dy = dst.cy - src.cy;

      if (dx >= 10) {
        x1 = src.right;
        y1 = src.cy;
        x2 = dst.left - 2;
        y2 = dst.cy;
        var cpOffset = Math.max(24, Math.min(110, dx * 0.52));
        cx1 = x1 + cpOffset;
        cy1 = y1;
        cx2 = x2 - cpOffset;
        cy2 = y2;
        lx = (x1 + x2) / 2;
        ly = (y1 + y2) / 2 - 4;
      } else if (Math.abs(dst.cx - src.cx) < colW * 0.65 && Math.abs(dy) <= 68) {
        // Vertical stack inside same column (e.g., DEP-03 adjacent rows)
        x1 = src.cx + 10;
        y1 = dy >= 0 ? src.bottom : src.top;
        x2 = dst.cx + 10;
        y2 = dy >= 0 ? dst.top - 2 : dst.bottom + 2;
        var vSpan = Math.max(12, Math.abs(y2 - y1) * 0.45);
        cx1 = x1 + 14;
        cy1 = y1 + (dy >= 0 ? vSpan : -vSpan);
        cx2 = x2 + 14;
        cy2 = y2 - (dy >= 0 ? vSpan : -vSpan);
        lx = Math.max(x1, x2) + 18;
        ly = (y1 + y2) / 2 + 3;
      } else {
        // Right-bow Bezier curve when target starts at/before source end across rows
        x1 = src.right - 2;
        y1 = src.cy;
        x2 = dst.right - 2;
        y2 = dst.cy;
        var bow = 30;
        cx1 = x1 + bow;
        cy1 = y1 + dy * 0.25;
        cx2 = x2 + bow;
        cy2 = y2 - dy * 0.25;
        lx = Math.max(x1, x2) + bow * 0.85;
        ly = (y1 + y2) / 2 + 3;
      }

      return {
        d: 'M ' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C ' + cx1.toFixed(1) + ' ' + cy1.toFixed(1) + ', ' + cx2.toFixed(1) + ' ' + cy2.toFixed(1) + ', ' + x2.toFixed(1) + ' ' + y2.toFixed(1),
        lx: lx,
        ly: ly
      };
    }

    var defsHtml = [];
    var pathsHtml = [];

    deps.forEach(function (dep) {
      var color = DEP_COLORS[dep.id] || '#FF9500';
      var markerId = 'rc-dep-arrow-' + dep.id;
      defsHtml.push(
        '<marker id="' + markerId + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
        '  <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="' + color + '" />' +
        '</marker>'
      );

      var isActiveDep = _ganttState.activeDepId === dep.id;
      var dimOthers = _ganttState.activeDepId && !isActiveDep;
      var opacity = dimOthers ? '0.18' : (isActiveDep ? '0.98' : '0.82');
      var strokeW = isActiveDep ? '2.8' : '1.9';

      var srcBox = null;
      var dstBox = findCellBox(dep.to, dep.toCol);
      var isKickoff = false;

      if (dep.id === 'DEP-01') {
        // KEC Kemenkeu 2026 (Sem 1) -> Magang Kemenkeu/LMAN (G-MIL-01 M-J 27)
        srcBox = findCellBox('G-MIL-01', 'J-F 27');
        isKickoff = true;
      } else {
        srcBox = findCellBox(dep.from, dep.fromCol);
      }

      var curve = buildCurve(srcBox, dstBox, isKickoff);
      if (!curve) return;

      pathsHtml.push(
        '<path class="rc-gantt-dep-path" data-dep-id="' + escapeHtml(dep.id) + '" d="' + curve.d + '" stroke="' + color + '" stroke-width="' + strokeW + '" opacity="' + opacity + '" marker-end="url(#' + markerId + ')" />'
      );

      // Compact floating label pill for dependency ID
      var tagText = dep.id === 'DEP-01' ? "KEC '26 →" : dep.id;
      var tagW = tagText.length * 5.6 + 10;
      var tx = Math.max(stickyW + 4, Math.min(svgW - tagW - 4, curve.lx - tagW / 2));
      var ty = Math.max(36, curve.ly - 8);
      pathsHtml.push(
        '<g opacity="' + opacity + '" data-dep-label="' + escapeHtml(dep.id) + '">' +
        '  <rect x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '" width="' + tagW.toFixed(1) + '" height="14" rx="7" fill="' + color + '" />' +
        '  <text class="rc-gantt-dep-badge-text" x="' + (tx + tagW / 2).toFixed(1) + '" y="' + (ty + 10).toFixed(1) + '" text-anchor="middle" fill="#FFFFFF">' + escapeHtml(tagText) + '</text>' +
        '</g>'
      );

      // Secondary visual feeder branches for multi-prerequisite chains
      if (dep.id === 'DEP-03') {
        // TOEFL ITP -> GenBI (G-SCH-05)
        var dstGenbi = findCellBox('G-SCH-05', 'J-F 28');
        var branch3 = buildCurve(srcBox, dstGenbi, false);
        if (branch3) {
          pathsHtml.push('<path class="rc-gantt-dep-path" data-dep-branch="DEP-03-B" d="' + branch3.d + '" stroke="' + color + '" stroke-width="1.35" stroke-dasharray="4 3" opacity="' + (dimOthers ? '0.12' : '0.55') + '" marker-end="url(#' + markerId + ')" />');
        }
      } else if (dep.id === 'DEP-04') {
        // BMC -> CFA Research Challenge (G-COMP-12)
        var srcBmc = findCellBox('G-CERT-01', 'M-J 27');
        var dstCfaRc = findCellBox('G-COMP-12', 'J-A 28');
        var branch4 = buildCurve(srcBmc, dstCfaRc, false);
        if (branch4) {
          pathsHtml.push('<path class="rc-gantt-dep-path" data-dep-branch="DEP-04-B" d="' + branch4.d + '" stroke="' + color + '" stroke-width="1.35" stroke-dasharray="4 3" opacity="' + (dimOthers ? '0.12' : '0.55') + '" marker-end="url(#' + markerId + ')" />');
        }
      } else if (dep.id === 'DEP-06') {
        // WMI TICMI + Skripsi Cum Laude -> Rekrutmen 2030 (G-MIL-04)
        var srcWmi = findCellBox('G-CERT-11', 'M-J 29');
        var srcSkripsi = findCellBox('G-MIL-03', 'M-A 30');
        var branchWmi = buildCurve(srcWmi, dstBox, false);
        var branchSkripsi = buildCurve(srcSkripsi, findCellBox('G-MIL-04', 'M-A 30'), false);
        if (branchWmi) {
          pathsHtml.push('<path class="rc-gantt-dep-path" data-dep-branch="DEP-06-WMI" d="' + branchWmi.d + '" stroke="' + color + '" stroke-width="1.35" stroke-dasharray="4 3" opacity="' + (dimOthers ? '0.12' : '0.55') + '" marker-end="url(#' + markerId + ')" />');
        }
        if (branchSkripsi) {
          pathsHtml.push('<path class="rc-gantt-dep-path" data-dep-branch="DEP-06-SKRIPSI" d="' + branchSkripsi.d + '" stroke="' + color + '" stroke-width="1.35" stroke-dasharray="4 3" opacity="' + (dimOthers ? '0.12' : '0.55') + '" marker-end="url(#' + markerId + ')" />');
        }
      }
    });

    RC_SAFE_DOM.setSafeSvgContent(svgEl, '<defs>' + defsHtml.join('') + '</defs>' + pathsHtml.join(''));
  }

  function renderDependenciesPanel(ctx) {
    var deps = ctx.dependencies || [];
    var rowById = ctx.rowById || {};

    var cardsHtml = deps.map(function (dep) {
      var targetRow = rowById[dep.to] || null;
      var fromRow = rowById[dep.from] || null;
      var color = DEP_COLORS[dep.id] || 'var(--apple-orange)';

      var fromLabel = fromRow ? (dep.from + ' · ' + fromRow.name) : dep.from;
      var toLabel = targetRow ? (dep.to + ' · ' + targetRow.name) : dep.to;

      var fromEntityAttr = fromRow
        ? 'data-jump-gantt="' + escapeHtml(fromRow.id) + '" data-jump-type="' + escapeHtml(fromRow.entityType) + '" data-jump-eid="' + escapeHtml(fromRow.entityId) + '"'
        : (String(dep.from).indexOf('KEC') !== -1
            ? 'data-jump-type="competition" data-jump-eid="COMP-18"'
            : '');

      var targetType = targetRow ? targetRow.entityType : 'gantt';
      var targetEid = targetRow ? targetRow.entityId : dep.to;
      var targetStatus = targetRow ? getStatusMeta(getRowStatus(targetRow, ctx.itemStatuses)) : getStatusMeta('planned');
      var isAct = _ganttState.activeDepId === dep.id;

      return [
        '<div class="rc-gantt-dep-card' + (isAct ? ' is-dep-active' : '') + '" data-dep-card="1" data-dep-id="' + escapeHtml(dep.id) + '" data-jump-gantt="' + escapeHtml(dep.to) + '" data-jump-type="' + escapeHtml(targetType) + '" data-jump-eid="' + escapeHtml(targetEid) + '" tabindex="0" role="button" aria-label="Dependensi ' + escapeHtml(dep.id) + ': ' + escapeHtml(dep.note) + '">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
        '    <span class="apple-pill tabular-nums" style="background:color-mix(in srgb,' + color + ' 14%,transparent);color:' + color + ';border-color:color-mix(in srgb,' + color + ' 32%,transparent);">' + escapeHtml(dep.id) + '</span>',
        '    <div style="display:flex;align-items:center;gap:6px;">',
        '      <span class="apple-pill tabular-nums">' + escapeHtml(dep.fromCol ? (dep.fromCol + ' → ' + dep.toCol) : ('Target ' + (dep.toCol || ''))) + '</span>',
        '      <span class="apple-pill ' + targetStatus.pill + '">' + escapeHtml(targetStatus.label) + '</span>',
        '    </div>',
        '  </div>',
        '  <div class="rc-gantt-dep-flow">',
        '    <span class="rc-gantt-dep-node"' + (fromEntityAttr ? ' ' + fromEntityAttr + ' data-dep-source-btn="1"' : '') + '>' + escapeHtml(fromLabel) + '</span>',
        '    <span style="display:inline-flex;color:var(--label-tertiary);flex-shrink:0;">' + icon('chevronRight') + '</span>',
        '    <span class="rc-gantt-dep-node is-target">' + escapeHtml(toLabel) + '</span>',
        '  </div>',
        '  <div class="type-subheadline" style="color:var(--label-secondary);">' + escapeHtml(dep.note) + '</div>',
        '</div>'
      ].join('\n');
    }).join('\n');

    return [
      '<section class="rc-bento-card" aria-label="Rantai Dependensi Kritis">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--label-secondary);">Critical Path &amp; Prerequisites</div>',
      '      <h2 class="type-headline" style="margin-top:2px;">6 Rantai Ketergantungan Kritis (DEP-01 s.d. DEP-06)</h2>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-gantt-deps-grid">',
      cardsHtml,
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     9. Mode 2: 9-Phase Strategic Roadmap & Multi-Metric Trajectory
     -------------------------------------------------------------------------- */
  function buildSmoothPath(points) {
    if (!points || points.length === 0) return '';
    if (points.length === 1) return 'M ' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1);
    var d = 'M ' + points[0].x.toFixed(1) + ' ' + points[0].y.toFixed(1);
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i === 0 ? 0 : i - 1];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[i + 2 < points.length ? i + 2 : points.length - 1];
      var cp1x = p1.x + (p2.x - p0.x) / 6;
      var cp1y = p1.y + (p2.y - p0.y) / 6;
      var cp2x = p2.x - (p3.x - p1.x) / 6;
      var cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ' C ' + cp1x.toFixed(1) + ' ' + cp1y.toFixed(1) + ', ' + cp2x.toFixed(1) + ' ' + cp2y.toFixed(1) + ', ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
    }
    return d;
  }

  function renderTrajectorySvg(phases9) {
    if (!phases9 || phases9.length === 0) {
      return '<div class="apple-tile">Data trajektori 9 fase tidak tersedia.</div>';
    }

    var activeMetricKey = _ganttState.trajMetric || 'ALL';
    var selIdx = Math.min(Math.max(0, Number(_ganttState.selectedPhaseIdx) || 0), phases9.length - 1);

    var W = 920;
    var H = 300;
    var padL = 56;
    var padR = 28;
    var padT = 26;
    var padB = 52;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var n = phases9.length;

    function xForIdx(i) {
      return n > 1 ? padL + (i / (n - 1)) * plotW : padL + plotW / 2;
    }

    var singleMetric = null;
    for (var mi = 0; mi < TRAJ_METRICS.length; mi++) {
      if (TRAJ_METRICS[mi].key === activeMetricKey) {
        singleMetric = TRAJ_METRICS[mi];
        break;
      }
    }

    var metricsToPlot = singleMetric ? [singleMetric] : TRAJ_METRICS;
    var gridTicks = [0, 0.25, 0.5, 0.75, 1];
    var gridHtml = gridTicks.map(function (t) {
      var y = padT + (1 - t) * plotH;
      var tickLabel = singleMetric
        ? singleMetric.format(singleMetric.min + t * (singleMetric.max - singleMetric.min))
        : Math.round(t * 100) + '%';
      return (
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="var(--separator)" stroke-dasharray="3 4" stroke-width="1"/>' +
        '<text x="' + (padL - 10) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" font-weight="600" fill="var(--label-secondary)" style="font-variant-numeric:tabular-nums;">' + escapeHtml(tickLabel) + '</text>'
      );
    }).join('');

    var xLabelsHtml = phases9.map(function (p, i) {
      var x = xForIdx(i);
      var isSel = i === selIdx;
      var shortPhase = 'Fase ' + (i + 1);
      var shortSem = String(p.semester || '').replace('Semester ', 'Sem ').replace(' (UAS)', '').replace(' (Magang)', ' Mg').replace(' (Lulus)', ' Lls').replace('Seleksi & Latsar CPNS', 'Rekrutmen');
      return (
        '<line x1="' + x.toFixed(1) + '" y1="' + padT + '" x2="' + x.toFixed(1) + '" y2="' + (padT + plotH) + '" stroke="' + (isSel ? 'var(--accent-primary)' : 'var(--separator)') + '" stroke-opacity="' + (isSel ? '0.65' : '0.35') + '" stroke-width="' + (isSel ? '1.75' : '1') + '"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (H - 26) + '" text-anchor="middle" font-size="11" font-weight="' + (isSel ? '700' : '600') + '" fill="' + (isSel ? 'var(--accent-primary)' : 'var(--label-primary)') + '" style="font-variant-numeric:tabular-nums;">' + escapeHtml(shortPhase) + '</text>' +
        '<text x="' + x.toFixed(1) + '" y="' + (H - 11) + '" text-anchor="middle" font-size="9.5" font-weight="500" fill="var(--label-secondary)" style="font-variant-numeric:tabular-nums;">' + escapeHtml(shortSem) + '</text>'
      );
    }).join('');

    var seriesHtml = metricsToPlot.map(function (m) {
      var pts = phases9.map(function (p, i) {
        var raw = Number(p[m.field]);
        var ratio = (raw - m.min) / (m.max - m.min || 1);
        var clamped = Math.max(0.02, Math.min(0.98, ratio));
        return {
          x: xForIdx(i),
          y: padT + (1 - clamped) * plotH,
          raw: raw,
          phase: p.phase
        };
      });
      var pathD = buildSmoothPath(pts);
      var areaHtml = '';
      if (singleMetric && pts.length > 1) {
        var baseY = padT + plotH;
        var areaD = pathD + ' L ' + pts[pts.length - 1].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' L ' + pts[0].x.toFixed(1) + ' ' + baseY.toFixed(1) + ' Z';
        areaHtml = '<path d="' + areaD + '" fill="' + m.color + '" fill-opacity="0.14"/>';
      }

      var dotsHtml = pts.map(function (pt, i) {
        var isSel = i === selIdx;
        var r = isSel ? 5.5 : 3.5;
        var labelHtml = singleMetric
          ? '<text x="' + pt.x.toFixed(1) + '" y="' + (pt.y - 10).toFixed(1) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="' + m.color + '" style="font-variant-numeric:tabular-nums;">' + escapeHtml(m.format(pt.raw)) + '</text>'
          : '';
        return (
          '<circle cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + (isSel ? m.color : 'var(--bg-surface)') + '" stroke="' + m.color + '" stroke-width="2.2"/>' +
          labelHtml
        );
      }).join('');

      return areaHtml + '<path d="' + pathD + '" fill="none" stroke="' + m.color + '" stroke-width="' + (singleMetric ? '3' : '2.3') + '" stroke-linecap="round"/>' + dotsHtml;
    }).join('');

    var hitWidth = n > 1 ? plotW / (n - 1) : plotW;
    var hitRectsHtml = phases9.map(function (p, i) {
      var cx = xForIdx(i);
      var rx = Math.max(0, cx - hitWidth / 2);
      return '<rect x="' + rx.toFixed(1) + '" y="' + padT + '" width="' + hitWidth.toFixed(1) + '" height="' + plotH + '" fill="transparent" style="cursor:pointer;" data-traj-phase-idx="' + i + '"><title>' + escapeHtml(p.phase + ' · ' + p.semester) + '</title></rect>';
    }).join('');

    var selPhase = phases9[selIdx];

    return [
      '<div class="rc-traj-chart-box">',
      '  <svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block;overflow:visible;" role="img" aria-label="Grafik Progresi Target 9 Fase (IPK, SKD, TOEFL, Riset, SHL, Jam Organisasi)">',
      gridHtml,
      xLabelsHtml,
      seriesHtml,
      hitRectsHtml,
      '  </svg>',
      '  <div class="rc-traj-readout" id="rc-traj-readout">',
      '    <div>',
      '      <span class="type-caption-2" style="color:var(--accent-primary);">Spotlight Fase Terpilih</span>',
      '      <div class="type-callout tabular-nums" style="font-weight:700;">' + escapeHtml(selPhase.phase) + ' &bull; ' + escapeHtml(selPhase.semester) + '</div>',
      '    </div>',
      '    <div class="rc-traj-readout-pills">',
      TRAJ_METRICS.map(function (m) {
        return '<span class="apple-pill tabular-nums" style="border-color:color-mix(in srgb,' + m.color + ' 35%,transparent);"><span style="width:7px;height:7px;border-radius:9999px;background:' + m.color + ';display:inline-block;"></span>' + escapeHtml(m.short) + ': <strong>' + escapeHtml(m.format(selPhase[m.field])) + '</strong></span>';
      }).join(''),
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function renderFocusListHtml(rawText) {
    if (!rawText) return '-';
    var parts = String(rawText).split('|').map(function (s) { return s.trim(); }).filter(Boolean);
    if (parts.length <= 1) return escapeHtml(rawText);
    return parts.map(function (pt, idx) {
      var prefix = idx === 0 ? 'Buy-Side / Riset:' : 'CPNS / Regulasi:';
      return '<div style="' + (idx > 0 ? 'margin-top:4px;padding-top:4px;border-top:0.5px dashed var(--separator);' : '') + '"><strong style="font-size:11px;color:var(--label-secondary);">' + prefix + '</strong> ' + escapeHtml(pt) + '</div>';
    }).join('');
  }

  function renderTrajectoryView(ctx) {
    var phases9 = ctx.phases9 || [];
    var dist = ctx.semesterDist || [];
    var selIdx = Math.min(Math.max(0, Number(_ganttState.selectedPhaseIdx) || 0), Math.max(0, phases9.length - 1));

    var metricButtons = [
      { key: 'ALL', label: 'Normalized % (6 Metrik)', color: 'var(--accent-primary)' }
    ].concat(TRAJ_METRICS.map(function (m) {
      return { key: m.key, label: m.label, color: m.color };
    }));

    var metricSelectorHtml = metricButtons.map(function (mb) {
      var act = (_ganttState.trajMetric || 'ALL') === mb.key;
      return '<button type="button" class="rc-filter-chip' + (act ? ' active' : '') + '" data-traj-metric="' + mb.key + '" aria-pressed="' + (act ? 'true' : 'false') + '">' +
        '<span style="width:7px;height:7px;border-radius:9999px;background:' + mb.color + ';display:inline-block;"></span>' +
        escapeHtml(mb.label) + '</button>';
    }).join('');

    var summaryStripHtml = [
      '<div class="rc-gantt-traj-strip" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-bottom:14px;">',
      '  <div class="apple-tile" style="padding:10px 12px;"><div class="type-caption-2" style="color:var(--label-secondary);">IPK Target</div><div class="type-headline tabular-nums" style="color:var(--accent-primary);margin-top:2px;">3,80 &rarr; 3,88</div></div>',
      '  <div class="apple-tile" style="padding:10px 12px;"><div class="type-caption-2" style="color:var(--label-secondary);">Tryout SKD</div><div class="type-headline tabular-nums" style="color:#5856D6;margin-top:2px;">310 &rarr; 460+</div></div>',
      '  <div class="apple-tile" style="padding:10px 12px;"><div class="type-caption-2" style="color:var(--label-secondary);">TOEFL ITP</div><div class="type-headline tabular-nums" style="color:#007AFF;margin-top:2px;">500 &rarr; 595+</div></div>',
      '  <div class="apple-tile" style="padding:10px 12px;"><div class="type-caption-2" style="color:var(--label-secondary);">Riset Ekuitas</div><div class="type-headline tabular-nums" style="color:#FF9500;margin-top:2px;">1 &rarr; 20+</div></div>',
      '  <div class="apple-tile" style="padding:10px 12px;"><div class="type-caption-2" style="color:var(--label-secondary);">SHL / Psikotes</div><div class="type-headline tabular-nums" style="color:#30B0C7;margin-top:2px;">55% &rarr; 90%</div></div>',
      '  <div class="apple-tile" style="padding:10px 12px;"><div class="type-caption-2" style="color:var(--label-secondary);">Org Cap Jam/Mgg</div><div class="type-headline tabular-nums" style="color:#AF52DE;margin-top:2px;">5 &rarr; 12 &rarr; 2</div></div>',
      '</div>'
    ].join('\n');

    var chartCardHtml = [
      '<section class="rc-bento-card" aria-label="Grafik Progresi Multi-Metrik">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--label-secondary);">Apple Keynote Multi-Metric Trajectory (Fase 1 – Fase 9)</div>',
      '      <h2 class="type-headline" style="margin-top:2px;">Lintasan Compounding Mastery: IPK, SKD, TOEFL, Riset &amp; Org Cap</h2>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      summaryStripHtml,
      '    <div class="rc-toolbar-chips" style="margin-bottom:12px;">' + metricSelectorHtml + '</div>',
      renderTrajectorySvg(phases9),
      '  </div>',
      '</section>'
    ].join('\n');

    var phaseCardsHtml = phases9.map(function (p, idx) {
      var isSel = idx === selIdx;
      var orgBadgeNote = p.orgHours >= 12 ? ' (Peak Cap)' : '';
      return [
        '<article class="rc-traj-phase-card' + (isSel ? ' is-selected' : '') + '" data-phase-card-idx="' + idx + '" tabindex="0" role="button">',
        '  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">',
        '    <div>',
        '      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">',
      '        <span class="apple-pill pill-blue tabular-nums">Fase ' + (idx + 1) + ' / ' + phases9.length + '</span>',
        '        <span class="apple-pill tabular-nums">' + escapeHtml(p.semester) + '</span>',
        '      </div>',
        '      <h3 class="type-headline" style="margin-top:6px;">' + escapeHtml(p.phase) + '</h3>',
        '    </div>',
        '  </div>',
        '  <div class="rc-traj-metrics-row">',
        '    <div class="rc-traj-metric-badge"><span>IPK</span><strong style="color:var(--accent-primary);">&ge; ' + Number(p.targetIPK).toFixed(2).replace('.', ',') + '</strong></div>',
        '    <div class="rc-traj-metric-badge"><span>SKD CAT</span><strong style="color:#5856D6;">' + escapeHtml(p.targetSKD) + '</strong></div>',
        '    <div class="rc-traj-metric-badge"><span>TOEFL</span><strong style="color:#007AFF;">' + escapeHtml(p.targetTOEFL) + '</strong></div>',
        '    <div class="rc-traj-metric-badge"><span>Riset</span><strong style="color:#FF9500;">' + escapeHtml(p.targetRiset) + '+</strong></div>',
        '    <div class="rc-traj-metric-badge"><span>SHL</span><strong style="color:#30B0C7;">' + escapeHtml(p.targetSHL) + '%</strong></div>',
        '    <div class="rc-traj-metric-badge"><span>Org Jam/Mgg</span><strong style="color:#AF52DE;">' + escapeHtml(p.orgHours) + ' j' + orgBadgeNote + '</strong></div>',
        '  </div>',
        '  <div class="rc-traj-pillar" style="--pillar-color:var(--accent-primary);">',
        '    <div class="rc-traj-pillar-title">Fokus Akademik</div>',
        '    <div>' + escapeHtml(p.focusAcademic) + '</div>',
        '  </div>',
        '  <div class="rc-traj-pillar" style="--pillar-color:var(--apple-blue);">',
        '    <div class="rc-traj-pillar-title">Fokus Riset &amp; Skill</div>',
        '    <div>' + renderFocusListHtml(p.focusSkill) + '</div>',
        '  </div>',
        '  <div class="rc-traj-pillar" style="--pillar-color:var(--apple-orange);">',
        '    <div class="rc-traj-pillar-title">Organisasi &amp; Sertifikasi</div>',
        '    <div>' + renderFocusListHtml(p.focusCert) + '</div>',
        '  </div>',
        '</article>'
      ].join('\n');
    }).join('\n');

    var phasesSectionHtml = [
      '<section aria-label="Kartu Milestone 9 Fase">',
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--label-secondary);">9-Phase Strategic Roadmap Cards</div>',
      '      <h2 class="type-title-3">9 Fase Transformasi (Des 2026 – Jun 2031)</h2>',
      '    </div>',
      '    <span class="apple-pill tabular-nums">' + phases9.length + ' Fase Terverifikasi</span>',
      '  </div>',
      '  <div class="rc-traj-phase-grid">',
      phaseCardsHtml,
      '  </div>',
      '</section>'
    ].join('\n');

    var maxTotal = 1;
    dist.forEach(function (d) {
      var tot = (Number(d.lombaCount) || 0) + (Number(d.sertifCount) || 0) + (Number(d.beasiswaCount) || 0);
      if (tot > maxTotal) maxTotal = tot;
    });

    var distRowsHtml = dist.map(function (d) {
      var l = Number(d.lombaCount) || 0;
      var s = Number(d.sertifCount) || 0;
      var b = Number(d.beasiswaCount) || 0;
      var tot = l + s + b;
      var pctL = (l / maxTotal) * 100;
      var pctS = (s / maxTotal) * 100;
      var pctB = (b / maxTotal) * 100;

      return [
        '<tr>',
        '  <td style="font-weight:700;white-space:nowrap;" class="tabular-nums">' + escapeHtml(d.sem) + '</td>',
        '  <td style="color:var(--label-secondary);white-space:nowrap;" class="tabular-nums">' + escapeHtml(d.period) + '</td>',
        '  <td class="num"><span class="apple-pill pill-orange tabular-nums">' + l + '</span></td>',
        '  <td class="num"><span class="apple-pill pill-blue tabular-nums">' + s + '</span></td>',
        '  <td class="num"><span class="apple-pill pill-pink tabular-nums">' + b + '</span></td>',
        '  <td class="num tabular-nums" style="font-weight:700;">' + tot + '</td>',
        '  <td style="min-width:170px;">',
        '    <div class="rc-dist-bar-track" title="Lomba: ' + l + ' &bull; Sertifikasi: ' + s + ' &bull; Beasiswa: ' + b + '">',
        '      <div class="rc-dist-seg" style="width:' + pctL.toFixed(1) + '%;background:var(--apple-orange);"></div>',
        '      <div class="rc-dist-seg" style="width:' + pctS.toFixed(1) + '%;background:var(--apple-blue);"></div>',
        '      <div class="rc-dist-seg" style="width:' + pctB.toFixed(1) + '%;background:var(--apple-pink);"></div>',
        '    </div>',
        '  </td>',
        '  <td style="font-size:12.5px;color:var(--label-secondary);min-width:260px;">' + escapeHtml(d.focusNote) + '</td>',
        '</tr>'
      ].join('\n');
    }).join('\n');

    var distSectionHtml = [
      '<section class="rc-bento-card" aria-label="Matriks Kepadatan Portofolio Semester">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--label-secondary);">7-Semester Portfolio Density Matrix (Sem 2–8)</div>',
      '      <h2 class="type-headline" style="margin-top:2px;">Distribusi Beban Lomba, Sertifikasi &amp; Beasiswa per Semester</h2>',
      '    </div>',
      '    <div style="display:flex;flex-wrap:wrap;gap:6px;">',
      '      <span class="apple-pill pill-orange">Lomba</span>',
      '      <span class="apple-pill pill-blue">Sertifikasi</span>',
      '      <span class="apple-pill pill-pink">Beasiswa</span>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body" style="padding-top:4px;">',
      '    <div class="rc-table-wrap" style="box-shadow:none;">',
      '      <table class="rc-table">',
      '        <thead>',
      '          <tr>',
      '            <th>Semester</th>',
      '            <th>Periode</th>',
      '            <th class="num">Lomba</th>',
      '            <th class="num">Sertif</th>',
      '            <th class="num">Beasiswa</th>',
      '            <th class="num">Total</th>',
      '            <th>Kepadatan</th>',
      '            <th>Fokus Strategis &amp; Catatan Audit</th>',
      '          </tr>',
      '        </thead>',
      '        <tbody>',
      distRowsHtml,
      '        </tbody>',
      '      </table>',
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');

    return chartCardHtml + '\n' + phasesSectionHtml + '\n' + distSectionHtml;
  }

  /* --------------------------------------------------------------------------
     10. Mode 3: Critical Path & Dependencies Architecture View
     -------------------------------------------------------------------------- */
  function renderCriticalPathView(ctx) {
    var criticalItems = [];
    ctx.filteredGroups.forEach(function (grp) {
      grp.rows.forEach(function (r) {
        if (r.isCritical) criticalItems.push({ group: grp, row: r });
      });
    });

    var critDone = criticalItems.filter(function (entry) {
      return getRowStatus(entry.row, ctx.itemStatuses) === 'completed';
    }).length;

    var pctDone = criticalItems.length > 0 ? Math.round((critDone / criticalItems.length) * 100) : 0;

    var bannerHtml = [
      '<section class="rc-bento-card" aria-label="Ringkasan Jalur Kritis">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--apple-red);">Critical Path &amp; Dependency Command</div>',
      '      <h2 class="type-headline" style="margin-top:2px;">Arsitektur Jalur Kritis: ' + criticalItems.length + ' Milestone Kunci &amp; ' + (ctx.dependencies.length || 6) + ' Rantai Prasyarat</h2>',
      '    </div>',
      '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
      '      <span class="apple-pill pill-blue tabular-nums">' + critDone + ' / ' + criticalItems.length + ' Kritis Selesai (' + pctDone + '%)</span>',
      '      <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-crit-open-matrix">Sorot di Matriks Gantt</button>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-progress-track" style="margin-bottom:14px;"><div class="rc-progress-fill" style="width:' + pctDone + '%;"></div></div>',
      '    <div class="rc-crit-timeline-list">',
      criticalItems.map(function (entry) {
        var row = entry.row;
        var grp = entry.group;
        var stKey = getRowStatus(row, ctx.itemStatuses);
        var stMeta = getStatusMeta(stKey);
        var isDone = stKey === 'completed';
        var phaseSummary = ctx.horizonColumns.filter(function (c) { return row.phases && row.phases[c.key]; }).map(function (c) {
          return '<span class="rc-phase-pill phase-' + escapeHtml(row.phases[c.key]) + '" style="width:auto;min-width:44px;height:20px;padding:0 6px;font-size:10px;border-radius:6px;">' + escapeHtml(c.label + ': ' + row.phases[c.key]) + '</span>';
        }).join(' ');

        return [
          '<div class="rc-crit-item-row' + (isDone ? ' is-completed' : '') + '" data-gantt-row-id="' + escapeHtml(row.id) + '" data-entity-type="' + escapeHtml(row.entityType) + '" data-entity-id="' + escapeHtml(row.entityId) + '" tabindex="0" role="button">',
          '  <div style="min-width:0;flex:1 1 220px;">',
          '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">',
          '      <span class="apple-pill tabular-nums" style="border-left:3px solid ' + grp.accent + ';">' + escapeHtml(row.id) + '</span>',
          '      <span class="apple-pill tabular-nums">' + escapeHtml(row.semester) + '</span>',
          '      <span class="rc-gantt-crit-badge">&#9733; Kritis</span>',
          (isDone ? '<span class="rc-gantt-done-badge">' + icon('check') + '<span>Selesai</span></span>' : '<span class="apple-pill ' + stMeta.pill + '">' + escapeHtml(stMeta.label) + '</span>'),
          '    </div>',
          '    <div style="font-size:13.5px;font-weight:700;color:var(--label-primary);">' + escapeHtml(row.name) + '</div>',
          '    <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + escapeHtml(row.careerPath + ' • ' + row.source) + '</div>',
          '  </div>',
          '  <div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;justify-content:flex-end;">' + phaseSummary + '</div>',
          '</div>'
        ].join('\n');
      }).join('\n'),
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');

    return renderDependenciesPanel(ctx) + '\n' + bannerHtml;
  }

  /* --------------------------------------------------------------------------
     11. Event Binding, ResizeObserver & Scroll-Shadow Sync
     -------------------------------------------------------------------------- */
  function cleanupGantt() {
    hidePhaseTooltip();
    if (_activeResizeObserver && typeof _activeResizeObserver.disconnect === 'function') {
      try { _activeResizeObserver.disconnect(); } catch (_) {}
      _activeResizeObserver = null;
    }
    if (_activeScrollTarget && _activeScrollHandler && typeof _activeScrollTarget.removeEventListener === 'function') {
      try { _activeScrollTarget.removeEventListener('scroll', _activeScrollHandler); } catch (_) {}
    }
    _activeScrollTarget = null;
    _activeScrollHandler = null;
  }

  function syncMatrixOverlays(rootEl) {
    if (!rootEl) return;
    var scrollEl = rootEl.querySelector('#rc-gantt-scroll');
    var tableEl = rootEl.querySelector('.rc-gantt-table');
    var svgEl = rootEl.querySelector('#rc-gantt-deps-layer');

    if (scrollEl) {
      scrollEl.classList.toggle('is-scrolled-x', (scrollEl.scrollLeft || 0) > 2);
    }
    positionTodayNeedle(rootEl);

    if (svgEl && tableEl) {
      if (_ganttState.showDeps) {
        svgEl.style.display = 'block';
        drawDependencies(svgEl, tableEl);
      } else {
        RC_SAFE_DOM.setSafeSvgContent(svgEl, '');
        svgEl.style.display = 'none';
      }
    }
  }

  function attachMatrixObservers(rootEl) {
    if (!rootEl) return;
    var scrollEl = rootEl.querySelector('#rc-gantt-scroll');
    var tableEl = rootEl.querySelector('.rc-gantt-table');

    if (scrollEl) {
      _activeScrollHandler = function () {
        scrollEl.classList.toggle('is-scrolled-x', (scrollEl.scrollLeft || 0) > 2);
      };
      scrollEl.addEventListener('scroll', _activeScrollHandler, { passive: true });
      _activeScrollTarget = scrollEl;
    }

    if (typeof global.ResizeObserver === 'function' && (scrollEl || tableEl)) {
      _activeResizeObserver = new global.ResizeObserver(function () {
        syncMatrixOverlays(rootEl);
      });
      if (scrollEl) _activeResizeObserver.observe(scrollEl);
      if (tableEl) _activeResizeObserver.observe(tableEl);
    }

    syncMatrixOverlays(rootEl);
    if (typeof global.requestAnimationFrame === 'function') {
      global.requestAnimationFrame(function () {
        syncMatrixOverlays(rootEl);
      });
    }
  }

  function bindMatrixAndDepsEvents(rootEl, store) {
    var ctx = getGanttContext(store);
    var matrixWrap = rootEl.querySelector('#rc-gantt-matrix-wrap');

    // Legend hover & click
    rootEl.querySelectorAll('[data-legend-phase]').forEach(function (btn) {
      var code = btn.getAttribute('data-legend-phase');
      btn.addEventListener('mouseenter', function () {
        if (matrixWrap && !_ganttState.activePhaseLegend) {
          matrixWrap.setAttribute('data-highlight-phase', code);
        }
      });
      btn.addEventListener('mouseleave', function () {
        if (matrixWrap && !_ganttState.activePhaseLegend) {
          matrixWrap.removeAttribute('data-highlight-phase');
        }
      });
      btn.addEventListener('click', function () {
        _ganttState.activePhaseLegend = (_ganttState.activePhaseLegend === code) ? null : code;
        renderFull(rootEl, store);
      });
    });

    var legendReset = rootEl.querySelector('#rc-gantt-legend-reset');
    if (legendReset) {
      legendReset.addEventListener('click', function () {
        _ganttState.activePhaseLegend = null;
        renderFull(rootEl, store);
      });
    }

    // Grouped Semester Header click -> jump/toggle year
    rootEl.querySelectorAll('[data-gantt-year-jump]').forEach(function (th) {
      th.addEventListener('click', function () {
        var yr = th.getAttribute('data-gantt-year-jump');
        _ganttState.yearFilter = (_ganttState.yearFilter === yr) ? 'ALL' : yr;
        renderFull(rootEl, store);
      });
    });

    // Collapsible Swimlane Accordions
    rootEl.querySelectorAll('[data-swimlane-toggle]').forEach(function (hdr) {
      var toggleSwimlane = function () {
        var key = hdr.getAttribute('data-swimlane-toggle');
        if (!key) return;
        _ganttState.collapsedSwimlanes[key] = !_ganttState.collapsedSwimlanes[key];
        renderFull(rootEl, store);
      };
      hdr.addEventListener('click', toggleSwimlane);
      hdr.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          toggleSwimlane();
        }
      });
    });

    // Reset all button in empty state
    var resetAll = rootEl.querySelector('#rc-gantt-reset-all');
    if (resetAll) {
      resetAll.addEventListener('click', function () {
        _ganttState.activeSwimlane = 'ALL';
        _ganttState.yearFilter = 'ALL';
        _ganttState.criticalOnly = false;
        _ganttState.activePhaseLegend = null;
        _ganttState.search = '';
        renderFull(rootEl, store);
      });
    }

    // Phase pill frosted tooltips
    rootEl.querySelectorAll('.rc-phase-pill[data-tip-name]').forEach(function (pill) {
      pill.addEventListener('mouseenter', function () { showPhaseTooltip(pill, ctx.legend); });
      pill.addEventListener('mouseleave', hidePhaseTooltip);
      pill.addEventListener('focus', function () { showPhaseTooltip(pill, ctx.legend); });
      pill.addEventListener('blur', hidePhaseTooltip);
    });

    // Row click / keyboard open Inspector (works for both Matrix rows and Critical Path rows!)
    rootEl.querySelectorAll('[data-gantt-row-id][data-entity-id]').forEach(function (tr) {
      var triggerOpen = function () {
        hidePhaseTooltip();
        var gId = tr.getAttribute('data-gantt-row-id');
        var eType = tr.getAttribute('data-entity-type');
        var eId = tr.getAttribute('data-entity-id');
        var payload = ctx.rowById[gId] || null;
        openInspector(eType, eId, payload);
      };
      tr.addEventListener('click', triggerOpen);
      tr.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          triggerOpen();
        }
      });
    });

    // Dependency cards hover highlight + click jump & Inspector
    rootEl.querySelectorAll('[data-dep-card][data-dep-id]').forEach(function (card) {
      var depId = card.getAttribute('data-dep-id');
      card.addEventListener('mouseenter', function () {
        if (_ganttState.activeDepId !== depId) {
          _ganttState.activeDepId = depId;
          syncMatrixOverlays(rootEl);
        }
      });
      card.addEventListener('mouseleave', function () {
        if (_ganttState.activeDepId === depId) {
          _ganttState.activeDepId = null;
          syncMatrixOverlays(rootEl);
        }
      });
    });

    rootEl.querySelectorAll('[data-dep-source-btn]').forEach(function (srcEl) {
      srcEl.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var eType = srcEl.getAttribute('data-jump-type');
        var eId = srcEl.getAttribute('data-jump-eid');
        var gId = srcEl.getAttribute('data-jump-gantt');
        if (gId) _ganttState.highlightedGanttId = gId;
        if (eType && eId) openInspector(eType, eId, ctx.rowById[gId] || null);
      });
    });

    rootEl.querySelectorAll('[data-jump-gantt]:not([data-dep-source-btn])').forEach(function (card) {
      var jumpToTarget = function () {
        var gId = card.getAttribute('data-jump-gantt');
        var eType = card.getAttribute('data-jump-type');
        var eId = card.getAttribute('data-jump-eid');
        var depId = card.getAttribute('data-dep-id');
        if (depId) _ganttState.activeDepId = depId;

        if (gId) {
          _ganttState.highlightedGanttId = gId;
          if (_ganttState.viewMode === 'matrix') {
            var rowEl = rootEl.querySelector('.rc-gantt-row[data-gantt-row-id="' + gId + '"]');
            if (!rowEl) {
              _ganttState.activeSwimlane = 'ALL';
              _ganttState.yearFilter = 'ALL';
              _ganttState.activePhaseLegend = null;
              _ganttState.search = '';
              _ganttState.collapsedSwimlanes = {};
              renderFull(rootEl, store);
              rowEl = rootEl.querySelector('.rc-gantt-row[data-gantt-row-id="' + gId + '"]');
            } else {
              rootEl.querySelectorAll('.rc-gantt-row.is-row-highlighted').forEach(function (el) {
                el.classList.remove('is-row-highlighted');
              });
              rowEl.classList.add('is-row-highlighted');
            }
            if (rowEl && typeof rowEl.scrollIntoView === 'function') {
              rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        }
        if (eType && eId) {
          openInspector(eType, eId, ctx.rowById[gId] || null);
        }
        showToast('Menyorot dependensi roadmap ' + (gId || eId));
      };

      card.addEventListener('click', jumpToTarget);
      card.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          jumpToTarget();
        }
      });
    });

    var critMatrixBtn = rootEl.querySelector('#rc-crit-open-matrix');
    if (critMatrixBtn) {
      critMatrixBtn.addEventListener('click', function () {
        _ganttState.viewMode = 'matrix';
        _ganttState.criticalOnly = true;
        renderFull(rootEl, store);
      });
    }

    if (_ganttState.viewMode === 'matrix') {
      attachMatrixObservers(rootEl);
    }
  }

  function updateDynamicRegion(rootEl, store) {
    var mount = rootEl.querySelector('#rc-gantt-dynamic-mount');
    if (!mount) {
      renderFull(rootEl, store);
      return;
    }
    cleanupGantt();

    var ctx = getGanttContext(store);
    if (_ganttState.viewMode === 'critical') {
      RC_SAFE_DOM.setSafeHtml(mount, renderCriticalPathView(ctx));
    } else {
      RC_SAFE_DOM.setSafeHtml(mount, renderLegendBar(ctx) + '\n' + renderGanttMatrix(ctx) + '\n' + renderDependenciesPanel(ctx));
    }

    var cellBadge = rootEl.querySelector('#rc-gantt-cell-count');
    if (cellBadge) cellBadge.textContent = String(ctx.populatedCellsTotal);

    var filteredPillEl = rootEl.querySelector('#rc-gantt-filtered-pill');
    if (filteredPillEl) {
      var totalAll = ctx.allRows.length || 41;
      if (ctx.filteredTotal !== totalAll) {
        filteredPillEl.className = 'rc-gantt-stat-note is-filtered';
        filteredPillEl.textContent = ctx.filteredTotal + ' tampil';
      } else {
        filteredPillEl.className = 'rc-gantt-stat-note';
        filteredPillEl.textContent = '41 / 41 Aktif';
      }
    }

    var clearBtnEl = rootEl.querySelector('#rc-gantt-search-clear');
    if (clearBtnEl && clearBtnEl.style) {
      clearBtnEl.style.display = _ganttState.search ? 'inline-flex' : 'none';
    }

    bindMatrixAndDepsEvents(rootEl, store);
  }

  function bindTrajectoryEvents(rootEl, store) {
    rootEl.querySelectorAll('[data-traj-metric]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _ganttState.trajMetric = btn.getAttribute('data-traj-metric') || 'ALL';
        renderFull(rootEl, store);
      });
    });

    function selectPhase(idx) {
      _ganttState.selectedPhaseIdx = idx;
      renderFull(rootEl, store);
    }

    rootEl.querySelectorAll('[data-traj-phase-idx]').forEach(function (rect) {
      rect.addEventListener('click', function () {
        var idx = Number(rect.getAttribute('data-traj-phase-idx'));
        if (Number.isFinite(idx)) selectPhase(idx);
      });
    });

    rootEl.querySelectorAll('[data-phase-card-idx]').forEach(function (card) {
      var activate = function () {
        var idx = Number(card.getAttribute('data-phase-card-idx'));
        if (Number.isFinite(idx)) selectPhase(idx);
      };
      card.addEventListener('click', activate);
      card.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          activate();
        }
      });
    });
  }

  /* --------------------------------------------------------------------------
     12. Primary Renderer & Public Module Registration
     -------------------------------------------------------------------------- */
  function renderFull(rootEl, store) {
    if (!rootEl) return;
    cleanupGantt();
    ensureGanttStyles();

    var ctx = getGanttContext(store);
    _lastRenderCtx = ctx;

    var headerAndKpis = renderHeaderAndKpis(ctx);
    var controlBar = renderStickyControlBar(ctx);
    var bodyHtml = '';

    if (_ganttState.viewMode === 'trajectory') {
      bodyHtml = '<div id="rc-gantt-dynamic-mount" class="rc-gantt-root">' + renderTrajectoryView(ctx) + '</div>';
    } else if (_ganttState.viewMode === 'critical') {
      bodyHtml = '<div id="rc-gantt-dynamic-mount" class="rc-gantt-root">' + renderCriticalPathView(ctx) + '</div>';
    } else {
      bodyHtml = [
        '<div id="rc-gantt-dynamic-mount" class="rc-gantt-root">',
        renderLegendBar(ctx),
        renderGanttMatrix(ctx),
        renderDependenciesPanel(ctx),
        '</div>'
      ].join('\n');
    }

    RC_SAFE_DOM.setSafeHtml(rootEl, '<div class="rc-gantt-root">' + headerAndKpis + '\n' + controlBar + '\n' + bodyHtml + '</div>');

    // Initialize Apple Sliding Segmented Control
    var segEl = rootEl.querySelector('#rc-gantt-mode-seg');
    if (segEl && global.RC_UI && typeof global.RC_UI.initSegmentedControl === 'function') {
      global.RC_UI.initSegmentedControl(segEl);
    }

    rootEl.querySelectorAll('[data-gantt-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextMode = btn.getAttribute('data-gantt-mode');
        if (nextMode && nextMode !== _ganttState.viewMode) {
          _ganttState.viewMode = nextMode;
          renderFull(rootEl, store);
        }
      });
    });

    if (_ganttState.viewMode === 'trajectory') {
      bindTrajectoryEvents(rootEl, store);
      return;
    }

    // Top Sticky Control Bar Bindings
    var depsBtn = rootEl.querySelector('#rc-gantt-deps-toggle');
    if (depsBtn) {
      depsBtn.addEventListener('click', function () {
        _ganttState.showDeps = !_ganttState.showDeps;
        depsBtn.classList.toggle('active', _ganttState.showDeps);
        depsBtn.setAttribute('aria-pressed', _ganttState.showDeps ? 'true' : 'false');
        syncMatrixOverlays(rootEl);
      });
    }

    var critBtn = rootEl.querySelector('#rc-gantt-critical-btn');
    if (critBtn) {
      critBtn.addEventListener('click', function () {
        _ganttState.criticalOnly = !_ganttState.criticalOnly;
        renderFull(rootEl, store);
      });
    }

    rootEl.querySelectorAll('[data-gantt-horizon]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextH = btn.getAttribute('data-gantt-horizon');
        if (nextH && nextH !== _ganttState.horizon) {
          _ganttState.horizon = nextH;
          renderFull(rootEl, store);
        }
      });
    });

    var zoomSelect = rootEl.querySelector('#rc-gantt-zoom-select');
    if (zoomSelect) {
      zoomSelect.addEventListener('change', function () {
        var nextZ = zoomSelect.value;
        if (nextZ && ZOOM_WIDTHS[nextZ] && nextZ !== _ganttState.zoom) {
          _ganttState.zoom = nextZ;
          renderFull(rootEl, store);
        }
      });
    }

    rootEl.querySelectorAll('[data-gantt-zoom]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextZ = btn.getAttribute('data-gantt-zoom');
        if (nextZ && nextZ !== _ganttState.zoom) {
          _ganttState.zoom = nextZ;
          renderFull(rootEl, store);
        }
      });
    });

    rootEl.querySelectorAll('[data-gantt-swimlane]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _ganttState.activeSwimlane = btn.getAttribute('data-gantt-swimlane') || 'ALL';
        renderFull(rootEl, store);
      });
    });

    rootEl.querySelectorAll('[data-gantt-year]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _ganttState.yearFilter = btn.getAttribute('data-gantt-year') || 'ALL';
        renderFull(rootEl, store);
      });
    });

    var searchInput = rootEl.querySelector('#rc-gantt-search');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        _ganttState.search = searchInput.value || '';
        updateDynamicRegion(rootEl, store);
      });
    }

    var clearBtn = rootEl.querySelector('#rc-gantt-search-clear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        _ganttState.search = '';
        renderFull(rootEl, store);
      });
    }

    bindMatrixAndDepsEvents(rootEl, store);
  }

  /* --------------------------------------------------------------------------
     13. Public Contracts: window.RC_GANTT & window.RC_VIEWS.gantt
     -------------------------------------------------------------------------- */
  global.RC_GANTT = {
    state: _ganttState,
    drawDependencies: drawDependencies,
    render: renderFull
  };

  global.RC_VIEWS = global.RC_VIEWS || {};
  global.RC_VIEWS.gantt = function (rootEl, store) {
    global.RC_GANTT.render(rootEl, store);
    return function cleanup() {
      cleanupGantt();
    };
  };
  global.RC_VIEWS.gantt._state = _ganttState;
})(typeof window !== 'undefined' ? window : globalThis);
