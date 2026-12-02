/* ==========================================================================
   RESTU COMPASS - ZERO-TRUST AUTHENTICATION CLIENT (Strict In-Memory JWT)
   - Zero JWT or credentials in localStorage / sessionStorage
   - Supports WebAuthn/FIDO2 Passkey, Email + Password + TOTP MFA + Turnstile
   - Injects Authorization: Bearer strictly from closed RAM closure
   ========================================================================== */
(function (global) {
  'use strict';

  var API_ENDPOINT_PREF_KEY = 'rc_api_endpoint_v3';

  // Strictly private RAM closure state (never persisted to Web Storage)
  var _accessToken = '';
  var _expiresAt = 0;
  var _authMeta = null;
  var _refreshTimer = null;
  var _listeners = [];

  function sanitizeEndpointUrl(raw) {
    var txt = String(raw || '').trim();
    if (!txt) return '';
    try {
      var u = new URL(txt);
      var isLocal = (u.hostname === 'localhost' || u.hostname === '127.0.0.1');
      if (u.protocol === 'https:' || (u.protocol === 'http:' && isLocal)) {
        return u.origin + u.pathname.replace(/\/+$/, '');
      }
    } catch (_) {}
    return '';
  }

  function resolveInitialApiBase() {
    try {
      if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_URL) {
        var envUrl = sanitizeEndpointUrl(import.meta.env.VITE_API_URL);
        if (envUrl) return envUrl;
      }
    } catch (_) {}
    if (global.RC_API_URL) {
      var glUrl = sanitizeEndpointUrl(global.RC_API_URL);
      if (glUrl) return glUrl;
    }
    try {
      if (global.localStorage) {
        var stored = global.localStorage.getItem(API_ENDPOINT_PREF_KEY);
        var cleanStored = sanitizeEndpointUrl(stored);
        if (cleanStored) return cleanStored;
      }
    } catch (_) {}
    return '';
  }

  var _apiBase = resolveInitialApiBase();

  function emit() {
    var snap = getSessionInfo();
    for (var i = 0; i < _listeners.length; i++) {
      try { _listeners[i](snap); } catch (_) {}
    }
  }

  function b64uToBuf(b64u) {
    var b64 = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr.buffer;
  }

  function bufToB64u(buf) {
    var u8 = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var bin = '';
    for (var i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function clearSession(reason) {
    _accessToken = '';
    _expiresAt = 0;
    _authMeta = null;
    if (_refreshTimer) {
      clearTimeout(_refreshTimer);
      _refreshTimer = null;
    }
    if (reason && typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        global.dispatchEvent(new CustomEvent('rc:auth-changed', { detail: { authenticated: false, reason: reason } }));
      } catch (_) {}
    }
    emit();
  }

  function applySessionPayload(data) {
    if (!data || !data.access_token) {
      throw new Error('Server tidak mengembalikan access token.');
    }
    _accessToken = String(data.access_token);
    var ttlSec = Math.max(60, Math.min(3600, Number(data.expires_in) || 900));
    _expiresAt = Date.now() + ttlSec * 1000;
    _authMeta = {
      workspaceId: String(data.workspace_id || 'ws_restu_hidayat_2026'),
      subject: String(data.subject || 'owner'),
      authMethod: String(data.auth_method || 'password_totp'),
      tokenVersion: Number(data.token_version) || 1
    };

    if (_refreshTimer) clearTimeout(_refreshTimer);
    if (data.has_refresh_cookie) {
      var refreshIn = Math.max(30000, (ttlSec - 60) * 1000);
      _refreshTimer = setTimeout(function () {
        refreshSession().catch(function () { clearSession('refresh_expired'); });
      }, refreshIn);
    }

    if (typeof global.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
      try {
        global.dispatchEvent(new CustomEvent('rc:auth-changed', { detail: { authenticated: true } }));
      } catch (_) {}
    }
    emit();
    return getSessionInfo();
  }

  function getApiBase() {
    return _apiBase;
  }

  function setApiBase(url) {
    var clean = sanitizeEndpointUrl(url);
    if (url && !clean) {
      throw new Error('URL API Backend harus HTTPS (atau localhost untuk dev).');
    }
    _apiBase = clean;
    try {
      if (global.localStorage) {
        if (clean) global.localStorage.setItem(API_ENDPOINT_PREF_KEY, clean);
        else global.localStorage.removeItem(API_ENDPOINT_PREF_KEY);
      }
    } catch (_) {}
    emit();
    return clean;
  }

  function isAuthenticated() {
    return Boolean(_accessToken && Date.now() < _expiresAt - 5000);
  }

  function getSessionInfo() {
    return {
      authenticated: isAuthenticated(),
      apiUrl: _apiBase,
      workspaceId: (_authMeta && _authMeta.workspaceId) || 'ws_restu_hidayat_2026',
      authMethod: (_authMeta && _authMeta.authMethod) || '',
      expiresAt: _expiresAt,
      tokenVersion: (_authMeta && _authMeta.tokenVersion) || 0
    };
  }

  function buildUrl(pathOrUrl) {
    var p = String(pathOrUrl || '');
    if (/^https?:\/\//i.test(p)) return p;
    if (!_apiBase) throw new Error('API Backend belum dikonfigurasi.');
    return _apiBase + (p.charAt(0) === '/' ? p : '/' + p);
  }

  async function apiRequestPublic(path, opts) {
    var url = buildUrl(path);
    var res = await fetch(url, Object.assign({
      method: 'POST',
      mode: 'cors',
      credentials: 'include',
      headers: Object.assign({ 'Content-Type': 'application/json' }, (opts && opts.headers) || {})
    }, opts || {}));
    var data = {};
    try {
      var txt = await res.text();
      data = txt ? global.RC_SAFE_JSON.safeJsonParse(txt) : {};
    } catch (_) {
      data = {};
    }
    if (!res.ok) {
      var err = new Error((data && data.error) || ('HTTP ' + res.status));
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function authedFetch(pathOrUrl, opts) {
    if (!isAuthenticated()) {
      throw new Error('Sesi berakhir. Silakan autentikasi ulang.');
    }
    var url = buildUrl(pathOrUrl);
    var reqOpts = Object.assign({
      method: 'GET',
      mode: 'cors',
      credentials: 'include'
    }, opts || {});
    reqOpts.headers = Object.assign({
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + _accessToken
    }, (opts && opts.headers) || {});

    var res = await fetch(url, reqOpts);
    if (res.status === 401) {
      try {
        await refreshSession();
        reqOpts.headers.Authorization = 'Bearer ' + _accessToken;
        res = await fetch(url, reqOpts);
      } catch (_) {
        clearSession('unauthorized');
      }
    }
    return res;
  }

  async function loginWithPassword(params) {
    var p = params || {};
    var body = {
      email: String(p.email || '').trim().toLowerCase(),
      password: String(p.password || ''),
      totp_code: String(p.totpCode || p.totp_code || '').trim(),
      turnstile_token: String(p.turnstileToken || p.turnstile_token || ''),
      device_id: String(p.deviceId || 'dev_web'),
      device_name: String(p.deviceName || 'Web Browser'),
      device_type: String(p.deviceType || 'desktop')
    };
    var data = await apiRequestPublic('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(body)
    });
    return applySessionPayload(data);
  }

  async function loginWithPasskey(params) {
    if (!global.PublicKeyCredential || !navigator.credentials) {
      throw new Error('Browser tidak mendukung WebAuthn / Passkey.');
    }
    var p = params || {};
    var optRes = await apiRequestPublic('/api/v1/auth/webauthn/login-options', {
      method: 'POST',
      body: JSON.stringify({ device_id: String(p.deviceId || 'dev_web') })
    });
    var pubKey = optRes.publicKey || {};
    var assertion = await navigator.credentials.get({
      publicKey: {
        challenge: b64uToBuf(pubKey.challenge),
        timeout: pubKey.timeout || 60000,
        rpId: pubKey.rpId || global.location.hostname,
        allowCredentials: (pubKey.allowCredentials || []).map(function (c) {
          return { type: c.type || 'public-key', id: b64uToBuf(c.id), transports: c.transports };
        }),
        userVerification: pubKey.userVerification || 'required'
      }
    });
    if (!assertion) throw new Error('Autentikasi Passkey dibatalkan.');
    var verRes = await apiRequestPublic('/api/v1/auth/webauthn/login-verify', {
      method: 'POST',
      body: JSON.stringify({
        challenge_id: optRes.challenge_id,
        credential_id: assertion.id,
        rawId: bufToB64u(assertion.rawId),
        clientDataJSON: bufToB64u(assertion.response.clientDataJSON),
        authenticatorData: bufToB64u(assertion.response.authenticatorData),
        signature: bufToB64u(assertion.response.signature),
        device_id: String(p.deviceId || 'dev_web'),
        device_name: String(p.deviceName || 'Passkey Device'),
        device_type: String(p.deviceType || 'desktop')
      })
    });
    return applySessionPayload(verRes);
  }

  async function registerPasskey(label, stepUpToken) {
    if (!global.PublicKeyCredential || !navigator.credentials) {
      throw new Error('Browser tidak mendukung WebAuthn / Passkey.');
    }
    var optRes = await authedFetch('/api/v1/auth/webauthn/register-options', {
      method: 'POST',
      headers: stepUpToken ? { 'X-RC-Step-Up': stepUpToken } : {},
      body: JSON.stringify({ label: String(label || 'Passkey Utama') })
    }).then(function (r) { return r.json(); });
    if (!optRes.ok) throw new Error(optRes.error || 'Gagal memulai registrasi Passkey.');

    var pk = optRes.publicKey;
    var cred = await navigator.credentials.create({
      publicKey: {
        challenge: b64uToBuf(pk.challenge),
        rp: pk.rp,
        user: {
          id: b64uToBuf(pk.user.id),
          name: pk.user.name,
          displayName: pk.user.displayName
        },
        pubKeyCredParams: pk.pubKeyCredParams || [{ type: 'public-key', alg: -7 }],
        authenticatorSelection: pk.authenticatorSelection || { userVerification: 'required', residentKey: 'preferred' },
        timeout: pk.timeout || 60000,
        attestation: 'none'
      }
    });
    if (!cred) throw new Error('Pembuatan Passkey dibatalkan.');
    var pubKeySpki = cred.response.getPublicKey ? bufToB64u(cred.response.getPublicKey()) : '';
    var pubKeyAlg = cred.response.getPublicKeyAlgorithm ? cred.response.getPublicKeyAlgorithm() : -7;

    var saveRes = await authedFetch('/api/v1/auth/webauthn/register-verify', {
      method: 'POST',
      headers: stepUpToken ? { 'X-RC-Step-Up': stepUpToken } : {},
      body: JSON.stringify({
        challenge_id: optRes.challenge_id,
        credential_id: cred.id,
        label: String(label || 'Passkey Utama'),
        clientDataJSON: bufToB64u(cred.response.clientDataJSON),
        authenticatorData: cred.response.getAuthenticatorData ? bufToB64u(cred.response.getAuthenticatorData()) : '',
        publicKeySpki: pubKeySpki,
        alg: pubKeyAlg
      })
    }).then(function (r) { return r.json(); });
    if (!saveRes.ok) throw new Error(saveRes.error || 'Registrasi Passkey gagal.');
    return saveRes;
  }

  async function requestStepUpToken(totpCode) {
    var res = await authedFetch('/api/v1/auth/step-up', {
      method: 'POST',
      body: JSON.stringify({ totp_code: String(totpCode || '').trim() })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok || !data.step_up_token) {
      throw new Error(data.error || 'Verifikasi TOTP Step-Up gagal.');
    }
    return data.step_up_token;
  }

  async function refreshSession() {
    var data = await apiRequestPublic('/api/v1/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({})
    });
    return applySessionPayload(data);
  }

  async function logoutAll(stepUpToken) {
    try {
      if (isAuthenticated() && _apiBase) {
        await authedFetch('/api/v1/auth/logout-all', {
          method: 'POST',
          headers: stepUpToken ? { 'X-RC-Step-Up': stepUpToken } : {},
          body: JSON.stringify({})
        });
      }
    } finally {
      clearSession('logout_all');
      if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.zeroTraceLogout === 'function') {
        await global.RC_CRYPTO_VAULT.zeroTraceLogout();
      }
    }
    return { ok: true };
  }

  async function eraseAllData(stepUpToken) {
    if (!isAuthenticated() || !_apiBase) {
      throw new Error('Autentikasi diperlukan untuk penghapusan permanen di server.');
    }
    var res = await authedFetch('/api/v1/account/erase', {
      method: 'POST',
      headers: stepUpToken ? { 'X-RC-Step-Up': stepUpToken } : {},
      body: JSON.stringify({ confirm: 'HAPUS_PERMANEN_RESTU_COMPASS' })
    });
    var data = await res.json().catch(function () { return {}; });
    if (!res.ok) {
      throw new Error(data.error || 'Gagal menghapus data server.');
    }
    clearSession('erased');
    if (global.RC_CRYPTO_VAULT && typeof global.RC_CRYPTO_VAULT.zeroTraceLogout === 'function') {
      await global.RC_CRYPTO_VAULT.zeroTraceLogout();
    }
    return { ok: true };
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    _listeners.push(fn);
    return function () {
      var ix = _listeners.indexOf(fn);
      if (ix !== -1) _listeners.splice(ix, 1);
    };
  }

  global.RC_AUTH_CLIENT = {
    getApiBase: getApiBase,
    setApiBase: setApiBase,
    isAuthenticated: isAuthenticated,
    getSessionInfo: getSessionInfo,
    authedFetch: authedFetch,
    loginWithPassword: loginWithPassword,
    loginWithPasskey: loginWithPasskey,
    registerPasskey: registerPasskey,
    requestStepUpToken: requestStepUpToken,
    refreshSession: refreshSession,
    logoutAll: logoutAll,
    eraseAllData: eraseAllData,
    clearSession: clearSession,
    subscribe: subscribe
  };
})(typeof window !== 'undefined' ? window : globalThis);
