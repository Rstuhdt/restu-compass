/* ==========================================================================
   RESTU COMPASS · Module 07: Organization & Leadership Strategy
   5 Sub-Tabs matching PRD & PROMPT:
     1. Rankings 8 + Horizontal Chart + Collapsible Kemenkeu Mengajar Callout
     2. Divisi & Peran Target (Green highlight + Tap-to-Expand Proker)
     3. Matriks SWOT 2x2 (Strengths / Weaknesses / Opportunities / Threats)
     4. Kalender Oprec 2027-2029 & H-30 Checklist
     5. Cap 12j Simulator 8-Sem + Track-Filtered STAR CV Bullet Builder
   ========================================================================== */
(function (global) {
  'use strict';

  global.RC_VIEWS = global.RC_VIEWS || {};

  var _state = {
    subTab: 'rankings',
    selectedOrgId: 'ORG-01',
    starTrackFilter: 'ALL'
  };

  var H30_CHECKLIST_ITEMS = [
    { id: 'H30-01', org: 'KSPM FEB UNAIR', task: 'Rapikan portofolio RDN/reksa dana & 1 memo valuasi emiten LQ45 untuk Fit-Proper Kadiv 2028', sem: 'Sem 3 (Nov 2027)' },
    { id: 'H30-02', org: 'Komunita #UangKita', task: 'Siapkan 1 artikel opini APBN/DJPK (<750 kata) & sertifikat KEC 2026 sebagai portofolio fiskal', sem: 'Sem 2 (Feb–Mar 2027)' },
    { id: 'H30-03', org: '180DC UNAIR', task: 'Latihan 3 business case market sizing & structuring deck (15 menit/case) menjelang oprec Analyst', sem: 'Sem 3 (Agu–Sep 2027)' },
    { id: 'H30-04', org: 'GenBI UNAIR', task: 'Verifikasi transkrip IPK >=3,50 & >=40 SKS + skor TOEFL ITP >=500 + Form A1 Bank Indonesia', sem: 'Sem 4 (Feb–Mar 2028)' },
    { id: 'H30-05', org: 'Renjani DJP', task: 'Selesaikan e-Learning Tax Center / pelatihan asistensi SPT tahunan sebelum oprec Renjani', sem: 'Sem 5 (Agu 2028)' },
    { id: 'H30-06', org: 'Duta Pasar Modal BEI', task: 'Kompilasi rekam jejak edukasi galeri investasi KSPM & sertifikat SPM Level 1–2', sem: 'Sem 5 (Okt 2028)' }
  ];

  function ui() { return global.RC_UI || {}; }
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

  function ensureStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('rc-style-organizations')) return;
    /* Style block extracted to src/styles/mod_organizations.css (strict CSP style-src self) */
  }

  function getRoadmapWithSim(roadmap, st) {
    var overrides = (st && st.orgSimulatorRoles) || {};
    return roadmap.map(function (r) {
      var simH = overrides[r.sem] !== undefined ? Number(overrides[r.sem]) : Number(r.weeklyHours || 0);
      return Object.assign({}, r, { simHours: simH, isOver: simH > 12 });
    });
  }

  function renderKpis(orgs, roadmap, st) {
    var simRows = getRoadmapWithSim(roadmap, st);
    var peak = simRows.reduce(function (m, r) { return Math.max(m, r.simHours); }, 0);
    var overCount = simRows.filter(function (r) { return r.isOver; }).length;
    var checks = st.orgH30Checklist || {};
    var h30Done = H30_CHECKLIST_ITEMS.filter(function (x) { return !!checks[x.id]; }).length;
    var activeCount = orgs.filter(function (o) {
      var sv = (st.itemStatuses && st.itemStatuses[o.id]) || '';
      if (sv === 'in_progress' || sv === 'completed') return true;
      return String(o.currentStatus || '').toLowerCase().indexOf('aktif') !== -1;
    }).length;
    var topAvg = orgs[0] && orgs[0].trackScores ? orgs[0].trackScores.avg : 4.88;

    return [
      '<div class="rc-org-kpi-grid">',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Organisasi Kurasi</span><span class="apple-pill pill-green">' + activeCount + ' Aktif</span></div><div class="rc-kpi-value tabular-nums">' + orgs.length + ' Entitas</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">KSPM, #UangKita, GenBI, 180DC, Renjani</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Puncak Beban Sem 1–8</span><span class="apple-pill ' + (overCount > 0 ? 'pill-red' : 'pill-green') + ' tabular-nums">' + (overCount > 0 ? 'OVERLOAD' : 'AMAN ≤12j') + '</span></div><div class="rc-kpi-value tabular-nums">' + peak + ' / 12 jam</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Guardrail Anti-Burnout mingguan</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Top Multi-Track Fit</span><span class="apple-pill pill-indigo tabular-nums">#1 KSPM</span></div><div class="rc-kpi-value tabular-nums">' + topAvg + ' / 5,0</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Skor alignment 4 jalur karier</div></div></div></div>',
      '  <div class="rc-kpi-card is-clickable" data-kpi-expandable="1" aria-expanded="false" tabindex="0"><div class="rc-kpi-head"><span class="type-caption-2" style="color:var(--label-secondary);">Kesiapan Oprec H-30</span><span class="apple-pill pill-blue tabular-nums">' + h30Done + '/' + H30_CHECKLIST_ITEMS.length + '</span></div><div class="rc-kpi-value tabular-nums">' + Math.round((h30Done / H30_CHECKLIST_ITEMS.length) * 100) + '% Siap</div><div class="rc-kpi-detail-collapse"><div class="rc-kpi-detail-inner"><div class="rc-kpi-detail-body">Checklist aksi pra-rekrutmen</div></div></div></div>',
      '</div>'
    ].join('\n');
  }

  function renderRankingsTab(orgs, st) {
    var gf = (st && st.globalTrackFilter) || 'ALL';
    var filtered = orgs.filter(function (o) {
      if (gf === 'ALL') return true;
      return Array.isArray(o.tracks) && o.tracks.indexOf(gf) !== -1;
    });

    var barsSvg = '<svg viewBox="0 0 580 ' + (20 + filtered.length * 28) + '" style="width:100%;height:auto;color:var(--label-primary);" role="img" aria-label="Peringkat Keselarasan Organisasi">' +
      filtered.map(function (o, i) {
        var score = o.trackScores ? Number(o.trackScores.avg || 4) : 4;
        var w = Math.round((score / 5) * 260);
        var y = 12 + i * 28;
        var fill = i < 3 ? '#007AFF' : (i < 5 ? '#30B0C7' : '#5856D6');
        var shortLabel = String(o.name).split('(')[0].trim().replace('180 Degrees Consulting UNAIR', '180DC UNAIR').slice(0, 32);
        return '<g>' +
          '<text x="235" y="' + (y + 13) + '" text-anchor="end" fill="currentColor" font-size="11" font-weight="600">#' + o.rank + ' ' + esc(shortLabel) + '</text>' +
          '<rect x="244" y="' + y + '" width="' + w + '" height="17" rx="5" fill="' + fill + '" opacity="0.88"/>' +
          '<text x="' + (252 + w) + '" y="' + (y + 12.5) + '" fill="currentColor" font-size="11" font-weight="700">' + score.toFixed(2) + '</text>' +
          '</g>';
      }).join('') + '</svg>';

    var cards = filtered.map(function (o) {
      var ts = o.trackScores || {};
      return [
        '<article class="apple-card apple-card-interactive rc-org-card" data-inspect-org="' + esc(o.id) + '" tabindex="0">',
        '  <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">',
        '    <div style="display:flex;flex-wrap:wrap;gap:5px;">',
        '      <span class="apple-pill tabular-nums" style="font-weight:700;">#' + esc(o.rank) + '</span>',
        '      <span class="apple-pill pill-blue">' + esc(o.scope) + '</span>',
        '      <span class="apple-pill pill-orange tabular-nums">' + esc(o.weeklyHours) + 'j/mgg</span>',
        '    </div>',
        '    <span class="apple-pill pill-green tabular-nums">Avg ' + esc(ts.avg || '4.5') + '</span>',
        '  </div>',
        '  <div>',
        '    <h3 class="type-headline" style="margin:0 0 3px 0;">' + esc(o.name) + '</h3>',
        '    <div class="type-footnote" style="color:var(--label-secondary);">' + esc(o.targetRoleEscalation) + ' • ' + esc(o.targetSemester) + '</div>',
        '  </div>',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:8px;border-top:0.5px solid var(--separator);">',
        '    <span class="type-footnote tabular-nums" style="color:var(--label-tertiary);">T1:' + (ts.t1 || '-') + ' • T2:' + (ts.t2 || '-') + ' • T3:' + (ts.t3 || '-') + ' • T4:' + (ts.t4 || '-') + '</span>',
        '  </div>',
        '</article>'
      ].join('');
    }).join('\n');

    return [
      '<details class="rc-disclosure-bar">',
      '  <summary>',
      '    <span style="display:inline-flex;align-items:center;gap:8px;"><span class="apple-pill pill-indigo">Rekomendasi Fiskal</span><strong style="font-size:12.5px;color:var(--label-primary);">Komunita #UangKita K-005 vs Kemenkeu Mengajar</strong></span>',
      '  </summary>',
      '  <div class="rc-disclosure-body">',
      '    <strong>Komunita #UangKita K-005 (#2)</strong> dipilih sebagai komunitas kajian APBN resmi berkelanjutan (2 jam/mgg, langsung sinkron dengan Kemenkeu/DJPK), sedangkan <strong>Kemenkeu Mengajar</strong> bersifat relawan insidental 1 hari/tahun sehingga cocok dijadikan kegiatan pelengkap tanpa membebani cap 12 jam/minggu.',
      '  </div>',
      '</details>',
      '<div class="apple-card" style="padding:16px;"><h3 class="type-headline" style="margin:0 0 8px 0;">Multi-Track Alignment Score (#1 – #8)</h3>' + barsSvg + '</div>',
      '<div class="rc-org-grid">' + cards + '</div>'
    ].join('\n');
  }

  function renderDivisionsTab(orgs) {
    return '<div class="rc-org-grid">' + orgs.map(function (o) {
      var targetLow = String(o.targetDivision || '').toLowerCase();
      var divPills = (o.divisions || []).map(function (d) {
        var isTarget = targetLow.indexOf(d.toLowerCase().split('(')[0].trim()) !== -1 ||
          /asset management|research|kajian|pajak|keilmuan|profesi/i.test(d);
        return '<span class="apple-pill ' + (isTarget ? 'pill-green' : '') + '">' + (isTarget ? '★ ' : '') + esc(d) + '</span>';
      }).join(' ');
      return [
        '<div class="apple-card rc-org-card">',
        '  <div>',
        '    <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px;"><strong style="font-size:15px;">#' + o.rank + ' ' + esc(o.name) + '</strong><span class="apple-pill pill-blue">' + esc(o.weeklyHours) + 'j/mgg</span></div>',
        '    <div class="type-footnote" style="color:var(--accent-primary);font-weight:600;margin-bottom:8px;">Target Peran: ' + esc(o.targetDivision) + '</div>',
        '    <div style="display:flex;flex-wrap:wrap;gap:5px;">' + divPills + '</div>',
        '  </div>',
        '  <details class="rc-disclosure-bar"><summary><span style="font-size:12px;font-weight:600;">Proker Unggulan &amp; Alasan Strategis</span></summary><div class="rc-disclosure-body">' + esc(o.featuredProker) + '</div></details>',
        '</div>'
      ].join('');
    }).join('\n') + '</div>';
  }

  function renderSwotTab(orgs) {
    var sel = orgs.find(function (o) { return o.id === _state.selectedOrgId; }) || orgs[0];
    if (!sel) return '';
    var sw = sel.swot || {};
    var pills = '<div class="rc-org-pills">' + orgs.map(function (o) {
      return '<button type="button" class="rc-org-pill' + (o.id === sel.id ? ' active' : '') + '" data-org-pick="' + esc(o.id) + '">#' + o.rank + ' ' + esc(String(o.name).split('(')[0].trim()) + '</button>';
    }).join('') + '</div>';

    return [
      pills,
      '<div class="apple-card" style="padding:16px;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">',
      '    <div><h3 class="type-title-2" style="margin:0;">SWOT: ' + esc(sel.name) + '</h3><div class="type-footnote" style="color:var(--label-secondary);">' + esc(sel.currentStatus) + ' • ' + esc(sel.targetRoleEscalation) + '</div></div>',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-inspect-org="' + esc(sel.id) + '">Inspector</button>',
      '  </div>',
      '  <div class="rc-swot-grid">',
      '    <div class="rc-swot-box" style="border-left:3.5px solid var(--accent-primary);"><span class="apple-pill pill-green" style="margin-bottom:6px;">STRENGTHS</span><p class="type-footnote" style="margin:0;line-height:1.5;color:var(--label-primary);">' + esc(sw.S) + '</p></div>',
      '    <div class="rc-swot-box" style="border-left:3.5px solid var(--apple-orange);"><span class="apple-pill pill-orange" style="margin-bottom:6px;">WEAKNESSES</span><p class="type-footnote" style="margin:0;line-height:1.5;color:var(--label-primary);">' + esc(sw.W) + '</p></div>',
      '    <div class="rc-swot-box" style="border-left:3.5px solid var(--apple-blue);"><span class="apple-pill pill-blue" style="margin-bottom:6px;">OPPORTUNITIES</span><p class="type-footnote" style="margin:0;line-height:1.5;color:var(--label-primary);">' + esc(sw.O) + '</p></div>',
      '    <div class="rc-swot-box" style="border-left:3.5px solid var(--apple-red);"><span class="apple-pill pill-red" style="margin-bottom:6px;">THREATS &amp; MITIGASI</span><p class="type-footnote" style="margin:0;line-height:1.5;color:var(--label-primary);">' + esc(sw.T) + '</p></div>',
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function renderCalendarAndH30Tab(orgs, st) {
    var checks = st.orgH30Checklist || {};
    var rows = orgs.map(function (o) {
      return '<tr>' +
        '<td><strong>#' + o.rank + ' ' + esc(String(o.name).split('(')[0].trim()) + '</strong></td>' +
        '<td style="white-space:nowrap;"><span class="apple-pill pill-blue">' + esc(o.targetSemester) + '</span></td>' +
        '<td><div style="font-weight:600;font-size:12.5px;">' + esc(o.recruitmentWindow) + '</div><div class="type-footnote" style="color:var(--label-secondary);">Tahap: ' + esc(o.selectionStages) + '</div></td>' +
        '<td><div class="type-footnote" style="color:var(--apple-orange);font-weight:600;">' + esc(o.conflictRisk) + '</div><div class="type-footnote" style="color:var(--label-secondary);">' + esc(o.conflictMitigation) + '</div></td>' +
        '<td style="white-space:nowrap;"><button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-org-timebox="' + esc(o.id) + '">+ Box</button></td>' +
        '</tr>';
    }).join('');

    var h30Cards = H30_CHECKLIST_ITEMS.map(function (item) {
      var done = !!checks[item.id];
      return '<label style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:10px;background:var(--bg-surface-secondary);cursor:pointer;">' +
        '<input type="checkbox" data-org-h30="' + esc(item.id) + '"' + (done ? ' checked' : '') + ' style="margin-top:2px;accent-color:var(--accent-primary);" />' +
        '<div style="flex:1;"><div style="font-size:13px;font-weight:600;' + (done ? 'text-decoration:line-through;opacity:0.65;' : '') + '">' + esc(item.org) + ' · <span style="color:var(--label-secondary);font-weight:500;">' + esc(item.sem) + '</span></div>' +
        '<div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">' + esc(item.task) + '</div></div></label>';
    }).join('');

    return [
      '<div class="apple-card" style="padding:16px;"><h3 class="type-headline" style="margin:0 0 10px 0;">Kalender Oprec &amp; Mitigasi Bentrok 2027–2029</h3><div class="rc-table-wrap"><table class="rc-table"><thead><tr><th>Organisasi</th><th>Target</th><th>Jadwal &amp; Seleksi</th><th>Risiko &amp; Mitigasi</th><th>Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>',
      '<div class="apple-card" style="padding:16px;"><h3 class="type-headline" style="margin:0 0 10px 0;">Checklist Kesiapan H-30 Sebelum Oprec</h3><div style="display:flex;flex-direction:column;gap:8px;">' + h30Cards + '</div></div>'
    ].join('\n');
  }

  function renderSimulatorAndStarTab(orgs, roadmap, st) {
    var simRows = getRoadmapWithSim(roadmap, st);
    var overSems = simRows.filter(function (r) { return r.isOver; });

    var W = 560, H = 185, padL = 36, padR = 16, padT = 18, padB = 28;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var maxH = 18;
    var yCap = padT + (1 - 12 / maxH) * plotH;
    var pts = simRows.map(function (r, idx) {
      var x = padL + (idx / Math.max(1, simRows.length - 1)) * plotW;
      var y = padT + (1 - Math.min(maxH, r.simHours) / maxH) * plotH;
      return { x: x, y: y, r: r };
    });
    var polyPts = pts.map(function (p) { return p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');

    var chartSvg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;color:var(--label-primary);" role="img" aria-label="Simulasi Beban 8 Semester vs Batas 12 Jam">' +
      '<line x1="' + padL + '" y1="' + yCap.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yCap.toFixed(1) + '" stroke="#FF3B30" stroke-width="1.5" stroke-dasharray="5 4"/>' +
      '<text x="' + (W - padR) + '" y="' + (yCap - 5).toFixed(1) + '" text-anchor="end" fill="#FF3B30" font-size="10" font-weight="700">Cap 12 jam/mgg</text>' +
      '<polyline points="' + polyPts + '" fill="none" stroke="#007AFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      pts.map(function (p) {
        var col = p.r.isOver ? '#FF3B30' : '#34C759';
        return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="5" fill="' + col + '" stroke="var(--bg-surface)" stroke-width="1.5"/>' +
          '<text x="' + p.x.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" fill="currentColor" font-size="10">' + esc(p.r.sem) + '</text>' +
          '<text x="' + p.x.toFixed(1) + '" y="' + (p.y - 9).toFixed(1) + '" text-anchor="middle" fill="' + col + '" font-size="10" font-weight="700">' + p.r.simHours + 'j</text>';
      }).join('') + '</svg>';

    var slidersHtml = '<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(180px,1fr));gap:10px;">' +
      simRows.map(function (r) {
        return '<div style="padding:10px 12px;border-radius:10px;background:var(--bg-surface-secondary);border:0.5px solid ' + (r.isOver ? 'var(--apple-red)' : 'var(--separator)') + ';">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;"><span>' + esc(r.sem) + '</span><span class="tabular-nums" style="color:' + (r.isOver ? 'var(--apple-red)' : 'var(--accent-primary)') + ';">' + r.simHours + 'j/mgg</span></div>' +
          '<div class="type-footnote" style="color:var(--label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:4px;">' + esc(r.activeOrgs) + '</div>' +
          '<input type="range" min="0" max="18" step="1" value="' + r.simHours + '" data-org-sim-sem="' + esc(r.sem) + '" style="width:100%;accent-color:' + (r.isOver ? 'var(--apple-red)' : 'var(--accent-primary)') + ';" />' +
          '</div>';
      }).join('') + '</div>';

    var trackBtns = [
      { k: 'ALL', l: 'Semua Track' },
      { k: 'track1', l: 'Track 1 CPNS' },
      { k: 'track2', l: 'Track 2 KSSK' },
      { k: 'track3', l: 'Track 3 ODP' },
      { k: 'track4', l: 'Track 4 SWF' }
    ];

    var starCards = orgs.slice(0, 6).map(function (o) {
      var angle = _state.starTrackFilter !== 'ALL' && o.impactByTrack && o.impactByTrack[_state.starTrackFilter]
        ? o.impactByTrack[_state.starTrackFilter]
        : '';
      var bullets = Array.isArray(o.starBullets) ? o.starBullets : [];
      var fullCopy = (angle ? '[' + _state.starTrackFilter.toUpperCase() + '] ' + angle + '\n' : '') + bullets.map(function (b) { return '• ' + b; }).join('\n');
      return [
        '<div class="rc-star-card">',
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">',
        '    <strong style="font-size:13.5px;">#' + o.rank + ' ' + esc(String(o.name).split('(')[0].trim()) + '</strong>',
        '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-copy-star="' + esc(encodeURIComponent(fullCopy)) + '">Salin STAR</button>',
        '  </div>',
        (angle ? '<div class="type-footnote" style="color:var(--accent-primary);font-weight:600;">Sudut Pandang Track: ' + esc(angle) + '</div>' : ''),
        '  <ul style="margin:0;padding-left:16px;font-size:12px;line-height:1.45;color:var(--label-secondary);">' +
          bullets.map(function (b) { return '<li style="margin-bottom:4px;">' + esc(b) + '</li>'; }).join('') +
        '  </ul>',
        '</div>'
      ].join('');
    }).join('\n');

    return [
      '<div class="apple-card" style="padding:16px;display:flex;flex-direction:column;gap:12px;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">',
      '    <div><h3 class="type-headline" style="margin:0;">Simulator Beban Organisasi 8 Semester (Cap 12 Jam/Mgg)</h3><div class="type-footnote" style="color:var(--label-secondary);">Geser jam mingguan untuk simulasi skenario tanpa membahayakan IPK &ge;3,85</div></div>',
      '    <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" id="rc-org-sim-reset">Reset Default</button>',
      '  </div>',
      (overSems.length > 0 ? '<div class="rc-sim-alert">⚠ PERINGATAN OVERLOAD (&gt;12 jam/mgg) di ' + overSems.map(function (x) { return esc(x.sem + ' (' + x.simHours + 'j)'); }).join(', ') + ' · kurangi komitmen agar target akademik &amp; CPA/CFA tetap aman!</div>' : ''),
      chartSvg,
      slidersHtml,
      '</div>',
      '<div class="apple-card" style="padding:16px;display:flex;flex-direction:column;gap:12px;">',
      '  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">',
      '    <h3 class="type-headline" style="margin:0;">STAR CV Bullet Builder per Track</h3>',
      '    <div style="display:flex;flex-wrap:wrap;gap:5px;">' + trackBtns.map(function (tb) {
        return '<button type="button" class="rc-org-pill' + (_state.starTrackFilter === tb.k ? ' active' : '') + '" data-star-track="' + tb.k + '">' + esc(tb.l) + '</button>';
      }).join('') + '</div>',
      '  </div>',
      '  <div class="rc-org-grid">' + starCards + '</div>',
      '</div>'
    ].join('\n');
  }

  global.RC_VIEWS.organizations = function (rootEl, storeArg) {
    ensureStyles();
    if (!rootEl) return function () {};
    var store = resolveStore(storeArg);
    var data = global.RC_DATA || {};
    var orgs = Array.isArray(data.organizations) ? data.organizations : [];
    var roadmap = Array.isArray(data.orgRoadmap8Sem) ? data.orgRoadmap8Sem : [];

    function draw() {
      var st = readState(store);
      var U = ui();
      var tabs = [
        { k: 'rankings', l: 'Rankings (8)' },
        { k: 'divisions', l: 'Divisi' },
        { k: 'swot', l: 'SWOT 2×2' },
        { k: 'calendar', l: 'Oprec & H-30' },
        { k: 'simulator', l: 'Cap 12j & STAR' }
      ];
      var body = '';
      if (_state.subTab === 'divisions') body = renderDivisionsTab(orgs);
      else if (_state.subTab === 'swot') body = renderSwotTab(orgs);
      else if (_state.subTab === 'calendar') body = renderCalendarAndH30Tab(orgs, st);
      else if (_state.subTab === 'simulator') body = renderSimulatorAndStarTab(orgs, roadmap, st);
      else body = renderRankingsTab(orgs, st);

      RC_SAFE_DOM.setSafeHtml(rootEl, [
        '<div class="rc-org-wrap">',
        '  <div class="rc-page-header" style="margin-bottom:0;">',
        '    <div><h1 class="type-large-title">Organizations &amp; Leadership</h1></div>',
        '    <div class="rc-segmented" id="rc-org-tabs-seg" role="tablist"><span class="rc-segmented-thumb" aria-hidden="true"></span>' +
          tabs.map(function (t) { return '<button type="button" role="tab" class="rc-segmented-btn' + (_state.subTab === t.k ? ' active' : '') + '" data-org-tab="' + t.k + '">' + esc(t.l) + '</button>'; }).join('') +
        '    </div>',
        '  </div>',
        renderKpis(orgs, roadmap, st),
        body,
        '</div>'
      ].join('\n'));

      if (typeof U.initSegmentedControl === 'function') {
        rootEl.querySelectorAll('.rc-segmented').forEach(function (seg) { U.initSegmentedControl(seg); });
      }
      bindEvents();
    }

    function bindEvents() {
      rootEl.querySelectorAll('[data-org-tab]').forEach(function (b) {
        b.addEventListener('click', function () { _state.subTab = b.getAttribute('data-org-tab'); draw(); });
      });
      rootEl.querySelectorAll('[data-inspect-org]').forEach(function (el) {
        el.addEventListener('click', function () {
          if (global.RC_INSPECTOR) global.RC_INSPECTOR.open('organization', el.getAttribute('data-inspect-org'));
        });
      });
      rootEl.querySelectorAll('[data-org-pick]').forEach(function (b) {
        b.addEventListener('click', function () { _state.selectedOrgId = b.getAttribute('data-org-pick'); draw(); });
      });
      rootEl.querySelectorAll('[data-org-h30]').forEach(function (cb) {
        cb.addEventListener('change', function () {
          if (store && typeof store.toggleOrgH30 === 'function') store.toggleOrgH30(cb.getAttribute('data-org-h30'));
          draw();
        });
      });
      rootEl.querySelectorAll('[data-org-timebox]').forEach(function (b) {
        b.addEventListener('click', function () {
          var o = orgs.find(function (x) { return x.id === b.getAttribute('data-org-timebox'); });
          var U = ui();
          if (o && typeof U.openQuickTimeboxModal === 'function') {
            U.openQuickTimeboxModal({ category: 'Organisasi', title: 'Prep Oprec: ' + o.name, notes: o.recruitmentWindow });
          } else if (o && store && typeof store.addTimeboxBlock === 'function') {
            store.addTimeboxBlock({ date: '2027-02-01', startMinute: 960, durationMinutes: 60, title: 'Prep Oprec: ' + o.name, category: 'Organisasi' });
            toast('Ditambahkan ke Timebox', 'success');
          }
        });
      });
      rootEl.querySelectorAll('[data-org-sim-sem]').forEach(function (rng) {
        rng.addEventListener('change', function () {
          if (store && typeof store.setOrgSimHour === 'function') {
            store.setOrgSimHour(rng.getAttribute('data-org-sim-sem'), Number(rng.value));
          }
          draw();
        });
      });
      var resetBtn = rootEl.querySelector('#rc-org-sim-reset');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          roadmap.forEach(function (r) {
            if (store && typeof store.setOrgSimHour === 'function') store.setOrgSimHour(r.sem, r.weeklyHours);
          });
          toast('Beban 8 semester dikembalikan ke default aman', 'info');
          draw();
        });
      }
      rootEl.querySelectorAll('[data-star-track]').forEach(function (b) {
        b.addEventListener('click', function () { _state.starTrackFilter = b.getAttribute('data-star-track'); draw(); });
      });
      rootEl.querySelectorAll('[data-copy-star]').forEach(function (b) {
        b.addEventListener('click', function () {
          var txt = decodeURIComponent(b.getAttribute('data-copy-star') || '');
          if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).catch(function () {});
          }
          toast('Bullet STAR CV disalin ke clipboard', 'success');
        });
      });
    }

    draw();
    return function () {};
  };
})(window);
