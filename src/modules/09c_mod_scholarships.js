/* ==========================================================================
   RESTU COMPASS · Module 06: Scholarship Database, 6 Playbooks & Language Hub
   Replaces placeholder scholarships view with full PRD & PROMPT architecture.
   Tabs:
     1. Direktori 29 (Cards/Table + Anti-Double Funding Conflict Guard)
     2. 6 Deep-Dive Playbooks (GenBI, Sobat Bumi, BULPS, BU, BSI, JAPFA)
     3. Statistik Nasional & Simulasi Bantuan Legal
     4. Target Bahasa & 12 Milestones Readiness (Live Gap Calculator)
   ========================================================================== */
(function (global) {
  'use strict';

  global.RC_VIEWS = global.RC_VIEWS || {};

  var _state = {
    subTab: 'directory',
    viewMode: 'cards',
    search: '',
    semFilter: 'ALL',
    priorityFilter: 'ALL',
    activePlaybookId: 'genbi',
    simBaseId: 'SCH-01',
    simGrantIds: ['SCH-12']
  };

  var _activeCleanup = null;

  function ui() { return global.RC_UI || {}; }
  function icons() { return global.RC_ICONS || {}; }
  function esc(v) {
    var U = ui();
    if (typeof U.escapeHtml === 'function') return U.escapeHtml(v);
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function fmtIDR(v) {
    var U = ui();
    if (typeof U.formatCompactIDR === 'function') return U.formatCompactIDR(v);
    var n = Number(v) || 0;
    if (n >= 1e6) return 'Rp' + (n / 1e6).toFixed(1).replace('.0', '') + ' jt';
    return 'Rp' + Math.round(n).toLocaleString('id-ID');
  }
  function toast(msg, type) {
    var U = ui();
    if (typeof U.showToast === 'function') U.showToast(msg, type || 'info');
  }
  function resolveStore(arg) {
    if (arg && typeof arg.getState === 'function') return arg;
    return global.RC_STORE || null;
  }
  function readState(store) {
    var s = resolveStore(store);
    return s && typeof s.getState === 'function' ? s.getState() : {};
  }

  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('rc-style-scholarships')) return;
    /* Style block extracted to src/styles/mod_scholarships.css (strict CSP style-src self) */
  }

  function extractSemBucket(str) {
    var s = String(str || '').toLowerCase();
    if (s.indexOf('sem 2') !== -1) return 'Sem 2';
    if (s.indexOf('sem 3') !== -1) return 'Sem 3';
    if (s.indexOf('sem 4') !== -1) return 'Sem 4';
    if (s.indexOf('sem 5') !== -1) return 'Sem 5';
    return 'Sem 6-8';
  }

  function detectAntiDoubleConflicts(scholarships, st) {
    var statuses = (st && st.itemStatuses) || {};
    var activeRestricted = scholarships.filter(function (s) {
      var stVal = statuses[s.id] || 'planned';
      return s.isDualRestricted && (stVal === 'in_progress' || stVal === 'completed');
    });
    if (activeRestricted.length <= 1) return { conflicts: [], activeRestricted: activeRestricted };
    var bySem = {};
    activeRestricted.forEach(function (s) {
      var b = extractSemBucket(s.targetSemester);
      if (!bySem[b]) bySem[b] = [];
      bySem[b].push(s);
    });
    var conflicts = [];
    Object.keys(bySem).forEach(function (b) {
      if (bySem[b].length > 1) {
        conflicts.push({ sem: b, items: bySem[b] });
      }
    });
    if (conflicts.length === 0 && activeRestricted.length >= 2) {
      conflicts.push({ sem: 'Lintas Periode', items: activeRestricted });
    }
    return { conflicts: conflicts, activeRestricted: activeRestricted };
  }

  function computeFilteredScholarships(allItems, st) {
    var q = String(_state.search || '').trim().toLowerCase();
    var gf = (st && st.globalTrackFilter) || 'ALL';
    return allItems.filter(function (s) {
      if (gf !== 'ALL' && Array.isArray(s.tracks) && s.tracks.indexOf(gf) === -1) return false;
      if (_state.semFilter !== 'ALL' && extractSemBucket(s.targetSemester) !== _state.semFilter) return false;
      if (_state.priorityFilter === 'GANTT' && !s.isGanttPriority) return false;
      if (_state.priorityFilter === 'LEGAL_GRANT' && s.isDualRestricted) return false;
      if (q) {
        var hay = [s.id, s.name, s.provider, s.category, s.benefitSummary, s.targetSemester].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) { return (a.rank || 99) - (b.rank || 99); });
  }

  function renderKpis(allItems, playbooks, langData, st) {
    var statuses = st.itemStatuses || {};
    var ganttCount = allItems.filter(function (s) { return s.isGanttPriority; }).length;
    var activeList = allItems.filter(function (s) {
      var v = statuses[s.id] || 'planned';
      return v === 'in_progress' || v === 'completed';
    });
    var maxLegalIDR = 100800000 + 12000000 + 10000000;
    var totalPbDocs = 0;
    var donePbDocs = 0;
    var checks = st.playbookChecklists || {};
    playbooks.forEach(function (pb) {
      (pb.documentChecklist || []).forEach(function (d) {
        totalPbDocs++;
        if (checks[d.id]) donePbDocs++;
      });
    });
    var lScores = st.languageScores || {};
    var toeflLive = lScores['BENCH-0'] !== undefined ? lScores['BENCH-0'] : 595;

    return [
      '<div class="rc-sch-kpi-grid">',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Database Beasiswa</span><span class="apple-pill pill-blue">' + ganttCount + ' Gantt</span></div>',
      '    <div class="rc-kpi-value tabular-nums">' + allItems.length + ' Program</div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">' + activeList.length + ' sedang di-track aktif</div></div></div>',
      '  </div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Kombinasi Legal Maks</span><span class="apple-pill pill-green">Non-Double</span></div>',
      '    <div class="rc-kpi-value tabular-nums">' + fmtIDR(maxLegalIDR) + '</div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">BU Penuh + Hibah Riset Legal</div></div></div>',
      '  </div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Kesiapan 6 Playbook</span><span class="apple-pill pill-indigo tabular-nums">' + donePbDocs + '/' + totalPbDocs + '</span></div>',
      '    <div class="rc-kpi-value tabular-nums">' + (totalPbDocs ? Math.round((donePbDocs / totalPbDocs) * 100) : 0) + '% Dokumen</div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">GenBI, Sobat Bumi, BULPS, BU, BSI, JAPFA</div></div></div>',
      '  </div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0">',
      '    <div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Bahasa (TOEFL ITP)</span><span class="apple-pill ' + (toeflLive >= 550 ? 'pill-green' : 'pill-orange') + ' tabular-nums">' + toeflLive + '</span></div>',
      '    <div class="rc-kpi-value tabular-nums">Target 600+</div>',
      '    <div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">' + (langData.benchmarks || []).length + ' standar tes tersinkron</div></div></div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function renderAntiDoubleBanner(allItems, st) {
    var audit = detectAntiDoubleConflicts(allItems, st);
    var hasConflict = audit.conflicts.length > 0;
    if (!hasConflict) return '';
    var summaryPill = '<span class="apple-pill pill-red">⚠ ' + audit.conflicts.length + ' Bentrok Double-Funding</span>';
    var conflictDetail = '<div style="margin-bottom:8px;color:var(--apple-red);font-weight:600;">Konflik aktif pada: ' +
      audit.conflicts.map(function (c) {
        return c.sem + ' (' + c.items.map(function (x) { return esc(x.name.slice(0, 26)); }).join(' + ') + ')';
      }).join('; ') + '. Pilih hanya 1 beasiswa utama per semester atau padukan dengan Hibah Riset Skripsi (BanBI / AAJI).' +
    '</div>';

    return [
      '<details class="rc-disclosure-bar" id="rc-sch-antidouble-bar" open>',
      '  <summary>',
      '    <div style="display:flex;align-items:center;gap:8px;min-width:0;">',
      summaryPill,
      '      <span style="font-size:12.5px;font-weight:600;color:var(--label-primary);">Peringatan Double-Funding</span>',
      '    </div>',
      '  </summary>',
      '  <div class="rc-disclosure-body">',
      conflictDetail,
      '  </div>',
      '</details>'
    ].join('\n');
  }

  function renderStatusSelect(id, cur) {
    var opts = [
      { k: 'planned', l: 'Direncanakan' },
      { k: 'in_progress', l: 'Berjalan / Daftar' },
      { k: 'completed', l: 'Awardee / Lolos' },
      { k: 'archived', l: 'Arsip' }
    ];
    return '<select class="rc-sch-status-sel is-' + esc(cur || 'planned') + ' rc-no-inspect" data-sch-status="' + esc(id) + '" aria-label="Status ' + esc(id) + '">' +
      opts.map(function (o) {
        return '<option value="' + o.k + '"' + (cur === o.k ? ' selected' : '') + '>' + o.l + '</option>';
      }).join('') + '</select>';
  }

  function renderDirectoryTab(allItems, st) {
    var I = icons();
    var statuses = st.itemStatuses || {};
    var filtered = computeFilteredScholarships(allItems, st);
    var sems = ['ALL', 'Sem 2', 'Sem 3', 'Sem 4', 'Sem 5', 'Sem 6-8'];

    var toolbar = [
      '<div class="rc-sch-toolbar">',
      '  <div class="rc-sch-controls">',
      '    <div class="apple-search-wrap" style="min-width:190px;flex:1 1 200px;">',
      '      <span class="rc-search-icon">' + (I.search || '') + '</span>',
      '      <input type="search" id="rc-sch-search" class="apple-input" style="min-height:32px;font-size:12.5px;" placeholder="Cari 29 beasiswa atau penyedia…" value="' + esc(_state.search) + '" />',
      '    </div>',
      '    <select id="rc-sch-sem" class="apple-select" style="width:auto;min-height:32px;padding:4px 26px 4px 10px;font-size:12px;" aria-label="Filter Semester">',
      sems.map(function (sm) {
        return '<option value="' + sm + '"' + (_state.semFilter === sm ? ' selected' : '') + '>' + (sm === 'ALL' ? 'Semua Sem' : sm) + '</option>';
      }).join(''),
      '    </select>',
      '    <select id="rc-sch-prio" class="apple-select" style="width:auto;min-height:32px;padding:4px 26px 4px 10px;font-size:12px;" aria-label="Filter Prioritas">',
      '      <option value="ALL"' + (_state.priorityFilter === 'ALL' ? ' selected' : '') + '>Semua Tipe</option>',
      '      <option value="GANTT"' + (_state.priorityFilter === 'GANTT' ? ' selected' : '') + '>Prioritas Gantt</option>',
      '      <option value="LEGAL_GRANT"' + (_state.priorityFilter === 'LEGAL_GRANT' ? ' selected' : '') + '>Hibah Riset Aman</option>',
      '    </select>',
      '  </div>',
      '  <div style="display:flex;align-items:center;gap:8px;">',
      '    <span class="type-footnote tabular-nums" style="color:var(--label-secondary);">' + filtered.length + '/' + allItems.length + '</span>',
      '    <div class="rc-segmented" id="rc-sch-view-seg">',
      '      <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '      <button type="button" class="rc-segmented-btn' + (_state.viewMode === 'cards' ? ' active' : '') + '" data-sch-view="cards">Kartu</button>',
      '      <button type="button" class="rc-segmented-btn' + (_state.viewMode === 'table' ? ' active' : '') + '" data-sch-view="table">Tabel</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    if (filtered.length === 0) {
      return toolbar + '<div class="apple-card" style="padding:28px;text-align:center;color:var(--label-secondary);">Tidak ada beasiswa cocok dengan filter aktif.</div>';
    }

    if (_state.viewMode === 'table') {
      var rows = filtered.map(function (s) {
        var cur = statuses[s.id] || 'planned';
        return [
          '<tr class="is-clickable" data-inspect-sch="' + esc(s.id) + '" tabindex="0">',
          '  <td class="tabular-nums" style="font-weight:700;">#' + esc(s.rank) + '</td>',
          '  <td><div style="font-weight:600;color:var(--label-primary);">' + esc(s.name) + '</div><div class="type-footnote" style="color:var(--label-secondary);">' + esc(s.provider) + '</div></td>',
          '  <td style="white-space:nowrap;"><span class="apple-pill ' + (s.isGanttPriority ? 'pill-green' : '') + '">' + esc(extractSemBucket(s.targetSemester)) + '</span></td>',
          '  <td class="num tabular-nums" style="font-weight:700;color:var(--accent-primary);">' + esc(fmtIDR(s.financialValueIDR)) + '</td>',
          '  <td class="tabular-nums">' + esc(s.minGPA || '-') + ' / ' + esc(s.minSKS || '-') + ' SKS</td>',
          '  <td><span class="apple-pill ' + (s.isDualRestricted ? 'pill-orange' : 'pill-green') + '">' + (s.isDualRestricted ? 'Rotasi 1 Aktif' : 'Hibah Legal') + '</span></td>',
          '  <td class="rc-no-inspect">' + renderStatusSelect(s.id, cur) + '</td>',
          '  <td class="rc-no-inspect" style="white-space:nowrap;"><button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-sch-timebox="' + esc(s.id) + '">+ Box</button></td>',
          '</tr>'
        ].join('');
      }).join('');
      return toolbar + [
        '<div class="rc-table-wrap">',
        '  <table class="rc-table">',
        '    <thead><tr><th>#</th><th>Beasiswa &amp; Penyedia</th><th>Sem</th><th class="num">Nilai</th><th>Min IPK/SKS</th><th>Aturan Ganda</th><th>Status</th><th>Aksi</th></tr></thead>',
        '    <tbody>' + rows + '</tbody>',
        '  </table>',
        '</div>'
      ].join('\n');
    }

    var cards = filtered.map(function (s) {
      var cur = statuses[s.id] || 'planned';
      var tracksHtml = (ui().trackBadges ? '' : '');
      return [
        '<article class="apple-card apple-card-interactive rc-sch-card" data-inspect-sch="' + esc(s.id) + '" tabindex="0">',
        '  <div style="display:flex;flex-direction:column;gap:8px;">',
        '    <div class="rc-sch-card-head">',
        '      <div class="rc-sch-meta">',
        '        <span class="apple-pill tabular-nums" style="font-weight:700;">#' + esc(s.rank) + '</span>',
        '        <span class="apple-pill ' + (s.isGanttPriority ? 'pill-green' : '') + '">' + esc(extractSemBucket(s.targetSemester)) + '</span>',
        '        <span class="apple-pill ' + (s.isDualRestricted ? 'pill-orange' : 'pill-blue') + '">' + (s.isDualRestricted ? 'Anti-Double' : 'Legal Combo') + '</span>',
        '      </div>',
        '      <span class="apple-pill pill-indigo tabular-nums">' + fmtIDR(s.financialValueIDR) + '</span>',
        '    </div>',
        '    <div>',
        '      <h3 class="rc-sch-title">' + esc(s.name) + '</h3>',
        '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(s.provider) + ' • IPK &ge;' + esc(s.minGPA || '-') + '</div>',
        '    </div>',
        '    <div class="type-footnote" style="color:var(--label-tertiary);">' + esc(s.estimatedDates) + '</div>',
        '  </div>',
        '  <div class="rc-sch-foot rc-no-inspect">',
        renderStatusSelect(s.id, cur),
        '    <div style="display:flex;align-items:center;gap:6px;">',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-sch-timebox="' + esc(s.id) + '" title="Jadwalkan persiapan ke Timebox">+ Timebox</button>',
        (s.url ? '      <a href="' + esc(RC_SAFE_DOM.sanitizeUrl(s.url)) + '" target="_blank" rel="noopener noreferrer nofollow" class="apple-btn apple-btn-ghost apple-btn-sm" aria-label="Portal Resmi">↗</a>' : ''),
        '    </div>',
        '  </div>',
        '</article>'
      ].join('');
    }).join('\n');

    return toolbar + '<div class="rc-sch-grid">' + cards + '</div>';
  }

  function renderPlaybooksTab(playbooks, st) {
    if (!playbooks.length) return '<div class="apple-card" style="padding:20px;">Data playbook belum tersedia.</div>';
    var pb = playbooks.find(function (x) { return x.id === _state.activePlaybookId; }) || playbooks[0];
    var checks = st.playbookChecklists || {};
    var auditScores = st.playbookAuditScores || {};

    var pillStrip = '<div class="rc-pb-pills">' + playbooks.map(function (p) {
      var docs = p.documentChecklist || [];
      var done = docs.filter(function (d) { return !!checks[d.id]; }).length;
      return '<button type="button" class="rc-pb-pill' + (p.id === pb.id ? ' active' : '') + '" data-pb-select="' + esc(p.id) + '">' +
        '<span>' + esc(p.shortName) + '</span>' +
        '<span class="apple-pill tabular-nums" style="padding:0 6px;font-size:10px;">' + done + '/' + docs.length + '</span>' +
        '</button>';
    }).join('') + '</div>';

    var docsHtml = (pb.documentChecklist || []).map(function (d) {
      var isDone = !!checks[d.id];
      return '<label class="rc-pb-check-item' + (isDone ? ' is-done' : '') + '">' +
        '<input type="checkbox" data-pb-check="' + esc(d.id) + '"' + (isDone ? ' checked' : '') + ' style="margin-top:2px;accent-color:var(--accent-primary);" />' +
        '<div style="flex:1;min-width:0;">' +
        '  <strong>' + esc(d.no) + '. ' + esc(d.doc) + '</strong>' +
        '  <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(d.statusTag) + ' • Target: ' + esc(d.targetReady || '-') + '</div>' +
        '</div>' +
        '</label>';
    }).join('');

    var weightedTotal = 0;
    var weightSum = 0;
    var auditRows = (pb.selfAudit || []).map(function (a) {
      var val = auditScores[a.id] !== undefined ? Number(auditScores[a.id]) : 75;
      var w = Number(a.weight) || 15;
      weightedTotal += val * w;
      weightSum += w;
      return [
        '<div style="display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:10px;background:var(--bg-surface-secondary);">',
        '  <div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;">',
        '    <strong style="color:var(--label-primary);">' + esc(a.component) + ' <span style="opacity:0.65;font-weight:500;">(' + esc(w) + '%)</span></strong>',
        '    <span class="tabular-nums" style="font-weight:700;color:var(--accent-primary);" data-pb-aud-val="' + esc(a.id) + '">' + val + '%</span>',
        '  </div>',
        '  <div class="type-footnote" style="color:var(--label-secondary);">Min: ' + esc(a.minReq) + ' • Ideal: ' + esc(a.idealTarget) + '</div>',
        '  <input type="range" min="0" max="100" step="5" value="' + val + '" data-pb-audit="' + esc(a.id) + '" style="width:100%;accent-color:var(--accent-primary);" />',
        '</div>'
      ].join('');
    }).join('');
    var readinessPct = weightSum > 0 ? Math.round(weightedTotal / weightSum) : 75;

    var qaHtml = (pb.interviewPrep || []).map(function (qa) {
      return [
        '<details class="rc-pb-qa-item">',
        '  <summary>',
        '    <span>' + esc(qa.question) + '</span>',
        '  </summary>',
        '  <div class="rc-pb-qa-ans"><strong>' + esc(qa.dimension || 'Fokus') + ':</strong> ' + esc(qa.strategy) + '</div>',
        '</details>'
      ].join('');
    }).join('');

    var schemeHtml = pb.schemeTable && pb.schemeTable.rows && pb.schemeTable.rows.length
      ? '<details class="rc-disclosure-bar" style="margin-top:4px;"><summary><span style="font-size:12.5px;font-weight:600;">Tabel Skema &amp; Ketentuan Resmi</span></summary><div class="rc-disclosure-body"><div class="rc-table-wrap"><table class="rc-table"><thead><tr>' +
        pb.schemeTable.headers.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
        pb.schemeTable.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div></div></details>'
      : '';

    return [
      pillStrip,
      '<div class="apple-card rc-pb-panel">',
      '  <div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:10px;">',
      '    <div>',
      '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">',
      '        <span class="apple-pill pill-blue">' + esc(pb.targetWindow) + '</span>',
      '        <span class="apple-pill pill-green tabular-nums">' + esc(pb.maxBenefitLabel) + '</span>',
      '      </div>',
      '      <h2 class="type-title-2" style="margin:0;">' + esc(pb.title) + '</h2>',
      '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:3px;">Syarat Kunci: ' + esc(pb.keyRule) + '</div>',
      '    </div>',
      '    <div style="display:flex;align-items:center;gap:8px;">',
      '      <span class="apple-pill pill-indigo tabular-nums" id="rc-pb-readiness-pill">Audit Kesiapan: ' + readinessPct + '%</span>',
      '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-inspect-sch="' + esc(pb.scholarshipId) + '">Inspector</button>',
      '    </div>',
      '  </div>',
      schemeHtml,
      '</div>',
      '<div class="rc-pb-grid">',
      '  <div class="apple-card rc-pb-panel">',
      '    <h3 class="type-headline" style="margin:0;">Checklist Dokumen Wajib</h3>',
      '    <div style="display:flex;flex-direction:column;gap:6px;">' + docsHtml + '</div>',
      '  </div>',
      '  <div style="display:flex;flex-direction:column;gap:14px;">',
      '    <div class="apple-card rc-pb-panel">',
      '      <h3 class="type-headline" style="margin:0;">Self-Audit Skor Kesiapan</h3>',
      '      <div style="display:flex;flex-direction:column;gap:8px;">' + auditRows + '</div>',
      '    </div>',
      '    <div class="apple-card rc-pb-panel">',
      '      <h3 class="type-headline" style="margin:0;">Q&amp;A Wawancara</h3>',
      '      <div style="display:flex;flex-direction:column;gap:6px;">' + qaHtml + '</div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function renderStatsAndSimTab(allItems, statsData) {
    var top10 = (statsData && statsData.buTop10Universities) || [];
    var trend = (statsData && statsData.buAnnualTrend) || [];
    var hl = (statsData && statsData.highlights) || {};
    var maxCnt = top10.reduce(function (m, r) { return Math.max(m, Number(r.count) || 0); }, 10);

    var svgBars = top10.map(function (u, i) {
      var y = 14 + i * 26;
      var w = Math.round(((Number(u.count) || 0) / maxCnt) * 195);
      var rawName = String(u.university || '');
      var shortUniv = rawName
        .replace(/Universitas Indonesia\s*\(UI\)/i, 'Universitas Indonesia')
        .replace(/Universitas Gadjah Mada\s*\(UGM\)/i, 'Univ. Gadjah Mada')
        .replace(/Universitas Hasanuddin\s*\(UNHAS\)/i, 'Univ. Hasanuddin')
        .replace(/Institut Teknologi Bandung.*/i, 'ITB Bandung')
        .replace(/Universitas Negeri Makassar.*/i, 'UNM Makassar')
        .replace(/Universitas Brawijaya.*/i, 'Univ. Brawijaya')
        .replace(/Universitas Negeri Yogyakarta.*/i, 'UNY Yogyakarta')
        .replace(/Universitas Pendidikan Indonesia.*/i, 'UPI Bandung')
        .replace(/IPB University.*/i, 'IPB University')
        .replace(/Universitas Negeri Jakarta.*/i, 'UNJ Jakarta');
      var isUnair = rawName.toLowerCase().indexOf('airlangga') !== -1;
      var fill = isUnair ? '#007AFF' : '#5AC8FA';
      return '<g>' +
        '<title>' + esc(rawName) + ': ' + esc(u.count) + '</title>' +
        '<text x="164" y="' + (y + 13) + '" text-anchor="end" fill="currentColor" font-size="10.5" font-weight="' + (isUnair ? '700' : '500') + '">' + esc(shortUniv.slice(0, 24)) + '</text>' +
        '<rect x="172" y="' + y + '" width="' + Math.max(8, w) + '" height="16" rx="5" fill="' + fill + '" opacity="' + (isUnair ? '1' : '0.84') + '"/>' +
        '<text x="' + (178 + Math.max(8, w)) + '" y="' + (y + 12) + '" fill="currentColor" font-size="10.5" font-weight="600">' + esc(u.count) + '</text>' +
        '</g>';
    }).join('');
    var barSvg = '<svg viewBox="0 0 432 ' + (20 + top10.length * 26) + '" style="width:100%;height:auto;color:var(--label-primary);" role="img" aria-label="Top 10 PTN Penerima BU">' + svgBars + '</svg>';

    var baseCandidates = allItems.filter(function (s) { return s.isDualRestricted; }).slice(0, 10);
    var grantCandidates = allItems.filter(function (s) { return !s.isDualRestricted; });
    var selBase = allItems.find(function (s) { return s.id === _state.simBaseId; }) || baseCandidates[0];
    var selGrants = grantCandidates.filter(function (g) { return _state.simGrantIds.indexOf(g.id) !== -1; });
    var totalSimIDR = (selBase ? (Number(selBase.financialValueIDR) || 0) : 0) + selGrants.reduce(function (sum, g) { return sum + (Number(g.financialValueIDR) || 0); }, 0);

    return [
      '<div class="rc-sch-kpi-grid">',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><span class="type-caption-2" style="color:var(--label-secondary);">GenBI Kumulatif</span><div class="rc-kpi-value tabular-nums">' + esc(hl.genbiCumulative || '89.305') + '</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">' + esc(hl.genbiActive2025 || '12.170 aktif di 207 PT') + '</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><span class="type-caption-2" style="color:var(--label-secondary);">Rasio Lolos Wawancara BI</span><div class="rc-kpi-value tabular-nums">' + esc(hl.genbiInterviewPassRate || '50%–83%') + '</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Tahap akhir KPw BI mitra</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><span class="type-caption-2" style="color:var(--label-secondary);">Selektivitas BU 2020</span><div class="rc-kpi-value tabular-nums">' + esc(hl.bu2020Rate || '2,35%') + '</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Pendaftar vs wawancara</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><span class="type-caption-2" style="color:var(--label-secondary);">Rasio Lolos BU 2025</span><div class="rc-kpi-value tabular-nums">' + esc(hl.bu2025Rate || '8,13%') + '</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Meningkat 3,4× lipat</div></div></div></div>',
      '</div>',
      '<div class="rc-sch-stats-grid">',
      '  <div class="apple-card" style="padding:16px;">',
      '    <h3 class="type-headline" style="margin:0 0 10px 0;">Top 10 PTN Penerima Beasiswa Unggulan</h3>',
      barSvg,
      '    <details class="rc-disclosure-bar" style="margin-top:10px;"><summary><span style="font-size:12px;font-weight:600;">Tren Tahunan BU 2020–2025</span></summary><div class="rc-disclosure-body"><div class="rc-table-wrap"><table class="rc-table"><thead><tr><th>Tahun</th><th>Pendaftar</th><th>Penerima</th><th>Rasio</th></tr></thead><tbody>' +
      trend.map(function (t) { return '<tr><td>' + esc(t.year) + '</td><td>' + esc(t.applicants) + '</td><td>' + esc(t.recipients) + '</td><td>' + esc(t.rate) + '</td></tr>'; }).join('') +
      '</tbody></table></div></div></details>',
      '  </div>',
      '  <div class="apple-card" style="padding:16px;display:flex;flex-direction:column;gap:12px;">',
      '    <div><h3 class="type-headline" style="margin:0;">Simulator Kombinasi Beasiswa Legal</h3><div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">1 Beasiswa Utama + Hibah Riset Non-Ganda</div></div>',
      '    <div><label class="type-caption-2" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Beasiswa Utama (Maks 1 Aktif):</label>',
      '      <select id="rc-sch-sim-base" class="apple-select">' + baseCandidates.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === _state.simBaseId ? ' selected' : '') + '>' + esc(b.name.slice(0, 42)) + ' (' + fmtIDR(b.financialValueIDR) + ')</option>'; }).join('') + '</select>',
      '    </div>',
      '    <div style="display:flex;flex-direction:column;gap:6px;"><span class="type-caption-2" style="color:var(--label-secondary);">Hibah Riset Legal (Boleh Digabung):</span>' +
      grantCandidates.map(function (g) {
        var checked = _state.simGrantIds.indexOf(g.id) !== -1;
        return '<label class="rc-pb-check-item"><input type="checkbox" data-sch-sim-grant="' + esc(g.id) + '"' + (checked ? ' checked' : '') + ' style="accent-color:var(--accent-primary);" /><span><strong>' + esc(g.name.slice(0, 38)) + '</strong> (+' + fmtIDR(g.financialValueIDR) + ')</span></label>';
      }).join('') +
      '    </div>',
      '    <div class="apple-tile" style="padding:14px;background:var(--accent-tint-bg);border:0.5px solid color-mix(in srgb,var(--accent-primary) 30%,transparent);">',
      '      <div class="type-caption-2" style="color:var(--accent-primary);">TOTAL NILAI KOMBINASI SAH</div>',
      '      <div class="type-title-2 tabular-nums" style="color:var(--label-primary);margin-top:2px;">' + fmtIDR(totalSimIDR) + '</div>',
      '      <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">Status Kepatuhan: Patuh Aturan Non-Double-Funding</div>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function renderLanguageTab(langData, st) {
    var benchmarks = langData.benchmarks || [];
    var milestones = langData.milestones || [];
    var scores = st.languageScores || {};
    var defaults = [595, 7.5, 920, 580, 130];

    var benchHtml = '<div class="rc-lang-grid">' + benchmarks.map(function (b, idx) {
      var key = 'BENCH-' + idx;
      var numTarget = Number(String(b.targetRestu || '').replace(/[^0-9.]/g, '').match(/^\d+(\.\d+)?/)?.[0] || defaults[idx] || 600);
      if (numTarget > 1000) numTarget = defaults[idx] || 600;
      var cur = scores[key] !== undefined ? Number(scores[key]) : (idx === 0 ? 595 : (idx === 1 ? 6.5 : Math.round(numTarget * 0.85)));
      var gap = Math.max(0, Number((numTarget - cur).toFixed(1)));
      var pct = numTarget > 0 ? Math.min(100, Math.round((cur / numTarget) * 100)) : 0;
      var step = (idx === 1) ? '0.5' : '5';

      return [
        '<div class="apple-card rc-lang-card">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
        '    <strong style="font-size:14px;color:var(--label-primary);">' + esc(b.test) + '</strong>',
        '    <span class="apple-pill ' + (gap <= 0 ? 'pill-green' : 'pill-orange') + ' tabular-nums">' + (gap <= 0 ? 'Target ✓' : 'Gap ' + gap) + '</span>',
        '  </div>',
        '  <div class="type-footnote" style="color:var(--label-secondary);">Min: ' + esc(b.minReq) + '</div>',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:4px;">',
        '    <span class="type-footnote" style="font-weight:600;">Skor Anda (Target ' + esc(numTarget) + '):</span>',
        '    <input type="number" inputmode="decimal" step="' + step + '" class="rc-lang-input" data-lang-score="' + key + '" value="' + cur + '" aria-label="Skor ' + esc(b.test) + '" />',
        '  </div>',
        '  <div class="rc-progress-track"><div class="rc-progress-fill" style="width:' + pct + '%;background:' + (gap <= 0 ? 'var(--accent-primary)' : 'var(--apple-orange)') + ';"></div></div>',
        '  <div class="type-footnote" style="color:var(--label-tertiary);">CEFR ' + esc(b.cefr || '-') + ' • Berlaku ' + esc(b.validity || '-') + '</div>',
        '</div>'
      ].join('');
    }).join('') + '</div>';

    var msRows = milestones.map(function (m) {
      return [
        '<tr>',
        '  <td class="tabular-nums" style="font-weight:700;">' + esc(m.no) + '</td>',
        '  <td class="tabular-nums" style="white-space:nowrap;">' + esc(m.dateLabel) + '</td>',
        '  <td><div style="font-weight:600;color:var(--label-primary);">' + esc(m.agenda) + '</div><div class="type-footnote" style="color:var(--label-secondary);">' + esc(m.focusVenue) + '</div></td>',
        '  <td><span class="apple-pill pill-blue">' + esc(m.testType) + '</span></td>',
        '  <td class="num tabular-nums" style="font-weight:700;">' + esc(m.targetLabel || m.targetScore) + '</td>',
        '</tr>'
      ].join('');
    }).join('');

    return [
      benchHtml,
      '<div class="apple-card" style="padding:16px;">',
      '  <h3 class="type-headline" style="margin:0 0 10px 0;">12 Milestones Roadmap Bahasa (Des 2026 – 2030)</h3>',
      '  <div class="rc-table-wrap"><table class="rc-table"><thead><tr><th>#</th><th>Tanggal</th><th>Agenda &amp; Fokus</th><th>Tes</th><th class="num">Target</th></tr></thead><tbody>' + msRows + '</tbody></table></div>',
      '</div>'
    ].join('\n');
  }

  global.RC_VIEWS.scholarships = function (rootEl, storeArg) {
    ensureStyles();
    if (!rootEl) return function () {};
    if (typeof _activeCleanup === 'function') { try { _activeCleanup(); } catch (_) {} _activeCleanup = null; }

    var store = resolveStore(storeArg);
    var data = global.RC_DATA || {};
    var allItems = Array.isArray(data.scholarships) ? data.scholarships : [];
    var playbooks = Array.isArray(data.scholarshipPlaybooks) ? data.scholarshipPlaybooks : [];
    var statsData = data.scholarshipNationalStats || {};
    var langData = data.languageTargetTracker || {};

    function draw() {
      var st = readState(store);
      var U = ui();
      var gf = st.globalTrackFilter || 'ALL';
      var tabs = [
        { k: 'directory', l: 'Direktori' },
        { k: 'playbooks', l: 'Playbooks (6)' },
        { k: 'stats', l: 'Statistik' },
        { k: 'language', l: 'Bahasa (' + ((langData.milestones || []).length) + ')' }
      ];

      var bodyHtml = '';
      if (_state.subTab === 'playbooks') bodyHtml = renderPlaybooksTab(playbooks, st);
      else if (_state.subTab === 'stats') bodyHtml = renderStatsAndSimTab(allItems, statsData);
      else if (_state.subTab === 'language') bodyHtml = renderLanguageTab(langData, st);
      else bodyHtml = renderDirectoryTab(allItems, st);

      RC_SAFE_DOM.setSafeHtml(rootEl, [
        '<div class="rc-sch-wrap">',
        '  <div class="rc-page-header" style="margin-bottom:0;">',
        '    <div>',
        '      <h1 class="type-large-title">Scholarship Database</h1>',
        '    </div>',
        '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
        '      <div class="rc-segmented" id="rc-sch-tabs-seg" role="tablist">',
        '        <span class="rc-segmented-thumb" aria-hidden="true"></span>',
        tabs.map(function (t) {
          return '<button type="button" role="tab" class="rc-segmented-btn' + (_state.subTab === t.k ? ' active' : '') + '" data-sch-tab="' + t.k + '">' + esc(t.l) + '</button>';
        }).join(''),
        '      </div>',
        '    </div>',
        '  </div>',
        renderKpis(allItems, playbooks, langData, st),
        renderAntiDoubleBanner(allItems, st),
        bodyHtml,
        '</div>'
      ].join('\n'));

      if (typeof U.initSegmentedControl === 'function') {
        rootEl.querySelectorAll('.rc-segmented').forEach(function (seg) { U.initSegmentedControl(seg); });
      }
      bindEvents();
    }

    function bindEvents() {
      rootEl.querySelectorAll('[data-sch-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          _state.subTab = b.getAttribute('data-sch-tab');
          draw();
        });
      });
      rootEl.querySelectorAll('[data-sch-view]').forEach(function (b) {
        b.addEventListener('click', function () {
          _state.viewMode = b.getAttribute('data-sch-view');
          draw();
        });
      });
      var srch = rootEl.querySelector('#rc-sch-search');
      if (srch) srch.addEventListener('input', function () { _state.search = srch.value; draw(); var ni = rootEl.querySelector('#rc-sch-search'); if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); } });
      var sem = rootEl.querySelector('#rc-sch-sem');
      if (sem) sem.addEventListener('change', function () { _state.semFilter = sem.value; draw(); });
      var prio = rootEl.querySelector('#rc-sch-prio');
      if (prio) prio.addEventListener('change', function () { _state.priorityFilter = prio.value; draw(); });

      rootEl.querySelectorAll('[data-sch-status]').forEach(function (sel) {
        sel.addEventListener('change', function (e) {
          e.stopPropagation();
          var id = sel.getAttribute('data-sch-status');
          if (store && typeof store.setItemStatus === 'function') store.setItemStatus(id, sel.value);
          toast('Status beasiswa diperbarui', 'success');
          draw();
        });
      });
      rootEl.querySelectorAll('[data-sch-timebox]').forEach(function (btn) {
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          var id = btn.getAttribute('data-sch-timebox');
          var item = allItems.find(function (x) { return x.id === id; });
          var U = ui();
          if (item && typeof U.openQuickTimeboxModal === 'function') {
            U.openQuickTimeboxModal({ category: 'Beasiswa', title: 'Persiapan: ' + item.name, notes: item.benefitSummary });
          } else if (store && typeof store.addTimeboxBlock === 'function' && item) {
            store.addTimeboxBlock({ date: '2027-02-01', startMinute: 1140, durationMinutes: 60, title: 'Persiapan: ' + item.name, category: 'Beasiswa' });
            toast('Ditambahkan ke Timebox', 'success');
          }
        });
      });
      rootEl.querySelectorAll('[data-inspect-sch]').forEach(function (el) {
        el.addEventListener('click', function (e) {
          if (e.target && e.target.closest && e.target.closest('.rc-no-inspect, select, button, a, input')) {
            if (!e.target.hasAttribute('data-inspect-sch')) return;
          }
          var id = el.getAttribute('data-inspect-sch');
          if (id && global.RC_INSPECTOR) global.RC_INSPECTOR.open('scholarship', id);
        });
      });
      rootEl.querySelectorAll('[data-pb-select]').forEach(function (b) {
        b.addEventListener('click', function () { _state.activePlaybookId = b.getAttribute('data-pb-select'); draw(); });
      });
      rootEl.querySelectorAll('[data-pb-check]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          if (store && typeof store.togglePlaybookCheck === 'function') store.togglePlaybookCheck(cb.getAttribute('data-pb-check'));
          draw();
        });
      });
      rootEl.querySelectorAll('[data-pb-audit]').forEach(function (rng) {
        rng.addEventListener('input', function () {
          var aid = rng.getAttribute('data-pb-audit');
          var lbl = rootEl.querySelector('[data-pb-aud-val="' + aid + '"]');
          if (lbl) lbl.textContent = rng.value + '%';
        });
        rng.addEventListener('change', function () {
          if (store && typeof store.setPlaybookAuditScore === 'function') store.setPlaybookAuditScore(rng.getAttribute('data-pb-audit'), Number(rng.value));
          draw();
        });
      });
      var simBase = rootEl.querySelector('#rc-sch-sim-base');
      if (simBase) simBase.addEventListener('change', function () { _state.simBaseId = simBase.value; draw(); });
      rootEl.querySelectorAll('[data-sch-sim-grant]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var gid = cb.getAttribute('data-sch-sim-grant');
          var idx = _state.simGrantIds.indexOf(gid);
          if (cb.checked && idx === -1) _state.simGrantIds.push(gid);
          if (!cb.checked && idx !== -1) _state.simGrantIds.splice(idx, 1);
          draw();
        });
      });
      rootEl.querySelectorAll('[data-lang-score]').forEach(function (inp) {
        inp.addEventListener('change', function () {
          if (store && typeof store.setLanguageScore === 'function') store.setLanguageScore(inp.getAttribute('data-lang-score'), inp.value);
          toast('Skor bahasa disimpan', 'success');
          draw();
        });
      });
    }

    draw();
    return function () { _activeCleanup = null; };
  };
})(window);
