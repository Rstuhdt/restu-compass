/* ==========================================================================
   RESTU COMPASS · Module 10: Recruitment Command Center (2026–2031)
   Apple HIG (iOS 18 / macOS Sequoia) · Zero External Dependencies
   ========================================================================== */
(function (global) {
  'use strict';

  var STYLE_ID = 'rc-style-recruitment';

  /* ------------------------------------------------------------------------
     1. Idempotent Scoped Stylesheet Injection
     ------------------------------------------------------------------------ */
  function injectRecruitmentStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById(STYLE_ID)) return;

    /* Style block extracted to src/styles/mod_recruitment.css (strict CSP style-src self) */
  }

  /* ------------------------------------------------------------------------
     2. Safe Helpers & Store/Data Accessors
     ------------------------------------------------------------------------ */
  function getUI() {
    return global.RC_UI || {};
  }

  function getIcons() {
    return global.RC_ICONS || {};
  }

  function getData() {
    return global.RC_DATA || {};
  }

  function resolveStore(storeArg) {
    if (storeArg && typeof storeArg.getState === 'function') return storeArg;
    if (global.RC_STORE && typeof global.RC_STORE.getState === 'function') return global.RC_STORE;
    return null;
  }

  function getStateSafe(storeArg) {
    var s = resolveStore(storeArg);
    if (s) return s.getState() || {};
    if (storeArg && typeof storeArg === 'object') return storeArg;
    return {};
  }

  function escapeHtml(str) {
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

  function formatIDR(num) {
    var ui = getUI();
    if (typeof ui.formatIDR === 'function') return ui.formatIDR(num);
    var n = Number(num);
    if (!Number.isFinite(n)) return '-';
    return (n < 0 ? '-' : '') + 'Rp' + new Intl.NumberFormat('id-ID').format(Math.round(Math.abs(n)));
  }

  function formatCompactIDR(num) {
    var ui = getUI();
    if (typeof ui.formatCompactIDR === 'function') return ui.formatCompactIDR(num);
    var n = Number(num);
    if (!Number.isFinite(n)) return '-';
    var absVal = Math.abs(n);
    var sign = n < 0 ? '-' : '';
    if (absVal >= 1e9) return sign + 'Rp' + (absVal / 1e9).toFixed(2).replace(/\.?0+$/, '').replace('.', ',') + ' M';
    if (absVal >= 1e6) return sign + 'Rp' + (absVal / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',') + ' jt';
    return formatIDR(n);
  }

  function fmtInt(n) {
    var num = Number(n);
    if (!Number.isFinite(num)) return String(n || '-');
    return new Intl.NumberFormat('id-ID').format(Math.round(num));
  }

  function fmtDec(n, digits) {
    var num = Number(n);
    if (!Number.isFinite(num)) return '-';
    var d = digits !== undefined ? digits : 2;
    return num.toFixed(d).replace('.', ',');
  }

  function normalizeTrack(t) {
    if (!t) return '';
    var up = String(t).trim().toUpperCase();
    if (up === 'ALL') return 'ALL';
    if (up.indexOf('TRACK_1') !== -1 || up.indexOf('TRACK 1') !== -1 || up === '1' || up === 'CPNS') return 'TRACK_1';
    if (up.indexOf('TRACK_2') !== -1 || up.indexOf('TRACK 2') !== -1 || up === '2' || up === 'KSSK') return 'TRACK_2';
    if (up.indexOf('TRACK_3') !== -1 || up.indexOf('TRACK 3') !== -1 || up === '3' || up.indexOf('ODP') !== -1) return 'TRACK_3';
    if (up.indexOf('TRACK_4') !== -1 || up.indexOf('TRACK 4') !== -1 || up === '4' || up.indexOf('SWF') !== -1 || up.indexOf('IDX') !== -1 || up.indexOf('DANANTARA') !== -1) return 'TRACK_4';
    return up;
  }

  function matchesGlobalTrack(tracksOrLabel, filterTrack) {
    var ui = getUI();
    if (typeof ui.matchesGlobalTrack === 'function') return ui.matchesGlobalTrack(tracksOrLabel, filterTrack);
    var target = normalizeTrack(filterTrack);
    if (!target || target === 'ALL') return true;
    if (Array.isArray(tracksOrLabel)) {
      for (var i = 0; i < tracksOrLabel.length; i++) {
        if (normalizeTrack(tracksOrLabel[i]) === target) return true;
      }
      return false;
    }
    return normalizeTrack(tracksOrLabel) === target;
  }

  function trackBadgeHtml(tracks) {
    var ui = getUI();
    if (typeof ui.trackBadgeHtml === 'function') return ui.trackBadgeHtml(tracks);
    var list = Array.isArray(tracks) ? tracks : [tracks];
    return list.map(function (t) {
      return '<span class="apple-pill">' + escapeHtml(String(t || 'Umum')) + '</span>';
    }).join(' ');
  }

  function trackLabel(t) {
    var ui = getUI();
    if (typeof ui.trackLabel === 'function') return ui.trackLabel(t);
    return String(t || 'Semua Jalur');
  }

  function showToast(msg, type) {
    var ui = getUI();
    if (typeof ui.showToast === 'function') ui.showToast(msg, type);
  }

  function initSegmented(el) {
    var ui = getUI();
    if (typeof ui.initSegmentedControl === 'function') ui.initSegmentedControl(el);
  }

  function openInspector(type, id, payload) {
    if (global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
      global.RC_INSPECTOR.open(type, id, payload);
    }
  }

  function isValidUrl(url) {
    return Boolean(url && /^https?:\/\//i.test(String(url).trim()));
  }

  function trackColorCss(track) {
    var c = normalizeTrack(track);
    if (c === 'TRACK_1') return 'var(--accent-primary)';
    if (c === 'TRACK_2') return 'var(--apple-indigo)';
    if (c === 'TRACK_3') return 'var(--apple-blue)';
    if (c === 'TRACK_4') return 'var(--apple-orange)';
    return 'var(--label-secondary)';
  }

  function statusBadgeMeta(st) {
    if (st === 'completed' || st === 'ready') {
      return { label: st === 'ready' ? 'Siap / Terverifikasi' : 'Completed', pill: 'pill-green' };
    }
    if (st === 'in_progress') {
      return { label: 'Dalam Proses', pill: 'pill-blue' };
    }
    if (st === 'archived') {
      return { label: 'Archived', pill: '' };
    }
    return { label: 'Terjadwal', pill: 'pill-orange' };
  }

  /* ------------------------------------------------------------------------
     3. Module Persistent UI Sub-State & Focus Protection Flag
     ------------------------------------------------------------------------ */
  var _recState = {
    tab: 'master', // 'master' | 'selection' | 'compensation' | 'fasttrack' | 'parallel' | 'vault'
    simMode: 'skd', // 'skd' | 'tpd' | 'shl'
    flippedTraps: {},
    masterSearch: '',
    masterView: (typeof global.innerWidth === 'number' && global.innerWidth < 768) ? 'cards' : 'table',
    eselonExpanded: true,
    compMetric: 'year1', // 'year1' | 'year3to5' | 'cum5yr'
    compSlotA: 4, // Bank Indonesia · PCPM
    compSlotB: 12, // BPI Danantara
    compSlotC: 1, // Kemenkeu DJP
    ftStatusFilter: 'ALL', // 'ALL' | 'completed' | 'in_progress' | 'planned'
    regSearch: '',
    regDomainFilter: 'ALL',
    regPriorityFilter: 'ALL'
  };

  var _suppressSelfRerender = false;
  var _activeCleanup = null;

  var SKD_PRESETS = {
    baseline: { key: 'baseline', label: 'Baseline 310', twk: 65, tiu: 80, tkp: 165, skb: 65 },
    cumlaude: { key: 'cumlaude', label: 'Cum Laude Aman 410', twk: 105, tiu: 125, tkp: 180, skb: 75 },
    target: { key: 'target', label: 'Target Emas Restu 460', twk: 120, tiu: 150, tkp: 190, skb: 85 }
  };

  function detectSkdPreset(sim) {
    if (!sim) return 'custom';
    var keys = Object.keys(SKD_PRESETS);
    for (var i = 0; i < keys.length; i++) {
      var p = SKD_PRESETS[keys[i]];
      if (Number(sim.twk) === p.twk && Number(sim.tiu) === p.tiu && Number(sim.tkp) === p.tkp && Number(sim.skb) === p.skb) {
        return p.key;
      }
    }
    return 'custom';
  }

  /* ------------------------------------------------------------------------
     4. Domain Calculation Engines
     ------------------------------------------------------------------------ */
  function clampNum(v, min, max) {
    var n = Number(v);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function computeSkdEvaluation(skdSimRaw, skdStructure) {
    var st = skdStructure || {};
    var sim = skdSimRaw || {};
    var twk = Math.round(clampNum(sim.twk !== undefined ? sim.twk : 120, 0, 150));
    var tiu = Math.round(clampNum(sim.tiu !== undefined ? sim.tiu : 150, 0, 175));
    var tkp = Math.round(clampNum(sim.tkp !== undefined ? sim.tkp : 190, 0, 225));
    var skb = Math.round(clampNum(sim.skb !== undefined ? sim.skb : 85, 0, 100));

    var maxTotal = Number(st.maxTotal) || 550;
    var skdTotal = twk + tiu + tkp;
    var pctMax = Math.min(100, (skdTotal / maxTotal) * 100);
    var targetRestu = Number(st.targetRestu) || 460;
    var pgUmumScore = Number(st.pgUmum) || 311;

    var subtests = Array.isArray(st.subtests) && st.subtests.length > 0 ? st.subtests : [
      { code: 'TWK', name: 'Tes Wawasan Kebangsaan (TWK)', questions: 30, maxScore: 150, pgUmum: 65, pgCumLaude: 0, targetRestu: 120, allocMinutes: 22 },
      { code: 'TIU', name: 'Tes Intelegensi Umum (TIU)', questions: 35, maxScore: 175, pgUmum: 80, pgCumLaude: 85, targetRestu: 150, allocMinutes: 40 },
      { code: 'TKP', name: 'Tes Karakteristik Pribadi (TKP)', questions: 45, maxScore: 225, pgUmum: 166, pgCumLaude: 0, targetRestu: 190, allocMinutes: 33 }
    ];

    var valMap = { TWK: twk, TIU: tiu, TKP: tkp };
    var subtestResults = subtests.map(function (sub) {
      var code = String(sub.code || '').toUpperCase();
      var val = valMap[code] !== undefined ? valMap[code] : 0;
      var pg = Number(sub.pgUmum) || 0;
      var pgCl = Number(sub.pgCumLaude) || 0;
      var maxS = Number(sub.maxScore) || 100;
      var passUmum = val >= pg;
      var passCumLaude = pgCl > 0 ? val >= pgCl : true;
      return {
        code: code,
        name: sub.name,
        val: val,
        maxScore: maxS,
        pgUmum: pg,
        pgCumLaude: pgCl,
        targetRestu: Number(sub.targetRestu) || 0,
        marginUmum: val - pg,
        passUmum: passUmum,
        passCumLaude: passCumLaude,
        pctMax: Math.round((val / maxS) * 100)
      };
    });

    var cats = Array.isArray(st.categories) ? st.categories : [];
    var categoryResults = cats.map(function (cat) {
      var twkMin = Number(cat.twkMin) || 0;
      var tiuMin = Number(cat.tiuMin) || 0;
      var tkpMin = Number(cat.tkpMin) || 0;
      var totalMin = Number(cat.totalMin) || 0;

      var failures = [];
      if (twkMin > 0 && twk < twkMin) failures.push('TWK ' + twk + ' < ' + twkMin);
      if (tiuMin > 0 && tiu < tiuMin) failures.push('TIU ' + tiu + ' < ' + tiuMin);
      if (tkpMin > 0 && tkp < tkpMin) failures.push('TKP ' + tkp + ' < ' + tkpMin);
      if (totalMin > 0 && skdTotal < totalMin) failures.push('Total ' + skdTotal + ' < ' + totalMin);

      var pass = failures.length === 0;
      return {
        category: cat.category,
        twkMin: twkMin,
        tiuMin: tiuMin,
        tkpMin: tkpMin,
        totalMin: totalMin,
        notes: cat.notes,
        relevance: cat.relevance,
        statusLabel: cat.status,
        pass: pass,
        marginTotal: skdTotal - totalMin,
        reason: pass ? 'Lulus seluruh ambang batas (+' + (skdTotal - totalMin) + ' poin)' : failures.join(' · ')
      };
    });

    var pgUmumPassed = twk >= 65 && tiu >= 80 && tkp >= 166 && skdTotal >= pgUmumScore;
    var pgCumLaudePassed = tiu >= (Number(st.pgCumLaudeTiuMin) || 85) && skdTotal >= (Number(st.pgCumLaude) || 311);

    var skdContribution = 0.4 * (skdTotal / 5.5);
    var skbContribution = 0.6 * skb;
    var compositeScore = skdContribution + skbContribution;

    return {
      twk: twk,
      tiu: tiu,
      tkp: tkp,
      skb: skb,
      skdTotal: skdTotal,
      maxTotal: maxTotal,
      pctMax: pctMax,
      targetRestu: targetRestu,
      marginRestu: skdTotal - targetRestu,
      marginPgUmum: skdTotal - pgUmumScore,
      pgUmumPassed: pgUmumPassed,
      pgCumLaudePassed: pgCumLaudePassed,
      skdContribution: skdContribution,
      skbContribution: skbContribution,
      compositeScore: compositeScore,
      subtestResults: subtestResults,
      categoryResults: categoryResults
    };
  }

  function computeVaultMetrics(vaultItems, docVaultState) {
    var items = Array.isArray(vaultItems) ? vaultItems : [];
    var dv = docVaultState || {};
    var readyCount = 0;
    var inProgressCount = 0;
    var pendingCount = 0;

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      var entry = dv[item.id] || {};
      var st = entry.status || item.defaultStatus || 'pending';
      if (st === 'ready' || st === 'completed') {
        readyCount++;
      } else if (st === 'in_progress') {
        inProgressCount++;
      } else {
        pendingCount++;
      }
    }
    var total = items.length || 8;
    var pctReady = total > 0 ? Math.round((readyCount / total) * 100) : 0;
    return {
      total: total,
      readyCount: readyCount,
      inProgressCount: inProgressCount,
      pendingCount: pendingCount,
      pctReady: pctReady
    };
  }

  function compCum5Yr(row) {
    var y1 = Number(row && row.compYear1Total) || 0;
    var y35m = Number(row && row.compYear3to5Monthly) || 0;
    return y1 + 4 * 12 * y35m;
  }

  function compMetricValue(row, metricKey) {
    if (metricKey === 'year3to5') return Number(row.compYear3to5Monthly) || 0;
    if (metricKey === 'cum5yr') return compCum5Yr(row);
    return Number(row.compYear1Total) || 0;
  }

  /* ------------------------------------------------------------------------
     5. Tab 1 Renderer: 15 Institutions Master + Kemenkeu 13 Eselon I
     ------------------------------------------------------------------------ */
  function filterMasterInstitutions(allInst, globalTrack) {
    var q = String(_recState.masterSearch || '').trim().toLowerCase();
    return allInst.filter(function (inst) {
      if (!matchesGlobalTrack(inst.track, globalTrack)) return false;
      if (!q) return true;
      var hay = [
        inst.id, inst.name, inst.program, inst.trackLabel, inst.entryPosition,
        inst.legalBasis, inst.languageReq, inst.stagesSummary, inst.openingCycle,
        inst.entryGrade, inst.coreValues
      ].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderMasterResultsHtml(filtered, state) {
    var icons = getIcons();
    var statuses = state.itemStatuses || {};

    if (filtered.length === 0) {
      return [
        '<div class="apple-card" style="padding:32px;text-align:center;">',
        '  <div class="type-headline">Tidak ada instansi yang cocok</div>',
        '  <p class="type-subheadline" style="color:var(--label-secondary);margin:6px 0 0 0;">Ubah kata kunci pencarian atau pilih filter Jalur "Semua" di Topbar.</p>',
        '</div>'
      ].join('\n');
    }

    if (_recState.masterView === 'cards') {
      return [
        '<div class="rc-card-grid" data-rec-master-list="cards">',
        filtered.map(function (inst) {
          var st = statuses[inst.id] || 'planned';
          var stMeta = statusBadgeMeta(st);
          var quotaTxt = typeof inst.quota2026 === 'number' ? fmtInt(inst.quota2026) + ' formasi' : (inst.quota2026 || '-');
          var hasUrl = isValidUrl(inst.url);
          return [
            '<article class="rc-rec-card" data-rec-inst-row="' + escapeHtml(inst.id) + '" tabindex="0" role="button" aria-label="Buka detail ' + escapeHtml(inst.name) + '">',
            '  <div>',
            '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">',
            '      <span class="apple-pill tabular-nums">#' + escapeHtml(inst.no) + '</span>',
            '      <span class="rc-rec-fit-badge" title="Fit Score Restu">' + escapeHtml(inst.fitScore) + '% Fit</span>',
            '    </div>',
            '    <h3 class="type-headline" style="margin:0 0 3px 0;">' + escapeHtml(inst.name) + '</h3>',
            '    <div class="type-subheadline" style="color:var(--label-secondary);">' + escapeHtml(inst.entryPosition) + '</div>',
            '  </div>',
            '  <div class="rc-rec-card-meta">',
            '    <div class="rc-rec-kv"><div class="rc-rec-kv-label">Kuota 2026</div><div class="rc-rec-kv-val">' + escapeHtml(quotaTxt) + '</div></div>',
            '    <div class="rc-rec-kv"><div class="rc-rec-kv-label">Min IPK / Usia</div><div class="rc-rec-kv-val">' + fmtDec(inst.minGPA, 2) + ' / ≤' + escapeHtml(inst.maxAgeS1) + ' th</div></div>',
            '    <div class="rc-rec-kv"><div class="rc-rec-kv-label">Total Tahun-1</div><div class="rc-rec-kv-val">' + escapeHtml(formatCompactIDR(inst.compYear1Total)) + '</div></div>',
            '    <div class="rc-rec-kv"><div class="rc-rec-kv-label">Siklus Buka</div><div class="rc-rec-kv-val">' + escapeHtml(inst.openingCycle) + '</div></div>',
            '  </div>',
            '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:0.5px solid var(--separator);">',
            '    <span class="apple-pill ' + stMeta.pill + '">' + escapeHtml(stMeta.label) + '</span>',
            (hasUrl
              ? '    <a href="' + escapeHtml(RC_SAFE_DOM.sanitizeUrl(inst.url)) + '" target="_blank" rel="noopener noreferrer nofollow" class="apple-btn apple-btn-secondary apple-btn-sm" data-rec-ext-link="1">Portal ' + (icons.externalLink || '') + '</a>'
              : ''),
            '  </div>',
            '</article>'
          ].join('\n');
        }).join('\n'),
        '</div>'
      ].join('\n');
    }

    return [
      '<div class="rc-table-wrap">',
      '  <table class="rc-table" data-rec-master-list="table">',
      '    <thead>',
      '      <tr>',
      '        <th>No</th>',
      '        <th>Instansi &amp; Posisi Masuk (S1)</th>',
      '        <th class="num">Kuota 2026</th>',
      '        <th class="num">Min IPK</th>',
      '        <th class="num">Usia Maks</th>',
      '        <th>Syarat Bahasa</th>',
      '        <th class="num">Fit</th>',
      '        <th>Siklus</th>',
      '        <th>Portal</th>',
      '      </tr>',
      '    </thead>',
      '    <tbody>',
      filtered.map(function (inst) {
        var quotaTxt = typeof inst.quota2026 === 'number' ? fmtInt(inst.quota2026) : (inst.quota2026 || '-');
        var hasUrl = isValidUrl(inst.url);
        var st = statuses[inst.id];
        var stPill = st && st !== 'planned' ? ' <span class="apple-pill ' + statusBadgeMeta(st).pill + '" style="font-size:10.5px;padding:1px 7px;">' + escapeHtml(statusBadgeMeta(st).label) + '</span>' : '';
        return [
          '<tr class="is-clickable" data-inspect="recruitment" data-rec-inst-row="' + escapeHtml(inst.id) + '" tabindex="0">',
          '  <td class="tabular-nums"><strong>' + escapeHtml(inst.no) + '</strong></td>',
          '  <td>',
          '    <div class="rc-rec-inst-name">' + escapeHtml(inst.name) + stPill + '</div>',
          '    <div class="rc-rec-inst-sub">' + escapeHtml(inst.entryPosition) + '</div>',
          '    <div class="rc-rec-inst-sub" style="font-size:11px;color:var(--label-tertiary);">' + escapeHtml(inst.entryGrade) + ' · ' + escapeHtml(inst.legalBasis) + '</div>',
          '  </td>',
          '  <td class="num tabular-nums"><strong>' + escapeHtml(quotaTxt) + '</strong></td>',
          '  <td class="num tabular-nums">' + fmtDec(inst.minGPA, 2) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(inst.maxAgeS1) + ' th</td>',
          '  <td style="min-width:165px;font-size:12.5px;">' + escapeHtml(inst.languageReq) + '</td>',
          '  <td class="num"><span class="rc-rec-fit-badge">' + escapeHtml(inst.fitScore) + '%</span></td>',
          '  <td class="tabular-nums" style="white-space:nowrap;">' + escapeHtml(inst.openingCycle) + '</td>',
          '  <td style="white-space:nowrap;">',
          (hasUrl
            ? '<a href="' + escapeHtml(RC_SAFE_DOM.sanitizeUrl(inst.url)) + '" target="_blank" rel="noopener noreferrer nofollow" class="apple-btn apple-btn-secondary apple-btn-sm" data-rec-ext-link="1" title="Buka Portal Resmi ' + escapeHtml(inst.name) + '">Resmi ' + (icons.externalLink || '') + '</a>'
            : '<span class="type-footnote" style="color:var(--label-tertiary);">-</span>'),
          '  </td>',
          '</tr>'
        ].join('\n');
      }).join('\n'),
      '    </tbody>',
      '  </table>',
      '</div>'
    ].join('\n');
  }

  function renderKemenkeuEselon1Card(data) {
    var units = Array.isArray(data.kemenkeuEselon1) ? data.kemenkeuEselon1 : [];
    var rec01 = (data.recruitmentInstitutions || [])[0] || {};
    var extra = rec01.extraDetails || {};
    if (units.length === 0 && Array.isArray(extra.eselon1Units)) {
      units = extra.eselon1Units;
    }
    var totalQuota = units.reduce(function (acc, u) { return acc + (Number(u.quota2026) || 0); }, 0) || 1915;
    var maxQuota = units.reduce(function (m, u) { return Math.max(m, Number(u.quota2026) || 0); }, 1);
    var expanded = _recState.eselonExpanded;

    var relevancePill = function (rel) {
      var r = String(rel || '');
      if (r.indexOf('Prioritas 1') !== -1) return '<span class="apple-pill pill-green">' + escapeHtml(r) + '</span>';
      if (r.indexOf('Prioritas 2') !== -1) return '<span class="apple-pill pill-blue">' + escapeHtml(r) + '</span>';
      return '<span class="apple-pill pill-orange">' + escapeHtml(r) + '</span>';
    };

    var barColor = function (rel) {
      var r = String(rel || '');
      if (r.indexOf('Prioritas 1') !== -1) return 'var(--accent-primary)';
      if (r.indexOf('Prioritas 2') !== -1) return 'var(--apple-blue)';
      return 'var(--apple-orange)';
    };

    return [
      '<section class="rc-bento-card" style="margin-top:4px;">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">',
      '        <span class="apple-pill pill-green">Perpres No. 158 Tahun 2024</span>',
      '        <span class="apple-pill tabular-nums">' + units.length + ' Unit Eselon I</span>',
      '        <span class="apple-pill tabular-nums">' + fmtInt(totalQuota) + ' Formasi CPNS</span>',
      '      </div>',
      '      <h3 class="type-title-3">Kemenkeu 13 Unit Eselon I · Peta Kuota &amp; Relevansi Akuntansi</h3>',
      '      <p class="type-subheadline" style="color:var(--label-secondary);margin:3px 0 0 0;">' + escapeHtml(extra.legalNote || 'Struktur kelembagaan Kemenkeu 13 Unit Eselon I (termasuk DJSEF, DJSPSK, dan BaTII) dengan target prioritas DJP, DJKN, DJSPSK, Itjen, DJPb, DJPK, DJA & DJPPR.') + '</p>',
      '    </div>',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-rec-toggle-eselon">',
      '      ' + (expanded ? 'Ciutkan Breakdown' : 'Tampilkan 13 Unit'),
      '    </button>',
      '  </div>',
      (expanded ? [
        '  <div class="rc-bento-card-body" style="padding-top:8px;">',
        (extra.restuAdvantage ? '<div class="rc-audit-banner rc-audit-ok" style="margin-bottom:10px;"><div><strong>Keunggulan Strategis Kandidat:</strong> ' + escapeHtml(extra.restuAdvantage) + '</div></div>' : ''),
        (extra.nonDjpComp ? '<div class="apple-tile" style="margin-bottom:14px;padding:10px 14px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;"><span class="type-footnote"><strong>Benchmark Kompensasi Kemenkeu Tahun-1:</strong> DJP <span class="tabular-nums">' + escapeHtml(formatIDR(rec01.compYear1Total)) + '</span> · Non-DJP (DJKN/DJPb/DJA/Itjen) <span class="tabular-nums">' + escapeHtml(formatIDR(extra.nonDjpComp.compYear1Total)) + '</span></span><span class="apple-pill tabular-nums">' + escapeHtml(extra.nonDjpComp.compSource || 'PP 5/2024') + '</span></div>' : ''),
        '    <div class="rc-rec-eselon-grid">',
        '      <div class="apple-tile">',
        '        <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:10px;">Proporsi Kuota Formasi per Eselon I</div>',
        '        <div class="rc-rec-eselon-bars">',
        units.map(function (u) {
          var q = Number(u.quota2026) || 0;
          var widthPct = Math.max(2, Math.round((q / maxQuota) * 100));
          return [
            '<div class="rc-rec-eselon-bar-row">',
            '  <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500;" title="' + escapeHtml(u.unit) + '">' + escapeHtml(u.unit) + '</span>',
            '  <div class="rc-rec-bar-track"><div class="rc-rec-bar-fill" style="width:' + widthPct + '%;background:' + barColor(u.relevance) + ';"></div></div>',
            '  <span class="tabular-nums" style="font-weight:600;white-space:nowrap;">' + fmtInt(q) + ' <span style="color:var(--label-secondary);font-weight:500;">(' + fmtDec(u.share, 2) + '%)</span></span>',
            '</div>'
          ].join('');
        }).join('\n'),
        '        </div>',
        '      </div>',
        '      <div class="rc-table-wrap" style="box-shadow:none;">',
        '        <table class="rc-table">',
        '          <thead>',
        '            <tr>',
        '              <th>Unit Eselon I</th>',
        '              <th class="num">Kuota</th>',
        '              <th class="num">Share</th>',
        '              <th>Relevansi Akuntansi</th>',
        '            </tr>',
        '          </thead>',
        '          <tbody>',
        units.map(function (u) {
          return [
            '<tr>',
            '  <td style="font-weight:500;">' + escapeHtml(u.unit) + '</td>',
            '  <td class="num tabular-nums"><strong>' + fmtInt(u.quota2026) + '</strong></td>',
            '  <td class="num tabular-nums">' + fmtDec(u.share, 2) + '%</td>',
            '  <td>' + relevancePill(u.relevance) + '</td>',
            '</tr>'
          ].join('');
        }).join('\n'),
        '            <tr style="background:var(--bg-surface-secondary);font-weight:700;">',
        '              <td>Total Kemenkeu (13 Unit Eselon I)</td>',
        '              <td class="num tabular-nums">' + fmtInt(totalQuota) + '</td>',
        '              <td class="num tabular-nums">100,00%</td>',
        '              <td><span class="apple-pill pill-green">Perpres 158/2024</span></td>',
        '            </tr>',
        '          </tbody>',
        '        </table>',
        '      </div>',
        '    </div>',
        '  </div>'
      ].join('\n') : ''),
      '</section>'
    ].join('\n');
  }

  function renderSingleChoiceGuardCard(state) {
    var itemStatuses = (state && state.itemStatuses) || {};
    var mil04Status = String(itemStatuses['G-MIL-04'] || 'planned');
    var statusLabel = mil04Status === 'completed'
      ? 'Completed'
      : (mil04Status === 'in_progress'
        ? 'In Progress'
        : (mil04Status === 'archived' ? 'Archived' : 'Planned'));
    var statusPill = mil04Status === 'completed'
      ? 'pill-green'
      : (mil04Status === 'in_progress' ? 'pill-blue' : '');

    return [
      '<section class="rc-rec-single-choice" aria-label="Aturan Mutlak 2030">',
      '  <div style="min-width:0;flex:1 1 260px;">',
      '    <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px;flex-wrap:wrap;">',
      '      <span class="apple-pill">ATURAN MUTLAK 2030</span>',
      '      <strong class="type-callout">CPNS (SSCASN 1 Instansi) vs BPI Danantara / KSSK / ODP Single-Choice</strong>',
      '      <span class="apple-pill' + (statusPill ? ' ' + statusPill : '') + '">' + escapeHtml(statusLabel) + '</span>',
      '    </div>',
      '    <div class="type-subheadline" style="color:var(--label-secondary);">',
      '      SSCASN hanya mengizinkan <strong>1 instansi CPNS</strong> (Kemenkeu vs BPK vs BPKP). PCPM BI, PCAM OJK, PCP LPS, ODP BUMN &amp; BPI Danantara boleh dilamar paralel, namun <strong>PermenPANRB 18/2026</strong> memberi sanksi larangan daftar 2 tahun anggaran bila mundur setelah lulus akhir CPNS.',
      '    </div>',
      '  </div>',
      '  <div style="display:flex;flex-wrap:wrap;gap:8px;flex-shrink:0;">',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-rec-guard-inspect="REC-01">Inspeksi CPNS Kemenkeu</button>',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-rec-guard-inspect="REC-12">Inspeksi BPI Danantara</button>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  function renderMasterTab(data, state, globalTrack) {
    var icons = getIcons();
    var allInst = Array.isArray(data.recruitmentInstitutions) ? data.recruitmentInstitutions : [];
    var filtered = filterMasterInstitutions(allInst, globalTrack);
    var sm = data.summaryMetrics || {};
    var cpnsQuota = sm.cpns2026TotalQuota || 4874;
    var avgFit = sm.recruitmentAvgFitScore || 95.3;
    var avgGpa = sm.recruitmentAvgMinGPA || 3.05;

    return [
      '<div class="rc-toolbar">',
      '  <div class="apple-search-wrap">',
      '    <span class="rc-search-icon">' + (icons.search || '') + '</span>',
      '    <input type="search" id="rc-rec-master-search" class="apple-input" placeholder="Cari instansi, posisi masuk, syarat bahasa, atau hukum…" value="' + escapeHtml(_recState.masterSearch) + '" aria-label="Cari instansi rekrutmen" />',
      '    <button type="button" class="rc-search-clear" id="rc-rec-master-clear" aria-label="Bersihkan pencarian" style="display:' + (_recState.masterSearch ? 'inline-flex' : 'none') + ';">×</button>',
      '  </div>',
      '  <div class="rc-rec-status-switch" role="group" aria-label="Mode Tampilan">',
      '    <button type="button" class="rc-rec-status-btn' + (_recState.masterView === 'table' ? ' active' : '') + '" data-rec-master-view="table" style="' + (_recState.masterView === 'table' ? 'background:var(--bg-surface);color:var(--label-primary);box-shadow:var(--shadow-sm);' : '') + '">Table</button>',
      '    <button type="button" class="rc-rec-status-btn' + (_recState.masterView === 'cards' ? ' active' : '') + '" data-rec-master-view="cards" style="' + (_recState.masterView === 'cards' ? 'background:var(--bg-surface);color:var(--label-primary);box-shadow:var(--shadow-sm);' : '') + '">Cards</button>',
      '  </div>',
      '</div>',
      '<div id="rc-rec-master-results">' + renderMasterResultsHtml(filtered, state) + '</div>',
      renderKemenkeuEselon1Card(data),
      renderSingleChoiceGuardCard(state)
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     6. Tab 2 Renderer: Selection & Interactive SKD 460+ Simulator
     ------------------------------------------------------------------------ */
  function buildRingSvg(pct, isPass) {
    var r = 44;
    var c = 2 * Math.PI * r;
    var offset = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
    var strokeColor = isPass ? 'var(--accent-primary)' : 'var(--apple-red)';
    return [
      '<svg width="108" height="108" viewBox="0 0 108 108" aria-hidden="true">',
      '  <circle cx="54" cy="54" r="' + r + '" fill="none" stroke="var(--bg-surface-tertiary)" stroke-width="10"/>',
      '  <circle id="rc-skd-ring-arc" cx="54" cy="54" r="' + r + '" fill="none" stroke="' + strokeColor + '" stroke-width="10" stroke-linecap="round" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + offset.toFixed(2) + '" transform="rotate(-90 54 54)" style="transition: stroke-dashoffset 220ms var(--spring-snappy), stroke 180ms ease;"/>',
      '</svg>'
    ].join('');
  }

  function renderSelectionCategoryRowsHtml(evalObj) {
    return evalObj.categoryResults.map(function (cat) {
      var badgeCls = cat.pass ? 'pill-green' : 'pill-red';
      var badgeTxt = cat.pass ? 'MEMENUHI PG' : 'BELUM LULUS';
      var minTxt = [
        cat.twkMin ? 'TWK≥' + cat.twkMin : '',
        cat.tiuMin ? 'TIU≥' + cat.tiuMin : '',
        cat.tkpMin ? 'TKP≥' + cat.tkpMin : '',
        'Total≥' + cat.totalMin
      ].filter(Boolean).join(' · ');

      return [
        '<div class="rc-rec-cat-row ' + (cat.pass ? 'is-pass' : 'is-fail') + '" data-skd-cat-row="' + escapeHtml(cat.category) + '">',
        '  <div style="min-width:0;">',
        '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">',
        '      <strong style="font-size:13px;">' + escapeHtml(cat.category) + '</strong>',
        '      <span class="apple-pill" style="font-size:10.5px;padding:1px 7px;">' + escapeHtml(cat.relevance) + '</span>',
        '    </div>',
        '    <div class="type-footnote tabular-nums" style="color:var(--label-secondary);margin-top:2px;">Ambang: ' + escapeHtml(minTxt) + ' · <span style="color:' + (cat.pass ? 'var(--accent-primary)' : 'var(--apple-red)') + ';font-weight:600;">' + escapeHtml(cat.reason) + '</span></div>',
        '  </div>',
        '  <span class="apple-pill ' + badgeCls + '">' + badgeTxt + '</span>',
        '</div>'
      ].join('\n');
    }).join('\n');
  }

  function updateSkdSimulatorDOM(rootEl, skdSim, skdStructure) {
    if (!rootEl) return;
    var ev = computeSkdEvaluation(skdSim, skdStructure);
    var activePreset = detectSkdPreset(ev);

    /* Update preset pill highlight */
    rootEl.querySelectorAll('[data-skd-preset]').forEach(function (btn) {
      var isAct = btn.getAttribute('data-skd-preset') === activePreset;
      btn.classList.toggle('apple-btn-primary', isAct);
      btn.classList.toggle('apple-btn-secondary', !isAct);
    });

    /* Update per-slider readout without touching the slider element value if user is dragging it unless forceSync */
    var fields = [
      { key: 'twk', val: ev.twk, max: 150, pg: 65, target: 120 },
      { key: 'tiu', val: ev.tiu, max: 175, pg: 80, target: 150 },
      { key: 'tkp', val: ev.tkp, max: 225, pg: 166, target: 190 },
      { key: 'skb', val: ev.skb, max: 100, pg: 70, target: 85 }
    ];
    fields.forEach(function (f) {
      var valEl = rootEl.querySelector('[data-skd-val="' + f.key + '"]');
      if (valEl) valEl.textContent = String(f.val);
      var numEl = rootEl.querySelector('[data-skd-num="' + f.key + '"]');
      if (numEl && (typeof document === 'undefined' || document.activeElement !== numEl)) {
        numEl.value = String(f.val);
      }
      var statusEl = rootEl.querySelector('[data-skd-sub-badge="' + f.key + '"]');
      if (statusEl) {
        if (f.key === 'skb') {
          var skbOk = f.val >= 85;
          statusEl.className = 'apple-pill tabular-nums ' + (skbOk ? 'pill-green' : (f.val >= 70 ? 'pill-blue' : 'pill-orange'));
          statusEl.textContent = skbOk ? 'Target ≥85% Tercapai' : ('Gap ke 85%: ' + (f.val - 85));
        } else {
          var pass = f.val >= f.pg;
          var diff = f.val - f.pg;
          statusEl.className = 'apple-pill tabular-nums ' + (pass ? 'pill-green' : 'pill-red');
          statusEl.textContent = (pass ? 'Lulus PG (' : 'Di bawah PG (') + (diff >= 0 ? '+' : '') + diff + ')';
        }
      }
      var sliderEl = rootEl.querySelector('[data-skd-slider="' + f.key + '"]');
      if (sliderEl) {
        if (typeof document === 'undefined' || document.activeElement !== sliderEl) {
          sliderEl.value = String(f.val);
        }
        var pctFill = Math.round((f.val / f.max) * 100);
        if (sliderEl.style) {
          sliderEl.style.background = 'linear-gradient(90deg, var(--accent-primary) ' + pctFill + '%, var(--bg-surface-tertiary) ' + pctFill + '%)';
        }
      }
    });

    /* Update total score + SVG ring + margin badges */
    var totalNumEl = rootEl.querySelector('#rc-skd-total-score');
    if (totalNumEl) totalNumEl.textContent = String(ev.skdTotal);

    var ringArc = rootEl.querySelector('#rc-skd-ring-arc');
    if (ringArc) {
      var r = 44;
      var c = 2 * Math.PI * r;
      var offset = c - (Math.min(100, Math.max(0, ev.pctMax)) / 100) * c;
      ringArc.setAttribute('stroke-dashoffset', offset.toFixed(2));
      ringArc.setAttribute('stroke', ev.pgUmumPassed ? 'var(--accent-primary)' : 'var(--apple-red)');
    }

    var pctEl = rootEl.querySelector('#rc-skd-pct-max');
    if (pctEl) pctEl.textContent = fmtDec(ev.pctMax, 1) + '% dari 550';

    var overallBadge = rootEl.querySelector('#rc-skd-overall-badge');
    if (overallBadge) {
      if (ev.skdTotal >= ev.targetRestu && ev.pgUmumPassed) {
        overallBadge.className = 'apple-pill pill-green';
        overallBadge.textContent = 'TARGET EMAS RESTU (≥460) TERCAPAI';
      } else if (ev.pgUmumPassed && ev.pgCumLaudePassed) {
        overallBadge.className = 'apple-pill pill-blue';
        overallBadge.textContent = 'LULUS PG UMUM & CUM LAUDE';
      } else if (ev.pgCumLaudePassed) {
        overallBadge.className = 'apple-pill pill-indigo';
        overallBadge.textContent = 'LULUS JALUR CUM LAUDE (UMUM PERLU CEK SUBTES)';
      } else {
        overallBadge.className = 'apple-pill pill-red';
        overallBadge.textContent = 'BELUM MEMENUHI AMBANG BATAS';
      }
    }

    var marginPgEl = rootEl.querySelector('#rc-skd-margin-pg');
    if (marginPgEl) {
      marginPgEl.textContent = (ev.marginPgUmum >= 0 ? '+' : '') + ev.marginPgUmum + ' poin vs PG 311';
    }
    var marginRestuEl = rootEl.querySelector('#rc-skd-margin-restu');
    if (marginRestuEl) {
      marginRestuEl.textContent = (ev.marginRestu >= 0 ? '+' : '') + ev.marginRestu + ' poin vs Target 460';
    }

    /* Update SKB Weighted Composite (0.4 * (skdTotal / 5.5) + 0.6 * skb) */
    var compTotalEl = rootEl.querySelector('#rc-skd-composite-val');
    if (compTotalEl) compTotalEl.textContent = fmtDec(ev.compositeScore, 2);

    var compSplitEl = rootEl.querySelector('#rc-skd-composite-split');
    if (compSplitEl) {
      compSplitEl.textContent = 'SKD 40%: ' + fmtDec(ev.skdContribution, 2) + ' + SKB 60%: ' + fmtDec(ev.skbContribution, 2);
    }

    var compTierEl = rootEl.querySelector('#rc-skd-composite-tier');
    if (compTierEl) {
      if (ev.compositeScore >= 80 && ev.pgCumLaudePassed) {
        compTierEl.className = 'apple-pill pill-green';
        compTierEl.textContent = 'Kompetitif Top Formasi';
      } else if (ev.compositeScore >= 70 && ev.pgCumLaudePassed) {
        compTierEl.className = 'apple-pill pill-blue';
        compTierEl.textContent = 'Aman Masuk Perhitungan';
      } else {
        compTierEl.className = 'apple-pill pill-orange';
        compTierEl.textContent = 'Perlu Penguatan Skor';
      }
    }

    /* Update 5 category pass/fail rows */
    var catWrap = rootEl.querySelector('#rc-skd-cat-list');
    if (catWrap) {
      RC_SAFE_DOM.setSafeHtml(catWrap, renderSelectionCategoryRowsHtml(ev));
    }

    /* Also sync Hero KPI Strip live SKD pill */
    var heroSkdEl = rootEl.querySelector('#rc-rec-hero-skd');
    if (heroSkdEl) heroSkdEl.textContent = ev.skdTotal + ' / ' + ev.maxTotal;
    var heroSkdSubEl = rootEl.querySelector('#rc-rec-hero-skd-sub');
    if (heroSkdSubEl) {
      heroSkdSubEl.textContent = 'Komposit ' + fmtDec(ev.compositeScore, 2) + ' · ' + (ev.pgCumLaudePassed ? 'Lulus Cum Laude' : 'Belum PG');
    }
  }

  function renderSelectionTab(data, state, globalTrack) {
    var st = data.skdStructure || {};
    var sim = state.skdSim || { twk: 120, tiu: 150, tkp: 190, skb: 85 };
    var ev = computeSkdEvaluation(sim, st);
    var activePreset = detectSkdPreset(ev);
    var subtests = Array.isArray(st.subtests) ? st.subtests : [];
    var selArch = Array.isArray(data.selectionArchitecture) ? data.selectionArchitecture : [];

    var durationMin = Number(st.durationMin) || 100;
    var totalQ = Number(st.totalQuestions) || 110;
    var bufferMin = Number(st.reviewBufferMin !== undefined ? st.reviewBufferMin : 5);
    var twkMin = (subtests[0] && Number(subtests[0].allocMinutes)) || 22;
    var tiuMin = (subtests[1] && Number(subtests[1].allocMinutes)) || 40;
    var tkpMin = (subtests[2] && Number(subtests[2].allocMinutes)) || 33;

    var sliders = [
      { key: 'twk', label: 'TWK · Tes Wawasan Kebangsaan', val: ev.twk, max: 150, pgText: 'PG Umum ≥65 · Target Restu 120', pg: 65 },
      { key: 'tiu', label: 'TIU · Tes Intelegensi Umum', val: ev.tiu, max: 175, pgText: 'PG Umum ≥80 / Cum Laude ≥85 · Target 150', pg: 80 },
      { key: 'tkp', label: 'TKP · Tes Karakteristik Pribadi', val: ev.tkp, max: 225, pgText: 'PG Umum ≥166 · Target Restu 190', pg: 166 },
      { key: 'skb', label: 'Simulasi Akurasi SKB (Bobot 60%)', val: ev.skb, max: 100, pgText: 'Target Kompetitif ≥85 / 100', pg: 70 }
    ];

    var selMatchTrack = function (rowId) {
      var t = normalizeTrack(globalTrack || 'ALL');
      if (t === 'ALL') return false;
      if (t === 'TRACK_1') return rowId === 'SEL-01' || rowId === 'SEL-02' || rowId === 'SEL-03';
      if (t === 'TRACK_2') return rowId === 'SEL-04';
      if (t === 'TRACK_3') return rowId === 'SEL-05';
      if (t === 'TRACK_4') return rowId === 'SEL-06';
      return false;
    };

    var tpdState = (state && state.tpdSim) || { tpdPct: 88, toeflItp: 590 };
    var shlState = (state && state.shlSim) || { shlPct: 87, toeic: 865 };

    var simModeSwitchHtml = [
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;" role="group" aria-label="Mode Simulator Seleksi">',
      '  <button type="button" class="rc-filter-chip' + (_recState.simMode === 'skd' ? ' active' : '') + '" data-sim-mode="skd">Mode 1: SKD CAT BKN (CPNS)</button>',
      '  <button type="button" class="rc-filter-chip' + (_recState.simMode === 'tpd' ? ' active' : '') + '" data-sim-mode="tpd">Mode 2: TPD + TOEFL (BI/OJK/LPS)</button>',
      '  <button type="button" class="rc-filter-chip' + (_recState.simMode === 'shl' ? ' active' : '') + '" data-sim-mode="shl">Mode 3: SHL + TOEIC (ODP/Danantara)</button>',
      '</div>'
    ].join('');

    if (_recState.simMode === 'tpd') {
      var tpdPass = tpdState.tpdPct >= 85 && tpdState.toeflItp >= 525;
      var ksskScore = Math.round(tpdState.tpdPct * 0.65 + ((tpdState.toeflItp - 310) / 367) * 35);
      return [
        simModeSwitchHtml,
        '<section class="rc-bento-card">',
        '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
        '    <div><h3 class="type-title-3">Simulator Otoritas KSSK (BI PCPM • OJK PCAM • LPS PCP)</h3></div>',
        '    <span class="apple-pill ' + (tpdPass ? 'pill-green' : 'pill-orange') + ' tabular-nums">' + (tpdPass ? 'LOLOS THRESHOLD KSSK ✓' : 'PERLU PENGUATAN') + '</span>',
        '  </div>',
        '  <div class="rc-bento-card-body"><div class="rc-rec-sim-grid">',
        '    <div style="display:flex;flex-direction:column;gap:12px;">',
        '      <div class="rc-rec-slider-card"><div class="rc-rec-slider-head"><div><label class="type-callout" style="font-weight:600;">Skor Akurasi TPD &amp; Psikometri BI/OJK</label><div class="type-footnote" style="color:var(--label-secondary);">Ambang Kompetitif ≥85% (PCPM / PCAM)</div></div><div class="rc-rec-slider-score tabular-nums">' + tpdState.tpdPct + '%</div></div><input type="range" class="rc-slider" min="40" max="100" step="1" value="' + tpdState.tpdPct + '" data-tpd-slider="tpdPct" /></div>',
        '      <div class="rc-rec-slider-card"><div class="rc-rec-slider-head"><div><label class="type-callout" style="font-weight:600;">Skor TOEFL ITP (Min BI/OJK 500–525)</label><div class="type-footnote" style="color:var(--label-secondary);">Target Kompetitif Restu ≥590</div></div><div class="rc-rec-slider-score tabular-nums">' + tpdState.toeflItp + '</div></div><input type="range" class="rc-slider" min="310" max="677" step="5" value="' + tpdState.toeflItp + '" data-tpd-slider="toeflItp" /></div>',
        '    </div>',
        '    <div class="apple-tile" style="padding:18px;display:flex;flex-direction:column;justify-content:center;gap:8px;background:var(--accent-tint-bg);">',
        '      <span class="type-caption-2" style="color:var(--accent-primary);">INDEKS KESIAPAN OTORITAS KSSK</span>',
        '      <div class="type-large-title tabular-nums">' + ksskScore + ' / 100</div>',
        '      <div class="type-footnote" style="color:var(--label-secondary);">BI PCPM (min 500/6.0) • OJK PCAM (525) • LPS (500)</div>',
        '    </div>',
        '  </div></div>',
        '</section>'
      ].join('\n');
    }

    if (_recState.simMode === 'shl') {
      var shlPass = shlState.shlPct >= 80 && shlState.toeic >= 700;
      var bankScore = Math.round(shlState.shlPct * 0.65 + (shlState.toeic / 990) * 35);
      return [
        simModeSwitchHtml,
        '<section class="rc-bento-card">',
        '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
        '    <div><h3 class="type-title-3">Simulator ODP Banking &amp; Danantara (SHL + TOEIC)</h3></div>',
        '    <span class="apple-pill ' + (shlPass ? 'pill-green' : 'pill-orange') + ' tabular-nums">' + (shlPass ? 'COMPETITIVE ODP/SWF ✓' : 'BELUM AMAN') + '</span>',
        '  </div>',
        '  <div class="rc-bento-card-body"><div class="rc-rec-sim-grid">',
        '    <div style="display:flex;flex-direction:column;gap:12px;">',
        '      <div class="rc-rec-slider-card"><div class="rc-rec-slider-head"><div><label class="type-callout" style="font-weight:600;">Persentil SHL Numerical &amp; Verbal</label><div class="type-footnote" style="color:var(--label-secondary);">Cut-off Mandiri ODP / BRI BFLP ≥80th%</div></div><div class="rc-rec-slider-score tabular-nums">' + shlState.shlPct + '%</div></div><input type="range" class="rc-slider" min="30" max="100" step="1" value="' + shlState.shlPct + '" data-shl-slider="shlPct" /></div>',
        '      <div class="rc-rec-slider-card"><div class="rc-rec-slider-head"><div><label class="type-callout" style="font-weight:600;">Skor TOEIC Banking Standard</label><div class="type-footnote" style="color:var(--label-secondary);">Min 500 • Target ODP Mandiri/Danantara 850+</div></div><div class="rc-rec-slider-score tabular-nums">' + shlState.toeic + '</div></div><input type="range" class="rc-slider" min="300" max="990" step="10" value="' + shlState.toeic + '" data-shl-slider="toeic" /></div>',
        '    </div>',
        '    <div class="apple-tile" style="padding:18px;display:flex;flex-direction:column;justify-content:center;gap:8px;background:var(--accent-tint-bg);">',
        '      <span class="type-caption-2" style="color:var(--accent-primary);">INDEKS KESIAPAN ODP / SWF</span>',
        '      <div class="type-large-title tabular-nums">' + bankScore + ' / 100</div>',
        '      <div class="type-footnote" style="color:var(--label-secondary);">Mandiri ODP • BRI BFLP • BTN ODP • Danantara / IDX</div>',
        '    </div>',
        '  </div></div>',
        '</section>'
      ].join('\n');
    }

    return [
      simModeSwitchHtml,
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">Simulator SKD CAT BKN (460+) &amp; Komposit SKB</h3>',
      '    </div>',
      '    <div class="rc-rec-preset-row">',
      Object.keys(SKD_PRESETS).map(function (k) {
        var p = SKD_PRESETS[k];
        var isAct = activePreset === p.key;
        return '<button type="button" class="apple-btn apple-btn-sm ' + (isAct ? 'apple-btn-primary' : 'apple-btn-secondary') + '" data-skd-preset="' + p.key + '">' + escapeHtml(p.label) + '</button>';
      }).join(''),
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-rec-sim-grid">',
      '      <div style="display:flex;flex-direction:column;gap:12px;">',
      sliders.map(function (sl) {
        var pass = sl.val >= sl.pg;
        var diff = sl.val - sl.pg;
        var badgeHtml;
        if (sl.key === 'skb') {
          badgeHtml = '<span class="apple-pill tabular-nums ' + (sl.val >= 85 ? 'pill-green' : (sl.val >= 70 ? 'pill-blue' : 'pill-orange')) + '" data-skd-sub-badge="skb">' + (sl.val >= 85 ? 'Target ≥85% Tercapai' : 'Gap ke 85%: ' + (sl.val - 85)) + '</span>';
        } else {
          badgeHtml = '<span class="apple-pill tabular-nums ' + (pass ? 'pill-green' : 'pill-red') + '" data-skd-sub-badge="' + sl.key + '">' + (pass ? 'Lulus PG (' : 'Di bawah PG (') + (diff >= 0 ? '+' : '') + diff + ')</span>';
        }
        return [
          '<div class="rc-rec-slider-card">',
          '  <div class="rc-rec-slider-head">',
          '    <div>',
          '      <label class="type-callout" for="rc-skd-input-' + sl.key + '" style="display:block;font-weight:600;">' + escapeHtml(sl.label) + '</label>',
          '      <span class="type-footnote" style="color:var(--label-secondary);">' + escapeHtml(sl.pgText) + '</span>',
          '    </div>',
          '    <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">',
          '      <input type="number" inputmode="numeric" min="0" max="' + sl.max + '" step="1" class="rc-rec-num-input tabular-nums" value="' + sl.val + '" data-skd-num="' + sl.key + '" aria-label="Skor ' + escapeHtml(sl.label) + '" />',
          '      <span class="rc-rec-slider-score" data-skd-val="' + sl.key + '" style="display:none;">' + sl.val + '</span>',
          '      <span class="type-footnote tabular-nums" style="color:var(--label-secondary);"> / ' + sl.max + '</span>',
          '    </div>',
          '  </div>',
          '  <input type="range" id="rc-skd-input-' + sl.key + '" class="rc-slider" min="0" max="' + sl.max + '" step="1" value="' + sl.val + '" data-skd-slider="' + sl.key + '" aria-label="' + escapeHtml(sl.label) + '" style="background:linear-gradient(90deg, var(--accent-primary) ' + Math.round((sl.val / sl.max) * 100) + '%, var(--bg-surface-tertiary) ' + Math.round((sl.val / sl.max) * 100) + '%);" />',
          '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
          '    <span class="type-footnote tabular-nums" style="color:var(--label-tertiary);">0 · ' + sl.max + '</span>',
          '    ' + badgeHtml,
          '  </div>',
          '</div>'
        ].join('\n');
      }).join('\n'),
      '      </div>',
      '      <div style="display:flex;flex-direction:column;gap:14px;">',
      '        <div class="rc-rec-hero-score-box">',
      '          <div class="rc-rec-ring-wrap">',
      '            ' + buildRingSvg(ev.pctMax, ev.pgUmumPassed),
      '            <div class="rc-rec-ring-center">',
      '              <div class="type-title-2 tabular-nums" id="rc-skd-total-score">' + ev.skdTotal + '</div>',
      '              <div class="type-footnote tabular-nums" style="color:var(--label-secondary);">/ ' + ev.maxTotal + '</div>',
      '            </div>',
      '          </div>',
      '          <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px;">',
      '            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
      '              <span class="apple-pill ' + (ev.skdTotal >= ev.targetRestu && ev.pgUmumPassed ? 'pill-green' : (ev.pgCumLaudePassed ? 'pill-blue' : 'pill-red')) + '" id="rc-skd-overall-badge">' + (ev.skdTotal >= ev.targetRestu && ev.pgUmumPassed ? 'TARGET EMAS RESTU (≥460) TERCAPAI' : (ev.pgUmumPassed ? 'LULUS PG UMUM & CUM LAUDE' : (ev.pgCumLaudePassed ? 'LULUS JALUR CUM LAUDE' : 'BELUM MEMENUHI AMBANG BATAS'))) + '</span>',
      '              <span class="type-footnote tabular-nums" id="rc-skd-pct-max" style="color:var(--label-secondary);">' + fmtDec(ev.pctMax, 1) + '% dari 550</span>',
      '            </div>',
      '            <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:12.5px;" class="tabular-nums">',
      '              <span id="rc-skd-margin-pg" style="font-weight:600;color:var(--label-primary);">' + (ev.marginPgUmum >= 0 ? '+' : '') + ev.marginPgUmum + ' poin vs PG 311</span>',
      '              <span style="color:var(--label-tertiary);">·</span>',
      '              <span id="rc-skd-margin-restu" style="font-weight:600;color:var(--accent-primary);">' + (ev.marginRestu >= 0 ? '+' : '') + ev.marginRestu + ' poin vs Target 460</span>',
      '            </div>',
      '            <div class="apple-tile" style="padding:10px 12px;margin-top:2px;background:var(--bg-surface);">',
      '              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
      '                <div>',
      '                  <div class="type-caption-2" style="color:var(--label-secondary);">Skor Akhir Integrasi (40% SKD + 60% SKB)</div>',
      '                  <div class="type-footnote tabular-nums" id="rc-skd-composite-split" style="color:var(--label-secondary);margin-top:2px;">SKD 40%: ' + fmtDec(ev.skdContribution, 2) + ' + SKB 60%: ' + fmtDec(ev.skbContribution, 2) + '</div>',
      '                </div>',
      '                <div style="text-align:right;">',
      '                  <span class="type-title-2 tabular-nums" id="rc-skd-composite-val" style="color:var(--accent-primary);">' + fmtDec(ev.compositeScore, 2) + '</span>',
      '                  <span class="type-footnote" style="color:var(--label-secondary);"> / 100</span>',
      '                  <div style="margin-top:2px;"><span class="apple-pill ' + (ev.compositeScore >= 80 && ev.pgCumLaudePassed ? 'pill-green' : (ev.compositeScore >= 70 && ev.pgCumLaudePassed ? 'pill-blue' : 'pill-orange')) + '" id="rc-skd-composite-tier">' + (ev.compositeScore >= 80 && ev.pgCumLaudePassed ? 'Kompetitif Top Formasi' : (ev.compositeScore >= 70 && ev.pgCumLaudePassed ? 'Aman Masuk Perhitungan' : 'Perlu Penguatan Skor')) + '</span></div>',
      '                </div>',
      '              </div>',
      '            </div>',
      '          </div>',
      '        </div>',
      '        <div>',
      '          <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:8px;">Evaluasi Kelulusan 5 Kategori Resmi SKD</div>',
      '          <div class="rc-rec-cat-list" id="rc-skd-cat-list">' + renderSelectionCategoryRowsHtml(ev) + '</div>',
      '        </div>',
      '        <div class="apple-tile">',
      '          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">',
      '            <span class="type-caption-2" style="color:var(--label-secondary);">Manajemen Waktu CAT BKN (' + durationMin + ' Menit / ' + totalQ + ' Soal)</span>',
      '            <span class="apple-pill tabular-nums">~54,5 dtk/soal · Buffer ' + bufferMin + ' mnt (Target Sprint 12 mnt)</span>',
      '          </div>',
      '          <div class="rc-rec-time-bar" role="img" aria-label="Alokasi waktu TWK 22 menit, TIU 40 menit, TKP 33 menit, Review Buffer 5 menit">',
      '            <div class="rc-rec-time-seg" style="width:' + twkMin + '%;background:var(--apple-blue);" title="TWK ' + twkMin + ' menit"></div>',
      '            <div class="rc-rec-time-seg" style="width:' + tiuMin + '%;background:var(--accent-primary);" title="TIU ' + tiuMin + ' menit"></div>',
      '            <div class="rc-rec-time-seg" style="width:' + tkpMin + '%;background:var(--apple-indigo);" title="TKP ' + tkpMin + ' menit"></div>',
      '            <div class="rc-rec-time-seg" style="width:' + bufferMin + '%;background:var(--apple-orange);" title="Review Buffer ' + bufferMin + ' menit"></div>',
      '          </div>',
      '          <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:8px;font-size:12px;color:var(--label-secondary);" class="tabular-nums">',
      '            <span><strong style="color:var(--apple-blue);">TWK:</strong> ' + twkMin + ' mnt (30 soal)</span>',
      '            <span><strong style="color:var(--accent-primary);">TIU:</strong> ' + tiuMin + ' mnt (35 soal)</span>',
      '            <span><strong style="color:var(--apple-indigo);">TKP:</strong> ' + tkpMin + ' mnt (45 soal)</span>',
      '            <span><strong style="color:var(--apple-orange);">Review Buffer:</strong> ' + bufferMin + ' mnt resmi (12 mnt jika sprint 88 mnt)</span>',
      '          </div>',
      '        </div>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</section>',
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header">',
      '    <div>',
      '      <h3 class="type-title-3">Struktur 3 Subtes SKD CAT BKN</h3>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-table-wrap" style="box-shadow:none;">',
      '      <table class="rc-table">',
      '        <thead>',
      '          <tr>',
      '            <th>Subtes</th>',
      '            <th class="num">Soal</th>',
      '            <th>Aturan Skor</th>',
      '            <th class="num">Maks</th>',
      '            <th class="num">PG Umum</th>',
      '            <th class="num">PG Cum Laude</th>',
      '            <th class="num">Target Restu</th>',
      '            <th class="num">Margin</th>',
      '            <th class="num">Alokasi</th>',
      '          </tr>',
      '        </thead>',
      '        <tbody>',
      subtests.map(function (s) {
        return [
          '<tr>',
          '  <td><strong>' + escapeHtml(s.code) + '</strong> · ' + escapeHtml(s.name) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(s.questions) + '</td>',
          '  <td>' + escapeHtml(s.scoringRule) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(s.maxScore) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(s.pgUmum) + '</td>',
          '  <td class="num tabular-nums">' + (s.pgCumLaude ? '≥' + escapeHtml(s.pgCumLaude) : 'Ikut Total') + '</td>',
          '  <td class="num tabular-nums"><strong style="color:var(--accent-primary);">' + escapeHtml(s.targetRestu) + '</strong> (' + fmtDec(s.pctTarget, 1) + '%)</td>',
          '  <td class="num tabular-nums">+' + escapeHtml(s.marginAman) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(s.allocMinutes) + ' mnt</td>',
          '</tr>'
        ].join('');
      }).join('\n'),
      '        </tbody>',
      '      </table>',
      '    </div>',
      '  </div>',
      '</section>',
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header">',
      '    <h3 class="type-title-3">Arsitektur Seleksi 6 Jalur Strategis</h3>',
      '    <span class="apple-pill tabular-nums">' + selArch.length + ' Jalur</span>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-rec-arch-grid">',
      selArch.map(function (row) {
        var hl = selMatchTrack(row.id);
        var parts = String(row.trackAndBasis || '').split(':');
        var trackCode = (parts[0] || '').trim();
        var restName = (parts.slice(1).join(':') || row.trackAndBasis || '').trim();
        var basisMatch = restName.match(/\(([^)]+)\)\s*$/);
        var shortTitle = basisMatch ? restName.replace(/\s*\([^)]+\)\s*$/, '').trim() : restName;
        var legalBasis = basisMatch ? basisMatch[1] : '';
        var visualMeta = (function (txt) {
          if (/1A|Kemenkeu/i.test(txt)) {
            return {
              s1: 'SKD CAT 40%', s2: 'SKB & Keuangan 60%', s3: 'Psiko · MCU · Panel',
              tgt: 'SKD >=460 · SKB >=85%',
              bars: [[40, 'var(--apple-blue)'], [30, '#38BDF8'], [30, '#5E5CE6']]
            };
          }
          if (/1B|BPK RI/i.test(txt)) {
            return {
              s1: 'SKD CAT 40%', s2: 'SPKN & Audit 60%', s3: 'Psiko + MMPI 24%',
              tgt: 'SKD >=460 · Lolos MMPI',
              bars: [[40, 'var(--apple-blue)'], [30, '#38BDF8'], [30, '#AF52DE']]
            };
          }
          if (/1C|BPKP/i.test(txt)) {
            return {
              s1: 'SKD CAT 40%', s2: 'SPIP & SAIPI 42%', s3: 'Psiko · Panel 18%',
              tgt: 'SKD >=450 · 1.050 Kuota',
              bars: [[40, 'var(--apple-blue)'], [42, '#007AFF'], [18, '#5E5CE6']]
            };
          }
          if (/Track 2|PCPM|OJK|LPS/i.test(txt)) {
            return {
              s1: 'TPD Daring + POF', s2: 'Teknis + TOEFL', s3: 'MMPI · LGD · Direksi',
              tgt: 'TPD >=85% · TOEFL >=580',
              bars: [[30, '#38BDF8'], [35, 'var(--apple-blue)'], [35, '#5E5CE6']]
            };
          }
          if (/Track 3|Mandiri|BFLP|ODP/i.test(txt)) {
            return {
              s1: 'ATS CV + SHL Test', s2: 'Case Kredit 5C/7P', s3: 'FGD · TOEIC · BOD',
              tgt: 'SHL >=85% · TOEIC >=850',
              bars: [[34, '#38BDF8'], [33, 'var(--apple-blue)'], [33, '#5E5CE6']]
            };
          }
          return {
            s1: 'CV & Portofolio', s2: 'FinMod DCF & POJK', s3: '5m Pitch · Panel CIO',
            tgt: '20 ER · WPPE · FMVA · CFA1',
            bars: [[25, '#38BDF8'], [45, 'var(--apple-blue)'], [30, '#5E5CE6']]
          };
        })(trackCode + ' ' + shortTitle);
        return [
          '<details class="rc-rec-arch-card' + (hl ? ' is-highlight' : '') + '"' + (hl ? ' style="border-color:color-mix(in srgb, var(--accent-primary) 50%, var(--glass-border));"' : '') + '>',
          '  <summary class="rc-rec-arch-summary">',
          '    <div class="rc-rec-arch-top">',
          '      <div style="display:flex;align-items:center;gap:7px;min-width:0;flex-wrap:wrap;">',
          '        <span class="apple-pill ' + (hl ? 'pill-accent' : 'pill-blue') + ' pill-compact">' + escapeHtml(trackCode || row.id || 'Track') + '</span>',
          '        <strong style="font-size:13.5px;line-height:1.25;color:var(--label-primary);">' + escapeHtml(shortTitle) + '</strong>',
          '      </div>',
          '      <div style="display:flex;align-items:center;gap:7px;flex-shrink:0;">',
          '        <span class="apple-pill pill-compact tabular-nums" style="background:color-mix(in srgb, var(--accent-primary) 11%, transparent);color:var(--accent-primary);font-weight:700;">' + escapeHtml(visualMeta.tgt) + '</span>',
          '        <span class="rc-rec-arch-chev" aria-hidden="true">&#9656;</span>',
          '      </div>',
          '    </div>',
          '    <div class="rc-rec-arch-stages">',
          '      <div class="rc-rec-arch-stage"><div class="rc-rec-arch-stage-lbl">1. Skrining</div><div class="rc-rec-arch-stage-val">' + escapeHtml(visualMeta.s1) + '</div></div>',
          '      <div class="rc-rec-arch-stage"><div class="rc-rec-arch-stage-lbl">2. Teknis</div><div class="rc-rec-arch-stage-val">' + escapeHtml(visualMeta.s2) + '</div></div>',
          '      <div class="rc-rec-arch-stage"><div class="rc-rec-arch-stage-lbl">3. Final</div><div class="rc-rec-arch-stage-val">' + escapeHtml(visualMeta.s3) + '</div></div>',
          '    </div>',
          '    <div class="rc-rec-arch-weight" aria-hidden="true">',
          visualMeta.bars.map(function (b) {
            return '<span style="width:' + b[0] + '%;background:' + b[1] + ';border-radius:9999px;"></span>';
          }).join(''),
          '    </div>',
          '  </summary>',
          '  <div class="rc-rec-arch-body">',
          (legalBasis ? '    <div class="rc-rec-arch-kv" style="grid-column:1 / -1;"><strong style="color:var(--label-primary);">Dasar Hukum:</strong> ' + escapeHtml(legalBasis) + '</div>' : ''),
          '    <div class="rc-rec-arch-kv"><strong style="color:var(--label-primary);">Skrining Awal:</strong><br>' + escapeHtml(row.primaryScreening) + '</div>',
          '    <div class="rc-rec-arch-kv"><strong style="color:var(--label-primary);">Tes Teknis &amp; Bobot:</strong><br>' + escapeHtml(row.technicalWeight) + '</div>',
          '    <div class="rc-rec-arch-kv"><strong style="color:var(--label-primary);">Psiko / Medis / Pitch:</strong><br>' + escapeHtml(row.psychoMedicalGate) + '</div>',
          '    <div class="rc-rec-arch-kv" style="border-color:color-mix(in srgb, var(--apple-red) 28%, var(--separator));"><strong style="color:var(--apple-red);">Bottleneck:</strong><br>' + escapeHtml(row.finalBottleneck) + '</div>',
          '    <div class="rc-rec-arch-kv" style="grid-column:1 / -1;border-color:color-mix(in srgb, var(--accent-primary) 30%, var(--separator));"><strong style="color:var(--accent-primary);">Target Restu:</strong> ' + escapeHtml(row.restuTargetScore) + '</div>',
          '  </div>',
          '</details>'
        ].join('');
      }).join('\n'),
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     7. Tab 3 Renderer: Compensation Benchmark + SVG Chart + 3-Way Comparator
     ------------------------------------------------------------------------ */
  function renderCompensationChartSvg(rows, metricKey) {
    if (!rows || rows.length === 0) {
      return '<div class="type-subheadline" style="color:var(--label-secondary);padding:16px;">Tidak ada data kompensasi pada filter jalur ini.</div>';
    }

    var sorted = rows.slice().sort(function (a, b) {
      return compMetricValue(b, metricKey) - compMetricValue(a, metricKey);
    });

    var maxVal = sorted.reduce(function (m, r) { return Math.max(m, compMetricValue(r, metricKey)); }, 1);
    var avgVal = sorted.reduce(function (s, r) { return s + compMetricValue(r, metricKey); }, 0) / sorted.length;

    var width = 920;
    var leftPad = 268;
    var rightPad = 148;
    var topPad = 26;
    var rowH = 30;
    var barH = 18;
    var plotW = width - leftPad - rightPad;
    var height = topPad + sorted.length * rowH + 18;
    var avgX = leftPad + (avgVal / maxVal) * plotW;

    var trackHex = function (tl) {
      var code = normalizeTrack(tl);
      if (code === 'TRACK_1') return 'var(--accent-primary)';
      if (code === 'TRACK_2') return 'var(--apple-indigo)';
      if (code === 'TRACK_3') return 'var(--apple-blue)';
      if (code === 'TRACK_4') return 'var(--apple-orange)';
      return 'var(--label-secondary)';
    };

    var barsSvg = sorted.map(function (r, idx) {
      var val = compMetricValue(r, metricKey);
      var w = Math.max(4, (val / maxVal) * plotW);
      var y = topPad + idx * rowH;
      var barY = y + (rowH - barH) / 2;
      var fill = trackHex(r.trackLabel);
      var nameShort = r.institution.length > 36 ? r.institution.slice(0, 35) + '…' : r.institution;
      var valTxt = metricKey === 'cum5yr' ? formatCompactIDR(val) + ' (' + formatIDR(val) + ')' : formatIDR(val);
      if (metricKey === 'cum5yr') valTxt = formatCompactIDR(val);

      return [
        '<g class="rc-rec-svg-bar" data-comp-bar="' + escapeHtml(r.no) + '">',
        '  <title>' + escapeHtml(r.institution) + ': ' + escapeHtml(formatIDR(val)) + '</title>',
        '  <text x="' + (leftPad - 10) + '" y="' + (y + rowH / 2 + 4) + '" text-anchor="end" fill="var(--label-primary)" font-size="11.5" font-weight="600">' + escapeHtml(nameShort) + '</text>',
        '  <rect x="' + leftPad + '" y="' + barY + '" width="' + plotW + '" height="' + barH + '" rx="6" fill="var(--bg-surface-secondary)"/>',
        '  <rect x="' + leftPad + '" y="' + barY + '" width="' + w.toFixed(1) + '" height="' + barH + '" rx="6" fill="' + fill + '"/>',
        '  <text x="' + (leftPad + w + 8).toFixed(1) + '" y="' + (y + rowH / 2 + 4) + '" fill="var(--label-primary)" font-size="11.5" font-weight="700" style="font-variant-numeric:tabular-nums;">' + escapeHtml(valTxt) + '</text>',
        '</g>'
      ].join('');
    }).join('\n');

    return [
      '<div class="rc-rec-chart-wrap" style="width:100%;max-width:100%;overflow-x:auto;">',
      '  <svg viewBox="0 0 ' + width + ' ' + height + '" width="100%" style="width:100%;max-width:100%;height:auto;display:block;font-family:var(--font-text);" role="img" aria-label="Grafik Perbandingan Kompensasi 15 Instansi">',
      '    <line x1="' + avgX.toFixed(1) + '" y1="14" x2="' + avgX.toFixed(1) + '" y2="' + (height - 10) + '" stroke="var(--label-secondary)" stroke-width="1.2" stroke-dasharray="4 4"/>',
      '    <text x="' + avgX.toFixed(1) + '" y="11" text-anchor="middle" fill="var(--label-secondary)" font-size="10.5" font-weight="600">Rata-rata: ' + escapeHtml(formatCompactIDR(avgVal)) + '</text>',
      barsSvg,
      '  </svg>',
      '</div>'
    ].join('\n');
  }

  function renderComparatorColumnsHtml(allRows) {
    if (!allRows || allRows.length === 0) return '';
    var clampIdx = function (idx) {
      var n = Number(idx);
      if (!Number.isFinite(n) || n < 0 || n >= allRows.length) return 0;
      return n;
    };
    var slots = [clampIdx(_recState.compSlotA), clampIdx(_recState.compSlotB), clampIdx(_recState.compSlotC)];
    var selected = slots.map(function (i) { return allRows[i]; });
    var maxCum = selected.reduce(function (m, r) { return Math.max(m, compCum5Yr(r)); }, 0);

    return selected.map(function (r, slotNum) {
      var cum5 = compCum5Yr(r);
      var deltaCum = cum5 - maxCum;
      var isTop = deltaCum === 0;
      return [
        '<div class="rc-rec-compare-col" style="' + (isTop ? 'border-color:color-mix(in srgb, var(--accent-primary) 42%, transparent);' : '') + '">',
        '  <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;">',
        '    <span class="apple-pill ' + (isTop ? 'pill-green' : '') + ' tabular-nums">' + (isTop ? 'Tertinggi 5 Thn' : formatCompactIDR(deltaCum)) + '</span>',
        '  </div>',
        '  <div>',
        '    <div class="type-headline" style="font-size:15px;">' + escapeHtml(r.institution) + '</div>',
        '    <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + escapeHtml(r.entryGrade) + '</div>',
        '  </div>',
        '  <div class="rc-rec-compare-metric"><span>Training / Bln</span><strong class="tabular-nums">' + escapeHtml(formatIDR(r.compTrainingMonthly)) + '</strong></div>',
        '  <div class="rc-rec-compare-metric"><span>Tetap / Bln</span><strong class="tabular-nums">' + escapeHtml(formatIDR(r.compPermMonthly)) + '</strong></div>',
        '  <div class="rc-rec-compare-metric"><span>Bonus / THR</span><strong class="tabular-nums">' + escapeHtml(formatIDR(r.compAnnualBonus)) + '</strong></div>',
        '  <div class="rc-rec-compare-metric"><span>Total Tahun-1</span><strong class="tabular-nums" style="color:var(--apple-blue);">' + escapeHtml(formatIDR(r.compYear1Total)) + '</strong></div>',
        '  <div class="rc-rec-compare-metric"><span>Thn 3–5 / Bln</span><strong class="tabular-nums" style="color:var(--apple-indigo);">' + escapeHtml(formatIDR(r.compYear3to5Monthly)) + '</strong></div>',
        '  <div class="rc-rec-compare-metric"><span>Kumulatif 5 Thn</span><strong class="tabular-nums" style="color:var(--accent-primary);">' + escapeHtml(formatIDR(cum5)) + '</strong></div>',
        '  <div class="type-footnote" style="color:var(--label-secondary);line-height:1.4;"><strong>Non-Finansial:</strong> ' + escapeHtml(r.nonFinancialBenefits) + '</div>',
        '</div>'
      ].join('\n');
    }).join('\n');
  }

  function renderCompensationTab(data, state, globalTrack) {
    var allRows = Array.isArray(data.compensationBenchmark) ? data.compensationBenchmark : [];
    var filtered = allRows.filter(function (row) {
      return matchesGlobalTrack(row.trackLabel, globalTrack);
    });
    var sm = data.summaryMetrics || {};
    var topY1 = sm.topYear1CompIDR || 333000000;
    var avgY1 = sm.avgYear1CompIDR || 221021613;
    var topCumRow = allRows.reduce(function (best, r) {
      return (!best || compCum5Yr(r) > compCum5Yr(best)) ? r : best;
    }, null);
    var topCumVal = topCumRow ? compCum5Yr(topCumRow) : 1824000000;
    var topCumName = topCumRow ? topCumRow.institution.split(/\s*[-·:]\s*|\s+-\s+/)[0].trim() : 'BPI Danantara';

    var metricOptions = [
      { key: 'year1', label: 'Tahun-1 Total' },
      { key: 'year3to5', label: 'Tahun 3–5 Bulanan' },
      { key: 'cum5yr', label: 'Proyeksi Kumulatif 5 Tahun' }
    ];

    var buildSelect = function (slotKey, currentIdx, ariaLabel) {
      return [
        '<select class="apple-select" data-comp-slot="' + slotKey + '" aria-label="' + escapeHtml(ariaLabel) + '">',
        allRows.map(function (r, idx) {
          var sel = Number(currentIdx) === idx ? ' selected' : '';
          return '<option value="' + idx + '"' + sel + '>' + escapeHtml(r.no + '. ' + r.institution) + '</option>';
        }).join(''),
        '</select>'
      ].join('');
    };

    return [
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">Visualisasi Perbandingan Kompensasi (' + filtered.length + ' Instansi)</h3>',
      '    </div>',
      '    <div class="rc-segmented" id="rc-rec-comp-metric-seg" role="tablist" aria-label="Metrik Kompensasi">',
      '      <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      metricOptions.map(function (m) {
        var isAct = _recState.compMetric === m.key;
        return '<button type="button" class="rc-segmented-btn' + (isAct ? ' active' : '') + '" data-comp-metric="' + m.key + '" aria-selected="' + (isAct ? 'true' : 'false') + '">' + escapeHtml(m.label) + '</button>';
      }).join(''),
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body" id="rc-rec-comp-chart-stage">' + renderCompensationChartSvg(filtered, _recState.compMetric) + '</div>',
      '</section>',
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header">',
      '    <div>',
      '      <h3 class="type-title-3">Komparator Side-by-Side 3 Instansi (Proyeksi 1–5 Tahun)</h3>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-rec-compare-grid" style="margin-bottom:14px;">',
      '      <div><label class="type-caption-2" style="color:var(--label-secondary);display:block;margin-bottom:4px;">Pembanding A</label>' + buildSelect('compSlotA', _recState.compSlotA, 'Pilih Instansi Pembanding A') + '</div>',
      '      <div><label class="type-caption-2" style="color:var(--label-secondary);display:block;margin-bottom:4px;">Pembanding B</label>' + buildSelect('compSlotB', _recState.compSlotB, 'Pilih Instansi Pembanding B') + '</div>',
      '      <div><label class="type-caption-2" style="color:var(--label-secondary);display:block;margin-bottom:4px;">Pembanding C</label>' + buildSelect('compSlotC', _recState.compSlotC, 'Pilih Instansi Pembanding C') + '</div>',
      '    </div>',
      '    <div class="rc-rec-compare-grid" id="rc-rec-comp-compare-grid">' + renderComparatorColumnsHtml(allRows) + '</div>',
      '  </div>',
      '</section>',
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">Tabel Benchmark Kompensasi Lengkap</h3>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-table-wrap" style="box-shadow:none;">',
      '      <table class="rc-table" data-rec-comp-table="1">',
      '        <thead>',
      '          <tr>',
      '            <th>No</th>',
      '            <th>Instansi</th>',
      '            <th>Grade</th>',
      '            <th class="num">Training/Bln</th>',
      '            <th class="num">Tetap/Bln</th>',
      '            <th class="num">Bonus/THR</th>',
      '            <th class="num">Base 12 Bln</th>',
      '            <th class="num">Year-1 Total</th>',
      '            <th class="num">Year 3–5/Bln</th>',
      '            <th class="num">Kumulatif 5 Thn</th>',
      '            <th>Sumber Hukum &amp; Non-Finansial</th>',
      '          </tr>',
      '        </thead>',
      '        <tbody>',
      filtered.map(function (r) {
        return [
          '<tr data-rec-comp-row="' + escapeHtml(r.no) + '">',
          '  <td class="tabular-nums"><strong>' + escapeHtml(r.no) + '</strong></td>',
          '  <td style="min-width:190px;font-weight:600;">' + escapeHtml(r.institution) + '</td>',
          '  <td style="min-width:130px;font-size:12.5px;">' + escapeHtml(r.entryGrade) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(formatIDR(r.compTrainingMonthly)) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(formatIDR(r.compPermMonthly)) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(formatIDR(r.compAnnualBonus)) + '</td>',
          '  <td class="num tabular-nums">' + escapeHtml(formatIDR(r.comp12MoBase)) + '</td>',
          '  <td class="num tabular-nums"><strong style="color:var(--apple-blue);">' + escapeHtml(formatIDR(r.compYear1Total)) + '</strong></td>',
          '  <td class="num tabular-nums">' + escapeHtml(formatIDR(r.compYear3to5Monthly)) + '</td>',
          '  <td class="num tabular-nums"><strong style="color:var(--accent-primary);">' + escapeHtml(formatCompactIDR(compCum5Yr(r))) + '</strong></td>',
          '  <td style="min-width:220px;font-size:12px;"><div><strong>' + escapeHtml(r.compSource) + '</strong></div><div style="color:var(--label-secondary);margin-top:2px;">' + escapeHtml(r.nonFinancialBenefits) + '</div></td>',
          '</tr>'
        ].join('');
      }).join('\n'),
      '        </tbody>',
      '      </table>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-footer">',
      '    <span>Tertinggi Tahun-1: <strong class="tabular-nums">' + escapeHtml(formatIDR(topY1)) + '</strong> (Bank Indonesia PCPM)</span>',
      '    <span>Rata-rata Benchmark Tahun-1: <strong class="tabular-nums">' + escapeHtml(formatIDR(avgY1)) + '</strong></span>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     8. Tab 4 Renderer: UNAIR Fast-Track (10)
     ------------------------------------------------------------------------ */
  function renderFastTrackTab(data, state, globalTrack) {
    var allFt = Array.isArray(data.fastTrackUNAIR) ? data.fastTrackUNAIR : [];
    var statuses = state.itemStatuses || {};

    var enriched = allFt.filter(function (ft) {
      return matchesGlobalTrack(ft.tracks, globalTrack);
    }).map(function (ft) {
      var curSt = statuses[ft.id] || ft.status || 'planned';
      return { item: ft, status: curSt };
    });

    var counts = { completed: 0, in_progress: 0, planned: 0 };
    enriched.forEach(function (e) {
      if (e.status === 'completed') counts.completed++;
      else if (e.status === 'in_progress') counts.in_progress++;
      else counts.planned++;
    });

    var visible = enriched.filter(function (e) {
      if (_recState.ftStatusFilter === 'ALL') return true;
      return e.status === _recState.ftStatusFilter;
    });

    var pctDone = enriched.length > 0 ? Math.round((counts.completed / enriched.length) * 100) : 0;

    return [
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">10 Jalur Fast-Track &amp; Feeder Eksklusif UNAIR</h3>',
      '    </div>',
      '    <span class="apple-pill pill-green tabular-nums">' + counts.completed + ' / ' + enriched.length + ' Tercapai (' + pctDone + '%)</span>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-rec-progress-track" style="margin-bottom:14px;"><div class="rc-rec-progress-fill" style="width:' + pctDone + '%;"></div></div>',
      '    <div class="rc-toolbar-chips">',
      [
        { key: 'ALL', label: 'Semua (' + enriched.length + ')' },
        { key: 'completed', label: 'Completed (' + counts.completed + ')' },
        { key: 'in_progress', label: 'In Progress (' + counts.in_progress + ')' },
        { key: 'planned', label: 'Planned (' + counts.planned + ')' }
      ].map(function (f) {
        return '<button type="button" class="rc-filter-chip' + (_recState.ftStatusFilter === f.key ? ' active' : '') + '" data-ft-filter="' + f.key + '">' + escapeHtml(f.label) + '</button>';
      }).join(''),
      '    </div>',
      '  </div>',
      '</section>',
      '<div class="rc-card-grid" data-rec-fasttrack-grid="1">',
      visible.map(function (entry) {
        var ft = entry.item;
        var st = entry.status;
        var cls = st === 'completed' ? ' is-completed' : (st === 'in_progress' ? ' is-in-progress' : '');
        var prioCls = ft.priority === 'TERCAPAI' || st === 'completed' ? 'pill-green' : (ft.priority === 'WAJIB #1' ? 'pill-indigo' : 'pill-blue');

        return [
          '<article class="rc-rec-ft-card' + cls + '" data-rec-ft-card="' + escapeHtml(ft.id) + '" tabindex="0" role="button" aria-label="Detail ' + escapeHtml(ft.program) + '">',
          '  <div style="display:flex;flex-direction:column;gap:8px;">',
          '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
          '      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">',
          '        <span class="apple-pill tabular-nums">#' + escapeHtml(ft.no) + ' · ' + escapeHtml(ft.targetSem) + '</span>',
          '        <span class="apple-pill ' + prioCls + '">' + escapeHtml(st === 'completed' && ft.id === 'FT-01' ? 'TERCAPAI · JUARA 1 KEC 2026' : ft.priority) + '</span>',
          '      </div>',
          '    </div>',
          '    <h4 class="type-headline" style="margin:2px 0 0 0;">' + escapeHtml(ft.program) + '</h4>',
          '    <div class="type-footnote" style="color:var(--label-secondary);">Sponsor: <strong>' + escapeHtml(ft.sponsor) + '</strong></div>',
          '    <div class="apple-tile" style="padding:10px 12px;">',
          '      <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:3px;">Privilege &amp; Syarat</div>',
          '      <div style="font-size:12.5px;line-height:1.45;">' + escapeHtml(ft.privileges) + '</div>',
          '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:4px;">Syarat: ' + escapeHtml(ft.eligibility) + '</div>',
          '    </div>',
          '    <div class="rc-audit-banner ' + (st === 'completed' ? 'rc-audit-ok' : '') + '" style="padding:9px 12px;">',
          '      <div style="font-size:12.5px;"><strong style="color:var(--accent-primary);">Conversion Impact:</strong> ' + escapeHtml(ft.conversionImpact) + '</div>',
          '    </div>',
          '  </div>',
          '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:0.5px solid var(--separator);">',
          '    <div class="rc-rec-status-switch" role="group" aria-label="Ubah status ' + escapeHtml(ft.id) + '" data-ft-switch-wrap="1">',
          [
            { key: 'planned', label: 'Planned' },
            { key: 'in_progress', label: 'In Progress' },
            { key: 'completed', label: 'Completed' }
          ].map(function (opt) {
            return '<button type="button" class="rc-rec-status-btn' + (st === opt.key ? ' active' : '') + '" data-ft-id="' + escapeHtml(ft.id) + '" data-ft-set-status="' + opt.key + '">' + opt.label + '</button>';
          }).join(''),
          '    </div>',
          '  </div>',
          '</article>'
        ].join('\n');
      }).join('\n'),
      '</div>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     9. Tab 5 Renderer: 2029–2031 Parallel Calendar
     ------------------------------------------------------------------------ */
  function renderParallelTab(data, state) {
    var icons = getIcons();
    var windows = Array.isArray(data.parallelCalendar2029_2031) ? data.parallelCalendar2029_2031 : [];

    return [
      renderSingleChoiceGuardCard(state),
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">Linimasa Eksekusi Paralel 2030–2031 (' + windows.length + ' Jendela Utama)</h3>',
      '    </div>',
      '    <span class="apple-pill pill-red tabular-nums">' + windows.length + ' Jendela Seleksi</span>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-rec-timeline" data-rec-parallel-timeline="1">',
      windows.map(function (w) {
        var isCrit = Boolean(w.isCritical);
        var isSscasnPeak = w.id === 'PAR-03' || w.id === 'PAR-04' || w.id === 'PAR-05';
        return [
          '<article class="rc-rec-tl-item' + (isCrit ? ' is-critical' : '') + '" data-rec-par-row="' + escapeHtml(w.id) + '">',
          '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">',
          '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
          '      <span class="apple-pill ' + (isCrit ? 'pill-red' : 'pill-green') + ' tabular-nums">' + escapeHtml(w.id) + '</span>',
          '      <h4 class="type-headline" style="margin:0;">' + escapeHtml(w.window) + '</h4>',
          (isSscasnPeak ? '<span class="apple-pill pill-red">Jendela Kritis 2030</span>' : ''),
          '    </div>',
          '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">',
          '      <span class="apple-pill tabular-nums">' + escapeHtml(w.startDate) + ' → ' + escapeHtml(w.endDate) + '</span>',
          '      <span class="apple-pill ' + (isCrit ? 'pill-red' : 'pill-blue') + '">' + escapeHtml(w.priority) + '</span>',
          '    </div>',
          '  </div>',
          '  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;">',
          '    <div class="apple-tile" style="padding:10px 12px;">',
          '      <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:3px;">Rekrutmen &amp; Agenda Dibuka</div>',
          '      <div style="font-size:13px;line-height:1.45;">' + escapeHtml(w.openings) + '</div>',
          '    </div>',
          '    <div class="apple-tile" style="padding:10px 12px;">',
          '      <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:3px;">Aturan Paralel &amp; Anti-Bentrok</div>',
          '      <div style="font-size:13px;font-weight:600;color:' + (isCrit ? 'var(--apple-red)' : 'var(--accent-primary)') + ';line-height:1.45;">' + escapeHtml(w.parallelRule) + '</div>',
          '    </div>',
          '  </div>',
          '  <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;border-radius:var(--radius-control);background:var(--bg-surface-secondary);border-left:3px solid ' + (isCrit ? 'var(--apple-red)' : 'var(--accent-primary)') + ';">',
          '    <div style="font-size:13px;line-height:1.45;"><strong>Tindakan Wajib:</strong> ' + escapeHtml(w.actionRequired) + '</div>',
          '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-par-timebox="' + escapeHtml(w.id) + '">' + (icons.clock || '') + '<span>+ Timebox</span></button>',
          '  </div>',
          '</article>'
        ].join('\n');
      }).join('\n'),
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     10. Tab 6 Renderer: Regulations, Traps & Pre-Recruitment Document Vault
     ------------------------------------------------------------------------ */
  function filterRegulationsRegistry(allRegs, globalTrack) {
    var q = String(_recState.regSearch || '').trim().toLowerCase();
    var dom = _recState.regDomainFilter || 'ALL';
    var prio = _recState.regPriorityFilter || 'ALL';

    return allRegs.filter(function (reg) {
      if (!matchesGlobalTrack(reg.tracks || reg.track, globalTrack)) return false;
      if (dom !== 'ALL' && reg.domain !== dom) return false;
      if (prio !== 'ALL' && reg.priority !== prio) return false;
      if (!q) return true;
      var hay = [reg.id, reg.title, reg.domain, reg.institution, reg.priority].join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function renderRegulationsRowsHtml(filteredRegs) {
    var icons = getIcons();
    if (filteredRegs.length === 0) {
      return '<div style="padding:24px;text-align:center;color:var(--label-secondary);">Tidak ada regulasi atau portal yang sesuai dengan filter.</div>';
    }
    return [
      '<table class="rc-table" data-rec-reg-table="1">',
      '  <thead>',
      '    <tr>',
      '      <th>ID</th>',
      '      <th>Judul Regulasi / Portal Resmi</th>',
      '      <th>Domain</th>',
      '      <th>Instansi</th>',
      '      <th>Prioritas</th>',
      '      <th>Tautan</th>',
      '    </tr>',
      '  </thead>',
      '  <tbody>',
      filteredRegs.map(function (reg) {
        var hasUrl = isValidUrl(reg.url);
        var isP1 = String(reg.priority || '').indexOf('1') !== -1;
        return [
          '<tr class="is-clickable" data-inspect="regulation" data-rec-reg-row="' + escapeHtml(reg.id) + '" tabindex="0">',
          '  <td class="tabular-nums"><strong>' + escapeHtml(reg.id) + '</strong></td>',
          '  <td style="font-weight:600;min-width:240px;">' + escapeHtml(reg.title) + '</td>',
          '  <td><span class="apple-pill">' + escapeHtml(reg.domain) + '</span></td>',
          '  <td style="font-size:12.5px;min-width:150px;">' + escapeHtml(reg.institution) + '</td>',
          '  <td><span class="apple-pill ' + (isP1 ? 'pill-green' : 'pill-blue') + '">' + escapeHtml(reg.priority) + '</span></td>',
          '  <td style="white-space:nowrap;">',
          (hasUrl
            ? '<a href="' + escapeHtml(RC_SAFE_DOM.sanitizeUrl(reg.url)) + '" target="_blank" rel="noopener noreferrer nofollow" class="apple-btn apple-btn-secondary apple-btn-sm" data-rec-ext-link="1">Buka ' + (icons.externalLink || '') + '</a>'
            : '-'),
          '  </td>',
          '</tr>'
        ].join('');
      }).join('\n'),
      '  </tbody>',
      '</table>'
    ].join('\n');
  }

  function updateVaultReadinessDOM(rootEl, vaultItems, docVaultState) {
    if (!rootEl) return;
    var m = computeVaultMetrics(vaultItems, docVaultState);
    var lbl = rootEl.querySelector('#rc-vault-readiness-label');
    if (lbl) lbl.textContent = m.readyCount + ' / ' + m.total + ' Dokumen Siap (' + m.pctReady + '%)';

    var sub = rootEl.querySelector('#rc-vault-readiness-sub');
    if (sub) sub.textContent = 'Siap: ' + m.readyCount + ' · Dalam Proses: ' + m.inProgressCount + ' · Terjadwal: ' + m.pendingCount;

    var bar = rootEl.querySelector('#rc-vault-readiness-bar');
    if (bar) bar.style.width = m.pctReady + '%';

    var heroVault = rootEl.querySelector('#rc-rec-hero-vault');
    if (heroVault) heroVault.textContent = m.readyCount + ' / ' + m.total;
  }

  function renderVaultTab(data, state, globalTrack) {
    var icons = getIcons();
    var traps = Array.isArray(data.regulationsAndTraps) ? data.regulationsAndTraps : [];
    var filteredTraps = traps.filter(function (t) {
      return matchesGlobalTrack(t.track, globalTrack);
    });
    var vaultItems = Array.isArray(data.documentVaultItems) ? data.documentVaultItems : [];
    var docVaultState = state.documentVault || {};
    var vm = computeVaultMetrics(vaultItems, docVaultState);

    var allRegs = Array.isArray(data.regulationsRegistry) ? data.regulationsRegistry : [];
    var filteredRegs = filterRegulationsRegistry(allRegs, globalTrack);

    /* Extract unique domains from regulationsRegistry */
    var domainMap = {};
    var domains = [];
    allRegs.forEach(function (r) {
      if (r.domain && !domainMap[r.domain]) {
        domainMap[r.domain] = true;
        domains.push(r.domain);
      }
    });

    /* Canonical Danareksa & Kemenkeu/Danantara facts from REC-01, REC-12, REC-14 */
    var rec14 = (data.recruitmentInstitutions || []).filter(function (r) { return r.id === 'REC-14'; })[0] || {};
    var rec14Note = (rec14.extraDetails && rec14.extraDetails.consolidationNote) ||
      'Efektif 1 Oktober 2026, PT Mandiri Manajemen Investasi (MMI), PT BRI Manajemen Investasi (BRI-MI), dan PT BNI Asset Management (BNI-AM) resmi terkonsolidasi menjadi PT Danareksa Investment Management Indonesia.';

    return [
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">Matriks Regulasi Inti &amp; Jebakan Panelis 4 Jalur</h3>',
      '    </div>',
      '    <span class="apple-pill pill-indigo tabular-nums">' + filteredTraps.length + ' / ' + traps.length + ' Jalur</span>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <details class="rc-disclosure-bar" style="margin-bottom:14px;">',
      '      <summary><span style="display:inline-flex;align-items:center;gap:8px;"><span class="apple-pill pill-red">TRAP FATAL</span><strong style="font-size:12.5px;">Catatan Wajib SKL Kemenkeu, MMPI &amp; BPI Danantara (PP 10/2025)</strong></span></summary>',
      '      <div class="rc-disclosure-body" style="display:grid;gap:6px;">',
      '        <div><strong>TRAP FATAL SKL &amp; FISIK:</strong> Kemenkeu <strong>WAJIB Ijazah Asli</strong> (memakai SKL langsung gugur!). Siapkan lari 12 menit <strong>≥2.400 m</strong> + EKG bersih &amp; kejujuran konsisten pada <strong>MMPI</strong> BPK/KSSK.</div>',
      '        <div><strong>BPI DANANTARA (PP 10/2025):</strong> Pahami arsitektur <strong>2 Holding Danantara</strong> (Holding Operasional BKI &amp; Holding Investasi) serta <strong>konsolidasi PT Danareksa IM 1 Okt 2026</strong> (' + escapeHtml(rec14Note) + ').</div>',
      '      </div>',
      '    </details>',
      '    <div class="rc-rec-traps-grid" data-rec-traps-grid="1">',
      filteredTraps.map(function (t) {
        var flipped = Boolean(_recState.flippedTraps && _recState.flippedTraps[t.id]);
        var flipSvg = '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13.5 6.5a5.5 5.5 0 0 0-9.6-2L2.5 6"/><polyline points="2.5 2.5 2.5 6 6 6"/><path d="M2.5 9.5a5.5 5.5 0 0 0 9.6 2L13.5 10"/><polyline points="13.5 13.5 13.5 10 10 10"/></svg>';
        return [
          '<article class="rc-rec-trap-card' + (flipped ? ' is-flipped' : '') + '" data-rec-trap-card="' + escapeHtml(t.id) + '" tabindex="0" role="button" aria-label="Flashcard ' + escapeHtml(t.trackName) + '">',
          '  <div class="rc-trap-front">',
          '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
          '      <h4 class="type-headline" style="margin:0;">' + escapeHtml(t.trackName) + '</h4>',
          '      <span class="rc-trap-flip-icon">' + flipSvg + '</span>',
          '    </div>',
          '    <div class="rc-rec-trap-callout"><strong>Jebakan &amp; Pertanyaan Kritis:</strong><br/>' + escapeHtml(t.interviewQuestionsAndTraps) + '</div>',
          '  </div>',
          '  <div class="rc-trap-back">',
          '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
          '      <span class="apple-pill pill-green">Strategi &amp; Dasar Hukum</span>',
          '      <div style="display:inline-flex;align-items:center;gap:6px;">',
          '        <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-trap-inspector="' + escapeHtml(t.id) + '">Inspector</button>',
          '        <span class="rc-trap-flip-icon">' + flipSvg + '</span>',
          '      </div>',
          '    </div>',
          '    <div class="apple-tile" style="padding:10px 12px;"><div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:2px;">Hukum &amp; Silabus Inti</div><div style="font-size:12px;line-height:1.45;">' + escapeHtml(t.coreLawsAndSyllabus) + '</div></div>',
          '    <div style="font-size:12px;line-height:1.45;"><strong>Sertifikasi &amp; Bahasa:</strong> ' + escapeHtml(t.requiredCertsAndLang) + '</div>',
          '    <div style="font-size:12px;line-height:1.45;"><strong>Core Values:</strong> ' + escapeHtml(t.coreValues) + '</div>',
          '  </div>',
          '</article>'
        ].join('\n');
      }).join('\n'),
      '    </div>',
      '  </div>',
      '</section>',
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">Pre-Recruitment Document Vault (' + vm.total + ' Dokumen Wajib)</h3>',
      '    </div>',
      '    <div style="text-align:right;">',
      '      <span class="apple-pill pill-green tabular-nums" id="rc-vault-readiness-label">' + vm.readyCount + ' / ' + vm.total + ' Dokumen Siap (' + vm.pctReady + '%)</span>',
      '      <div class="type-footnote tabular-nums" id="rc-vault-readiness-sub" style="color:var(--label-secondary);margin-top:4px;">Siap: ' + vm.readyCount + ' · Dalam Proses: ' + vm.inProgressCount + ' · Terjadwal: ' + vm.pendingCount + '</div>',
      '    </div>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-rec-progress-track" style="margin-bottom:14px;"><div class="rc-rec-progress-fill" id="rc-vault-readiness-bar" style="width:' + vm.pctReady + '%;"></div></div>',
      '    <div class="rc-vault-list" data-rec-vault-list="1">',
      vaultItems.map(function (doc) {
        var entry = docVaultState[doc.id] || {};
        var curSt = entry.status || doc.defaultStatus || 'pending';
        if (curSt === 'completed') curSt = 'ready';
        var noteVal = entry.fileNote !== undefined ? entry.fileNote : '';
        var rowStateCls = curSt === 'ready' ? ' is-ready' : (curSt === 'in_progress' ? ' is-in-progress' : '');
        var updatedTxt = entry.updatedAt ? 'Tersimpan' : (doc.defaultStatusLabel || 'Siap diisi');

        return [
          '<div class="rc-vault-row rc-rec-vault-row' + rowStateCls + '" data-vault-row="' + escapeHtml(doc.id) + '">',
          '  <div class="rc-rec-vault-row-inner">',
          '    <div style="min-width:0;">',
          '      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">',
          '        <span class="apple-pill tabular-nums">' + escapeHtml(doc.id) + '</span>',
          '        <span class="apple-pill pill-indigo">' + escapeHtml(doc.applicableTracks) + '</span>',
          '        <span class="apple-pill tabular-nums">Target: ' + escapeHtml(doc.targetCompletion) + '</span>',
          '      </div>',
          '      <div style="font-weight:600;font-size:13.5px;color:var(--label-primary);">' + escapeHtml(doc.title) + '</div>',
          '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + escapeHtml(doc.specification) + '</div>',
          '    </div>',
          '    <div style="display:flex;flex-direction:column;gap:4px;">',
          '      <input type="text" class="apple-input" data-vault-note="' + escapeHtml(doc.id) + '" value="' + escapeHtml(noteVal) + '" placeholder="Link PDF / Google Drive / catatan verifikasi…" aria-label="Catatan dokumen ' + escapeHtml(doc.id) + '" />',
          '      <span class="type-footnote tabular-nums" data-vault-saved="' + escapeHtml(doc.id) + '" style="color:var(--label-tertiary);">' + escapeHtml(updatedTxt) + '</span>',
          '    </div>',
          '    <div>',
          '      <select class="apple-select" data-vault-status="' + escapeHtml(doc.id) + '" aria-label="Status dokumen ' + escapeHtml(doc.id) + '">',
          '        <option value="pending"' + (curSt === 'pending' ? ' selected' : '') + '>Terjadwal</option>',
          '        <option value="in_progress"' + (curSt === 'in_progress' ? ' selected' : '') + '>Dalam Proses</option>',
          '        <option value="ready"' + (curSt === 'ready' ? ' selected' : '') + '>Siap / Terverifikasi</option>',
          '      </select>',
          '    </div>',
          '  </div>',
          '</div>'
        ].join('\n');
      }).join('\n'),
      '    </div>',
      '  </div>',
      '</section>',
      '<section class="rc-bento-card">',
      '  <div class="rc-bento-card-header" style="flex-wrap:wrap;">',
      '    <div>',
      '      <h3 class="type-title-3">Direktori Regulasi &amp; Portal Resmi Terverifikasi (' + allRegs.length + ' Tautan)</h3>',
      '    </div>',
      '    <span class="apple-pill pill-blue tabular-nums" id="rc-rec-reg-count">' + filteredRegs.length + ' / ' + allRegs.length + ' Regulasi</span>',
      '  </div>',
      '  <div class="rc-bento-card-body">',
      '    <div class="rc-toolbar" style="margin-bottom:12px;">',
      '      <div class="apple-search-wrap">',
      '        <span class="rc-search-icon">' + (icons.search || '') + '</span>',
      '        <input type="search" id="rc-rec-reg-search" class="apple-input" placeholder="Cari UU, PP, Perpres, POJK, atau portal rekrutmen…" value="' + escapeHtml(_recState.regSearch) + '" aria-label="Cari direktori regulasi" />',
      '        <button type="button" class="rc-search-clear" id="rc-rec-reg-clear" aria-label="Bersihkan pencarian regulasi" style="display:' + (_recState.regSearch ? 'inline-flex' : 'none') + ';">×</button>',
      '      </div>',
      '      <div class="rc-rec-reg-dom-wrap" style="min-width:200px;">',
      '        <select id="rc-rec-reg-domain" class="apple-select" aria-label="Filter Domain Regulasi">',
      '          <option value="ALL"' + (_recState.regDomainFilter === 'ALL' ? ' selected' : '') + '>Semua Domain (' + domains.length + ')</option>',
      domains.map(function (dom) {
        return '<option value="' + escapeHtml(dom) + '"' + (_recState.regDomainFilter === dom ? ' selected' : '') + '>' + escapeHtml(dom) + '</option>';
      }).join(''),
      '        </select>',
      '      </div>',
      '      <div class="rc-toolbar-chips">',
      [
        { key: 'ALL', label: 'Semua Prioritas' },
        { key: 'Prioritas 1 - Wajib', label: 'Prioritas 1' },
        { key: 'Prioritas 2 - Tinggi', label: 'Prioritas 2' }
      ].map(function (pr) {
        return '<button type="button" class="rc-filter-chip' + (_recState.regPriorityFilter === pr.key ? ' active' : '') + '" data-reg-prio="' + escapeHtml(pr.key) + '">' + escapeHtml(pr.label) + '</button>';
      }).join(''),
      '      </div>',
      '    </div>',
      '    <div class="rc-table-wrap rc-rec-table-scroll" id="rc-rec-reg-results" style="box-shadow:none;">',
      '      ' + renderRegulationsRowsHtml(filteredRegs),
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');
  }

  /* ------------------------------------------------------------------------
     11. Main View Renderer & Event Delegation
     ------------------------------------------------------------------------ */
  global.RC_VIEWS = global.RC_VIEWS || {};

  global.RC_VIEWS.recruitment = function (rootEl, storeArg) {
    if (!rootEl) return;
    injectRecruitmentStyles();

    var store = resolveStore(storeArg);
    var data = getData();

    /* Prevent destroying active slider/input if a synchronous store commit triggered subscriber */
    if (_suppressSelfRerender && rootEl.querySelector('[data-rec-root="1"]')) {
      var liveState = getStateSafe(storeArg);
      if (_recState.tab === 'selection') {
        updateSkdSimulatorDOM(rootEl, liveState.skdSim, data.skdStructure);
      } else if (_recState.tab === 'vault') {
        updateVaultReadinessDOM(rootEl, data.documentVaultItems, liveState.documentVault);
      }
      return;
    }

    if (typeof _activeCleanup === 'function') {
      try { _activeCleanup(); } catch (_) {}
      _activeCleanup = null;
    }

    function render() {
      var st = getStateSafe(storeArg);
      var globalTrack = normalizeTrack(st.globalTrackFilter || 'ALL') || 'ALL';
      var icons = getIcons();

      var instList = Array.isArray(data.recruitmentInstitutions) ? data.recruitmentInstitutions : [];
      var filteredInstCount = instList.filter(function (i) { return matchesGlobalTrack(i.track, globalTrack); }).length;
      var sm = data.summaryMetrics || {};
      var skdEval = computeSkdEvaluation(st.skdSim, data.skdStructure);
      var vaultMetrics = computeVaultMetrics(data.documentVaultItems, st.documentVault);

      var tabs = [
        { key: 'master', label: '15 Institutions', badge: String(filteredInstCount) },
        { key: 'selection', label: 'SKD & Selection', badge: String(skdEval.skdTotal) },
        { key: 'compensation', label: 'Compensation', badge: '15' },
        { key: 'fasttrack', label: 'UNAIR Fast-Track', badge: '10' },
        { key: 'parallel', label: '2029–2031 Parallel', badge: '7' },
        { key: 'vault', label: 'Regulations & Vault', badge: vaultMetrics.readyCount + '/' + vaultMetrics.total }
      ];

      var tabBodyHtml = '';
      if (_recState.tab === 'selection') {
        tabBodyHtml = renderSelectionTab(data, st, globalTrack);
      } else if (_recState.tab === 'compensation') {
        tabBodyHtml = renderCompensationTab(data, st, globalTrack);
      } else if (_recState.tab === 'fasttrack') {
        tabBodyHtml = renderFastTrackTab(data, st, globalTrack);
      } else if (_recState.tab === 'parallel') {
        tabBodyHtml = renderParallelTab(data, st, globalTrack);
      } else if (_recState.tab === 'vault') {
        tabBodyHtml = renderVaultTab(data, st, globalTrack);
      } else {
        tabBodyHtml = renderMasterTab(data, st, globalTrack);
      }

      RC_SAFE_DOM.setSafeHtml(rootEl, [
        '<div class="rc-rec-root" data-rec-root="1">',
        '  <div class="rc-page-header">',
        '    <div>',
        '      <h1 class="type-large-title">Recruitment Command Center</h1>',
        '    </div>',
        '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
        '      <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" data-rec-quick-tab="parallel">' + (icons.calendar || '') + '<span>Aturan Paralel 2030</span></button>',
        '    </div>',
        '  </div>',
        '  <div class="rc-kpi-grid">',
        '    <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
        '      <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Instansi Target</span><span style="color:var(--accent-primary);">' + (icons.building || '') + '</span></div>',
        '      <div class="rc-kpi-value tabular-nums">' + fmtInt(filteredInstCount) + '<span style="font-size:15px;font-weight:500;color:var(--label-secondary);"> / ' + fmtInt(instList.length) + '</span></div>',
        '      <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body" style="display:flex;flex-direction:column;gap:6px;"><span>CPNS · KSSK · ODP BUMN · SWF/IDX/AM</span><button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" style="align-self:flex-start;" data-rec-quick-tab="master">Master Instansi</button></div></div></div>',
        '    </div>',
        '    <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
        '      <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Kuota CPNS 2026</span><span style="color:var(--apple-blue);">' + (icons.users || '') + '</span></div>',
        '      <div class="rc-kpi-value tabular-nums">' + fmtInt(sm.cpns2026TotalQuota || 4874) + '</div>',
        '      <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body" style="display:flex;flex-direction:column;gap:6px;"><span>Kemenkeu 1.915 · BPK 952 · BPKP 2.007 formasi</span><button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" style="align-self:flex-start;" data-rec-quick-tab="master">Direktori CPNS</button></div></div></div>',
        '    </div>',
        '    <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
        '      <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Avg Fit &amp; Min IPK</span><span style="color:var(--apple-indigo);">' + (icons.target || '') + '</span></div>',
        '      <div class="rc-kpi-value tabular-nums">' + fmtDec(sm.recruitmentAvgFitScore || 95.3, 1) + '%</div>',
        '      <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body" style="display:flex;flex-direction:column;gap:6px;"><span>Avg Min IPK ' + fmtDec(sm.recruitmentAvgMinGPA || 3.05, 2) + ' · Top Year-1 ' + escapeHtml(formatCompactIDR(sm.topYear1CompIDR || 333000000)) + '</span><button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" style="align-self:flex-start;" data-rec-quick-tab="compensation">Benchmark Kompensasi</button></div></div></div>',
        '    </div>',
        '    <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
        '      <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Simulasi SKD &amp; Vault</span><span style="color:var(--apple-orange);">' + (icons.sliders || '') + '</span></div>',
        '      <div class="rc-kpi-value tabular-nums"><span id="rc-rec-hero-skd">' + skdEval.skdTotal + ' / ' + skdEval.maxTotal + '</span></div>',
        '      <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body" style="display:flex;flex-direction:column;gap:6px;"><span id="rc-rec-hero-skd-sub">Komposit ' + fmtDec(skdEval.compositeScore, 2) + ' · Vault <strong id="rc-rec-hero-vault">' + vaultMetrics.readyCount + ' / ' + vaultMetrics.total + '</strong> siap</span><button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" style="align-self:flex-start;" data-rec-quick-tab="selection">Simulator SKD</button></div></div></div>',
        '    </div>',
        '  </div>',
        '  <div class="rc-rec-subseg-wrap">',
        '    <div class="rc-segmented rc-rec-tabs-seg" id="rc-rec-tabs-seg" role="tablist" aria-label="Sub-Modul Rekrutmen" style="width:100%;">',
        '      <span class="rc-segmented-thumb" aria-hidden="true"></span>',
        tabs.map(function (t) {
          var isAct = _recState.tab === t.key;
          return '<button type="button" class="rc-segmented-btn' + (isAct ? ' active' : '') + '" data-rec-tab="' + t.key + '" role="tab" aria-selected="' + (isAct ? 'true' : 'false') + '"><span>' + escapeHtml(t.label) + '</span><span class="rc-rec-tab-badge">' + escapeHtml(t.badge) + '</span></button>';
        }).join(''),
        '    </div>',
        '  </div>',
        '  <div class="rc-rec-tab-panel" data-rec-active-tab="' + escapeHtml(_recState.tab) + '">',
        '    ' + tabBodyHtml,
        '  </div>',
        '</div>'
      ].join('\n'));

      initSegmented(rootEl.querySelector('#rc-rec-tabs-seg'));
      if (_recState.tab === 'compensation') {
        initSegmented(rootEl.querySelector('#rc-rec-comp-metric-seg'));
      }
      bindEvents();
    }

    function bindEvents() {
      /* Reset Global Track */
      var resetTrackBtn = rootEl.querySelector('#rc-rec-reset-global-track');
      if (resetTrackBtn) {
        resetTrackBtn.addEventListener('click', function () {
          if (store && typeof store.setGlobalTrackFilter === 'function') {
            store.setGlobalTrackFilter('ALL');
            showToast('Filter Jalur direset ke Semua Jalur', 'info');
          }
        });
      }

      /* Quick Tab Jumps from Header / KPI Cards */
      rootEl.querySelectorAll('[data-rec-quick-tab]').forEach(function (el) {
        el.addEventListener('click', function () {
          var targetTab = el.getAttribute('data-rec-quick-tab');
          if (targetTab && _recState.tab !== targetTab) {
            _recState.tab = targetTab;
            render();
          }
        });
      });

      /* Segmented Sub-Tabs */
      rootEl.querySelectorAll('[data-rec-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var nextTab = btn.getAttribute('data-rec-tab');
          if (nextTab && _recState.tab !== nextTab) {
            _recState.tab = nextTab;
            render();
          }
        });
      });

      /* --- TAB 1: MASTER --- */
      var masterSearchEl = rootEl.querySelector('#rc-rec-master-search');
      var masterClearBtn = rootEl.querySelector('#rc-rec-master-clear');
      function updateMasterResultsInPlace() {
        var st = getStateSafe(storeArg);
        var gTrack = normalizeTrack(st.globalTrackFilter || 'ALL') || 'ALL';
        var allInst = Array.isArray(data.recruitmentInstitutions) ? data.recruitmentInstitutions : [];
        var filtered = filterMasterInstitutions(allInst, gTrack);
        var resEl = rootEl.querySelector('#rc-rec-master-results');
        if (resEl) {
          RC_SAFE_DOM.setSafeHtml(resEl, renderMasterResultsHtml(filtered, st));
          bindMasterRowClicks();
        }
        var cntEl = rootEl.querySelector('#rc-rec-master-count');
        if (cntEl) cntEl.textContent = filtered.length + ' / ' + allInst.length + ' Instansi';
        if (masterClearBtn && masterClearBtn.style) {
          masterClearBtn.style.display = _recState.masterSearch ? 'inline-flex' : 'none';
        }
      }
      if (masterSearchEl) {
        masterSearchEl.addEventListener('input', function () {
          _recState.masterSearch = masterSearchEl.value;
          updateMasterResultsInPlace();
        });
      }
      if (masterClearBtn) {
        masterClearBtn.addEventListener('click', function () {
          _recState.masterSearch = '';
          if (masterSearchEl) {
            masterSearchEl.value = '';
            if (typeof masterSearchEl.focus === 'function') masterSearchEl.focus();
          }
          updateMasterResultsInPlace();
        });
      }

      rootEl.querySelectorAll('[data-rec-track-chip]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          var tr = chip.getAttribute('data-rec-track-chip');
          if (store && typeof store.setGlobalTrackFilter === 'function') {
            store.setGlobalTrackFilter(tr);
            showToast('Filter Jalur: ' + trackLabel(tr), 'info');
          }
        });
      });

      rootEl.querySelectorAll('[data-rec-master-view]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mode = btn.getAttribute('data-rec-master-view');
          if (mode && _recState.masterView !== mode) {
            _recState.masterView = mode;
            render();
          }
        });
      });

      var eselonBtn = rootEl.querySelector('#rc-rec-toggle-eselon');
      if (eselonBtn) {
        eselonBtn.addEventListener('click', function () {
          _recState.eselonExpanded = !_recState.eselonExpanded;
          render();
        });
      }

      function bindMasterRowClicks() {
        rootEl.querySelectorAll('[data-rec-ext-link]').forEach(function (a) {
          a.addEventListener('click', function (ev) { ev.stopPropagation(); });
        });
        rootEl.querySelectorAll('[data-rec-inst-row]').forEach(function (row) {
          var openFn = function () {
            var id = row.getAttribute('data-rec-inst-row');
            if (id) openInspector('recruitment', id);
          };
          row.addEventListener('click', openFn);
          row.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openFn(); }
          });
        });
      }
      bindMasterRowClicks();

      /* --- TAB 2: SELECTION & 3-MODE SIMULATOR --- */
      rootEl.querySelectorAll('[data-sim-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var m = btn.getAttribute('data-sim-mode');
          if (m && _recState.simMode !== m) {
            _recState.simMode = m;
            render();
          }
        });
      });
      rootEl.querySelectorAll('[data-tpd-slider]').forEach(function (sl) {
        sl.addEventListener('change', function () {
          var k = sl.getAttribute('data-tpd-slider');
          var patch = {};
          patch[k] = Number(sl.value);
          if (store && typeof store.setTpdSim === 'function') store.setTpdSim(patch);
          try { global.dispatchEvent(new CustomEvent('rc:recruitment-readiness-changed', { detail: { mode: 'tpd', patch: patch } })); } catch (_) {}
          render();
        });
      });
      rootEl.querySelectorAll('[data-shl-slider]').forEach(function (sl) {
        sl.addEventListener('change', function () {
          var k = sl.getAttribute('data-shl-slider');
          var patch = {};
          patch[k] = Number(sl.value);
          if (store && typeof store.setShlSim === 'function') store.setShlSim(patch);
          try { global.dispatchEvent(new CustomEvent('rc:recruitment-readiness-changed', { detail: { mode: 'shl', patch: patch } })); } catch (_) {}
          render();
        });
      });
      rootEl.querySelectorAll('[data-skd-slider]').forEach(function (slider) {
        slider.addEventListener('input', function () {
          var key = slider.getAttribute('data-skd-slider');
          var val = Number(slider.value);
          var patch = {};
          patch[key] = val;

          var curSim = (getStateSafe(storeArg).skdSim) || { twk: 120, tiu: 150, tkp: 190, skb: 85 };
          var nextSim = Object.assign({}, curSim, patch);

          /* Update live DOM immediately without destroying slider */
          updateSkdSimulatorDOM(rootEl, nextSim, data.skdStructure);

          /* Persist safely while preventing self-rerender */
          if (store && typeof store.setSkdSim === 'function') {
            _suppressSelfRerender = true;
            try {
              store.setSkdSim(patch);
            } finally {
              _suppressSelfRerender = false;
            }
          }
        });
      });

      rootEl.querySelectorAll('[data-skd-num]').forEach(function (numIn) {
        var syncNum = function (clampNow) {
          var key = numIn.getAttribute('data-skd-num');
          var raw = numIn.value.trim();
          if (raw === '') return;
          var parsed = Math.round(Number(raw));
          if (!Number.isFinite(parsed)) return;
          var max = Number(numIn.getAttribute('max')) || 225;
          var clamped = Math.max(0, Math.min(max, parsed));
          if (clampNow && String(clamped) !== numIn.value) numIn.value = String(clamped);
          var patch = {};
          patch[key] = clamped;
          var curSim = (getStateSafe(storeArg).skdSim) || { twk: 120, tiu: 150, tkp: 190, skb: 85 };
          var nextSim = Object.assign({}, curSim, patch);
          updateSkdSimulatorDOM(rootEl, nextSim, data.skdStructure);
          if (store && typeof store.setSkdSim === 'function') {
            _suppressSelfRerender = true;
            try { store.setSkdSim(patch); } finally { _suppressSelfRerender = false; }
          }
        };
        numIn.addEventListener('input', function () { syncNum(false); });
        numIn.addEventListener('change', function () { syncNum(true); });
      });

      rootEl.querySelectorAll('[data-skd-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var pKey = btn.getAttribute('data-skd-preset');
          var preset = SKD_PRESETS[pKey];
          if (!preset) return;
          var patch = { twk: preset.twk, tiu: preset.tiu, tkp: preset.tkp, skb: preset.skb };
          if (store && typeof store.setSkdSim === 'function') {
            _suppressSelfRerender = true;
            try {
              store.setSkdSim(patch);
            } finally {
              _suppressSelfRerender = false;
            }
          }
          updateSkdSimulatorDOM(rootEl, patch, data.skdStructure);
          showToast('Preset SKD diterapkan: ' + preset.label, 'info');
        });
      });

      /* --- TAB 3: COMPENSATION BENCHMARK --- */
      function bindCompBars() {
        var allRows = Array.isArray(data.compensationBenchmark) ? data.compensationBenchmark : [];
        rootEl.querySelectorAll('[data-comp-bar]').forEach(function (barEl) {
          barEl.addEventListener('click', function () {
            var noStr = barEl.getAttribute('data-comp-bar');
            var row = allRows.filter(function (r) { return String(r.no) === String(noStr); })[0];
            if (row) {
              showToast(row.institution + ': Thn-1 ' + formatIDR(row.compYear1Total) + ' · 5 Thn ' + formatCompactIDR(compCum5Yr(row)), 'info');
            }
          });
        });
      }
      bindCompBars();

      rootEl.querySelectorAll('[data-comp-metric]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var mKey = btn.getAttribute('data-comp-metric');
          if (!mKey || _recState.compMetric === mKey) return;
          _recState.compMetric = mKey;
          rootEl.querySelectorAll('[data-comp-metric]').forEach(function (b) {
            var isA = b.getAttribute('data-comp-metric') === mKey;
            b.classList.toggle('active', isA);
            b.setAttribute('aria-selected', isA ? 'true' : 'false');
          });
          var segComp = rootEl.querySelector('#rc-rec-comp-metric-seg');
          if (segComp) initSegmented(segComp);
          var st = getStateSafe(storeArg);
          var gTrack = normalizeTrack(st.globalTrackFilter || 'ALL') || 'ALL';
          var allRows = Array.isArray(data.compensationBenchmark) ? data.compensationBenchmark : [];
          var filtered = allRows.filter(function (r) { return matchesGlobalTrack(r.trackLabel, gTrack); });
          var stage = rootEl.querySelector('#rc-rec-comp-chart-stage');
          if (stage) {
            stage.setAttribute('data-comp-metric-active', mKey);
            RC_SAFE_DOM.setSafeHtml(stage, renderCompensationChartSvg(filtered, _recState.compMetric));
            bindCompBars();
          }
        });
      });

      rootEl.querySelectorAll('[data-comp-slot]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var slotKey = sel.getAttribute('data-comp-slot');
          _recState[slotKey] = Number(sel.value) || 0;
          var allRows = Array.isArray(data.compensationBenchmark) ? data.compensationBenchmark : [];
          var cmpGrid = rootEl.querySelector('#rc-rec-comp-compare-grid');
          if (cmpGrid) RC_SAFE_DOM.setSafeHtml(cmpGrid, renderComparatorColumnsHtml(allRows));
        });
      });

      /* --- TAB 4: UNAIR FAST-TRACK --- */
      rootEl.querySelectorAll('[data-ft-filter]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          _recState.ftStatusFilter = btn.getAttribute('data-ft-filter') || 'ALL';
          render();
        });
      });

      rootEl.querySelectorAll('[data-ft-set-status]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var ftId = btn.getAttribute('data-ft-id');
          var nextStatus = btn.getAttribute('data-ft-set-status');
          if (ftId && nextStatus && store && typeof store.setItemStatus === 'function') {
            _suppressSelfRerender = true;
            try {
              store.setItemStatus(ftId, nextStatus);
            } finally {
              _suppressSelfRerender = false;
            }
            render();
            showToast(ftId + ' → ' + nextStatus.replace('_', ' '));
          }
        });
      });

      rootEl.querySelectorAll('[data-rec-ft-card]').forEach(function (card) {
        var openFt = function () {
          var id = card.getAttribute('data-rec-ft-card');
          if (id) openInspector('fasttrack', id);
        };
        card.addEventListener('click', openFt);
        card.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openFt(); }
        });
      });

      /* --- TAB 5 & GUARD: PARALLEL CALENDAR + SINGLE-CHOICE INSPECTOR --- */
      rootEl.querySelectorAll('[data-rec-guard-inspect]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var instId = btn.getAttribute('data-rec-guard-inspect');
          if (instId) openInspector('recruitment', instId);
        });
      });

      rootEl.querySelectorAll('[data-par-timebox]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var parId = btn.getAttribute('data-par-timebox');
          var windows = Array.isArray(data.parallelCalendar2029_2031) ? data.parallelCalendar2029_2031 : [];
          var w = windows.filter(function (item) { return item.id === parId; })[0];
          if (!w) return;
          var ui = getUI();
          if (typeof ui.openQuickTimeboxModal === 'function') {
            ui.openQuickTimeboxModal({
              title: w.id + ': ' + w.window,
              category: 'Rekrutmen',
              date: w.startDate,
              durationMin: 90,
              notes: w.actionRequired,
              linkedEventId: w.id
            });
          } else {
            openInspector('recruitment', 'REC-01');
          }
        });
      });

      /* --- TAB 6: VAULT, FLIP FLASHCARDS & 68 REGULATIONS --- */
      rootEl.querySelectorAll('[data-trap-inspector]').forEach(function (btn) {
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          var trapId = btn.getAttribute('data-trap-inspector');
          var traps = Array.isArray(data.regulationsAndTraps) ? data.regulationsAndTraps : [];
          var t = traps.filter(function (item) { return item.id === trapId; })[0];
          if (!t) return;
          openInspector('regulation', t.id, {
            id: t.id,
            title: t.trackName,
            track: t.track,
            tracks: [t.track],
            domain: 'Regulasi & Jebakan Seleksi',
            description: [
              'Hukum & Silabus Inti:\n' + t.coreLawsAndSyllabus,
              'Sertifikasi & Bahasa:\n' + t.requiredCertsAndLang,
              'Nilai Inti:\n' + t.coreValues,
              'Pertanyaan & Jebakan Wawancara:\n' + t.interviewQuestionsAndTraps
            ].join('\n\n')
          });
        });
      });
      rootEl.querySelectorAll('[data-rec-trap-card]').forEach(function (card) {
        var toggleFlip = function () {
          var trapId = card.getAttribute('data-rec-trap-card');
          _recState.flippedTraps[trapId] = !_recState.flippedTraps[trapId];
          card.classList.toggle('is-flipped', !!_recState.flippedTraps[trapId]);
        };
        card.addEventListener('click', toggleFlip);
        card.addEventListener('keydown', function (ev) {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggleFlip(); }
        });
      });

      /* Document Vault Note Input (LIVE FOCUS-SAFE!) */
      rootEl.querySelectorAll('[data-vault-note]').forEach(function (inputEl) {
        inputEl.addEventListener('input', function () {
          var docId = inputEl.getAttribute('data-vault-note');
          var val = inputEl.value;
          var savedEl = rootEl.querySelector('[data-vault-saved="' + docId + '"]');
          if (savedEl) {
            savedEl.textContent = val.trim() ? 'Tersimpan otomatis' : 'Catatan kosong';
            savedEl.style.color = val.trim() ? 'var(--accent-primary)' : 'var(--label-tertiary)';
          }
          if (store && typeof store.setDocumentVaultItem === 'function') {
            _suppressSelfRerender = true;
            try {
              store.setDocumentVaultItem(docId, { fileNote: val });
            } finally {
              _suppressSelfRerender = false;
            }
          }
        });
      });

      /* Document Vault Status Select (LIVE FOCUS-SAFE!) */
      rootEl.querySelectorAll('[data-vault-status]').forEach(function (sel) {
        sel.addEventListener('change', function () {
          var docId = sel.getAttribute('data-vault-status');
          var nextStatus = sel.value;
          if (store && typeof store.setDocumentVaultItem === 'function') {
            _suppressSelfRerender = true;
            try {
              store.setDocumentVaultItem(docId, { status: nextStatus });
            } finally {
              _suppressSelfRerender = false;
            }
          }
          var rowEl = rootEl.querySelector('[data-vault-row="' + docId + '"]');
          if (rowEl) {
            rowEl.classList.toggle('is-ready', nextStatus === 'ready');
            rowEl.classList.toggle('is-in-progress', nextStatus === 'in_progress');
          }
          var savedEl = rootEl.querySelector('[data-vault-saved="' + docId + '"]');
          if (savedEl) {
            savedEl.textContent = 'Status diperbarui';
            savedEl.style.color = 'var(--accent-primary)';
          }
          var nextState = getStateSafe(storeArg);
          updateVaultReadinessDOM(rootEl, data.documentVaultItems, nextState.documentVault);
          showToast(docId + ' status: ' + (nextStatus === 'ready' ? 'Siap / Terverifikasi' : (nextStatus === 'in_progress' ? 'Dalam Proses' : 'Terjadwal')));
        });
      });

      /* 68 Regulations Search & Filter (LIVE FOCUS-SAFE!) */
      function refreshRegulationsResults() {
        var st = getStateSafe(storeArg);
        var gTrack = normalizeTrack(st.globalTrackFilter || 'ALL') || 'ALL';
        var allRegs = Array.isArray(data.regulationsRegistry) ? data.regulationsRegistry : [];
        var filtered = filterRegulationsRegistry(allRegs, gTrack);
        var wrap = rootEl.querySelector('#rc-rec-reg-results');
        if (wrap) {
          RC_SAFE_DOM.setSafeHtml(wrap, renderRegulationsRowsHtml(filtered));
          bindRegRowClicks();
        }
        var cnt = rootEl.querySelector('#rc-rec-reg-count');
        if (cnt) cnt.textContent = filtered.length + ' / ' + allRegs.length + ' Regulasi';
      }

      function bindRegRowClicks() {
        rootEl.querySelectorAll('#rc-rec-reg-results [data-rec-ext-link]').forEach(function (a) {
          a.addEventListener('click', function (ev) { ev.stopPropagation(); });
        });
        rootEl.querySelectorAll('[data-rec-reg-row]').forEach(function (row) {
          var openReg = function () {
            var regId = row.getAttribute('data-rec-reg-row');
            if (regId) openInspector('regulation', regId);
          };
          row.addEventListener('click', openReg);
          row.addEventListener('keydown', function (ev) {
            if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openReg(); }
          });
        });
      }
      bindRegRowClicks();

      var regSearchEl = rootEl.querySelector('#rc-rec-reg-search');
      var regClearBtn = rootEl.querySelector('#rc-rec-reg-clear');
      if (regSearchEl) {
        regSearchEl.addEventListener('input', function () {
          _recState.regSearch = regSearchEl.value;
          if (regClearBtn && regClearBtn.style) {
            regClearBtn.style.display = _recState.regSearch ? 'inline-flex' : 'none';
          }
          refreshRegulationsResults();
        });
      }
      if (regClearBtn) {
        regClearBtn.addEventListener('click', function () {
          _recState.regSearch = '';
          if (regSearchEl) {
            regSearchEl.value = '';
            if (typeof regSearchEl.focus === 'function') regSearchEl.focus();
          }
          regClearBtn.style.display = 'none';
          refreshRegulationsResults();
        });
      }

      var regDomEl = rootEl.querySelector('#rc-rec-reg-domain');
      if (regDomEl) {
        regDomEl.addEventListener('change', function () {
          _recState.regDomainFilter = regDomEl.value || 'ALL';
          refreshRegulationsResults();
        });
      }

      rootEl.querySelectorAll('[data-reg-prio]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          _recState.regPriorityFilter = chip.getAttribute('data-reg-prio') || 'ALL';
          rootEl.querySelectorAll('[data-reg-prio]').forEach(function (c) {
            c.classList.toggle('active', c.getAttribute('data-reg-prio') === _recState.regPriorityFilter);
          });
          refreshRegulationsResults();
        });
      });
    }

    render();

    _activeCleanup = function () {
      _suppressSelfRerender = false;
    };
    return _activeCleanup;
  };
})(typeof window !== 'undefined' ? window : globalThis);
