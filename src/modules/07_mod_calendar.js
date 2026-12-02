/* ==========================================================================
   RESTU COMPASS · Apple Calendar (2027–2031) & Interactive Timeboxing Studio
   iOS 18 & macOS Sequoia Fidelity · Zero External Dependencies
   ========================================================================== */
(function (global) {
  'use strict';

  var YEARS = [2026, 2027, 2028, 2029, 2030, 2031];
  var MONTHS_FULL = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  var MONTHS_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
  ];
  var WEEKDAYS_MON = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  var WEEKDAYS_MINI = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];
  var WEEKDAYS_FULL = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

  var ANCHOR_KICKOFF_ISO = '2027-01-06';
  var CUSTOM_EVENTS_KEY = 'rc_custom_calendar_events_v1';
  var CAL_PREFS_KEY = 'rc_cal_prefs_v1';

  function getDeviceTodayISO() {
    var now = new Date();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return now.getFullYear() + '-' + m + '-' + d;
  }

  var _bootTodayIso = getDeviceTodayISO();
  var _bootTodayParts = _bootTodayIso.split('-');
  var _bootYear = parseInt(_bootTodayParts[0], 10) || 2026;
  var _bootMonth = Math.max(0, Math.min(11, (parseInt(_bootTodayParts[1], 10) || 1) - 1));

  var TIMEBOX_START_MIN = 300;  // 05:00
  var TIMEBOX_END_MIN = 1380;   // 23:00
  var SLOT_HEIGHT_PX = 30;      // 36 slots x 30px = 1080px
  var WEEK_START_HOUR = 5;      // 05:00
  var WEEK_END_HOUR = 23;       // 23:00
  var WEEK_HOUR_PX = 52;
  var WEEKLY_ORG_CAP_MIN = 720; // 12.0 jam/minggu

  /* Color-Coded My Calendars Configuration (macOS Calendar / iOS 18) */
  var MY_CALENDARS = [
    {
      key: 'Lomba',
      label: 'Lomba & Kompetisi',
      color: '#FF9500',
      cssVar: 'var(--apple-orange)',
      cls: 'cat-lomba',
      matchCategories: ['Lomba'],
      stateKeys: ['Lomba']
    },
    {
      key: 'Sertifikasi',
      label: 'Sertifikasi & Bahasa',
      color: '#007AFF',
      cssVar: 'var(--apple-blue)',
      cls: 'cat-sertifikasi',
      matchCategories: ['Sertifikasi'],
      stateKeys: ['Sertifikasi']
    },
    {
      key: 'Beasiswa',
      label: 'Beasiswa / Scholarship',
      color: '#FF2D55',
      cssVar: 'var(--apple-pink)',
      cls: 'cat-beasiswa',
      matchCategories: ['Beasiswa'],
      stateKeys: ['Beasiswa']
    },
    {
      key: 'Organisasi',
      label: 'Organisasi (KSPM/Komunita/GenBI)',
      color: '#AF52DE',
      cssVar: 'var(--apple-purple)',
      cls: 'cat-organisasi',
      matchCategories: ['Organisasi'],
      stateKeys: ['Organisasi']
    },
    {
      key: 'Magang',
      label: 'Magang / Internship',
      color: '#30B0C7',
      cssVar: 'var(--apple-teal)',
      cls: 'cat-magang',
      matchCategories: ['Magang'],
      stateKeys: ['Magang']
    },
    {
      key: 'Rekrutmen',
      label: 'Rekrutmen & Skripsi',
      color: '#5856D6',
      cssVar: 'var(--apple-indigo)',
      cls: 'cat-rekrutmen',
      matchCategories: ['Rekrutmen', 'Skripsi'],
      stateKeys: ['Rekrutmen', 'Skripsi']
    },
    {
      key: 'Timebox',
      label: 'Timebox Harian',
      color: '#007AFF',
      cssVar: 'var(--accent-primary)',
      cls: 'cat-timebox',
      matchCategories: ['Timebox'],
      stateKeys: ['Timebox']
    },
    {
      key: 'Kebugaran',
      label: 'Kebugaran & Fisik',
      color: '#34C759',
      cssVar: '#34C759',
      cls: 'cat-kebugaran',
      matchCategories: ['Kebugaran'],
      stateKeys: ['Kebugaran']
    },
    {
      key: 'Kuliah',
      label: 'Kuliah & Akademik',
      color: '#6E6E73',
      cssVar: '#6E6E73',
      cls: 'cat-kuliah',
      matchCategories: ['Kuliah'],
      stateKeys: ['Kuliah']
    }
  ];

  var BLOCK_CATEGORIES = [
    'Kuliah', 'Lomba', 'Sertifikasi', 'Beasiswa',
    'Organisasi', 'Magang', 'Rekrutmen', 'Skripsi', 'Kebugaran'
  ];

  var CATEGORY_PRIORITY = {
    Rekrutmen: 9,
    Lomba: 8,
    Beasiswa: 7,
    Sertifikasi: 6,
    Skripsi: 5,
    Magang: 4,
    Organisasi: 3,
    Kuliah: 2,
    Kebugaran: 1
  };

  var SOURCE_FILTERS = [
    { key: 'ALL', label: 'Semua' },
    { key: 'Restu Pribadi', label: 'Restu Pribadi' },
    { key: 'Tim Insan Airlangga', label: 'Tim Insan Airlangga' },
    { key: 'Sinergi', label: 'Sinergi' }
  ];

  /* Tab 9 Audit Conflict Resolution Dates */
  var RESOLVED_AUDIT_DATES = {
    '2027-05-01': {
      conflictId: 'AUD-CON-01',
      title: 'KBMK Submit Nasional (Prioritas Mutlak SIMBELMAWA)',
      note: 'Audit Tab 9: Tenggat KBMK dikunci pada 1 Mei 2027; pendaftaran Sobat Bumi digeser ke 5 Mei 2027 (0 bentrok harian).'
    },
    '2027-05-05': {
      conflictId: 'AUD-CON-01',
      title: 'Buka Sobat Bumi & Meratus (Digeser Anti-Bentrok)',
      note: 'Audit Tab 9: Digeser dari 1 Mei ke 5 Mei 2027 agar tidak bentrok deadline KBMK; jendela Sobat Bumi tetap buka hingga 31 Mei.'
    },
    '2027-07-18': {
      conflictId: 'AUD-CON-02',
      title: 'Tes Resmi TOEFL ITP #1 (Terbit Sebelum BULPS)',
      note: 'Audit Tab 9: TOEFL ITP dikunci 18 Jul 2027 (butuh 14 hari kerja sebelum BULPS buka Agustus); draft LPS CFR digeser ke 21 Jul.'
    },
    '2027-07-21': {
      conflictId: 'AUD-CON-02',
      title: 'LPS Call for Research (Jeda 3 Hari Pasca-TOEFL)',
      note: 'Audit Tab 9: Draft LPS CFR diberi jeda 3 hari setelah Tes Resmi TOEFL ITP 18 Jul 2027.'
    },
    '2027-08-20': {
      conflictId: 'AUD-CON-03',
      title: 'Buka Beasiswa Unggulan Kemendikdasmen (H+1 Wajib)',
      note: 'Audit Tab 9: Jendela BU sangat sempit (5–14 hari) · unggah berkas H+1 pada 20 Agu; BULPS digeser ke 22 Agu 2027.'
    },
    '2027-08-22': {
      conflictId: 'AUD-CON-03',
      title: 'Buka BULPS Beasiswa LPS (Digeser Anti-Bentrok)',
      note: 'Audit Tab 9: Digeser dari 19 Agu ke 22 Agu 2027 agar bebas bentrok Beasiswa Unggulan & LPS CFR.'
    },
    '2027-09-06': {
      conflictId: 'AUD-CON-04',
      title: 'Deadline Submit 1 PDF BULPS (Dimajukan H-1)',
      note: 'Audit Tab 9: Submit BULPS dimajukan ke 6 Sep 2027 agar bebas gangguan server & memberi jeda 2 hari sblm Semifinal DJPK.'
    },
    '2027-09-08': {
      conflictId: 'AUD-CON-04',
      title: 'DJPK APBN Semifinal (Bebas Bentrok BULPS)',
      note: 'Audit Tab 9: Semifinal DJPK bersih dari bentrok setelah submit BULPS dimajukan ke 6 Sep 2027.'
    },
    '2028-08-20': {
      conflictId: 'AUD-CON-05',
      title: 'BI Institute Call for Papers (Jeda Aman)',
      note: 'Audit Tab 9: Digeser dari 24 Agu agar jeda aman sebelum Deadline CIMB Niaga & Kick-off CFA RC.'
    },
    '2028-08-23': {
      conflictId: 'AUD-CON-05',
      title: 'Deadline CIMB Niaga (Dimajukan H-2)',
      note: 'Audit Tab 9: Submit CIMB dimajukan ke 23 Agu 2028 agar fokus penuh Kick-off Nasional CFA RC (25 Agu).'
    },
    '2028-11-18': {
      conflictId: 'AUD-CON-06',
      title: 'Ujian SAP Analytics Cloud #2 (Buffer 4 Hari)',
      note: 'Audit Tab 9: Dimajukan dari 20 Nov ke 18 Nov 2028 untuk memberi buffer 4 hari sebelum Ujian Brevet Pajak AB.'
    },
    '2028-11-22': {
      conflictId: 'AUD-CON-06',
      title: 'Ujian Akhir Brevet Pajak AB (IAI)',
      note: 'Audit Tab 9: Bebas bentrok SAP SAC setelah penjadwalan buffer 4 hari.'
    }
  };

  /* 3 Smart Day Templates */
  var DAILY_TEMPLATES = [
    {
      id: 'kuliah_normal',
      aliases: ['kuliah_riset'],
      name: 'Hari Kuliah Normal (Sem 2–5)',
      shortName: 'Hari Kuliah Normal',
      desc: '07:00 Lari · 08:00 Kuliah UNAIR · 13:30 Sertifikasi · 16:00 KSPM · 19:30 Lomba',
      badge: '5 Blok · 8,7j',
      blocks: [
        { startMinute: 420, durationMinutes: 45, title: 'Lari Kebugaran Pagi (Target >=2.400m)', category: 'Kebugaran', notes: 'Stamina aerobik 12 menit rutin Kemenkeu/BPK.' },
        { startMinute: 480, durationMinutes: 240, title: 'Kuliah FEB UNAIR (Jaga IPK >=3,85)', category: 'Kuliah', notes: 'Fokus mata kuliah inti Akuntansi, Pajak, & Keuangan.' },
        { startMinute: 810, durationMinutes: 90, title: 'Deep Work Sertifikasi (BMC / PL-300 / FMVA)', category: 'Sertifikasi', notes: 'Selesaikan modul teknis dan latihan kasus.' },
        { startMinute: 960, durationMinutes: 90, title: 'Riset KSPM / Komunita K-005', category: 'Organisasi', notes: 'Valuasi emiten Galeri Investasi BEI & kajian fiskal.' },
        { startMinute: 1170, durationMinutes: 90, title: 'Latihan Lomba / Review Materi', category: 'Lomba', notes: 'Bedah kasus KBMK, OJK RGS, atau CFA ERC.' }
      ]
    },
    {
      id: 'akhir_pekan',
      aliases: ['akhir_pekan_riset'],
      name: 'Akhir Pekan Riset & Lomba',
      shortName: 'Akhir Pekan Riset',
      desc: '07:00 Kebugaran · 09:00 Paper KBMK/OJK · 13:30 Tryout SKD/SHL · 16:00 Sync Tim',
      badge: '4 Blok · 7,0j',
      blocks: [
        { startMinute: 420, durationMinutes: 60, title: 'Kebugaran & Lari Endurance', category: 'Kebugaran', notes: 'Latihan fisik konsisten menuju tes kesegaran jasmani.' },
        { startMinute: 540, durationMinutes: 180, title: 'Deep Work Paper KBMK / OJK RGS / Equity Research', category: 'Lomba', notes: 'Susun model valuasi, analisis ekonometrik & deck final.' },
        { startMinute: 810, durationMinutes: 120, title: 'Tryout SKD / SHL / TPD', category: 'Rekrutmen', notes: 'Target skor SKD >=460 & akurasi numerik SHL.' },
        { startMinute: 960, durationMinutes: 60, title: 'Review Error Log & Sinkronisasi Tim Insan Airlangga', category: 'Organisasi', notes: 'Evaluasi progres mingguan tim & pembagian deliverable.' }
      ]
    },
    {
      id: 'puncak_rekrutmen',
      aliases: ['sprint_ujian'],
      name: 'Fase Puncak Rekrutmen 2030',
      shortName: 'Puncak Rekrutmen 2030',
      desc: '06:30 Lari 2.400m · 08:30 Drill SKD · 11:00 PSAK/DCF · 14:00 LGD/Pitch · 19:00 STAR',
      badge: '5 Blok · 8,5j',
      blocks: [
        { startMinute: 390, durationMinutes: 60, title: 'Lari 12 Menit (Target >=2.400m)', category: 'Kebugaran', notes: 'Simulasi tes kesegaran jasmani Kemenkeu/BI/OJK.' },
        { startMinute: 510, durationMinutes: 120, title: 'Drill CAT SKD 110 Soal (100m + Review)', category: 'Rekrutmen', notes: 'TWK-TIU-TKP timed drill + evaluasi butir lemah.' },
        { startMinute: 660, durationMinutes: 90, title: 'Bedah Regulasi / PSAK 109 & 117 / DCF', category: 'Rekrutmen', notes: 'Penguasaan teknis akuntansi sektor publik, perbankan & valuasi.' },
        { startMinute: 840, durationMinutes: 120, title: 'Simulasi LGD & Stock Pitch 5 Menit', category: 'Rekrutmen', notes: 'Latihan presentasi ODP/PCPM/PCAM/Danantara.' },
        { startMinute: 1140, durationMinutes: 90, title: 'Mock Wawancara STAR & Cek Document Vault', category: 'Rekrutmen', notes: 'Verifikasi Ijazah Asli & kesiapan jawaban panelis.' }
      ]
    }
  ];

  /* --------------------------------------------------------------------------
     Persistent Module State & Core Adapters
     -------------------------------------------------------------------------- */
  var _calState = {
    mode: 'month', // 'year' | 'month' | 'week' | 'day' | 'timebox'
    selectedDate: _bootTodayIso,
    year: _bootYear,
    month: _bootMonth, // 0..11
    miniYear: _bootYear,
    miniMonth: _bootMonth,
    anchorMode: 'realtime', // 'realtime' (device today) | 'kickoff' (2027-01-06)
    activeCategories: new Set(['Lomba', 'Sertifikasi', 'Beasiswa', 'Organisasi', 'Magang', 'Rekrutmen', 'Skripsi', 'Kebugaran', 'Kuliah', 'Timebox']),
    categoryFilter: 'ALL', // backwards-compat optional single filter
    sourceFilter: 'ALL',   // 'ALL' | 'Restu Pribadi' | 'Tim Insan Airlangga' | 'Sinergi'
    searchQuery: '',
    sidebarOpen: true,
    backlogSearch: '',
    backlogSource: 'ALL',
    backlogShowAll: false,
    editingBlockId: null,
    prefillStartTime: '09:00',
    inlineDraw: null, // { date, startMinute, durationMinutes }
    mobileTbTab: 'canvas', // 'canvas' | 'backlog'
    activeModal: null // null | { type: 'add'|'edit-event'|'ics'|'audit'|'day-more'|'mobile-cals'|'mobile-tb-backlog'|'mobile-tb-focus'|'template-confirm', ... }
  };

  function saveCalPrefs() {
    try {
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        global.localStorage.setItem(CAL_PREFS_KEY, JSON.stringify({
          v: 2,
          savedDay: getDeviceTodayISO(),
          selectedDate: _calState.selectedDate,
          mode: _calState.mode,
          anchorMode: _calState.anchorMode
        }));
      }
    } catch (_) {}
  }

  (function loadCalPrefs() {
    try {
      if (typeof global.localStorage === 'undefined' || !global.localStorage) return;
      var raw = global.localStorage.getItem(CAL_PREFS_KEY);
      if (!raw) return;
      var p = RC_SAFE_JSON.safeJsonParse(raw);
      if (!p || p.v !== 2) return;
      var deviceToday = getDeviceTodayISO();
      if (p.savedDay === deviceToday && typeof p.selectedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(p.selectedDate)) {
        var dp = p.selectedDate.split('-');
        _calState.selectedDate = p.selectedDate;
        _calState.year = parseInt(dp[0], 10) || _bootYear;
        _calState.month = Math.max(0, Math.min(11, (parseInt(dp[1], 10) || (_bootMonth + 1)) - 1));
        _calState.miniYear = _calState.year;
        _calState.miniMonth = _calState.month;
      }
      if (p.mode && /^(year|month|week|day|timebox)$/.test(p.mode)) {
        _calState.mode = p.mode;
      }
      if (p.anchorMode === 'kickoff' || p.anchorMode === 'realtime') {
        _calState.anchorMode = p.anchorMode;
      }
    } catch (_) {}
  })();

  Object.defineProperty(_calState, 'activeDate', {
    enumerable: true,
    get: function () { return _calState.selectedDate; },
    set: function (val) { setSelectedDate(val); }
  });

  var _pomo = {
    sessionId: null,
    blockId: null,
    sessionDate: _bootTodayIso,
    preset: '25', // '25' | '50' | 'block'
    totalSec: 1500,
    startedAt: null,
    pausedElapsedSec: 0,
    remainingSec: 1500,
    running: false,
    intervalId: null
  };

  function hydratePomoFromDB() {
    var calDb = global.RC_CAL_DB;
    if (!calDb || typeof calDb.loadPomodoroState !== 'function') return;
    var saved = calDb.loadPomodoroState();
    if (!saved || typeof saved !== 'object') return;
    _pomo.sessionId = saved.sessionId || _pomo.sessionId;
    _pomo.blockId = saved.blockId || null;
    _pomo.sessionDate = saved.sessionDate || _calState.selectedDate;
    _pomo.preset = saved.preset || '25';
    _pomo.totalSec = Number(saved.totalSec) || 1500;
    _pomo.startedAt = saved.startedAt ? Number(saved.startedAt) : null;
    _pomo.pausedElapsedSec = Number(saved.pausedElapsedSec) || 0;
    _pomo.running = Boolean(saved.running && _pomo.startedAt);
    _pomo.remainingSec = getPomoRemainingSec();
  }

  function getPomoRemainingSec() {
    if (_pomo.running && _pomo.startedAt) {
      var elapsed = (_pomo.pausedElapsedSec || 0) + Math.max(0, Math.floor((Date.now() - _pomo.startedAt) / 1000));
      var rem = Math.max(0, _pomo.totalSec - elapsed);
      _pomo.remainingSec = rem;
      return rem;
    }
    var remPaused = Math.max(0, _pomo.totalSec - (_pomo.pausedElapsedSec || 0));
    _pomo.remainingSec = remPaused;
    return remPaused;
  }

  function persistPomoState(statusOverride, pushCloud) {
    var calDb = global.RC_CAL_DB;
    if (!calDb) return;
    var actualSec = _pomo.totalSec - getPomoRemainingSec();
    var status = statusOverride || (_pomo.running ? 'running' : (getPomoRemainingSec() === 0 ? 'completed' : 'paused'));
    var snap = {
      sessionId: _pomo.sessionId,
      blockId: _pomo.blockId,
      sessionDate: _pomo.sessionDate || _calState.selectedDate,
      preset: _pomo.preset,
      totalSec: _pomo.totalSec,
      startedAt: _pomo.startedAt,
      pausedElapsedSec: _pomo.pausedElapsedSec,
      actualSeconds: actualSec,
      status: status,
      running: _pomo.running
    };
    calDb.savePomodoroState(snap);
    if (pushCloud && _pomo.sessionId) {
      calDb.pushPomodoroSession({
        session_id: _pomo.sessionId,
        block_id: _pomo.blockId || '',
        session_date: _pomo.sessionDate || _calState.selectedDate,
        started_at: _pomo.startedAt || Date.now(),
        ended_at: status === 'completed' ? Date.now() : null,
        planned_seconds: _pomo.totalSec,
        actual_seconds: actualSec,
        status: status
      });
    }
  }

  var _activeDragPayload = null;
  var _lastRenderedRoot = null;
  var _lastRenderedStore = null;
  var _renderEpoch = 0;
  var _escBound = false;
  var _calPollTimer = null;
  var _calRemoteListenerBound = false;
  var XLSX_BATCHES_KEY = 'rc_xlsx_batches_v1';
  var _justDroppedId = null;
  var _xlsxModalDraft = {
    tab: 'upload',
    fileName: '',
    parseError: '',
    rows: [],
    selectedIds: {},
    skipExamples: true,
    skipDuplicates: true,
    armedBatchId: null
  };

  function ensureEscapeHandler() {
    if (_escBound || typeof document === 'undefined') return;
    _escBound = true;
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && _lastRenderedRoot) {
        if (_calState.activeModal) {
          _calState.activeModal = null;
          renderModalOnly(_lastRenderedRoot, _lastRenderedStore);
        } else if (_calState.inlineDraw) {
          _calState.inlineDraw = null;
          renderBodyOnly(_lastRenderedRoot, _lastRenderedStore);
        }
        return;
      }
      if ((ev.key === 't' || ev.key === 'T') && _lastRenderedRoot && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        var tag = ev.target && ev.target.tagName ? ev.target.tagName.toUpperCase() : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable)) return;
        if (document.getElementById('view-container') && document.getElementById('view-container').contains(_lastRenderedRoot)) {
          ev.preventDefault();
          _calState.activeModal = { type: 'add', kind: 'timebox' };
          renderModalOnly(_lastRenderedRoot, _lastRenderedStore);
        }
      }
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible' && _pomo.running) {
          checkPomoCompletionAndRender();
        }
      });
    }
  }

  function ui() { return global.RC_UI || {}; }
  function icons() { return global.RC_ICONS || {}; }
  function data() { return global.RC_DATA || {}; }

  function esc(s) {
    if (ui().escapeHtml) return ui().escapeHtml(s);
    if (s === null || s === undefined) return '';
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(msg, type) {
    if (ui().showToast) ui().showToast(msg, type);
  }

  function catMeta(cat) {
    var raw = String(cat || '').trim().toLowerCase();
    var map = {
      lomba: { label: 'Lomba', cls: 'cat-lomba', pill: 'pill-orange', color: '#FF9500', cssColor: 'var(--apple-orange)' },
      sertifikasi: { label: 'Sertifikasi', cls: 'cat-sertifikasi', pill: 'pill-blue', color: '#007AFF', cssColor: 'var(--apple-blue)' },
      beasiswa: { label: 'Beasiswa', cls: 'cat-beasiswa', pill: 'pill-pink', color: '#FF2D55', cssColor: 'var(--apple-pink)' },
      organisasi: { label: 'Organisasi', cls: 'cat-organisasi', pill: 'pill-purple', color: '#AF52DE', cssColor: 'var(--apple-purple)' },
      magang: { label: 'Magang', cls: 'cat-magang', pill: 'pill-teal', color: '#30B0C7', cssColor: 'var(--apple-teal)' },
      rekrutmen: { label: 'Rekrutmen', cls: 'cat-rekrutmen', pill: 'pill-indigo', color: '#5856D6', cssColor: 'var(--apple-indigo)' },
      skripsi: { label: 'Skripsi', cls: 'cat-rekrutmen', pill: 'pill-indigo', color: '#5856D6', cssColor: 'var(--apple-indigo)' },
      kuliah: { label: 'Kuliah', cls: 'cat-kuliah', pill: '', color: '#6E6E73', cssColor: 'var(--label-secondary)' },
      kebugaran: { label: 'Kebugaran', cls: 'cat-kebugaran', pill: 'pill-green', color: '#34C759', cssColor: 'var(--apple-green)' },
      timebox: { label: 'Timebox', cls: 'cat-timebox', pill: 'pill-blue', color: '#007AFF', cssColor: 'var(--accent-primary)' }
    };
    if (map[raw]) return map[raw];
    if (ui().categoryMeta) return ui().categoryMeta(cat);
    return { label: cat || 'Agenda', cls: 'cat-timebox', pill: 'pill-blue', color: '#007AFF', cssColor: 'var(--accent-primary)' };
  }

  function matchesTrack(tracks, filterTrack) {
    if (!filterTrack || filterTrack === 'ALL') return true;
    if (ui().matchesGlobalTrack) return ui().matchesGlobalTrack(tracks, filterTrack);
    if (!tracks) return false;
    var list = Array.isArray(tracks) ? tracks : [tracks];
    return list.indexOf(filterTrack) !== -1;
  }

  function trackBadges(tracks) {
    if (ui().trackBadgeHtml) return ui().trackBadgeHtml(tracks);
    if (!tracks || !tracks.length) return '<span class="apple-pill">Umum</span>';
    return tracks.map(function (t) {
      return '<span class="apple-pill">' + esc(t) + '</span>';
    }).join(' ');
  }

  function getStoreState(store) {
    var stObj = store && typeof store.getState === 'function'
      ? store.getState()
      : (global.RC_STORE && typeof global.RC_STORE.getState === 'function' ? global.RC_STORE.getState() : store);
    return stObj || { globalTrackFilter: 'ALL', timeboxBlocks: [], theme: 'light' };
  }

  function storeRef(store) {
    if (store && typeof store.addTimeboxBlock === 'function') return store;
    return global.RC_STORE || null;
  }

  function mutateAndSync(rootEl, store, fn) {
    var beforeEpoch = _renderEpoch;
    fn();
    if (_renderEpoch === beforeEpoch && rootEl) {
      renderCalendarView(rootEl, store);
    }
  }

  /* --------------------------------------------------------------------------
     Pure Timezone-Safe Date, Semester & Time Helpers
     -------------------------------------------------------------------------- */
  function pad2(n) {
    var num = Math.floor(Number(n) || 0);
    return num < 10 ? '0' + num : String(num);
  }

  function parseISO(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return { y: 2027, m: 0, d: 6 };
    return {
      y: parseInt(m[1], 10),
      m: Math.max(0, Math.min(11, parseInt(m[2], 10) - 1)),
      d: Math.max(1, Math.min(31, parseInt(m[3], 10)))
    };
  }

  function toISO(y, m, d) {
    var dt = new Date(Date.UTC(y, m, d));
    return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
  }

  function daysInMonth(y, m) {
    return new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  }

  function weekdayMonFirst(y, m, d) {
    return (new Date(Date.UTC(y, m, d)).getUTCDay() + 6) % 7;
  }

  function addDaysISO(iso, delta) {
    var p = parseISO(iso);
    return toISO(p.y, p.m, p.d + delta);
  }

  function addMonthsISO(iso, delta) {
    var p = parseISO(iso);
    var target = new Date(Date.UTC(p.y, p.m + delta, 1));
    var ty = target.getUTCFullYear();
    var tm = target.getUTCMonth();
    var maxD = daysInMonth(ty, tm);
    return toISO(ty, tm, Math.min(p.d, maxD));
  }

  function getWeekDates(iso) {
    var p = parseISO(iso);
    var wd = weekdayMonFirst(p.y, p.m, p.d);
    var mon = toISO(p.y, p.m, p.d - wd);
    var out = [];
    for (var i = 0; i < 7; i++) out.push(addDaysISO(mon, i));
    return out;
  }

  function realTodayISO() {
    var now = new Date();
    return now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
  }

  function getAnchorTodayISO() {
    return _calState.anchorMode === 'realtime' ? realTodayISO() : ANCHOR_KICKOFF_ISO;
  }

  function getSemesterLabel(y, m) {
    if (y === 2026) return 'Sem 1 • 2026';
    if (y === 2027) return (m < 6 ? 'Sem 2' : 'Sem 3') + ' • 2027';
    if (y === 2028) return (m < 6 ? 'Sem 4' : 'Sem 5') + ' • 2028';
    if (y === 2029) return (m < 6 ? 'Sem 6' : 'Sem 7') + ' • 2029';
    if (y === 2030) return (m < 6 ? 'Sem 8' : 'Rekrutmen') + ' • 2030';
    if (y === 2031) return 'Onboarding • 2031';
    return 'Horizon ' + y;
  }

  function formatDateLongID(iso) {
    var p = parseISO(iso);
    var wd = weekdayMonFirst(p.y, p.m, p.d);
    return WEEKDAYS_FULL[wd] + ', ' + p.d + ' ' + MONTHS_FULL[p.m] + ' ' + p.y;
  }

  function formatDateShortID(iso) {
    var p = parseISO(iso);
    return p.d + ' ' + MONTHS_SHORT[p.m] + ' ' + p.y;
  }

  function minutesToHHMM(mins) {
    var clamped = Math.max(0, Math.min(1439, Math.round(Number(mins) || 0)));
    return pad2(Math.floor(clamped / 60)) + ':' + pad2(clamped % 60);
  }

  function hhmmToMinutes(str) {
    var parts = String(str || '09:00').split(':');
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (!Number.isFinite(h)) h = 9;
    if (!Number.isFinite(m)) m = 0;
    return Math.max(TIMEBOX_START_MIN, Math.min(1350, h * 60 + m));
  }

  function formatHoursDecimalID(minutes) {
    var hrs = Math.round((minutes / 60) * 10) / 10;
    return String(hrs).replace('.', ',') + ' jam';
  }

  function formatMMSS(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60);
  }

  function setSelectedDate(iso) {
    var cleanIso = typeof iso === 'string' ? iso.trim().slice(0, 10) : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanIso)) return;
    var p = parseISO(cleanIso);
    _calState.selectedDate = toISO(p.y, p.m, p.d);
    _calState.year = p.y;
    _calState.month = p.m;
    _calState.miniYear = p.y;
    _calState.miniMonth = p.m;
    _calState.inlineDraw = null;
    saveCalPrefs();
  }

  /* --------------------------------------------------------------------------
     Custom User Calendar Events Persistence
     -------------------------------------------------------------------------- */
  function loadCustomEvents() {
    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.getCustomEvents === 'function') {
      return global.RC_CAL_DB.getCustomEvents();
    }
    try {
      if (global.localStorage) {
        var raw = global.localStorage.getItem(CUSTOM_EVENTS_KEY);
        var list = raw ? (global.RC_SAFE_JSON ? global.RC_SAFE_JSON.safeJsonParse(raw, []) : JSON.parse(raw)) : [];
        return Array.isArray(list) ? list : [];
      }
    } catch (_) {}
    return [];
  }

  function saveCustomEvents(list) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(CUSTOM_EVENTS_KEY, JSON.stringify(Array.isArray(list) ? list : []));
      }
    } catch (_) {}
  }

  function addCustomEvent(evObj) {
    if (!evObj || !evObj.title || !evObj.date) return null;
    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.isValidIsoDate === 'function' && !global.RC_CAL_DB.isValidIsoDate(String(evObj.date).slice(0, 10))) {
      toast('Tanggal tidak valid (cek kalender kabisat YYYY-MM-DD)', 'warning');
      return null;
    }
    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.upsertCustomEvent === 'function') {
      return global.RC_CAL_DB.upsertCustomEvent(evObj);
    }
    var p = parseISO(evObj.date);
    var list = loadCustomEvents();
    var created = {
      id: evObj.id || ('CAL-USR-' + Date.now()),
      date: toISO(p.y, p.m, p.d),
      year: p.y,
      month: p.m + 1,
      day: p.d,
      semester: evObj.semester || getSemesterLabel(p.y, p.m).split(' • ')[0],
      source: evObj.source || 'Restu Pribadi',
      category: evObj.category || 'Lomba',
      program: evObj.title,
      title: String(evObj.title).trim(),
      detail: evObj.detail ? String(evObj.detail).trim() : '',
      deliverable: evObj.deliverable ? String(evObj.deliverable).trim() : '',
      urgency: Number(evObj.urgency) || 4,
      impact: Number(evObj.impact) || 4,
      tracks: Array.isArray(evObj.tracks) && evObj.tracks.length ? evObj.tracks : ['TRACK_1', 'TRACK_2', 'TRACK_3', 'TRACK_4'],
      isCritical: Number(evObj.urgency) >= 5,
      auditNote: evObj.auditNote || '',
      isCustom: true
    };
    list.push(created);
    saveCustomEvents(list);
    return created;
  }

  function deleteCustomEvent(id) {
    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.deleteCustomEvent === 'function') {
      global.RC_CAL_DB.deleteCustomEvent(id);
      return;
    }
    var list = loadCustomEvents().filter(function (e) { return e.id !== id; });
    saveCustomEvents(list);
  }

  function getAllCalendarEvents() {
    var base = Array.isArray(data().calendarEvents) ? data().calendarEvents : [];
    var custom = loadCustomEvents();
    var delMap = (global.RC_CAL_DB && typeof global.RC_CAL_DB.getDeletedEventMap === 'function')
      ? global.RC_CAL_DB.getDeletedEventMap()
      : {};
    if (custom.length === 0 && (!delMap || Object.keys(delMap).length === 0)) return base;
    var customIds = new Set();
    custom.forEach(function (ev) { if (ev && ev.id) customIds.add(ev.id); });
    var filteredBase = base.filter(function (ev) {
      return ev && ev.id && !customIds.has(ev.id) && !delMap[ev.id];
    });
    return filteredBase.concat(custom);
  }

  /* --------------------------------------------------------------------------
     Idempotent Component Style Injection (<style id="rc-style-calendar">)
     -------------------------------------------------------------------------- */
  function injectCalendarStyles() {
    if (typeof document === 'undefined' || !document.head) return;
    if (document.getElementById('rc-style-calendar')) return;

    /* Style block extracted to src/styles/mod_calendar.css (strict CSP style-src self) */
  }

  /* --------------------------------------------------------------------------
     Category Checkboxes, Source Matching & Filtering
     -------------------------------------------------------------------------- */
  function isCategoryVisible(categoryName) {
    var set = _calState.activeCategories;
    if (!(set instanceof Set)) return true;
    var cat = String(categoryName || '').trim();
    if (!cat) return true;
    if (cat === 'Rekrutmen' || cat === 'Skripsi') {
      return set.has('Rekrutmen') || set.has('Skripsi');
    }
    if (cat === 'Timebox' || cat === 'Timeboxing') {
      return set.has('Timebox');
    }
    var knownInMyCals = MY_CALENDARS.some(function (g) {
      return g.matchCategories.indexOf(cat) !== -1;
    });
    if (!knownInMyCals) return true;
    return set.has(cat);
  }

  function isMyCalGroupChecked(calDef) {
    var set = _calState.activeCategories;
    if (!(set instanceof Set)) return true;
    return calDef.stateKeys.some(function (k) { return set.has(k); });
  }

  function toggleMyCalGroup(calKey) {
    var def = MY_CALENDARS.filter(function (c) { return c.key === calKey; })[0];
    if (!def) return;
    if (!(_calState.activeCategories instanceof Set)) {
      _calState.activeCategories = new Set(['Lomba', 'Sertifikasi', 'Beasiswa', 'Organisasi', 'Magang', 'Rekrutmen', 'Skripsi', 'Kebugaran', 'Kuliah', 'Timebox']);
    }
    var checked = isMyCalGroupChecked(def);
    def.stateKeys.forEach(function (k) {
      if (checked) _calState.activeCategories.delete(k);
      else _calState.activeCategories.add(k);
    });
  }

  function matchesSourceFilter(srcText) {
    var f = _calState.sourceFilter || 'ALL';
    if (f === 'ALL') return true;
    var s = String(srcText || '');
    if (f === 'Restu Pribadi') return s.indexOf('Restu Pribadi') !== -1;
    if (f === 'Tim Insan Airlangga') return s.indexOf('Tim Insan Airlangga') !== -1;
    if (f === 'Sinergi') return s.indexOf('Sinergi') !== -1;
    return true;
  }

  function getFilteredCalendarEvents(storeState) {
    var events = getAllCalendarEvents();
    var track = (storeState && storeState.globalTrackFilter) || 'ALL';
    var catFilter = _calState.categoryFilter || 'ALL';
    var q = String(_calState.searchQuery || '').trim().toLowerCase();

    return events.filter(function (ev) {
      if (!ev || !ev.date) return false;
      if (!matchesTrack(ev.tracks, track)) return false;
      if (!isCategoryVisible(ev.category)) return false;
      if (!matchesSourceFilter(ev.source)) return false;
      if (catFilter !== 'ALL' && String(ev.category || '').toLowerCase() !== catFilter.toLowerCase()) {
        return false;
      }
      if (q) {
        var hay = [
          ev.title, ev.program, ev.detail, ev.deliverable,
          ev.source, ev.semester, ev.auditNote, ev.strategy, ev.category, ev.date
        ].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function getVisibleTimeboxBlocks(storeState, respectToggle) {
    var blocks = Array.isArray(storeState.timeboxBlocks) ? storeState.timeboxBlocks : [];
    if (respectToggle && _calState.activeCategories instanceof Set && !_calState.activeCategories.has('Timebox')) {
      return [];
    }
    return blocks;
  }

  function groupByDate(list) {
    var map = {};
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || !item.date) continue;
      if (!map[item.date]) map[item.date] = [];
      map[item.date].push(item);
    }
    return map;
  }

  function getBlocksForDate(storeState, iso) {
    var all = Array.isArray(storeState.timeboxBlocks) ? storeState.timeboxBlocks : [];
    return all.filter(function (b) { return b && b.date === iso; }).sort(function (a, b) {
      if (a.startMinute !== b.startMinute) return a.startMinute - b.startMinute;
      return String(a.id).localeCompare(String(b.id));
    });
  }

  function getResolvedInfo(iso, eventsOnDate) {
    if (RESOLVED_AUDIT_DATES[iso]) return RESOLVED_AUDIT_DATES[iso];
    if (eventsOnDate && eventsOnDate.length) {
      for (var i = 0; i < eventsOnDate.length; i++) {
        var note = String(eventsOnDate[i].auditNote || '');
        if (/DIGESER|RESOLUSI/i.test(note)) {
          return { conflictId: 'TAB-9', title: eventsOnDate[i].title, note: note };
        }
      }
    }
    return null;
  }

  /* --------------------------------------------------------------------------
     Slot Finding, Overlap Detection, Column Sweep & Weekly Org Guardrail
     -------------------------------------------------------------------------- */
  function findFirstFreeSlot(blocksOnDate, durationMin) {
    var dur = Number(durationMin) || 60;
    var candidates = [];
    var m;
    for (m = 540; m <= TIMEBOX_END_MIN - dur; m += 30) candidates.push(m);
    for (m = 360; m < 540; m += 30) {
      if (m + dur <= TIMEBOX_END_MIN) candidates.push(m);
    }
    for (m = 300; m < 360; m += 30) {
      if (m + dur <= TIMEBOX_END_MIN) candidates.push(m);
    }

    var list = Array.isArray(blocksOnDate) ? blocksOnDate : [];
    for (var i = 0; i < candidates.length; i++) {
      var start = candidates[i];
      var end = start + dur;
      var clash = false;
      for (var j = 0; j < list.length; j++) {
        var b = list[j];
        var bStart = Number(b.startMinute) || 0;
        var bEnd = bStart + (Number(b.durationMinutes || b.durationMin) || 60);
        if (Math.max(start, bStart) < Math.min(end, bEnd)) {
          clash = true;
          break;
        }
      }
      if (!clash) return start;
    }
    return 540;
  }

  function detectOverlaps(blocksOnDate) {
    var list = Array.isArray(blocksOnDate) ? blocksOnDate : [];
    var pairs = [];
    var conflictIds = {};
    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      var aStart = Number(a.startMinute) || 0;
      var aEnd = aStart + (Number(a.durationMinutes || a.durationMin) || 60);
      for (var j = i + 1; j < list.length; j++) {
        var b = list[j];
        var bStart = Number(b.startMinute) || 0;
        var bEnd = bStart + (Number(b.durationMinutes || b.durationMin) || 60);
        var oStart = Math.max(aStart, bStart);
        var oEnd = Math.min(aEnd, bEnd);
        if (oStart < oEnd) {
          pairs.push({ a: a, b: b, start: oStart, end: oEnd });
          conflictIds[a.id] = true;
          conflictIds[b.id] = true;
        }
      }
    }
    return { pairs: pairs, conflictIds: conflictIds };
  }

  function layoutTimeboxColumns(blocksOnDate) {
    var sorted = blocksOnDate.slice().sort(function (a, b) {
      if (a.startMinute !== b.startMinute) return a.startMinute - b.startMinute;
      var ad = Number(a.durationMinutes || a.durationMin) || 60;
      var bd = Number(b.durationMinutes || b.durationMin) || 60;
      return bd - ad;
    });

    var clusters = [];
    var curCluster = [];
    var clusterEnd = -1;

    sorted.forEach(function (blk) {
      var s = Number(blk.startMinute) || 0;
      var e = s + (Number(blk.durationMinutes || blk.durationMin) || 60);
      if (curCluster.length === 0 || s < clusterEnd) {
        curCluster.push(blk);
        if (e > clusterEnd) clusterEnd = e;
      } else {
        clusters.push(curCluster);
        curCluster = [blk];
        clusterEnd = e;
      }
    });
    if (curCluster.length > 0) clusters.push(curCluster);

    var layoutMap = {};
    clusters.forEach(function (cluster) {
      var colEnds = [];
      var assigned = [];
      cluster.forEach(function (blk) {
        var s = Number(blk.startMinute) || 0;
        var e = s + (Number(blk.durationMinutes || blk.durationMin) || 60);
        var colIdx = -1;
        for (var c = 0; c < colEnds.length; c++) {
          if (colEnds[c] <= s) {
            colIdx = c;
            colEnds[c] = e;
            break;
          }
        }
        if (colIdx === -1) {
          colIdx = colEnds.length;
          colEnds.push(e);
        }
        assigned.push({ blk: blk, col: colIdx });
      });
      var totalCols = Math.max(1, colEnds.length);
      assigned.forEach(function (entry) {
        layoutMap[entry.blk.id] = { col: entry.col, totalCols: totalCols };
      });
    });

    return layoutMap;
  }

  function computeWeeklyOrgStats(storeState, iso) {
    var weekDates = getWeekDates(iso || _calState.selectedDate);
    var blocks = Array.isArray(storeState.timeboxBlocks) ? storeState.timeboxBlocks : [];
    var orgMinutes = 0;
    var orgCount = 0;
    blocks.forEach(function (b) {
      if (!b || weekDates.indexOf(b.date) === -1) return;
      if (String(b.category || '').toLowerCase() === 'organisasi') {
        orgMinutes += (Number(b.durationMinutes || b.durationMin) || 60);
        orgCount++;
      }
    });
    var hours = Math.round((orgMinutes / 60) * 10) / 10;
    var capHours = 12;
    var pct = Math.min(100, Math.round((orgMinutes / WEEKLY_ORG_CAP_MIN) * 100));
    var overload = orgMinutes > WEEKLY_ORG_CAP_MIN;
    return {
      minutes: orgMinutes,
      hours: hours,
      capHours: capHours,
      pct: pct,
      count: orgCount,
      status: overload ? 'OVERLOAD' : 'AMAN',
      overload: overload,
      weekStart: weekDates[0],
      weekEnd: weekDates[6]
    };
  }

  function computeDailyBreakdown(dayBlocks) {
    var buckets = {
      Akademik: { label: 'Kuliah / Skripsi', minutes: 0, color: '#6E6E73' },
      Lomba: { label: 'Lomba', minutes: 0, color: '#FF9500' },
      Sertifikasi: { label: 'Sertifikasi', minutes: 0, color: '#007AFF' },
      Organisasi: { label: 'Organisasi', minutes: 0, color: '#AF52DE' },
      Kebugaran: { label: 'Kebugaran', minutes: 0, color: '#34C759' },
      Karier: { label: 'Beasiswa / Magang / Rekrutmen', minutes: 0, color: '#5856D6' }
    };
    var total = 0;
    dayBlocks.forEach(function (b) {
      var dur = Number(b.durationMinutes || b.durationMin) || 60;
      total += dur;
      var c = String(b.category || '').toLowerCase();
      if (c === 'kuliah' || c === 'skripsi') buckets.Akademik.minutes += dur;
      else if (c === 'lomba') buckets.Lomba.minutes += dur;
      else if (c === 'sertifikasi') buckets.Sertifikasi.minutes += dur;
      else if (c === 'organisasi') buckets.Organisasi.minutes += dur;
      else if (c === 'kebugaran') buckets.Kebugaran.minutes += dur;
      else buckets.Karier.minutes += dur;
    });
    var list = Object.keys(buckets).map(function (k) {
      var item = buckets[k];
      return {
        key: k,
        label: item.label,
        minutes: item.minutes,
        color: item.color,
        pct: total > 0 ? Math.round((item.minutes / total) * 100) : 0
      };
    }).filter(function (x) { return x.minutes > 0; });
    return { totalMinutes: total, segments: list };
  }

  /* --------------------------------------------------------------------------
     Career Backlog Aggregation (250+ Auto-Synced Milestones & Drills)
     -------------------------------------------------------------------------- */
  function buildBacklogItems(storeState) {
    var d = data();
    var track = (storeState && storeState.globalTrackFilter) || 'ALL';
    var srcFilter = _calState.backlogSource || 'ALL';
    var q = String(_calState.backlogSearch || _calState.searchQuery || '').trim().toLowerCase();
    var selYear = parseISO(_calState.selectedDate).y;
    var items = [];

    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.getBacklogTasks === 'function' && (srcFilter === 'ALL' || srcFilter === 'user_task')) {
      global.RC_CAL_DB.getBacklogTasks(false).forEach(function (ut) {
        items.push({
          id: ut.task_id,
          taskId: ut.task_id,
          isUserTask: true,
          taskStatus: ut.status || 'inbox',
          sourceType: 'user_task',
          sourceLabel: ut.status === 'scheduled' ? 'Terjadwal' : 'Tugas',
          title: ut.title,
          subtitle: (ut.estimated_minutes || 60) + 'm' + (ut.due_date ? ' · ' + formatDateShortID(ut.due_date) : ''),
          category: ut.category || 'Timebox',
          tracks: ['TRACK_1', 'TRACK_2', 'TRACK_3', 'TRACK_4'],
          durationMin: ut.estimated_minutes || 60,
          notes: '',
          priority: ut.status === 'scheduled' ? 180 : 999,
          linkedEventId: null
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'drills') {
      var coreDrills = [
        { id: 'DRILL-01', title: 'Modul Bloomberg BMC (90m)', category: 'Sertifikasi', durationMin: 90, subtitle: 'Terminal Bloomberg FEB UNAIR', notes: 'Target selesai 4 modul inti & BCER.', tracks: ['TRACK_4', 'TRACK_2'], priority: 98 },
        { id: 'DRILL-02', title: 'Latihan Power BI DAX (60m)', category: 'Sertifikasi', durationMin: 60, subtitle: 'Persiapan PL-300 Microsoft', notes: 'Latihan data modeling & DAX measures.', tracks: ['TRACK_1', 'TRACK_3', 'TRACK_4'], priority: 95 },
        { id: 'DRILL-03', title: 'Drill SKD TIU/TWK 110 Soal (100m)', category: 'Rekrutmen', durationMin: 100, subtitle: 'Target Skor >=460 CPNS', notes: 'Timed practice TWK, TIU, TKP.', tracks: ['TRACK_1'], priority: 96 },
        { id: 'DRILL-04', title: 'Riset Emiten KSPM (90m)', category: 'Organisasi', durationMin: 90, subtitle: 'Divisi Asset Mgmt BEI', notes: 'Valuasi DCF & Relative Valuation emiten LQ45.', tracks: ['TRACK_2', 'TRACK_4'], priority: 94 },
        { id: 'DRILL-05', title: 'Lari Kebugaran 12 Menit (45m)', category: 'Kebugaran', durationMin: 45, subtitle: 'Target >=2.400m Kesbug', notes: 'Stamina fisik tes Kemenkeu/BPK/OJK.', tracks: ['TRACK_1', 'TRACK_2'], priority: 92 }
      ];
      coreDrills.forEach(function (dr) {
        items.push({
          id: dr.id,
          sourceType: 'drills',
          sourceLabel: 'Fokus Inti',
          title: dr.title,
          subtitle: dr.subtitle,
          category: dr.category,
          tracks: dr.tracks,
          durationMin: dr.durationMin,
          notes: dr.notes,
          priority: dr.priority,
          linkedEventId: null
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'calendar') {
      getAllCalendarEvents().forEach(function (ev) {
        items.push({
          id: ev.id,
          sourceType: 'calendar',
          sourceLabel: 'Kalender',
          title: ev.title || ev.program,
          subtitle: formatDateShortID(ev.date) + (ev.semester ? ' · ' + ev.semester : ''),
          category: ev.category || 'Agenda',
          tracks: ev.tracks || [],
          date: ev.date,
          durationMin: (ev.category === 'Lomba' || ev.category === 'Rekrutmen') ? 90 : 60,
          notes: ev.deliverable || ev.detail || ev.auditNote || '',
          priority: (ev.year === selYear ? 35 : 0) + (ev.date === _calState.selectedDate ? 85 : 0) + (ev.isCritical ? 30 : 0) + ((ev.urgency || 3) + (ev.impact || 3)) * 5,
          linkedEventId: ev.id
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'competitions') {
      (d.competitions || []).forEach(function (c) {
        items.push({
          id: c.id,
          sourceType: 'competitions',
          sourceLabel: 'Lomba',
          title: c.name,
          subtitle: (c.targetSemester || '') + (c.scheduleWindow ? ' · ' + c.scheduleWindow : ''),
          category: 'Lomba',
          tracks: c.tracks || [],
          durationMin: 90,
          notes: c.detailsAndRubric || c.costAndBenefit || '',
          priority: Number(c.fitScore || c.impactScore || 80),
          linkedEventId: c.id
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'certifications') {
      (d.certifications || []).forEach(function (c) {
        items.push({
          id: c.id,
          sourceType: 'certifications',
          sourceLabel: 'Sertifikasi',
          title: c.name,
          subtitle: (c.studyHours ? c.studyHours + 'j · ' : '') + (c.targetSemester || ''),
          category: 'Sertifikasi',
          tracks: c.tracks || [],
          durationMin: 90,
          notes: c.syllabus || c.costScheme || '',
          priority: Number(c.priorityScore || c.impactScore || 80),
          linkedEventId: c.id
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'scholarships') {
      (d.scholarships || []).forEach(function (s) {
        items.push({
          id: s.id,
          sourceType: 'scholarships',
          sourceLabel: 'Beasiswa',
          title: s.name,
          subtitle: (s.priorityBadge || s.targetSemester || '') + (s.estimatedDates ? ' · ' + s.estimatedDates : ''),
          category: 'Beasiswa',
          tracks: s.tracks || [],
          durationMin: 60,
          notes: s.strategicNote || s.requirements || '',
          priority: Number(s.totalScore || s.impactScore || 80),
          linkedEventId: s.id
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'internships') {
      (d.internships || []).forEach(function (i) {
        items.push({
          id: i.id,
          sourceType: 'internships',
          sourceLabel: 'Magang',
          title: i.name,
          subtitle: (i.host || '') + (i.targetSemester ? ' · ' + i.targetSemester : ''),
          category: 'Magang',
          tracks: i.tracks || [],
          durationMin: 60,
          notes: i.eligibilityAndFit || i.benchmarkDates || '',
          priority: Number(i.impactScore || 75),
          linkedEventId: i.id
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'organizations') {
      (d.organizations || []).forEach(function (o) {
        items.push({
          id: o.id,
          sourceType: 'organizations',
          sourceLabel: 'Organisasi',
          title: o.name,
          subtitle: (o.currentStatus || '') + (o.weeklyHours ? ' · ' + o.weeklyHours + 'j/mgg' : ''),
          category: 'Organisasi',
          tracks: o.tracks || [],
          durationMin: 90,
          notes: o.featuredProker || o.targetRoleEscalation || '',
          priority: 74,
          linkedEventId: o.id
        });
      });
    }

    if (srcFilter === 'ALL' || srcFilter === 'recruitment') {
      (d.recruitmentInstitutions || []).forEach(function (r) {
        items.push({
          id: r.id,
          sourceType: 'recruitment',
          sourceLabel: 'Rekrutmen',
          title: r.name + (r.program ? ' · ' + r.program : ''),
          subtitle: (r.openingCycle || '') + (r.fitScore ? ' · Fit ' + r.fitScore : ''),
          category: 'Rekrutmen',
          tracks: r.track ? [r.track] : [],
          durationMin: 90,
          notes: r.stagesSummary || r.interviewTraps || '',
          priority: Number(r.fitScore || 78),
          linkedEventId: r.id
        });
      });
    }

    return items.filter(function (it) {
      if (!matchesTrack(it.tracks, track)) return false;
      if (q) {
        var text = (it.title + ' ' + it.subtitle + ' ' + it.category + ' ' + it.notes + ' ' + it.sourceLabel).toLowerCase();
        if (text.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return b.priority - a.priority;
    });
  }

  /* --------------------------------------------------------------------------
     Auto-Scheduler (.xlsx) Batch Storage, Universal Move & Timebox Bridge
     -------------------------------------------------------------------------- */
  function loadXlsxBatches() {
    try {
      if (global.localStorage) {
        var raw = global.localStorage.getItem(XLSX_BATCHES_KEY);
        var v = raw ? (global.RC_SAFE_JSON ? global.RC_SAFE_JSON.safeJsonParse(raw, []) : JSON.parse(raw)) : [];
        return Array.isArray(v) ? v : [];
      }
    } catch (_) {}
    return [];
  }

  function saveXlsxBatches(list) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(XLSX_BATCHES_KEY, JSON.stringify(Array.isArray(list) ? list : []));
      }
    } catch (err) {
      if (err && err.name === 'QuotaExceededError') {
        toast('Penyimpanan lokal penuh. Hapus batch lama di menu Kelola Batch.', 'warning');
      }
    }
  }

  function emitCalendarMutated(detail) {
    try {
      if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        global.dispatchEvent(new CustomEvent('rc:calendar-mutated', { detail: detail || { at: Date.now() } }));
      }
    } catch (_) {}
  }

  function clampDuration30(mins) {
    var n = Math.max(30, Math.min(480, Math.round((Number(mins) || 60) / 30) * 30));
    return n;
  }

  function shiftIsoDate(iso, deltaDays) {
    var p = parseISO(iso);
    var dt = new Date(Date.UTC(p.y, p.m, p.d + deltaDays));
    return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
  }

  function flashDroppedId(id) {
    _justDroppedId = id;
    setTimeout(function () {
      if (_justDroppedId === id) _justDroppedId = null;
    }, 700);
  }

  function recomputeXlsxSelections(preserveManual) {
    var rows = _xlsxModalDraft.rows || [];
    var sel = preserveManual ? Object.assign({}, _xlsxModalDraft.selectedIds) : {};
    rows.forEach(function (r) {
      if (r.status === 'ERROR') {
        sel[r.uid] = false;
      } else if (r.status === 'EXAMPLE') {
        sel[r.uid] = !_xlsxModalDraft.skipExamples;
      } else if (r.status === 'DUPLICATE') {
        sel[r.uid] = !_xlsxModalDraft.skipDuplicates;
      } else if (!preserveManual || sel[r.uid] === undefined) {
        sel[r.uid] = true;
      }
    });
    _xlsxModalDraft.selectedIds = sel;
  }

  function commitAutoXlsxBatch(selectedRows, fileName, storeArg) {
    var rows = Array.isArray(selectedRows) ? selectedRows : [];
    if (rows.length === 0) {
      toast('Pilih minimal 1 baris agenda valid untuk ditambahkan.', 'warning');
      return null;
    }

    var s = storeRef(storeArg || _lastRenderedStore);
    var nowIso = new Date().toISOString();
    var batchId = 'XLSX-' + nowIso.replace(/[-:T.Z]/g, '').slice(0, 14);
    var shortId = batchId.slice(-6) + '-' + Math.random().toString(36).slice(2, 5).toUpperCase();

    var customList = loadCustomEvents();
    var calDb = global.RC_CAL_DB || null;
    var eventIds = [];
    var timeboxIds = [];
    var datesSeen = [];
    var newCustomToSync = [];

    rows.forEach(function (row) {
      if (!row || !row.date || !row.title || row.status === 'ERROR') return;
      var p = parseISO(row.date);
      var cleanDate = toISO(p.y, p.m, p.d);
      datesSeen.push(cleanDate);

      if (row.kind === 'event' || row.kind === 'both') {
        var evId = 'CAL-XLSX-' + shortId + '-' + row.rowNum;
        var evObj = {
          id: evId,
          event_id: evId,
          date: cleanDate,
          event_date: cleanDate,
          year: p.y,
          month: p.m + 1,
          day: p.d,
          semester: getSemesterLabel(p.y, p.m).split(' • ')[0],
          source: row.source || 'Restu Pribadi',
          category: row.category || 'Lomba',
          program: row.title,
          title: row.title,
          startTime: row.startTime || '',
          start_minute: row.startMinute !== null && row.startMinute !== undefined ? row.startMinute : null,
          is_all_day: row.startTime ? 0 : 1,
          durationMinutes: Number(row.duration) || 60,
          duration_minutes: Number(row.duration) || 60,
          detail: row.detail || '',
          description: row.detail || '',
          deliverable: row.deliverable || '',
          urgency: Number(row.priority) || 4,
          impact: Number(row.priority) || 4,
          tracks: ['TRACK_1', 'TRACK_2', 'TRACK_3', 'TRACK_4'],
          isCritical: (Number(row.priority) || 4) >= 5,
          auditNote: '',
          isCustom: true,
          movable: true,
          origin: 'auto-xlsx',
          origin_type: 'auto-xlsx',
          batchId: batchId,
          updatedAt: Date.now(),
          createdAt: nowIso
        };
        customList.push(evObj);
        newCustomToSync.push(evObj);
        eventIds.push(evId);
      }

      if ((row.kind === 'timebox' || row.kind === 'both') && s && typeof s.addTimeboxBlock === 'function') {
        var tbId = 'TB-XLSX-' + shortId + '-' + row.rowNum;
        var tbNotes = [row.detail, row.deliverable ? ('Target Output: ' + row.deliverable) : ''].filter(Boolean).join('\n');
        var createdTb = s.addTimeboxBlock({
          id: tbId,
          date: cleanDate,
          startMinute: row.startMinute !== null && row.startMinute !== undefined ? row.startMinute : 540,
          durationMinutes: clampDuration30(row.duration || 60),
          title: row.title,
          category: row.category || 'Timebox',
          source: row.source || 'Restu Pribadi',
          notes: tbNotes,
          deliverable: row.deliverable || '',
          priority: Number(row.priority) || 4,
          completed: false,
          origin: 'auto-xlsx',
          batchId: batchId,
          updatedAt: Date.now()
        });
        if (createdTb && calDb && typeof calDb.onTimeboxAdded === 'function') {
          calDb.onTimeboxAdded(createdTb);
        }
        timeboxIds.push(tbId);
      }
    });

    if (newCustomToSync.length > 0) {
      saveCustomEvents(customList);
      if (calDb && typeof calDb.upsertCustomEvent === 'function') {
        newCustomToSync.forEach(function (evItem) {
          calDb.upsertCustomEvent(evItem);
        });
      }
    }

    datesSeen.sort();
    var batches = loadXlsxBatches();
    batches.unshift({
      batchId: batchId,
      fileName: fileName || 'Template_Agenda.xlsx',
      importedAt: nowIso,
      eventIds: eventIds,
      timeboxIds: timeboxIds,
      firstDate: datesSeen[0] || _calState.selectedDate,
      lastDate: datesSeen[datesSeen.length - 1] || _calState.selectedDate
    });
    saveXlsxBatches(batches);

    emitCalendarMutated({ action: 'batch_commit', batchId: batchId, count: eventIds.length + timeboxIds.length, updatedAt: Date.now() });

    if (datesSeen[0]) {
      var fp = parseISO(datesSeen[0]);
      if (fp.y !== _calState.year || fp.m !== _calState.month) {
        setSelectedDate(datesSeen[0]);
      } else {
        setSelectedDate(datesSeen[0]);
      }
    }

    if (ui().renderSidebar) ui().renderSidebar();
    if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);

    toast(
      'Otomatisasi berhasil: ' + eventIds.length + ' Agenda & ' + timeboxIds.length + ' Blok Timebox ditambahkan. Seret agenda di kalender untuk memindahkan tanggal atau jam.',
      'success'
    );
    return { batchId: batchId, eventCount: eventIds.length, timeboxCount: timeboxIds.length, firstDate: datesSeen[0] };
  }

  function deleteAutoXlsxBatch(batchId, storeArg) {
    if (!batchId) return 0;
    var s = storeRef(storeArg || _lastRenderedStore);
    var calDb = global.RC_CAL_DB || null;

    var curEvents = loadCustomEvents();
    var removedEvIds = [];
    var keptEvents = curEvents.filter(function (ev) {
      if (ev && ev.batchId === batchId) {
        removedEvIds.push(ev.id);
        return false;
      }
      return true;
    });
    saveCustomEvents(keptEvents);
    if (calDb && typeof calDb.deleteCustomEvent === 'function') {
      removedEvIds.forEach(function (eid) { calDb.deleteCustomEvent(eid); });
    }

    var removedTbCount = 0;
    var stNow = getStoreState(s);
    var tbToRemove = (stNow.timeboxBlocks || []).filter(function (b) { return b && b.batchId === batchId; });
    if (s && typeof s.deleteTimeboxBlock === 'function') {
      tbToRemove.forEach(function (b) {
        s.deleteTimeboxBlock(b.id);
        if (calDb && typeof calDb.onTimeboxDeleted === 'function') calDb.onTimeboxDeleted(b.id);
        removedTbCount++;
      });
    }

    var nextBatches = loadXlsxBatches().filter(function (bt) { return bt && bt.batchId !== batchId; });
    saveXlsxBatches(nextBatches);

    emitCalendarMutated({ action: 'batch_delete', batchId: batchId, count: removedEvIds.length + removedTbCount, updatedAt: Date.now() });
    if (ui().renderSidebar) ui().renderSidebar();
    if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);
    toast('Batch dihapus (' + removedEvIds.length + ' Agenda, ' + removedTbCount + ' Timebox)', 'info');
    return removedEvIds.length + removedTbCount;
  }

  function moveCustomEventWithUndo(evId, targetDate, targetTimeOpt) {
    if (!evId || !targetDate) return null;
    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.isValidIsoDate === 'function' && !global.RC_CAL_DB.isValidIsoDate(String(targetDate).slice(0, 10))) {
      toast('Tanggal tidak valid (cek kalender kabisat YYYY-MM-DD)', 'warning');
      return null;
    }
    var list = loadCustomEvents();
    var prevSnap = null;
    var updatedEv = null;
    var wasSeedOnly = false;
    var p = parseISO(targetDate);
    var cleanIso = toISO(p.y, p.m, p.d);

    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === evId) {
        prevSnap = Object.assign({}, list[i]);
        updatedEv = list[i];
        break;
      }
    }
    if (!updatedEv) {
      var seedMatch = (Array.isArray(data().calendarEvents) ? data().calendarEvents : []).filter(function (e) {
        return e && e.id === evId;
      })[0];
      if (!seedMatch) return null;
      wasSeedOnly = true;
      prevSnap = Object.assign({}, seedMatch);
      updatedEv = Object.assign({}, seedMatch, { isCustom: true, movable: true });
      list.push(updatedEv);
    }

    updatedEv.date = cleanIso;
    updatedEv.event_date = cleanIso;
    updatedEv.year = p.y;
    updatedEv.month = p.m + 1;
    updatedEv.day = p.d;
    updatedEv.semester = getSemesterLabel(p.y, p.m).split(' • ')[0];
    if (targetTimeOpt !== undefined) {
      var cleanHm = String(targetTimeOpt || '').trim();
      if (/^\d{1,2}:\d{2}$/.test(cleanHm)) {
        updatedEv.startTime = cleanHm.length === 4 ? ('0' + cleanHm) : cleanHm;
        updatedEv.start_minute = hhmmToMinutes(updatedEv.startTime);
        updatedEv.is_all_day = 0;
      } else if (cleanHm === '') {
        updatedEv.startTime = '';
        updatedEv.start_minute = null;
        updatedEv.is_all_day = 1;
      }
    }
    updatedEv.updatedAt = Date.now();

    saveCustomEvents(list);
    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.upsertCustomEvent === 'function') {
      global.RC_CAL_DB.upsertCustomEvent(updatedEv);
    }
    flashDroppedId(evId);
    setSelectedDate(cleanIso);
    emitCalendarMutated({ action: 'move_event', id: evId, date: cleanIso, updatedAt: Date.now() });
    if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);

    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.showUndoToast === 'function' && prevSnap) {
      global.RC_CAL_DB.showUndoToast('Agenda dipindah ke ' + formatDateShortID(cleanIso), function () {
        var curL = loadCustomEvents().map(function (x) { return x && x.id === evId ? prevSnap : x; });
        saveCustomEvents(curL);
        if (global.RC_CAL_DB && typeof global.RC_CAL_DB.upsertCustomEvent === 'function') {
          global.RC_CAL_DB.upsertCustomEvent(prevSnap);
        }
        setSelectedDate(prevSnap.date);
        emitCalendarMutated({ action: 'undo_move_event', id: evId, date: prevSnap.date, updatedAt: Date.now() });
        if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);
        toast('Pemindahan agenda dibatalkan', 'info');
      });
    } else {
      toast('Agenda dipindah ke ' + formatDateShortID(cleanIso));
    }
    return updatedEv;
  }

  function convertEventToTimebox(evId, storeArg) {
    var s = storeRef(storeArg || _lastRenderedStore);
    if (!s || typeof s.addTimeboxBlock !== 'function') return null;
    var evObj = getAllCalendarEvents().filter(function (e) { return e && e.id === evId; })[0];
    if (!evObj) return null;
    var dayBlocks = getBlocksForDate(getStoreState(s), evObj.date);
    var dur = clampDuration30(evObj.durationMinutes || evObj.duration_minutes || 60);
    var startM = (evObj.startTime && /^\d{1,2}:\d{2}/.test(evObj.startTime))
      ? hhmmToMinutes(evObj.startTime)
      : (evObj.start_minute != null ? Number(evObj.start_minute) : findFirstFreeSlot(dayBlocks, dur));

    var created = s.addTimeboxBlock({
      date: evObj.date,
      startMinute: startM,
      durationMinutes: dur,
      title: evObj.title,
      category: evObj.category || 'Timebox',
      source: evObj.source || 'Restu Pribadi',
      notes: [evObj.detail, evObj.deliverable ? ('Target Output: ' + evObj.deliverable) : ''].filter(Boolean).join('\n'),
      linkedEventId: evObj.id,
      batchId: evObj.batchId || '',
      origin: evObj.origin || 'converted',
      completed: false,
      updatedAt: Date.now()
    });
    if (created && global.RC_CAL_DB && typeof global.RC_CAL_DB.onTimeboxAdded === 'function') {
      global.RC_CAL_DB.onTimeboxAdded(created);
    }
    setSelectedDate(evObj.date);
    _calState.mode = 'timebox';
    emitCalendarMutated({ action: 'convert_to_timebox', id: created ? created.id : '', updatedAt: Date.now() });
    if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);
    toast('Blok Timebox dibuat pada ' + minutesToHHMM(startM) + ' (' + formatDateShortID(evObj.date) + ')');
    return created;
  }

  function deleteCustomEventWithUndo(evId) {
    if (!evId) return;
    var existing = loadCustomEvents().filter(function (e) { return e && e.id === evId; })[0];
    if (!existing) {
      existing = (Array.isArray(data().calendarEvents) ? data().calendarEvents : []).filter(function (e) { return e && e.id === evId; })[0];
    }
    if (!existing) return;
    deleteCustomEvent(evId);
    emitCalendarMutated({ action: 'delete_event', id: evId, updatedAt: Date.now() });
    if (ui().renderSidebar) ui().renderSidebar();
    if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);

    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.showUndoToast === 'function') {
      global.RC_CAL_DB.showUndoToast('Agenda "' + existing.title + '" dihapus', function () {
        addCustomEvent(existing);
        emitCalendarMutated({ action: 'undo_delete_event', id: evId, updatedAt: Date.now() });
        if (ui().renderSidebar) ui().renderSidebar();
        if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);
        toast('Agenda dipulihkan', 'info');
      });
    } else {
      toast('Agenda dihapus', 'info');
    }
  }

  /* --------------------------------------------------------------------------
     Timestamp-Anchored Pomodoro Timer (iOS Safari Background Safe)
     -------------------------------------------------------------------------- */
  function getActiveFocusBlock(dayBlocks) {
    if (!dayBlocks || dayBlocks.length === 0) return null;
    if (_pomo.blockId) {
      var found = dayBlocks.filter(function (b) { return b.id === _pomo.blockId; })[0];
      if (found) return found;
    }
    var firstUndone = dayBlocks.filter(function (b) { return !b.completed; })[0];
    return firstUndone || dayBlocks[0];
  }

  function resolvePresetSeconds(preset, activeBlock) {
    if (preset === '50') return 50 * 60;
    if (preset === 'block' && activeBlock) {
      var dur = Number(activeBlock.durationMinutes || activeBlock.durationMin) || 60;
      return Math.max(60, dur * 60);
    }
    return 25 * 60;
  }

  function updatePomodoroDOM() {
    if (typeof document === 'undefined') return;
    var rem = getPomoRemainingSec();
    var root = _lastRenderedRoot;
    var scopes = [];
    if (root) scopes.push(root);
    var modalHost = document.getElementById('rc-cal-modal-host');
    if (modalHost) scopes.push(modalHost);

    scopes.forEach(function (sc) {
      var clockEl = sc.querySelector('#rc-pomo-clock');
      var ringEl = sc.querySelector('#rc-pomo-ring-fg');
      var toggleBtn = sc.querySelector('#rc-pomo-toggle-btn');
      var subEl = sc.querySelector('#rc-pomo-status');
      if (clockEl) clockEl.textContent = formatMMSS(rem);
      if (ringEl) {
        var r = 49;
        var circ = 2 * Math.PI * r;
        var ratio = _pomo.totalSec > 0 ? (rem / _pomo.totalSec) : 0;
        ringEl.style.strokeDasharray = circ.toFixed(2);
        ringEl.style.strokeDashoffset = (circ * (1 - ratio)).toFixed(2);
      }
      if (toggleBtn) {
        toggleBtn.textContent = _pomo.running ? '⏸ Pause' : (rem < _pomo.totalSec && rem > 0 ? '▶ Lanjut Fokus' : '▶ Mulai Fokus');
      }
      if (subEl) {
        subEl.textContent = _pomo.running ? 'Fokus aktif berjalan…' : (rem === 0 ? 'Sesi tuntas!' : 'Siap mulai fokus');
      }
    });
  }

  function completeFocusSession() {
    var actualElapsed = _pomo.totalSec;
    if (_pomo.intervalId) { clearInterval(_pomo.intervalId); _pomo.intervalId = null; }
    _pomo.running = false;
    _pomo.pausedElapsedSec = _pomo.totalSec;
    _pomo.remainingSec = 0;
    persistPomoState('completed', true);

    var s = storeRef(_lastRenderedStore);
    if (_pomo.blockId && s && typeof s.getState === 'function' && typeof s.updateTimeboxBlock === 'function') {
      var blk = (s.getState().timeboxBlocks || []).filter(function (b) { return b.id === _pomo.blockId; })[0];
      if (blk) {
        var nextSec = (Number(blk.focusSecondsLogged) || 0) + actualElapsed;
        s.updateTimeboxBlock(blk.id, { focusSecondsLogged: nextSec, updatedAt: Date.now() });
      }
    }
    updatePomodoroDOM();
    toast('Sesi Fokus Pomodoro selesai!', 'info');
  }

  function checkPomoCompletionAndRender() {
    if (!_pomo.running) {
      updatePomodoroDOM();
      return;
    }
    var rem = getPomoRemainingSec();
    if (rem <= 0) {
      completeFocusSession();
    } else {
      updatePomodoroDOM();
    }
  }

  function stopFocusTimer() {
    if (_pomo.intervalId) {
      clearInterval(_pomo.intervalId);
      _pomo.intervalId = null;
    }
    if (_pomo.running && _pomo.startedAt) {
      _pomo.pausedElapsedSec = Math.min(_pomo.totalSec, (_pomo.pausedElapsedSec || 0) + Math.max(0, Math.floor((Date.now() - _pomo.startedAt) / 1000)));
      _pomo.startedAt = null;
    }
    _pomo.running = false;
    _pomo.remainingSec = getPomoRemainingSec();
    persistPomoState('paused', true);
    updatePomodoroDOM();
  }

  function startFocusTimer(blockObj) {
    if (blockObj && blockObj.id) {
      var changed = _pomo.blockId !== blockObj.id;
      _pomo.blockId = blockObj.id;
      if (changed && !_pomo.running) {
        var secs = resolvePresetSeconds(_pomo.preset, blockObj);
        _pomo.totalSec = secs;
        _pomo.pausedElapsedSec = 0;
        _pomo.remainingSec = secs;
      }
    }
    if (getPomoRemainingSec() <= 0) {
      _pomo.pausedElapsedSec = 0;
      _pomo.remainingSec = _pomo.totalSec;
    }
    if (!_pomo.sessionId || _pomo.pausedElapsedSec === 0) {
      _pomo.sessionId = 'POMO-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5);
    }
    _pomo.sessionDate = _calState.selectedDate;
    _pomo.startedAt = Date.now();
    _pomo.running = true;
    persistPomoState('running', true);

    if (_pomo.intervalId) clearInterval(_pomo.intervalId);
    _pomo.intervalId = setInterval(checkPomoCompletionAndRender, 1000);
    updatePomodoroDOM();
  }

  function pauseFocusTimer() {
    stopFocusTimer();
  }

  function resetFocusTimer(activeBlock) {
    if (_pomo.intervalId) { clearInterval(_pomo.intervalId); _pomo.intervalId = null; }
    _pomo.running = false;
    _pomo.startedAt = null;
    _pomo.pausedElapsedSec = 0;
    var secs = resolvePresetSeconds(_pomo.preset, activeBlock);
    _pomo.totalSec = secs;
    _pomo.remainingSec = secs;
    _pomo.sessionId = null;
    persistPomoState('aborted', false);
    updatePomodoroDOM();
  }

  /* --------------------------------------------------------------------------
     Top Sticky Apple Bar & Subbar
     -------------------------------------------------------------------------- */
  function getPeriodLabelHtml() {
    if (_calState.mode === 'year') {
      return '<strong>' + _calState.year + '</strong> <span class="rc-yr-muted">Overview</span>';
    }
    if (_calState.mode === 'month') {
      return '<strong>' + MONTHS_FULL[_calState.month] + '</strong> <span class="rc-yr-muted">' + _calState.year + '</span>';
    }
    if (_calState.mode === 'week') {
      var wk = getWeekDates(_calState.selectedDate);
      var p0 = parseISO(wk[0]);
      var p6 = parseISO(wk[6]);
      if (p0.y === p6.y && p0.m === p6.m) {
        return '<strong>' + p0.d + '–' + p6.d + ' ' + MONTHS_SHORT[p0.m] + '</strong> <span class="rc-yr-muted">' + p0.y + '</span>';
      }
      if (p0.y === p6.y) {
        return '<strong>' + p0.d + ' ' + MONTHS_SHORT[p0.m] + '–' + p6.d + ' ' + MONTHS_SHORT[p6.m] + '</strong> <span class="rc-yr-muted">' + p0.y + '</span>';
      }
      return '<strong>' + formatDateShortID(wk[0]) + '</strong> <span class="rc-yr-muted">– ' + formatDateShortID(wk[6]) + '</span>';
    }
    var p = parseISO(_calState.selectedDate);
    return '<strong>' + p.d + ' ' + MONTHS_FULL[p.m] + '</strong> <span class="rc-yr-muted">' + p.y + '</span>';
  }

  function renderTopBar(storeState, filteredEvents) {
    var ic = icons();
    var p = parseISO(_calState.selectedDate);
    var semLabel = getSemesterLabel(p.y, p.m);
    var modes = [
      { key: 'year', label: 'Year' },
      { key: 'month', label: 'Month' },
      { key: 'week', label: 'Week' },
      { key: 'day', label: 'Day' },
      { key: 'timebox', label: 'Timebox', icon: ic.clock || '' }
    ];

    var yearPillsHtml = YEARS.map(function (yr) {
      var active = _calState.year === yr;
      return '<button type="button" class="rc-cal-year-pill' + (active ? ' active' : '') + '" data-cal-year="' + yr + '">' + yr + '</button>';
    }).join('');

    var modeSegHtml = [
      '<div class="rc-segmented" id="rc-cal-mode-seg" role="tablist" aria-label="Mode Tampilan Kalender">',
      '  <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      modes.map(function (m) {
        var isAct = _calState.mode === m.key;
        var icoHtml = m.icon ? '<span class="rc-cal-tb-clock-ico">' + m.icon + '</span>' : '';
        return '<button type="button" role="tab" class="rc-segmented-btn' + (isAct ? ' active' : '') + '" data-cal-mode="' + m.key + '" aria-selected="' + (isAct ? 'true' : 'false') + '">' + icoHtml + '<span>' + esc(m.label) + '</span></button>';
      }).join(''),
      '</div>'
    ].join('');

    return [
      '<header class="rc-cal-topbar">',
      '  <div class="rc-cal-bar-left">',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon rc-cal-desktop-sidebar-btn" id="rc-cal-sidebar-toggle-btn" title="Tampilkan / Sembunyikan Sidebar Kalender" aria-label="Toggle Mini Sidebar">' + (ic.sidebarToggle || '☰') + '</button>',
      '    <button type="button" class="rc-cal-today-btn" id="rc-cal-today-btn" title="Lompat ke tanggal aktif">Today</button>',
      '    <div class="rc-cal-nav-pair">',
      '      <button type="button" id="rc-cal-prev-btn" aria-label="Periode Sebelumnya">' + (ic.chevronLeft || '&lsaquo;') + '</button>',
      '      <button type="button" id="rc-cal-next-btn" aria-label="Periode Berikutnya">' + (ic.chevronRight || '&rsaquo;') + '</button>',
      '    </div>',
      '    <div class="rc-cal-title-wrap">',
      '      <div class="rc-cal-period-title" id="rc-cal-period-label">' + getPeriodLabelHtml() + '</div>',
      '      <span class="rc-cal-sem-pill">' + esc(semLabel) + '</span>',
      '    </div>',
      '    <div class="rc-cal-year-pills" role="group" aria-label="Lompat Tahun">' + yearPillsHtml + '</div>',
      '  </div>',
      '  <div class="rc-cal-bar-center">',
      modeSegHtml,
      '  </div>',
      '  <div class="rc-cal-bar-right">',
      '    <button type="button" class="rc-cal-add-btn" id="rc-cal-add-btn" title="Tambah Agenda atau Blok Timebox" aria-label="Tambah Agenda atau Timebox">' + (ic.plus || '+') + '</button>',
      '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-cal-auto-xlsx-btn" title="Add Calendar Automatic via Template Excel (.xlsx)">' + (ic.spreadsheet || '') + '<span class="rc-cal-auto-lbl-desk">Add Calendar Auto</span><span class="rc-cal-auto-lbl-mob">Auto .xlsx</span></button>',
      '  </div>',
      '</header>',
      '<div class="rc-cal-subbar">',
      '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm rc-cal-mobile-cals-btn" id="rc-cal-mobile-cals-btn">' + (ic.calendar || '') + '<span>Kalender</span></button>',
      '  <div class="apple-search-wrap" style="min-width:0;max-width:420px;flex:1;">',
      '    <span class="rc-search-icon">' + (ic.search || '') + '</span>',
      '    <input type="text" id="rc-cal-search-input" class="apple-input" style="min-height:32px;font-size:12.5px;" placeholder="Cari agenda karier &amp; jadwal otomatis..." value="' + esc(_calState.searchQuery) + '" />',
      (_calState.searchQuery ? '<button type="button" class="rc-search-clear" id="rc-cal-search-clear" aria-label="Hapus pencarian">&times;</button>' : ''),
      '  </div>',
      '</div>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     Left Mini-Sidebar (Mini Month + My Calendars + Source + Zero-Conflict Card)
     -------------------------------------------------------------------------- */
  function renderMiniSidebarContent(allEvents, filteredEvents, storeState) {
    var ic = icons();
    var mY = _calState.miniYear;
    var mM = _calState.miniMonth;
    var dim = daysInMonth(mY, mM);
    var firstWd = weekdayMonFirst(mY, mM, 1);
    var totalCells = Math.ceil((firstWd + dim) / 7) * 7;

    var anchorToday = getAnchorTodayISO();
    var realToday = realTodayISO();
    var evByDate = groupByDate(filteredEvents);
    var tbByDate = groupByDate(getVisibleTimeboxBlocks(storeState, true));

    var miniCells = WEEKDAYS_MINI.map(function (w) {
      return '<div class="rc-mini-wk">' + w + '</div>';
    });

    for (var i = 0; i < totalCells; i++) {
      var offset = i - firstWd + 1;
      var iso = toISO(mY, mM, offset);
      var p = parseISO(iso);
      var isOther = p.y !== mY || p.m !== mM;
      var isToday = iso === anchorToday;
      var isRealToday = iso === realToday && anchorToday !== realToday;
      var isSel = iso === _calState.selectedDate;
      var evs = evByDate[iso] || [];
      var tbs = tbByDate[iso] || [];
      var dotColor = evs.length > 0 ? catMeta(evs[0].category).color : (tbs.length > 0 ? '#248A3D' : '');

      miniCells.push(
        '<button type="button" class="rc-mini-cell' + (isOther ? ' is-other' : '') + (isToday ? ' is-today' : '') + (isRealToday ? ' is-real-today' : '') + (isSel ? ' is-selected' : '') + '" data-mini-day="' + iso + '" title="' + esc(iso) + '">' +
        '<span>' + p.d + '</span>' +
        (dotColor ? '<span class="rc-mini-dot" style="background:' + dotColor + ';"></span>' : '') +
        '</button>'
      );
    }

    var calCounts = {};
    allEvents.forEach(function (ev) {
      if (!matchesTrack(ev.tracks, storeState.globalTrackFilter)) return;
      if (!matchesSourceFilter(ev.source)) return;
      var key = (ev.category === 'Rekrutmen' || ev.category === 'Skripsi') ? 'Rekrutmen' : ev.category;
      calCounts[key] = (calCounts[key] || 0) + 1;
    });
    calCounts.Timebox = (storeState.timeboxBlocks || []).length;

    var myCalsHtml = MY_CALENDARS.map(function (cal) {
      var checked = isMyCalGroupChecked(cal);
      var cnt = calCounts[cal.key] || 0;
      return (
        '<button type="button" class="rc-mycal-item' + (checked ? '' : ' is-off') + '" data-mycal-toggle="' + esc(cal.key) + '" aria-pressed="' + (checked ? 'true' : 'false') + '">' +
        '  <span class="rc-mycal-left">' +
        '    <span class="rc-mycal-box' + (checked ? '' : ' is-off') + '" style="--mc-color:' + cal.color + ';">' + (checked ? (ic.check || '✓') : '') + '</span>' +
        '    <span class="rc-mycal-name">' + esc(cal.label) + '</span>' +
        '  </span>' +
        '  <span class="rc-mycal-count">' + cnt + '</span>' +
        '</button>'
      );
    }).join('');

    var srcHtml = SOURCE_FILTERS.map(function (sf) {
      var act = _calState.sourceFilter === sf.key;
      return '<button type="button" class="rc-src-pill' + (act ? ' active' : '') + '" data-cal-source="' + esc(sf.key) + '">' + esc(sf.label) + '</button>';
    }).join('');

    var auditInfo = data().auditLog || data().conflictAudit || { duplicateCount: 0, dailyConflictCount: 0, totalResolutions: 21 };

    return [
      '<div>',
      '  <div class="rc-mini-nav-head">',
      '    <strong style="font-size:13px;" class="tabular-nums">' + MONTHS_FULL[mM] + ' ' + mY + '</strong>',
      '    <div style="display:inline-flex;gap:2px;">',
      '      <button type="button" class="rc-mini-nav-btn" id="rc-mini-prev-btn" aria-label="Bulan Mini Sebelumnya">' + (ic.chevronLeft || '&lsaquo;') + '</button>',
      '      <button type="button" class="rc-mini-nav-btn" id="rc-mini-next-btn" aria-label="Bulan Mini Berikutnya">' + (ic.chevronRight || '&rsaquo;') + '</button>',
      '    </div>',
      '  </div>',
      '  <div class="rc-mini-grid">' + miniCells.join('') + '</div>',
      '  <button type="button" class="rc-anchor-toggle" id="rc-anchor-mode-btn" title="Ganti titik Today antara Kickoff 2027 dan Tanggal Sistem">',
      '    <span>Anchor Today</span>',
      '    <span style="color:var(--apple-red);">' + (_calState.anchorMode === 'realtime' ? 'Sistem (' + formatDateShortID(realToday) + ')' : '6 Jan 2027') + '</span>',
      '  </button>',
      '</div>',
      '<div>',
      '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">',
      '    <span class="type-caption-2" style="color:var(--label-secondary);">My Calendars</span>',
      '    <button type="button" id="rc-mycal-reset-btn" style="font-size:10.5px;font-weight:600;color:var(--apple-blue);cursor:pointer;">Semua</button>',
      '  </div>',
      '  <div class="rc-mycal-list">' + myCalsHtml + '</div>',
      '</div>',
      '<div>',
      '  <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:6px;">Sumber Agenda</div>',
      '  <div class="rc-src-pills">' + srcHtml + '</div>',
      '</div>',
      '<button type="button" class="rc-audit-badge-card" id="rc-sidebar-audit-btn">',
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
      '    <span style="font-size:11.5px;font-weight:700;color:var(--accent-primary);">✓ Audit Tab 9</span>',
      '    <span class="apple-pill pill-green tabular-nums" style="padding:0 6px;font-size:10px;">' + (auditInfo.totalResolutions || 21) + ' Log</span>',
      '  </div>',
      '  <div style="font-size:11px;font-weight:500;color:var(--label-secondary);" class="tabular-nums">' + (auditInfo.duplicateCount || 0) + ' Duplikasi • ' + (auditInfo.dailyConflictCount || 0) + ' Bentrok</div>',
      '</button>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     Mode 1: Year View (4x3 12 Mini-Months + Heat-Dot Encoding)
     -------------------------------------------------------------------------- */
  function renderYearMode(filteredEvents, storeState) {
    var byDate = groupByDate(filteredEvents);
    var tbByDate = groupByDate(getVisibleTimeboxBlocks(storeState, true));
    var today = getAnchorTodayISO();
    var yr = _calState.year;
    var yearEvents = filteredEvents.filter(function (e) { return parseISO(e.date).y === yr; });

    var monthsHtml = [];
    for (var m = 0; m < 12; m++) {
      var dim = daysInMonth(yr, m);
      var firstWd = weekdayMonFirst(yr, m, 1);
      var mCount = 0;
      var cellsHtml = WEEKDAYS_MINI.map(function (w) {
        return '<div class="rc-cal-mini-wk">' + w + '</div>';
      });

      for (var blank = 0; blank < firstWd; blank++) {
        cellsHtml.push('<div class="rc-cal-mini-day is-empty"></div>');
      }

      for (var d = 1; d <= dim; d++) {
        var iso = toISO(yr, m, d);
        var evs = byDate[iso] || [];
        var tbs = tbByDate[iso] || [];
        mCount += evs.length;
        var hasUrgent5 = evs.some(function (e) { return Number(e.urgency) >= 5 || e.isCritical; });
        var totalAct = evs.length + tbs.length;
        var heatCls = '';
        if (hasUrgent5 || totalAct >= 2) heatCls = ' is-heat-hot';
        else if (totalAct >= 1) heatCls = ' is-heat-1';

        var isSel = iso === _calState.selectedDate;
        var isTod = iso === today;

        var dots = [];
        for (var k = 0; k < Math.min(3, evs.length); k++) {
          var cm = catMeta(evs[k].category);
          dots.push('<span class="rc-cal-heat-dot" style="background:' + cm.color + ';"></span>');
        }
        if (dots.length < 3 && tbs.length > 0) {
          dots.push('<span class="rc-cal-heat-dot" style="background:#007AFF;"></span>');
        }

        cellsHtml.push(
          '<button type="button" class="rc-cal-mini-day' + heatCls + (isSel ? ' is-selected' : '') + (isTod ? ' is-today' : '') + '" data-year-day="' + iso + '" data-year-hover="' + iso + '">' +
          '<span>' + d + '</span>' +
          '<span class="rc-cal-mini-dots">' + dots.join('') + '</span>' +
          '</button>'
        );
      }

      monthsHtml.push(
        '<div class="rc-cal-mini-month">' +
        '  <div class="rc-cal-mini-month-head" data-year-month="' + m + '" role="button" tabindex="0">' +
        '    <strong style="font-size:14px;color:' + (m === _calState.month ? 'var(--accent-primary)' : 'var(--label-primary)') + ';">' + MONTHS_FULL[m] + '</strong>' +
        '    <span class="apple-pill ' + (mCount > 0 ? 'pill-green' : '') + ' tabular-nums" style="padding:1px 7px;font-size:10.5px;">' + mCount + '</span>' +
        '  </div>' +
        '  <div class="rc-cal-mini-days">' + cellsHtml.join('') + '</div>' +
        '</div>'
      );
    }

    return [
      '<div class="rc-cal-year-head">',
      '  <div>',
      '    <h2 class="type-title-1 tabular-nums" style="margin:0;">Kalender Eksekutif ' + yr + '</h2>',
      '    <div class="type-footnote tabular-nums" style="color:var(--label-secondary);">' + yearEvents.length + ' Agenda · ' + yr + '</div>',
      '  </div>',
      '  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px;color:var(--label-secondary);">',
      '    <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:12px;height:12px;border-radius:9999px;background:rgba(0,122,255,0.16);display:inline-block;"></span>1 Agenda</span>',
      '    <span style="display:inline-flex;align-items:center;gap:5px;"><span style="width:12px;height:12px;border-radius:9999px;background:rgba(255,149,0,0.24);box-shadow:inset 0 0 0 1.25px rgba(255,59,48,0.68);display:inline-block;"></span>2+ / Urgensi 5/5</span>',
      '  </div>',
      '</div>',
      '<div class="rc-cal-year-grid">' + monthsHtml.join('') + '</div>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     Mode 2: Month View (Desktop 3-Pill + Popover | Mobile 3-Dot + Split Agenda)
     -------------------------------------------------------------------------- */
  function renderMonthMode(filteredEvents, storeState) {
    var ic = icons();
    var byDate = groupByDate(filteredEvents);
    var tbByDate = groupByDate(getVisibleTimeboxBlocks(storeState, true));
    var today = getAnchorTodayISO();
    var yr = _calState.year;
    var m = _calState.month;
    var dim = daysInMonth(yr, m);
    var firstWd = weekdayMonFirst(yr, m, 1);
    var totalCells = Math.ceil((firstWd + dim) / 7) * 7;

    var headsHtml = WEEKDAYS_MON.map(function (w) {
      return '<div class="rc-cal-weekday-head">' + w + '</div>';
    }).join('');

    var cellsHtml = [];
    for (var i = 0; i < totalCells; i++) {
      var dayOffset = i - firstWd + 1;
      var iso = toISO(yr, m, dayOffset);
      var p = parseISO(iso);
      var isOtherMonth = p.m !== m || p.y !== yr;
      var wd = i % 7;
      var isWeekend = wd === 5 || wd === 6;
      var isToday = iso === today;
      var isSelected = iso === _calState.selectedDate;
      var evs = byDate[iso] || [];
      var tbs = tbByDate[iso] || [];
      var resolved = getResolvedInfo(iso, evs);

      // Combine events + timeboxes for display ordering
      var combined = [];
      evs.forEach(function (ev) { combined.push({ kind: 'event', ev: ev }); });
      tbs.forEach(function (tb) { combined.push({ kind: 'tb', tb: tb }); });

      var maxPills = 3;
      var pillsHtml = combined.slice(0, maxPills).map(function (entry) {
        if (entry.kind === 'event') {
          var ev = entry.ev;
          var cm = catMeta(ev.category);
          var isDragEv = Boolean(ev.isCustom || ev.movable);
          var dropCls = _justDroppedId === ev.id ? ' is-just-dropped' : '';
          return (
            '<button type="button" class="rc-cal-event-pill ' + cm.cls + dropCls + '" ' +
            (isDragEv ? 'draggable="true" data-drag-custom-ev="' + esc(ev.id) + '" ' : '') +
            'data-inspect-cal="' + esc(ev.id) + '" title="' + esc((ev.startTime ? ev.startTime + ' · ' : '') + ev.title + (ev.deliverable ? ' · ' + ev.deliverable : '')) + '">' +
            (ev.isCritical ? '<span class="rc-cal-crit-mark" title="Kritis">★</span>' : '') +
            (ev.startTime ? '<span class="tabular-nums" style="font-size:9.5px;font-weight:700;opacity:0.85;">' + esc(ev.startTime) + '</span>' : '') +
            '<span style="overflow:hidden;text-overflow:ellipsis;">' + esc(ev.title) + '</span>' +
            '</button>'
          );
        }
        var tb = entry.tb;
        var dropTbCls = _justDroppedId === tb.id ? ' is-just-dropped' : '';
        return (
          '<button type="button" class="rc-cal-event-pill cat-timebox' + dropTbCls + '" draggable="true" data-drag-tb-month="' + esc(tb.id) + '" data-open-tb-date="' + iso + '" title="' + esc(minutesToHHMM(tb.startMinute) + ' · ' + tb.title) + '">' +
          '<span class="tabular-nums" style="font-size:10px;font-weight:700;color:var(--accent-primary);">' + minutesToHHMM(tb.startMinute) + '</span>' +
          '<span style="overflow:hidden;text-overflow:ellipsis;">' + esc(tb.title) + '</span>' +
          '</button>'
        );
      }).join('');

      var overflowCount = combined.length - maxPills;
      var overflowHtml = overflowCount > 0
        ? '<button type="button" class="rc-cal-more-btn tabular-nums" data-open-more="' + iso + '">+' + overflowCount + ' lainnya</button>'
        : '';

      var leftBadgeHtml = '';
      if (resolved || tbs.length > 0) {
        leftBadgeHtml = '<span style="display:inline-flex;align-items:center;gap:3px;flex-wrap:wrap;min-width:0;">' +
          (resolved ? '<button type="button" class="rc-cal-resolved-badge" data-open-audit-date="' + iso + '" title="' + esc(resolved.note) + '">✓ Resolved</button>' : '') +
          (tbs.length > 0 ? '<button type="button" class="rc-cal-tb-mini" data-open-tb-date="' + iso + '" title="Buka Timebox">' + tbs.length + ' TB</button>' : '') +
          '</span>';
      } else {
        leftBadgeHtml = '<span></span>';
      }

      // Mobile iPhone <= 3 dot indicators
      var mobileDots = [];
      for (var dIdx = 0; dIdx < Math.min(3, combined.length); dIdx++) {
        var dotClr = combined[dIdx].kind === 'event'
          ? catMeta(combined[dIdx].ev.category).color
          : '#248A3D';
        mobileDots.push('<span class="rc-cal-mob-dot" style="background:' + dotClr + ';"></span>');
      }

      cellsHtml.push(
        '<div class="rc-cal-cell' + (isWeekend ? ' is-weekend' : '') + (isOtherMonth ? ' is-other-month' : '') + (isSelected ? ' is-selected' : '') + '" data-month-cell="' + iso + '">' +
        '  <div class="rc-cal-cell-top">' +
        leftBadgeHtml +
        '    <button type="button" class="rc-cal-day-num' + (isToday ? ' is-today' : '') + (isSelected ? ' is-selected' : '') + '" data-open-day="' + iso + '" title="Buka Day View ' + iso + '">' + p.d + '</button>' +
        '  </div>' +
        '  <div class="rc-cal-desktop-pills">' + pillsHtml + overflowHtml + '</div>' +
        '  <div class="rc-cal-mobile-dots">' + mobileDots.join('') + '</div>' +
        '</div>'
      );
    }

    // iPhone Split Agenda List directly below Month Grid
    var sel = _calState.selectedDate;
    var selEvs = byDate[sel] || [];
    var selTbs = tbByDate[sel] || [];
    var selResolved = getResolvedInfo(sel, selEvs);

    var mobAgendaItems = '';
    if (selEvs.length === 0 && selTbs.length === 0) {
      mobAgendaItems = '<div class="type-footnote" style="color:var(--label-secondary);padding:10px 0;">Tidak ada agenda pada ' + esc(formatDateShortID(sel)) + '.</div>';
    } else {
      mobAgendaItems = selEvs.map(function (ev) {
        var cm = catMeta(ev.category);
        return (
          '<div class="apple-tile" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;border-left:3.5px solid ' + cm.color + ';padding:9px 10px;">' +
          '  <button type="button" data-inspect-cal="' + esc(ev.id) + '" style="flex:1;min-width:0;text-align:left;cursor:pointer;">' +
          '    <div style="font-size:11px;font-weight:700;color:' + cm.color + ';">' + (ev.startTime ? esc(ev.startTime) + ' · ' : '') + esc(cm.label) + (ev.source ? ' · ' + esc(ev.source) : '') + '</div>' +
          '    <div style="font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(ev.title) + '</div>' +
          '  </button>' +
          '  <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;">' +
          '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-inspect-cal="' + esc(ev.id) + '" data-split-move="' + esc(ev.id) + '" style="padding:0 9px;font-size:11px;min-height:36px;">Pindah</button>' +
          '  </div>' +
          '</div>'
        );
      }).join('') + selTbs.map(function (b) {
        return (
          '<button type="button" class="apple-tile" data-open-tb-date="' + sel + '" style="width:100%;text-align:left;display:flex;align-items:center;justify-content:space-between;gap:10px;border-left:3.5px solid #248A3D;cursor:pointer;">' +
          '  <div style="min-width:0;">' +
          '    <div class="tabular-nums" style="font-size:11px;font-weight:700;color:var(--accent-primary);">Timebox · ' + minutesToHHMM(b.startMinute) + ' (' + (b.durationMinutes || 60) + 'm)</div>' +
          '    <div style="font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(b.title) + '</div>' +
          '  </div>' +
          '  <span style="color:var(--label-tertiary);">' + (ic.chevronRight || '›') + '</span>' +
          '</button>'
        );
      }).join('');
    }

    var mobileSplitAgendaHtml = [
      '<section class="rc-cal-mobile-agenda apple-card" style="padding:14px;">',
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--label-secondary);">Split Agenda</div>',
      '      <div class="type-headline">' + esc(formatDateLongID(sel)) + '</div>',
      '    </div>',
      '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" data-open-tb-date="' + sel + '">Timebox</button>',
      '  </div>',
      (selResolved ? '<div class="apple-tile" style="padding:8px 10px;margin-bottom:8px;border-left:3px solid var(--accent-primary);font-size:12px;"><strong>✓ Resolved (Tab 9):</strong> ' + esc(selResolved.note) + '</div>' : ''),
      '  <div style="display:flex;flex-direction:column;gap:8px;">' + mobAgendaItems + '</div>',
      '</section>'
    ].join('\n');

    return [
      '<div class="rc-cal-month-grid">' + headsHtml + cellsHtml.join('') + '</div>',
      mobileSplitAgendaHtml
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     Mode 3: Week View (Sticky All-Day Career Milestone Strip + 05:00–23:00)
     -------------------------------------------------------------------------- */
  function renderWeekMode(filteredEvents, storeState) {
    var weekDates = getWeekDates(_calState.selectedDate);
    var byDate = groupByDate(filteredEvents);
    var tbByDate = groupByDate(getVisibleTimeboxBlocks(storeState, true));
    var today = getAnchorTodayISO();

    var now = new Date();
    var nowMins = now.getHours() * 60 + now.getMinutes();
    var startMin = WEEK_START_HOUR * 60;
    var endMin = WEEK_END_HOUR * 60;
    var clampedNowMins = Math.max(startMin, Math.min(endMin - 2, nowMins));
    var nowTopPx = ((clampedNowMins - startMin) / 60) * WEEK_HOUR_PX;
    var gridHeight = (WEEK_END_HOUR - WEEK_START_HOUR) * WEEK_HOUR_PX;

    var headRow = ['<div class="rc-cal-week-head" style="cursor:default;font-size:10.5px;color:var(--label-tertiary);display:flex;align-items:center;justify-content:center;">WIB</div>'];
    var allDayRow = ['<div class="rc-cal-week-allday" style="font-size:10.5px;font-weight:700;color:var(--label-secondary);justify-content:center;align-items:center;">All-Day</div>'];

    weekDates.forEach(function (iso, idx) {
      var p = parseISO(iso);
      var isSel = iso === _calState.selectedDate;
      var isTod = iso === today;
      var evs = byDate[iso] || [];
      var tbs = tbByDate[iso] || [];

      headRow.push(
        '<button type="button" class="rc-cal-week-head' + (isSel ? ' is-selected' : '') + '" data-open-day="' + iso + '">' +
        '  <div style="font-size:11px;font-weight:600;color:var(--label-secondary);">' + WEEKDAYS_MON[idx] + '</div>' +
        '  <div style="display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-top:2px;border-radius:9999px;font-size:14px;font-weight:700;' + (isTod ? 'background:var(--apple-red);color:#fff;' : '') + '" class="tabular-nums">' + p.d + '</div>' +
        (tbs.length ? '<div style="font-size:10px;color:var(--accent-primary);font-weight:600;margin-top:2px;" class="tabular-nums">' + tbs.length + ' TB</div>' : '') +
        '</button>'
      );

      var pills = evs.length === 0
        ? '<span style="font-size:10.5px;color:var(--label-tertiary);padding:2px;">-</span>'
        : evs.map(function (ev) {
          var cm = catMeta(ev.category);
          var isDragW = Boolean(ev.isCustom || ev.movable);
          var dropClsW = _justDroppedId === ev.id ? ' is-just-dropped' : '';
          return (
            '<button type="button" class="rc-cal-event-pill ' + cm.cls + dropClsW + '" ' +
            (isDragW ? 'draggable="true" data-drag-custom-ev="' + esc(ev.id) + '" ' : '') +
            'data-inspect-cal="' + esc(ev.id) + '">' +
            (ev.isCritical ? '<span class="rc-cal-crit-mark">★</span>' : '') +
            (ev.startTime ? '<span class="tabular-nums" style="font-size:9.5px;font-weight:700;opacity:0.85;">' + esc(ev.startTime) + '</span>' : '') +
            '<span style="overflow:hidden;text-overflow:ellipsis;">' + esc(ev.title) + '</span>' +
            '</button>'
          );
        }).join('');
      allDayRow.push('<div class="rc-cal-week-allday" data-week-allday-date="' + iso + '">' + pills + '</div>');
    });

    var gutterHtml = '<div style="border-right:0.5px solid var(--separator);background:var(--bg-surface-secondary);">';
    for (var h = WEEK_START_HOUR; h < WEEK_END_HOUR; h++) {
      gutterHtml += '<div class="tabular-nums" style="height:' + WEEK_HOUR_PX + 'px;padding:3px 8px;font-size:11px;font-weight:600;color:var(--label-secondary);text-align:right;border-bottom:0.5px solid var(--separator);">' + pad2(h) + ':00</div>';
    }
    gutterHtml += '</div>';

    var dayColsHtml = weekDates.map(function (iso) {
      var tbs = tbByDate[iso] || [];
      var layoutMap = layoutTimeboxColumns(tbs);
      var hoursSlots = '';
      for (var h = WEEK_START_HOUR; h < WEEK_END_HOUR; h++) {
        hoursSlots += '<div class="rc-cal-week-hour" style="height:' + WEEK_HOUR_PX + 'px;" data-week-slot-date="' + iso + '" data-week-slot-hour="' + pad2(h) + ':00" title="Timebox ' + iso + ' ' + pad2(h) + ':00"></div>';
      }

      var blocksHtml = tbs.map(function (b) {
        var bStart = Math.max(startMin, Math.min(endMin - 15, Number(b.startMinute) || 540));
        var bDur = Math.max(20, Number(b.durationMinutes || b.durationMin) || 60);
        var clampedEnd = Math.min(endMin, bStart + bDur);
        var topPx = ((bStart - startMin) / 60) * WEEK_HOUR_PX;
        var hPx = Math.max(22, ((clampedEnd - bStart) / 60) * WEEK_HOUR_PX - 2);
        var cm = catMeta(b.category);
        var colInfo = layoutMap[b.id] || { col: 0, totalCols: 1 };
        var leftExpr = colInfo.totalCols === 1 ? '3px' : ((colInfo.col / colInfo.totalCols) * 100).toFixed(1) + '%';
        var widthExpr = colInfo.totalCols === 1 ? 'calc(100% - 6px)' : 'calc(' + ((1 / colInfo.totalCols) * 100).toFixed(1) + '% - 4px)';

        var dropWkTb = _justDroppedId === b.id ? ' is-just-dropped' : '';
        return (
          '<button type="button" class="rc-cal-week-tb ' + cm.cls + (b.completed ? ' is-completed' : '') + dropWkTb + '" draggable="true" data-drag-week-tb="' + esc(b.id) + '" data-open-tb-date="' + iso + '" style="top:' + topPx + 'px;height:' + hPx + 'px;left:' + leftExpr + ';width:' + widthExpr + ';text-align:left;" title="' + esc(minutesToHHMM(b.startMinute) + ' · ' + b.title) + '">' +
          '  <div class="tabular-nums" style="font-size:9.5px;font-weight:700;color:var(--label-secondary);">' + minutesToHHMM(b.startMinute) + ' (' + bDur + 'm)</div>' +
          '  <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(b.title) + '</div>' +
          '</button>'
        );
      }).join('');

      var nowLineHtml = (iso === today || iso === _calState.selectedDate)
        ? '<div class="rc-cal-now-line" style="top:' + nowTopPx + 'px;" title="Indikator waktu (' + minutesToHHMM(nowMins) + ')"></div>'
        : '';

      return (
        '<div class="rc-cal-week-col" style="height:' + gridHeight + 'px;">' +
        hoursSlots +
        blocksHtml +
        nowLineHtml +
        '</div>'
      );
    }).join('');

    return [
      renderWeekStripHtml(byDate, storeState, false),
      '<div class="rc-cal-week-scroll">',
      '  <div class="rc-cal-week-grid">',
      headRow.join(''),
      allDayRow.join(''),
      gutterHtml,
      dayColsHtml,
      '  </div>',
      '</div>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     iOS 7-Day Horizontal Week Strip Helper (Day & Timebox Mobile)
     -------------------------------------------------------------------------- */
  function renderWeekStripHtml(byDate, storeState, alwaysShow) {
    var sel = _calState.selectedDate;
    var weekDates = getWeekDates(sel);
    var today = getAnchorTodayISO();

    var pills = weekDates.map(function (iso, idx) {
      var p = parseISO(iso);
      var evCount = (byDate[iso] || []).length;
      var tbCount = getBlocksForDate(storeState, iso).length;
      var isSel = iso === sel;
      var isTod = iso === today;
      return (
        '<button type="button" class="rc-cal-strip-pill' + (isSel ? ' is-selected' : '') + '" data-select-day="' + iso + '">' +
        '  <div style="font-size:11px;font-weight:600;color:var(--label-secondary);">' + WEEKDAYS_MON[idx] + '</div>' +
        '  <div class="tabular-nums" style="font-size:17px;font-weight:700;margin:2px 0;color:' + (isTod ? 'var(--apple-red)' : 'var(--label-primary)') + ';">' + p.d + '</div>' +
        '  <div style="display:flex;align-items:center;justify-content:center;gap:3px;min-height:14px;" class="tabular-nums">' +
        (evCount ? '<span style="width:5.5px;height:5.5px;border-radius:9999px;background:#FF9500;display:inline-block;" title="' + evCount + ' Agenda"></span>' : '') +
        (tbCount ? '<span style="width:5.5px;height:5.5px;border-radius:9999px;background:#007AFF;display:inline-block;" title="' + tbCount + ' Timebox"></span>' : '') +
        (!evCount && !tbCount ? '<span style="font-size:10px;color:var(--label-tertiary);">-</span>' : '') +
        '  </div>' +
        '</button>'
      );
    }).join('');

    return '<div class="rc-cal-week-strip' + (alwaysShow ? '' : ' rc-cal-day-strip-mobile') + '">' + pills + '</div>';
  }

  /* --------------------------------------------------------------------------
     Mode 4: Day View (55% Hourly Grid + All-Day | 45% Daily Intelligence Card)
     -------------------------------------------------------------------------- */
  function renderDayMode(filteredEvents, storeState) {
    var ic = icons();
    var sel = _calState.selectedDate;
    var byDate = groupByDate(filteredEvents);
    var dayEvents = byDate[sel] || [];
    var dayBlocks = getVisibleTimeboxBlocks(storeState, true).filter(function (b) { return b.date === sel; });
    var overlaps = detectOverlaps(dayBlocks);
    var layoutMap = layoutTimeboxColumns(dayBlocks);
    var resolvedInfo = getResolvedInfo(sel, dayEvents);
    var today = getAnchorTodayISO();

    var now = new Date();
    var nowMins = now.getHours() * 60 + now.getMinutes();
    var dayHourPx = 42;
    var startMin = WEEK_START_HOUR * 60;
    var endMin = WEEK_END_HOUR * 60;
    var clampedNow = Math.max(startMin, Math.min(endMin - 2, nowMins));
    var nowTopPx = ((clampedNow - startMin) / 60) * dayHourPx;
    var gridHeight = (WEEK_END_HOUR - WEEK_START_HOUR) * dayHourPx;

    /* Left 55%: All-Day Strip + 05:00–23:00 Hourly Grid */
    var allDayHtml = dayEvents.length === 0
      ? '<span style="font-size:12px;color:var(--label-tertiary);">Tidak ada milestone All-Day pada tanggal ini.</span>'
      : dayEvents.map(function (ev) {
        var cm = catMeta(ev.category);
        var isDragD = Boolean(ev.isCustom || ev.movable);
        return (
          '<button type="button" class="rc-cal-event-pill ' + cm.cls + '" ' +
          (isDragD ? 'draggable="true" data-drag-custom-ev="' + esc(ev.id) + '" ' : '') +
          'data-inspect-cal="' + esc(ev.id) + '" style="height:24px;">' +
          (ev.isCritical ? '<span class="rc-cal-crit-mark">★</span>' : '') +
          (ev.startTime ? '<span class="tabular-nums" style="font-size:9.5px;font-weight:700;opacity:0.85;">' + esc(ev.startTime) + '</span>' : '') +
          '<span style="overflow:hidden;text-overflow:ellipsis;">' + esc(ev.title) + '</span>' +
          '</button>'
        );
      }).join('');

    var gutterHtml = '<div style="border-right:0.5px solid var(--separator);background:var(--bg-surface-secondary);">';
    var slotsHtml = '';
    for (var h = WEEK_START_HOUR; h < WEEK_END_HOUR; h++) {
      gutterHtml += '<div class="tabular-nums" style="height:' + dayHourPx + 'px;padding:3px 8px;font-size:11px;font-weight:600;color:var(--label-secondary);text-align:right;border-bottom:0.5px solid var(--separator);">' + pad2(h) + ':00</div>';
      slotsHtml += '<div class="rc-cal-week-hour" style="height:' + dayHourPx + 'px;" data-week-slot-date="' + sel + '" data-week-slot-hour="' + pad2(h) + ':00" title="Jadwalkan Timebox jam ' + pad2(h) + ':00"></div>';
    }
    gutterHtml += '</div>';

    var dayBlocksHtml = dayBlocks.map(function (b) {
      var bStart = Math.max(startMin, Math.min(endMin - 15, Number(b.startMinute) || 540));
      var bDur = Math.max(20, Number(b.durationMinutes || b.durationMin) || 60);
      var clampedEnd = Math.min(endMin, bStart + bDur);
      var topPx = ((bStart - startMin) / 60) * dayHourPx + 1;
      var hPx = Math.max(22, ((clampedEnd - bStart) / 60) * dayHourPx - 2);
      var cm = catMeta(b.category);
      var colInfo = layoutMap[b.id] || { col: 0, totalCols: 1 };
      var leftExpr = colInfo.totalCols === 1 ? '6px' : 'calc(' + ((colInfo.col / colInfo.totalCols) * 100).toFixed(1) + '% + 4px)';
      var widthExpr = colInfo.totalCols === 1 ? 'calc(100% - 12px)' : 'calc(' + ((1 / colInfo.totalCols) * 100).toFixed(1) + '% - 8px)';

      return (
        '<div class="rc-timebox-block ' + cm.cls + (b.completed ? ' is-completed' : '') + (overlaps.conflictIds[b.id] ? ' is-overlap' : '') + '" ' +
        'style="top:' + topPx + 'px;height:' + hPx + 'px;left:' + leftExpr + ';width:' + widthExpr + ';padding:4px 8px;cursor:pointer;" data-open-tb-date="' + sel + '">' +
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
        '    <div style="display:flex;align-items:center;gap:6px;min-width:0;">' +
        '      <button type="button" class="rc-rem-check' + (b.completed ? ' is-checked' : '') + '" style="width:16px;height:16px;" data-tb-toggle="' + esc(b.id) + '" aria-label="Tandai selesai">' + (b.completed ? (ic.check || '✓') : '') + '</button>' +
        '      <span class="tabular-nums" style="font-size:10.5px;font-weight:700;color:var(--label-secondary);flex-shrink:0;">' + minutesToHHMM(b.startMinute) + '–' + minutesToHHMM(b.startMinute + bDur) + '</span>' +
        '      <span style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(b.title) + '</span>' +
        '    </div>' +
        '  </div>' +
        '</div>'
      );
    }).join('');

    var leftHourlyHtml = [
      '<section class="apple-card" style="overflow:hidden;padding:0;">',
      '  <div style="padding:10px 14px;border-bottom:0.5px solid var(--separator);background:var(--bg-surface-secondary);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">',
      '    <strong style="font-size:13.5px;">Jadwal Harian &amp; All-Day Strip</strong>',
      '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-day-open-timebox-btn">Buka Studio Timebox ' + (ic.chevronRight || '→') + '</button>',
      '  </div>',
      '  <div style="padding:8px 14px;border-bottom:0.5px solid var(--separator-strong);display:flex;flex-wrap:wrap;gap:6px;align-items:center;">',
      '    <span class="type-caption-2" style="color:var(--label-secondary);margin-right:4px;">All-Day:</span>',
      allDayHtml,
      '  </div>',
      '  <div style="display:grid;grid-template-columns:56px 1fr;">',
      gutterHtml,
      '    <div style="position:relative;height:' + gridHeight + 'px;">',
      slotsHtml,
      dayBlocksHtml,
      (sel === today ? '<div class="rc-cal-now-line" style="top:' + nowTopPx + 'px;"></div>' : ''),
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');

    /* Right 45%: Daily Intelligence Card */
    var nearbyEvents = [];
    if (dayEvents.length === 0) {
      var selTime = Date.UTC(parseISO(sel).y, parseISO(sel).m, parseISO(sel).d);
      nearbyEvents = filteredEvents.map(function (ev) {
        var ep = parseISO(ev.date);
        return { ev: ev, diffDays: Math.round((Date.UTC(ep.y, ep.m, ep.d) - selTime) / 86400000) };
      }).filter(function (x) { return Math.abs(x.diffDays) <= 21; }).sort(function (a, b) {
        return Math.abs(a.diffDays) - Math.abs(b.diffDays);
      }).slice(0, 5);
    }

    var intelligenceCardsHtml = dayEvents.length > 0
      ? dayEvents.map(function (ev) {
        var cm = catMeta(ev.category);
        var hasUrl = ev.url && /^https?:\/\//i.test(String(ev.url));
        return (
          '<article class="apple-tile" style="padding:14px;border-left:4px solid ' + cm.color + ';display:flex;flex-direction:column;gap:8px;">' +
          '  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">' +
          '    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;">' +
          '      <span class="apple-pill ' + cm.pill + '">' + esc(cm.label) + '</span>' +
          (ev.origin === 'auto-xlsx' ? '<span class="apple-pill pill-green">Auto .xlsx</span>' : '') +
          (ev.startTime ? '<span class="apple-pill tabular-nums">' + esc(ev.startTime) + ' WIB</span>' : '') +
          (ev.source ? '<span class="apple-pill">' + esc(ev.source) + '</span>' : '') +
          (ev.isCritical ? '<span class="apple-pill pill-red">★ Kritis</span>' : '') +
          '    </div>' +
          '    <span class="type-footnote tabular-nums" style="color:var(--label-secondary);">Urgensi ' + (ev.urgency || '-') + '/5 · Impact ' + (ev.impact || '-') + '/5</span>' +
          '  </div>' +
          '  <h3 class="type-headline" style="margin:0;">' + esc(ev.title) + '</h3>' +
          (ev.detail ? '<p class="type-subheadline" style="margin:0;color:var(--label-secondary);font-weight:400;white-space:pre-line;">' + esc(ev.detail) + '</p>' : '') +
          (ev.deliverable ? '<div style="font-size:12px;"><strong>Target Output:</strong> ' + esc(ev.deliverable) + '</div>' : '') +
          ((ev.auditNote || ev.strategy) ? '<div style="padding:8px 10px;border-radius:8px;background:var(--accent-tint-bg);font-size:12px;color:var(--label-primary);"><strong style="color:var(--accent-primary);">Audit / Strategi:</strong> ' + esc(ev.auditNote || ev.strategy) + '</div>' : '') +
          '  <div style="display:flex;flex-wrap:wrap;gap:5px;">' + trackBadges(ev.tracks) + '</div>' +
          '  <div style="display:flex;flex-wrap:wrap;gap:6px;padding-top:2px;">' +
          '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" data-day-add-tb="' + esc(ev.id) + '">' + (ic.plus || '+') + '<span>+ Jadwalkan ke Timebox</span></button>' +
          '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-inspect-cal="' + esc(ev.id) + '">Pindah / Detail</button>' +
          ((ev.isCustom || ev.movable) ? '<button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-day-move-delta="-1" data-ev-id="' + esc(ev.id) + '">-1H</button><button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-day-move-delta="1" data-ev-id="' + esc(ev.id) + '">+1H</button>' : '') +
          (ev.linkedEntity ? '<button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-inspect-linked="' + esc(ev.linkedEntity.type) + ':' + esc(ev.linkedEntity.id) + '">Buka di Database</button>' : '') +
          (hasUrl ? '<a href="' + esc(RC_SAFE_DOM.sanitizeUrl(ev.url)) + '" target="_blank" rel="noopener noreferrer nofollow" class="apple-btn apple-btn-ghost apple-btn-sm">Portal ' + (ic.externalLink || '') + '</a>' : '') +
          '  </div>' +
          '</article>'
        );
      }).join('')
      : '<div class="apple-tile" style="padding:14px;">' +
        '  <div class="type-callout" style="margin-bottom:4px;">Tidak ada milestone Excel tepat pada ' + esc(formatDateShortID(sel)) + '</div>' +
        '  <div class="type-footnote" style="color:var(--label-secondary);margin-bottom:10px;">Gunakan hari ini untuk blok Deep Work Timeboxing atau lompat ke milestone terdekat:</div>' +
        (nearbyEvents.length > 0
          ? '<div style="display:flex;flex-direction:column;gap:6px;">' + nearbyEvents.map(function (entry) {
            var ev = entry.ev;
            var diffLbl = entry.diffDays > 0 ? 'H+' + entry.diffDays : 'H' + entry.diffDays;
            return (
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:8px;background:var(--bg-surface);border:0.5px solid var(--separator);">' +
              '  <div style="min-width:0;">' +
              '    <div class="tabular-nums" style="font-size:10.5px;color:var(--label-secondary);">' + esc(formatDateShortID(ev.date)) + ' (' + diffLbl + ')</div>' +
              '    <div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(ev.title) + '</div>' +
              '  </div>' +
              '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-select-day="' + esc(ev.date) + '">Buka</button>' +
              '</div>'
            );
          }).join('') + '</div>'
          : '') +
        '</div>';

    var doneCnt = dayBlocks.filter(function (b) { return b.completed; }).length;
    var totMin = dayBlocks.reduce(function (s, b) { return s + (Number(b.durationMinutes || b.durationMin) || 60); }, 0);

    var rightIntelHtml = [
      '<section class="apple-card" style="padding:16px;display:flex;flex-direction:column;gap:12px;">',
      '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--accent-primary);">Daily Intelligence Card</div>',
      '      <h2 class="type-headline" style="margin-top:2px;">' + esc(formatDateLongID(sel)) + '</h2>',
      '    </div>',
      '    <span class="apple-pill tabular-nums">' + dayEvents.length + ' agenda</span>',
      '  </div>',
      (resolvedInfo
        ? '<div class="rc-audit-banner rc-audit-ok"><div><strong style="color:var(--accent-primary);">✓ Tab 9 Conflict Resolved (' + esc(resolvedInfo.conflictId) + ')</strong><div style="font-size:12px;margin-top:2px;">' + esc(resolvedInfo.note) + '</div></div></div>'
        : ''),
      intelligenceCardsHtml,
      '  <div class="apple-tile" style="display:flex;align-items:center;justify-content:space-between;gap:10px;">',
      '    <div>',
      '      <div class="type-caption-2" style="color:var(--label-secondary);">Progres Timebox Hari Ini</div>',
      '      <div class="tabular-nums" style="font-size:14px;font-weight:700;margin-top:2px;">' + doneCnt + ' / ' + dayBlocks.length + ' blok selesai · ' + formatHoursDecimalID(totMin) + '</div>',
      '    </div>',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-open-tb-date="' + sel + '">Kelola Blok</button>',
      '  </div>',
      '</section>'
    ].join('\n');

    return [
      renderWeekStripHtml(byDate, storeState, false),
      '<div class="rc-cal-day-split">',
      leftHourlyHtml,
      rightIntelHtml,
      '</div>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     Mode 5: Timebox Studio (3 Columns Desktop + Focus Ring + Org Cap + Pomodoro)
     -------------------------------------------------------------------------- */
  function renderBacklogListHtml(backlogItems, firstFreeLabel) {
    if (!backlogItems || backlogItems.length === 0) {
      return '<div class="type-footnote" style="color:var(--label-secondary);padding:12px 4px;text-align:center;">Tidak ada item backlog cocok dengan filter saat ini.</div>';
    }
    var limit = _calState.backlogShowAll ? backlogItems.length : 80;
    var cards = backlogItems.slice(0, limit).map(function (it, idx) {
      var cm = catMeta(it.category);
      var payload = JSON.stringify({
        type: 'backlog-item',
        taskId: it.taskId || null,
        title: it.title,
        category: it.category,
        durationMin: it.durationMin || 60,
        notes: it.notes || '',
        linkedEventId: it.linkedEventId || (it.isUserTask ? null : it.id)
      });
      var isScheduled = it.taskStatus === 'scheduled';
      return [
        '<div class="rc-tb-backlog-item ' + cm.cls + (isScheduled ? ' is-scheduled' : '') + '" draggable="true" data-backlog-idx="' + idx + '" data-backlog-payload="' + esc(payload) + '"' + (it.taskId ? ' data-user-task-id="' + esc(it.taskId) + '"' : '') + '>',
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
        '    <span style="display:inline-flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap;">',
        '      <span class="rc-tb-drag-handle" aria-hidden="true">⋮⋮</span>',
        '      <span class="apple-pill ' + cm.pill + '" style="padding:1px 6px;font-size:10px;">' + esc(cm.label) + ' · ' + esc(it.sourceLabel) + '</span>',
        (isScheduled ? '      <span class="apple-pill pill-green" style="padding:1px 6px;font-size:9.5px;">scheduled</span>' : ''),
        '    </span>',
        '    <span style="display:inline-flex;align-items:center;gap:4px;flex-shrink:0;">',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" style="min-height:24px;padding:2px 8px;font-size:11px;" data-tb-quick-add="' + esc(payload) + '" title="Jadwalkan ke slot kosong">Jam ' + firstFreeLabel + '</button>',
        (it.taskId ? '<button type="button" class="rc-tb-mini-btn is-danger" data-tb-backlog-del="' + esc(it.taskId) + '" title="Hapus task">&times;</button>' : ''),
        '    </span>',
        '  </div>',
        '  <div style="font-size:12.5px;font-weight:600;line-height:1.3;">' + esc(it.title) + '</div>',
        (it.subtitle ? '  <div class="tabular-nums" style="font-size:11px;color:var(--label-secondary);">' + esc(it.subtitle) + '</div>' : ''),
        '</div>'
      ].join('');
    }).join('');

    if (!_calState.backlogShowAll && backlogItems.length > limit) {
      cards += '<button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-tb-backlog-more-btn" style="width:100%;">Tampilkan Semua (' + backlogItems.length + ' item)</button>';
    }
    return cards;
  }

  function renderTimeboxCol1Inner(storeState, backlogItems, firstFreeLabel) {
    var ic = icons();
    var timeOptions = [];
    for (var m = TIMEBOX_START_MIN; m <= 1350; m += 30) {
      var val = minutesToHHMM(m);
      timeOptions.push('<option value="' + val + '"' + (val === _calState.prefillStartTime ? ' selected' : '') + '>' + val + '</option>');
    }
    var catOptions = BLOCK_CATEGORIES.map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
    var srcTabs = [
      { key: 'ALL', label: 'Semua' },
      { key: 'user_task', label: 'Tugas' },
      { key: 'drills', label: 'Inti' },
      { key: 'calendar', label: 'Kalender' },
      { key: 'competitions', label: 'Lomba' },
      { key: 'certifications', label: 'Sertif' },
      { key: 'scholarships', label: 'Beasiswa' },
      { key: 'internships', label: 'Magang' }
    ].map(function (stTab) {
      var act = _calState.backlogSource === stTab.key;
      return '<button type="button" class="rc-filter-chip' + (act ? ' active' : '') + '" style="height:24px;padding:0 8px;font-size:10.5px;" data-tb-src="' + stTab.key + '">' + esc(stTab.label) + '</button>';
    }).join('');

    return [
      '  <div>',
      '    <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:7px;">Tambah Blok Timebox</div>',
      '    <form id="rc-tb-new-form" style="display:flex;flex-direction:column;gap:7px;">',
      '      <input type="text" id="rc-tb-new-title" class="apple-input" placeholder="Judul tugas / blok fokus…" required />',
      '      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">',
      '        <select id="rc-tb-new-cat" class="apple-select" aria-label="Kategori blok">' + catOptions + '</select>',
      '        <select id="rc-tb-new-start" class="apple-select tabular-nums" aria-label="Jam mulai">' + timeOptions.join('') + '</select>',
      '      </div>',
      '      <div style="display:grid;grid-template-columns:98px 1fr;gap:6px;">',
      '        <select id="rc-tb-new-dur" class="apple-select tabular-nums" aria-label="Durasi">',
      '          <option value="30">30 mnt</option>',
      '          <option value="45">45 mnt</option>',
      '          <option value="60" selected>60 mnt</option>',
      '          <option value="90">90 mnt</option>',
      '          <option value="120">120 mnt</option>',
      '          <option value="180">180 mnt</option>',
      '        </select>',
      '        <button type="submit" class="apple-btn apple-btn-primary apple-btn-sm">' + (ic.plus || '+') + '<span>Tambah Blok</span></button>',
      '      </div>',
      '    </form>',
      '  </div>',
      '  <div style="border-top:0.5px solid var(--separator);padding-top:11px;">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Task Backlog</span>',
      '      <span class="apple-pill pill-green tabular-nums" id="rc-tb-backlog-count" style="padding:0 7px;font-size:10.5px;">' + backlogItems.length + ' item</span>',
      '    </div>',
      '    <form id="rc-tb-backlog-add-form" class="rc-tb-backlog-add-row">',
      '      <input type="text" id="rc-tb-backlog-add-input" class="apple-input" style="min-height:30px;font-size:11.5px;" placeholder="Tugas backlog baru…" required />',
      '      <select id="rc-tb-backlog-add-dur" class="apple-select tabular-nums" style="min-height:30px;font-size:11px;" aria-label="Estimasi menit">',
      '        <option value="30">30m</option>',
      '        <option value="60" selected>60m</option>',
      '        <option value="90">90m</option>',
      '      </select>',
      '      <button type="submit" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-tb-backlog-add-btn" style="min-height:30px;padding:0 9px;" title="Simpan ke Backlog">+</button>',
      '    </form>',
      '    <input type="text" id="rc-tb-backlog-search" class="apple-input" style="min-height:31px;font-size:12px;margin-bottom:7px;" placeholder="Cari backlog (BMC, DAX, SKD, KSPM)…" value="' + esc(_calState.backlogSearch) + '" />',
      '    <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">' + srcTabs + '</div>',
      '    <div class="rc-tb-backlog-list" id="rc-tb-backlog-list">' + renderBacklogListHtml(backlogItems, firstFreeLabel) + '</div>',
      '  </div>'
    ].join('\n');
  }

  function renderTimeboxCol3Inner(storeState, sel, dayBlocks) {
    var totalPlannedMin = dayBlocks.reduce(function (s, b) { return s + (Number(b.durationMinutes || b.durationMin) || 60); }, 0);
    var completedMin = dayBlocks.filter(function (b) { return b.completed; }).reduce(function (s, b) { return s + (Number(b.durationMinutes || b.durationMin) || 60); }, 0);
    var completedCount = dayBlocks.filter(function (b) { return b.completed; }).length;
    var focusPct = dayBlocks.length > 0 ? Math.round((completedCount / dayBlocks.length) * 100) : 0;
    var rFocus = 31;
    var cFocus = 2 * Math.PI * rFocus;
    var offFocus = cFocus * (1 - focusPct / 100);

    var breakdown = computeDailyBreakdown(dayBlocks);
    var stackBarHtml = breakdown.segments.length === 0
      ? '<div class="rc-cat-stack-bar"></div>'
      : '<div class="rc-cat-stack-bar">' + breakdown.segments.map(function (seg) {
        return '<div class="rc-cat-stack-seg" style="width:' + seg.pct + '%;background:' + seg.color + ';" title="' + esc(seg.label + ': ' + formatHoursDecimalID(seg.minutes)) + '"></div>';
      }).join('') + '</div>';

    var legendBreakdownHtml = breakdown.segments.length === 0
      ? '<div class="type-footnote" style="color:var(--label-secondary);">Belum ada blok terjadwal hari ini.</div>'
      : breakdown.segments.map(function (seg) {
        return (
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;">' +
          '  <span style="display:inline-flex;align-items:center;gap:6px;min-width:0;">' +
          '    <span style="width:8px;height:8px;border-radius:9999px;background:' + seg.color + ';flex-shrink:0;"></span>' +
          '    <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(seg.label) + '</span>' +
          '  </span>' +
          '  <span class="tabular-nums" style="font-weight:600;color:var(--label-secondary);flex-shrink:0;">' + formatHoursDecimalID(seg.minutes) + ' (' + seg.pct + '%)</span>' +
          '</div>'
        );
      }).join('');

    var orgStats = computeWeeklyOrgStats(storeState, sel);
    var activeFocusBlk = getActiveFocusBlock(dayBlocks);
    var focusBlockTitle = activeFocusBlk ? activeFocusBlk.title : 'Pilih / Tambah Blok Fokus';
    var remNow = getPomoRemainingSec();
    var rPomo = 49;
    var cPomo = 2 * Math.PI * rPomo;
    var pomoRatio = _pomo.totalSec > 0 ? (remNow / _pomo.totalSec) : 1;
    var pomoOff = cPomo * (1 - pomoRatio);

    var pomoBlockOpts = dayBlocks.length === 0
      ? '<option value="">Belum ada blok hari ini</option>'
      : dayBlocks.map(function (b) {
        var isSel = activeFocusBlk && activeFocusBlk.id === b.id;
        return '<option value="' + esc(b.id) + '"' + (isSel ? ' selected' : '') + '>' + esc(minutesToHHMM(b.startMinute) + ' · ' + b.title) + '</option>';
      }).join('');

    return [
      '  <div class="rc-tb-panel-card">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Apple Focus Ring</span>',
      '      <span class="apple-pill pill-green tabular-nums" style="padding:0 7px;font-size:10px;">' + focusPct + '%</span>',
      '    </div>',
      '    <div class="rc-focus-ring-wrap">',
      '      <svg class="rc-focus-svg" viewBox="0 0 76 76" aria-hidden="true">',
      '        <circle class="rc-focus-track" cx="38" cy="38" r="' + rFocus + '"/>',
      '        <circle class="rc-focus-prog" cx="38" cy="38" r="' + rFocus + '" stroke-dasharray="' + cFocus.toFixed(2) + '" stroke-dashoffset="' + offFocus.toFixed(2) + '"/>',
      '      </svg>',
      '      <div style="min-width:0;">',
      '        <div class="tabular-nums" style="font-size:19px;font-weight:700;line-height:1.15;">' + completedCount + ' / ' + dayBlocks.length + ' <span style="font-size:12px;font-weight:500;color:var(--label-secondary);">Blok Selesai</span></div>',
      '        <div class="type-footnote tabular-nums" style="color:var(--label-secondary);margin-top:3px;">Terfokus: <strong>' + formatHoursDecimalID(completedMin) + '</strong> / ' + formatHoursDecimalID(totalPlannedMin) + '</div>',
      '      </div>',
      '    </div>',
      '    <div style="border-top:0.5px solid var(--separator);padding-top:9px;display:flex;flex-direction:column;gap:6px;">',
      '      <div class="type-caption-2" style="color:var(--label-secondary);">Proporsi Kategori Hari Ini</div>',
      stackBarHtml,
      '      <div style="display:flex;flex-direction:column;gap:4px;">' + legendBreakdownHtml + '</div>',
      '    </div>',
      '  </div>',
      '  <div class="rc-tb-panel-card" id="rc-org-guardrail-card">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Weekly Org Cap Guardrail</span>',
      '      <span class="apple-pill ' + (orgStats.overload ? 'pill-red' : 'pill-green') + '" style="padding:0 7px;font-size:10px;">' + orgStats.status + '</span>',
      '    </div>',
      '    <div style="display:flex;align-items:baseline;justify-content:space-between;">',
      '      <strong class="tabular-nums" style="font-size:18px;color:' + (orgStats.overload ? '#FF3B30' : 'var(--accent-primary)') + ';">' + String(orgStats.hours).replace('.', ',') + ' / 12 jam/mgg</strong>',
      '      <span class="type-footnote tabular-nums" style="color:var(--label-secondary);">' + orgStats.count + ' blok org</span>',
      '    </div>',
      '    <div class="rc-org-meter-track">',
      '      <div class="rc-org-meter-fill" style="width:' + orgStats.pct + '%;background:' + (orgStats.overload ? '#FF3B30' : 'var(--accent-primary)') + ';"></div>',
      '    </div>',
      '    <div class="type-footnote tabular-nums" style="color:' + (orgStats.overload ? '#FF3B30' : 'var(--label-secondary)') + ';">Minggu ' + esc(formatDateShortID(orgStats.weekStart)) + ' - ' + esc(formatDateShortID(orgStats.weekEnd)) + (orgStats.overload ? ' · Melebihi batas 12 jam/mgg!' : ' · Dalam batas aman <=12 jam/mgg.') + '</div>',
      '  </div>',
      '  <div class="rc-tb-panel-card" id="rc-pomodoro-card">',
      '    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">',
      '      <span class="type-caption-2" style="color:var(--label-secondary);">Live Focus Timer</span>',
      '      <span class="type-footnote" id="rc-pomo-status" style="color:var(--accent-primary);font-weight:600;">' + (_pomo.running ? 'Fokus aktif berjalan…' : 'Siap mulai fokus') + '</span>',
      '    </div>',
      '    <select id="rc-pomo-block-select" class="apple-select" style="min-height:30px;font-size:11.5px;" aria-label="Blok Fokus">' + pomoBlockOpts + '</select>',
      '    <div style="font-size:12px;font-weight:600;color:var(--label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="' + esc(focusBlockTitle) + '">' + esc(focusBlockTitle) + '</div>',
      '    <div class="rc-pomo-ring-box">',
      '      <svg class="rc-pomo-svg" viewBox="0 0 116 116" aria-hidden="true">',
      '        <circle class="rc-pomo-track" cx="58" cy="58" r="' + rPomo + '"/>',
      '        <circle class="rc-pomo-prog" id="rc-pomo-ring-fg" cx="58" cy="58" r="' + rPomo + '" stroke-dasharray="' + cPomo.toFixed(2) + '" stroke-dashoffset="' + pomoOff.toFixed(2) + '"/>',
      '      </svg>',
      '      <div class="rc-pomo-time" id="rc-pomo-clock">' + formatMMSS(remNow) + '</div>',
      '    </div>',
      '    <div style="display:flex;justify-content:center;gap:4px;">',
      '      <button type="button" class="rc-filter-chip' + (_pomo.preset === '25' ? ' active' : '') + '" style="height:24px;padding:0 9px;font-size:11px;" data-pomo-preset="25">25m</button>',
      '      <button type="button" class="rc-filter-chip' + (_pomo.preset === '50' ? ' active' : '') + '" style="height:24px;padding:0 9px;font-size:11px;" data-pomo-preset="50">50m</button>',
      '      <button type="button" class="rc-filter-chip' + (_pomo.preset === 'block' ? ' active' : '') + '" style="height:24px;padding:0 9px;font-size:11px;" data-pomo-preset="block">Blok</button>',
      '    </div>',
      '    <div style="display:grid;grid-template-columns:1fr auto;gap:6px;">',
      '      <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-pomo-toggle-btn">' + (_pomo.running ? '⏸ Pause' : (remNow < _pomo.totalSec && remNow > 0 ? '▶ Lanjut Fokus' : '▶ Mulai Fokus')) + '</button>',
      '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-pomo-reset-btn">Reset</button>',
      '    </div>',
      '  </div>'
    ].join('\n');
  }

  function renderTimeboxMode(storeState) {
    var ic = icons();
    var sel = _calState.selectedDate;
    var dayBlocks = getBlocksForDate(storeState, sel);
    var overlaps = detectOverlaps(dayBlocks);
    var layoutMap = layoutTimeboxColumns(dayBlocks);
    var backlogItems = buildBacklogItems(storeState);
    var firstFree = findFirstFreeSlot(dayBlocks, 60);
    var firstFreeLabel = minutesToHHMM(firstFree);
    var byDate = groupByDate(getFilteredCalendarEvents(storeState));

    var totalPlannedMin = dayBlocks.reduce(function (s, b) { return s + (Number(b.durationMinutes || b.durationMin) || 60); }, 0);
    var completedMin = dayBlocks.filter(function (b) { return b.completed; }).reduce(function (s, b) { return s + (Number(b.durationMinutes || b.durationMin) || 60); }, 0);
    var completedCount = dayBlocks.filter(function (b) { return b.completed; }).length;

    /* 3 Smart Day Templates Bar */
    var templatesBarHtml = [
      '<div class="rc-tb-top-strip">',
      '  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">',
      '    <span class="type-caption-2" style="color:var(--label-secondary);">Smart Day Templates:</span>',
      '    <div class="rc-tb-templates-row">',
      DAILY_TEMPLATES.map(function (tpl) {
        return (
          '<button type="button" class="rc-tb-template-btn" data-tb-template="' + tpl.id + '" title="' + esc(tpl.desc) + '">' +
          '  <span>' + esc(tpl.name) + '</span>' +
          '  <span class="apple-pill pill-green tabular-nums" style="padding:0 6px;font-size:10px;">' + esc(tpl.badge) + '</span>' +
          '</button>'
        );
      }).join(''),
      '    </div>',
      '  </div>',
      '  <div style="display:flex;align-items:center;gap:6px;">',
      '    <input type="date" id="rc-tb-date-picker" class="apple-input tabular-nums" style="width:auto;min-height:30px;padding:3px 9px;font-size:12px;" value="' + esc(sel) + '" aria-label="Pilih tanggal timebox" />',
      '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-tb-clear-done-btn">Bersihkan Selesai</button>',
      '  </div>',
      '</div>'
    ].join('\n');

    /* Overlap Conflict Banner + Auto-Rapikan */
    var overlapBannerHtml = '';
    if (overlaps.pairs.length > 0) {
      var conflictDesc = overlaps.pairs.slice(0, 2).map(function (p) {
        return '"' + p.a.title + '" & "' + p.b.title + '" (' + minutesToHHMM(p.start) + '–' + minutesToHHMM(p.end) + ')';
      }).join(' · ');
      overlapBannerHtml = [
        '<div class="rc-overlap-banner" role="alert">',
        '  <div style="display:flex;align-items:flex-start;gap:10px;">',
        '    <span style="color:var(--apple-orange);display:inline-flex;margin-top:2px;">' + (ic.warning || '!') + '</span>',
        '    <div>',
        '      <strong style="color:var(--apple-red);">Overlap Jam (' + overlaps.pairs.length + ' irisan)</strong> ',
        '      <span>' + esc(conflictDesc) + (overlaps.pairs.length > 2 ? ' (+' + (overlaps.pairs.length - 2) + ' lainnya)' : '') + '</span>',
        '    </div>',
        '  </div>',
        '  <button type="button" class="apple-btn apple-btn-danger apple-btn-sm" id="rc-tb-auto-resolve-btn">Auto-Rapikan</button>',
        '</div>'
      ].join('\n');
    }

    /* Column 1 (310px): Quick Form + Auto-Synced Persistent Career Backlog */
    var col1Html = [
      '<aside class="rc-timebox-backlog">',
      renderTimeboxCol1Inner(storeState, backlogItems, firstFreeLabel),
      '</aside>'
    ].join('\n');

    /* Column 2 (Center Canvas): 05:00-23:00 30-Min Slots (36 x 30px = 1080px) */
    var editPanelHtml = '';
    if (_calState.editingBlockId) {
      var editBlock = dayBlocks.filter(function (b) { return b.id === _calState.editingBlockId; })[0];
      if (editBlock) {
        var editTimeOpts = [];
        for (var em = TIMEBOX_START_MIN; em <= 1350; em += 30) {
          var evStr = minutesToHHMM(em);
          editTimeOpts.push('<option value="' + evStr + '"' + (em === editBlock.startMinute ? ' selected' : '') + '>' + evStr + '</option>');
        }
        var editCatOpts = BLOCK_CATEGORIES.map(function (c) {
          return '<option value="' + esc(c) + '"' + (c === editBlock.category ? ' selected' : '') + '>' + esc(c) + '</option>';
        }).join('');
        var editDurOpts = [30, 45, 60, 90, 120, 150, 180, 240].map(function (d) {
          return '<option value="' + d + '"' + (d === editBlock.durationMinutes ? ' selected' : '') + '>' + d + ' mnt</option>';
        }).join('');
        editPanelHtml = [
          '<form class="rc-tb-edit-panel" id="rc-tb-edit-form" data-edit-id="' + esc(editBlock.id) + '">',
          '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">',
          '    <span class="type-caption-2" style="color:var(--accent-primary);">Edit Blok Timebox</span>',
          '    <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" id="rc-tb-edit-cancel">Batal</button>',
          '  </div>',
          '  <div class="rc-tb-edit-grid" style="display:grid;grid-template-columns:2fr 1fr 1fr 1fr;gap:7px;margin-bottom:7px;">',
          '    <input type="text" id="rc-tb-edit-title" class="apple-input" required value="' + esc(editBlock.title) + '" />',
          '    <select id="rc-tb-edit-cat" class="apple-select">' + editCatOpts + '</select>',
          '    <select id="rc-tb-edit-start" class="apple-select tabular-nums">' + editTimeOpts.join('') + '</select>',
          '    <select id="rc-tb-edit-dur" class="apple-select tabular-nums">' + editDurOpts + '</select>',
          '  </div>',
          '  <div style="display:flex;gap:7px;align-items:center;">',
          '    <input type="text" id="rc-tb-edit-notes" class="apple-input" placeholder="Catatan sesi…" value="' + esc(editBlock.notes || '') + '" />',
          '    <button type="submit" class="apple-btn apple-btn-primary apple-btn-sm">Simpan</button>',
          '  </div>',
          '</form>'
        ].join('\n');
      }
    }

    var gutterHtml = '<div>';
    var slotsHtml = '';
    for (var s = TIMEBOX_START_MIN; s < TIMEBOX_END_MIN; s += 30) {
      var isWholeHour = (s % 60 === 0);
      var isHourBottom = (s % 60 === 30);
      gutterHtml += '<div class="rc-timebox-gutter-row">' + (isWholeHour ? minutesToHHMM(s) : '') + '</div>';
      slotsHtml += '<div class="rc-timebox-slot' + (isHourBottom ? ' is-hour' : '') + '" data-tb-slot="' + s + '" title="Tarik untuk gambar blok baru atau drop tugas di sini (' + minutesToHHMM(s) + ')"></div>';
    }
    gutterHtml += '</div>';

    var activeFocusBlk = getActiveFocusBlock(dayBlocks);
    var renderedBlocksHtml = dayBlocks.map(function (b) {
      var sMin = Math.max(TIMEBOX_START_MIN, Math.min(TIMEBOX_END_MIN - 30, Number(b.startMinute) || 540));
      var dur = Math.max(15, Number(b.durationMinutes || b.durationMin) || 60);
      var clampedEnd = Math.min(TIMEBOX_END_MIN, sMin + dur);
      var topPx = ((sMin - TIMEBOX_START_MIN) / 30) * SLOT_HEIGHT_PX + 1;
      var heightPx = Math.max(26, ((clampedEnd - sMin) / 30) * SLOT_HEIGHT_PX - 2);
      var cm = catMeta(b.category);
      var isCompact = dur <= 45;
      var isConflict = !!overlaps.conflictIds[b.id];
      var isFocusSel = activeFocusBlk && activeFocusBlk.id === b.id;
      var colInfo = layoutMap[b.id] || { col: 0, totalCols: 1 };
      var leftExpr = colInfo.totalCols === 1 ? '6px' : 'calc(' + ((colInfo.col / colInfo.totalCols) * 100).toFixed(2) + '% + 4px)';
      var widthExpr = colInfo.totalCols === 1 ? 'calc(100% - 12px)' : 'calc(' + ((1 / colInfo.totalCols) * 100).toFixed(2) + '% - 8px)';

      var actionsHtml = [
        '<span class="rc-timebox-block-actions">',
        '  <button type="button" class="rc-tb-mini-btn" data-tb-focus="' + esc(b.id) + '" title="Mulai Fokus Pomodoro pada blok ini">▶</button>',
        '  <button type="button" class="rc-tb-mini-btn" data-tb-nudge="' + esc(b.id) + ':-30" title="Mundur 30m">-30m</button>',
        '  <button type="button" class="rc-tb-mini-btn" data-tb-nudge="' + esc(b.id) + ':30" title="Maju 30m">+30m</button>',
        '  <button type="button" class="rc-tb-mini-btn" data-tb-cycle-dur="' + esc(b.id) + '" title="Ubah durasi">' + dur + 'm</button>',
        '  <button type="button" class="rc-tb-mini-btn" data-tb-edit="' + esc(b.id) + '" title="Edit">' + (ic.edit || '✎') + '</button>',
        '  <button type="button" class="rc-tb-mini-btn is-danger" data-tb-delete="' + esc(b.id) + '" title="Hapus">' + (ic.close || '×') + '</button>',
        '</span>'
      ].join('');

      var bodyHtml;
      if (isCompact) {
        bodyHtml = [
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;height:100%;">',
          '  <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">',
          '    <button type="button" class="rc-rem-check' + (b.completed ? ' is-checked' : '') + '" style="width:16px;height:16px;" data-tb-toggle="' + esc(b.id) + '" aria-label="Selesai">' + (b.completed ? (ic.check || '✓') : '') + '</button>',
          '    <span class="tabular-nums" style="font-size:10.5px;font-weight:700;color:var(--label-secondary);flex-shrink:0;">' + minutesToHHMM(sMin) + '–' + minutesToHHMM(sMin + dur) + '</span>',
          '    <span data-tb-edit="' + esc(b.id) + '" style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;">' + esc(b.title) + '</span>',
          (isConflict ? '<span class="apple-pill pill-orange" style="padding:0 5px;font-size:9px;">Overlap Jam</span>' : ''),
          '  </div>',
          actionsHtml,
          '</div>'
        ].join('');
      } else {
        bodyHtml = [
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px;">',
          '  <div style="display:flex;align-items:flex-start;gap:7px;min-width:0;flex:1;">',
          '    <button type="button" class="rc-rem-check' + (b.completed ? ' is-checked' : '') + '" data-tb-toggle="' + esc(b.id) + '" aria-label="Selesai">' + (b.completed ? (ic.check || '✓') : '') + '</button>',
          '    <div style="min-width:0;flex:1;">',
          '      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:2px;">',
          '        <span class="tabular-nums" style="font-size:10.5px;font-weight:700;color:var(--label-secondary);">' + minutesToHHMM(sMin) + '–' + minutesToHHMM(sMin + dur) + '</span>',
          '        <span class="apple-pill ' + cm.pill + '" style="padding:0 5px;font-size:9.5px;">' + esc(cm.label) + '</span>',
          (isConflict ? '<span class="apple-pill pill-orange" style="padding:0 5px;font-size:9.5px;">Overlap Jam</span>' : ''),
          '      </div>',
          '      <div data-tb-edit="' + esc(b.id) + '" style="font-size:12.5px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;">' + esc(b.title) + '</div>',
          (dur >= 90 && b.notes ? '<div style="font-size:11px;color:var(--label-secondary);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(b.notes) + '</div>' : ''),
          '    </div>',
          '  </div>',
          actionsHtml,
          '</div>'
        ].join('');
      }

      return (
        '<div class="rc-timebox-block ' + cm.cls + (b.completed ? ' is-completed' : '') + (isCompact ? ' is-compact' : '') + (isConflict ? ' is-overlap' : '') + (isFocusSel ? ' is-active-focus' : '') + '" ' +
        'draggable="true" data-drag-tb-id="' + esc(b.id) + '" data-tb-block-id="' + esc(b.id) + '" ' +
        'style="top:' + topPx + 'px;height:' + heightPx + 'px;left:' + leftExpr + ';width:' + widthExpr + ';">' +
        bodyHtml +
        '<div class="rc-timebox-resize" data-tb-resize="' + esc(b.id) + '" title="Tarik atas/bawah untuk ubah durasi (kelipatan 30m)"></div>' +
        '</div>'
      );
    }).join('');

    /* Inline Quick-Create Popover from Click-and-Drag Draw */
    var inlineDrawHtml = '';
    if (_calState.inlineDraw && _calState.inlineDraw.date === sel) {
      var idraw = _calState.inlineDraw;
      var drawCatOpts = BLOCK_CATEGORIES.map(function (c) {
        return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
      }).join('');
      var drawTop = ((idraw.startMinute - TIMEBOX_START_MIN) / 30) * SLOT_HEIGHT_PX + 1;
      var drawHeight = Math.max(28, (idraw.durationMinutes / 30) * SLOT_HEIGHT_PX - 2);
      var popTop = Math.min(920, drawTop + drawHeight + 6);
      inlineDrawHtml = [
        '<div class="rc-tb-draw-preview" style="top:' + drawTop + 'px;height:' + drawHeight + 'px;">' + minutesToHHMM(idraw.startMinute) + '–' + minutesToHHMM(idraw.startMinute + idraw.durationMinutes) + ' (' + idraw.durationMinutes + 'm)</div>',
        '<form class="rc-tb-inline-pop" id="rc-tb-inline-form" style="top:' + popTop + 'px;">',
        '  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:7px;">',
        '    <span class="type-caption-2 tabular-nums" style="color:var(--accent-primary);">Blok Baru · ' + minutesToHHMM(idraw.startMinute) + '–' + minutesToHHMM(idraw.startMinute + idraw.durationMinutes) + ' (' + idraw.durationMinutes + 'm)</span>',
        '    <button type="button" class="apple-btn apple-btn-ghost apple-btn-sm" id="rc-tb-inline-cancel">Tutup</button>',
        '  </div>',
        '  <div style="display:flex;gap:6px;flex-wrap:wrap;">',
        '    <input type="text" id="rc-tb-inline-title" class="apple-input" style="flex:2;min-width:160px;min-height:32px;" placeholder="Ketik judul blok fokus lalu Enter…" required />',
        '    <select id="rc-tb-inline-cat" class="apple-select" style="flex:1;min-width:110px;min-height:32px;">' + drawCatOpts + '</select>',
        '    <button type="submit" class="apple-btn apple-btn-primary apple-btn-sm">Simpan</button>',
        '  </div>',
        '</form>'
      ].join('\n');
    }

    var now = new Date();
    var nowMins = now.getHours() * 60 + now.getMinutes();
    var showNowLine = sel === getAnchorTodayISO() && nowMins >= TIMEBOX_START_MIN && nowMins <= TIMEBOX_END_MIN;
    var nowTop = ((nowMins - TIMEBOX_START_MIN) / 30) * SLOT_HEIGHT_PX;

    var col2Html = [
      '<section class="rc-timebox-canvas">',
      '  <div style="padding:10px 14px;border-bottom:0.5px solid var(--separator);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;background:var(--bg-surface-secondary);">',
      '    <div>',
      '      <strong style="font-size:13.5px;">Kanvas 30-Menit (05:00–23:00)</strong>',
      '      <div class="type-footnote tabular-nums" style="color:var(--label-secondary);">' + esc(formatDateLongID(sel)) + ' · Drag-draw slot kosong atau tarik tepi bawah</div>',
      '    </div>',
      '    <span class="apple-pill pill-green tabular-nums">' + dayBlocks.length + ' blok · ' + formatHoursDecimalID(totalPlannedMin) + '</span>',
      '  </div>',
      editPanelHtml,
      '  <div class="rc-timebox-grid">',
      gutterHtml,
      '    <div style="position:relative;" id="rc-tb-drop-track">',
      slotsHtml,
      renderedBlocksHtml,
      inlineDrawHtml,
      (showNowLine ? '<div class="rc-cal-now-line" style="top:' + nowTop + 'px;"></div>' : ''),
      '    </div>',
      '  </div>',
      '</section>'
    ].join('\n');

    /* Column 3 (270px): Focus Ring SVG + Category Breakdown + Weekly Org Cap + Pomodoro */
    var col3Html = [
      '<aside class="rc-tb-right-panel">',
      renderTimeboxCol3Inner(storeState, sel, dayBlocks),
      '</aside>'
    ].join('\n');

    var allSavedBlocks = Array.isArray(storeState.timeboxBlocks) ? storeState.timeboxBlocks : [];
    var dateCountMap = {};
    allSavedBlocks.forEach(function (b) {
      if (b && b.date) dateCountMap[b.date] = (dateCountMap[b.date] || 0) + 1;
    });
    var scheduledDates = Object.keys(dateCountMap).sort();
    var scheduledStripHtml = scheduledDates.length > 0
      ? '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
          '<span class="type-caption-2" style="color:var(--label-secondary);">Blok Tersimpan (' + allSavedBlocks.length + '):</span>' +
          scheduledDates.map(function (dIso) {
            var isCur = dIso === sel;
            return '<button type="button" class="rc-filter-chip' + (isCur ? ' active' : '') + ' tabular-nums" style="height:24px;padding:0 9px;font-size:11px;" data-tb-jump-date="' + esc(dIso) + '">' + esc(formatDateShortID(dIso)) + ' (' + dateCountMap[dIso] + ')</button>';
          }).join('') +
        '</div>'
      : '';

    var mobTab = _calState.mobileTbTab === 'backlog' ? 'backlog' : 'canvas';
    var mobileDrawerBar = [
      '<div class="rc-tb-mobile-bar">',
      '  <div class="rc-segmented" id="rc-tb-mob-seg" style="width:100%;" role="tablist" aria-label="Panel Timebox Mobile">',
      '    <span class="rc-segmented-thumb" aria-hidden="true"></span>',
      '    <button type="button" role="tab" class="rc-segmented-btn' + (mobTab === 'canvas' ? ' active' : '') + '" data-tb-mob-tab="canvas" aria-selected="' + (mobTab === 'canvas' ? 'true' : 'false') + '" style="flex:1;">Kanvas Jam</button>',
      '    <button type="button" role="tab" class="rc-segmented-btn' + (mobTab === 'backlog' ? ' active' : '') + '" data-tb-mob-tab="backlog" aria-selected="' + (mobTab === 'backlog' ? 'true' : 'false') + '" style="flex:1;">Backlog &amp; Fokus (' + completedCount + '/' + dayBlocks.length + ')</button>',
      '  </div>',
      '</div>'
    ].join('\n');

    return [
      renderWeekStripHtml(byDate, storeState, false),
      scheduledStripHtml,
      templatesBarHtml,
      overlapBannerHtml,
      mobileDrawerBar,
      '<div class="rc-tb-studio-grid ' + (mobTab === 'backlog' ? 'is-mob-tab-backlog' : 'is-mob-tab-canvas') + '">',
      col1Html,
      col2Html,
      col3Html,
      '</div>'
    ].join('\n');
  }

  /* --------------------------------------------------------------------------
     Apple Sheet Modals (+ Add Event/Timebox, Auto Calendar .xlsx, Audit Tab 9, More Popover, Mobile Calendars Sheet)
     -------------------------------------------------------------------------- */
  function renderActiveModalHtml(allEvents, filteredEvents, storeState) {
    var modal = _calState.activeModal;
    if (!modal) return '';
    var ic = icons();

    if (modal.type === 'auto-xlsx') {
      var tab = modal.tab || _xlsxModalDraft.tab || 'upload';
      _xlsxModalDraft.tab = tab;
      var batches = loadXlsxBatches();

      var tabBarHtml = [
        '<div class="rc-xlsx-tabs" role="tablist">',
        '  <button type="button" class="rc-xlsx-tab-btn' + (tab === 'upload' ? ' active' : '') + '" data-xlsx-tab="upload">Unggah Template (.xlsx)</button>',
        '  <button type="button" class="rc-xlsx-tab-btn' + (tab === 'batches' ? ' active' : '') + '" data-xlsx-tab="batches">Riwayat Batch (' + batches.length + ')</button>',
        '</div>'
      ].join('');

      var bodyHtml = '';
      if (tab === 'upload') {
        var rows = _xlsxModalDraft.rows || [];
        var selectedRows = rows.filter(function (r) { return Boolean(_xlsxModalDraft.selectedIds[r.uid]) && r.status !== 'ERROR'; });
        var cntAgenda = selectedRows.filter(function (r) { return r.kind === 'event' || r.kind === 'both'; }).length;
        var cntTb = selectedRows.filter(function (r) { return r.kind === 'timebox' || r.kind === 'both'; }).length;
        var cntDup = rows.filter(function (r) { return r.status === 'DUPLICATE'; }).length;
        var cntErr = rows.filter(function (r) { return r.status === 'ERROR'; }).length;

        var errBanner = _xlsxModalDraft.parseError
          ? '<div class="rc-audit-banner rc-audit-warn" id="rc-xlsx-parse-error" style="margin-top:10px;border-color:color-mix(in srgb,var(--apple-red) 45%,transparent);background:color-mix(in srgb,var(--apple-red) 10%,transparent);color:var(--apple-red);"><strong>Gagal Membaca Template:</strong> ' + esc(_xlsxModalDraft.parseError) + '</div>'
          : '';

        var previewPanel = '';
        if (rows.length > 0) {
          var tableRowsHtml = rows.map(function (r) {
            var isChecked = Boolean(_xlsxModalDraft.selectedIds[r.uid]);
            var disabledAttr = r.status === 'ERROR' ? ' disabled' : '';
            var stPillCls = r.status === 'ERROR' ? 'pill-red' : (r.status === 'CONFLICT_INFO' ? 'pill-orange' : (r.status === 'DUPLICATE' || r.status === 'EXAMPLE' ? '' : 'pill-green'));
            var stTxt = r.status === 'ERROR' ? 'Error' : (r.status === 'CONFLICT_INFO' ? 'Info Tanggal' : (r.status === 'DUPLICATE' ? 'Duplikat' : (r.status === 'EXAMPLE' ? 'Contoh' : 'Siap')));
            var kindLbl = r.kind === 'both' ? 'Keduanya' : (r.kind === 'timebox' ? 'Timebox' : 'Agenda');
            var cm = catMeta(r.category);
            return (
              '<tr data-xlsx-row="' + esc(r.uid) + '">' +
              '  <td><input type="checkbox" data-xlsx-row-check="' + esc(r.uid) + '"' + (isChecked ? ' checked' : '') + disabledAttr + ' aria-label="Pilih ' + esc(r.title) + '" /></td>' +
              '  <td class="tabular-nums" style="white-space:nowrap;">' + esc(r.date || '-') + (r.startTime ? '<div style="font-size:10.5px;color:var(--label-secondary);">' + esc(r.startTime) + ' (' + r.duration + 'm)</div>' : '') + '</td>' +
              '  <td style="min-width:140px;"><div style="font-weight:600;color:var(--label-primary);">' + esc(r.title || '(Tanpa Judul)') + '</div><div style="font-size:10.5px;color:var(--label-secondary);">' + esc(kindLbl) + ' · <span style="color:' + cm.color + ';font-weight:600;">' + esc(r.category) + '</span>' + (r.noteMsg ? ' · ' + esc(r.noteMsg) : '') + '</div></td>' +
              '  <td class="rc-xlsx-col-src" style="font-size:11px;color:var(--label-secondary);">' + esc(r.source) + '</td>' +
              '  <td style="white-space:nowrap;"><span class="apple-pill ' + stPillCls + '" style="font-size:10.5px;padding:1px 7px;">' + esc(stTxt) + '</span></td>' +
              '</tr>'
            );
          }).join('');

          previewPanel = [
            '<div class="rc-xlsx-preview-wrap" id="rc-xlsx-preview-panel">',
            '  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">',
            '    <strong style="font-size:13px;">LANGKAH 3: PREVIEW (' + esc(_xlsxModalDraft.fileName) + ')</strong>',
            '    <div style="display:flex;flex-wrap:wrap;gap:5px;">',
            '      <span class="apple-pill pill-green tabular-nums" id="rc-xlsx-cnt-ready">' + selectedRows.length + ' Siap Masuk</span>',
            '      <span class="apple-pill pill-blue tabular-nums">' + cntAgenda + ' Agenda</span>',
            '      <span class="apple-pill pill-indigo tabular-nums">' + cntTb + ' Timebox</span>',
            '      <span class="apple-pill pill-orange tabular-nums">' + cntDup + ' Duplikat</span>',
            '      <span class="apple-pill ' + (cntErr > 0 ? 'pill-red' : '') + ' tabular-nums">' + cntErr + ' Error</span>',
            '    </div>',
            '  </div>',
            '  <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;color:var(--label-secondary);">',
            '    <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="rc-xlsx-skip-ex"' + (_xlsxModalDraft.skipExamples ? ' checked' : '') + ' /><span>Lewati baris [CONTOH] bawaan</span></label>',
            '    <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" id="rc-xlsx-skip-dup"' + (_xlsxModalDraft.skipDuplicates ? ' checked' : '') + ' /><span>Lewati duplikat tanggal &amp; judul</span></label>',
            '  </div>',
            '  <div class="rc-xlsx-table-scroll">',
            '    <table class="rc-xlsx-table" aria-label="Preview Jadwal Template Excel">',
            '      <thead><tr><th></th><th>Tanggal &amp; Jam</th><th>Judul, Tipe &amp; Kategori</th><th class="rc-xlsx-col-src">Sumber</th><th>Status</th></tr></thead>',
            '      <tbody>' + tableRowsHtml + '</tbody>',
            '    </table>',
            '  </div>',
            '  <div style="display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap;">',
            '    <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-cal-modal-close>Batal</button>',
            '    <button type="button" class="apple-btn apple-btn-primary" id="rc-xlsx-commit-btn"' + (selectedRows.length === 0 ? ' disabled' : '') + '>Tambahkan ' + selectedRows.length + ' Agenda ke Kalender</button>',
            '  </div>',
            '</div>'
          ].join('\n');
        }

        bodyHtml = [
          '<div class="rc-xlsx-step-card">',
          '  <div class="type-caption-2" style="color:var(--accent-primary);margin-bottom:6px;">LANGKAH 1: UNDUH TEMPLATE WAJIB</div>',
          '  <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">',
          '    <div style="display:flex;align-items:center;gap:10px;min-width:0;">',
          '      <span style="width:36px;height:36px;border-radius:10px;background:color-mix(in srgb,#248A3D 14%,transparent);color:#248A3D;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;">' + (ic.spreadsheet || '') + '</span>',
          '      <div style="min-width:0;">',
          '        <strong style="font-size:13px;display:block;color:var(--label-primary);">RESTU_COMPASS_Template_Agenda.xlsx</strong>',
          '        <span class="type-footnote" style="color:var(--label-secondary);">2 Sheet (Template_Agenda + Panduan_Isi) · Dropdown Kategori &amp; Prioritas siap pakai</span>',
          '      </div>',
          '    </div>',
          '    <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" id="rc-xlsx-download-tpl-btn">' + (ic.download || '') + '<span>Unduh Template (.xlsx)</span></button>',
          '  </div>',
          '</div>',
          '<div class="type-caption-2" style="color:var(--label-secondary);margin:8px 0 6px 0;">LANGKAH 2: UNGGAH TEMPLATE YANG SUDAH DIISI</div>',
          '<div class="rc-xlsx-dropzone" id="rc-xlsx-dropzone">',
          '  <input type="file" id="rc-xlsx-file-input" accept=".xlsx" style="display:none;" />',
          '  <div style="color:var(--accent-primary);margin-bottom:6px;display:inline-flex;">' + (ic.upload || '') + '</div>',
          '  <div style="font-weight:600;font-size:13.5px;color:var(--label-primary);">Tarik &amp; lepas file .xlsx di sini, atau klik pilih file</div>',
          '  <div class="type-footnote" style="color:var(--label-secondary);margin:4px 0 10px 0;">Mendukung simpanan Microsoft Excel, Google Sheets, LibreOffice &amp; Numbers (maks 5 MB)</div>',
          '  <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" id="rc-xlsx-pick-file-btn">Pilih File .xlsx</button>',
          '</div>',
          errBanner,
          previewPanel
        ].join('\n');
      } else {
        if (batches.length === 0) {
          bodyHtml = '<div class="apple-tile" style="padding:20px;text-align:center;color:var(--label-secondary);font-size:13px;">Belum ada riwayat batch .xlsx yang diotomatisasi.</div>';
        } else {
          bodyHtml = '<div style="display:flex;flex-direction:column;gap:8px;max-height:360px;overflow-y:auto;">' + batches.map(function (bt) {
            var evC = Array.isArray(bt.eventIds) ? bt.eventIds.length : 0;
            var tbC = Array.isArray(bt.timeboxIds) ? bt.timeboxIds.length : 0;
            var isArmed = _xlsxModalDraft.armedBatchId === bt.batchId;
            return (
              '<div class="apple-tile" style="padding:11px 13px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">' +
              '  <div style="min-width:0;">' +
              '    <strong style="font-size:13px;display:block;color:var(--label-primary);">' + esc(bt.fileName) + '</strong>' +
              '    <div class="type-footnote tabular-nums" style="color:var(--label-secondary);">' + esc(String(bt.importedAt || '').slice(0, 16).replace('T', ' ')) + ' · ' + evC + ' Agenda, ' + tbC + ' Timebox (' + esc(bt.firstDate || '') + ')</div>' +
              '  </div>' +
              '  <button type="button" class="apple-btn ' + (isArmed ? 'apple-btn-danger' : 'apple-btn-secondary') + ' apple-btn-sm" data-xlsx-batch-del="' + esc(bt.batchId) + '">' + (isArmed ? 'Yakin Hapus?' : 'Hapus Batch Ini') + '</button>' +
              '</div>'
            );
          }).join('') + '</div>';
        }
      }

      return [
        '<div class="rc-cal-modal-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card rc-xlsx-modal-card" role="dialog" aria-modal="true" aria-label="Add Calendar Automatic (.xlsx)">',
        '    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">',
        '      <div>',
        '        <div class="type-caption-2" style="color:var(--accent-primary);">AUTO-SCHEDULER ENGINE · TEMPLATE EXCEL (.XLSX)</div>',
        '        <h3 class="type-title-3" style="margin-top:2px;">Add Calendar Automatic</h3>',
        '        <div class="type-footnote" style="color:var(--label-secondary);margin-top:2px;">Isi banyak agenda dalam 1 template .xlsx, unggah, lalu pindah-pindahkan langsung di Kalender &amp; Timebox Studio.</div>',
        '      </div>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" data-cal-modal-close aria-label="Tutup">' + (ic.close || '×') + '</button>',
        '    </div>',
        tabBarHtml,
        bodyHtml,
        '  </div>',
        '</div>'
      ].join('\n');
    }

    if (modal.type === 'template-confirm') {
      var tplObj = DAILY_TEMPLATES.filter(function (t) { return t.id === modal.templateId; })[0];
      return [
        '<div class="rc-cal-modal-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card" role="dialog" aria-modal="true" aria-label="Terapkan Template Harian">',
        '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">',
        '      <h3 class="type-title-3">' + esc(tplObj ? tplObj.name : 'Terapkan Template') + '</h3>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" data-cal-modal-close aria-label="Tutup">' + (ic.close || '×') + '</button>',
        '    </div>',
        '    <p class="type-footnote" style="color:var(--label-secondary);margin-bottom:14px;">Tanggal ' + esc(formatDateShortID(modal.date || _calState.selectedDate)) + ' sudah berisi blok terjadwal. Pilih cara penerapan:</p>',
        '    <div style="display:flex;flex-direction:column;gap:8px;">',
        '      <button type="button" class="rc-cal-choice-btn" data-tpl-apply-mode="append" data-tpl-id="' + esc(modal.templateId) + '">',
        '        <div><strong>Tambahkan di Slot Kosong</strong><div class="type-footnote" style="color:var(--label-secondary);">Blok yang sudah ada tetap aman</div></div>',
        '      </button>',
        '      <button type="button" class="rc-cal-choice-btn" data-tpl-apply-mode="replace" data-tpl-id="' + esc(modal.templateId) + '">',
        '        <div><strong style="color:var(--apple-red);">Ganti Seluruh Blok Hari Ini</strong><div class="type-footnote" style="color:var(--label-secondary);">Ganti blok hari ini dengan susunan template atomik</div></div>',
        '      </button>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    if (modal.type === 'mobile-tb-backlog') {
      var mSel = _calState.selectedDate;
      var mDayBlocks = getBlocksForDate(storeState, mSel);
      var mBacklog = buildBacklogItems(storeState);
      var mFreeLabel = minutesToHHMM(findFirstFreeSlot(mDayBlocks, 60));
      return [
        '<div class="rc-cal-modal-backdrop rc-cal-sheet-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card rc-cal-sheet-card" role="dialog" aria-modal="true" aria-label="Task Backlog Timebox">',
        '    <div style="width:38px;height:4.5px;border-radius:9999px;background:var(--label-tertiary);margin:0 auto 10px auto;opacity:0.6;"></div>',
        '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">',
        '      <strong class="type-headline">Timebox &amp; Backlog</strong>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-cal-modal-close>Tutup</button>',
        '    </div>',
        '    <div style="display:flex;flex-direction:column;gap:12px;">' + renderTimeboxCol1Inner(storeState, mBacklog, mFreeLabel) + '</div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    if (modal.type === 'mobile-tb-focus') {
      var mfSel = _calState.selectedDate;
      var mfDayBlocks = getBlocksForDate(storeState, mfSel);
      return [
        '<div class="rc-cal-modal-backdrop rc-cal-sheet-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card rc-cal-sheet-card" role="dialog" aria-modal="true" aria-label="Focus Ring & Pomodoro">',
        '    <div style="width:38px;height:4.5px;border-radius:9999px;background:var(--label-tertiary);margin:0 auto 10px auto;opacity:0.6;"></div>',
        '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">',
        '      <strong class="type-headline">Focus Ring, Org Cap &amp; Pomodoro</strong>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-cal-modal-close>Tutup</button>',
        '    </div>',
        '    <div style="display:flex;flex-direction:column;gap:12px;">' + renderTimeboxCol3Inner(storeState, mfSel, mfDayBlocks) + '</div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    if (modal.type === 'add') {
      var kind = modal.kind || (_calState.mode === 'timebox' ? 'timebox' : 'event');
      var timeOpts = [];
      for (var m = TIMEBOX_START_MIN; m <= 1350; m += 30) {
        var val = minutesToHHMM(m);
        timeOpts.push('<option value="' + val + '"' + (val === '09:00' ? ' selected' : '') + '>' + val + '</option>');
      }
      var catOpts = (kind === 'timebox' ? BLOCK_CATEGORIES : ['Lomba', 'Sertifikasi', 'Beasiswa', 'Organisasi', 'Magang', 'Rekrutmen', 'Skripsi']).map(function (c) {
        return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
      }).join('');

      return [
        '<div class="rc-cal-modal-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card" role="dialog" aria-modal="true" aria-label="Tambah Agenda atau Timebox">',
        '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">',
        '      <div>',
        '        <div class="type-caption-2" style="color:var(--accent-primary);">Apple Calendar Sheet</div>',
        '        <h3 class="type-title-3" style="margin-top:2px;">Tambah ' + (kind === 'timebox' ? 'Blok Timebox' : 'Agenda Karier') + '</h3>',
        '      </div>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" data-cal-modal-close aria-label="Tutup">' + (ic.close || '×') + '</button>',
        '    </div>',
        '    <div class="rc-segmented" style="width:100%;margin-bottom:14px;">',
        '      <button type="button" class="rc-segmented-btn' + (kind === 'timebox' ? ' active' : '') + '" style="flex:1;" data-modal-kind="timebox">Blok Timebox (Jam)</button>',
        '      <button type="button" class="rc-segmented-btn' + (kind === 'event' ? ' active' : '') + '" style="flex:1;" data-modal-kind="event">Milestone Kalender</button>',
        '    </div>',
        '    <form id="rc-cal-add-modal-form" data-kind="' + kind + '" style="display:flex;flex-direction:column;gap:11px;">',
        '      <div>',
        '        <label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Judul</label>',
        '        <input type="text" id="rc-modal-title" class="apple-input" required placeholder="' + (kind === 'timebox' ? 'Misal: Deep Work KBMK / Latihan SKD' : 'Misal: Semifinal Lomba Karya Tulis') + '" />',
        '      </div>',
        '      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">',
        '        <div>',
        '          <label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Tanggal</label>',
        '          <input type="date" id="rc-modal-date" class="apple-input tabular-nums" required value="' + esc(_calState.selectedDate) + '" />',
        '        </div>',
        '        <div>',
        '          <label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Kategori</label>',
        '          <select id="rc-modal-cat" class="apple-select">' + catOpts + '</select>',
        '        </div>',
        '      </div>',
        (kind === 'timebox'
          ? '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
            '  <div><label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Jam Mulai</label><select id="rc-modal-start" class="apple-select tabular-nums">' + timeOpts.join('') + '</select></div>' +
            '  <div><label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Durasi</label><select id="rc-modal-dur" class="apple-select tabular-nums"><option value="30">30 menit</option><option value="60" selected>60 menit</option><option value="90">90 menit</option><option value="120">120 menit</option><option value="180">180 menit</option></select></div>' +
            '</div>'
          : '<div style="display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:8px;">' +
            '  <div><label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Sumber</label><select id="rc-modal-source" class="apple-select"><option value="Restu Pribadi">Restu Pribadi</option><option value="Tim Insan Airlangga">Tim Insan Airlangga</option><option value="Sinergi Tim+Restu">Sinergi Tim+Restu</option></select></div>' +
            '  <div><label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Urgensi</label><select id="rc-modal-urg" class="apple-select tabular-nums"><option value="5">5 / 5</option><option value="4" selected>4 / 5</option><option value="3">3 / 5</option></select></div>' +
            '  <div><label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Impact</label><select id="rc-modal-imp" class="apple-select tabular-nums"><option value="5">5 / 5</option><option value="4" selected>4 / 5</option><option value="3">3 / 5</option></select></div>' +
            '</div>'),
        '      <div>',
        '        <label class="type-footnote" style="display:block;margin-bottom:4px;color:var(--label-secondary);">Catatan / Deliverable</label>',
        '        <textarea id="rc-modal-notes" class="apple-textarea" style="min-height:62px;" placeholder="Target output atau detail persiapan…"></textarea>',
        '      </div>',
        '      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">',
        '        <button type="button" class="apple-btn apple-btn-secondary" data-cal-modal-close>Batal</button>',
        '        <button type="submit" class="apple-btn apple-btn-primary">Simpan</button>',
        '      </div>',
        '    </form>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    if (modal.type === 'audit') {
      var audit = data().auditLog || data().conflictAudit || {};
      var conflicts = Array.isArray(audit.scheduleConflicts) ? audit.scheduleConflicts : [];
      var dups = Array.isArray(audit.duplications) ? audit.duplications : [];
      var focusDateNote = modal.date && RESOLVED_AUDIT_DATES[modal.date] ? RESOLVED_AUDIT_DATES[modal.date] : null;
      return [
        '<div class="rc-cal-modal-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card" role="dialog" aria-modal="true" aria-label="Audit Integrasi & Bentrok Tab 9">',
        '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">',
        '      <div>',
        '        <div class="type-caption-2" style="color:var(--accent-primary);">Audit Integrasi Tab 9</div>',
        '        <h3 class="type-title-3" style="margin-top:2px;">0 Duplikasi • 0 Bentrok Harian</h3>',
        '      </div>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" data-cal-modal-close aria-label="Tutup">' + (ic.close || '×') + '</button>',
        '    </div>',
        (focusDateNote
          ? '<div class="rc-audit-banner rc-audit-ok" style="margin-bottom:12px;"><div><strong style="color:var(--accent-primary);">✓ ' + esc(formatDateLongID(modal.date)) + '</strong><div style="margin-top:3px;font-size:12.5px;">' + esc(focusDateNote.note) + '</div></div></div>'
          : ''),
        '    <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:6px;">Resolusi Bentrok Harian (' + conflicts.length + ')</div>',
        '    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">',
        conflicts.map(function (c) {
          return (
            '<div class="apple-tile" style="padding:10px 12px;border-left:3.5px solid var(--accent-primary);">' +
            '  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;">' +
            '    <strong style="font-size:12.5px;">' + esc(c.conflict) + '</strong>' +
            '    <span class="apple-pill pill-green tabular-nums" style="flex-shrink:0;font-size:10px;">U' + c.urgency + ' · I' + c.impact + '</span>' +
            '  </div>' +
            '  <div class="tabular-nums" style="font-size:11.5px;color:var(--accent-primary);font-weight:600;">Final: ' + esc(c.finalSchedule) + '</div>' +
            '  <div style="font-size:11.5px;color:var(--label-secondary);margin-top:2px;">' + esc(c.impactNote) + '</div>' +
            '</div>'
          );
        }).join(''),
        '    </div>',
        '    <div class="type-caption-2" style="color:var(--label-secondary);margin-bottom:6px;">Resolusi Duplikasi Lintas-Tab (' + dups.length + ')</div>',
        '    <div style="display:flex;flex-direction:column;gap:7px;">',
        dups.map(function (dp) {
          return (
            '<div class="apple-tile" style="padding:9px 11px;">' +
            '  <div style="font-size:12.5px;font-weight:600;">' + esc(dp.item) + '</div>' +
            '  <div style="font-size:11px;color:var(--apple-blue);font-weight:600;margin-top:2px;">' + esc(dp.decision) + ' (' + esc(dp.restuTimeline) + ')</div>' +
            '  <div style="font-size:11px;color:var(--label-secondary);margin-top:2px;">' + esc(dp.rationale) + '</div>' +
            '</div>'
          );
        }).join(''),
        '    </div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    if (modal.type === 'day-more') {
      var iso = modal.date;
      var evs = filteredEvents.filter(function (e) { return e.date === iso; });
      var tbs = getVisibleTimeboxBlocks(storeState, true).filter(function (b) { return b.date === iso; });
      return [
        '<div class="rc-cal-modal-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card" role="dialog" aria-modal="true" aria-label="Semua Agenda Tanggal">',
        '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">',
        '      <div>',
        '        <div class="type-caption-2" style="color:var(--label-secondary);">Agenda Lengkap</div>',
        '        <h3 class="type-title-3">' + esc(formatDateLongID(iso)) + '</h3>',
        '      </div>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-icon" data-cal-modal-close aria-label="Tutup">' + (ic.close || '×') + '</button>',
        '    </div>',
        '    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">',
        evs.map(function (ev) {
          var cm = catMeta(ev.category);
          return (
            '<button type="button" class="apple-tile" data-inspect-cal="' + esc(ev.id) + '" style="width:100%;text-align:left;border-left:3.5px solid ' + cm.color + ';cursor:pointer;">' +
            '  <div style="font-size:11px;font-weight:700;color:' + cm.color + ';">' + esc(cm.label) + ' · ' + esc(ev.source || '') + '</div>' +
            '  <div style="font-size:13px;font-weight:600;">' + esc(ev.title) + '</div>' +
            '</button>'
          );
        }).join(''),
        tbs.map(function (tb) {
          return (
            '<button type="button" class="apple-tile" data-open-tb-date="' + iso + '" style="width:100%;text-align:left;border-left:3.5px solid #248A3D;cursor:pointer;">' +
            '  <div class="tabular-nums" style="font-size:11px;font-weight:700;color:var(--accent-primary);">Timebox · ' + minutesToHHMM(tb.startMinute) + ' (' + (tb.durationMinutes || 60) + 'm)</div>' +
            '  <div style="font-size:13px;font-weight:600;">' + esc(tb.title) + '</div>' +
            '</button>'
          );
        }).join(''),
        '    </div>',
        '    <div style="display:flex;gap:8px;justify-content:flex-end;">',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-open-day="' + iso + '">Buka Day View</button>',
        '      <button type="button" class="apple-btn apple-btn-primary apple-btn-sm" data-open-tb-date="' + iso + '">Buka Timebox</button>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    if (modal.type === 'mobile-cals') {
      return [
        '<div class="rc-cal-modal-backdrop rc-cal-sheet-backdrop" id="rc-cal-modal-backdrop">',
        '  <div class="rc-cal-modal-card rc-cal-sheet-card" role="dialog" aria-modal="true" aria-label="Calendars & Filters">',
        '    <div style="width:38px;height:4.5px;border-radius:9999px;background:var(--label-tertiary);margin:0 auto 10px auto;opacity:0.6;"></div>',
        '    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">',
        '      <strong class="type-headline">Calendars &amp; Filter</strong>',
        '      <button type="button" class="apple-btn apple-btn-secondary apple-btn-sm" data-cal-modal-close>Selesai</button>',
        '    </div>',
        '    <div style="display:flex;flex-direction:column;gap:14px;">' + renderMiniSidebarContent(allEvents, filteredEvents, storeState) + '</div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }

    return '';
  }

  /* --------------------------------------------------------------------------
     Template Application, Auto-Rapikan & Programmatic Add
     -------------------------------------------------------------------------- */
  function addTimeboxBlockProgrammatic(blockObj, storeOverride) {
    var s = storeRef(storeOverride || _lastRenderedStore);
    if (!blockObj) return null;
    var dateIso = String(blockObj.date || _calState.selectedDate).slice(0, 10);
    if (global.RC_CAL_DB && !global.RC_CAL_DB.isValidIsoDate(dateIso)) {
      toast('Tanggal timebox tidak valid (cek tahun kabisat)', 'warning');
      return null;
    }
    var normalized = Object.assign({
      date: dateIso,
      startMinute: 540,
      durationMinutes: 60,
      title: 'Blok Fokus Karier',
      category: 'Sertifikasi',
      notes: '',
      completed: false,
      updatedAt: Date.now()
    }, blockObj);

    var created = null;
    if (s && typeof s.addTimeboxBlock === 'function') {
      if (_lastRenderedRoot) {
        mutateAndSync(_lastRenderedRoot, s, function () {
          created = s.addTimeboxBlock(normalized);
        });
      } else {
        created = s.addTimeboxBlock(normalized);
      }
      if (created && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxAdded(created);
    }
    return created;
  }

  function applyTemplate(templateKey, dateStrOrStore, maybeStore, modeOverride) {
    var dateStr = _calState.selectedDate;
    var storeArg = maybeStore || _lastRenderedStore;
    if (typeof dateStrOrStore === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStrOrStore)) {
      dateStr = dateStrOrStore;
    } else if (dateStrOrStore && typeof dateStrOrStore === 'object') {
      storeArg = dateStrOrStore;
    }

    var tpl = DAILY_TEMPLATES.filter(function (t) {
      return t.id === templateKey || (t.aliases && t.aliases.indexOf(templateKey) !== -1);
    })[0];
    var s = storeRef(storeArg);
    if (!tpl || !s || typeof s.addTimeboxBlock !== 'function') return [];

    var isReplace = modeOverride === 'replace';
    var existingDay = isReplace ? [] : getBlocksForDate(getStoreState(s), dateStr).slice();
    var now = Date.now();
    var added = [];

    tpl.blocks.forEach(function (blk, idx) {
      var simulatedList = existingDay.concat(added);
      var desired = blk.startMinute;
      var dur = blk.durationMinutes;
      var clash = simulatedList.some(function (existing) {
        var eStart = Number(existing.startMinute) || 0;
        var eEnd = eStart + (Number(existing.durationMinutes || existing.durationMin) || 60);
        return Math.max(desired, eStart) < Math.min(desired + dur, eEnd);
      });
      var finalStart = clash ? findFirstFreeSlot(simulatedList, dur) : desired;
      added.push({
        id: 'TB-' + now + '-' + idx + '-' + Math.random().toString(36).slice(2, 5),
        date: dateStr,
        startMinute: finalStart,
        durationMinutes: dur,
        title: blk.title,
        category: blk.category,
        notes: blk.notes || '',
        completed: false,
        updatedAt: now
      });
    });

    if (isReplace && typeof s.batchReplaceTimeboxDate === 'function') {
      added = s.batchReplaceTimeboxDate(dateStr, added);
    } else if (typeof s.addTimeboxBlock === 'function') {
      added = added.map(function (b) { return s.addTimeboxBlock(b); });
    }

    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.onTimeboxBatch === 'function') {
      global.RC_CAL_DB.onTimeboxBatch(added, isReplace ? dateStr : null, 'template');
    }

    toast('Template "' + tpl.name + '" diterapkan pada ' + formatDateShortID(dateStr));
    return added;
  }

  function resolveOverlaps(store, dateOverride) {
    var s = storeRef(store || _lastRenderedStore);
    if (!s || typeof s.updateTimeboxBlock !== 'function') return 0;
    var sel = dateOverride || _calState.selectedDate;
    var blocks = getBlocksForDate(getStoreState(s), sel);

    var ranked = blocks.slice().sort(function (a, b) {
      var pa = CATEGORY_PRIORITY[a.category] || 4;
      var pb = CATEGORY_PRIORITY[b.category] || 4;
      if (pa !== pb) return pb - pa;
      if (a.startMinute !== b.startMinute) return a.startMinute - b.startMinute;
      return String(a.id).localeCompare(String(b.id));
    });

    var placed = [];
    var moved = 0;
    var patchMap = {};
    var now = Date.now();

    ranked.forEach(function (b) {
      var start = Number(b.startMinute) || 540;
      var dur = Number(b.durationMinutes || b.durationMin) || 60;
      var clashes = placed.some(function (p) {
        return Math.max(start, p.start) < Math.min(start + dur, p.end);
      });
      if (clashes) {
        var fakeBlocks = placed.map(function (p) {
          return { startMinute: p.start, durationMinutes: p.end - p.start };
        });
        var nextStart = findFirstFreeSlot(fakeBlocks, dur);
        placed.push({ start: nextStart, end: nextStart + dur });
        patchMap[b.id] = { startMinute: nextStart, updatedAt: now };
        moved++;
      } else {
        placed.push({ start: start, end: start + dur });
      }
    });

    if (moved > 0) {
      if (typeof s.batchUpdateTimeboxPositions === 'function') {
        s.batchUpdateTimeboxPositions(patchMap);
      } else {
        Object.keys(patchMap).forEach(function (bid) {
          s.updateTimeboxBlock(bid, patchMap[bid]);
        });
      }
      var updatedDayBlocks = getBlocksForDate(getStoreState(s), sel);
      if (global.RC_CAL_DB && typeof global.RC_CAL_DB.onTimeboxBatch === 'function') {
        global.RC_CAL_DB.onTimeboxBatch(updatedDayBlocks, null, 'auto_rapikan');
      }
      toast(moved + ' blok overlap dirapikan otomatis ke slot kosong');
    }
    return moved;
  }

  /* --------------------------------------------------------------------------
     Main View Renderer & Event Delegation
     -------------------------------------------------------------------------- */
  function renderViewBodyHtml(allEvents, filteredEvents, storeState) {
    if (_calState.mode === 'timebox') {
      return renderTimeboxMode(storeState);
    }

    var modeHtml = '';
    if (_calState.mode === 'year') modeHtml = renderYearMode(filteredEvents, storeState);
    else if (_calState.mode === 'week') modeHtml = renderWeekMode(filteredEvents, storeState);
    else if (_calState.mode === 'day') modeHtml = renderDayMode(filteredEvents, storeState);
    else modeHtml = renderMonthMode(filteredEvents, storeState);

    var sidebarCls = 'rc-cal-sidebar' + (_calState.sidebarOpen ? '' : ' is-collapsed');
    return [
      '<div class="rc-cal-shell">',
      '  <aside class="' + sidebarCls + '" aria-label="Kalender & Filter">',
      renderMiniSidebarContent(allEvents, filteredEvents, storeState),
      '  </aside>',
      '  <div class="rc-cal-main">',
      modeHtml,
      '  </div>',
      '</div>'
    ].join('\n');
  }

  function renderCalendarView(rootEl, store, opts) {
    if (!rootEl) return;
    _renderEpoch++;
    injectCalendarStyles();
    ensureEscapeHandler();
    hydratePomoFromDB();
    if (opts) applyIncomingNavOpts(opts);

    _lastRenderedRoot = rootEl;
    _lastRenderedStore = store;

    if (!_calRemoteListenerBound && typeof window !== 'undefined') {
      _calRemoteListenerBound = true;
      window.addEventListener('rc:cal:remote-updated', function () {
        if (_lastRenderedRoot && document.body && document.body.contains(_lastRenderedRoot)) {
          renderBodyOnly(_lastRenderedRoot, _lastRenderedStore);
        }
      });
    }

    if (global.RC_CAL_DB && typeof global.RC_CAL_DB.syncFromCloud === 'function') {
      global.RC_CAL_DB.syncFromCloud({ reason: 'mount' });
      if (!_calPollTimer) {
        var cfgPoll = (global.RC_SYNC && typeof global.RC_SYNC.getConfig === 'function') ? (global.RC_SYNC.getConfig() || {}) : {};
        var pollMs = cfgPoll.adapter === 'gas' ? 8000 : 2400;
        _calPollTimer = setInterval(function () {
          if (typeof document !== 'undefined' && document.visibilityState === 'visible' && _lastRenderedRoot && document.body && document.body.contains(_lastRenderedRoot)) {
            global.RC_CAL_DB.syncFromCloud({ reason: 'poll' });
          }
        }, pollMs);
      }
    }

    var st = getStoreState(store);
    var allEvents = getAllCalendarEvents();
    var filteredEvents = getFilteredCalendarEvents(st);

    RC_SAFE_DOM.setSafeHtml(rootEl, [
      '<div class="rc-cal-module">',
      renderTopBar(st, filteredEvents),
      '  <div id="rc-cal-body">',
      renderViewBodyHtml(allEvents, filteredEvents, st),
      '  </div>',
      '</div>'
    ].join('\n'));

    var calModalHost = getCalModalHost();
    RC_SAFE_DOM.setSafeHtml(calModalHost, renderActiveModalHtml(allEvents, filteredEvents, st));
    if (global.RC_MOTION) {
      global.RC_MOTION.setSheetDepth(Boolean(_calState.activeModal), 'cal-modal');
    }

    bindChromeEvents(rootEl, store);
    bindBodyEvents(rootEl, store);
    bindModalEvents(rootEl, store);
    if (_pomo.running && !_pomo.intervalId) {
      _pomo.intervalId = setInterval(checkPomoCompletionAndRender, 1000);
    }
  }

  var _calModalCloseTimer = 0;
  function getCalModalHost() {
    var host = document.getElementById('rc-cal-modal-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'rc-cal-modal-host';
      document.body.appendChild(host);
    } else if (host.parentNode !== document.body) {
      document.body.appendChild(host);
    }
    return host;
  }

  function renderBodyOnly(rootEl, store) {
    var bodyEl = rootEl.querySelector('#rc-cal-body');
    var modalHost = getCalModalHost();
    if (!bodyEl) {
      renderCalendarView(rootEl, store);
      return;
    }
    var st = getStoreState(store);
    var allEvents = getAllCalendarEvents();
    var filteredEvents = getFilteredCalendarEvents(st);

    RC_SAFE_DOM.setSafeHtml(bodyEl, renderViewBodyHtml(allEvents, filteredEvents, st));
    if (modalHost) {
      RC_SAFE_DOM.setSafeHtml(modalHost, renderActiveModalHtml(allEvents, filteredEvents, st));
      if (global.RC_MOTION) {
        global.RC_MOTION.setSheetDepth(Boolean(_calState.activeModal), 'cal-modal');
      }
    }

    var periodEl = rootEl.querySelector('#rc-cal-period-label');
    if (periodEl) RC_SAFE_DOM.setSafeHtml(periodEl, getPeriodLabelHtml());
    var semEl = rootEl.querySelector('.rc-cal-sem-pill');
    if (semEl) {
      var sp = parseISO(_calState.selectedDate);
      semEl.textContent = getSemesterLabel(sp.y, sp.m);
    }

    bindBodyEvents(rootEl, store);
    bindModalEvents(rootEl, store);
  }

  function closeCalModalAnimated(rootEl, store) {
    clearTimeout(_calModalCloseTimer);
    var modalHost = document.getElementById('rc-cal-modal-host');
    var backdrop = modalHost ? modalHost.querySelector('#rc-cal-modal-backdrop') : document.getElementById('rc-cal-modal-backdrop');
    _calState.activeModal = null;
    if (backdrop && global.RC_MOTION && !(typeof global.RC_MOTION.isReducedMotion === 'function' && global.RC_MOTION.isReducedMotion())) {
      backdrop.classList.add('is-leaving');
      _calModalCloseTimer = setTimeout(function () {
        if (_calState.activeModal === null) {
          var mh = document.getElementById('rc-cal-modal-host');
          if (mh) RC_SAFE_DOM.clearEl(mh);
          if (global.RC_MOTION) global.RC_MOTION.setSheetDepth(false, 'cal-modal');
        }
      }, 175);
      return;
    }
    if (modalHost) RC_SAFE_DOM.clearEl(modalHost);
    if (global.RC_MOTION) global.RC_MOTION.setSheetDepth(false, 'cal-modal');
  }

  function renderModalOnly(rootEl, store) {
    clearTimeout(_calModalCloseTimer);
    var modalHost = getCalModalHost();
    var st = getStoreState(store);
    var allEvents = getAllCalendarEvents();
    var filteredEvents = getFilteredCalendarEvents(st);
    RC_SAFE_DOM.setSafeHtml(modalHost, renderActiveModalHtml(allEvents, filteredEvents, st));
    if (global.RC_MOTION) {
      global.RC_MOTION.setSheetDepth(Boolean(_calState.activeModal), 'cal-modal');
    }
    bindModalEvents(rootEl, store);
  }

  function bindModalEvents(rootEl, store) {
    var s = storeRef(store);
    var mScope = getCalModalHost();
    var backdrop = mScope.querySelector('#rc-cal-modal-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', function (ev) {
        if (ev.target === backdrop) {
          closeCalModalAnimated(rootEl, store);
        }
      });
    }

    mScope.querySelectorAll('[data-cal-modal-close]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeCalModalAnimated(rootEl, store);
      });
    });

    mScope.querySelectorAll('[data-xlsx-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextTab = btn.getAttribute('data-xlsx-tab') || 'upload';
        _xlsxModalDraft.tab = nextTab;
        _xlsxModalDraft.armedBatchId = null;
        _calState.activeModal = { type: 'auto-xlsx', tab: nextTab };
        renderModalOnly(rootEl, store);
      });
    });

    var dlTplBtn = mScope.querySelector('#rc-xlsx-download-tpl-btn');
    if (dlTplBtn) {
      dlTplBtn.addEventListener('click', function () {
        if (!global.RC_XLSX_ENGINE || typeof global.RC_XLSX_ENGINE.downloadTemplate !== 'function') {
          toast('Mesin template .xlsx belum tersedia', 'error');
          return;
        }
        var fname = global.RC_XLSX_ENGINE.downloadTemplate();
        toast('Template ' + fname + ' diunduh. Isi di Excel/Sheets lalu unggah ke sini.', 'success');
      });
    }

    function processXlsxFile(file) {
      if (!file || !global.RC_XLSX_ENGINE || typeof global.RC_XLSX_ENGINE.parseXlsxFile !== 'function') return;
      _xlsxModalDraft.fileName = file.name || 'Template_Agenda.xlsx';
      _xlsxModalDraft.parseError = '';
      var curStNow = getStoreState(store);
      var seedEvs = Array.isArray(data().calendarEvents) ? data().calendarEvents : [];
      global.RC_XLSX_ENGINE.parseXlsxFile(file, {
        customEvents: loadCustomEvents(),
        seedEvents: seedEvs,
        timeboxBlocks: curStNow.timeboxBlocks || []
      }).then(function (res) {
        _xlsxModalDraft.rows = res.rows || [];
        recomputeXlsxSelections(false);
        renderModalOnly(rootEl, store);
      }).catch(function (err) {
        _xlsxModalDraft.rows = [];
        _xlsxModalDraft.selectedIds = {};
        _xlsxModalDraft.parseError = (err && err.message) ? err.message : 'Gagal membaca file .xlsx';
        renderModalOnly(rootEl, store);
      });
    }

    var xDrop = mScope.querySelector('#rc-xlsx-dropzone');
    var xInput = mScope.querySelector('#rc-xlsx-file-input');
    var xPick = mScope.querySelector('#rc-xlsx-pick-file-btn');
    if (xPick && xInput) {
      xPick.addEventListener('click', function (ev) {
        ev.stopPropagation();
        xInput.value = '';
        xInput.click();
      });
    }
    if (xDrop && xInput) {
      xDrop.addEventListener('click', function (ev) {
        if (ev.target !== xPick) {
          xInput.value = '';
          xInput.click();
        }
      });
      xDrop.addEventListener('dragover', function (ev) {
        ev.preventDefault();
        xDrop.classList.add('is-dragover');
      });
      xDrop.addEventListener('dragleave', function () {
        xDrop.classList.remove('is-dragover');
      });
      xDrop.addEventListener('drop', function (ev) {
        ev.preventDefault();
        xDrop.classList.remove('is-dragover');
        var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
        if (f) processXlsxFile(f);
      });
      xInput.addEventListener('change', function () {
        var f = xInput.files && xInput.files[0];
        if (f) processXlsxFile(f);
        xInput.value = '';
      });
    }

    var skipExCb = mScope.querySelector('#rc-xlsx-skip-ex');
    if (skipExCb) {
      skipExCb.addEventListener('change', function () {
        _xlsxModalDraft.skipExamples = !!skipExCb.checked;
        recomputeXlsxSelections(true);
        renderModalOnly(rootEl, store);
      });
    }

    var skipDupCb = mScope.querySelector('#rc-xlsx-skip-dup');
    if (skipDupCb) {
      skipDupCb.addEventListener('change', function () {
        _xlsxModalDraft.skipDuplicates = !!skipDupCb.checked;
        recomputeXlsxSelections(true);
        renderModalOnly(rootEl, store);
      });
    }

    mScope.querySelectorAll('[data-xlsx-row-check]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var uid = cb.getAttribute('data-xlsx-row-check');
        _xlsxModalDraft.selectedIds[uid] = !!cb.checked;
        var rowsNow = _xlsxModalDraft.rows || [];
        var selCnt = rowsNow.filter(function (r) { return Boolean(_xlsxModalDraft.selectedIds[r.uid]) && r.status !== 'ERROR'; }).length;
        var cntEl = mScope.querySelector('#rc-xlsx-cnt-ready');
        var commitEl = mScope.querySelector('#rc-xlsx-commit-btn');
        if (cntEl) cntEl.textContent = selCnt + ' Siap Masuk';
        if (commitEl) {
          commitEl.textContent = 'Tambahkan ' + selCnt + ' Agenda ke Kalender';
          commitEl.disabled = selCnt === 0;
        }
      });
    });

    var commitBtn = mScope.querySelector('#rc-xlsx-commit-btn');
    if (commitBtn) {
      commitBtn.addEventListener('click', function () {
        var toAdd = (_xlsxModalDraft.rows || []).filter(function (r) {
          return Boolean(_xlsxModalDraft.selectedIds[r.uid]) && r.status !== 'ERROR';
        });
        _calState.activeModal = null;
        var fname = _xlsxModalDraft.fileName;
        _xlsxModalDraft.rows = [];
        _xlsxModalDraft.selectedIds = {};
        _xlsxModalDraft.parseError = '';
        commitAutoXlsxBatch(toAdd, fname, store);
      });
    }

    mScope.querySelectorAll('[data-xlsx-batch-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var bid = btn.getAttribute('data-xlsx-batch-del');
        if (!bid) return;
        if (_xlsxModalDraft.armedBatchId !== bid) {
          _xlsxModalDraft.armedBatchId = bid;
          renderModalOnly(rootEl, store);
          return;
        }
        _xlsxModalDraft.armedBatchId = null;
        deleteAutoXlsxBatch(bid, store);
        if (_calState.activeModal && _calState.activeModal.type === 'auto-xlsx') {
          renderModalOnly(rootEl, store);
        }
      });
    });

    mScope.querySelectorAll('[data-tpl-apply-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mode = btn.getAttribute('data-tpl-apply-mode');
        var tplId = btn.getAttribute('data-tpl-id');
        _calState.activeModal = null;
        mutateAndSync(rootEl, store, function () {
          applyTemplate(tplId, _calState.selectedDate, store, mode);
        });
      });
    });

    if (_calState.activeModal && (_calState.activeModal.type === 'mobile-tb-backlog' || _calState.activeModal.type === 'mobile-tb-focus')) {
      bindTimeboxFormsAndPanels(mScope, rootEl, store);
    }

    mScope.querySelectorAll('[data-modal-kind]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _calState.activeModal = { type: 'add', kind: btn.getAttribute('data-modal-kind') };
        renderModalOnly(rootEl, store);
      });
    });

    var addForm = mScope.querySelector('#rc-cal-add-modal-form');
    if (addForm) {
      var tIn = mScope.querySelector('#rc-modal-title');
      if (tIn) setTimeout(function () { tIn.focus(); }, 20);
      addForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var kind = addForm.getAttribute('data-kind');
        var title = (mScope.querySelector('#rc-modal-title') || {}).value || '';
        var date = (mScope.querySelector('#rc-modal-date') || {}).value || _calState.selectedDate;
        var cat = (mScope.querySelector('#rc-modal-cat') || {}).value || 'Sertifikasi';
        var notes = (mScope.querySelector('#rc-modal-notes') || {}).value || '';
        if (!title.trim()) return;
        if (global.RC_CAL_DB && !global.RC_CAL_DB.isValidIsoDate(String(date).slice(0, 10))) {
          toast('Tanggal tidak valid (cek kalender kabisat YYYY-MM-DD)', 'warning');
          return;
        }

        _calState.activeModal = null;
        setSelectedDate(date);

        if (kind === 'timebox' && s && typeof s.addTimeboxBlock === 'function') {
          var startStr = (mScope.querySelector('#rc-modal-start') || {}).value || '09:00';
          var dur = parseInt((mScope.querySelector('#rc-modal-dur') || {}).value || '60', 10) || 60;
          var createdTb = null;
          mutateAndSync(rootEl, store, function () {
            createdTb = s.addTimeboxBlock({
              date: date,
              startMinute: hhmmToMinutes(startStr),
              durationMinutes: dur,
              title: title.trim(),
              category: cat,
              notes: notes.trim(),
              completed: false,
              updatedAt: Date.now()
            });
          });
          if (createdTb && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxAdded(createdTb);
          toast('Blok Timebox "' + title.trim() + '" tersimpan');
        } else {
          var src = (mScope.querySelector('#rc-modal-source') || {}).value || 'Restu Pribadi';
          var urg = parseInt((mScope.querySelector('#rc-modal-urg') || {}).value || '4', 10) || 4;
          var imp = parseInt((mScope.querySelector('#rc-modal-imp') || {}).value || '4', 10) || 4;
          addCustomEvent({
            title: title.trim(),
            date: date,
            category: cat,
            source: src,
            urgency: urg,
            impact: imp,
            detail: notes.trim()
          });
          renderCalendarView(rootEl, store);
          toast('Agenda "' + title.trim() + '" ditambahkan ke kalender');
        }
      });
    }

    // Bind sidebar controls inside Mobile Sheet too
    if (_calState.activeModal && _calState.activeModal.type === 'mobile-cals') {
      bindSidebarControls(rootEl, store, mScope);
    }

    // Bind inspector / day / timebox actions inside day-more modal
    mScope.querySelectorAll('[data-inspect-cal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-inspect-cal');
        var evObj = getAllCalendarEvents().filter(function (e) { return e.id === id; })[0];
        _calState.activeModal = null;
        renderModalOnly(rootEl, store);
        if (global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
          global.RC_INSPECTOR.open('calendar', id, evObj);
        }
      });
    });
    mScope.querySelectorAll('[data-open-day]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSelectedDate(btn.getAttribute('data-open-day'));
        _calState.activeModal = null;
        _calState.mode = 'day';
        renderCalendarView(rootEl, store);
      });
    });
    mScope.querySelectorAll('[data-open-tb-date]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSelectedDate(btn.getAttribute('data-open-tb-date'));
        _calState.activeModal = null;
        _calState.mode = 'timebox';
        renderCalendarView(rootEl, store);
      });
    });
  }

  function bindSidebarControls(rootEl, store, queryRoot) {
    var qRoot = queryRoot || rootEl;
    qRoot.querySelectorAll('#rc-mini-prev-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = addMonthsISO(toISO(_calState.miniYear, _calState.miniMonth, 1), -1);
        var p = parseISO(next);
        _calState.miniYear = p.y;
        _calState.miniMonth = p.m;
        renderBodyOnly(rootEl, store);
      });
    });
    qRoot.querySelectorAll('#rc-mini-next-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = addMonthsISO(toISO(_calState.miniYear, _calState.miniMonth, 1), 1);
        var p = parseISO(next);
        _calState.miniYear = p.y;
        _calState.miniMonth = p.m;
        renderBodyOnly(rootEl, store);
      });
    });
    qRoot.querySelectorAll('[data-mini-day]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSelectedDate(btn.getAttribute('data-mini-day'));
        _calState.activeModal = null;
        renderCalendarView(rootEl, store);
      });
    });
    qRoot.querySelectorAll('#rc-anchor-mode-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _calState.anchorMode = _calState.anchorMode === 'kickoff' ? 'realtime' : 'kickoff';
        saveCalPrefs();
        renderCalendarView(rootEl, store);
      });
    });
    qRoot.querySelectorAll('[data-mycal-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        toggleMyCalGroup(btn.getAttribute('data-mycal-toggle'));
        renderCalendarView(rootEl, store);
      });
    });
    qRoot.querySelectorAll('#rc-mycal-reset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _calState.activeCategories = new Set(['Lomba', 'Sertifikasi', 'Beasiswa', 'Organisasi', 'Magang', 'Rekrutmen', 'Skripsi', 'Kebugaran', 'Kuliah', 'Timebox']);
        _calState.categoryFilter = 'ALL';
        _calState.sourceFilter = 'ALL';
        renderCalendarView(rootEl, store);
      });
    });
    qRoot.querySelectorAll('[data-cal-source]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _calState.sourceFilter = btn.getAttribute('data-cal-source') || 'ALL';
        renderCalendarView(rootEl, store);
      });
    });
    qRoot.querySelectorAll('#rc-sidebar-audit-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _calState.activeModal = { type: 'audit', date: _calState.selectedDate };
        renderModalOnly(rootEl, store);
      });
    });
  }

  function bindChromeEvents(rootEl, store) {
    var segEl = rootEl.querySelector('#rc-cal-mode-seg');
    if (segEl && ui().initSegmentedControl) {
      ui().initSegmentedControl(segEl);
    }

    var calModeOrder = { year: 0, month: 1, week: 2, day: 3, timebox: 4 };
    rootEl.querySelectorAll('[data-cal-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextMode = btn.getAttribute('data-cal-mode');
        if (!nextMode) return;
        var prevMode = _calState.mode;
        _calState.mode = nextMode;
        saveCalPrefs();
        var seg = rootEl.querySelector('#rc-cal-mode-seg');
        if (seg) {
          var segBtns = seg.querySelectorAll('.rc-segmented-btn');
          for (var si = 0; si < segBtns.length; si++) {
            var isAct = segBtns[si] === btn;
            segBtns[si].classList.toggle('active', isAct);
            segBtns[si].setAttribute('aria-selected', isAct ? 'true' : 'false');
          }
          if (ui().positionSegmentedThumb) ui().positionSegmentedThumb(seg);
        }
        var lbl = rootEl.querySelector('#rc-cal-period-label');
        if (lbl) RC_SAFE_DOM.setSafeHtml(lbl, getPeriodLabelHtml());
        renderBodyOnly(rootEl, store);
        if (global.RC_MOTION && typeof global.RC_MOTION.animateCalendarSlide === 'function') {
          var pIdx = Object.prototype.hasOwnProperty.call(calModeOrder, prevMode) ? calModeOrder[prevMode] : 1;
          var nIdx = Object.prototype.hasOwnProperty.call(calModeOrder, nextMode) ? calModeOrder[nextMode] : 1;
          var modeDir = nIdx >= pIdx ? 'zoom-in' : 'zoom-out';
          global.RC_MOTION.animateCalendarSlide(rootEl.querySelector('#rc-cal-body'), modeDir);
        }
      });
    });

    rootEl.querySelectorAll('[data-cal-year]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var yr = parseInt(btn.getAttribute('data-cal-year'), 10);
        if (!Number.isFinite(yr)) return;
        var targetMonth = yr === 2026 ? 11 : (yr === 2031 && _calState.month > 5 ? 0 : _calState.month);
        var maxD = daysInMonth(yr, targetMonth);
        var curDay = parseISO(_calState.selectedDate).d;
        setSelectedDate(toISO(yr, targetMonth, Math.min(curDay, maxD)));
        renderCalendarView(rootEl, store);
      });
    });

    var prevBtn = rootEl.querySelector('#rc-cal-prev-btn');
    var nextBtn = rootEl.querySelector('#rc-cal-next-btn');
    function stepPeriod(dir) {
      if (_calState.mode === 'year') {
        var nextYr = Math.max(2026, Math.min(2031, _calState.year + dir));
        setSelectedDate(toISO(nextYr, _calState.month, Math.min(parseISO(_calState.selectedDate).d, daysInMonth(nextYr, _calState.month))));
      } else if (_calState.mode === 'month') {
        setSelectedDate(addMonthsISO(_calState.selectedDate, dir));
      } else if (_calState.mode === 'week') {
        setSelectedDate(addDaysISO(_calState.selectedDate, dir * 7));
      } else {
        setSelectedDate(addDaysISO(_calState.selectedDate, dir));
      }
      renderCalendarView(rootEl, store);
      if (global.RC_MOTION && typeof global.RC_MOTION.animateCalendarSlide === 'function') {
        global.RC_MOTION.animateCalendarSlide(rootEl.querySelector('#rc-cal-body'), dir > 0 ? 'next' : 'prev');
      }
    }
    if (prevBtn) prevBtn.addEventListener('click', function () { stepPeriod(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { stepPeriod(1); });

    var todayBtn = rootEl.querySelector('#rc-cal-today-btn');
    if (todayBtn) {
      todayBtn.addEventListener('click', function () {
        var tIso = getAnchorTodayISO();
        setSelectedDate(tIso);
        renderCalendarView(rootEl, store);
        if (global.RC_MOTION && typeof global.RC_MOTION.animateCalendarSlide === 'function') {
          global.RC_MOTION.animateCalendarSlide(rootEl.querySelector('#rc-cal-body'), 'today');
        }
        toast('Menampilkan Today (' + formatDateShortID(tIso) + ')', 'info');
      });
    }

    var addBtn = rootEl.querySelector('#rc-cal-add-btn');
    if (addBtn) {
      addBtn.addEventListener('click', function () {
        _calState.activeModal = { type: 'add', kind: _calState.mode === 'timebox' ? 'timebox' : 'event' };
        renderModalOnly(rootEl, store);
      });
    }

    var autoXlsxBtn = rootEl.querySelector('#rc-cal-auto-xlsx-btn');
    if (autoXlsxBtn) {
      autoXlsxBtn.addEventListener('click', function () {
        _calState.activeModal = { type: 'auto-xlsx', tab: 'upload' };
        renderModalOnly(rootEl, store);
      });
    }

    var sbToggle = rootEl.querySelector('#rc-cal-sidebar-toggle-btn');
    if (sbToggle) {
      sbToggle.addEventListener('click', function () {
        if (_calState.mode === 'timebox') {
          _calState.activeModal = { type: 'mobile-cals' };
          renderModalOnly(rootEl, store);
        } else {
          _calState.sidebarOpen = !_calState.sidebarOpen;
          renderBodyOnly(rootEl, store);
        }
      });
    }

    var mobCalsBtn = rootEl.querySelector('#rc-cal-mobile-cals-btn');
    if (mobCalsBtn) {
      mobCalsBtn.addEventListener('click', function () {
        _calState.activeModal = { type: 'mobile-cals' };
        renderModalOnly(rootEl, store);
      });
    }

    var topAuditPill = rootEl.querySelector('#rc-cal-top-audit-pill');
    if (topAuditPill) {
      topAuditPill.addEventListener('click', function () {
        _calState.activeModal = { type: 'audit', date: _calState.selectedDate };
        renderModalOnly(rootEl, store);
      });
    }

    var searchInput = rootEl.querySelector('#rc-cal-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', function () {
        _calState.searchQuery = searchInput.value;
        var clearBtn = rootEl.querySelector('#rc-cal-search-clear');
        if (!clearBtn && searchInput.value) {
          var clr = document.createElement('button');
          clr.type = 'button';
          clr.className = 'rc-search-clear';
          clr.id = 'rc-cal-search-clear';
          clr.setAttribute('aria-label', 'Hapus pencarian');
          RC_SAFE_DOM.setSafeHtml(clr, '&times;');
          clr.addEventListener('click', function () {
            _calState.searchQuery = '';
            renderCalendarView(rootEl, store);
          });
          if (searchInput.parentNode) searchInput.parentNode.appendChild(clr);
        } else if (clearBtn && !searchInput.value) {
          if (clearBtn.parentNode) clearBtn.parentNode.removeChild(clearBtn);
        }
        renderBodyOnly(rootEl, store);
      });
    }

    var searchClear = rootEl.querySelector('#rc-cal-search-clear');
    if (searchClear) {
      searchClear.addEventListener('click', function () {
        _calState.searchQuery = '';
        renderCalendarView(rootEl, store);
      });
    }
  }

  function bindBodyEvents(rootEl, store) {
    var s = storeRef(store);
    var st = getStoreState(store);

    bindSidebarControls(rootEl, store);
    var mobSegInit = rootEl.querySelector('#rc-tb-mob-seg');
    if (mobSegInit && ui() && typeof ui().initSegmentedControl === 'function') {
      ui().initSegmentedControl(mobSegInit);
    }

    // Calendar Event Inspector Bridge
    rootEl.querySelectorAll('#rc-cal-body [data-inspect-cal]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-inspect-cal');
        var evObj = getAllCalendarEvents().filter(function (e) { return e.id === id; })[0];
        if (global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
          global.RC_INSPECTOR.open('calendar', id, evObj);
        }
      });
    });

    rootEl.querySelectorAll('[data-inspect-linked]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var parts = String(btn.getAttribute('data-inspect-linked') || '').split(':');
        if (parts.length === 2 && global.RC_INSPECTOR && typeof global.RC_INSPECTOR.open === 'function') {
          global.RC_INSPECTOR.open(parts[0], parts[1]);
        }
      });
    });

    // Year Mode Hover Popover + Clicks
    var hoverPopEl = null;
    function clearHoverPop() {
      if (hoverPopEl && hoverPopEl.parentNode) hoverPopEl.parentNode.removeChild(hoverPopEl);
      hoverPopEl = null;
    }
    var byDateForHover = _calState.mode === 'year' ? groupByDate(getFilteredCalendarEvents(st)) : null;

    rootEl.querySelectorAll('[data-year-day]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        clearHoverPop();
        setSelectedDate(btn.getAttribute('data-year-day'));
        _calState.mode = 'day';
        renderCalendarView(rootEl, store);
      });
      if (byDateForHover && typeof document !== 'undefined') {
        btn.addEventListener('mouseenter', function () {
          var iso = btn.getAttribute('data-year-hover');
          var evs = byDateForHover[iso] || [];
          clearHoverPop();
          if (evs.length === 0) return;
          hoverPopEl = document.createElement('div');
          hoverPopEl.className = 'rc-year-hover-pop';
          RC_SAFE_DOM.setSafeHtml(hoverPopEl, '<div class="type-caption-2 tabular-nums" style="color:var(--label-secondary);margin-bottom:5px;">' + esc(formatDateLongID(iso)) + '</div>' +
            evs.slice(0, 5).map(function (e) {
              var cm = catMeta(e.category);
              return '<div style="display:flex;align-items:center;gap:6px;font-size:11.5px;margin-bottom:3px;"><span style="width:6px;height:6px;border-radius:9999px;background:' + cm.color + ';flex-shrink:0;"></span><span style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(e.title) + '</span></div>';
            }).join(''));
          document.body.appendChild(hoverPopEl);
          var rect = btn.getBoundingClientRect();
          hoverPopEl.style.top = Math.min(window.innerHeight - 140, rect.bottom + 6) + 'px';
          hoverPopEl.style.left = Math.min(window.innerWidth - 300, Math.max(12, rect.left - 40)) + 'px';
        });
        btn.addEventListener('mouseleave', clearHoverPop);
      }
    });

    rootEl.querySelectorAll('[data-year-month]').forEach(function (hdr) {
      hdr.addEventListener('click', function () {
        clearHoverPop();
        var m = parseInt(hdr.getAttribute('data-year-month'), 10);
        if (Number.isFinite(m)) {
          _calState.month = m;
          _calState.selectedDate = toISO(_calState.year, m, 1);
          _calState.miniYear = _calState.year;
          _calState.miniMonth = m;
          _calState.mode = 'month';
          renderCalendarView(rootEl, store);
        }
      });
    });

    // Month Cell Selection + Drag-to-Reschedule + More Popover + Audit Click
    rootEl.querySelectorAll('[data-month-cell]').forEach(function (cellEl) {
      cellEl.addEventListener('click', function () {
        var iso = cellEl.getAttribute('data-month-cell');
        if (!iso) return;
        var prevMonth = _calState.month;
        var prevYear = _calState.year;
        setSelectedDate(iso);
        if (_calState.month !== prevMonth || _calState.year !== prevYear) {
          renderCalendarView(rootEl, store);
        } else {
          renderBodyOnly(rootEl, store);
        }
      });
      cellEl.addEventListener('dragover', function (ev) {
        if (!_activeDragPayload) return;
        ev.preventDefault();
        cellEl.classList.add('is-drop-target', 'is-drag-over');
      });
      cellEl.addEventListener('dragleave', function () {
        cellEl.classList.remove('is-drop-target', 'is-drag-over');
      });
      cellEl.addEventListener('drop', function (ev) {
        cellEl.classList.remove('is-drop-target', 'is-drag-over');
        var iso = cellEl.getAttribute('data-month-cell');
        var payload = _activeDragPayload;
        _activeDragPayload = null;
        if (!iso || !payload) return;
        ev.preventDefault();
        if (payload.type === 'month-tb' && s && typeof s.updateTimeboxBlock === 'function') {
          var prevTb = getStoreState(store).timeboxBlocks.filter(function (b) { return b && b.id === payload.id; })[0];
          var prevDate = prevTb ? prevTb.date : _calState.selectedDate;
          var mvTb = null;
          mutateAndSync(rootEl, store, function () {
            mvTb = s.updateTimeboxBlock(payload.id, { date: iso, updatedAt: Date.now() });
          });
          if (mvTb && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(mvTb, false);
          flashDroppedId(payload.id);
          renderBodyOnly(rootEl, store);
          if (global.RC_CAL_DB && typeof global.RC_CAL_DB.showUndoToast === 'function' && prevTb) {
            global.RC_CAL_DB.showUndoToast('Timebox dipindah ke ' + formatDateShortID(iso), function () {
              mutateAndSync(rootEl, store, function () {
                var back = s.updateTimeboxBlock(payload.id, { date: prevDate, updatedAt: Date.now() });
                if (back && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(back, false);
              });
            });
          } else {
            toast('Timebox dipindah ke ' + formatDateShortID(iso));
          }
        } else if (payload.type === 'month-custom-ev') {
          moveCustomEventWithUndo(payload.id, iso);
        }
      });
    });

    rootEl.querySelectorAll('[data-drag-tb-month]').forEach(function (el) {
      el.addEventListener('dragstart', function (ev) {
        _activeDragPayload = { type: 'month-tb', id: el.getAttribute('data-drag-tb-month') };
        el.classList.add('is-dragging');
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          try { ev.dataTransfer.setData('text/plain', _activeDragPayload.id); } catch (_) {}
        }
      });
      el.addEventListener('dragend', function () {
        el.classList.remove('is-dragging');
        rootEl.querySelectorAll('.is-drop-target,.is-drag-over').forEach(function (x) {
          x.classList.remove('is-drop-target', 'is-drag-over');
        });
      });
    });

    rootEl.querySelectorAll('[data-drag-custom-ev]').forEach(function (el) {
      el.addEventListener('dragstart', function (ev) {
        _activeDragPayload = { type: 'month-custom-ev', id: el.getAttribute('data-drag-custom-ev') };
        el.classList.add('is-dragging');
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          try { ev.dataTransfer.setData('text/plain', _activeDragPayload.id); } catch (_) {}
        }
      });
      el.addEventListener('dragend', function () {
        el.classList.remove('is-dragging');
        rootEl.querySelectorAll('.is-drop-target,.is-drag-over').forEach(function (x) {
          x.classList.remove('is-drop-target', 'is-drag-over');
        });
      });
    });

    rootEl.querySelectorAll('[data-drag-week-tb]').forEach(function (el) {
      el.addEventListener('dragstart', function (ev) {
        _activeDragPayload = { type: 'week-tb', id: el.getAttribute('data-drag-week-tb') };
        el.classList.add('is-dragging');
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          try { ev.dataTransfer.setData('text/plain', _activeDragPayload.id); } catch (_) {}
        }
      });
      el.addEventListener('dragend', function () {
        el.classList.remove('is-dragging');
        rootEl.querySelectorAll('.is-drag-over').forEach(function (x) { x.classList.remove('is-drag-over'); });
      });
    });

    rootEl.querySelectorAll('[data-week-allday-date]').forEach(function (colEl) {
      colEl.addEventListener('dragover', function (ev) {
        if (!_activeDragPayload) return;
        ev.preventDefault();
        colEl.classList.add('is-drag-over');
      });
      colEl.addEventListener('dragleave', function () { colEl.classList.remove('is-drag-over'); });
      colEl.addEventListener('drop', function (ev) {
        colEl.classList.remove('is-drag-over');
        var iso = colEl.getAttribute('data-week-allday-date');
        var payload = _activeDragPayload;
        _activeDragPayload = null;
        if (!iso || !payload) return;
        ev.preventDefault();
        if (payload.type === 'month-custom-ev') {
          moveCustomEventWithUndo(payload.id, iso);
        } else if ((payload.type === 'week-tb' || payload.type === 'month-tb') && s && typeof s.updateTimeboxBlock === 'function') {
          var prevW = getStoreState(store).timeboxBlocks.filter(function (b) { return b && b.id === payload.id; })[0];
          var prevD = prevW ? prevW.date : _calState.selectedDate;
          var mv = null;
          mutateAndSync(rootEl, store, function () {
            mv = s.updateTimeboxBlock(payload.id, { date: iso, updatedAt: Date.now() });
          });
          if (mv && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(mv, false);
          flashDroppedId(payload.id);
          renderBodyOnly(rootEl, store);
          if (global.RC_CAL_DB && typeof global.RC_CAL_DB.showUndoToast === 'function' && prevW) {
            global.RC_CAL_DB.showUndoToast('Timebox dipindah ke ' + formatDateShortID(iso), function () {
              mutateAndSync(rootEl, store, function () {
                var bk = s.updateTimeboxBlock(payload.id, { date: prevD, updatedAt: Date.now() });
                if (bk && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(bk, false);
              });
            });
          } else {
            toast('Timebox dipindah ke ' + formatDateShortID(iso));
          }
        }
      });
    });

    rootEl.querySelectorAll('[data-day-move-delta]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var delta = parseInt(btn.getAttribute('data-day-move-delta'), 10) || 0;
        var evId = btn.getAttribute('data-ev-id');
        var evObj = loadCustomEvents().filter(function (x) { return x && x.id === evId; })[0];
        if (!evObj || !delta) return;
        moveCustomEventWithUndo(evId, shiftIsoDate(evObj.date, delta));
      });
    });

    rootEl.querySelectorAll('[data-open-more]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        _calState.activeModal = { type: 'day-more', date: btn.getAttribute('data-open-more') };
        renderModalOnly(rootEl, store);
      });
    });

    rootEl.querySelectorAll('[data-open-audit-date]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        _calState.activeModal = { type: 'audit', date: btn.getAttribute('data-open-audit-date') };
        renderModalOnly(rootEl, store);
      });
    });

    rootEl.querySelectorAll('#rc-cal-body [data-open-day]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        setSelectedDate(btn.getAttribute('data-open-day'));
        _calState.mode = 'day';
        renderCalendarView(rootEl, store);
      });
    });

    rootEl.querySelectorAll('[data-select-day]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setSelectedDate(btn.getAttribute('data-select-day'));
        renderCalendarView(rootEl, store);
      });
    });

    rootEl.querySelectorAll('#rc-cal-body [data-open-tb-date]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        setSelectedDate(btn.getAttribute('data-open-tb-date'));
        _calState.mode = 'timebox';
        renderCalendarView(rootEl, store);
      });
    });

    rootEl.querySelectorAll('[data-week-slot-date]').forEach(function (slot) {
      slot.addEventListener('dragover', function (ev) {
        if (!_activeDragPayload) return;
        ev.preventDefault();
        slot.classList.add('is-drag-over');
      });
      slot.addEventListener('dragleave', function () {
        slot.classList.remove('is-drag-over');
      });
      slot.addEventListener('drop', function (ev) {
        slot.classList.remove('is-drag-over');
        var slotDate = slot.getAttribute('data-week-slot-date');
        var slotHour = slot.getAttribute('data-week-slot-hour') || '09:00';
        var payload = _activeDragPayload;
        _activeDragPayload = null;
        if (!slotDate || !payload) return;
        ev.preventDefault();
        if (payload.type === 'month-custom-ev') {
          moveCustomEventWithUndo(payload.id, slotDate, slotHour);
        } else if ((payload.type === 'week-tb' || payload.type === 'month-tb') && s && typeof s.updateTimeboxBlock === 'function') {
          var prevB = getStoreState(store).timeboxBlocks.filter(function (b) { return b && b.id === payload.id; })[0];
          var prevD = prevB ? prevB.date : _calState.selectedDate;
          var prevM = prevB ? prevB.startMinute : 540;
          var newM = hhmmToMinutes(slotHour);
          var mvB = null;
          mutateAndSync(rootEl, store, function () {
            mvB = s.updateTimeboxBlock(payload.id, { date: slotDate, startMinute: newM, updatedAt: Date.now() });
          });
          if (mvB && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(mvB, false);
          flashDroppedId(payload.id);
          setSelectedDate(slotDate);
          renderBodyOnly(rootEl, store);
          if (global.RC_CAL_DB && typeof global.RC_CAL_DB.showUndoToast === 'function' && prevB) {
            global.RC_CAL_DB.showUndoToast('Blok dipindah ke ' + formatDateShortID(slotDate) + ' ' + slotHour, function () {
              mutateAndSync(rootEl, store, function () {
                var bk = s.updateTimeboxBlock(payload.id, { date: prevD, startMinute: prevM, updatedAt: Date.now() });
                if (bk && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(bk, false);
              });
            });
          } else {
            toast('Blok dipindah ke ' + formatDateShortID(slotDate) + ' ' + slotHour);
          }
        }
      });
      slot.addEventListener('click', function () {
        setSelectedDate(slot.getAttribute('data-week-slot-date'));
        _calState.prefillStartTime = slot.getAttribute('data-week-slot-hour') || '09:00';
        _calState.mode = 'timebox';
        renderCalendarView(rootEl, store);
      });
    });

    rootEl.querySelectorAll('[data-day-add-tb]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var evId = btn.getAttribute('data-day-add-tb');
        var evObj = getAllCalendarEvents().filter(function (e) { return e.id === evId; })[0];
        if (!evObj || !s || typeof s.addTimeboxBlock !== 'function') return;
        var dayBlocks = getBlocksForDate(getStoreState(store), _calState.selectedDate);
        var dur = (evObj.category === 'Lomba' || evObj.category === 'Rekrutmen') ? 90 : 60;
        var freeMin = findFirstFreeSlot(dayBlocks, dur);
        mutateAndSync(rootEl, store, function () {
          s.addTimeboxBlock({
            date: _calState.selectedDate,
            startMinute: freeMin,
            durationMinutes: dur,
            title: evObj.title,
            category: evObj.category || 'Agenda',
            notes: evObj.deliverable || evObj.detail || '',
            completed: false,
            linkedEventId: evObj.id
          });
        });
        toast('Dijadwalkan ke Timebox (' + minutesToHHMM(freeMin) + ', ' + dur + 'm)');
      });
    });

    var dayOpenTb = rootEl.querySelector('#rc-day-open-timebox-btn');
    if (dayOpenTb) {
      dayOpenTb.addEventListener('click', function () {
        _calState.mode = 'timebox';
        renderCalendarView(rootEl, store);
      });
    }

    /* ---------------- Timebox Studio Bindings ---------------- */
    rootEl.querySelectorAll('[data-tb-jump-date]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var dIso = btn.getAttribute('data-tb-jump-date');
        if (dIso) {
          setSelectedDate(dIso);
          renderCalendarView(rootEl, store);
        }
      });
    });

    var tbDatePicker = rootEl.querySelector('#rc-tb-date-picker');
    if (tbDatePicker) {
      tbDatePicker.addEventListener('change', function () {
        if (tbDatePicker.value) {
          setSelectedDate(tbDatePicker.value);
          renderCalendarView(rootEl, store);
        }
      });
    }

    rootEl.querySelectorAll('[data-tb-mob-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var nextTab = btn.getAttribute('data-tb-mob-tab') === 'backlog' ? 'backlog' : 'canvas';
        _calState.mobileTbTab = nextTab;
        var gridEl = rootEl.querySelector('.rc-tb-studio-grid');
        if (gridEl) {
          gridEl.classList.toggle('is-mob-tab-canvas', nextTab === 'canvas');
          gridEl.classList.toggle('is-mob-tab-backlog', nextTab === 'backlog');
        }
        var mobSeg = rootEl.querySelector('#rc-tb-mob-seg');
        if (mobSeg && ui() && typeof ui().initSegmentedControl === 'function') {
          ui().initSegmentedControl(mobSeg);
        }
      });
    });

    rootEl.querySelectorAll('[data-open-tb-mobile]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var mKind = btn.getAttribute('data-open-tb-mobile');
        _calState.activeModal = { type: mKind === 'focus' ? 'mobile-tb-focus' : 'mobile-tb-backlog' };
        renderModalOnly(rootEl, store);
      });
    });

    rootEl.querySelectorAll('[data-tb-template]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tplId = btn.getAttribute('data-tb-template');
        var curBlocks = getBlocksForDate(getStoreState(store), _calState.selectedDate);
        if (curBlocks.length > 0) {
          _calState.activeModal = { type: 'template-confirm', templateId: tplId, date: _calState.selectedDate };
          renderModalOnly(rootEl, store);
          return;
        }
        mutateAndSync(rootEl, store, function () {
          applyTemplate(tplId, _calState.selectedDate, store, 'append');
        });
      });
    });

    var autoResolveBtn = rootEl.querySelector('#rc-tb-auto-resolve-btn');
    if (autoResolveBtn) {
      autoResolveBtn.addEventListener('click', function () {
        var runResolve = function () {
          mutateAndSync(rootEl, store, function () {
            resolveOverlaps(store, _calState.selectedDate);
          });
        };
        if (global.RC_MOTION && typeof global.RC_MOTION.flipAnimate === 'function') {
          global.RC_MOTION.flipAnimate('.rc-timebox-block', runResolve, { root: rootEl });
        } else {
          runResolve();
        }
      });
    }

    var clearDoneBtn = rootEl.querySelector('#rc-tb-clear-done-btn');
    if (clearDoneBtn && s && typeof s.deleteTimeboxBlock === 'function') {
      clearDoneBtn.addEventListener('click', function () {
        var doneBlocks = getBlocksForDate(getStoreState(store), _calState.selectedDate).filter(function (b) { return b.completed; });
        if (doneBlocks.length === 0) {
          toast('Belum ada blok selesai pada tanggal ini', 'info');
          return;
        }
        mutateAndSync(rootEl, store, function () {
          doneBlocks.forEach(function (b) {
            s.deleteTimeboxBlock(b.id);
            if (global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxDeleted(b, false);
          });
        });
        toast(doneBlocks.length + ' blok selesai dibersihkan');
      });
    }

    bindTimeboxFormsAndPanels(rootEl.querySelector('#rc-cal-body') || rootEl, rootEl, store);

    // Block controls
    rootEl.querySelectorAll('[data-tb-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-tb-toggle');
        if (s && typeof s.toggleTimeboxComplete === 'function') {
          mutateAndSync(rootEl, store, function () { s.toggleTimeboxComplete(id); });
          var updatedBlk = (getStoreState(store).timeboxBlocks || []).filter(function (b) { return b.id === id; })[0];
          if (updatedBlk && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(updatedBlk, true);
        }
      });
    });

    rootEl.querySelectorAll('[data-tb-focus]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-tb-focus');
        var blk = getBlocksForDate(getStoreState(store), _calState.selectedDate).filter(function (b) { return b.id === id; })[0];
        if (blk) {
          startFocusTimer(blk);
          renderBodyOnly(rootEl, store);
          toast('Fokus Pomodoro aktif: ' + blk.title, 'info');
        }
      });
    });

    rootEl.querySelectorAll('[data-tb-nudge]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var parts = String(btn.getAttribute('data-tb-nudge') || '').split(':');
        var id = parts[0];
        var delta = parseInt(parts[1], 10) || 0;
        var blk = getBlocksForDate(st, _calState.selectedDate).filter(function (b) { return b.id === id; })[0];
        if (!blk || !s || typeof s.updateTimeboxBlock !== 'function') return;
        var nextStart = Math.max(TIMEBOX_START_MIN, Math.min(1350, (Number(blk.startMinute) || 540) + delta));
        var updatedN = null;
        mutateAndSync(rootEl, store, function () {
          updatedN = s.updateTimeboxBlock(id, { startMinute: nextStart, updatedAt: Date.now() });
        });
        if (updatedN && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(updatedN, false);
      });
    });

    rootEl.querySelectorAll('[data-tb-cycle-dur]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-tb-cycle-dur');
        var blk = getBlocksForDate(st, _calState.selectedDate).filter(function (b) { return b.id === id; })[0];
        if (!blk || !s || typeof s.updateTimeboxBlock !== 'function') return;
        var cycle = [30, 60, 90, 120, 180];
        var cur = Number(blk.durationMinutes || blk.durationMin) || 60;
        var idx = cycle.indexOf(cur);
        var nextDur = cycle[(idx + 1) % cycle.length];
        var updatedD = null;
        mutateAndSync(rootEl, store, function () {
          updatedD = s.updateTimeboxBlock(id, { durationMinutes: nextDur, updatedAt: Date.now() });
        });
        if (updatedD && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(updatedD, false);
      });
    });

    rootEl.querySelectorAll('[data-tb-delete]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-tb-delete');
        var blkSnap = getBlocksForDate(getStoreState(store), _calState.selectedDate).filter(function (b) { return b.id === id; })[0];
        if (_calState.editingBlockId === id) _calState.editingBlockId = null;
        if (_pomo.blockId === id) {
          _pomo.blockId = null;
          stopFocusTimer();
        }
        if (s && typeof s.deleteTimeboxBlock === 'function') {
          mutateAndSync(rootEl, store, function () {
            s.deleteTimeboxBlock(id);
          });
          if (global.RC_CAL_DB) {
            global.RC_CAL_DB.onTimeboxDeleted(blkSnap || id, false);
            if (blkSnap && typeof global.RC_CAL_DB.showUndoToast === 'function') {
              global.RC_CAL_DB.showUndoToast('Blok "' + blkSnap.title + '" dihapus', function () {
                var restored = null;
                mutateAndSync(rootEl, store, function () {
                  restored = s.addTimeboxBlock(Object.assign({}, blkSnap, { updatedAt: Date.now() }));
                });
                if (restored) global.RC_CAL_DB.onTimeboxRestored(restored);
                toast('Blok "' + blkSnap.title + '" dipulihkan', 'info');
              });
              return;
            }
          }
          toast('Blok timebox dihapus', 'info');
        }
      });
    });

    rootEl.querySelectorAll('[data-tb-edit]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var id = btn.getAttribute('data-tb-edit');
        _calState.editingBlockId = (_calState.editingBlockId === id) ? null : id;
        renderBodyOnly(rootEl, store);
        var editInput = rootEl.querySelector('#rc-tb-edit-title');
        if (editInput) editInput.focus();
      });
    });

    var editCancelBtn = rootEl.querySelector('#rc-tb-edit-cancel');
    if (editCancelBtn) {
      editCancelBtn.addEventListener('click', function () {
        _calState.editingBlockId = null;
        renderBodyOnly(rootEl, store);
      });
    }

    var editForm = rootEl.querySelector('#rc-tb-edit-form');
    if (editForm) {
      editForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var id = editForm.getAttribute('data-edit-id');
        if (!id || !s || typeof s.updateTimeboxBlock !== 'function') return;
        var tEl = rootEl.querySelector('#rc-tb-edit-title');
        var cEl = rootEl.querySelector('#rc-tb-edit-cat');
        var sEl = rootEl.querySelector('#rc-tb-edit-start');
        var dEl = rootEl.querySelector('#rc-tb-edit-dur');
        var nEl = rootEl.querySelector('#rc-tb-edit-notes');
        if (tEl) tEl.blur();
        if (nEl) nEl.blur();
        _calState.editingBlockId = null;
        var updatedEdit = null;
        mutateAndSync(rootEl, store, function () {
          updatedEdit = s.updateTimeboxBlock(id, {
            title: tEl ? tEl.value.trim() : 'Blok Fokus',
            category: cEl ? cEl.value : 'Sertifikasi',
            startMinute: hhmmToMinutes(sEl ? sEl.value : '09:00'),
            durationMinutes: parseInt(dEl ? dEl.value : '60', 10) || 60,
            notes: nEl ? nEl.value.trim() : '',
            updatedAt: Date.now()
          });
        });
        if (updatedEdit && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(updatedEdit, true);
        toast('Blok timebox diperbarui');
      });
    }

    // Inline Quick-Title Form (drawn via Click-and-Drag on empty slots)
    var inlineForm = rootEl.querySelector('#rc-tb-inline-form');
    if (inlineForm) {
      var inlineTitleIn = rootEl.querySelector('#rc-tb-inline-title');
      if (inlineTitleIn) setTimeout(function () { inlineTitleIn.focus(); }, 20);
      var inlineCancel = rootEl.querySelector('#rc-tb-inline-cancel');
      if (inlineCancel) {
        inlineCancel.addEventListener('click', function () {
          _calState.inlineDraw = null;
          renderBodyOnly(rootEl, store);
        });
      }
      inlineForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (!_calState.inlineDraw || !s || typeof s.addTimeboxBlock !== 'function') return;
        var titleVal = inlineTitleIn ? inlineTitleIn.value.trim() : '';
        if (!titleVal) return;
        var catVal = (rootEl.querySelector('#rc-tb-inline-cat') || {}).value || 'Sertifikasi';
        var dr = _calState.inlineDraw;
        _calState.inlineDraw = null;
        if (inlineTitleIn) inlineTitleIn.blur();
        var createdInline = null;
        mutateAndSync(rootEl, store, function () {
          createdInline = s.addTimeboxBlock({
            date: dr.date,
            startMinute: dr.startMinute,
            durationMinutes: dr.durationMinutes,
            title: titleVal,
            category: catVal,
            notes: '',
            completed: false,
            updatedAt: Date.now()
          });
        });
        if (createdInline && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxAdded(createdInline);
        toast('Blok "' + titleVal + '" dibuat (' + minutesToHHMM(dr.startMinute) + ' · ' + dr.durationMinutes + 'm)');
      });
    }

    // Drag existing blocks on canvas
    rootEl.querySelectorAll('[data-drag-tb-id]').forEach(function (blkEl) {
      blkEl.addEventListener('dragstart', function (ev) {
        var id = blkEl.getAttribute('data-drag-tb-id');
        var payload = { type: 'existing-block', id: id };
        _activeDragPayload = payload;
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          ev.dataTransfer.setData('text/plain', JSON.stringify(payload));
        }
      });
      blkEl.addEventListener('dragend', function () {
        _activeDragPayload = null;
        rootEl.querySelectorAll('.rc-timebox-slot.is-drag-over').forEach(function (el) {
          el.classList.remove('is-drag-over');
        });
      });
    });

    // Bottom Resize Handle (pointer/mouse/touch drag in 30-min snaps, 30m..360m)
    rootEl.querySelectorAll('[data-tb-resize]').forEach(function (handle) {
      function beginResize(startClientY) {
        var id = handle.getAttribute('data-tb-resize');
        var blockEl = handle.closest ? handle.closest('.rc-timebox-block') : handle.parentElement;
        var blk = getBlocksForDate(getStoreState(store), _calState.selectedDate).filter(function (b) { return b.id === id; })[0];
        if (!blk || !blockEl || !s || typeof s.updateTimeboxBlock !== 'function') return;

        var origDur = Number(blk.durationMinutes || blk.durationMin) || 60;
        var latestDur = origDur;

        function calcMove(clientY) {
          var dy = clientY - startClientY;
          var steps = Math.round(dy / SLOT_HEIGHT_PX);
          var maxAllowed = Math.max(30, TIMEBOX_END_MIN - (Number(blk.startMinute) || 540));
          latestDur = Math.max(30, Math.min(Math.min(360, maxAllowed), origDur + steps * 30));
          blockEl.style.height = Math.max(26, (latestDur / 30) * SLOT_HEIGHT_PX - 2) + 'px';
        }
        function onMouseMove(moveEv) { calcMove(moveEv.clientY); }
        function onTouchMove(moveEv) {
          if (moveEv.touches && moveEv.touches[0]) calcMove(moveEv.touches[0].clientY);
        }
        function onEnd() {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onEnd);
          document.removeEventListener('touchmove', onTouchMove);
          document.removeEventListener('touchend', onEnd);
          if (latestDur !== origDur) {
            var updatedRes = null;
            mutateAndSync(rootEl, store, function () {
              updatedRes = s.updateTimeboxBlock(id, { durationMinutes: latestDur, updatedAt: Date.now() });
            });
            if (updatedRes && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(updatedRes, false);
            toast('Durasi diperbarui: ' + latestDur + ' menit', 'info');
          }
        }
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onEnd);
        document.addEventListener('touchmove', onTouchMove, { passive: true });
        document.addEventListener('touchend', onEnd);
      }

      handle.addEventListener('mousedown', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        beginResize(ev.clientY);
      });
      handle.addEventListener('touchstart', function (ev) {
        if (!ev.touches || !ev.touches[0]) return;
        ev.stopPropagation();
        beginResize(ev.touches[0].clientY);
      }, { passive: true });
    });

    // Click-and-Drag Draw Range Directly on Empty Slots + Dropzone
    var dropTrack = rootEl.querySelector('#rc-tb-drop-track');
    if (dropTrack) {
      dropTrack.addEventListener('mousedown', function (ev) {
        if (ev.button !== 0) return;
        if (ev.target && ev.target.closest && (ev.target.closest('.rc-timebox-block') || ev.target.closest('.rc-tb-inline-pop'))) {
          return;
        }
        var slotEl = ev.target && ev.target.closest ? ev.target.closest('[data-tb-slot]') : null;
        if (!slotEl) return;
        var anchorMin = parseInt(slotEl.getAttribute('data-tb-slot'), 10);
        if (!Number.isFinite(anchorMin)) return;

        var trackRect = dropTrack.getBoundingClientRect();
        var previewEl = document.createElement('div');
        previewEl.className = 'rc-tb-draw-preview';
        dropTrack.appendChild(previewEl);

        var curRangeStart = anchorMin;
        var curDur = 60;

        function updateDrawFromY(clientY) {
          var relY = Math.max(0, Math.min(36 * SLOT_HEIGHT_PX - 1, clientY - trackRect.top));
          var slotIdx = Math.floor(relY / SLOT_HEIGHT_PX);
          var hoverMin = TIMEBOX_START_MIN + slotIdx * 30;
          var sMin = Math.min(anchorMin, hoverMin);
          var eMin = Math.max(anchorMin, hoverMin) + 30;
          if (Math.abs(hoverMin - anchorMin) === 0) eMin = Math.min(TIMEBOX_END_MIN, sMin + 60);
          curRangeStart = sMin;
          curDur = Math.max(30, Math.min(360, eMin - sMin));
          previewEl.style.top = (((curRangeStart - TIMEBOX_START_MIN) / 30) * SLOT_HEIGHT_PX + 1) + 'px';
          previewEl.style.height = Math.max(26, (curDur / 30) * SLOT_HEIGHT_PX - 2) + 'px';
          previewEl.textContent = minutesToHHMM(curRangeStart) + '–' + minutesToHHMM(curRangeStart + curDur) + ' (' + curDur + 'm)';
        }

        var downY = ev.clientY;
        previewEl.style.top = (((anchorMin - TIMEBOX_START_MIN) / 30) * SLOT_HEIGHT_PX + 1) + 'px';
        previewEl.style.height = (2 * SLOT_HEIGHT_PX - 2) + 'px';
        previewEl.textContent = minutesToHHMM(anchorMin) + '–' + minutesToHHMM(anchorMin + 60) + ' (60m)';

        function onMove(moveEv) {
          if (Math.abs(moveEv.clientY - downY) >= 8) {
            updateDrawFromY(moveEv.clientY);
          }
        }
        function onUp(upEv) {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          if (previewEl.parentNode) previewEl.parentNode.removeChild(previewEl);
          if (Math.abs(upEv.clientY - downY) >= 8) {
            updateDrawFromY(upEv.clientY);
          } else {
            curRangeStart = anchorMin;
            curDur = 60;
          }
          _calState.prefillStartTime = minutesToHHMM(curRangeStart);
          _calState.inlineDraw = {
            date: _calState.selectedDate,
            startMinute: curRangeStart,
            durationMinutes: curDur
          };
          renderBodyOnly(rootEl, store);
        }
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });
    }

    rootEl.querySelectorAll('[data-tb-slot]').forEach(function (slotEl) {
      slotEl.addEventListener('dragover', function (ev) {
        ev.preventDefault();
        slotEl.classList.add('is-drag-over');
      });
      slotEl.addEventListener('dragleave', function () {
        slotEl.classList.remove('is-drag-over');
      });
      slotEl.addEventListener('drop', function (ev) {
        ev.preventDefault();
        slotEl.classList.remove('is-drag-over');
        var slotMin = parseInt(slotEl.getAttribute('data-tb-slot'), 10);
        if (!Number.isFinite(slotMin) || !s) return;

        var raw = '';
        if (ev.dataTransfer && typeof ev.dataTransfer.getData === 'function') {
          raw = ev.dataTransfer.getData('text/plain') || '';
        }
        var payload = _activeDragPayload;
        if (raw) {
          try { payload = RC_SAFE_JSON.safeJsonParse(raw); } catch (_) {}
        }
        _activeDragPayload = null;
        if (!payload) return;

        if (payload.type === 'existing-block' && payload.id && typeof s.updateTimeboxBlock === 'function') {
          var movedBlk = null;
          mutateAndSync(rootEl, store, function () {
            movedBlk = s.updateTimeboxBlock(payload.id, {
              date: _calState.selectedDate,
              startMinute: slotMin,
              updatedAt: Date.now()
            });
          });
          if (movedBlk && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxUpdated(movedBlk, false);
          var settledMove = rootEl.querySelector('[data-tb-block-id="' + payload.id + '"]');
          if (settledMove) settledMove.classList.add('rc-drop-settle');
          toast('Blok dipindah ke ' + minutesToHHMM(slotMin));
        } else if (payload.type === 'backlog-item' && typeof s.addTimeboxBlock === 'function') {
          var dropCreated = null;
          mutateAndSync(rootEl, store, function () {
            dropCreated = s.addTimeboxBlock({
              date: _calState.selectedDate,
              startMinute: slotMin,
              durationMinutes: Number(payload.durationMin) || 60,
              title: payload.title || 'Blok Fokus',
              category: payload.category || 'Sertifikasi',
              notes: payload.notes || '',
              completed: false,
              linkedTaskId: payload.taskId || null,
              linkedEventId: payload.linkedEventId || null,
              updatedAt: Date.now()
            });
          });
          if (dropCreated && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxAdded(dropCreated);
          if (dropCreated && dropCreated.id) {
            var settledNew = rootEl.querySelector('[data-tb-block-id="' + dropCreated.id + '"]');
            if (settledNew) settledNew.classList.add('rc-drop-settle');
          }
          toast('"' + (payload.title || 'Blok') + '" dijadwalkan pada ' + minutesToHHMM(slotMin));
        }
      });
    });
  }

  function bindTimeboxFormsAndPanels(containerEl, rootEl, store) {
    if (!containerEl) return;
    var s = storeRef(store);
    var st = getStoreState(store);

    var newForm = containerEl.querySelector('#rc-tb-new-form');
    if (newForm) {
      newForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (!s || typeof s.addTimeboxBlock !== 'function') return;
        var titleEl = containerEl.querySelector('#rc-tb-new-title');
        var catEl = containerEl.querySelector('#rc-tb-new-cat');
        var startEl = containerEl.querySelector('#rc-tb-new-start');
        var durEl = containerEl.querySelector('#rc-tb-new-dur');
        var title = titleEl ? titleEl.value.trim() : '';
        if (!title) return;
        if (global.RC_CAL_DB && !global.RC_CAL_DB.isValidIsoDate(_calState.selectedDate)) {
          toast('Tanggal aktif tidak valid', 'warning');
          return;
        }
        var startMin = hhmmToMinutes(startEl ? startEl.value : _calState.prefillStartTime);
        var dur = parseInt(durEl ? durEl.value : '60', 10) || 60;
        var cat = (catEl && catEl.value) || 'Sertifikasi';

        if (titleEl) titleEl.blur();
        if (_calState.activeModal && _calState.activeModal.type === 'mobile-tb-backlog') {
          _calState.activeModal = null;
        }
        var createdForm = null;
        mutateAndSync(rootEl, store, function () {
          createdForm = s.addTimeboxBlock({
            date: _calState.selectedDate,
            startMinute: startMin,
            durationMinutes: dur,
            title: title,
            category: cat,
            notes: '',
            completed: false,
            updatedAt: Date.now()
          });
        });
        if (createdForm && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxAdded(createdForm);
        toast('Blok "' + title + '" ditambahkan (' + minutesToHHMM(startMin) + ')');
      });
    }

    var blAddForm = containerEl.querySelector('#rc-tb-backlog-add-form');
    if (blAddForm) {
      blAddForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var blIn = containerEl.querySelector('#rc-tb-backlog-add-input');
        var blDur = containerEl.querySelector('#rc-tb-backlog-add-dur');
        var title = blIn ? blIn.value.trim() : '';
        if (!title || !global.RC_CAL_DB) return;
        var dur = parseInt(blDur ? blDur.value : '60', 10) || 60;
        var newTask = global.RC_CAL_DB.addBacklogTask({
          title: title,
          category: 'Timebox',
          estimated_minutes: dur
        });
        if (blIn) { blIn.value = ''; blIn.blur(); }
        if (newTask) {
          renderBodyOnly(rootEl, store);
          toast('Task "' + title + '" tersimpan di Backlog');
        }
      });
    }

    var blSearchInput = containerEl.querySelector('#rc-tb-backlog-search');
    if (blSearchInput) {
      blSearchInput.addEventListener('input', function () {
        _calState.backlogSearch = blSearchInput.value;
        var listEl = containerEl.querySelector('#rc-tb-backlog-list');
        var countEl = containerEl.querySelector('#rc-tb-backlog-count');
        var curSt = getStoreState(store);
        var items = buildBacklogItems(curSt);
        var freeMin = findFirstFreeSlot(getBlocksForDate(curSt, _calState.selectedDate), 60);
        if (listEl) RC_SAFE_DOM.setSafeHtml(listEl, renderBacklogListHtml(items, minutesToHHMM(freeMin)));
        if (countEl) countEl.textContent = items.length + ' item';
        bindBacklogInteractions(containerEl, store, rootEl);
      });
    }

    containerEl.querySelectorAll('[data-tb-src]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _calState.backlogSource = btn.getAttribute('data-tb-src') || 'ALL';
        renderBodyOnly(rootEl, store);
      });
    });

    bindBacklogInteractions(containerEl, store, rootEl);

    // Pomodoro Controls (Desktop & Mobile Sheet)
    var dayBlocksNow = getBlocksForDate(st, _calState.selectedDate);
    var activeFocusBlk = getActiveFocusBlock(dayBlocksNow);
    var pomoSelect = containerEl.querySelector('#rc-pomo-block-select');
    if (pomoSelect) {
      pomoSelect.addEventListener('change', function () {
        _pomo.blockId = pomoSelect.value || null;
        var selBlk = dayBlocksNow.filter(function (b) { return b.id === _pomo.blockId; })[0];
        resetFocusTimer(selBlk);
        renderBodyOnly(rootEl, store);
      });
    }

    containerEl.querySelectorAll('[data-pomo-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        _pomo.preset = btn.getAttribute('data-pomo-preset') || '25';
        resetFocusTimer(activeFocusBlk);
        renderBodyOnly(rootEl, store);
      });
    });

    var pomoToggle = containerEl.querySelector('#rc-pomo-toggle-btn');
    if (pomoToggle) {
      pomoToggle.addEventListener('click', function () {
        if (_pomo.running) {
          pauseFocusTimer();
        } else {
          startFocusTimer(activeFocusBlk);
        }
      });
    }

    var pomoReset = containerEl.querySelector('#rc-pomo-reset-btn');
    if (pomoReset) {
      pomoReset.addEventListener('click', function () {
        resetFocusTimer(activeFocusBlk);
      });
    }
  }

  function bindBacklogInteractions(scopeEl, store, rootElArg) {
    var rootEl = rootElArg || _lastRenderedRoot || scopeEl;
    var s = storeRef(store);

    var moreBtn = scopeEl.querySelector('#rc-tb-backlog-more-btn');
    if (moreBtn) {
      moreBtn.addEventListener('click', function () {
        _calState.backlogShowAll = true;
        var listEl = scopeEl.querySelector('#rc-tb-backlog-list');
        var curSt = getStoreState(store);
        var items = buildBacklogItems(curSt);
        var freeMin = findFirstFreeSlot(getBlocksForDate(curSt, _calState.selectedDate), 60);
        if (listEl) RC_SAFE_DOM.setSafeHtml(listEl, renderBacklogListHtml(items, minutesToHHMM(freeMin)));
        bindBacklogInteractions(scopeEl, store, rootEl);
      });
    }

    scopeEl.querySelectorAll('[data-tb-backlog-del]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var tid = btn.getAttribute('data-tb-backlog-del');
        if (tid && global.RC_CAL_DB) {
          global.RC_CAL_DB.deleteBacklogTask(tid);
          renderBodyOnly(rootEl, store);
          toast('Task dihapus dari backlog', 'info');
        }
      });
    });

    scopeEl.querySelectorAll('[data-backlog-payload]').forEach(function (card) {
      card.addEventListener('dragstart', function (ev) {
        var raw = card.getAttribute('data-backlog-payload') || '';
        try { _activeDragPayload = RC_SAFE_JSON.safeJsonParse(raw); } catch (_) { _activeDragPayload = null; }
        if (ev.dataTransfer && raw) {
          ev.dataTransfer.effectAllowed = 'copy';
          ev.dataTransfer.setData('text/plain', raw);
        }
      });
      card.addEventListener('dragend', function () {
        _activeDragPayload = null;
        rootEl.querySelectorAll('.rc-timebox-slot.is-drag-over').forEach(function (el) {
          el.classList.remove('is-drag-over');
        });
      });
    });

    scopeEl.querySelectorAll('[data-tb-quick-add]').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (!s || typeof s.addTimeboxBlock !== 'function') return;
        var payload = null;
        try { payload = RC_SAFE_JSON.safeJsonParse(btn.getAttribute('data-tb-quick-add') || '{}'); } catch (_) {}
        if (!payload || !payload.title) return;
        var dur = Number(payload.durationMin) || 60;
        var dayBlocks = getBlocksForDate(getStoreState(store), _calState.selectedDate);
        var slotMin = findFirstFreeSlot(dayBlocks, dur);
        if (_calState.activeModal && _calState.activeModal.type === 'mobile-tb-backlog') {
          _calState.activeModal = null;
        }
        var createdQuick = null;
        mutateAndSync(rootEl, store, function () {
          createdQuick = s.addTimeboxBlock({
            date: _calState.selectedDate,
            startMinute: slotMin,
            durationMinutes: dur,
            title: payload.title,
            category: payload.category || 'Sertifikasi',
            notes: payload.notes || '',
            completed: false,
            linkedTaskId: payload.taskId || null,
            linkedEventId: payload.linkedEventId || null,
            updatedAt: Date.now()
          });
        });
        if (createdQuick && global.RC_CAL_DB) global.RC_CAL_DB.onTimeboxAdded(createdQuick);
        toast('Ditambahkan ke ' + minutesToHHMM(slotMin) + ' (' + dur + 'm)');
      });
    });
  }

  function applyIncomingNavOpts(opts) {
    var ctx = opts || global.RC_NAV_CONTEXT || null;
    if (!ctx || typeof ctx !== 'object') return;
    if (ctx.mode && /^(year|month|week|day|timebox)$/.test(ctx.mode)) {
      _calState.mode = ctx.mode;
    }
    var targetDate = ctx.activeDate || ctx.selectedDate || (ctx.inspectPayload && ctx.inspectPayload.date);
    if (targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
      setSelectedDate(targetDate);
    }
    if (ctx.openAutoXlsx) {
      _calState.activeModal = { type: 'auto-xlsx', tab: 'upload' };
    }
  }

  /* --------------------------------------------------------------------------
     Public Module Registration & Exports
     -------------------------------------------------------------------------- */
  global.RC_VIEWS = global.RC_VIEWS || {};
  global.RC_VIEWS.calendar = function (rootEl, store, opts) {
    renderCalendarView(rootEl, store, opts);
    return function cleanupCalendar() {
      clearTimeout(_calModalCloseTimer);
      var staleHost = document.getElementById('rc-cal-modal-host');
      if (staleHost && staleHost.parentNode) staleHost.parentNode.removeChild(staleHost);
      if (global.RC_MOTION) global.RC_MOTION.setSheetDepth(false, 'cal-modal');
      if (_calPollTimer) {
        clearInterval(_calPollTimer);
        _calPollTimer = null;
      }
      if (_pomo.intervalId) {
        clearInterval(_pomo.intervalId);
        _pomo.intervalId = null;
      }
    };
  };

  global.RC_CALENDAR = {
    state: _calState,
    render: renderCalendarView,
    setMode: function (mode) {
      if (/^(year|month|week|day|timebox)$/.test(mode)) {
        _calState.mode = mode;
        if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);
      }
    },
    setDate: function (iso) {
      setSelectedDate(iso);
      if (_lastRenderedRoot) renderCalendarView(_lastRenderedRoot, _lastRenderedStore);
    },
    addTimeboxBlock: addTimeboxBlockProgrammatic,
    applyTemplate: applyTemplate,
    detectOverlaps: detectOverlaps,
    findFirstFreeSlot: findFirstFreeSlot,
    openAutoXlsxModal: function (tab) {
      _calState.activeModal = { type: 'auto-xlsx', tab: tab || 'upload' };
      if (_lastRenderedRoot) renderModalOnly(_lastRenderedRoot, _lastRenderedStore);
    },
    downloadXlsxTemplate: function () {
      return global.RC_XLSX_ENGINE ? global.RC_XLSX_ENGINE.downloadTemplate() : '';
    },
    commitAutoXlsxBatch: commitAutoXlsxBatch,
    deleteAutoXlsxBatch: deleteAutoXlsxBatch,
    moveCustomEvent: moveCustomEventWithUndo,
    convertEventToTimebox: convertEventToTimebox,
    deleteCustomEventWithUndo: deleteCustomEventWithUndo,
    resolveOverlaps: resolveOverlaps,
    stopFocusTimer: stopFocusTimer,
    startFocusTimer: startFocusTimer,
    pauseFocusTimer: pauseFocusTimer,
    resetFocusTimer: resetFocusTimer,
    getFocusState: function () {
      return Object.assign({}, _pomo, { remainingSec: getPomoRemainingSec() });
    },
    computeWeeklyOrgStats: computeWeeklyOrgStats
  };
})(typeof window !== 'undefined' ? window : globalThis);
