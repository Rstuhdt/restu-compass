/* RESTU COMPASS · Reactive State Store & localStorage Persistence */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'restu_compass_state_v1';
  var CUSTOM_EVENTS_KEY = 'rc_custom_calendar_events_v1';
  var _uidSeq = 0;

  var VALID_THEMES = { light: true, dark: true };
  var VALID_VIEWS = {
    dashboard: true,
    calendar: true,
    gantt: true,
    competitions: true,
    certifications: true,
    scholarships: true,
    organizations: true,
    internships: true,
    recruitment: true,
  };
  var VALID_TRACKS = {
    ALL: true,
    TRACK_1: true,
    TRACK_2: true,
    TRACK_3: true,
    TRACK_4: true,
  };
  var VALID_STATUSES = {
    planned: true,
    in_progress: true,
    completed: true,
    archived: true,
  };

  function clone(obj) {
    return RC_SAFE_JSON.safeJsonParse(JSON.stringify(obj));
  }

  function clamp(num, min, max) {
    var n = Number(num);
    if (!Number.isFinite(n)) return min;
    return Math.min(max, Math.max(min, n));
  }

  function normalizeTimeboxBlock(raw, fallbackIdx) {
    var b = raw && typeof raw === 'object' ? Object.assign({}, raw) : {};
    var startMin;
    if (b.startMinute !== undefined && b.startMinute !== null && Number.isFinite(Number(b.startMinute))) {
      startMin = Math.round(Number(b.startMinute));
    } else if (typeof b.startHour === 'string' && /^\d{1,2}:\d{2}/.test(b.startHour)) {
      var hp = b.startHour.split(':');
      startMin = (parseInt(hp[0], 10) || 0) * 60 + (parseInt(hp[1], 10) || 0);
    } else if (b.startHour !== undefined && b.startHour !== null && Number.isFinite(Number(b.startHour))) {
      startMin = Math.round(Number(b.startHour) * 60);
    } else {
      startMin = 540; // 09:00 default
    }
    startMin = clamp(startMin, 300, 1380); // 05:00 - 23:00

    var durMin;
    if (b.durationMinutes !== undefined && b.durationMinutes !== null && Number.isFinite(Number(b.durationMinutes))) {
      durMin = Math.round(Number(b.durationMinutes));
    } else if (b.durationMin !== undefined && b.durationMin !== null && Number.isFinite(Number(b.durationMin))) {
      durMin = Math.round(Number(b.durationMin));
    } else {
      durMin = 60;
    }
    durMin = clamp(durMin, 15, 480);

    var rawDate = typeof b.date === 'string' ? b.date.trim().slice(0, 10) : '';
    var safeDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '2027-01-06';
    var safeId = b.id ? String(b.id) : 'TB-' + Date.now() + '-' + (++_uidSeq) + '-' + (fallbackIdx || 0);
    var isDone = Boolean(b.completed || b.is_done);

    return {
      id: safeId,
      icsUid: b.icsUid || b.ics_uid || ('rc-tb-' + safeId + '@restucompass.app'),
      date: safeDate,
      startHour: Number((startMin / 60).toFixed(2)),
      startMinute: startMin,
      durationMin: durMin,
      durationMinutes: durMin,
      title: b.title ? String(b.title) : 'Blok Fokus Karier',
      category: b.category ? String(b.category) : 'Sertifikasi',
      priority: Number.isFinite(Number(b.priority)) ? Number(b.priority) : 3,
      notes: b.notes ? String(b.notes) : '',
      completed: isDone,
      doneAt: b.doneAt || b.done_at || (isDone ? Date.now() : null),
      focusSecondsLogged: Number.isFinite(Number(b.focusSecondsLogged !== undefined ? b.focusSecondsLogged : b.focus_seconds_logged))
        ? Number(b.focusSecondsLogged !== undefined ? b.focusSecondsLogged : b.focus_seconds_logged)
        : 0,
      linkedTaskId: b.linkedTaskId || b.linked_task_id || null,
      linkedEventId: b.linkedEventId || b.linked_event_id || null,
      alarmMinutesBefore: Number.isFinite(Number(b.alarmMinutesBefore !== undefined ? b.alarmMinutesBefore : b.alarm_minutes_before))
        ? Number(b.alarmMinutesBefore !== undefined ? b.alarmMinutesBefore : b.alarm_minutes_before)
        : 15,
      updatedAt: Number.isFinite(Number(b.updatedAt || b.updated_at)) ? Number(b.updatedAt || b.updated_at) : Date.now(),
    };
  }

  function buildDefaultDocumentVault() {
    var vault = {};
    var items =
      global.RC_DATA && Array.isArray(global.RC_DATA.documentVaultItems)
        ? global.RC_DATA.documentVaultItems
        : null;

    if (items && items.length > 0) {
      for (var i = 0; i < items.length; i++) {
        var item = items[i];
        vault[item.id] = {
          status: item.defaultStatus || 'pending',
          fileNote: '',
          updatedAt: null,
        };
      }
    } else {
      for (var n = 1; n <= 8; n++) {
        var id = 'DOC-' + (n < 10 ? '0' + n : String(n));
        vault[id] = {
          status: n === 5 || n === 6 ? 'in_progress' : 'pending',
          fileNote: '',
          updatedAt: null,
        };
      }
    }
    return vault;
  }

  function buildDefaultState() {
    return {
      theme: 'light',
      activeView: 'dashboard',
      globalTrackFilter: 'ALL',
      itemStatuses: {
        'COMP-18': 'completed',
        'ORG-01': 'in_progress',
        'INT-01': 'in_progress',
        'FT-01': 'completed',
      },
      certStudyHours: {},
      timeboxBlocks: [
        normalizeTimeboxBlock({
          id: 'TB-SEED-01',
          date: '2027-01-06',
          startHour: 7,
          durationMin: 60,
          title: 'Lari Kebugaran Pagi (Target >=2.400m Kemenkeu/BPK)',
          category: 'Kebugaran',
          notes: 'Bangun stamina aerobik 12 menit sejak kickoff Semester 2.',
          completed: true,
        }),
        normalizeTimeboxBlock({
          id: 'TB-SEED-02',
          date: '2027-01-06',
          startHour: 9,
          durationMin: 90,
          title: 'Unduh KHS Sem 1 & Daftar UNAIR ELPT Pusbamulya',
          category: 'Beasiswa',
          notes: 'Kunci IPK >=3,85 & jadwalkan sertifikat bahasa modal Sobat Bumi/BU.',
          completed: false,
          linkedEventId: 'CAL-2027-001',
        }),
        normalizeTimeboxBlock({
          id: 'TB-SEED-03',
          date: '2027-01-06',
          startHour: 13.5,
          durationMin: 90,
          title: 'Eksekusi Aksi Mikro Hijau Sobat Bumi (>=3 Foto Nyata)',
          category: 'Beasiswa',
          notes: 'Dokumentasi lapangan wajib karya tulis Beasiswa Pertamina Sobat Bumi.',
          completed: false,
          linkedEventId: 'CAL-2027-001',
        }),
        normalizeTimeboxBlock({
          id: 'TB-SEED-04',
          date: '2027-01-06',
          startHour: 16,
          durationMin: 90,
          title: 'Riset Emiten KSPM Divisi Asset Management (BEI Watchlist)',
          category: 'Organisasi',
          notes: 'Susun 1 ringkasan valuasi fundamental emiten BUMN untuk diskusi KSPM.',
          completed: false,
        }),
      ],
      documentVault: buildDefaultDocumentVault(),
      customNotes: {},
      orgSimulatorRoles: {},
      skdSim: {
        twk: 120,
        tiu: 150,
        tkp: 190,
        skb: 85,
      },
      upNextDone: {},
      compChecklists: {},
      customCompetitions: [],
      certCredentials: {},
      playbookChecklists: {},
      playbookAuditScores: {},
      languageScores: {},
      orgH30Checklist: {},
      internshipPipeline: {
        'INT-01': {
          stage: 'loa_scheduled',
          notes: 'Hadiah Juara 1 KEC 2026 - koordinasi Feb 2027',
          submittedDate: '2027-02-15',
          updatedAt: '2026-12-02',
        },
      },
      internshipChecklists: {},
      sksSimulator: {
        primaryId: 'INT-03',
        useMagangBerdampak: true,
        parallelSempro: true,
        parallelCfaL1: true,
        parallelIelts: false,
      },
      tpdSim: {
        tpdPct: 88,
        toeflItp: 590,
      },
      shlSim: {
        shlPct: 87,
        toeic: 865,
      },
    };
  }

  function mergeWithDefaults(parsed) {
    var def = buildDefaultState();
    if (!parsed || typeof parsed !== 'object') return def;

    var next = clone(def);

    if (VALID_THEMES[parsed.theme]) next.theme = parsed.theme;
    if (VALID_VIEWS[parsed.activeView]) next.activeView = parsed.activeView;
    if (VALID_TRACKS[parsed.globalTrackFilter]) next.globalTrackFilter = parsed.globalTrackFilter;

    if (parsed.itemStatuses && typeof parsed.itemStatuses === 'object') {
      var mergedStatuses = Object.assign({}, def.itemStatuses);
      Object.keys(parsed.itemStatuses).forEach(function (k) {
        var st = parsed.itemStatuses[k];
        if (VALID_STATUSES[st]) mergedStatuses[k] = st;
      });
      next.itemStatuses = mergedStatuses;
    }

    if (parsed.certStudyHours && typeof parsed.certStudyHours === 'object') {
      Object.keys(parsed.certStudyHours).forEach(function (k) {
        var h = Number(parsed.certStudyHours[k]);
        if (Number.isFinite(h) && h >= 0) next.certStudyHours[k] = h;
      });
    }

    if (Array.isArray(parsed.timeboxBlocks)) {
      next.timeboxBlocks = parsed.timeboxBlocks.map(function (b, idx) {
        return normalizeTimeboxBlock(b, idx);
      });
    }

    if (parsed.documentVault && typeof parsed.documentVault === 'object') {
      Object.keys(parsed.documentVault).forEach(function (docId) {
        var entry = parsed.documentVault[docId];
        if (entry && typeof entry === 'object') {
          var base = next.documentVault[docId] || { status: 'pending', fileNote: '', updatedAt: null };
          next.documentVault[docId] = {
            status: entry.status ? String(entry.status) : base.status,
            fileNote: entry.fileNote !== undefined ? String(entry.fileNote) : base.fileNote,
            updatedAt: entry.updatedAt || base.updatedAt,
          };
        }
      });
    }

    if (parsed.customNotes && typeof parsed.customNotes === 'object') {
      Object.keys(parsed.customNotes).forEach(function (k) {
        if (parsed.customNotes[k] !== undefined && parsed.customNotes[k] !== null) {
          next.customNotes[k] = String(parsed.customNotes[k]);
        }
      });
    }

    if (parsed.orgSimulatorRoles && typeof parsed.orgSimulatorRoles === 'object') {
      Object.keys(parsed.orgSimulatorRoles).forEach(function (semKey) {
        var val = parsed.orgSimulatorRoles[semKey];
        if (typeof val === 'number' && Number.isFinite(val)) {
          next.orgSimulatorRoles[semKey] = clamp(val, 0, 40);
        } else if (val && typeof val === 'object') {
          next.orgSimulatorRoles[semKey] = val;
        }
      });
    }

    if (parsed.skdSim && typeof parsed.skdSim === 'object') {
      next.skdSim = {
        twk: clamp(parsed.skdSim.twk !== undefined ? parsed.skdSim.twk : def.skdSim.twk, 0, 150),
        tiu: clamp(parsed.skdSim.tiu !== undefined ? parsed.skdSim.tiu : def.skdSim.tiu, 0, 175),
        tkp: clamp(parsed.skdSim.tkp !== undefined ? parsed.skdSim.tkp : def.skdSim.tkp, 0, 225),
        skb: clamp(parsed.skdSim.skb !== undefined ? parsed.skdSim.skb : def.skdSim.skb, 0, 100),
      };
    }

    if (parsed.upNextDone && typeof parsed.upNextDone === 'object') {
      Object.keys(parsed.upNextDone).forEach(function (k) {
        if (parsed.upNextDone[k]) next.upNextDone[String(k)] = true;
      });
    }

    if (parsed.compChecklists && typeof parsed.compChecklists === 'object') {
      Object.keys(parsed.compChecklists).forEach(function (k) {
        var entry = parsed.compChecklists[k];
        if (entry && typeof entry === 'object') {
          var steps = Array.isArray(entry.steps) ? entry.steps.slice(0, 5).map(Boolean) : [false, false, false, false, false];
          while (steps.length < 5) steps.push(false);
          next.compChecklists[String(k)] = {
            stage: entry.stage ? String(entry.stage) : 'Planned',
            steps: steps,
          };
        }
      });
    }

    if (Array.isArray(parsed.customCompetitions)) {
      next.customCompetitions = parsed.customCompetitions.filter(function (c) {
        return c && typeof c === 'object' && (c.id || c.name);
      });
    }

    if (parsed.certCredentials && typeof parsed.certCredentials === 'object') {
      Object.keys(parsed.certCredentials).forEach(function (k) {
        var entry = parsed.certCredentials[k];
        if (entry && typeof entry === 'object') {
          next.certCredentials[String(k)] = {
            examDate: entry.examDate ? String(entry.examDate) : '',
            credId: entry.credId ? String(entry.credId) : '',
            expiry: entry.expiry ? String(entry.expiry) : '',
          };
        }
      });
    }

    if (parsed.playbookChecklists && typeof parsed.playbookChecklists === 'object') {
      Object.keys(parsed.playbookChecklists).forEach(function (k) {
        if (parsed.playbookChecklists[k]) next.playbookChecklists[String(k)] = true;
      });
    }

    if (parsed.playbookAuditScores && typeof parsed.playbookAuditScores === 'object') {
      Object.keys(parsed.playbookAuditScores).forEach(function (k) {
        var v = Number(parsed.playbookAuditScores[k]);
        if (Number.isFinite(v)) next.playbookAuditScores[String(k)] = clamp(v, 0, 100);
      });
    }

    if (parsed.languageScores && typeof parsed.languageScores === 'object') {
      Object.keys(parsed.languageScores).forEach(function (k) {
        var val = parsed.languageScores[k];
        if (val !== undefined && val !== null && val !== '') {
          var n = Number(val);
          if (Number.isFinite(n) && n >= 0) next.languageScores[String(k)] = n;
        }
      });
    }

    if (parsed.orgH30Checklist && typeof parsed.orgH30Checklist === 'object') {
      Object.keys(parsed.orgH30Checklist).forEach(function (k) {
        if (parsed.orgH30Checklist[k]) next.orgH30Checklist[String(k)] = true;
      });
    }

    if (parsed.internshipPipeline && typeof parsed.internshipPipeline === 'object') {
      Object.keys(parsed.internshipPipeline).forEach(function (k) {
        var entry = parsed.internshipPipeline[k];
        if (entry && typeof entry === 'object') {
          next.internshipPipeline[String(k)] = {
            stage: entry.stage ? String(entry.stage) : 'watchlist',
            notes: entry.notes ? String(entry.notes) : '',
            submittedDate: entry.submittedDate ? String(entry.submittedDate) : '',
            updatedAt: entry.updatedAt ? String(entry.updatedAt) : '',
          };
        }
      });
    }

    if (parsed.internshipChecklists && typeof parsed.internshipChecklists === 'object') {
      Object.keys(parsed.internshipChecklists).forEach(function (k) {
        var entry = parsed.internshipChecklists[k];
        if (entry && typeof entry === 'object') {
          next.internshipChecklists[String(k)] = Object.assign({}, entry);
        }
      });
    }

    if (parsed.sksSimulator && typeof parsed.sksSimulator === 'object') {
      next.sksSimulator = {
        primaryId: parsed.sksSimulator.primaryId ? String(parsed.sksSimulator.primaryId) : def.sksSimulator.primaryId,
        useMagangBerdampak: parsed.sksSimulator.useMagangBerdampak !== undefined ? Boolean(parsed.sksSimulator.useMagangBerdampak) : def.sksSimulator.useMagangBerdampak,
        parallelSempro: parsed.sksSimulator.parallelSempro !== undefined ? Boolean(parsed.sksSimulator.parallelSempro) : def.sksSimulator.parallelSempro,
        parallelCfaL1: parsed.sksSimulator.parallelCfaL1 !== undefined ? Boolean(parsed.sksSimulator.parallelCfaL1) : def.sksSimulator.parallelCfaL1,
        parallelIelts: parsed.sksSimulator.parallelIelts !== undefined ? Boolean(parsed.sksSimulator.parallelIelts) : def.sksSimulator.parallelIelts,
      };
    }

    if (parsed.tpdSim && typeof parsed.tpdSim === 'object') {
      next.tpdSim = {
        tpdPct: clamp(parsed.tpdSim.tpdPct !== undefined ? parsed.tpdSim.tpdPct : def.tpdSim.tpdPct, 0, 100),
        toeflItp: clamp(parsed.tpdSim.toeflItp !== undefined ? parsed.tpdSim.toeflItp : def.tpdSim.toeflItp, 310, 677),
      };
    }

    if (parsed.shlSim && typeof parsed.shlSim === 'object') {
      next.shlSim = {
        shlPct: clamp(parsed.shlSim.shlPct !== undefined ? parsed.shlSim.shlPct : def.shlSim.shlPct, 0, 100),
        toeic: clamp(parsed.shlSim.toeic !== undefined ? parsed.shlSim.toeic : def.shlSim.toeic, 0, 990),
      };
    }

    return next;
  }

  function vaultReadStr(key) {
    try {
      if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.vaultGetItem === 'function') {
        return global.RC_CRYPTO_VAULT.vaultGetItem(key);
      }
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        return global.localStorage.getItem(key);
      }
    } catch (_) {}
    return null;
  }

  function vaultWriteStr(key, val) {
    try {
      if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.vaultSetItem === 'function') {
        global.RC_CRYPTO_VAULT.vaultSetItem(key, val);
        return;
      }
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        global.localStorage.setItem(key, val);
      }
    } catch (_) {}
  }

  function hasLocalStorage() {
    try {
      return typeof global.localStorage !== 'undefined' && global.localStorage !== null;
    } catch (_) {
      return false;
    }
  }

  function loadInitialState() {
    try {
      var raw = vaultReadStr(STORAGE_KEY);
      if (!raw) return buildDefaultState();
      var parsed = RC_SAFE_JSON.safeJsonParse(raw);
      return mergeWithDefaults(parsed);
    } catch (_) {
      return buildDefaultState();
    }
  }

  var state = loadInitialState();
  var listeners = [];

  function syncThemeDOM() {
    try {
      if (typeof global.document !== 'undefined' && global.document.documentElement) {
        global.document.documentElement.setAttribute('data-theme', state.theme);
      }
      if (hasLocalStorage()) {
        global.localStorage.setItem('rc_theme_pref', state.theme === 'dark' ? 'dark' : 'light');
      }
    } catch (_) {
      // ignore in headless/non-DOM environments
    }
  }

  function persist() {
    vaultWriteStr(STORAGE_KEY, JSON.stringify(state));
  }

  function notify() {
    var snapshot = clone(state);
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](snapshot);
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('[RC_STORE listener error]', err);
        }
      }
    }
  }

  function commit(mutator) {
    mutator(state);
    persist();
    syncThemeDOM();
    notify();
    return clone(state);
  }

  syncThemeDOM();

  var RC_STORE = {
    STORAGE_KEY: STORAGE_KEY,

    getState: function () {
      return clone(state);
    },

    subscribe: function (fn) {
      if (typeof fn !== 'function') return function () {};
      listeners.push(fn);
      return function unsubscribe() {
        var idx = listeners.indexOf(fn);
        if (idx !== -1) listeners.splice(idx, 1);
      };
    },

    setTheme: function (theme) {
      if (!VALID_THEMES[theme]) return clone(state);
      return commit(function (s) {
        s.theme = theme;
      });
    },

    toggleTheme: function () {
      return commit(function (s) {
        s.theme = s.theme === 'dark' ? 'light' : 'dark';
      });
    },

    setActiveView: function (view) {
      if (!VALID_VIEWS[view]) return clone(state);
      return commit(function (s) {
        s.activeView = view;
      });
    },

    setGlobalTrack: function (track) {
      if (!VALID_TRACKS[track]) return clone(state);
      return commit(function (s) {
        s.globalTrackFilter = track;
      });
    },

    setGlobalTrackFilter: function (track) {
      return RC_STORE.setGlobalTrack(track);
    },

    setTrackFilter: function (track) {
      return RC_STORE.setGlobalTrack(track);
    },

    setItemStatus: function (id, status) {
      if (!id || !VALID_STATUSES[status]) return clone(state);
      return commit(function (s) {
        s.itemStatuses[String(id)] = status;
      });
    },

    setCertHours: function (id, hours) {
      if (!id) return clone(state);
      var h = Math.max(0, Number(hours) || 0);
      return commit(function (s) {
        s.certStudyHours[String(id)] = Math.round(h * 10) / 10;
      });
    },

    setCertStudyHours: function (id, hours) {
      return RC_STORE.setCertHours(id, hours);
    },

    setStudyHours: function (id, hours) {
      return RC_STORE.setCertHours(id, hours);
    },

    addTimeboxBlock: function (block) {
      var normalized = normalizeTimeboxBlock(block, state.timeboxBlocks.length + 1);
      if (!block || !block.id) {
        normalized.id = 'TB-' + Date.now() + '-' + (++_uidSeq);
      }
      commit(function (s) {
        var exists = s.timeboxBlocks.some(function (x) { return x.id === normalized.id; });
        if (exists) normalized.id = 'TB-' + Date.now() + '-' + (++_uidSeq);
        s.timeboxBlocks.push(normalized);
      });
      return clone(normalized);
    },

    updateTimeboxBlock: function (id, patch) {
      if (!id || !patch || typeof patch !== 'object') return null;
      var updated = null;
      commit(function (s) {
        for (var i = 0; i < s.timeboxBlocks.length; i++) {
          if (s.timeboxBlocks[i].id === id) {
            var merged = Object.assign({}, s.timeboxBlocks[i], patch);
            // If startHour or durationMin is patched without startMinute/durationMinutes, clear the stale twin so normalize picks up the patched key
            if (patch.startHour !== undefined && patch.startMinute === undefined) {
              delete merged.startMinute;
            }
            if (patch.startMinute !== undefined && patch.startHour === undefined) {
              delete merged.startHour;
            }
            if (patch.durationMin !== undefined && patch.durationMinutes === undefined) {
              delete merged.durationMinutes;
            }
            if (patch.durationMinutes !== undefined && patch.durationMin === undefined) {
              delete merged.durationMin;
            }
            if (patch.updatedAt === undefined) merged.updatedAt = Date.now();
            updated = normalizeTimeboxBlock(merged, i);
            s.timeboxBlocks[i] = updated;
            break;
          }
        }
      });
      return updated ? clone(updated) : null;
    },

    deleteTimeboxBlock: function (id) {
      if (!id) return clone(state);
      return commit(function (s) {
        s.timeboxBlocks = s.timeboxBlocks.filter(function (b) {
          return b.id !== id;
        });
      });
    },

    batchReplaceTimeboxDate: function (dateIso, newBlocks) {
      var list = Array.isArray(newBlocks) ? newBlocks : [];
      var created = [];
      commit(function (s) {
        if (dateIso && /^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
          s.timeboxBlocks = s.timeboxBlocks.filter(function (b) { return b.date !== dateIso; });
        }
        for (var i = 0; i < list.length; i++) {
          var nb = normalizeTimeboxBlock(list[i], i);
          s.timeboxBlocks.push(nb);
          created.push(clone(nb));
        }
      });
      return created;
    },

    batchUpdateTimeboxPositions: function (patchesMap) {
      if (!patchesMap || typeof patchesMap !== 'object') return clone(state);
      return commit(function (s) {
        var now = Date.now();
        for (var i = 0; i < s.timeboxBlocks.length; i++) {
          var b = s.timeboxBlocks[i];
          var p = patchesMap[b.id];
          if (p && typeof p === 'object') {
            var merged = Object.assign({}, b, p, { updatedAt: p.updatedAt || now });
            if (p.startMinute !== undefined && p.startHour === undefined) delete merged.startHour;
            s.timeboxBlocks[i] = normalizeTimeboxBlock(merged, i);
          }
        }
      });
    },

    toggleTimeboxComplete: function (id) {
      if (!id) return clone(state);
      return commit(function (s) {
        var now = Date.now();
        for (var i = 0; i < s.timeboxBlocks.length; i++) {
          if (s.timeboxBlocks[i].id === id) {
            s.timeboxBlocks[i].completed = !s.timeboxBlocks[i].completed;
            s.timeboxBlocks[i].doneAt = s.timeboxBlocks[i].completed ? now : null;
            s.timeboxBlocks[i].updatedAt = now;
            break;
          }
        }
      });
    },

    setDocumentVaultItem: function (id, patch) {
      if (!id || !patch || typeof patch !== 'object') return clone(state);
      return commit(function (s) {
        var cur = s.documentVault[id] || { status: 'pending', fileNote: '', updatedAt: null };
        s.documentVault[id] = {
          status: patch.status !== undefined ? String(patch.status) : cur.status,
          fileNote: patch.fileNote !== undefined ? String(patch.fileNote) : cur.fileNote,
          updatedAt: patch.updatedAt !== undefined ? patch.updatedAt : new Date().toISOString(),
        };
      });
    },

    setVaultItem: function (id, patch) {
      return RC_STORE.setDocumentVaultItem(id, patch);
    },

    setCustomNote: function (id, text) {
      if (!id) return clone(state);
      return commit(function (s) {
        var clean = text === undefined || text === null ? '' : String(text);
        if (clean.trim() === '') {
          delete s.customNotes[id];
        } else {
          s.customNotes[id] = clean;
        }
      });
    },

    setSkdSim: function (patch) {
      if (!patch || typeof patch !== 'object') return clone(state);
      return commit(function (s) {
        s.skdSim = {
          twk: patch.twk !== undefined ? clamp(patch.twk, 0, 150) : s.skdSim.twk,
          tiu: patch.tiu !== undefined ? clamp(patch.tiu, 0, 175) : s.skdSim.tiu,
          tkp: patch.tkp !== undefined ? clamp(patch.tkp, 0, 225) : s.skdSim.tkp,
          skb: patch.skb !== undefined ? clamp(patch.skb, 0, 100) : s.skdSim.skb,
        };
      });
    },

    setOrgSimHour: function (sem, hours) {
      if (!sem) return clone(state);
      return commit(function (s) {
        s.orgSimulatorRoles[String(sem)] = clamp(hours, 0, 40);
      });
    },

    logCertHours: function (id, delta) {
      if (!id) return clone(state);
      var d = Number(delta) || 0;
      return commit(function (s) {
        var cur = Number(s.certStudyHours[String(id)] || 0);
        s.certStudyHours[String(id)] = Math.max(0, Math.round((cur + d) * 10) / 10);
      });
    },

    toggleUpNext: function (id) {
      if (!id) return clone(state);
      var key = String(id);
      return commit(function (s) {
        if (s.upNextDone[key]) delete s.upNextDone[key];
        else s.upNextDone[key] = true;
      });
    },

    setCompChecklist: function (id, patch) {
      if (!id || !patch || typeof patch !== 'object') return clone(state);
      var key = String(id);
      return commit(function (s) {
        var cur = s.compChecklists[key] || { stage: 'Planned', steps: [false, false, false, false, false] };
        var steps = Array.isArray(patch.steps) ? patch.steps.slice(0, 5).map(Boolean) : cur.steps.slice(0, 5);
        while (steps.length < 5) steps.push(false);
        var nextStage = patch.stage !== undefined ? String(patch.stage) : cur.stage;
        s.compChecklists[key] = { stage: nextStage, steps: steps };
        if (patch.stage !== undefined) {
          if (nextStage === 'Winner') s.itemStatuses[key] = 'completed';
          else if (nextStage === 'Registering' || nextStage === 'Drafting' || nextStage === 'Finalist') s.itemStatuses[key] = 'in_progress';
          else if (nextStage === 'Planned') s.itemStatuses[key] = 'planned';
        }
      });
    },

    addCustomCompetition: function (comp) {
      if (!comp || typeof comp !== 'object' || !comp.name) return clone(state);
      return commit(function (s) {
        s.customCompetitions.push(Object.assign({ id: 'COMP-USR-' + Date.now() }, comp));
      });
    },

    deleteCustomCompetition: function (id) {
      if (!id) return clone(state);
      return commit(function (s) {
        s.customCompetitions = s.customCompetitions.filter(function (c) { return String(c.id) !== String(id); });
      });
    },

    setCertCredential: function (id, patch) {
      if (!id || !patch || typeof patch !== 'object') return clone(state);
      var key = String(id);
      return commit(function (s) {
        var cur = s.certCredentials[key] || { examDate: '', credId: '', expiry: '' };
        s.certCredentials[key] = {
          examDate: patch.examDate !== undefined ? String(patch.examDate) : cur.examDate,
          credId: patch.credId !== undefined ? String(patch.credId) : cur.credId,
          expiry: patch.expiry !== undefined ? String(patch.expiry) : cur.expiry,
        };
      });
    },

    togglePlaybookCheck: function (docId) {
      if (!docId) return clone(state);
      var key = String(docId);
      return commit(function (s) {
        if (s.playbookChecklists[key]) delete s.playbookChecklists[key];
        else s.playbookChecklists[key] = true;
      });
    },

    setPlaybookAuditScore: function (auditId, pct) {
      if (!auditId) return clone(state);
      var key = String(auditId);
      return commit(function (s) {
        s.playbookAuditScores[key] = clamp(pct, 0, 100);
      });
    },

    setLanguageScore: function (langId, score) {
      if (!langId) return clone(state);
      var key = String(langId);
      return commit(function (s) {
        if (score === '' || score === null || score === undefined || !Number.isFinite(Number(score))) {
          delete s.languageScores[key];
        } else {
          s.languageScores[key] = Number(score);
        }
      });
    },

    toggleOrgH30: function (itemId) {
      if (!itemId) return clone(state);
      var key = String(itemId);
      return commit(function (s) {
        if (s.orgH30Checklist[key]) delete s.orgH30Checklist[key];
        else s.orgH30Checklist[key] = true;
      });
    },

    setInternshipPipeline: function (id, patch) {
      if (!id || !patch || typeof patch !== 'object') return clone(state);
      var key = String(id);
      return commit(function (s) {
        var cur = s.internshipPipeline[key] || { stage: 'watchlist', notes: '', submittedDate: '', updatedAt: '' };
        s.internshipPipeline[key] = {
          stage: patch.stage !== undefined ? String(patch.stage) : cur.stage,
          notes: patch.notes !== undefined ? String(patch.notes) : cur.notes,
          submittedDate: patch.submittedDate !== undefined ? String(patch.submittedDate) : cur.submittedDate,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        if (patch.stage !== undefined) {
          var stg = patch.stage;
          if (stg === 'completed_sks') s.itemStatuses[key] = 'completed';
          else if (stg === 'watchlist') s.itemStatuses[key] = 'planned';
          else s.itemStatuses[key] = 'in_progress';
        }
      });
    },

    resetInternshipPipeline: function () {
      return commit(function (s) {
        s.internshipPipeline = {
          'INT-01': {
            stage: 'loa_scheduled',
            notes: 'Hadiah Juara 1 KEC 2026 - koordinasi Feb 2027',
            submittedDate: '2027-02-15',
            updatedAt: new Date().toISOString().slice(0, 10),
          },
        };
      });
    },

    toggleInternshipDoc: function (intId, docKey) {
      if (!intId || !docKey) return clone(state);
      var k = String(intId);
      return commit(function (s) {
        var cur = Object.assign({}, s.internshipChecklists[k] || {});
        cur[String(docKey)] = !cur[String(docKey)];
        s.internshipChecklists[k] = cur;
      });
    },

    setSksSimulator: function (patch) {
      if (!patch || typeof patch !== 'object') return clone(state);
      return commit(function (s) {
        s.sksSimulator = Object.assign({}, s.sksSimulator || {}, patch);
      });
    },

    setTpdSim: function (patch) {
      if (!patch || typeof patch !== 'object') return clone(state);
      return commit(function (s) {
        s.tpdSim = {
          tpdPct: patch.tpdPct !== undefined ? clamp(patch.tpdPct, 0, 100) : (s.tpdSim ? s.tpdSim.tpdPct : 88),
          toeflItp: patch.toeflItp !== undefined ? clamp(patch.toeflItp, 310, 677) : (s.tpdSim ? s.tpdSim.toeflItp : 590),
        };
      });
    },

    setShlSim: function (patch) {
      if (!patch || typeof patch !== 'object') return clone(state);
      return commit(function (s) {
        s.shlSim = {
          shlPct: patch.shlPct !== undefined ? clamp(patch.shlPct, 0, 100) : (s.shlSim ? s.shlSim.shlPct : 87),
          toeic: patch.toeic !== undefined ? clamp(patch.toeic, 0, 990) : (s.shlSim ? s.shlSim.toeic : 865),
        };
      });
    },

    getSnap: function () {
      var customEvents = [];
      var backlogTasks = [];
      var pomoState = null;
      try {
        var rawEv = vaultReadStr(CUSTOM_EVENTS_KEY);
        if (rawEv) {
          var parsedEv = RC_SAFE_JSON.safeJsonParse(rawEv);
          if (Array.isArray(parsedEv)) customEvents = parsedEv;
        }
        var rawBl = vaultReadStr('rc_tb_backlog_tasks_v1');
        if (rawBl) {
          var parsedBl = RC_SAFE_JSON.safeJsonParse(rawBl);
          if (Array.isArray(parsedBl)) backlogTasks = parsedBl;
        }
        var rawPom = vaultReadStr('rc_tb_pomo_state_v1');
        if (rawPom) {
          pomoState = RC_SAFE_JSON.safeJsonParse(rawPom);
        }
      } catch (_) {}
      var stSnap = clone(state);
      var payload = {
        app: 'RESTU COMPASS',
        schemaKey: STORAGE_KEY,
        version: 2,
        exportedAt: new Date().toISOString(),
        summary: {
          timeboxBlocks: (stSnap.timeboxBlocks || []).length,
          customCalendarEvents: customEvents.length,
          timeboxBacklogTasks: backlogTasks.length,
          trackedStatuses: Object.keys(stSnap.itemStatuses || {}).length,
          studyCertsLogged: Object.keys(stSnap.certStudyHours || {}).length,
          vaultDocs: Object.keys(stSnap.documentVault || {}).length,
        },
        customCalendarEvents: customEvents,
        timeboxBacklogTasks: backlogTasks,
        pomodoroState: pomoState,
        state: stSnap,
      };
      return JSON.stringify(payload, null, 2);
    },

    applySnap: function (str) {
      var parsed;
      try {
        if (typeof str === 'string') {
          parsed = RC_SAFE_JSON.safeJsonParse(str);
        } else if (str && typeof str === 'object') {
          parsed = RC_SAFE_JSON.sanitizePlainValue(str);
        } else {
          return { ok: false, error: 'Format backup tidak dikenali.' };
        }
      } catch (e) {
        return { ok: false, error: 'JSON tidak valid: ' + e.message };
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: 'Format backup tidak dikenali.' };
      }
      var candidate = parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
      var hasRecognizedKey = ['theme', 'activeView', 'globalTrackFilter', 'itemStatuses', 'timeboxBlocks', 'documentVault', 'certStudyHours', 'skdSim', 'customNotes'].some(function (k) {
        return Object.prototype.hasOwnProperty.call(candidate, k);
      }) || Array.isArray(parsed.customCalendarEvents) || Array.isArray(parsed.timeboxBacklogTasks);
      if (!hasRecognizedKey) {
        return { ok: false, error: 'File JSON bukan backup state RESTU COMPASS yang valid.' };
      }
      var merged = mergeWithDefaults(candidate);
      var importedEventsCount = 0;
      var importedBacklogCount = 0;
      if (Array.isArray(parsed.customCalendarEvents)) {
        try {
          var cleanEv = parsed.customCalendarEvents.filter(function (x) { return x && typeof x === 'object' && x.title && x.date; });
          vaultWriteStr(CUSTOM_EVENTS_KEY, JSON.stringify(cleanEv));
          importedEventsCount = cleanEv.length;
        } catch (_) {}
      }
      if (Array.isArray(parsed.timeboxBacklogTasks)) {
        try {
          var cleanBl = parsed.timeboxBacklogTasks.filter(function (x) { return x && typeof x === 'object' && x.title; });
          vaultWriteStr('rc_tb_backlog_tasks_v1', JSON.stringify(cleanBl));
          importedBacklogCount = cleanBl.length;
        } catch (_) {}
      }
      if (parsed.pomodoroState && typeof parsed.pomodoroState === 'object') {
        try {
          vaultWriteStr('rc_tb_pomo_state_v1', JSON.stringify(RC_SAFE_JSON.sanitizePlainValue(parsed.pomodoroState)));
        } catch (_) {}
      }
      commit(function () {
        state = merged;
      });
      if (global.RC_CAL_DB && typeof global.RC_CAL_DB.rehydrateLocal === 'function') {
        try { global.RC_CAL_DB.rehydrateLocal(); } catch (_) {}
      }
      return {
        ok: true,
        state: clone(state),
        stats: {
          timeboxBlocks: (state.timeboxBlocks || []).length,
          customCalendarEvents: importedEventsCount,
          timeboxBacklogTasks: importedBacklogCount,
          trackedStatuses: Object.keys(state.itemStatuses || {}).length,
        },
      };
    },

    reloadFromVault: function () {
      state = loadInitialState();
      syncThemeDOM();
      notify();
      if (global.RC_CAL_DB && typeof global.RC_CAL_DB.rehydrateLocal === 'function') {
        try { global.RC_CAL_DB.rehydrateLocal(); } catch (_) {}
      }
      return clone(state);
    },

    resetToDefaults: function () {
      var fresh = buildDefaultState();
      commit(function () {
        state = fresh;
      });
      return clone(state);
    },
  };

  global.RC_STORE = RC_STORE;
})(typeof window !== 'undefined' ? window : globalThis);
