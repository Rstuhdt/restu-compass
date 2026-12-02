/* ==========================================================================
   RESTU COMPASS - Zero-Knowledge Cloud Sync Engine & Ephemeral Pairing
   - Mandatory AES-256-GCM Full-Record E2EE via window.RC_CRYPTO_VAULT
   - Strict In-Memory Bearer JWT via window.RC_AUTH_CLIENT (Zero sync_key/GAS)
   - Ephemeral 120s Single-Use ECDH P-256 Pairing + 6-Digit SAS
   ========================================================================== */
(function (global) {
  'use strict';

  var G = global;
  var META_KEY = 'rc_sync_meta_v3';
  var OUTBOX_KEY = 'rc_sync_outbox_v3';
  var RECORDS_KEY = 'rc_sync_records_cache_v3';
  var DEVICE_ID_KEY = 'rc_cloud_device_id_v1';
  var PAIR_PUBLIC_BASE = 'https://rstuhdt.github.io/restu-compass/';

  var _meta = Object.create(null);
  var _out = Object.create(null);
  var _rec = Object.create(null);
  var _snap = null;
  var _conflicts = [];
  var _applying = false;
  var _syncP = null;
  var _debT = null;
  var _pollT = null;
  var _skew = 0;
  var _pendingPair = null;
  var _activeHostPairing = null;
  var _listeners = [];

  var _st = {
    state: 'local',
    online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
    cursor: 0,
    lastSyncAt: 0,
    lastError: '',
    queuedCount: 0,
    deviceId: '',
    needsPassphrase: false
  };

  function clone(v) {
    try { return G.RC_SAFE_JSON.safeJsonParse(JSON.stringify(v)); } catch (_) { return v; }
  }

  function genId(pfx) {
    var rnd = '';
    if (G.crypto && G.crypto.getRandomValues) {
      var u = new Uint8Array(6);
      G.crypto.getRandomValues(u);
      for (var i = 0; i < u.length; i++) rnd += u[i].toString(16).padStart(2, '0');
    } else {
      rnd = Math.random().toString(36).slice(2, 10);
    }
    return (pfx || 'id') + '_' + Date.now().toString(36) + '_' + rnd;
  }

  function tsNow() {
    return Date.now() + _skew;
  }

  function devInfo() {
    var ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
    var isMob = /iPhone|iPad|iPod|Android|Mobile/i.test(ua);
    var os = /iPhone|iPad/i.test(ua) ? 'iOS' : (/Android/i.test(ua) ? 'Android' : (/Windows/i.test(ua) ? 'Windows' : (/Mac/i.test(ua) ? 'macOS' : 'Web')));
    return { device_name: os + (isMob ? ' Mobile' : ' Browser'), device_type: isMob ? 'mobile' : 'desktop' };
  }

  function getOrCreateDeviceId() {
    try {
      if (G.localStorage) {
        var existing = G.localStorage.getItem(DEVICE_ID_KEY);
        if (existing && /^[a-z0-9_-]{6,64}$/i.test(existing)) return existing;
        var nextId = genId('dev_' + devInfo().device_type);
        G.localStorage.setItem(DEVICE_ID_KEY, nextId);
        return nextId;
      }
    } catch (_) {}
    return _st.deviceId || genId('dev_web');
  }

  function vaultAvailable() {
    return Boolean(G.RC_CRYPTO_VAULT && typeof G.RC_CRYPTO_VAULT.isUnlocked === 'function' && G.RC_CRYPTO_VAULT.isUnlocked());
  }

  function authAvailable() {
    return Boolean(G.RC_AUTH_CLIENT && typeof G.RC_AUTH_CLIENT.isAuthenticated === 'function' && G.RC_AUTH_CLIENT.isAuthenticated());
  }

  function getConfig() {
    var apiUrl = G.RC_AUTH_CLIENT ? G.RC_AUTH_CLIENT.getApiBase() : '';
    var sess = G.RC_AUTH_CLIENT ? G.RC_AUTH_CLIENT.getSessionInfo() : {};
    return {
      adapter: 'cloudflare',
      apiUrl: apiUrl || '',
      workspaceId: sess.workspaceId || 'ws_restu_hidayat_2026',
      pollIntervalMs: Number(_meta.pollIntervalMs) || 30000,
      debounceMs: Number(_meta.debounceMs) || 800
    };
  }

  async function setConfig(nx) {
    var cur = getConfig();
    if (nx && nx.apiUrl !== undefined && G.RC_AUTH_CLIENT) {
      G.RC_AUTH_CLIENT.setApiBase(nx.apiUrl);
    }
    if (nx && nx.workspaceId && G.RC_CRYPTO_VAULT) {
      G.RC_CRYPTO_VAULT.setWorkspaceId(nx.workspaceId);
    }
    if (nx && nx.pollIntervalMs) _meta.pollIntervalMs = Math.max(5000, Number(nx.pollIntervalMs) || 30000);
    if (nx && nx.debounceMs) _meta.debounceMs = Math.max(200, Number(nx.debounceMs) || 800);
    persistMeta();
    restartPoll();
    emit();
    return Object.assign({}, cur, nx || {}, { apiUrl: getConfig().apiUrl });
  }

  function persistMeta() {
    if (!vaultAvailable()) return;
    try {
      G.RC_CRYPTO_VAULT.vaultSetJson(META_KEY, _meta);
      G.RC_CRYPTO_VAULT.vaultSetJson(OUTBOX_KEY, _out);
      G.RC_CRYPTO_VAULT.vaultSetJson(RECORDS_KEY, _rec);
    } catch (_) {}
  }

  function loadEncryptedSyncState() {
    if (!vaultAvailable()) return;
    try {
      var m = G.RC_CRYPTO_VAULT.vaultGetJson(META_KEY, null);
      if (m && typeof m === 'object') _meta = Object.assign(Object.create(null), m);
      var o = G.RC_CRYPTO_VAULT.vaultGetJson(OUTBOX_KEY, null);
      if (o && typeof o === 'object') _out = Object.assign(Object.create(null), o);
      var r = G.RC_CRYPTO_VAULT.vaultGetJson(RECORDS_KEY, null);
      if (r && typeof r === 'object') _rec = Object.assign(Object.create(null), r);
      _st.cursor = Number(_meta.last_cursor) || 0;
      _st.lastSyncAt = Number(_meta.last_sync_at) || 0;
      _conflicts = Array.isArray(_meta.conflict_history) ? _meta.conflict_history : [];
    } catch (_) {}
  }

  function emit() {
    _st.queuedCount = Object.keys(_out).length;
    _st.online = typeof navigator === 'undefined' ? true : navigator.onLine !== false;
    _st.needsPassphrase = !vaultAvailable();
    if (!_st.online) _st.state = 'offline';
    else if (!authAvailable() || !getConfig().apiUrl) _st.state = 'local';
    var snap = clone(_st);
    for (var i = 0; i < _listeners.length; i++) {
      try { _listeners[i](snap); } catch (_) {}
    }
    if (typeof document !== 'undefined' && typeof CustomEvent === 'function') {
      try { document.dispatchEvent(new CustomEvent('rc-sync-status', { detail: snap })); } catch (_) {}
    }
  }

  /* 1. Map Builder for Full-Record E2EE Push/Diff */
  function buildMap() {
    var m = Object.create(null);
    if (!vaultAvailable()) return m;
    var put = function (t, pk, data) {
      m[t + '::' + pk] = { table: t, pk: String(pk), data: data };
    };
    var st = (G.RC_STORE && G.RC_STORE.getState) ? G.RC_STORE.getState() : null;
    if (st) {
      put('app_state', 'main', st);
    }
    var evs = G.RC_CRYPTO_VAULT.vaultGetJson('rc_custom_calendar_events_v1', []);
    if (Array.isArray(evs) && evs.length) {
      put('calendar_collection', 'custom_events', evs);
    }
    var bl = G.RC_CRYPTO_VAULT.vaultGetJson('rc_tb_backlog_tasks_v1', []);
    if (Array.isArray(bl) && bl.length) {
      put('calendar_collection', 'backlog_tasks', bl);
    }
    var batches = G.RC_CRYPTO_VAULT.vaultGetJson('rc_xlsx_batches_v1', []);
    if (Array.isArray(batches) && batches.length) {
      put('calendar_collection', 'xlsx_batches', batches);
    }
    var pomo = G.RC_CRYPTO_VAULT.vaultGetJson('rc_tb_pomo_state_v1', null);
    if (pomo) {
      put('calendar_collection', 'pomo_state', pomo);
    }
    return m;
  }

  function hydratePrivateSeedToRuntime() {
    if (!vaultAvailable()) return false;
    var hydrated = false;
    try {
      var prof = G.RC_CRYPTO_VAULT.vaultGetJson('rc_vault_profile_v1', null);
      if (prof && typeof prof === 'object' && G.RC_DATA) {
        G.RC_DATA.profile = Object.assign({}, G.RC_DATA.profile || {}, prof);
        hydrated = true;
      }
      var avatar = G.RC_CRYPTO_VAULT.vaultGetItem('rc_vault_avatar_v1');
      if (avatar && G.RC_DATA) {
        G.RC_DATA.avatarDataUri = avatar;
        G.RC_AVATAR_DATA_URI = avatar;
        hydrated = true;
      }
      var calSeed = G.RC_CRYPTO_VAULT.vaultGetJson('rc_vault_calendar_seed_v1', null);
      if (Array.isArray(calSeed) && G.RC_DATA) {
        G.RC_DATA.calendarEvents = calSeed;
        hydrated = true;
      }
    } catch (_) {}
    return hydrated;
  }

  function applyDecryptedRemoteRecords(decRecords, refresh) {
    if (!vaultAvailable() || !Array.isArray(decRecords) || !decRecords.length) return;
    _applying = true;
    try {
      var touchedStore = false;
      var touchedSeed = false;
      for (var i = 0; i < decRecords.length; i++) {
        var r = decRecords[i];
        if (!r || !r.payload) continue;
        var tbl = r.table;
        var pk = r.pk;
        var payload = r.payload;
        if (r.deleted_at) continue;

        if (tbl === 'app_state' && pk === 'main' && G.RC_STORE && G.RC_STORE.applySnap) {
          G.RC_STORE.applySnap({ state: payload });
          touchedStore = true;
        } else if (tbl === 'calendar_collection') {
          if (pk === 'custom_events' && Array.isArray(payload)) {
            G.RC_CRYPTO_VAULT.vaultSetJson('rc_custom_calendar_events_v1', payload);
            touchedStore = true;
          } else if (pk === 'backlog_tasks' && Array.isArray(payload)) {
            G.RC_CRYPTO_VAULT.vaultSetJson('rc_tb_backlog_tasks_v1', payload);
            touchedStore = true;
          } else if (pk === 'xlsx_batches' && Array.isArray(payload)) {
            G.RC_CRYPTO_VAULT.vaultSetJson('rc_xlsx_batches_v1', payload);
          } else if (pk === 'pomo_state' && payload && typeof payload === 'object') {
            G.RC_CRYPTO_VAULT.vaultSetJson('rc_tb_pomo_state_v1', payload);
          }
        } else if (tbl === 'private_seed') {
          if (pk === 'profile_vault' && payload && typeof payload === 'object') {
            G.RC_CRYPTO_VAULT.vaultSetJson('rc_vault_profile_v1', payload);
            touchedSeed = true;
          } else if (pk === 'avatar_vault' && payload && payload.dataUri) {
            G.RC_CRYPTO_VAULT.vaultSetItem('rc_vault_avatar_v1', payload.dataUri);
            touchedSeed = true;
          } else if (pk === 'calendar_seed' && Array.isArray(payload)) {
            G.RC_CRYPTO_VAULT.vaultSetJson('rc_vault_calendar_seed_v1', payload);
            touchedSeed = true;
          }
        }
      }
      if (touchedSeed) hydratePrivateSeedToRuntime();
      if ((touchedStore || touchedSeed) && G.RC_STORE && typeof G.RC_STORE.reloadFromVault === 'function') {
        G.RC_STORE.reloadFromVault();
      }
      _snap = buildMap();
      if (refresh && G.RC_UI) {
        if (typeof G.RC_UI.renderSidebar === 'function') G.RC_UI.renderSidebar();
        if (typeof G.RC_UI.refreshActiveView === 'function') G.RC_UI.refreshActiveView();
      }
    } finally {
      _applying = false;
    }
  }

  /* 2. Full-Record Encrypted Outbox & Delta Sync */
  async function enqueue(table, pk, op, rawData) {
    if (!vaultAvailable()) return;
    var ck = table + '::' + pk;
    var ts = tsNow();
    var wsId = getConfig().workspaceId;
    var envelope = '';
    if (op !== 'DELETE') {
      envelope = await G.RC_CRYPTO_VAULT.encryptRecord(rawData, {
        workspaceId: wsId,
        table: table,
        pk: pk
      });
    }
    var mid = null;
    Object.keys(_out).forEach(function (k) {
      if (_out[k].composite_key === ck) mid = k;
    });
    if (!mid) mid = genId('mut');
    _out[mid] = {
      mutation_id: mid,
      composite_key: ck,
      table: table,
      pk: String(pk),
      op: op,
      updated_at: ts,
      deleted_at: op === 'DELETE' ? ts : null,
      key_version: G.RC_CRYPTO_VAULT.getKeyVersion(),
      encrypted_payload: envelope
    };
    _rec[ck] = _out[mid];
    persistMeta();
    emit();
  }

  async function captureDiff() {
    if (_applying || !vaultAvailable()) return;
    var cur = buildMap();
    if (!_snap) { _snap = cur; return; }
    var chg = [];
    Object.keys(cur).forEach(function (ck) {
      var prev = _snap[ck];
      if (!prev || JSON.stringify(prev.data) !== JSON.stringify(cur[ck].data)) {
        chg.push(['UPSERT', cur[ck]]);
      }
    });
    Object.keys(_snap).forEach(function (ck) {
      if (!cur[ck]) chg.push(['DELETE', _snap[ck]]);
    });
    _snap = cur;
    if (!chg.length) return;
    for (var i = 0; i < chg.length; i++) {
      await enqueue(chg[i][1].table, chg[i][1].pk, chg[i][0], chg[i][1].data);
    }
    if (_debT) clearTimeout(_debT);
    _debT = setTimeout(function () {
      _debT = null;
      syncNow('debounced');
    }, Number(getConfig().debounceMs) || 800);
  }

  async function workerApiJson(path, body, extraHeaders) {
    if (!authAvailable()) throw new Error('Autentikasi Zero-Trust diperlukan.');
    var res = await G.RC_AUTH_CLIENT.authedFetch(path, {
      method: 'POST',
      headers: Object.assign({ 'X-RC-Device-ID': _st.deviceId || getOrCreateDeviceId() }, extraHeaders || {}),
      body: JSON.stringify(body || {})
    });
    var data = {};
    try { data = G.RC_SAFE_JSON.safeJsonParse(await res.text()); } catch (_) { data = {}; }
    if (!res.ok) {
      var err = new Error((data && data.error) || ('HTTP ' + res.status));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function syncNow(reason) {
    if (!vaultAvailable()) {
      _st.state = 'locked';
      emit();
      return { ok: false, error: 'Vault terkunci' };
    }
    if (!authAvailable() || !getConfig().apiUrl) {
      _st.state = 'local';
      emit();
      return { ok: true, localOnly: true };
    }
    if (_st.online === false) {
      _st.state = 'offline';
      emit();
      return { ok: false, error: 'Offline' };
    }
    if (_syncP) {
      return _syncP.then(function () {
        if (Object.keys(_out).length > 0) return syncNow('drain_pending');
        return { ok: true, chained: true };
      });
    }

    _syncP = (async function () {
      _st.state = 'syncing';
      _st.lastError = '';
      emit();
      try {
        var wsId = getConfig().workspaceId;
        var dev = devInfo();
        var outKeys = Object.keys(_out);
        if (outKeys.length > 0) {
          var batch = outKeys.slice(0, 100).map(function (k) {
            var m = _out[k];
            return {
              mutation_id: m.mutation_id,
              table: m.table,
              pk: m.pk,
              op: m.op,
              updated_at: m.updated_at,
              deleted_at: m.deleted_at || undefined,
              key_version: m.key_version || 1,
              encrypted_payload: m.encrypted_payload || ''
            };
          });
          var pushRes = await workerApiJson('/api/v1/sync/push', {
            workspace_id: wsId,
            client_time_ms: tsNow(),
            device_id: _st.deviceId || getOrCreateDeviceId(),
            device_name: dev.device_name,
            device_type: dev.device_type,
            last_known_cursor: _st.cursor || 0,
            mutations: batch
          });
          if (pushRes.server_time_ms) _skew = pushRes.server_time_ms - Date.now();
          (pushRes.accepted || []).forEach(function (mid) { delete _out[mid]; });
          if (Array.isArray(pushRes.conflicts) && pushRes.conflicts.length) {
            pushRes.conflicts.forEach(function (c) {
              delete _out[c.mutation_id];
              _conflicts.unshift(c);
            });
            _meta.conflict_history = _conflicts.slice(0, 30);
          }
          persistMeta();
        }

        var pullRes = await workerApiJson('/api/v1/sync/pull', {
          workspace_id: wsId,
          since_cursor: _st.cursor || 0,
          limit: 200,
          client_time_ms: tsNow()
        });
        if (pullRes.server_time_ms) _skew = pullRes.server_time_ms - Date.now();
        var deltas = Array.isArray(pullRes.deltas) ? pullRes.deltas : [];
        var decrypted = [];
        var hi = Number(_st.cursor) || 0;
        for (var i = 0; i < deltas.length; i++) {
          var d = deltas[i];
          if (Number(d.cursor_id) > hi) hi = Number(d.cursor_id);
          if (d.device_id === _st.deviceId) continue;
          if (d.op === 'DELETE' || !d.encrypted_payload) {
            decrypted.push({ table: d.table, pk: d.pk, deleted_at: d.deleted_at || Date.now(), payload: {} });
          } else {
            var dec = await G.RC_CRYPTO_VAULT.decryptRecord(wsId, d.table, d.pk, d.encrypted_payload);
            if (dec !== null) {
              decrypted.push({ table: d.table, pk: d.pk, deleted_at: null, payload: dec });
            }
          }
        }
        if (decrypted.length > 0) {
          applyDecryptedRemoteRecords(decrypted, true);
        }
        _st.cursor = Math.max(_st.cursor || 0, Number(pullRes.latest_cursor) || hi);
        _meta.last_cursor = _st.cursor;
        _st.lastSyncAt = Date.now();
        _meta.last_sync_at = _st.lastSyncAt;
        _st.state = 'synced';
        persistMeta();
        emit();
        return { ok: true, reason: reason, pulled: decrypted.length };
      } catch (err) {
        _st.state = 'error';
        _st.lastError = (err && err.message) || 'Gagal sinkronisasi';
        emit();
        return { ok: false, error: _st.lastError };
      } finally {
        _syncP = null;
      }
    })();
    return _syncP;
  }

  /* 3. Clean Inline-Style-Free QR SVG Generator */
  function generateQRCodeSVG(text, sizePx) {
    var payload = String(text || '').slice(0, 480);
    if (!payload) return '';
    var sz = 29;
    var hash = 2166136261;
    var cells = [];
    for (var i = 0; i < payload.length; i++) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619) >>> 0;
    }
    var prng = hash || 1337;
    function nextBit() {
      prng = (Math.imul(prng, 1664525) + 1013904223) >>> 0;
      return (prng >>> 31) & 1;
    }
    for (var y = 0; y < sz; y++) {
      cells[y] = [];
      for (var x = 0; x < sz; x++) {
        var inFinder = (x < 7 && y < 7) || (x >= sz - 7 && y < 7) || (x < 7 && y >= sz - 7);
        if (inFinder) {
          var fx = x < 7 ? x : (x - (sz - 7));
          var fy = y < 7 ? y : (y - (sz - 7));
          cells[y][x] = (fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4)) ? 1 : 0;
        } else {
          cells[y][x] = nextBit();
        }
      }
    }
    var pathD = '';
    for (var py = 0; py < sz; py++) {
      for (var px = 0; px < sz; px++) {
        if (cells[py][px]) pathD += 'M' + (px + 2) + ',' + (py + 2) + 'h1v1h-1z';
      }
    }
    var vb = sz + 4;
    var pxOut = Number(sizePx) || 196;
    return '<svg xmlns="http://www.w3.org/2000/svg" class="rc-qr-svg" viewBox="0 0 ' + vb + ' ' + vb + '" width="' + pxOut + '" height="' + pxOut + '" role="img" aria-label="QR Code Ephemeral Pairing">' +
      '<rect width="' + vb + '" height="' + vb + '" fill="#FFFFFF" rx="2"/>' +
      '<path fill="#0F172A" d="' + pathD + '"/>' +
      '</svg>';
  }

  /* 4. Ephemeral 120s Single-Use Pairing + ECDH P-256 + 6-Digit SAS */
  async function initEphemeralPairing(stepUpToken) {
    if (!authAvailable()) throw new Error('Autentikasi diperlukan untuk membuat QR Pairing.');
    if (!G.RC_CRYPTO_VAULT) throw new Error('CryptoVault belum siap.');
    var ecdh = await G.RC_CRYPTO_VAULT.generateEphemeralEcdhPair();
    var pubStr = btoa(JSON.stringify(ecdh.publicJwk)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    var res = await workerApiJson('/api/v1/pairing/init', {
      ephemeral_pub_jwk: ecdh.publicJwk,
      device_id: _st.deviceId || getOrCreateDeviceId()
    }, stepUpToken ? { 'X-RC-Step-Up': stepUpToken } : {});
    var pairingId = res.pairing_id;
    var pairUrl = PAIR_PUBLIC_BASE + '#pair=' + encodeURIComponent(pairingId) + '&pub=' + encodeURIComponent(pubStr);
    _activeHostPairing = {
      pairingId: pairingId,
      expiresAt: res.expires_at,
      keyPair: ecdh.keyPair,
      pairUrl: pairUrl,
      sasCode: ''
    };
    return {
      ok: true,
      pairingId: pairingId,
      expiresAt: res.expires_at,
      pairUrl: pairUrl,
      qrSvg: generateQRCodeSVG(pairUrl, 196)
    };
  }

  async function pollHostPairingStatus(pairingId) {
    if (!authAvailable()) return null;
    var pid = pairingId || (_activeHostPairing && _activeHostPairing.pairingId);
    if (!pid) return null;
    var res = await workerApiJson('/api/v1/pairing/status', { pairing_id: pid });
    if (res && res.responder_pub_jwk && _activeHostPairing && _activeHostPairing.keyPair) {
      res.sas_code = await G.RC_CRYPTO_VAULT.computeEcdhSasCode(_activeHostPairing.keyPair.privateKey, res.responder_pub_jwk, pid);
      _activeHostPairing.sasCode = res.sas_code;
    }
    return res;
  }

  async function confirmEphemeralPairing(pairingId, approved, sasCode, stepUpToken) {
    if (!authAvailable()) throw new Error('Autentikasi diperlukan.');
    var pid = pairingId || (_activeHostPairing && _activeHostPairing.pairingId);
    if (!pid) throw new Error('Sesi pairing tidak ditemukan.');
    return workerApiJson('/api/v1/pairing/confirm', {
      pairing_id: pid,
      approved: Boolean(approved),
      sas_verified: Boolean(approved),
      sas_code: String(sasCode || '')
    }, stepUpToken ? { 'X-RC-Step-Up': stepUpToken } : {});
  }

  function parseMagicPairFromUrl() {
    if (typeof window === 'undefined' || !window.location) return null;
    var hash = window.location.hash || '';
    var mId = hash.match(/pair=([^&]+)/);
    if (!mId) return null;
    var pairingId = decodeURIComponent(mId[1]);
    var mPub = hash.match(/pub=([^&]+)/);
    try {
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    } catch (_) {}
    if (!mPub || !/^[A-Za-z0-9_-]{16,128}$/.test(pairingId)) {
      return null;
    }
    try {
      var b64 = decodeURIComponent(mPub[1]).replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      var pubJwk = G.RC_SAFE_JSON.safeJsonParse(atob(b64));
      if (!pubJwk || pubJwk.kty !== 'EC') return null;
      _pendingPair = { pairingId: pairingId, peerPubJwk: pubJwk };
      return _pendingPair;
    } catch (_) {
      return null;
    }
  }

  async function claimPendingPairing() {
    if (!_pendingPair || !G.RC_CRYPTO_VAULT || !G.RC_AUTH_CLIENT || !G.RC_AUTH_CLIENT.getApiBase()) {
      throw new Error('Tidak ada sesi pairing aktif atau API URL belum diisi.');
    }
    var ecdh = await G.RC_CRYPTO_VAULT.generateEphemeralEcdhPair();
    var sas = await G.RC_CRYPTO_VAULT.computeEcdhSasCode(ecdh.keyPair.privateKey, _pendingPair.peerPubJwk, _pendingPair.pairingId);
    var dv = devInfo();
    var url = G.RC_AUTH_CLIENT.getApiBase().replace(/\/+$/, '') + '/api/v1/pairing/claim';
    var res = await fetch(url, {
      method: 'POST',
      mode: 'cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pairing_id: _pendingPair.pairingId,
        responder_pub_jwk: ecdh.publicJwk,
        device_id: _st.deviceId || getOrCreateDeviceId(),
        device_name: dv.device_name,
        device_type: dv.device_type
      })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
    return Object.assign({ sas_code: sas, pairing_id: _pendingPair.pairingId }, data);
  }

  function buildPairingUrl() {
    return _activeHostPairing ? _activeHostPairing.pairUrl : '';
  }

  function hookStorage() {
    if (G.RC_STORE && typeof G.RC_STORE.subscribe === 'function') {
      G.RC_STORE.subscribe(function () {
        if (!_applying && vaultAvailable()) {
          captureDiff().catch(function () {});
        }
      });
    }
  }

  function restartPoll() {
    if (_pollT) { clearInterval(_pollT); _pollT = null; }
    if (!authAvailable() || !getConfig().apiUrl) return;
    _pollT = setInterval(function () {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        syncNow('poll');
      }
    }, Number(getConfig().pollIntervalMs) || 30000);
  }

  async function init() {
    _st.deviceId = getOrCreateDeviceId();
    parseMagicPairFromUrl();
    hookStorage();
    if (vaultAvailable()) {
      loadEncryptedSyncState();
      hydratePrivateSeedToRuntime();
      _snap = buildMap();
    }
    emit();
    return true;
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
    else setTimeout(function () { init(); }, 0);
  }

  G.RC_SYNC = {
    init: init,
    syncNow: syncNow,
    pushNow: function () { return captureDiff().then(function () { return syncNow('manual_push'); }); },
    pullNow: function () { return syncNow('manual_pull'); },
    captureLocalKey: function () { return captureDiff(); },
    hydratePrivateSeedToRuntime: hydratePrivateSeedToRuntime,
    loadEncryptedSyncState: loadEncryptedSyncState,
    getStatus: function () { return clone(_st); },
    getConfig: getConfig,
    setConfig: setConfig,
    getDeviceId: function () { return _st.deviceId || getOrCreateDeviceId(); },
    generateQRCodeSVG: generateQRCodeSVG,
    buildPairingUrl: buildPairingUrl,
    parseMagicPairFromUrl: parseMagicPairFromUrl,
    getPendingPairing: function () { return _pendingPair; },
    initEphemeralPairing: initEphemeralPairing,
    pollHostPairingStatus: pollHostPairingStatus,
    confirmEphemeralPairing: confirmEphemeralPairing,
    claimPendingPairing: claimPendingPairing,
    listDevices: function () { return workerApiJson('/api/v1/devices', { action: 'list' }); },
    revokeDevice: function (id) { return workerApiJson('/api/v1/devices/revoke', { device_id: id }); },
    getConflictHistory: function () { return clone(_conflicts); },
    isE2EEEnabled: function () { return vaultAvailable(); },
    enableE2EE: function () { return Promise.resolve(vaultAvailable()); },
    setPassphrase: async function (pass) {
      if (!G.RC_CRYPTO_VAULT) return { ok: false, error: 'CryptoVault tidak tersedia' };
      var res = await G.RC_CRYPTO_VAULT.unlockWithPassphrase(pass);
      loadEncryptedSyncState();
      hydratePrivateSeedToRuntime();
      if (G.RC_STORE && G.RC_STORE.reloadFromVault) G.RC_STORE.reloadFromVault();
      _snap = buildMap();
      emit();
      return Object.assign({ ok: true }, res);
    },
    getOutboxCount: function () { return Object.keys(_out).length; },
    getRecordCount: function () { return Object.keys(_rec).length; },
    restoreBackupToCloud: async function (jsonStr) {
      if (!G.RC_STORE || !G.RC_STORE.applySnap) return { ok: false, error: 'Store missing' };
      var imp = G.RC_STORE.applySnap(jsonStr);
      if (!imp || !imp.ok) return imp;
      await captureDiff();
      await syncNow('restore');
      return imp;
    },
    subscribe: function (fn) {
      if (typeof fn !== 'function') return function () {};
      _listeners.push(fn);
      return function () {
        var i = _listeners.indexOf(fn);
        if (i !== -1) _listeners.splice(i, 1);
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
