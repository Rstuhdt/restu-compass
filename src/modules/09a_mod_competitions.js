/* ==========================================================================
   RESTU COMPASS · Module 04: Competition Database (Apple HIG Edition)
   Replaces / upgrades window.RC_VIEWS.competitions after 09_mod_databases.js.
   Features:
     - Zona A: Hall of Fame KEC 2026 Hero Card + 4 KPI Cards (tabular-nums)
     - Zona B: Sticky Glass Search, Multi-Filter (Status, Semester, Sumber, Track),
               Sort Dropdown, 3-Mode View Switcher, + Tambah Lomba, Export CSV
     - Zona C: 10-Col Table View, 3/2/1-Col Card Grid w/ Mini Score Ring,
               5-Column Semester Board (3-4-4-3-3 = 17) + Collapsible Shelf
     - Full integration with RC_DATA.competitions, RC_STORE.customCompetitions,
       RC_STORE.compChecklists, RC_STORE.itemStatuses, RC_INSPECTOR, & Quick Timebox
   ========================================================================== */
(function (global) {
  'use strict';

  global.RC_VIEWS = global.RC_VIEWS || {};

  /* ------------------------------------------------------------------------
     1. Idempotent Module Stylesheet (<style id="rc-style-competitions">)
     ------------------------------------------------------------------------ */
  function ensureCompetitionStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('rc-style-competitions')) return;

    /* Style block extracted to src/styles/mod_competitions.css (strict CSP style-src self) */
  }

  /* ------------------------------------------------------------------------
     2. Persistent Module Filter/View State
     ------------------------------------------------------------------------ */
  var _state = {
    statusFilter: 'ALL',    // 'ALL' | 'TERPILIH' | 'TERCAPAI' | 'OPSIONAL'
    semesterFilter: 'ALL',  // 'ALL' | 'SEM_2' | 'SEM_3' | 'SEM_4' | 'SEM_5' | 'SEM_6' | 'OPSIONAL'
    sourceFilter: 'ALL',    // 'ALL' | 'SINERGI' | 'RESTU' | 'TIM'
    search: '',
    sort: 'rank',           // 'rank' | 'fit' | 'urgency' | 'impact' | 'semester'
    viewMode: (typeof window !== 'undefined' && window.innerWidth < 768) ? 'cards' : 'table',
    shelfExpanded: false
  };

  var _activeCleanup = null;

  var STATUS_OPTIONS = [
    { key: 'planned', label: 'Planned' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'completed', label: 'Completed' },
    { key: 'archived', label: 'Archived' }
  ];

  var KANBAN_COLS = [
    { key: 'SEM_2', title: 'Sem 2 (2027)', sub: 'Feb–Jul 2027 • Fondasi', accent: 'var(--apple-blue)' },
    { key: 'SEM_3', title: 'Sem 3 (2027)', sub: 'Agu–Des 2027 • Ekspansi', accent: 'var(--apple-indigo)' },
    { key: 'SEM_4', title: 'Sem 4 (2028)', sub: '2028 • Puncak Nasional', accent: 'var(--accent-primary)' },
    { key: 'SEM_5', title: 'Sem 5 (2028)', sub: '2028 • Riset & Global', accent: 'var(--apple-orange)' },
    { key: 'SEM_6', title: 'Sem 6 (2029)', sub: '2029 • Pajak & Ekuitas', accent: 'var(--apple-purple)' }
  ];

  /* ------------------------------------------------------------------------
     3. Safe Core UI & Store Helpers
     ------------------------------------------------------------------------ */
  function ui() { return global.RC_UI || {}; }
  function icons() { return global.RC_ICONS || {}; }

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

  function fmtNum(n, decimals) {
    var v = Number(n);
    if (!Number.isFinite(v)) return '-';
    var d = typeof decimals === 'number' ? decimals : 0;
    return v.toFixed(d).replace('.', ',');
  }

  function toast(msg, type) {
    var U = ui();
    if (typeof U.showToast === 'function') U.showToast(msg, type);
  }

  function trackBadges(tracks) {
    var U = ui();
    if (typeof U.trackBadgeHtml === 'function') return U.trackBadgeHtml(tracks);
    if (!Array.isArray(tracks) || !tracks.length) return '<span class="apple-pill">Umum</span>';
    return tracks.map(function (t) {
      return '<span class="apple-pill">' + esc(t) + '</span>';
    }).join(' ');
  }

  function trackName(t) {
    var U = ui();
    if (typeof U.trackLabel === 'function') return U.trackLabel(t);
    return String(t || 'Semua Jalur');
  }

  function matchesTrack(tracks, filterTrack) {
    var filter = filterTrack || 'ALL';
    if (filter === 'ALL') return true;
    var U = ui();
    if (typeof U.matchesGlobalTrack === 'function') {
      return U.matchesGlobalTrack(tracks, filter);
    }
    if (!Array.isArray(tracks)) return false;
    return tracks.indexOf(filter) !== -1;
  }

  function resolveStore(storeArg) {
    if (storeArg && typeof storeArg.getState === 'function') return storeArg;
    if (global.RC_STORE && typeof global.RC_STORE.getState === 'function') return global.RC_STORE;
    return null;
  }

  function readState(store) {
    if (store && typeof store.getState === 'function') return store.getState() || {};
    if (store && typeof store === 'object') return store;
    return { globalTrackFilter: 'ALL', itemStatuses: {}, compChecklists: {}, customCompetitions: [], theme: 'light' };
  }

  function openInspector(type, id) {
    if (global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
      global.RC_INSPECTOR.open(type, id);
    }
  }

  /* ------------------------------------------------------------------------
     4. Data Normalization, Scoring, Progress & Filtering Logic
     ------------------------------------------------------------------------ */
  function computeFitScore(urgency, impact) {
    var u = Math.min(100, Math.max(1, Number(urgency) || 0));
    var i = Math.min(100, Math.max(1, Number(impact) || 0));
    return Math.round((0.3 * u + 0.5 * i + 20) * 10) / 10;
  }

  function getAllCompetitions(store) {
    var data = global.RC_DATA || {};
    var st = readState(store);
    var base = Array.isArray(data.competitions) ? data.competitions : [];
    var extra = Array.isArray(st.customCompetitions) ? st.customCompetitions : [];

    var normalizedBase = base.map(function (c, idx) {
      var u = Number(c.urgencyScore);
      var imp = Number(c.impactScore);
      return Object.assign({}, c, {
        rank: Number(c.rank) || (idx + 1),
        fitScore: Number.isFinite(Number(c.fitScore)) ? Number(c.fitScore) : computeFitScore(u, imp),
        tracks: Array.isArray(c.tracks) ? c.tracks.slice() : [],
        isCustom: false
      });
    });

    var maxRank = normalizedBase.reduce(function (m, c) {
      return Math.max(m, Number(c.rank) || 0);
    }, 0);

    var normalizedExtra = extra.map(function (c, idx) {
      var u = Number(c.urgencyScore) || 80;
      var imp = Number(c.impactScore) || 85;
      var targetSem = c.targetSemester ? String(c.targetSemester) : 'Opsional';
      var gStatus = c.ganttStatus ? String(c.ganttStatus).toUpperCase() : (/opsional/i.test(targetSem) ? 'OPSIONAL' : 'TERPILIH');
      var gRaw = c.ganttRaw;
      if (!gRaw) {
        if (gStatus === 'TERCAPAI') gRaw = 'SELESAI / JUARA';
        else if (gStatus === 'OPSIONAL') gRaw = 'OPSIONAL (KUSTOM)';
        else gRaw = 'TERPILIH ' + targetSem.toUpperCase();
      }
      var tracksArr = Array.isArray(c.tracks) ? c.tracks.slice() : (c.tracks ? [String(c.tracks)] : ['TRACK_1']);
      return {
        id: String(c.id || ('COMP-USR-' + (idx + 1))),
        rank: Number(c.rank) || (maxRank + idx + 1),
        name: String(c.name || 'Kompetisi Baru'),
        organizer: String(c.organizer || 'Penyelenggara Kustom'),
        source: String(c.source || 'Restu Pribadi'),
        careerPathRaw: c.careerPathRaw || tracksArr.map(trackName).join(', '),
        tracks: tracksArr,
        targetSemester: targetSem,
        scheduleWindow: String(c.scheduleWindow || 'Jadwal fleksibel / kustom'),
        ganttStatus: gStatus,
        ganttRaw: String(gRaw),
        statusLabel: c.statusLabel || (gStatus === 'OPSIONAL' ? 'Opsional' : 'Aktif ' + targetSem),
        costAndBenefit: String(c.costAndBenefit || 'Gratis | Portofolio kompetisi'),
        detailsAndRubric: String(c.detailsAndRubric || 'Kompetisi tambahan yang disimpan oleh pengguna.'),
        urgencyScore: u,
        impactScore: imp,
        fitScore: Number.isFinite(Number(c.fitScore)) ? Number(c.fitScore) : computeFitScore(u, imp),
        url: String(c.url || ''),
        isCustom: true
      };
    });

    return normalizedBase.concat(normalizedExtra);
  }

  function getCompProgress(item, st) {
    var statusMap = (st && st.itemStatuses) || {};
    var chkMap = (st && st.compChecklists) || {};
    var status = statusMap[item.id] || (item.ganttStatus === 'TERCAPAI' ? 'completed' : 'planned');
    var entry = chkMap[item.id];
    var stage;
    var steps;

    if (entry && typeof entry === 'object') {
      stage = entry.stage || (status === 'completed' ? 'Winner' : (status === 'in_progress' ? 'Drafting' : 'Planned'));
      steps = Array.isArray(entry.steps) ? entry.steps.slice(0, 5).map(Boolean) : [false, false, false, false, false];
    } else {
      stage = status === 'completed' ? 'Winner' : (status === 'in_progress' ? 'Drafting' : 'Planned');
      steps = [false, false, false, false, false];
    }
    while (steps.length < 5) steps.push(false);
    var doneCount = steps.filter(Boolean).length;

    return {
      status: status,
      stage: stage,
      steps: steps,
      doneCount: doneCount,
      totalCount: 5,
      pct: Math.round((doneCount / 5) * 100)
    };
  }

  function getBoardSemesterKey(item) {
    if (!item) return 'OPSIONAL';
    var gStatus = String(item.ganttStatus || '').toUpperCase();
    var gRaw = String(item.ganttRaw || '').toUpperCase();
    var tSem = String(item.targetSemester || '').toUpperCase();

    if (gStatus === 'TERCAPAI' || gRaw.indexOf('SELESAI') !== -1 || gRaw.indexOf('JUARA') !== -1) {
      return 'HOF';
    }
    if (gStatus === 'OPSIONAL' || gRaw.indexOf('OPSIONAL') !== -1 || tSem.indexOf('OPSIONAL') !== -1) {
      return 'OPSIONAL';
    }
    var mRaw = gRaw.match(/SEM\s*([2-6])/);
    if (mRaw) return 'SEM_' + mRaw[1];
    var mSem = tSem.match(/SEM\s*([2-6])/);
    if (mSem) return 'SEM_' + mSem[1];
    return 'OPSIONAL';
  }

  function matchesStatusFilter(item, statusFilter, st) {
    if (!statusFilter || statusFilter === 'ALL') return true;
    var prog = getCompProgress(item, st);
    if (statusFilter === 'TERCAPAI') {
      return item.ganttStatus === 'TERCAPAI' || prog.status === 'completed' || prog.stage === 'Winner';
    }
    return item.ganttStatus === statusFilter;
  }

  function matchesSemesterFilter(item, semFilter) {
    if (!semFilter || semFilter === 'ALL') return true;
    var gStatus = String(item.ganttStatus || '').toUpperCase();
    var tSem = String(item.targetSemester || '');
    if (semFilter === 'OPSIONAL') {
      return gStatus === 'OPSIONAL' || /opsional/i.test(tSem);
    }
    var primary = getBoardSemesterKey(item);
    if (primary === semFilter) return true;
    if (gStatus !== 'OPSIONAL' && /sem\s*2\s*[-–]\s*3/i.test(tSem)) {
      return semFilter === 'SEM_2' || semFilter === 'SEM_3';
    }
    return false;
  }

  function matchesSourceFilter(item, sourceFilter) {
    if (!sourceFilter || sourceFilter === 'ALL') return true;
    var src = String(item.source || '').toLowerCase();
    if (sourceFilter === 'SINERGI') return src.indexOf('sinergi') !== -1;
    if (sourceFilter === 'RESTU') return src.indexOf('restu pribadi') !== -1;
    if (sourceFilter === 'TIM') return src.indexOf('tim insan airlangga') !== -1;
    return true;
  }

  function semesterOrderWeight(item) {
    var tSem = String(item.targetSemester || '').toUpperCase();
    var gStatus = String(item.ganttStatus || '').toUpperCase();
    if (gStatus === 'TERCAPAI' || tSem.indexOf('2026') !== -1 || /SEM\s*1\b/.test(tSem)) return 1;
    if (gStatus === 'OPSIONAL' || tSem.indexOf('OPSIONAL') !== -1) return 90;
    var bKey = getBoardSemesterKey(item);
    if (bKey === 'SEM_2') return /2\s*[-–]\s*3/.test(tSem) ? 2.5 : 2;
    if (bKey === 'SEM_3') return 3;
    if (bKey === 'SEM_4') return 4;
    if (bKey === 'SEM_5') return 5;
    if (bKey === 'SEM_6') return 6;
    return 95;
  }

  function buildSearchHaystack(it) {
    var trackNames = (it.tracks || []).map(trackName).join(' ');
    return [
      it.id,
      '#' + it.rank,
      it.name,
      it.organizer,
      it.source,
      it.careerPathRaw,
      it.targetSemester,
      it.scheduleWindow,
      it.ganttStatus,
      it.ganttRaw,
      it.costAndBenefit,
      it.detailsAndRubric,
      (it.tracks || []).join(' '),
      trackNames
    ].join(' ').toLowerCase();
  }

  function filterAndSortItems(allItems, st) {
    var q = String(_state.search || '').trim().toLowerCase();
    var globalTrack = (st && st.globalTrackFilter) || 'ALL';

    var filtered = allItems.filter(function (item) {
      if (!matchesTrack(item.tracks, globalTrack)) return false;
      if (!matchesStatusFilter(item, _state.statusFilter, st)) return false;
      if (!matchesSemesterFilter(item, _state.semesterFilter)) return false;
      if (!matchesSourceFilter(item, _state.sourceFilter)) return false;
      if (q) {
        var hay = buildSearchHaystack(item);
        var tokens = q.split(/\s+/).filter(Boolean);
        for (var i = 0; i < tokens.length; i++) {
          if (hay.indexOf(tokens[i]) === -1) return false;
        }
      }
      return true;
    });

    var sortKey = _state.sort || 'rank';
    return filtered.slice().sort(function (a, b) {
      if (sortKey === 'fit') {
        return (b.fitScore - a.fitScore) || (a.rank - b.rank);
      }
      if (sortKey === 'urgency') {
        return (b.urgencyScore - a.urgencyScore) || (b.fitScore - a.fitScore) || (a.rank - b.rank);
      }
      if (sortKey === 'impact') {
        return (b.impactScore - a.impactScore) || (b.fitScore - a.fitScore) || (a.rank - b.rank);
      }
      if (sortKey === 'semester') {
        return (semesterOrderWeight(a) - semesterOrderWeight(b)) || (a.rank - b.rank);
      }
      return (a.rank || 999) - (b.rank || 999);
    });
  }

  /* ------------------------------------------------------------------------
     5. Visual Formatting & Micro-Component Builders
     ------------------------------------------------------------------------ */
  function ganttPillClass(item) {
    var s = String(item.ganttStatus || '').toUpperCase();
    if (s === 'TERCAPAI') return 'pill-green';
    if (s === 'TERPILIH') return 'pill-blue';
    if (s === 'OPSIONAL') return 'pill-orange';
    return '';
  }

  function sourcePillClass(source) {
    var s = String(source || '').toLowerCase();
    if (s.indexOf('tercapai') !== -1) return 'pill-green';
    if (s.indexOf('timeline restu') !== -1) return 'pill-teal';
    if (s.indexOf('sinergi') !== -1) return 'pill-indigo';
    if (s.indexOf('restu pribadi') !== -1) return 'pill-purple';
    if (s.indexOf('tim insan') !== -1) return 'pill-blue';
    return '';
  }

  function stagePillClass(stage) {
    if (stage === 'Winner') return 'pill-green';
    if (stage === 'Finalist') return 'pill-purple';
    if (stage === 'Drafting') return 'pill-blue';
    if (stage === 'Registering') return 'pill-orange';
    return '';
  }

  function extractRubricMeta(item) {
    var rubric = String(item.detailsAndRubric || '');
    var costBenefit = String(item.costAndBenefit || '');
    var source = String(item.source || '');
    var parts = costBenefit.split('|');
    var costPart = (parts[0] || '').trim();
    var rewardPart = (parts.slice(1).join(' | ') || '').trim();
    var ruleTags = [];

    if (/ketua.*akuntansi|ketua.*feb|wajib akuntansi|s1 akuntansi/i.test(rubric)) {
      ruleTags.push({ label: 'Ketua wajib Akuntansi/FEB', cls: 'pill-orange' });
    } else {
      var teamMatch = rubric.match(/((?:tim|maks)\s*\d+(?:-\d+)?\s*mhs[^.;,]*)/i);
      if (teamMatch) {
        ruleTags.push({ label: teamMatch[1].trim(), cls: 'pill-indigo' });
      }
    }

    if (/turnitin\s*<=?\s*25%/i.test(rubric)) {
      ruleTags.push({ label: 'Turnitin <= 25%', cls: 'pill-purple' });
    }

    if (/ipk\s*>=?\s*3[,.]0/i.test(rubric)) {
      ruleTags.push({ label: 'IPK >= 3,00', cls: 'pill-blue' });
    }

    if (/timeline restu|pasca-brevet|sem 6 sesuai restu/i.test(source + ' ' + rubric)) {
      ruleTags.push({ label: 'Timeline Restu · Sem 6 pasca Brevet AB', cls: 'pill-teal' });
    }

    if (item.ganttStatus === 'TERCAPAI') {
      ruleTags.push({ label: 'Juara 1 (2026)', cls: 'pill-green' });
    }

    var isFree = /gratis|beasiswa/i.test(costPart || 'Gratis');
    var costTag = { label: costPart || 'Gratis', cls: isFree ? 'pill-green' : 'pill-orange' };
    var allTags = ruleTags.concat([costTag]);

    return {
      costPart: costPart || 'Gratis',
      costPillHtml: '<span class="apple-pill ' + costTag.cls + '">' + esc(costTag.label) + '</span>',
      rewardText: rewardPart || costBenefit,
      tags: allTags,
      ruleTags: ruleTags,
      ruleTagsHtml: ruleTags.map(function (t) {
        return '<span class="apple-pill ' + t.cls + '">' + esc(t.label) + '</span>';
      }).join(' '),
      tagsHtml: allTags.map(function (t) {
        return '<span class="apple-pill ' + t.cls + '">' + esc(t.label) + '</span>';
      }).join(' ')
    };
  }

  function renderScoreRingSvg(score) {
    var val = Math.max(0, Math.min(100, Number(score) || 0));
    var r = 17;
    var circ = 2 * Math.PI * r;
    var offset = circ * (1 - val / 100);
    var color = val >= 94 ? 'var(--accent-primary)' : (val >= 90 ? 'var(--apple-blue)' : 'var(--apple-orange)');
    var displayVal = Number.isInteger(val) ? String(val) : val.toFixed(1);

    return (
      '<div class="rc-comp-ring-wrap" title="Skor [Auto]: ' + esc(displayVal) + ' / 100">' +
      '  <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">' +
      '    <circle cx="23" cy="23" r="' + r + '" fill="none" stroke="var(--bg-surface-tertiary)" stroke-width="3.5" />' +
      '    <circle cx="23" cy="23" r="' + r + '" fill="none" stroke="' + color + '" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="' + circ.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" />' +
      '  </svg>' +
      '  <span class="rc-comp-ring-val tabular-nums">' + esc(displayVal) + '</span>' +
      '</div>'
    );
  }

  function renderGoldTrophySvg() {
    return (
      '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '  <defs>' +
      '    <linearGradient id="rc-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">' +
      '      <stop offset="0%" stop-color="#FFD60A"/>' +
      '      <stop offset="55%" stop-color="#FF9F0A"/>' +
      '      <stop offset="100%" stop-color="#B87400"/>' +
      '    </linearGradient>' +
      '  </defs>' +
      '  <path d="M7 4h10v5a5 5 0 0 1-10 0V4z" fill="url(#rc-gold-grad)" stroke="#9A6700" stroke-width="1.2"/>' +
      '  <path d="M7 6H4.5a1.5 1.5 0 0 0-1.5 1.5v1A3.5 3.5 0 0 0 6.5 12H7" stroke="#B87400" stroke-width="1.6" stroke-linecap="round"/>' +
      '  <path d="M17 6h2.5A1.5 1.5 0 0 1 21 7.5v1A3.5 3.5 0 0 1 17.5 12H17" stroke="#B87400" stroke-width="1.6" stroke-linecap="round"/>' +
      '  <line x1="12" y1="14" x2="12" y2="18.5" stroke="#B87400" stroke-width="1.8" stroke-linecap="round"/>' +
      '  <rect x="8" y="18.5" width="8" height="2.5" rx="1.2" fill="url(#rc-gold-grad)" stroke="#9A6700" stroke-width="1"/>' +
      '</svg>'
    );
  }

  function renderProgressMiniHtml(prog) {
    var segs = prog.steps.map(function (done) {
      return '<span class="rc-comp-step-seg' + (done ? ' is-done' : '') + '"></span>';
    }).join('');
    return (
      '<div class="rc-comp-step-wrap">' +
      '  <div class="rc-comp-step-head">' +
      '    <span class="apple-pill ' + stagePillClass(prog.stage) + '" style="padding:1px 7px;font-size:10.5px;">' + esc(prog.stage) + '</span>' +
      '    <span class="tabular-nums" style="font-weight:600;color:var(--label-secondary);">' + prog.doneCount + '/5</span>' +
      '  </div>' +
      '  <div class="rc-comp-step-bars" aria-label="Progres ' + prog.doneCount + ' dari 5 langkah">' + segs + '</div>' +
      '</div>'
    );
  }

  function renderStatusSelectHtml(id, status, title) {
    var stKey = status || 'planned';
    return (
      '<select class="rc-comp-status-select is-' + esc(stKey) + ' rc-no-inspect" ' +
      'data-status-select="' + esc(id) + '" aria-label="Status ' + esc(title || id) + '">' +
      STATUS_OPTIONS.map(function (opt) {
        return '<option value="' + opt.key + '"' + (stKey === opt.key ? ' selected' : '') + '>' + opt.label + '</option>';
      }).join('') +
      '</select>'
    );
  }

  function renderExternalLinkHtml(url, label) {
    if (!url || !/^https?:\/\//i.test(String(url))) {
      return '<span class="type-footnote" style="color:var(--label-tertiary);">-</span>';
    }
    var I = icons();
    return (
      '<a href="' + esc(RC_SAFE_DOM.sanitizeUrl(url)) + '" target="_blank" rel="noopener noreferrer nofollow" ' +
      'class="apple-btn apple-btn-secondary apple-btn-sm rc-no-inspect" data-ext-link="1" ' +
      'title="Buka portal resmi">' +
      (label ? '<span>' + esc(label) + '</span>' : '') +
      (I.externalLink || '↗') +
      '</a>'
    );
  }

  function renderDeleteCustomBtn(item) {
    if (!item || !item.isCustom) return '';
    var I = icons();
    return (
      '<button type="button" class="apple-btn apple-btn-danger apple-btn-sm rc-no-inspect" ' +
      'data-comp-delete="' + esc(item.id) + '" title="Hapus kompetisi kustom" aria-label="Hapus ' + esc(item.name) + '">' +
      (I.trash || 'Hapus') +
      '</button>'
    );
  }

  /* ------------------------------------------------------------------------
     6. Zona A Builders: 4 KPI Cards
     ------------------------------------------------------------------------ */
  function buildKpiCardsHtml(allItems, st) {
    var customCount = allItems.filter(function (x) { return x.isCustom; }).length;
    var activeGanttCount = allItems.filter(function (x) { return x.ganttStatus === 'TERPILIH'; }).length;
    var wonCount = allItems.filter(function (x) {
      var p = getCompProgress(x, st);
      return x.ganttStatus === 'TERCAPAI' || p.status === 'completed' || p.stage === 'Winner';
    }).length;
    var opsionalCount = allItems.filter(function (x) { return x.ganttStatus === 'OPSIONAL'; }).length;

    var kpis = [
      {
        label: 'Total Kompetisi',
        value: String(allItems.length),
        badge: customCount > 0 ? ('+' + customCount + ' Kustom') : 'Terverifikasi',
        badgeCls: customCount > 0 ? 'pill-indigo' : 'pill-green',
        sub: activeGanttCount + ' Gantt • 1 Juara KEC • ' + opsionalCount + ' Opsional'
      },
      {
        label: 'Aktif di Gantt (Sem 2–6)',
        value: String(activeGanttCount),
        badge: 'Sem 2–6',
        badgeCls: 'pill-blue',
        sub: 'Distribusi anti-bentrok 3–4–4–3–3'
      },
      {
        label: 'Trofi Nasional Diraih',
        value: String(wonCount),
        badge: 'KEC 2026',
        badgeCls: 'pill-green',
        sub: 'Juara 1 KEC Kemenkeu & status selesai'
      },
      {
        label: 'Cadangan Opsional Sinergi',
        value: String(opsionalCount),
        badge: 'Fleksibel',
        badgeCls: 'pill-orange',
        sub: 'Cadangan strategis saat jadwal longgar'
      }
    ];

    return (
      '<div class="rc-kpi-grid" data-comp-kpis="1">' +
      kpis.map(function (k) {
        return (
          '<div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">' +
          '  <div class="rc-kpi-head">' +
          '    <span class="type-caption-2" style="color:var(--label-secondary);">' + esc(k.label) + '</span>' +
          '    <span class="apple-pill ' + esc(k.badgeCls) + '">' + esc(k.badge) + '</span>' +
          '  </div>' +
          '  <div class="rc-kpi-value tabular-nums">' + esc(k.value) + '</div>' +
          '  <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">' + esc(k.sub) + '</div></div></div>' +
          '</div>'
        );
      }).join('') +
      '</div>'
    );
  }

  /* ------------------------------------------------------------------------
     7. Zona C Renderers: Table View, Card Grid View, Semester Board
     ------------------------------------------------------------------------ */
  function renderTableView(list, st) {
    var rowsHtml = list.map(function (it) {
      var prog = getCompProgress(it, st);
      var rubricMeta = extractRubricMeta(it);
      var isHof = it.ganttStatus === 'TERCAPAI';
      return (
        '<tr class="is-clickable' + (isHof ? ' is-hof-row' : '') + '" data-inspect-id="' + esc(it.id) + '" tabindex="0">' +
        '  <td class="tabular-nums" style="white-space:nowrap;">' +
        '    <div style="font-weight:700;font-size:13.5px;">#' + esc(it.rank) + '</div>' +
        (it.isCustom ? '<span class="apple-pill pill-indigo" style="margin-top:4px;font-size:10px;padding:1px 6px;">Kustom</span>' : '') +
        '  </td>' +
        '  <td style="min-width:185px;max-width:240px;">' +
        '    <div style="font-weight:600;color:var(--label-primary);line-height:1.35;">' + esc(it.name) + '</div>' +
        '    <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(it.organizer) + '</div>' +
        '  </td>' +
        '  <td style="min-width:120px;max-width:165px;">' +
        '    <span class="apple-pill ' + sourcePillClass(it.source) + '">' + esc(it.source) + '</span>' +
        '  </td>' +
        '  <td style="min-width:125px;max-width:165px;">' +
        '    <div class="tabular-nums" style="font-weight:600;font-size:12.5px;">' + esc(it.targetSemester) + '</div>' +
        '    <div class="type-footnote tabular-nums" style="color:var(--label-secondary);margin-top:2px;">' + esc(it.scheduleWindow) + '</div>' +
        '  </td>' +
        '  <td style="white-space:nowrap;">' +
        '    <span class="apple-pill ' + ganttPillClass(it) + ' tabular-nums">' + esc(it.ganttRaw || it.ganttStatus) + '</span>' +
        '  </td>' +
        '  <td style="min-width:155px;max-width:210px;">' +
        '    <div class="rc-comp-meta-row" style="margin-bottom:3px;">' + rubricMeta.costPillHtml + '</div>' +
        '    <div class="type-footnote rc-comp-clamp-2" style="color:var(--label-secondary);">' + esc(rubricMeta.rewardText) + '</div>' +
        '  </td>' +
        '  <td class="num tabular-nums" style="white-space:nowrap;">' +
        '    <div style="font-weight:700;font-size:14px;color:var(--accent-primary);">' + fmtNum(it.fitScore, 1) + '</div>' +
        '    <div class="type-footnote" style="color:var(--label-secondary);">T:' + esc(it.urgencyScore) + ' • I:' + esc(it.impactScore) + '</div>' +
        '  </td>' +
        '  <td>' + renderProgressMiniHtml(prog) + '</td>' +
        '  <td>' + renderStatusSelectHtml(it.id, prog.status, it.name) + '</td>' +
        '  <td style="white-space:nowrap;">' +
        '    <div class="rc-comp-meta-row">' +
        renderExternalLinkHtml(it.url, 'Web') +
        renderDeleteCustomBtn(it) +
        '    </div>' +
        '  </td>' +
        '</tr>'
      );
    }).join('');

    return (
      '<div class="rc-table-wrap">' +
      '  <table class="rc-table rc-comp-table">' +
      '    <thead>' +
      '      <tr>' +
      '        <th>Rank</th>' +
      '        <th>Nama Lomba &amp; Penyelenggara</th>' +
      '        <th>Sumber</th>' +
      '        <th>Target Sem &amp; Jadwal</th>' +
      '        <th>Status Gantt</th>' +
      '        <th>Biaya &amp; Manfaat</th>' +
      '        <th class="num">Skor [Auto]</th>' +
      '        <th>Progres 5-Step</th>' +
      '        <th>Status</th>' +
      '        <th>Link ↗</th>' +
      '      </tr>' +
      '    </thead>' +
      '    <tbody>' + rowsHtml + '</tbody>' +
      '  </table>' +
      '</div>'
    );
  }

  function renderCardGridView(list, st) {
    var I = icons();
    var cardsHtml = list.map(function (it) {
      var prog = getCompProgress(it, st);
      var rubricMeta = extractRubricMeta(it);
      return (
        '<article class="apple-card apple-card-interactive rc-comp-card" data-inspect-id="' + esc(it.id) + '" tabindex="0">' +
        '  <div class="rc-comp-card-top">' +
        '    <div class="rc-comp-meta-row">' +
        '      <span class="apple-pill tabular-nums" style="font-weight:700;">#' + esc(it.rank) + '</span>' +
        '      <span class="apple-pill ' + ganttPillClass(it) + ' tabular-nums">' + esc(it.ganttRaw || it.ganttStatus) + '</span>' +
        '      <span class="apple-pill tabular-nums">' + esc(it.targetSemester) + '</span>' +
        '    </div>' +
        renderScoreRingSvg(it.fitScore) +
        '  </div>' +
        '  <div class="rc-comp-card-body">' +
        '    <div>' +
        '      <h3 class="type-headline" style="margin:0 0 3px 0;">' + esc(it.name) + '</h3>' +
        '      <div class="type-footnote" style="color:var(--label-secondary);">' + esc(it.organizer) + '</div>' +
        '      <div class="type-footnote tabular-nums" style="color:var(--label-tertiary);margin-top:2px;">' + esc(it.scheduleWindow) + '</div>' +
        '    </div>' +
        '    <div class="rc-comp-meta-row">' +
        '      <span class="apple-pill ' + sourcePillClass(it.source) + '">' + esc(it.source) + '</span>' +
        rubricMeta.costPillHtml +
        '    </div>' +
        '    <div class="type-footnote rc-comp-clamp-2" style="color:var(--label-secondary);">' + esc(rubricMeta.rewardText) + '</div>' +
        '    <div style="padding-top:2px;">' + renderProgressMiniHtml(prog) + '</div>' +
        '  </div>' +
        '  <div class="rc-comp-card-footer">' +
        renderStatusSelectHtml(it.id, prog.status, it.name) +
        '    <div class="rc-comp-meta-row">' +
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm rc-no-inspect" data-comp-timebox="' + esc(it.id) + '" title="Jadwalkan ke Timebox">' +
        (I.clock || '') + '<span>+ Timebox</span>' +
        '      </button>' +
        renderExternalLinkHtml(it.url, '↗') +
        renderDeleteCustomBtn(it) +
        '    </div>' +
        '  </div>' +
        '</article>'
      );
    }).join('');

    return '<div class="rc-card-grid rc-comp-card-grid">' + cardsHtml + '</div>';
  }

  function renderKanbanCard(it, st) {
    var prog = getCompProgress(it, st);
    var rubricMeta = extractRubricMeta(it);
    return (
      '<article class="apple-card apple-card-interactive rc-comp-kanban-card" data-inspect-id="' + esc(it.id) + '" tabindex="0">' +
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
      '    <span class="apple-pill tabular-nums" style="font-weight:700;padding:2px 8px;">#' + esc(it.rank) + '</span>' +
      '    <span class="apple-pill pill-green tabular-nums" style="padding:2px 8px;">Skor ' + fmtNum(it.fitScore, 1) + '</span>' +
      '  </div>' +
      '  <div>' +
      '    <div style="font-size:13.5px;font-weight:600;color:var(--label-primary);line-height:1.3;">' + esc(it.name) + '</div>' +
      '    <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(it.organizer) + '</div>' +
      '  </div>' +
      '  <div class="type-footnote tabular-nums" style="color:var(--label-tertiary);">' + esc(it.scheduleWindow) + '</div>' +
      '  <div class="rc-comp-meta-row">' +
      '    <span class="apple-pill ' + sourcePillClass(it.source) + '" style="font-size:10.5px;padding:2px 7px;">' + esc(it.source) + '</span>' +
      '    <span class="apple-pill" style="font-size:10.5px;padding:2px 7px;">' + esc(rubricMeta.costPart) + '</span>' +
      '  </div>' +
      renderProgressMiniHtml(prog) +
      '</article>'
    );
  }

  function renderSemesterBoardView(list, st) {
    var buckets = { SEM_2: [], SEM_3: [], SEM_4: [], SEM_5: [], SEM_6: [] };
    var shelfHof = [];
    var shelfOps = [];

    list.forEach(function (it) {
      var bKey = getBoardSemesterKey(it);
      if (buckets[bKey]) {
        buckets[bKey].push(it);
      } else if (bKey === 'HOF') {
        shelfHof.push(it);
      } else {
        shelfOps.push(it);
      }
    });

    var activeTotal = KANBAN_COLS.reduce(function (sum, col) {
      return sum + buckets[col.key].length;
    }, 0);

    var summaryPills = KANBAN_COLS.map(function (col) {
      return '<span class="apple-pill tabular-nums"><strong>' + esc(col.title.split(' ')[0] + ' ' + col.title.split(' ')[1]) + ':</strong> ' + buckets[col.key].length + '</span>';
    }).join(' ');

    var colsHtml = KANBAN_COLS.map(function (col) {
      var colItems = buckets[col.key];
      return (
        '<div class="rc-comp-kanban-col" data-kanban-sem="' + col.key + '">' +
        '  <div class="rc-comp-kanban-head">' +
        '    <div>' +
        '      <div style="font-size:13.5px;font-weight:700;color:var(--label-primary);display:flex;align-items:center;gap:6px;">' +
        '        <span style="width:8px;height:8px;border-radius:9999px;background:' + col.accent + ';flex-shrink:0;"></span>' +
        '        <span>' + esc(col.title) + '</span>' +
        '      </div>' +
        '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(col.sub) + '</div>' +
        '    </div>' +
        '    <span class="apple-pill pill-blue tabular-nums">' + colItems.length + '</span>' +
        '  </div>' +
        '  <div class="rc-comp-kanban-list">' +
        (colItems.length > 0
          ? colItems.map(function (it) { return renderKanbanCard(it, st); }).join('')
          : '<div class="rc-comp-kanban-empty">Tidak ada lomba aktif pada filter ini</div>') +
        '  </div>' +
        '</div>'
      );
    }).join('');

    var shelfItems = shelfHof.concat(shelfOps);
    var autoExpand = _state.shelfExpanded || (_state.statusFilter === 'OPSIONAL' || _state.statusFilter === 'TERCAPAI' || _state.semesterFilter === 'OPSIONAL' || (activeTotal === 0 && shelfItems.length > 0));
    var I = icons();

    var shelfHtml = '';
    if (shelfItems.length > 0) {
      shelfHtml = (
        '<div class="apple-card rc-comp-shelf">' +
        '  <button type="button" class="rc-comp-shelf-toggle" data-comp-shelf-toggle="1" aria-expanded="' + (autoExpand ? 'true' : 'false') + '">' +
        '    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
        '      <span class="type-headline">Rak Cadangan Opsional &amp; Hall of Fame</span>' +
        '      <span class="apple-pill pill-green tabular-nums">' + shelfHof.length + ' Hall of Fame</span>' +
        '      <span class="apple-pill pill-orange tabular-nums">' + shelfOps.length + ' Opsional Sinergi</span>' +
        '    </div>' +
        '    <span class="apple-btn apple-btn-secondary apple-btn-sm">' +
        '      <span>' + (autoExpand ? 'Ciutkan' : 'Tampilkan (' + shelfItems.length + ')') + '</span>' +
        (autoExpand ? (I.chevronLeft || '') : (I.chevronRight || '')) +
        '    </span>' +
        '  </button>' +
        (autoExpand
          ? '<div class="rc-comp-shelf-body"><div class="rc-card-grid rc-comp-card-grid">' +
            shelfItems.map(function (it) { return renderKanbanCard(it, st); }).join('') +
            '</div></div>'
          : '') +
        '</div>'
      );
    }

    return (
      '<div class="apple-card rc-comp-board-summary">' +
      '  <div class="rc-comp-meta-row">' +
      '    <span class="type-callout" style="font-weight:700;">Distribusi Semester Board:</span>' +
      summaryPills +
      '  </div>' +
      '  <span class="apple-pill pill-green tabular-nums">Total Aktif Sem 2–6: ' + activeTotal + ' Lomba</span>' +
      '</div>' +
      '<div class="rc-comp-board-grid">' + colsHtml + '</div>' +
      shelfHtml
    );
  }

  /* ------------------------------------------------------------------------
     8. Apple Sheet Modal: + Tambah Lomba Baru
     ------------------------------------------------------------------------ */
  function ensureAddModalDom() {
    if (typeof document === 'undefined' || !document.body) return { backdrop: null, modal: null };
    var backdrop = document.getElementById('rc-comp-add-backdrop');
    var modal = document.getElementById('rc-comp-add-modal');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'rc-comp-add-backdrop';
      backdrop.setAttribute('aria-hidden', 'true');
      document.body.appendChild(backdrop);
    }
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'rc-comp-add-modal';
      modal.className = 'apple-glass';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'rc-comp-add-title');
      modal.setAttribute('aria-hidden', 'true');
      document.body.appendChild(modal);
    }
    return { backdrop: backdrop, modal: modal };
  }

  function closeAddCompetitionModal() {
    if (typeof document === 'undefined') return;
    var backdrop = document.getElementById('rc-comp-add-backdrop');
    var modal = document.getElementById('rc-comp-add-modal');
    if (backdrop) backdrop.classList.remove('open');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  }

  function openAddCompetitionModal(store, onAdded) {
    var els = ensureAddModalDom();
    var backdrop = els.backdrop;
    var modal = els.modal;
    if (!backdrop || !modal) return;

    var I = icons();
    var initUrg = 85;
    var initImp = 90;
    var initFit = computeFitScore(initUrg, initImp);

    RC_SAFE_DOM.setSafeHtml(modal, [
      '<div style="padding:20px 22px 14px 22px;border-bottom:0.5px solid var(--separator);display:flex;align-items:center;justify-content:space-between;gap:10px;">',
      '  <div>',
      '    <div class="type-caption-2" style="color:var(--accent-primary);">Competition Builder</div>',
      '    <h3 class="type-title-3" id="rc-comp-add-title" style="margin-top:2px;">Tambah Lomba Baru</h3>',
      '  </div>',
      '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" id="rc-comp-add-close" aria-label="Tutup modal">' + (I.close || '×') + '</button>',
      '</div>',
      '<form id="rc-comp-add-form" style="padding:18px 22px 22px 22px;display:flex;flex-direction:column;gap:14px;" novalidate>',
      '  <div id="rc-comp-add-err" class="rc-comp-form-err" style="display:none;" role="alert"></div>',
      '  <div class="rc-comp-form-grid">',
      '    <div style="grid-column:1 / -1;">',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-name">Nama Lomba *</label>',
      '      <input type="text" id="rc-add-name" class="apple-input" required placeholder="Contoh: ASEAN Financial Innovation Case 2028" />',
      '    </div>',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-org">Penyelenggara *</label>',
      '      <input type="text" id="rc-add-org" class="apple-input" required placeholder="Contoh: Bank Indonesia / OJK / IAI" />',
      '    </div>',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-src">Sumber</label>',
      '      <select id="rc-add-src" class="apple-select">',
      '        <option value="Sinergi Tim & Restu">Sinergi Tim &amp; Restu</option>',
      '        <option value="Restu Pribadi">Restu Pribadi</option>',
      '        <option value="Tim Insan Airlangga">Tim Insan Airlangga</option>',
      '        <option value="Restu Pribadi (Adopsi Tim)">Restu Pribadi (Adopsi Tim)</option>',
      '      </select>',
      '    </div>',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-sem">Target Semester</label>',
      '      <select id="rc-add-sem" class="apple-select">',
      '        <option value="Sem 2">Sem 2 (2027)</option>',
      '        <option value="Sem 3" selected>Sem 3 (2027)</option>',
      '        <option value="Sem 4">Sem 4 (2028)</option>',
      '        <option value="Sem 5">Sem 5 (2028)</option>',
      '        <option value="Sem 6">Sem 6 (2029)</option>',
      '        <option value="Opsional">Opsional</option>',
      '      </select>',
      '    </div>',
      '    <div>',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-gantt">Status Gantt</label>',
      '      <select id="rc-add-gantt" class="apple-select">',
      '        <option value="TERPILIH" selected>TERPILIH (Aktif Gantt)</option>',
      '        <option value="OPSIONAL">OPSIONAL (Cadangan)</option>',
      '      </select>',
      '    </div>',
      '    <div style="grid-column:1 / -1;">',
      '      <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-sched">Jadwal / Window</label>',
      '      <input type="text" id="rc-add-sched" class="apple-input" placeholder="Contoh: Daftar Jul-Agu 2027, Grand Final Okt 2027" />',
      '    </div>',
      '  </div>',
      '  <div>',
      '    <div class="type-footnote" style="margin-bottom:6px;color:var(--label-secondary);">Jalur Karier Terkait (Tracks) *</div>',
      '    <div class="rc-comp-track-checks">',
      '      <label class="rc-comp-track-opt"><input type="checkbox" name="rc-add-track" value="TRACK_1" checked style="accent-color:var(--accent-primary);" /><span>Track 1: CPNS (Kemenkeu/BPK)</span></label>',
      '      <label class="rc-comp-track-opt"><input type="checkbox" name="rc-add-track" value="TRACK_2" style="accent-color:var(--apple-indigo);" /><span>Track 2: KSSK (BI/OJK/LPS)</span></label>',
      '      <label class="rc-comp-track-opt"><input type="checkbox" name="rc-add-track" value="TRACK_3" style="accent-color:var(--apple-blue);" /><span>Track 3: ODP BUMN</span></label>',
      '      <label class="rc-comp-track-opt"><input type="checkbox" name="rc-add-track" value="TRACK_4" style="accent-color:var(--apple-orange);" /><span>Track 4: SWF &amp; IDX</span></label>',
      '    </div>',
      '  </div>',
      '  <div class="apple-tile" style="padding:12px 14px;display:flex;flex-direction:column;gap:10px;">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
      '      <span class="type-footnote" style="color:var(--label-secondary);font-weight:600;">Kalkulator Skor [Auto] = 0,3×Urgensi + 0,5×Impact + 20</span>',
      '      <span class="apple-pill pill-green tabular-nums" id="rc-add-fit-preview">Skor [Auto]: ' + fmtNum(initFit, 1) + '</span>',
      '    </div>',
      '    <div class="rc-comp-form-grid">',
      '      <div>',
      '        <label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);" for="rc-add-urg">Urgensi (1–100)</label>',
      '        <input type="number" id="rc-add-urg" class="apple-input tabular-nums" min="1" max="100" value="' + initUrg + '" required />',
      '      </div>',
      '      <div>',
      '        <label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);" for="rc-add-imp">Impact Karier (1–100)</label>',
      '        <input type="number" id="rc-add-imp" class="apple-input tabular-nums" min="1" max="100" value="' + initImp + '" required />',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <div>',
      '    <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-cost">Biaya &amp; Manfaat</label>',
      '    <input type="text" id="rc-add-cost" class="apple-input" placeholder="Contoh: Gratis | Total hadiah Rp25 jt &amp; e-sertifikat" />',
      '  </div>',
      '  <div>',
      '    <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-rubric">Detail &amp; Rubrik</label>',
      '    <textarea id="rc-add-rubric" class="apple-textarea" style="min-height:72px;" placeholder="Syarat tim, batas halaman, aturan Turnitin, dan catatan integrasi…"></textarea>',
      '  </div>',
      '  <div>',
      '    <label class="type-footnote" style="display:block;margin-bottom:5px;color:var(--label-secondary);" for="rc-add-url">URL Portal Resmi (Opsional)</label>',
      '    <input type="url" id="rc-add-url" class="apple-input" placeholder="https://…" />',
      '  </div>',
      '  <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;padding-top:4px;">',
      '    <button type="button" class="apple-btn apple-btn-secondary" id="rc-comp-add-cancel">Batal</button>',
      '    <button type="submit" class="apple-btn apple-btn-primary" id="rc-comp-add-submit">' + (I.plus || '+') + '<span>Simpan Kompetisi</span></button>',
      '  </div>',
      '</form>'
    ].join('\n'));

    backdrop.classList.add('open');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');

    var errEl = document.getElementById('rc-comp-add-err');
    var urgEl = document.getElementById('rc-add-urg');
    var impEl = document.getElementById('rc-add-imp');
    var fitPrev = document.getElementById('rc-add-fit-preview');
    var semEl = document.getElementById('rc-add-sem');
    var ganttEl = document.getElementById('rc-add-gantt');

    function updatePreview() {
      var u = Number(urgEl ? urgEl.value : 85);
      var i = Number(impEl ? impEl.value : 90);
      if (fitPrev) {
        fitPrev.textContent = 'Skor [Auto]: ' + fmtNum(computeFitScore(u, i), 1);
      }
    }

    if (urgEl) urgEl.addEventListener('input', updatePreview);
    if (impEl) impEl.addEventListener('input', updatePreview);

    if (semEl && ganttEl) {
      semEl.addEventListener('change', function () {
        if (semEl.value === 'Opsional') ganttEl.value = 'OPSIONAL';
        else ganttEl.value = 'TERPILIH';
      });
    }

    var closeBtn = document.getElementById('rc-comp-add-close');
    var cancelBtn = document.getElementById('rc-comp-add-cancel');
    if (closeBtn) closeBtn.addEventListener('click', closeAddCompetitionModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeAddCompetitionModal);
    if (!backdrop.dataset.rcAddBound) {
      backdrop.dataset.rcAddBound = '1';
      backdrop.addEventListener('click', closeAddCompetitionModal);
    }

    var form = document.getElementById('rc-comp-add-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var name = (document.getElementById('rc-add-name').value || '').trim();
        var organizer = (document.getElementById('rc-add-org').value || '').trim();
        var source = (document.getElementById('rc-add-src').value || 'Sinergi Tim & Restu').trim();
        var targetSemester = (document.getElementById('rc-add-sem').value || 'Sem 3').trim();
        var ganttStatus = (document.getElementById('rc-add-gantt').value || 'TERPILIH').trim();
        var scheduleWindow = (document.getElementById('rc-add-sched').value || '').trim();
        var costAndBenefit = (document.getElementById('rc-add-cost').value || '').trim();
        var detailsAndRubric = (document.getElementById('rc-add-rubric').value || '').trim();
        var url = (document.getElementById('rc-add-url').value || '').trim();
        var urgNum = Number(urgEl ? urgEl.value : 85);
        var impNum = Number(impEl ? impEl.value : 90);

        var trackBoxes = modal.querySelectorAll('input[name="rc-add-track"]:checked');
        var tracks = [];
        for (var i = 0; i < trackBoxes.length; i++) {
          tracks.push(trackBoxes[i].value);
        }

        var errorMsg = '';
        if (!name) errorMsg = 'Nama lomba wajib diisi.';
        else if (!organizer) errorMsg = 'Penyelenggara wajib diisi.';
        else if (tracks.length === 0) errorMsg = 'Pilih minimal 1 Jalur Karier (Track 1–4).';
        else if (!Number.isFinite(urgNum) || urgNum < 1 || urgNum > 100) errorMsg = 'Urgensi harus antara 1 dan 100.';
        else if (!Number.isFinite(impNum) || impNum < 1 || impNum > 100) errorMsg = 'Impact harus antara 1 dan 100.';
        else if (url && !/^https?:\/\//i.test(url)) errorMsg = 'URL harus diawali http:// atau https:// (atau kosongkan jika belum ada).';

        if (errorMsg) {
          if (errEl) {
            errEl.textContent = errorMsg;
            errEl.style.display = 'block';
          }
          toast(errorMsg, 'warning');
          return;
        }
        if (errEl) errEl.style.display = 'none';

        var fitScore = computeFitScore(urgNum, impNum);
        var ganttRaw = ganttStatus === 'OPSIONAL'
          ? 'OPSIONAL (KUSTOM)'
          : ('TERPILIH ' + targetSemester.toUpperCase());

        var payload = {
          name: name,
          organizer: organizer,
          source: source,
          targetSemester: targetSemester,
          scheduleWindow: scheduleWindow || ('Target ' + targetSemester),
          ganttStatus: ganttStatus,
          ganttRaw: ganttRaw,
          costAndBenefit: costAndBenefit || 'Gratis | Portofolio karier terukur',
          detailsAndRubric: detailsAndRubric || 'Kompetisi kustom ditambahkan melalui Competition Database.',
          urgencyScore: Math.round(urgNum),
          impactScore: Math.round(impNum),
          fitScore: fitScore,
          tracks: tracks,
          url: url
        };

        closeAddCompetitionModal();

        var sObj = resolveStore(store);
        if (sObj && typeof sObj.addCustomCompetition === 'function') {
          sObj.addCustomCompetition(payload);
        } else if (global.RC_STORE && typeof global.RC_STORE.addCustomCompetition === 'function') {
          global.RC_STORE.addCustomCompetition(payload);
        }

        toast('Kompetisi "' + name + '" ditambahkan (Skor ' + fmtNum(fitScore, 1) + ')', 'success');
        if (typeof onAdded === 'function') onAdded(payload);
      });
    }

    var nameInput = document.getElementById('rc-add-name');
    if (nameInput && typeof nameInput.focus === 'function') {
      setTimeout(function () { nameInput.focus(); }, 30);
    }
  }

  /* ------------------------------------------------------------------------
     10. Main View Renderer: window.RC_VIEWS.competitions(rootEl, store)
     ------------------------------------------------------------------------ */
  global.RC_VIEWS.competitions = function (rootEl, storeArg) {
    ensureCompetitionStyles();
    if (!rootEl) return function () {};

    if (typeof _activeCleanup === 'function') {
      try { _activeCleanup(); } catch (_) {}
      _activeCleanup = null;
    }

    var store = resolveStore(storeArg);
    var st = readState(store);
    var allItems = getAllCompetitions(store);
    var itemsById = {};
    allItems.forEach(function (it) {
      if (it && it.id) itemsById[it.id] = it;
    });

    var I = icons();
    var U = ui();
    var globalTrack = st.globalTrackFilter || 'ALL';

    function buildChipCounts(items, curState) {
      return {
        ALL: items.length,
        TERPILIH: items.filter(function (x) { return matchesStatusFilter(x, 'TERPILIH', curState); }).length,
        TERCAPAI: items.filter(function (x) { return matchesStatusFilter(x, 'TERCAPAI', curState); }).length,
        OPSIONAL: items.filter(function (x) { return matchesStatusFilter(x, 'OPSIONAL', curState); }).length
      };
    }

    var counts = buildChipCounts(allItems, st);
    var chipsDef = [
      { key: 'ALL', label: 'Semua (' + counts.ALL + ')' },
      { key: 'TERPILIH', label: 'Terpilih Gantt (' + counts.TERPILIH + ')' },
      { key: 'TERCAPAI', label: 'Juara / Selesai (' + counts.TERCAPAI + ')' },
      { key: 'OPSIONAL', label: 'Opsional (' + counts.OPSIONAL + ')' }
    ];

    RC_SAFE_DOM.setSafeHtml(rootEl, [
      '<div class="rc-comp-wrap">',
      '  <div class="rc-page-header" style="margin-bottom:0;">',
      '    <div>',
      '      <h1 class="type-large-title">Competition Database</h1>',
      '    </div>',
      '  </div>',
      '  <div data-comp-kpi-slot="1">' + buildKpiCardsHtml(allItems, st) + '</div>',
      '  <div class="apple-glass rc-comp-sticky-bar" role="region" aria-label="Filter dan Kontrol Kompetisi">',
      '    <div class="rc-comp-bar-top">',
      '      <div class="apple-search-wrap">',
      '        <span class="rc-search-icon">' + (I.search || '') + '</span>',
      '        <input type="search" class="apple-input" data-comp-search="1" placeholder="Cari Nama, Penyelenggara, Rubrik, Jalur Karier…" value="' + esc(_state.search) + '" aria-label="Cari kompetisi" />',
      '        <button type="button" class="rc-search-clear" data-comp-search-clear="1" aria-label="Hapus pencarian" style="' + (_state.search ? '' : 'display:none;') + '">' + (I.close || '×') + '</button>',
      '      </div>',
      '      <div class="rc-comp-sort-wrap">',
      '        <span class="type-footnote" style="color:var(--label-secondary);white-space:nowrap;">Urutkan:</span>',
      '        <select class="apple-select" data-comp-sort="1" aria-label="Urutkan kompetisi">',
      '          <option value="rank"' + (_state.sort === 'rank' ? ' selected' : '') + '>Rank (#1–#' + allItems.length + ')</option>',
      '          <option value="fit"' + (_state.sort === 'fit' ? ' selected' : '') + '>Skor [Auto] Tertinggi</option>',
      '          <option value="urgency"' + (_state.sort === 'urgency' ? ' selected' : '') + '>Urgensi (Time)</option>',
      '          <option value="impact"' + (_state.sort === 'impact' ? ' selected' : '') + '>Impact Karier</option>',
      '          <option value="semester"' + (_state.sort === 'semester' ? ' selected' : '') + '>Urutan Semester</option>',
      '        </select>',
      '      </div>',
      '      <div class="rc-segmented" data-comp-view-seg="1" role="tablist" aria-label="Mode tampilan kompetisi">',
      '        <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '        <button type="button" class="rc-segmented-btn' + (_state.viewMode === 'table' ? ' active' : '') + '" data-comp-view="table" role="tab" aria-selected="' + (_state.viewMode === 'table' ? 'true' : 'false') + '">' + (I.list || '') + '<span>Table View</span></button>',
      '        <button type="button" class="rc-segmented-btn' + (_state.viewMode === 'cards' ? ' active' : '') + '" data-comp-view="cards" role="tab" aria-selected="' + (_state.viewMode === 'cards' ? 'true' : 'false') + '">' + (I.grid || '') + '<span>Card Grid</span></button>',
      '        <button type="button" class="rc-segmented-btn' + (_state.viewMode === 'board' ? ' active' : '') + '" data-comp-view="board" role="tab" aria-selected="' + (_state.viewMode === 'board' ? 'true' : 'false') + '">' + (I.gantt || '') + '<span>Semester Board</span></button>',
      '      </div>',
      '      <div class="rc-comp-actions-wrap">',
      '        <button type="button" class="apple-btn apple-btn-primary" id="rc-comp-add-btn">' + (I.plus || '+') + '<span>Tambah Lomba</span></button>',
      '      </div>',
      '    </div>',
      '    <div class="rc-comp-bar-filters">',
      '      <div class="rc-toolbar-chips" data-comp-status-chips="1">',
      chipsDef.map(function (ch) {
        return '<button type="button" class="rc-filter-chip' + (_state.statusFilter === ch.key ? ' active' : '') + '" data-comp-status-chip="' + ch.key + '">' + esc(ch.label) + '</button>';
      }).join(''),
      '      </div>',
      '      <div class="rc-comp-selects-wrap">',
      '        <select class="apple-select" data-comp-sem-filter="1" aria-label="Filter Semester">',
      '          <option value="ALL"' + (_state.semesterFilter === 'ALL' ? ' selected' : '') + '>Semester: Semua</option>',
      '          <option value="SEM_2"' + (_state.semesterFilter === 'SEM_2' ? ' selected' : '') + '>Sem 2 (2027)</option>',
      '          <option value="SEM_3"' + (_state.semesterFilter === 'SEM_3' ? ' selected' : '') + '>Sem 3 (2027)</option>',
      '          <option value="SEM_4"' + (_state.semesterFilter === 'SEM_4' ? ' selected' : '') + '>Sem 4 (2028)</option>',
      '          <option value="SEM_5"' + (_state.semesterFilter === 'SEM_5' ? ' selected' : '') + '>Sem 5 (2028)</option>',
      '          <option value="SEM_6"' + (_state.semesterFilter === 'SEM_6' ? ' selected' : '') + '>Sem 6 (2029)</option>',
      '          <option value="OPSIONAL"' + (_state.semesterFilter === 'OPSIONAL' ? ' selected' : '') + '>Opsional</option>',
      '        </select>',
      '        <select class="apple-select" data-comp-source-filter="1" aria-label="Filter Sumber">',
      '          <option value="ALL"' + (_state.sourceFilter === 'ALL' ? ' selected' : '') + '>Sumber: Semua Sumber</option>',
      '          <option value="SINERGI"' + (_state.sourceFilter === 'SINERGI' ? ' selected' : '') + '>Sinergi Tim &amp; Restu</option>',
      '          <option value="RESTU"' + (_state.sourceFilter === 'RESTU' ? ' selected' : '') + '>Restu Pribadi</option>',
      '          <option value="TIM"' + (_state.sourceFilter === 'TIM' ? ' selected' : '') + '>Tim Insan Airlangga</option>',
      '        </select>',
      '      </div>',
      '    </div>',
      '  </div>',
      '  <div class="rc-comp-counter-bar">',
      '    <div data-comp-counter="1"></div>',
      '  </div>',
      '  <div data-comp-results="1"></div>',
      '</div>'
    ].join('\n'));

    var kpiSlot = rootEl.querySelector('[data-comp-kpi-slot]');
    var searchInput = rootEl.querySelector('[data-comp-search]');
    var searchClear = rootEl.querySelector('[data-comp-search-clear]');
    var sortSelect = rootEl.querySelector('[data-comp-sort]');
    var viewSeg = rootEl.querySelector('[data-comp-view-seg]');
    var statusChipsWrap = rootEl.querySelector('[data-comp-status-chips]');
    var semSelect = rootEl.querySelector('[data-comp-sem-filter]');
    var sourceSelect = rootEl.querySelector('[data-comp-source-filter]');
    var counterEl = rootEl.querySelector('[data-comp-counter]');
    var resultsEl = rootEl.querySelector('[data-comp-results]');
    var addBtn = rootEl.querySelector('#rc-comp-add-btn');

    if (viewSeg && typeof U.initSegmentedControl === 'function') {
      U.initSegmentedControl(viewSeg);
    }

    function syncLocalControls() {
      if (statusChipsWrap) {
        var curSt = readState(store);
        var cMap = buildChipCounts(allItems, curSt);
        statusChipsWrap.querySelectorAll('[data-comp-status-chip]').forEach(function (btn) {
          var k = btn.getAttribute('data-comp-status-chip');
          if (k === _state.statusFilter) btn.classList.add('active');
          else btn.classList.remove('active');
          if (k === 'ALL') btn.textContent = 'Semua (' + cMap.ALL + ')';
          else if (k === 'TERPILIH') btn.textContent = 'Terpilih Gantt (' + cMap.TERPILIH + ')';
          else if (k === 'TERCAPAI') btn.textContent = 'Juara / Selesai (' + cMap.TERCAPAI + ')';
          else if (k === 'OPSIONAL') btn.textContent = 'Opsional (' + cMap.OPSIONAL + ')';
        });
      }
      if (semSelect) semSelect.value = _state.semesterFilter;
      if (sourceSelect) sourceSelect.value = _state.sourceFilter;
      if (sortSelect) sortSelect.value = _state.sort;
    }

    function refreshKpisAndChips() {
      var curSt = readState(store);
      if (kpiSlot) RC_SAFE_DOM.setSafeHtml(kpiSlot, buildKpiCardsHtml(allItems, curSt));
      syncLocalControls();
    }

    function resetAllLocalFilters() {
      _state.statusFilter = 'ALL';
      _state.semesterFilter = 'ALL';
      _state.sourceFilter = 'ALL';
      _state.search = '';
      if (searchInput) searchInput.value = '';
      if (searchClear) searchClear.style.display = 'none';
      syncLocalControls();
      renderResults();
    }

    function renderResults() {
      var curState = readState(store);
      var prevTableWrap = resultsEl ? resultsEl.querySelector('.rc-table-wrap') : null;
      var prevScrollLeft = prevTableWrap ? prevTableWrap.scrollLeft : 0;

      var list = filterAndSortItems(allItems, curState);
      var trackMatchCount = allItems.filter(function (it) {
        return matchesTrack(it.tracks, curState.globalTrackFilter || 'ALL');
      }).length;

      var hasLocalFilter = _state.statusFilter !== 'ALL' ||
        _state.semesterFilter !== 'ALL' ||
        _state.sourceFilter !== 'ALL' ||
        Boolean(String(_state.search || '').trim());

      if (counterEl) {
        RC_SAFE_DOM.setSafeHtml(counterEl, 'Menampilkan <strong>' + list.length + '</strong> dari <strong>' + allItems.length + '</strong> kompetisi' +
          (trackMatchCount !== allItems.length ? ' <span class="apple-pill" style="margin-left:6px;">Filter Jalur: ' + trackMatchCount + ' cocok</span>' : '') +
          (hasLocalFilter ? ' <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" data-comp-reset="1" style="min-height:22px;padding:1px 8px;margin-left:6px;">Reset Filter</button>' : ''));

        var resetBtn = counterEl.querySelector('[data-comp-reset]');
        if (resetBtn) resetBtn.addEventListener('click', resetAllLocalFilters);
      }

      if (!resultsEl) return;

      if (list.length === 0) {
        RC_SAFE_DOM.setSafeHtml(resultsEl, [
          '<div class="apple-card rc-comp-empty">',
          '  <div class="type-headline" style="margin-bottom:6px;">Tidak ada kompetisi yang sesuai filter</div>',
          '  <p class="type-subheadline" style="color:var(--label-secondary);margin:0 0 14px 0;">Coba ubah kata kunci pencarian, status Gantt, semester, sumber, atau filter jalur di bilah atas.</p>',
          '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-comp-empty-reset="1">Tampilkan Semua Kompetisi</button>',
          '</div>'
        ].join(''));
        var empBtn = resultsEl.querySelector('[data-comp-empty-reset]');
        if (empBtn) empBtn.addEventListener('click', resetAllLocalFilters);
        return;
      }

      if (_state.viewMode === 'cards') {
        RC_SAFE_DOM.setSafeHtml(resultsEl, renderCardGridView(list, curState));
      } else if (_state.viewMode === 'board') {
        RC_SAFE_DOM.setSafeHtml(resultsEl, renderSemesterBoardView(list, curState));
      } else {
        RC_SAFE_DOM.setSafeHtml(resultsEl, renderTableView(list, curState));
        var nextTableWrap = resultsEl.querySelector('.rc-table-wrap');
        if (nextTableWrap && prevScrollLeft > 0) nextTableWrap.scrollLeft = prevScrollLeft;
      }

      bindResultInteractions(resultsEl);
    }

    function stopBubble(ev) {
      if (ev && typeof ev.stopPropagation === 'function') ev.stopPropagation();
    }

    function bindResultInteractions(container) {
      if (!container) return;

      container.querySelectorAll('.rc-no-inspect, [data-ext-link], [data-status-select], [data-comp-timebox], [data-comp-delete]').forEach(function (el) {
        el.addEventListener('click', stopBubble);
        el.addEventListener('mousedown', stopBubble);
      });

      container.querySelectorAll('[data-status-select]').forEach(function (sel) {
        sel.addEventListener('change', function (ev) {
          stopBubble(ev);
          var id = sel.getAttribute('data-status-select');
          var nextStatus = sel.value;
          sel.className = 'rc-comp-status-select is-' + nextStatus + ' rc-no-inspect';
          if (store && typeof store.setItemStatus === 'function') {
            store.setItemStatus(id, nextStatus);
          } else if (global.RC_STORE && typeof global.RC_STORE.setItemStatus === 'function') {
            global.RC_STORE.setItemStatus(id, nextStatus);
          }
          var item = itemsById[id];
          toast((item ? item.name.slice(0, 36) : id) + ' • ' + nextStatus.replace('_', ' '), nextStatus === 'completed' ? 'success' : 'info');
          refreshKpisAndChips();
        });
      });

      container.querySelectorAll('[data-comp-timebox]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          stopBubble(ev);
          var id = btn.getAttribute('data-comp-timebox');
          var item = itemsById[id];
          if (!item) return;
          if (typeof U.openQuickTimeboxModal === 'function') {
            U.openQuickTimeboxModal({
              title: 'Persiapan: ' + item.name,
              category: 'Lomba',
              durationMin: 90,
              notes: (item.scheduleWindow ? item.scheduleWindow + ' · ' : '') + (item.detailsAndRubric || ''),
              linkedEventId: item.id
            });
          } else if (store && typeof store.addTimeboxBlock === 'function') {
            store.addTimeboxBlock({
              title: 'Persiapan: ' + item.name,
              category: 'Lomba',
              durationMin: 90,
              linkedEventId: item.id
            });
            toast('Dijadwalkan ke Timebox: ' + item.name, 'success');
          }
        });
      });

      container.querySelectorAll('[data-comp-delete]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          stopBubble(ev);
          var id = btn.getAttribute('data-comp-delete');
          if (store && typeof store.deleteCustomCompetition === 'function') {
            store.deleteCustomCompetition(id);
          } else if (global.RC_STORE && typeof global.RC_STORE.deleteCustomCompetition === 'function') {
            global.RC_STORE.deleteCustomCompetition(id);
          }
          toast('Kompetisi kustom dihapus', 'info');
          var expectedCount = getAllCompetitions(store).length;
          var totalPill = rootEl.querySelector('[data-comp-total-pill]');
          if (!totalPill || totalPill.textContent.trim() !== String(expectedCount) + ' Kompetisi') {
            global.RC_VIEWS.competitions(rootEl, store);
          }
        });
      });

      var shelfBtn = container.querySelector('[data-comp-shelf-toggle]');
      if (shelfBtn) {
        shelfBtn.addEventListener('click', function () {
          _state.shelfExpanded = !_state.shelfExpanded;
          renderResults();
        });
      }
    }

    if (resultsEl) {
      resultsEl.addEventListener('click', function (ev) {
        var target = ev.target;
        if (!target) return;
        if (target.closest && target.closest('.rc-no-inspect, select, input, button, a, label')) return;
        var carrier = target.closest ? target.closest('[data-inspect-id]') : null;
        if (!carrier) return;
        var id = carrier.getAttribute('data-inspect-id');
        if (id) openInspector('competition', id);
      });

      resultsEl.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        var target = ev.target;
        if (!target || /^(SELECT|INPUT|BUTTON|A)$/.test(target.tagName)) return;
        var id = target.getAttribute && target.getAttribute('data-inspect-id');
        if (id) {
          ev.preventDefault();
          openInspector('competition', id);
        }
      });
    }

    var searchTimer = null;
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        _state.search = searchInput.value;
        if (searchClear) searchClear.style.display = _state.search ? '' : 'none';
        clearTimeout(searchTimer);
        searchTimer = setTimeout(function () {
          renderResults();
        }, 80);
      });
    }

    if (searchClear) {
      searchClear.addEventListener('click', function () {
        clearTimeout(searchTimer);
        _state.search = '';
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
        _state.sort = sortSelect.value;
        renderResults();
      });
    }

    if (semSelect) {
      semSelect.addEventListener('change', function () {
        _state.semesterFilter = semSelect.value;
        renderResults();
      });
    }

    if (sourceSelect) {
      sourceSelect.addEventListener('change', function () {
        _state.sourceFilter = sourceSelect.value;
        renderResults();
      });
    }

    if (statusChipsWrap) {
      statusChipsWrap.querySelectorAll('[data-comp-status-chip]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          _state.statusFilter = btn.getAttribute('data-comp-status-chip');
          syncLocalControls();
          renderResults();
        });
      });
    }

    if (viewSeg) {
      viewSeg.querySelectorAll('[data-comp-view]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          _state.viewMode = btn.getAttribute('data-comp-view');
          renderResults();
        });
      });
    }

    if (addBtn) {
      addBtn.addEventListener('click', function () {
        openAddCompetitionModal(store, function () {
          global.RC_VIEWS.competitions(rootEl, store);
        });
      });
    }

    function onGlobalKeyDown(ev) {
      if (ev.key === 'Escape') {
        var addModal = document.getElementById('rc-comp-add-modal');
        if (addModal && addModal.classList.contains('open')) {
          closeAddCompetitionModal();
        }
      }
    }

    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('keydown', onGlobalKeyDown);
    }

    renderResults();

    var cleanup = function () {
      clearTimeout(searchTimer);
      if (typeof document !== 'undefined' && document.removeEventListener) {
        document.removeEventListener('keydown', onGlobalKeyDown);
      }
    };
    _activeCleanup = cleanup;
    return cleanup;
  };
})(typeof window !== 'undefined' ? window : globalThis);
