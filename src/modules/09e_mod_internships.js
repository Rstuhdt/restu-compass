/* ==========================================================================
   RESTU COMPASS · Module 08: Internship Database, Kanban Pipeline & 20-SKS
   5 Sub-Tabs matching PRD & PROMPT:
     1. Direktori 18 + ClusterCards + Paid & 20-SKS Toggles
     2. 6-Stage Kanban Pipeline (Desktop Drag-and-Drop + Mobile Select)
     3. Analitik (2 SVG Charts) & Simulator Konversi 20 SKS Sem 7
     4. Timeline 16 Milestones (Jan 2027 – Nov 2029)
     5. Audit Kelayakan (#17 & #18) + Feeder Pathway Map
   ========================================================================== */
(function (global) {
  'use strict';

  global.RC_VIEWS = global.RC_VIEWS || {};

  var KANBAN_STAGES = [
    { key: 'watchlist', label: '1. Watchlist', pill: '' },
    { key: 'preparing', label: '2. Persiapan', pill: 'pill-indigo' },
    { key: 'applied', label: '3. Applied', pill: 'pill-blue' },
    { key: 'interview', label: '4. Wawancara', pill: 'pill-orange' },
    { key: 'loa_scheduled', label: '5. LOA / Terjadwal', pill: 'pill-green' },
    { key: 'completed_sks', label: '6. Selesai (SKS)', pill: 'pill-green' }
  ];

  var _state = {
    subTab: 'directory',
    search: '',
    sectorFilter: 'ALL',
    paidOnly: false,
    sks20Only: false,
    dragId: null
  };

  function ui() { return global.RC_UI || {}; }
  function icons() { return global.RC_ICONS || {}; }
  function esc(v) {
    var U = ui();
    if (typeof U.escapeHtml === 'function') return U.escapeHtml(v);
    return String(v === undefined || v === null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  function isPaidInternship(it) {
    var txt = String(it.stipendAndBenefits || '').toLowerCase();
    return /uang saku|tunjangan|gaji|umk|bayar|dibayar|eksklusif/.test(txt);
  }
  function is20SksInternship(it) {
    return String(it.priority || '').toUpperCase().indexOf('20 SKS') !== -1 ||
      String(it.stipendAndBenefits || '').toLowerCase().indexOf('20 sks') !== -1;
  }
  function getStageFor(it, st) {
    var pipe = st && st.internshipPipeline;
    if (pipe && pipe[it.id] && pipe[it.id].stage) return pipe[it.id].stage;
    if (it.id === 'INT-01') return 'loa_scheduled';
    return 'watchlist';
  }

  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('rc-style-internships')) return;
    /* Style block extracted to src/styles/mod_internships.css (strict CSP style-src self) */
  }

  function renderKpis(allItems, st) {
    var activeCount = allItems.filter(function (x) {
      var stg = getStageFor(x, st);
      return stg !== 'watchlist';
    }).length;
    var avgImpact = allItems.length
      ? Math.round(allItems.reduce(function (s, x) { return s + (Number(x.impactScore) || 0); }, 0) / allItems.length)
      : 0;
    var sim = st.sksSimulator || {};
    var recSks = sim.useMagangBerdampak !== false ? 20 : 6;
    return [
      '<div class="rc-int-kpi-grid">',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Database Magang</span><span class="apple-pill pill-blue">Terjadwal</span></div><div class="rc-kpi-value tabular-nums">' + allItems.length + ' Program</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">1–16 Aktif • #17 Pasca • #18 Audit</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Pipeline Kanban Aktif</span><span class="apple-pill pill-green">LOA KEC</span></div><div class="rc-kpi-value tabular-nums">' + activeCount + ' Aktif</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">INT-01 Kemenkeu/LMAN Terjadwal</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Avg Impact Score</span><span class="apple-pill pill-indigo tabular-nums">' + avgImpact + '</span></div><div class="rc-kpi-value tabular-nums">100 Pts Peak</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Kemenkeu, BI, OJK, LPS, IDX</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Proyeksi SKS Sem 7</span><span class="apple-pill pill-green tabular-nums">' + recSks + ' SKS</span></div><div class="rc-kpi-value tabular-nums">Sem 7 Eksekusi</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Skema ' + (sim.useMagangBerdampak !== false ? 'Magang Berdampak' : 'Reguler/PKL') + '</div></div></div></div>',
      '</div>'
    ].join('\n');
  }

  function renderDirectoryTab(allItems, clusters, st) {
    var I = icons();
    var q = String(_state.search || '').trim().toLowerCase();
    var gf = (st && st.globalTrackFilter) || 'ALL';
    var sectors = [];
    allItems.forEach(function (it) { if (sectors.indexOf(it.sector) === -1) sectors.push(it.sector); });

    var filtered = allItems.filter(function (it) {
      if (gf !== 'ALL' && Array.isArray(it.tracks) && it.tracks.indexOf(gf) === -1) return false;
      if (_state.sectorFilter !== 'ALL' && it.sector !== _state.sectorFilter) return false;
      if (_state.paidOnly && !isPaidInternship(it)) return false;
      if (_state.sks20Only && !is20SksInternship(it)) return false;
      if (q) {
        var hay = [it.id, it.name, it.host, it.sector, it.targetSemester, it.stipendAndBenefits].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    var toolbar = [
      '<div class="rc-int-toolbar">',
      '  <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;flex:1;">',
      '    <div class="apple-search-wrap" style="min-width:190px;flex:1 1 190px;"><span class="rc-search-icon">' + (I.search || '') + '</span><input type="search" id="rc-int-search" class="apple-input" style="min-height:32px;font-size:12.5px;" placeholder="Cari 18 instansi magang…" value="' + esc(_state.search) + '" /></div>',
      '    <select id="rc-int-sector" class="apple-select" style="width:auto;min-height:32px;padding:4px 26px 4px 10px;font-size:12px;">',
      '      <option value="ALL">Semua Sektor</option>',
      sectors.map(function (s) { return '<option value="' + esc(s) + '"' + (_state.sectorFilter === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join(''),
      '    </select>',
      '    <button type="button" class="rc-filter-chip' + (_state.paidOnly ? ' active' : '') + '" id="rc-int-paid-btn">Berbayar / Uang Saku</button>',
      '    <button type="button" class="rc-filter-chip' + (_state.sks20Only ? ' active' : '') + '" id="rc-int-sks-btn">Konversi 20 SKS</button>',
      '  </div>',
      '</div>'
    ].join('\n');

    var cards = '<div class="rc-int-grid">' + filtered.map(function (it) {
      var stg = getStageFor(it, st);
      var stgMeta = KANBAN_STAGES.find(function (s) { return s.key === stg; }) || KANBAN_STAGES[0];
      return [
        '<article class="apple-card apple-card-interactive rc-int-card" data-inspect-int="' + esc(it.id) + '" tabindex="0">',
        '  <div style="display:flex;flex-direction:column;gap:7px;">',
        '    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">',
        '      <div style="display:flex;flex-wrap:wrap;gap:5px;">',
        '        <span class="apple-pill tabular-nums" style="font-weight:700;">#' + esc(it.no) + '</span>',
        '        <span class="apple-pill ' + stgMeta.pill + '">' + esc(stgMeta.label.replace(/^\d+\.\s*/, '')) + '</span>',
        (is20SksInternship(it) ? '<span class="apple-pill pill-indigo">20 SKS</span>' : ''),
        '      </div>',
        '      <span class="apple-pill pill-green tabular-nums">' + esc(it.impactScore) + '</span>',
        '    </div>',
        '    <div>',
        '      <h3 class="type-headline" style="margin:0 0 2px 0;">' + esc(it.name) + '</h3>',
        '      <div class="type-footnote" style="color:var(--label-secondary);">' + esc(it.host) + ' • ' + esc(it.targetSemester) + ' (' + esc(it.durationMonths) + ')</div>',
        '    </div>',
        '  </div>',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:0.5px solid var(--separator);" class="rc-no-inspect">',
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-int-timebox="' + esc(it.id) + '">+ Timebox</button>',
        (it.url ? '    <a href="' + esc(RC_SAFE_DOM.sanitizeUrl(it.url)) + '" target="_blank" rel="noopener noreferrer nofollow" class="apple-btn apple-btn-ghost apple-btn-sm" aria-label="Portal Resmi">↗</a>' : ''),
        '  </div>',
        '</article>'
      ].join('');
    }).join('\n') + '</div>';

    return toolbar + cards;
  }

  function renderKanbanTab(allItems, st) {
    var activeItems = allItems.filter(function (x) { return Number(x.no) <= 17; });
    var cols = KANBAN_STAGES.map(function (stg) {
      var colItems = activeItems.filter(function (x) { return getStageFor(x, st) === stg.key; });
      return [
        '<div class="rc-int-col" data-kanban-col="' + stg.key + '">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-bottom:6px;border-bottom:0.5px solid var(--separator);">',
        '    <span style="font-size:12px;font-weight:700;color:var(--label-primary);">' + esc(stg.label) + '</span>',
        '    <span class="apple-pill tabular-nums">' + colItems.length + '</span>',
        '  </div>',
        colItems.length === 0
          ? '<div style="padding:18px 8px;text-align:center;font-size:11.5px;color:var(--label-tertiary);border:1px dashed var(--separator-strong);border-radius:10px;">Kosong</div>'
          : colItems.map(function (it) {
              return [
                '<div class="rc-int-kcard" draggable="true" data-kanban-id="' + esc(it.id) + '" data-inspect-int="' + esc(it.id) + '">',
                '  <div style="display:flex;justify-content:space-between;gap:6px;">',
                '    <span class="apple-pill tabular-nums" style="font-size:10px;padding:1px 6px;">#' + it.no + ' • ' + esc(it.targetSemester) + '</span>',
                '    <span class="apple-pill pill-green tabular-nums" style="font-size:10px;padding:1px 6px;">' + esc(it.impactScore) + '</span>',
                '  </div>',
                '  <div style="font-size:12.5px;font-weight:600;color:var(--label-primary);line-height:1.3;">' + esc(it.name) + '</div>',
                '  <select class="apple-select rc-no-inspect" data-kanban-move="' + esc(it.id) + '" style="min-height:26px;padding:2px 20px 2px 8px;font-size:11px;margin-top:2px;">',
                KANBAN_STAGES.map(function (o) { return '<option value="' + o.key + '"' + (o.key === stg.key ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join(''),
                '  </select>',
                '</div>'
              ].join('');
            }).join(''),
        '</div>'
      ].join('');
    }).join('');

    return [
      '<div class="rc-int-toolbar">',
      '  <span class="type-footnote" style="color:var(--label-secondary);">Drag kartu (Desktop) atau pilih stage di dropdown untuk memindahkan pipeline aplikasi.</span>',
      '  <div style="display:flex;gap:8px;">',
      '    <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" id="rc-int-reset-pipe">Reset Pipeline</button>',
      '  </div>',
      '</div>',
      '<div class="rc-int-kanban">' + cols + '</div>'
    ].join('\n');
  }

  function renderAnalyticsAndSksTab(allItems, clusters, st) {
    var sim = Object.assign({ primaryId: 'INT-03', useMagangBerdampak: true, parallelSempro: true, parallelCfaL1: true, parallelIelts: false }, st.sksSimulator || {});
    var candidates = allItems.filter(function (x) { return Number(x.no) >= 2 && Number(x.no) <= 16; });
    var totalHoursWk = 40;
    if (sim.parallelSempro) totalHoursWk += 6;
    if (sim.parallelCfaL1) totalHoursWk += 6;
    if (sim.parallelIelts) totalHoursWk += 4;
    var recSks = sim.useMagangBerdampak ? 20 : 6;
    var safeStatus = totalHoursWk <= 52 ? 'AMAN & SEIMBANG' : 'PADAT (Pantau Prioritas)';

    var barSvg = '<svg viewBox="0 0 470 ' + (16 + Math.max(1, clusters.length) * 30) + '" style="width:100%;height:auto;color:var(--label-primary);" role="img" aria-label="Impact Score per Klaster Magang">' +
      clusters.map(function (c, i) {
        var y = 12 + i * 30;
        var w = Math.round(((Number(c.avgScore) || 80) / 100) * 200);
        var rawCluster = String(c.clusterName || '');
        var shortCluster = rawCluster
          .replace(/Kementerian\s*&.*/i, 'Kementerian & Audit')
          .replace(/Otoritas KSSK.*/i, 'Otoritas KSSK (BI/OJK/LPS)')
          .replace(/BUMN\s*&\s*Perbankan.*/i, 'BUMN & Bank BUMN')
          .replace(/Pasar Modal.*/i, 'Pasar Modal & Big 4')
          .replace(/Skema Kampus.*/i, 'Skema Kampus & Lulusan');
        return '<g><title>' + esc(rawCluster) + ': ' + esc(c.avgScore) + '</title><text x="188" y="' + (y + 14) + '" text-anchor="end" fill="currentColor" font-size="10.5" font-weight="600">' + esc(shortCluster.slice(0, 26)) + '</text>' +
          '<rect x="196" y="' + y + '" width="' + w + '" height="18" rx="5" fill="#007AFF" opacity="0.86"/>' +
          '<text x="' + (202 + w) + '" y="' + (y + 13) + '" fill="currentColor" font-size="10.5" font-weight="700">' + esc(c.avgScore) + '</text></g>';
      }).join('') + '</svg>';

    var scW = 440, scH = 236, pad = 34;
    var bucketCount = {};
    var scatterSvg = '<svg viewBox="0 0 ' + scW + ' ' + scH + '" style="width:100%;height:auto;color:var(--label-primary);" role="img" aria-label="Peta Urgensi vs Impact 18 Magang">' +
      '<line x1="' + pad + '" y1="' + (scH - pad) + '" x2="' + (scW - 14) + '" y2="' + (scH - pad) + '" stroke="var(--separator-strong)"/>' +
      '<line x1="' + pad + '" y1="16" x2="' + pad + '" y2="' + (scH - pad) + '" stroke="var(--separator-strong)"/>' +
      '<text x="' + (scW / 2) + '" y="' + (scH - 8) + '" text-anchor="middle" fill="var(--label-secondary)" font-size="10">Urgency (1–5)</text>' +
      '<text x="14" y="' + (scH / 2) + '" text-anchor="middle" fill="var(--label-secondary)" font-size="10" transform="rotate(-90 14 ' + (scH / 2) + ')">Impact (1–5)</text>' +
      allItems.map(function (it) {
        var u = Number(it.urgencyRaw) || 3;
        var imp = Number(it.impactRaw) || 4;
        var key = u + ':' + imp;
        var occ = bucketCount[key] || 0;
        bucketCount[key] = occ + 1;
        var colIdx = occ % 3;
        var rowIdx = Math.floor(occ / 3);
        var jx = (colIdx - 1) * 26;
        var jy = (rowIdx - 0.5) * 18;
        var cx = Math.max(pad + 14, Math.min(scW - 36, pad + ((u - 0.5) / 5) * (scW - pad - 44) + jx));
        var cy = Math.max(22, Math.min(scH - pad - 14, (scH - pad) - ((imp - 0.5) / 5) * (scH - pad - 36) + jy));
        var col = it.id === 'INT-01' ? '#34C759' : (Number(it.no) >= 17 ? '#FF3B30' : '#007AFF');
        return '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="5.5" fill="' + col + '" opacity="0.88"><title>#' + it.no + ' ' + esc(it.name) + '</title></circle>' +
          '<text x="' + (cx + 8).toFixed(1) + '" y="' + (cy + 3).toFixed(1) + '" font-size="8.5" font-weight="700" fill="currentColor">#' + it.no + '</text>';
      }).join('') + '</svg>';

    return [
      '<div class="rc-int-analytics-grid">',
      '  <div class="apple-card" style="padding:16px;"><h3 class="type-headline" style="margin:0 0 8px 0;">Rata-Rata Impact per Klaster Sektor</h3>' + barSvg + '</div>',
      '  <div class="apple-card" style="padding:16px;"><h3 class="type-headline" style="margin:0 0 8px 0;">Urgency vs Impact Scatter (#1 – #18)</h3>' + scatterSvg + '</div>',
      '</div>',
      '<div class="apple-card" style="padding:16px;display:flex;flex-direction:column;gap:12px;">',
      '  <div><h3 class="type-headline" style="margin:0;">Simulator Konversi 20 SKS Semester 7</h3><div class="type-footnote" style="color:var(--label-secondary);">Rencanakan kombinasi magang penuh waktu &amp; target studi paralel Sem 7 (2029)</div></div>',
      '  <div class="rc-int-analytics-grid">',
      '    <div style="display:flex;flex-direction:column;gap:8px;">',
      '      <label class="type-caption-2" style="color:var(--label-secondary);">Magang Utama Sem 7:</label>',
      '      <select id="rc-sks-primary" class="apple-select">' + candidates.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sim.primaryId ? ' selected' : '') + '>#' + c.no + ' ' + esc(c.name.slice(0, 44)) + '</option>'; }).join('') + '</select>',
      '      <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input type="checkbox" data-sks-chk="useMagangBerdampak"' + (sim.useMagangBerdampak ? ' checked' : '') + ' style="accent-color:var(--accent-primary);" /> Gunakan Skema Magang Berdampak / MBKM (Konversi 20 SKS)</label>',
      '      <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input type="checkbox" data-sks-chk="parallelSempro"' + (sim.parallelSempro ? ' checked' : '') + ' style="accent-color:var(--accent-primary);" /> Sempro Skripsi Paralel (+6 jam/mgg)</label>',
      '      <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input type="checkbox" data-sks-chk="parallelCfaL1"' + (sim.parallelCfaL1 ? ' checked' : '') + ' style="accent-color:var(--accent-primary);" /> Review CFA Level 1 Nov 2029 (+6 jam/mgg)</label>',
      '      <label style="display:flex;align-items:center;gap:8px;font-size:13px;"><input type="checkbox" data-sks-chk="parallelIelts"' + (sim.parallelIelts ? ' checked' : '') + ' style="accent-color:var(--accent-primary);" /> Drill IELTS Final (+4 jam/mgg)</label>',
      '    </div>',
      '    <div class="apple-tile" style="padding:16px;display:flex;flex-direction:column;justify-content:center;gap:6px;background:var(--accent-tint-bg);">',
      '      <span class="type-caption-2" style="color:var(--accent-primary);">REKOMENDASI EKIVALENSI SKS</span>',
      '      <div class="type-large-title tabular-nums" style="color:var(--label-primary);">' + recSks + ' SKS</div>',
      '      <div class="type-subheadline tabular-nums" style="color:var(--label-secondary);">Estimasi Total Beban: <strong>' + totalHoursWk + ' jam/mgg</strong></div>',
      '      <span class="apple-pill ' + (totalHoursWk <= 52 ? 'pill-green' : 'pill-orange') + '" style="align-self:flex-start;">Status: ' + safeStatus + '</span>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function renderTimelineTab(milestones) {
    var rows = milestones.map(function (m) {
      return [
        '<tr class="is-clickable" data-inspect-int="' + esc(m.internshipId) + '">',
        '  <td class="tabular-nums" style="font-weight:700;">' + esc(m.no) + '</td>',
        '  <td class="tabular-nums" style="white-space:nowrap;">' + esc(m.dateLabel) + '</td>',
        '  <td><span class="apple-pill pill-blue">' + esc(m.semester) + '</span></td>',
        '  <td><div style="font-weight:600;color:var(--label-primary);">' + esc(m.title) + '</div></td>',
        '  <td><span class="apple-pill ' + (m.isCritical ? 'pill-red' : 'pill-green') + '">' + esc(m.tag) + '</span></td>',
        '</tr>'
      ].join('');
    }).join('');
    return '<div class="apple-card" style="padding:16px;"><h3 class="type-headline" style="margin:0 0 10px 0;">16 Milestones Kronologis Magang (Jan 2027 – Nov 2029)</h3><div class="rc-table-wrap"><table class="rc-table"><thead><tr><th>#</th><th>Tanggal</th><th>Sem</th><th>Milestone</th><th>Fase</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  function renderAuditAndFeederTab(allItems) {
    var auditItems = allItems.filter(function (x) { return Number(x.no) >= 17; });
    return [
      '<div class="rc-int-analytics-grid">',
      auditItems.map(function (a) {
        return '<div class="apple-card" style="padding:16px;border-left:3.5px solid var(--apple-red);display:flex;flex-direction:column;gap:6px;">' +
          '<div style="display:flex;justify-content:space-between;gap:8px;"><span class="apple-pill pill-red">#' + a.no + ' • ' + esc(a.priority) + '</span><span class="type-footnote">' + esc(a.targetSemester) + '</span></div>' +
          '<h3 class="type-headline" style="margin:0;">' + esc(a.name) + '</h3>' +
          '<p class="type-footnote" style="margin:0;color:var(--label-secondary);line-height:1.5;">' + esc(a.eligibilityAndFit) + '</p>' +
          '</div>';
      }).join(''),
      '</div>',
      '<div class="apple-card" style="padding:16px;">',
      '  <h3 class="type-headline" style="margin:0 0 10px 0;">Peta Feeder Pathway (Sem 1 → Target 2030)</h3>',
      '  <div style="overflow-x:auto;-webkit-overflow-scrolling:touch;">',
      '  <svg viewBox="0 0 760 140" style="width:100%;min-width:560px;height:auto;" role="img" aria-label="Peta Feeder Pathway Magang menuju Karier 2030">',
      '    <rect x="10" y="25" width="210" height="88" rx="14" fill="var(--bg-surface-secondary)" stroke="var(--separator-strong)"/>',
      '    <text x="115" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent-primary)">FASE 1 (SEM 1–4)</text>',
      '    <text x="115" y="75" text-anchor="middle" font-size="11" fill="var(--label-primary)">Juara 1 KEC → LMAN</text>',
      '    <text x="115" y="94" text-anchor="middle" font-size="10.5" fill="var(--label-secondary)">KSPM + #UangKita + 180DC</text>',
      '    <line x1="226" y1="69" x2="268" y2="69" stroke="var(--accent-primary)" stroke-width="2" stroke-dasharray="4 3"/>',
      '    <rect x="272" y="25" width="215" height="88" rx="14" fill="var(--bg-surface-secondary)" stroke="var(--separator-strong)"/>',
      '    <text x="379" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="var(--apple-blue)">FASE 2 (SEM 5–7)</text>',
      '    <text x="379" y="75" text-anchor="middle" font-size="11" fill="var(--label-primary)">BI / OJK / LPS / BEI / Big 4</text>',
      '    <text x="379" y="94" text-anchor="middle" font-size="10.5" fill="var(--label-secondary)">Konversi 20 SKS + CFA L1</text>',
      '    <line x1="493" y1="69" x2="535" y2="69" stroke="var(--apple-blue)" stroke-width="2" stroke-dasharray="4 3"/>',
      '    <rect x="539" y="25" width="210" height="88" rx="14" fill="var(--accent-tint-bg)" stroke="var(--accent-primary)"/>',
      '    <text x="644" y="54" text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent-primary)">FASE 3 (2030)</text>',
      '    <text x="644" y="75" text-anchor="middle" font-size="11" font-weight="600" fill="var(--label-primary)">Danantara / PCPM BI / OJK</text>',
      '    <text x="644" y="94" text-anchor="middle" font-size="10.5" fill="var(--label-secondary)">Kemenkeu &amp; ODP Mandiri</text>',
      '  </svg>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  global.RC_VIEWS.internships = function (rootEl, storeArg) {
    ensureStyles();
    if (!rootEl) return function () {};
    var store = resolveStore(storeArg);
    var data = global.RC_DATA || {};
    var allItems = Array.isArray(data.internships) ? data.internships : [];
    var clusters = Array.isArray(data.internshipClusters) ? data.internshipClusters : [];
    var milestones = Array.isArray(data.internshipMilestones) ? data.internshipMilestones : [];

    function draw() {
      var st = readState(store);
      var U = ui();
      var tabs = [
        { k: 'directory', l: 'Direktori' },
        { k: 'pipeline', l: 'Kanban' },
        { k: 'analytics', l: '20 SKS' },
        { k: 'timeline', l: 'Timeline' },
        { k: 'audit', l: 'Audit' }
      ];
      var body = '';
      if (_state.subTab === 'pipeline') body = renderKanbanTab(allItems, st);
      else if (_state.subTab === 'analytics') body = renderAnalyticsAndSksTab(allItems, clusters, st);
      else if (_state.subTab === 'timeline') body = renderTimelineTab(milestones);
      else if (_state.subTab === 'audit') body = renderAuditAndFeederTab(allItems);
      else body = renderDirectoryTab(allItems, clusters, st);

      RC_SAFE_DOM.setSafeHtml(rootEl, [
        '<div class="rc-int-wrap">',
        '  <div class="rc-page-header" style="margin-bottom:0;">',
        '    <div><h1 class="type-large-title">Internship &amp; 20-SKS Pipeline</h1></div>',
        '    <div class="rc-segmented" id="rc-int-tabs-seg" role="tablist"><span class="rc-segmented-thumb" aria-hidden="true"></span>' +
          tabs.map(function (t) { return '<button type="button" role="tab" class="rc-segmented-btn' + (_state.subTab === t.k ? ' active' : '') + '" data-int-tab="' + t.k + '">' + esc(t.l) + '</button>'; }).join('') +
        '    </div>',
        '  </div>',
        renderKpis(allItems, st),
        body,
        '</div>'
      ].join('\n'));

      if (typeof U.initSegmentedControl === 'function') {
        rootEl.querySelectorAll('.rc-segmented').forEach(function (seg) { U.initSegmentedControl(seg); });
      }
      bindEvents();
    }

    function moveInternship(id, stage) {
      if (store && typeof store.setInternshipPipeline === 'function') {
        store.setInternshipPipeline(id, { stage: stage });
      }
      try {
        global.dispatchEvent(new CustomEvent('rc:internship-status-changed', { detail: { id: id, stage: stage } }));
      } catch (_) {}
      toast('Pipeline ' + id + ' dipindah ke ' + stage, 'success');
      draw();
    }

    function bindEvents() {
      rootEl.querySelectorAll('[data-int-tab]').forEach(function (b) {
        b.addEventListener('click', function () { _state.subTab = b.getAttribute('data-int-tab'); draw(); });
      });
      var srch = rootEl.querySelector('#rc-int-search');
      if (srch) srch.addEventListener('input', function () { _state.search = srch.value; draw(); var ni = rootEl.querySelector('#rc-int-search'); if (ni) { ni.focus(); ni.setSelectionRange(ni.value.length, ni.value.length); } });
      var sec = rootEl.querySelector('#rc-int-sector');
      if (sec) sec.addEventListener('change', function () { _state.sectorFilter = sec.value; draw(); });
      var pb = rootEl.querySelector('#rc-int-paid-btn');
      if (pb) pb.addEventListener('click', function () { _state.paidOnly = !_state.paidOnly; draw(); });
      var sb = rootEl.querySelector('#rc-int-sks-btn');
      if (sb) sb.addEventListener('click', function () { _state.sks20Only = !_state.sks20Only; draw(); });

      rootEl.querySelectorAll('[data-inspect-int]').forEach(function (el) {
        el.addEventListener('click', function (e) {
          if (e.target && e.target.closest && e.target.closest('.rc-no-inspect, select, button, a')) {
            if (!e.target.hasAttribute('data-inspect-int')) return;
          }
          var id = el.getAttribute('data-inspect-int');
          if (id && global.RC_INSPECTOR) global.RC_INSPECTOR.open('internship', id);
        });
      });

      rootEl.querySelectorAll('[data-int-timebox]').forEach(function (b) {
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          var it = allItems.find(function (x) { return x.id === b.getAttribute('data-int-timebox'); });
          var U = ui();
          if (it && typeof U.openQuickTimeboxModal === 'function') {
            U.openQuickTimeboxModal({ category: 'Magang', title: 'Prep Magang: ' + it.name, notes: it.benchmarkDates });
          } else if (it && store && typeof store.addTimeboxBlock === 'function') {
            store.addTimeboxBlock({ date: '2027-02-01', startMinute: 960, durationMinutes: 60, title: 'Prep Magang: ' + it.name, category: 'Magang' });
            toast('Ditambahkan ke Timebox', 'success');
          }
        });
      });

      // Kanban drag & drop + select move
      rootEl.querySelectorAll('[data-kanban-id]').forEach(function (card) {
        card.addEventListener('dragstart', function () { _state.dragId = card.getAttribute('data-kanban-id'); });
      });
      rootEl.querySelectorAll('[data-kanban-col]').forEach(function (col) {
        col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('is-drop-over'); });
        col.addEventListener('dragleave', function () { col.classList.remove('is-drop-over'); });
        col.addEventListener('drop', function (e) {
          e.preventDefault();
          col.classList.remove('is-drop-over');
          if (_state.dragId) {
            var did = _state.dragId;
            _state.dragId = null;
            moveInternship(did, col.getAttribute('data-kanban-col'));
          }
        });
      });
      rootEl.querySelectorAll('[data-kanban-move]').forEach(function (sel) {
        sel.addEventListener('change', function (e) {
          e.stopPropagation();
          moveInternship(sel.getAttribute('data-kanban-move'), sel.value);
        });
      });

      var rstBtn = rootEl.querySelector('#rc-int-reset-pipe');
      if (rstBtn) rstBtn.addEventListener('click', function () {
        if (store && typeof store.resetInternshipPipeline === 'function') store.resetInternshipPipeline();
        toast('Pipeline dikembalikan ke default (INT-01 LOA)', 'info');
        draw();
      });

      var sksPrim = rootEl.querySelector('#rc-sks-primary');
      if (sksPrim) sksPrim.addEventListener('change', function () {
        if (store && typeof store.setSksSimulator === 'function') store.setSksSimulator({ primaryId: sksPrim.value });
        draw();
      });
      rootEl.querySelectorAll('[data-sks-chk]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          var patch = {};
          patch[cb.getAttribute('data-sks-chk')] = cb.checked;
          if (store && typeof store.setSksSimulator === 'function') store.setSksSimulator(patch);
          draw();
        });
      });
    }

    draw();
    return function () {};
  };
})(window);
