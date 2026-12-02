/* RESTU COMPASS - Module 10 Sync Engine */
(function (G) {
 'use strict';
 var IDB_NAME = 'restu_compass_idb_v2', IDB_VER = 2;
 var LS_STATE = 'restu_compass_state_v1', LS_EVENTS = 'rc_custom_calendar_events_v1', LS_META = 'rc_sync_meta_cache_v2', LS_OUT = 'rc_sync_outbox_mirror_v2';
 var LEGACY_KEYS = ['rc_sch_playbooks_v1', 'rc_lang_scores_v1', 'rc_org_h30_v1', 'rc_org_sim_hours_v1', 'rc_int_kanban_v1'];
 var DEFAULT_CLOUD_CONFIG = {adapter:"gas",apiUrl:"https://script.google.com/macros/s/AKfycby-3xvvrbg_20RNywHrBbq4U6frkLow__hu94QSSB4I2tPrbUvQyq7Cs50ZGh-WRJ20LA/exec",workspaceId:"ws_restu_hidayat_2026",syncKey:"",pollIntervalMs:30000,debounceMs:800};
 var _db = null, _rec = {}, _out = {}, _meta = {}, _snap = null, _applying = false, _syncP = null, _resync = false;
 var _debT = null, _retT = null, _polT = null, _retN = 0, _backoff = [2000, 5000, 15000, 60000];
 var _skew = 0, _pass = '', _aesKey = null, _salt = '', _conflicts = [], _hadPre = false, _origSet = null, _bootP = null;
 var _st = { state: 'local', online: typeof navigator !== 'undefined' ? navigator.onLine !== false : true, queuedCount: 0, lastSyncAt: 0, cursor: 0, lastError: '', needsPassphrase: false, deviceId: '' };
 var E2EE_FIELDS = { entity_states: ['personal_note'], custom_entities: ['payload_json'], timebox_blocks: ['title', 'notes'], custom_calendar_events: ['title', 'notes'], tracker_metrics: ['metric_value_json'], kanban_pipelines: ['meta_json'], simulator_snapshots: ['payload_json'] };
 var CL_SPECS = [['PB:', 'playbookChecklists', 'PB', 0], ['ORG-H30:', 'orgH30Checklist', 'ORG-H30', 0], ['UPNEXT:', 'upNextDone', 'UPNEXT', 0], ['COMP-CL:', 'compChecklists', 'COMP-CL', 1], ['INT-DOC:', 'internshipChecklists', 'INT-DOC', 1], ['DOC:', 'documentVault', 'DOC-VAULT', 1]];
 var METRIC_MAP = [['lang:scores', 'languageScores'], ['org:sim_roles', 'orgSimulatorRoles'], ['sch:playbook_audit', 'playbookAuditScores']];
 var SIM_MAP = [['skd_latest', 'skdSim'], ['tpd_latest', 'tpdSim'], ['shl_latest', 'shlSim'], ['sks_latest', 'sksSimulator']];
 var ALL_TABLES = ['user_preferences', 'entity_states', 'custom_entities', 'timebox_blocks', 'custom_calendar_events', 'certification_progress', 'checklists_progress', 'tracker_metrics', 'kanban_pipelines', 'simulator_snapshots'];
 function jParse(s, fb) { try { return JSON.parse(s); } catch (_) { return fb; } }
 function clone(v) { return JSON.parse(JSON.stringify(v)); }
 function tsNow() { return Date.now() + _skew; }
 function lsGet(k) { try { return G.localStorage ? G.localStorage.getItem(k) : null; } catch (_) { return null; } }
 function lsSet(k, v) { try { if (G.localStorage) { if (_origSet) _origSet.call(G.localStorage, k, v); else G.localStorage.setItem(k, v); } } catch (_) {} }
 function b64E(u) { var s = ''; for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); }
 function b64D(s) { var b = atob(s), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
 function genId(p) {
  var r = '';
  if (G.crypto && G.crypto.getRandomValues) { var a = new Uint8Array(8); G.crypto.getRandomValues(a); for (var i = 0; i < 8; i++) r += a[i].toString(16).padStart(2, '0'); }
  else r = Math.random().toString(16).slice(2, 10);
  return (p || 'id') + '_' + Date.now() + '_' + r;
 }
 function devInfo() {
  var u = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  var m = /iPhone|iPad|Android|Mobile/i.test(u) || (typeof window !== 'undefined' && window.innerWidth <= 768);
  var o = /iPhone|iPad/i.test(u) ? 'iOS' : (/Android/i.test(u) ? 'Android' : (/Mac/i.test(u) ? 'macOS' : (/Win/i.test(u) ? 'Windows' : 'Desktop')));
  var b = /Edg/i.test(u) ? 'Edge' : (/Chrome/i.test(u) ? 'Chrome' : (/Safari/i.test(u) ? 'Safari' : 'Browser'));
  return { device_type: m ? 'mobile' : 'desktop', device_name: o + ' ' + b };
 }
 function entityTypeOf(id) {
  var s = String(id || ''), m = { 'COMP-': 'competition', 'CERT-': 'certification', 'SCH-': 'scholarship', 'ORG-': 'organization', 'INT-': 'internship', 'REC-': 'recruitment', 'CAL-': 'event', 'FT-': 'fasttrack' };
  for (var k in m) if (s.indexOf(k) === 0) return m[k];
  return 'asset';
 }
 function emit() {
  _st.queuedCount = Object.keys(_out).length;
  try { if (G.dispatchEvent && typeof CustomEvent === 'function') G.dispatchEvent(new CustomEvent('rc:sync:status', { detail: clone(_st) })); } catch (_) {}
 }
 /* 1. IndexedDB (restu_compass_idb_v2) */
 function openIDB() {
  return new Promise(function (res) {
   if (!G.indexedDB) return res(null);
   try {
    var req = G.indexedDB.open(IDB_NAME, IDB_VER);
    req.onupgradeneeded = function (e) {
     var db = e.target.result;
     if (!db.objectStoreNames.contains('records')) { var rs = db.createObjectStore('records', { keyPath: 'composite_key' }); rs.createIndex('table', 'table'); rs.createIndex('updated_at', 'updated_at'); }
     if (!db.objectStoreNames.contains('outbox_queue')) { var os = db.createObjectStore('outbox_queue', { keyPath: 'mutation_id' }); os.createIndex('created_at', 'created_at'); os.createIndex('table', 'table'); }
     if (!db.objectStoreNames.contains('sync_meta')) db.createObjectStore('sync_meta', { keyPath: 'key' });
    };
    req.onsuccess = function (e) { _db = e.target.result; res(_db); };
    req.onerror = function () { res(null); };
   } catch (_) { res(null); }
  });
 }
 function idbOp(s, m, fn) {
  return new Promise(function (res) {
   if (!_db) return res(null);
   try {
    var tx = _db.transaction(s, m), rq = fn(tx.objectStore(s));
    if (m === 'readonly') { rq.onsuccess = function () { res(rq.result); }; rq.onerror = function () { res(null); }; }
    else { tx.oncomplete = function () { res(true); }; tx.onerror = function () { res(false); }; }
   } catch (_) { res(null); }
  });
 }
 function idbAll(s) { return idbOp(s, 'readonly', function (st) { return st.getAll(); }).then(function (r) { return r || []; }); }
 function idbPut(s, o) { return idbOp(s, 'readwrite', function (st) { return st.put(o); }); }
 function idbDel(s, k) { return idbOp(s, 'readwrite', function (st) { return st.delete(k); }); }
 function saveMeta(k, v) {
  _meta[k] = v;
  var c = jParse(lsGet(LS_META) || '{}', {}); c[k] = v; lsSet(LS_META, JSON.stringify(c));
  return idbPut('sync_meta', { key: k, value: v });
 }
 function getMeta(k, fb) { return Object.prototype.hasOwnProperty.call(_meta, k) ? _meta[k] : fb; }
 function getConfig() {
  var c = Object.assign({}, DEFAULT_CLOUD_CONFIG, getMeta('cloud_config', {}) || {});
  if (!c.workspaceId) c.workspaceId = 'ws_restu_hidayat_2026';
  return c;
 }
 /* 2. E2EE Web Crypto AES-GCM 256-bit */
 function isEnc(v) { return typeof v === 'string' && v.indexOf('enc:v1:') === 0; }
 async function getAesKey(srvSalt) {
  if (srvSalt && srvSalt !== _salt) { _salt = srvSalt; _aesKey = null; }
  if (!_pass || !G.crypto || !G.crypto.subtle) return null;
  if (_aesKey) return _aesKey;
  if (!_salt) {
   var st = getMeta('e2ee_salt', '');
   if (!st) { var b = new Uint8Array(16); G.crypto.getRandomValues(b); st = b64E(b); await saveMeta('e2ee_salt', st); }
   _salt = st;
  }
  var bk = await G.crypto.subtle.importKey('raw', new TextEncoder().encode(_pass), { name: 'PBKDF2' }, false, ['deriveKey']);
  _aesKey = await G.crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64D(_salt), iterations: 100000, hash: 'SHA-256' }, bk, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return _aesKey;
 }
 async function xformRow(t, row, enc) {
  var fs = E2EE_FIELDS[t]; if (!fs || !row || typeof row !== 'object') return row;
  if (enc && (!getMeta('e2ee_enabled', false) || !_pass)) return row;
  var out = clone(row);
  for (var i = 0; i < fs.length; i++) {
   var f = fs[i], v = out[f];
   if (enc && v != null && String(v) !== '' && !isEnc(v)) {
    var k = await getAesKey(); if (!k) continue;
    var iv = new Uint8Array(12); G.crypto.getRandomValues(iv);
    var ct = new Uint8Array(await G.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(String(v))));
    var buf = new Uint8Array(12 + ct.length); buf.set(iv); buf.set(ct, 12);
    out[f] = 'enc:v1:' + b64E(buf);
   } else if (!enc && isEnc(v)) {
    var dk = await getAesKey(_salt); if (!dk) { _st.needsPassphrase = true; throw new Error('E2EE_PASSPHRASE_REQUIRED'); }
    var raw = b64D(v.slice(7));
    out[f] = new TextDecoder().decode(await G.crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.slice(0, 12) }, dk, raw.slice(12)));
   }
  }
  return out;
 }
 /* 3. Cloud Adapters */
 function fetchJson(u, o) {
  return fetch(u, o).then(function (r) {
   return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }).then(function (j) {
    if (!r.ok || (j && j.ok === false && j.status)) { var e = new Error((j && j.error) || ('HTTP ' + r.status)); e.status = (j && j.status) || r.status; e.payload = j; throw e; }
    return j;
   });
  });
 }
 function getAdapter() {
  var c = getConfig(), d = _st.deviceId || getMeta('device_id', ''), w = c.workspaceId;
  if (!c.apiUrl || !c.syncKey) {
   return { name: 'LocalFileBackupAdapter', health: async function () { return { ok: true, local: true, server_time_ms: Date.now() }; }, bootstrap: async function () { return { ok: true }; }, push: async function () { return { ok: false }; }, pull: async function (s) { return { ok: true, cursor: s || 0, deltas: [] }; }, snapshot: async function () { return { ok: true, cursor: 0, snapshot: {} }; }, restore: async function () { return { ok: true }; }, listDevices: async function () { return { ok: true, devices: [] }; }, revokeDevice: async function () { return { ok: true }; } };
  }
  var base = String(c.apiUrl).replace(/\/+$/, '');
  if (c.adapter === 'gas') {
   var gC = function (m, act, p) {
    var u = base + (m === 'GET' ? '?action=' + act + '&workspace_id=' + encodeURIComponent(w) + '&sync_key=' + encodeURIComponent(c.syncKey) + '&device_id=' + encodeURIComponent(d) + (p && p.since !== undefined ? '&since=' + p.since : '') : '');
    return fetchJson(u, m === 'POST' ? { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ action: act, workspace_id: w, sync_key: c.syncKey, device_id: d }, p || {})) } : undefined);
   };
   return { name: 'GoogleSheetsGasAdapter', health: function () { return gC('GET', 'health'); }, bootstrap: function (m) { return gC('POST', 'bootstrap', m); }, push: function (p) { return gC('POST', 'push', p); }, pull: function (s) { return gC('GET', 'pull', { since: s || 0 }); }, snapshot: function () { return gC('GET', 'snapshot'); }, restore: function (p) { return gC('POST', 'push', p); }, listDevices: function () { return gC('GET', 'devices'); }, revokeDevice: function (id) { return gC('POST', 'revoke_device', { target_device_id: id }); } };
  }
  if (c.adapter === 'supabase') {
   var sR = function (m, path, b, pref) {
    var h = { 'Content-Type': 'application/json', 'apikey': c.anonKey || c.syncKey, 'Authorization': 'Bearer ' + (c.anonKey || c.syncKey), 'X-RC-Workspace': w, 'X-RC-Sync-Key': c.syncKey, 'X-RC-Device-ID': d };
    if (pref) h.Prefer = pref;
    return fetchJson(base + path, { method: m, headers: h, body: b ? JSON.stringify(b) : undefined });
   };
   return {
    name: 'SupabaseRestAdapter',
    health: async function () { await sR('GET', '/rest/v1/workspaces?id=eq.' + encodeURIComponent(w) + '&select=id'); return { ok: true, server_time_ms: Date.now() }; },
    bootstrap: async function (m) { await sR('POST', '/rest/v1/devices?on_conflict=device_id', Object.assign({ device_id: d, workspace_id: w, last_seen_at: Date.now(), created_at: Date.now() }, m), 'resolution=merge-duplicates'); return { ok: true }; },
    push: async function (p) {
     var acc = [], ms = p.mutations || [], now = Date.now();
     for (var i = 0; i < ms.length; i++) {
      var m = ms[i], row = Object.assign({ workspace_id: w, updated_at: m.updated_at || now, updated_by_device: d }, m.data || {});
      await sR('POST', '/rest/v1/' + m.table, row, 'resolution=merge-duplicates');
      await sR('POST', '/rest/v1/sync_changelog', { workspace_id: w, table_name: m.table, record_pk: m.pk, op_type: m.op || 'UPSERT', payload_json: row, device_id: d, created_at: now });
      acc.push(m.mutation_id);
     }
     return { ok: true, server_time_ms: now, new_cursor: now, accepted: acc, conflicts: [] };
    },
    pull: async function (s) {
     var rs = await sR('GET', '/rest/v1/sync_changelog?workspace_id=eq.' + encodeURIComponent(w) + '&cursor_id=gt.' + Number(s || 0) + '&order=cursor_id.asc&limit=500');
     var ds = (rs || []).map(function (r) { return { cursor_id: Number(r.cursor_id), table: r.table_name, pk: r.record_pk, op: r.op_type, device_id: r.device_id, created_at: r.created_at, data: r.payload_json }; });
     return { ok: true, server_time_ms: Date.now(), cursor: ds.length ? ds[ds.length - 1].cursor_id : s, deltas: ds };
    },
    snapshot: async function () { var sn = {}; for (var i = 0; i < ALL_TABLES.length; i++) sn[ALL_TABLES[i]] = await sR('GET', '/rest/v1/' + ALL_TABLES[i] + '?workspace_id=eq.' + encodeURIComponent(w) + '&deleted_at=is.null'); return { ok: true, server_time_ms: Date.now(), cursor: 0, snapshot: sn }; },
    restore: function (p) { return this.push(p); },
    listDevices: async function () { return { ok: true, devices: await sR('GET', '/rest/v1/devices?workspace_id=eq.' + encodeURIComponent(w)) }; },
    revokeDevice: async function (id) { await sR('PATCH', '/rest/v1/devices?workspace_id=eq.' + encodeURIComponent(w) + '&device_id=eq.' + encodeURIComponent(id), { is_revoked: 1 }); return { ok: true }; }
   };
  }
  var cf = function (path, o) { return fetchJson(base + path, Object.assign({ headers: { 'Content-Type': 'application/json', 'X-RC-Workspace': w, 'X-RC-Sync-Key': c.syncKey, 'X-RC-Device-ID': d }, mode: 'cors' }, o || {})); };
  return { name: 'CloudflareD1Adapter', health: function () { return cf('/api/v1/health'); }, bootstrap: function (m) { return cf('/api/v1/bootstrap', { method: 'POST', body: JSON.stringify(m || {}) }); }, push: function (p) { return cf('/api/v1/sync/push', { method: 'POST', body: JSON.stringify(p) }); }, pull: function (s) { return cf('/api/v1/sync/pull?since=' + encodeURIComponent(s || 0)); }, snapshot: function () { return cf('/api/v1/sync/snapshot'); }, restore: function (p) { return cf('/api/v1/sync/restore', { method: 'POST', body: JSON.stringify(p) }); }, listDevices: function () { return cf('/api/v1/devices'); }, revokeDevice: function (id) { return cf('/api/v1/devices/' + encodeURIComponent(id), { method: 'DELETE' }); } };
 }
 /* 4. Serializer & Hydrator */
 var JS = JSON.stringify, OK = Object.keys, OA = Object.assign;
 function applyArr(arr, idF, rows, setFn) {
  var m = {}; (arr || []).forEach(function (x) { if (x && x[idF]) m[x[idF]] = x; });
  (rows || []).forEach(function (r) { var k = r[idF] || r.entity_id || r.block_id || r.event_id; if (k) { if (r.deleted_at) delete m[k]; else setFn(m, k, r); } });
  return OK(m).map(function (k) { return m[k]; });
 }
 function buildMap() {
  var st = (G.RC_STORE && G.RC_STORE.getState) ? G.RC_STORE.getState() : jParse(lsGet(LS_STATE) || '{}', {});
  var evs = jParse(lsGet(LS_EVENTS) || '[]', []); if (!Array.isArray(evs)) evs = [];
  var ws = getConfig().workspaceId, m = {}, put = function (t, pk, d) { m[t + '::' + pk] = { table: t, pk: pk, data: d }; };
  put('user_preferences', ws, { theme: st.theme || 'light', active_track: st.globalTrackFilter || 'ALL', weekly_org_cap_hours: 12, target_gpa: 3.85, auto_sync_enabled: 1, sync_interval_sec: 30 });
  OK(OA({}, st.itemStatuses || {}, st.customNotes || {})).forEach(function (id) {
   put('entity_states', id, { entity_id: id, entity_type: entityTypeOf(id), status: (st.itemStatuses && st.itemStatuses[id]) || 'planned', personal_note: (st.customNotes && st.customNotes[id] !== undefined) ? String(st.customNotes[id]) : '' });
  });
  (st.customCompetitions || []).forEach(function (c) { if (c && c.id) put('custom_entities', String(c.id), { entity_id: String(c.id), entity_type: 'competition', payload_json: JS(c) }); });
  (st.timeboxBlocks || []).forEach(function (tb) {
   if (tb && tb.id) put('timebox_blocks', String(tb.id), { block_id: String(tb.id), block_date: String(tb.date || '2027-01-06'), start_minute: Number(tb.startMinute) || 540, duration_minutes: Number(tb.durationMinutes || tb.durationMin) || 60, title: String(tb.title || ''), category: String(tb.category || 'Timeboxing'), linked_entity_id: tb.linkedEventId ? String(tb.linkedEventId) : '', is_done: tb.completed ? 1 : 0, notes: String(tb.notes || '') });
  });
  evs.forEach(function (ev) {
   if (ev && ev.id) put('custom_calendar_events', String(ev.id), { event_id: String(ev.id), event_date: String(ev.date || '2027-01-06'), title: String(ev.title || ''), category: String(ev.category || 'Lainnya'), semester: String(ev.semester || ''), urgency: Number(ev.urgency) || 3, impact: Number(ev.impact) || 3, notes: String(ev.notes || '') });
  });
  OK(OA({}, st.certStudyHours || {}, st.certCredentials || {})).forEach(function (cid) {
   var cr = (st.certCredentials && st.certCredentials[cid]) || {};
   put('certification_progress', cid, { cert_id: cid, logged_hours: Number((st.certStudyHours && st.certStudyHours[cid]) || 0), target_hours: 100, exam_date: String(cr.examDate || ''), achieved_score: String(cr.credId || ''), expiry_date: String(cr.expiry || '') });
  });
  var lPb = jParse(lsGet('rc_sch_playbooks_v1') || 'null', null), pbM = OA({}, st.playbookChecklists || {});
  if (lPb && typeof lPb === 'object') OK(lPb).forEach(function (pid) { if (lPb[pid] && typeof lPb[pid] === 'object') OK(lPb[pid]).forEach(function (ix) { if (lPb[pid][ix]) pbM[pid + ':' + ix] = true; }); });
  var lH30 = jParse(lsGet('rc_org_h30_v1') || 'null', null);
  CL_SPECS.forEach(function (sp) {
   var pfx = sp[0], obj = pfx === 'PB:' ? pbM : (pfx === 'ORG-H30:' ? OA({}, st.orgH30Checklist || {}, lH30 && typeof lH30 === 'object' ? lH30 : {}) : (st[sp[1]] || {}));
   OK(obj).forEach(function (k) {
    if (!sp[3] && !obj[k]) return;
    put('checklists_progress', pfx + k, { checklist_key: pfx + k, group_id: pfx === 'PB:' ? (k.split(':')[0] || 'PB') : sp[2], is_checked: sp[3] ? (obj[k] && obj[k].status === 'completed' ? 1 : 0) : 1, status_label: sp[3] ? JS(obj[k] || {}) : '' });
   });
  });
  var lLng = jParse(lsGet('rc_lang_scores_v1') || 'null', null), lOrg = jParse(lsGet('rc_org_sim_hours_v1') || 'null', null);
  METRIC_MAP.forEach(function (mm) {
   var v = st[mm[1]];
   if (mm[0] === 'lang:scores' && lLng && typeof lLng === 'object') v = OA({}, v || {}, lLng);
   if (mm[0] === 'org:sim_roles' && Array.isArray(lOrg)) v = OA({}, v || {}, { __legacyHoursArray: lOrg });
   if (v && OK(v).length) put('tracker_metrics', mm[0], { metric_key: mm[0], metric_value_json: JS(v) });
  });
  var lKb = jParse(lsGet('rc_int_kanban_v1') || 'null', null), iP = OA({}, st.internshipPipeline || {});
  if (lKb && typeof lKb === 'object') OK(lKb).forEach(function (id) { if (!iP[id]) iP[id] = { stage: String(lKb[id]), notes: '', submittedDate: '', updatedAt: '' }; });
  OK(iP).forEach(function (id) { put('kanban_pipelines', 'internship:' + id, { pipeline_type: 'internship', item_id: id, stage_id: (iP[id] && iP[id].stage) || 'watchlist', sort_order: 0, meta_json: JS(iP[id] || {}) }); });
  SIM_MAP.forEach(function (sm) { if (st[sm[1]]) put('simulator_snapshots', sm[0], { sim_id: sm[0], payload_json: JS(st[sm[1]]) }); });
  return m;
 }
 function applyRemote(byT, refresh) {
  _applying = true;
  try {
   var cur = (G.RC_STORE && G.RC_STORE.getState) ? G.RC_STORE.getState() : jParse(lsGet(LS_STATE) || '{}', {});
   var nx = clone(cur), evs = jParse(lsGet(LS_EVENTS) || '[]', []); if (!Array.isArray(evs)) evs = [];
   var prefs = byT.user_preferences || [];
   if (prefs.length && !prefs[prefs.length - 1].deleted_at) {
    var pr = prefs[prefs.length - 1];
    if (pr.theme === 'dark' || pr.theme === 'light') nx.theme = pr.theme;
    if (pr.active_track) nx.globalTrackFilter = pr.active_track;
   }
   (byT.entity_states || []).forEach(function (r) {
    if (!r.entity_id) return;
    if (r.deleted_at) { delete nx.itemStatuses[r.entity_id]; delete nx.customNotes[r.entity_id]; }
    else { if (r.status) nx.itemStatuses[r.entity_id] = r.status; if (r.personal_note) nx.customNotes[r.entity_id] = r.personal_note; else if (r.personal_note === '') delete nx.customNotes[r.entity_id]; }
   });
   nx.customCompetitions = applyArr(nx.customCompetitions, 'id', byT.custom_entities, function (m, k, r) { var o = jParse(r.payload_json, null); if (o) m[k] = o; });
   nx.timeboxBlocks = applyArr(nx.timeboxBlocks, 'id', byT.timebox_blocks, function (m, k, r) {
    var sm = Number(r.start_minute) || 540, dm = Number(r.duration_minutes) || 60;
    m[k] = { id: k, date: r.block_date || '2027-01-06', startHour: Number((sm / 60).toFixed(2)), startMinute: sm, durationMin: dm, durationMinutes: dm, title: r.title || 'Blok Fokus', category: r.category || 'Timeboxing', notes: r.notes || '', completed: Boolean(r.is_done), linkedEventId: r.linked_entity_id || null };
   });
   var evOut = applyArr(evs, 'id', byT.custom_calendar_events, function (m, k, r) {
    m[k] = { id: k, date: r.event_date || '2027-01-06', title: r.title || '', category: r.category || 'Lainnya', semester: r.semester || '', urgency: Number(r.urgency) || 3, impact: Number(r.impact) || 3, notes: r.notes || '' };
   });
   lsSet(LS_EVENTS, JS(evOut));
   (byT.certification_progress || []).forEach(function (r) {
    if (!r.cert_id) return;
    if (r.deleted_at) { delete nx.certStudyHours[r.cert_id]; delete nx.certCredentials[r.cert_id]; }
    else { nx.certStudyHours[r.cert_id] = Number(r.logged_hours) || 0; if (r.exam_date || r.achieved_score || r.expiry_date) nx.certCredentials[r.cert_id] = { examDate: r.exam_date || '', credId: r.achieved_score || '', expiry: r.expiry_date || '' }; }
   });
   (byT.checklists_progress || []).forEach(function (r) {
    var ck = r.checklist_key || '';
    for (var i = 0; i < CL_SPECS.length; i++) {
     var pfx = CL_SPECS[i][0], fld = CL_SPECS[i][1];
     if (ck.indexOf(pfx) === 0) {
      var k = ck.slice(pfx.length); if (!nx[fld]) nx[fld] = {};
      if (CL_SPECS[i][3]) { if (r.deleted_at) delete nx[fld][k]; else { var ob = jParse(r.status_label, null); if (ob) nx[fld][k] = ob; } }
      else { if (r.deleted_at || !r.is_checked) delete nx[fld][k]; else nx[fld][k] = true; }
      break;
     }
    }
   });
   (byT.tracker_metrics || []).forEach(function (r) { if (!r.deleted_at) { var v = jParse(r.metric_value_json, null); if (v) METRIC_MAP.forEach(function (mm) { if (r.metric_key === mm[0]) nx[mm[1]] = v; }); } });
   (byT.kanban_pipelines || []).forEach(function (r) {
    if (r.pipeline_type !== 'internship' || !r.item_id) return;
    if (r.deleted_at) delete nx.internshipPipeline[r.item_id];
    else { var m = jParse(r.meta_json, null); nx.internshipPipeline[r.item_id] = m && typeof m === 'object' ? OA({}, m, { stage: r.stage_id || m.stage || 'watchlist' }) : { stage: r.stage_id || 'watchlist', notes: '', submittedDate: '', updatedAt: new Date().toISOString().slice(0, 10) }; }
   });
   (byT.simulator_snapshots || []).forEach(function (r) { if (!r.deleted_at) { var p = jParse(r.payload_json, null); if (p) SIM_MAP.forEach(function (sm) { if (r.sim_id === sm[0]) nx[sm[1]] = p; }); } });
   if (nx.languageScores) lsSet('rc_lang_scores_v1', JS(nx.languageScores));
   if (nx.orgH30Checklist) lsSet('rc_org_h30_v1', JS(nx.orgH30Checklist));
   if (nx.orgSimulatorRoles) lsSet('rc_org_sim_hours_v1', JS(nx.orgSimulatorRoles));
   var kbM = {}; OK(nx.internshipPipeline || {}).forEach(function (k) { kbM[k] = nx.internshipPipeline[k].stage; });
   lsSet('rc_int_kanban_v1', JS(kbM));
   if (G.RC_STORE && G.RC_STORE.applySnap) { nx.activeView = cur.activeView || nx.activeView; G.RC_STORE.applySnap({ state: nx, customCalendarEvents: evOut }); }
   if (nx.theme && typeof document !== 'undefined') document.documentElement.setAttribute('data-theme', nx.theme === 'dark' ? 'dark' : 'light');
   _snap = buildMap();
   if (refresh) {
    var el = typeof document !== 'undefined' ? document.activeElement : null, tg = el && el.tagName ? el.tagName.toLowerCase() : '';
    if (tg === 'input' || tg === 'textarea' || tg === 'select') el.addEventListener('blur', function ob() { el.removeEventListener('blur', ob); if (G.RC_UI) { G.RC_UI.renderSidebar(); G.RC_UI.refreshActiveView(); } });
    else if (G.RC_UI) { G.RC_UI.renderSidebar(); G.RC_UI.refreshActiveView(); }
   }
  } finally { _applying = false; }
 }
 /* 5. Outbox, Debounce & Delta Sync */
 function saveOutMirror() {
  var ks = Object.keys(_out);
  if (ks.length <= 500) lsSet(LS_OUT, JSON.stringify(_out));
 }
 function enqueue(t, pk, op, raw, wire) {
  var ck = t + '::' + pk, ts = tsNow(), dev = _st.deviceId || getMeta('device_id', '');
  var rec = { composite_key: ck, table: t, pk: pk, op: op, data: wire || raw, updated_at: ts, updated_by_device: dev };
  _rec[ck] = rec; idbPut('records', rec);
  var mid = null; Object.keys(_out).forEach(function (k) { if (_out[k].composite_key === ck) mid = k; });
  if (!mid) mid = genId('mut');
  var mut = { mutation_id: mid, composite_key: ck, table: t, pk: pk, op: op, updated_at: ts, deleted_at: op === 'DELETE' ? ts : undefined, created_at: Date.now(), data: wire || raw };
  _out[mid] = mut; saveOutMirror(); idbPut('outbox_queue', mut); emit();
 }
 async function captureDiff() {
  if (_applying) return;
  var cur = buildMap();
  if (!_snap) { _snap = cur; return; }
  var useE = Boolean(getMeta('e2ee_enabled', false) && _pass), chg = [];
  Object.keys(cur).forEach(function (ck) { var p = _snap[ck]; if (!p || JSON.stringify(p.data) !== JSON.stringify(cur[ck].data)) chg.push(['UPSERT', cur[ck]]); });
  Object.keys(_snap).forEach(function (ck) { if (!cur[ck]) chg.push(['DELETE', _snap[ck]]); });
  _snap = cur; if (!chg.length) return;
  for (var i = 0; i < chg.length; i++) enqueue(chg[i][1].table, chg[i][1].pk, chg[i][0], chg[i][1].data, (chg[i][0] === 'UPSERT' && useE) ? await xformRow(chg[i][1].table, chg[i][1].data, true) : chg[i][1].data);
  if (_debT) clearTimeout(_debT);
  _debT = setTimeout(function () { _debT = null; syncNow('debounced'); }, Number(getConfig().debounceMs) || 800);
 }
 async function applyDeltas(ds) {
  if (!ds || !ds.length) return 0;
  var byT = {}, hi = Number(getMeta('last_cursor', 0)) || 0, app = 0;
  for (var i = 0; i < ds.length; i++) {
   var d = ds[i]; if (Number(d.cursor_id) > hi) hi = Number(d.cursor_id);
   if (d.device_id === _st.deviceId) continue;
   var dec = await xformRow(d.table, d.data || {}, false), ck = d.table + '::' + d.pk, rTs = Number(dec.updated_at || d.created_at || 0);
   var pend = Object.keys(_out).map(function (k) { return _out[k]; }).filter(function (x) { return x.composite_key === ck; })[0];
   if (pend && Number(pend.updated_at) > rTs) continue;
   if (!byT[d.table]) byT[d.table] = []; byT[d.table].push(dec);
   var re = { composite_key: ck, table: d.table, pk: d.pk, op: d.op, data: d.data || {}, updated_at: rTs || Date.now(), updated_by_device: d.device_id };
   _rec[ck] = re; await idbPut('records', re); app++;
  }
  await saveMeta('last_cursor', hi); _st.cursor = hi;
  if (app > 0) applyRemote(byT, true);
  return app;
 }
 async function flushOutbox(ad) {
  var list = Object.keys(_out).map(function (k) { return _out[k]; }).sort(function (a, b) { return (a.created_at || 0) - (b.created_at || 0); });
  if (!list.length) return { sent: 0 };
  var sent = 0, dv = devInfo(), cur = Number(getMeta('last_cursor', 0)) || 0;
  while (list.length) {
   var batch = list.splice(0, 100);
   var r = await ad.push({ client_time_ms: tsNow(), last_known_cursor: cur, device_name: dv.device_name, device_type: dv.device_type, encryption_meta: getMeta('e2ee_enabled', false) ? { enabled: true, salt: _salt || getMeta('e2ee_salt', '') } : undefined, mutations: batch });
   if (r && r.server_time_ms) _skew = r.server_time_ms - Date.now();
   var acc = {}; ((r && r.accepted) || []).forEach(function (id) { acc[id] = true; });
   for (var i = 0; i < batch.length; i++) if (acc[batch[i].mutation_id]) { delete _out[batch[i].mutation_id]; await idbDel('outbox_queue', batch[i].mutation_id); sent++; }
   saveOutMirror();
   if (r && Array.isArray(r.conflicts) && r.conflicts.length) {
    var winT = {};
    for (var c = 0; c < r.conflicts.length; c++) {
     var cf = r.conflicts[c], lost = _out[cf.mutation_id]; delete _out[cf.mutation_id]; await idbDel('outbox_queue', cf.mutation_id);
     _conflicts.unshift({ at: Date.now(), mutation_id: cf.mutation_id, reason: cf.reason, table: lost ? lost.table : '', pk: lost ? lost.pk : '', server_record: cf.server_record });
     if (cf.server_record && lost && lost.table) { if (!winT[lost.table]) winT[lost.table] = []; winT[lost.table].push(await xformRow(lost.table, cf.server_record, false)); }
    }
    saveOutMirror();
    if (_conflicts.length > 30) _conflicts.length = 30;
    await saveMeta('conflict_history', _conflicts);
    if (Object.keys(winT).length) applyRemote(winT, true);
   }
   if (r && Number.isFinite(Number(r.new_cursor))) { cur = Math.max(cur, Number(r.new_cursor)); await saveMeta('last_cursor', cur); _st.cursor = cur; }
   if (r && Array.isArray(r.remote_deltas) && r.remote_deltas.length) await applyDeltas(r.remote_deltas);
  }
  return { sent: sent };
 }
 function setServerSalt(s) { if (s && s !== _salt) { _salt = s; _aesKey = null; saveMeta('e2ee_salt', s); } }
 function restartPoll() {
  if (_polT) clearInterval(_polT);
  _polT = setInterval(function () { if (typeof document === 'undefined' || document.visibilityState === 'visible') syncNow('poll'); }, Number(getConfig().pollIntervalMs) || 30000);
 }
 async function pullAll(ad) {
  var cur = Number(getMeta('last_cursor', 0)) || 0;
  if (cur === 0 && !_hadPre && !Object.keys(_out).length) {
   var sr = await ad.snapshot();
   if (sr && sr.server_time_ms) _skew = sr.server_time_ms - Date.now();
   setServerSalt(sr && sr.encryption_salt);
   if (sr && sr.encryption_enabled) await saveMeta('e2ee_enabled', true);
   var sn = (sr && sr.snapshot) || {}, dec = {}, hasR = false, ts = Object.keys(sn);
   for (var t = 0; t < ts.length; t++) {
    var tn = ts[t], a = sn[tn] || []; dec[tn] = [];
    for (var r = 0; r < a.length; r++) { dec[tn].push(await xformRow(tn, a[r], false)); hasR = true; }
   }
   if (hasR) applyRemote(dec, true);
   var nc = Number(sr && sr.cursor) || 0; await saveMeta('last_cursor', nc); await saveMeta('migrated_v2', true); _st.cursor = nc;
   return { hydrated: true, pulled: hasR ? 1 : 0 };
  }
  var pulled = 0, loops = 0;
  while (loops++ < 20) {
   var res = await ad.pull(cur);
   if (res && res.server_time_ms) _skew = res.server_time_ms - Date.now();
   setServerSalt(res && res.encryption_salt);
   var ds = (res && res.deltas) || [];
   if (ds.length) { pulled += await applyDeltas(ds); cur = Number(res.cursor) || cur; await saveMeta('last_cursor', cur); }
   if (!res || !res.has_more) break;
  }
  return { hydrated: false, pulled: pulled };
 }
 function syncNow(reason) {
  if (_syncP) { _resync = true; return _syncP; }
  var c = getConfig(); if (!c.apiUrl || !c.syncKey) { _st.state = 'needs_pairing'; emit(); return Promise.resolve({ ok: false, needsPairing: true }); }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) { _st.online = false; _st.state = 'offline'; emit(); return Promise.resolve({ ok: false, offline: true }); }
  if (_retT) { clearTimeout(_retT); _retT = null; }
  _syncP = (async function () {
   _st.online = true; _st.state = 'syncing'; emit();
   var tPush = 0, tPull = 0;
   try {
    do {
     _resync = false;
     var c2 = getConfig(), ad = getAdapter(), h = await ad.health();
     if (h && h.server_time_ms) _skew = h.server_time_ms - Date.now();
     if (!getMeta('bootstrapped_' + c2.workspaceId, false)) { await ad.bootstrap(devInfo()); await saveMeta('bootstrapped_' + c2.workspaceId, true); }
     var qB = Object.keys(_out).length, pl = await pullAll(ad), ps = await flushOutbox(ad);
     tPush += ps.sent; tPull += pl.pulled;
     if (qB > 0 && reason === 'online' && ps.sent > 0 && G.RC_UI && G.RC_UI.showToast) G.RC_UI.showToast(ps.sent + ' perubahan offline tersinkron', 'success');
    } while (_resync);
    _retN = 0; _st.state = 'synced'; _st.needsPassphrase = false; _st.lastError = ''; _st.lastSyncAt = Date.now(); await saveMeta('last_sync_at', _st.lastSyncAt); emit();
    return { ok: true, pushed: tPush, pulled: tPull };
   } catch (err) {
    _resync = false;
    _st.lastError = err && err.message ? err.message : String(err);
    if (err && err.message === 'E2EE_PASSPHRASE_REQUIRED') { _st.state = 'needs_passphrase'; _st.needsPassphrase = true; }
    else if (err && (err.status === 401 || err.status === 403)) _st.state = 'error';
    else {
     _st.state = 'offline'; if (_retT) clearTimeout(_retT);
     _retT = setTimeout(function () { _retT = null; syncNow('retry'); }, _backoff[Math.min(_retN++, _backoff.length - 1)]);
    }
    emit(); return { ok: false, error: _st.lastError };
   } finally { _syncP = null; }
  })();
  return _syncP;
 }
 /* 6. Pure JS QR Code SVG Generator (Ver 1..14 ECC-L) */
 var QR_CAP = [0, 17, 32, 53, 78, 106, 134, 154, 192, 230, 271, 321, 367, 425, 458], QR_EC = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30], QR_BLK = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4], QR_TOT = [0, 19, 34, 55, 80, 108, 136, 156, 194, 232, 274, 324, 370, 428, 461], QR_ALN = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66]];
 var GFE = new Uint8Array(512), GFL = new Uint8Array(256);
 for (var gi = 0, gx = 1; gi < 255; gi++) { GFE[gi] = gx; GFL[gx] = gi; gx <<= 1; if (gx & 256) gx ^= 0x11d; }
 for (var gj = 255; gj < 512; gj++) GFE[gj] = GFE[gj - 255];
 function gfM(a, b) { return (a && b) ? GFE[GFL[a] + GFL[b]] : 0; }
 function rsEnc(d, n) {
  var g = [1], r = new Array(n).fill(0);
  for (var i = 0; i < n; i++) { var nx = new Array(g.length + 1).fill(0); for (var j = 0; j < g.length; j++) { nx[j] ^= g[j]; nx[j + 1] ^= gfM(g[j], GFE[i]); } g = nx; }
  for (var k = 0; k < d.length; k++) { var f = d[k] ^ r.shift(); r.push(0); if (f) for (var j2 = 0; j2 < n; j2++) r[j2] ^= gfM(g[j2 + 1], f); }
  return r;
 }
 function generateQRCodeSVG(text, px) {
  var by = new TextEncoder().encode(String(text || '')), ver = 1;
  while (ver <= 14 && by.length > QR_CAP[ver]) ver++;
  if (ver > 14) by = by.slice(0, QR_CAP[14]);
  var bs = [], pb = function (v, l) { for (var i = l - 1; i >= 0; i--) bs.push((v >>> i) & 1); };
  pb(4, 4); pb(by.length, ver < 10 ? 8 : 16); for (var bi = 0; bi < by.length; bi++) pb(by[bi], 8);
  var cb = QR_TOT[ver] * 8; for (var t = 0; t < Math.min(4, cb - bs.length); t++) bs.push(0);
  while (bs.length % 8) bs.push(0); for (var pt = 0; bs.length < cb; pt++) pb(pt % 2 ? 0x11 : 0xec, 8);
  var cw = []; for (var ci = 0; ci < bs.length; ci += 8) { var v = 0; for (var b = 0; b < 8; b++) v = (v << 1) | bs[ci + b]; cw.push(v); }
  var nb = QR_BLK[ver], ecN = QR_EC[ver], bL = Math.floor(cw.length / nb), ex = cw.length % nb, db = [], eb = [], off = 0;
  for (var bl = 0; bl < nb; bl++) { var sl = cw.slice(off, off + bL + (bl >= nb - ex ? 1 : 0)); off += sl.length; db.push(sl); eb.push(rsEnc(sl, ecN)); }
  var fin = []; for (var c = 0; c < bL + (ex > 0 ? 1 : 0); c++) for (var r = 0; r < nb; r++) if (c < db[r].length) fin.push(db[r][c]);
  for (var e = 0; e < ecN; e++) for (var er = 0; er < nb; er++) fin.push(eb[er][e]);
  var sz = ver * 4 + 17, mat = [], fn = [], sf = function (x, y, val) { if (x >= 0 && x < sz && y >= 0 && y < sz) { mat[y][x] = val ? 1 : 0; fn[y][x] = true; } };
  for (var y = 0; y < sz; y++) { mat.push(new Array(sz).fill(0)); fn.push(new Array(sz).fill(false)); }
  var fdr = function (ox, oy) { for (var dy = -1; dy <= 7; dy++) for (var dx = -1; dx <= 7; dx++) sf(ox + dx, oy + dy, dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6 && (dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4))); };
  fdr(0, 0); fdr(sz - 7, 0); fdr(0, sz - 7);
  var ap = QR_ALN[ver];
  for (var ai = 0; ai < ap.length; ai++) for (var aj = 0; aj < ap.length; aj++) {
   var cx = ap[ai], cy = ap[aj]; if ((cx === 6 && cy === 6) || (cx === 6 && cy === sz - 7) || (cx === sz - 7 && cy === 6)) continue;
   for (var ady = -2; ady <= 2; ady++) for (var adx = -2; adx <= 2; adx++) sf(cx + adx, cy + ady, Math.max(Math.abs(adx), Math.abs(ady)) !== 1);
  }
  for (var ti = 8; ti < sz - 8; ti++) { sf(ti, 6, ti % 2 === 0); sf(6, ti, ti % 2 === 0); }
  sf(8, sz - 8, 1); for (var fi = 0; fi < 9; fi++) if (fi !== 6) { sf(8, fi, 0); sf(fi, 8, 0); }
  for (var f2 = 0; f2 < 8; f2++) { sf(sz - 1 - f2, 8, 0); if (f2 < 7) sf(8, sz - 1 - f2, 0); }
  if (ver >= 7) { var vr = ver; for (var vi = 0; vi < 12; vi++) vr = (vr << 1) ^ ((vr >>> 11) * 0x1f25); var vb = (ver << 12) | vr; for (var k = 0; k < 18; k++) { sf(sz - 11 + (k % 3), Math.floor(k / 3), (vb >>> k) & 1); sf(Math.floor(k / 3), sz - 11 + (k % 3), (vb >>> k) & 1); } }
  var bStr = []; for (var fb = 0; fb < fin.length; fb++) for (var b2 = 7; b2 >= 0; b2--) bStr.push((fin[fb] >>> b2) & 1);
  for (var idx = 0, up = true, rt = sz - 1; rt >= 1; rt -= 2, up = !up) {
   if (rt === 6) rt = 5;
   for (var vt = 0; vt < sz; vt++) { var ry = up ? (sz - 1 - vt) : vt; for (var lr = 0; lr < 2; lr++) { var rx = rt - lr; if (!fn[ry][rx]) { var bv = idx < bStr.length ? bStr[idx++] : 0; if ((ry + rx) % 2 === 0) bv ^= 1; mat[ry][rx] = bv; } } }
  }
  for (var fk = 0; fk < 15; fk++) {
   var fv = (0x77c4 >>> (14 - fk)) & 1;
   if (fk < 6) mat[8][fk] = fv; else if (fk === 6) mat[8][7] = fv; else if (fk === 7) mat[8][8] = fv; else if (fk === 8) mat[7][8] = fv; else mat[14 - fk][8] = fv;
   if (fk < 7) mat[sz - 1 - fk][8] = fv; else mat[8][sz - 15 + fk] = fv;
  }
  var q = 4, tot = sz + q * 2, sPx = px || 200, pathD = '';
  for (var py = 0; py < sz; py++) {
   var x0 = 0;
   while (x0 < sz) {
    if (!mat[py][x0]) { x0++; continue; }
    var x1 = x0 + 1; while (x1 < sz && mat[py][x1]) x1++;
    pathD += 'M' + (x0 + q) + ',' + (py + q) + 'h' + (x1 - x0) + 'v1h-' + (x1 - x0) + 'z';
    x0 = x1;
   }
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + tot + ' ' + tot + '" width="' + sPx + '" height="' + sPx + '" style="background:#FFFFFF;border-radius:14px;padding:16px;box-sizing:content-box;display:block;" aria-label="QR Pairing"><rect width="' + tot + '" height="' + tot + '" fill="#FFFFFF"/><path fill="#0F172A" d="' + pathD + '"/></svg>';
 }
 /* 7. Pairing, Config & Boot */
 async function parseMagicPairFromUrl() {
  if (typeof window === 'undefined' || !window.location) return false;
  var m = (window.location.hash || '').match(/pair=([^&]+)/); if (!m) return false;
  try {
   var b64 = decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/'); while (b64.length % 4) b64 += '=';
   var p = jParse(new TextDecoder().decode(b64D(b64)), null);
   if (p && (p.a || p.apiUrl) && (p.k || p.syncKey)) {
    await setConfig({ adapter: p.ad || p.adapter || 'cloudflare', apiUrl: p.a || p.apiUrl, workspaceId: p.w || p.workspaceId || 'ws_restu_hidayat_2026', syncKey: p.k || p.syncKey, anonKey: p.ak || p.anonKey || '' });
    if (window.history && window.history.replaceState) window.history.replaceState(null, '', window.location.pathname + window.location.search);
    return true;
   }
  } catch (_) {}
  return false;
 }
 function buildPairingUrl(baseOv) {
  var c = getConfig(), p = { ad: c.adapter || 'cloudflare', a: c.apiUrl || '', w: c.workspaceId || 'ws_restu_hidayat_2026', k: c.syncKey || '' };
  if (c.anonKey) p.ak = c.anonKey;
  var b64 = b64E(new TextEncoder().encode(JSON.stringify(p))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  var orig = baseOv || (typeof location !== 'undefined' && /^https?:/.test(location.protocol) ? location.href.split('#')[0] : 'https://restu-compass.pages.dev');
  return orig + '#pair=' + b64;
 }
 async function setConfig(nx) {
  var cur = getConfig(), m = Object.assign({}, cur, nx || {});
  var ch = m.workspaceId !== cur.workspaceId || m.apiUrl !== cur.apiUrl || m.syncKey !== cur.syncKey;
  await saveMeta('cloud_config', m);
  if (ch) { await saveMeta('last_cursor', 0); await saveMeta('bootstrapped_' + m.workspaceId, false); _st.cursor = 0; }
  if (_retT) { clearTimeout(_retT); _retT = null; _retN = 0; }
  restartPoll();
  emit(); return m;
 }
 function hookStorage() {
  if (G.RC_STORE && typeof G.RC_STORE.subscribe === 'function') G.RC_STORE.subscribe(function () { if (!_applying) captureDiff().catch(function () {}); });
  if (typeof Storage !== 'undefined' && Storage.prototype && !_origSet) {
   _origSet = Storage.prototype.setItem;
   var tr = {}; tr[LS_EVENTS] = 1; LEGACY_KEYS.forEach(function (k) { tr[k] = 1; });
   Storage.prototype.setItem = function (k, v) { _origSet.call(this, k, v); if (this === G.localStorage && tr[k] && !_applying) captureDiff().catch(function () {}); };
  }
 }
 function init() {
  if (_bootP) return _bootP;
  _bootP = (async function () {
   await openIDB();
   (await idbAll('sync_meta')).forEach(function (m) { if (m && m.key) _meta[m.key] = m.value; });
   var lsM = jParse(lsGet(LS_META) || '{}', {}); Object.keys(lsM).forEach(function (k) { if (!Object.prototype.hasOwnProperty.call(_meta, k)) _meta[k] = lsM[k]; });
   (await idbAll('records')).forEach(function (r) { if (r && r.composite_key) _rec[r.composite_key] = r; });
   (await idbAll('outbox_queue')).forEach(function (o) { if (o && o.mutation_id) _out[o.mutation_id] = o; });
   var lsO = jParse(lsGet(LS_OUT) || '{}', {}); Object.keys(lsO).forEach(function (k) { if (lsO[k] && lsO[k].mutation_id && !_out[k]) { _out[k] = lsO[k]; idbPut('outbox_queue', lsO[k]); } });
   _conflicts = getMeta('conflict_history', []); _salt = getMeta('e2ee_salt', '');
   _hadPre = Boolean(lsGet(LS_STATE) || LEGACY_KEYS.some(function (lk) { return Boolean(lsGet(lk)); }));
   var dId = getMeta('device_id', ''); if (!dId) { dId = genId('dev_' + devInfo().device_type); await saveMeta('device_id', dId); }
   _st.deviceId = dId; _st.cursor = Number(getMeta('last_cursor', 0)) || 0; _st.lastSyncAt = Number(getMeta('last_sync_at', 0)) || 0;
   if (await parseMagicPairFromUrl()) _hadPre = false;
   hookStorage();
   if (!getMeta('migrated_v2', false) && _hadPre && _st.cursor === 0) {
    var iM = buildMap(), ks = Object.keys(iM);
    for (var i = 0; i < ks.length; i++) enqueue(iM[ks[i]].table, iM[ks[i]].pk, 'UPSERT', iM[ks[i]].data);
    await saveMeta('migrated_v2', true);
   }
   _snap = buildMap();
   if (typeof document !== 'undefined') document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') syncNow('visibility'); });
   if (typeof window !== 'undefined') {
    window.addEventListener('focus', function () { syncNow('focus'); });
    window.addEventListener('online', function () { _st.online = true; _retN = 0; syncNow('online'); });
    window.addEventListener('offline', function () { _st.online = false; _st.state = 'offline'; emit(); });
   }
   restartPoll();
   emit();
   var cfg = getConfig(); if (cfg.apiUrl && cfg.syncKey) syncNow('boot');
   return true;
  })();
  return _bootP;
 }
 if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
  else setTimeout(function () { init(); }, 0);
 }
 G.RC_SYNC = {
  init: init, syncNow: syncNow,
  pushNow: function () { return captureDiff().then(function () { return syncNow('manual_push'); }); },
  pullNow: function () { return syncNow('manual_pull'); },
  captureLocalKey: function () { return captureDiff(); },
  getStatus: function () { return clone(_st); }, getConfig: getConfig, setConfig: setConfig,
  getDeviceId: function () { return _st.deviceId || getMeta('device_id', ''); },
  generateQRCodeSVG: generateQRCodeSVG, buildPairingUrl: buildPairingUrl, parseMagicPairFromUrl: parseMagicPairFromUrl,
  listDevices: function () { return getAdapter().listDevices(); }, revokeDevice: function (id) { return getAdapter().revokeDevice(id); },
  getConflictHistory: function () { return clone(_conflicts); },
  isE2EEEnabled: function () { return Boolean(getMeta('e2ee_enabled', false)); },
  enableE2EE: async function (en, pass) {
   await saveMeta('e2ee_enabled', Boolean(en));
   if (en && pass) {
    _pass = String(pass); _aesKey = null; await getAesKey();
    var mp = buildMap(), ks = Object.keys(mp);
    for (var i = 0; i < ks.length; i++) if (E2EE_FIELDS[mp[ks[i]].table]) enqueue(mp[ks[i]].table, mp[ks[i]].pk, 'UPSERT', mp[ks[i]].data, await xformRow(mp[ks[i]].table, mp[ks[i]].data, true));
    await syncNow('e2ee_enabled');
   } else if (!en) { _pass = ''; _aesKey = null; }
   emit(); return true;
  },
  setPassphrase: async function (pass) {
   _pass = String(pass || ''); _aesKey = null; _st.needsPassphrase = false;
   await saveMeta('last_cursor', 0); _st.cursor = 0; _hadPre = false;
   return syncNow('passphrase_unlock');
  },
  getOutboxCount: function () { return Object.keys(_out).length; },
  getRecordCount: function () { return Object.keys(_rec).length; },
  restoreBackupToCloud: async function (jsonStr) {
   if (!G.RC_STORE || !G.RC_STORE.applySnap) return { ok: false, error: 'Store missing' };
   var imp = G.RC_STORE.applySnap(jsonStr); if (!imp || !imp.ok) return imp;
   var mp = buildMap(), muts = [], ks = Object.keys(mp);
   for (var i = 0; i < ks.length; i++) { var it = mp[ks[i]]; muts.push({ table: it.table, pk: it.pk, op: 'UPSERT', updated_at: tsNow(), data: await xformRow(it.table, it.data, true) }); }
   _snap = mp; var ad = getAdapter(); if (ad.name !== 'LocalFileBackupAdapter') await ad.restore({ mutations: muts });
   return imp;
  }
 };
})(typeof window !== 'undefined' ? window : globalThis);
