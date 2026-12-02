/**
 * ============================================================================
 * RESTU COMPASS - ZERO-TRUST AUTHENTICATION & ZERO-KNOWLEDGE SYNC WORKER
 * Runtime: Cloudflare Workers + D1 (SQLite Edge) + WebCrypto
 * Security Guarantees:
 * - Strict CORS origin allowlist (HTTP 403 on unauthorized origins)
 * - ZERO sync_key / query-string credentials
 * - Server-side Auth: WebAuthn P-256 Passkey + Password (600k PBKDF2) + TOTP RFC 6238
 * - Turnstile verification, sliding-window rate limits + D1 brute-force lockout (429)
 * - Short-lived HS256 JWT (15m) + CHIPS Partitioned Refresh Cookie with reuse detection
 * - Ciphertext-only storage (enc:v2 AES-256-GCM envelopes only)
 * - Ephemeral 120s single-use ECDH Pairing + 6-digit SAS
 * - Zero-PII Append-Only Security Audit Log + Optional Telegram Alerting
 * ============================================================================
 */
import { z } from 'zod';

const MAX_BODY_BYTES = 2 * 1024 * 1024;
const JWT_TTL_SEC = 15 * 60;
const REFRESH_TTL_SEC = 7 * 24 * 3600;
const REPLAY_WINDOW_MS = 5 * 60 * 1000;
const PAIRING_TTL_MS = 120 * 1000;

const rateBuckets = new Map();

/* --------------------------------------------------------------------------
   1. Zod Strictly Typed Request Schemas (.strict())
   -------------------------------------------------------------------------- */
const LoginSchema = z.object({
  email: z.string().email().max(180),
  password: z.string().min(8).max(256),
  totp_code: z.string().regex(/^\d{6}$/),
  turnstile_token: z.string().max(4096).optional().default(''),
  device_id: z.string().min(3).max(80).default('dev_web'),
  device_name: z.string().min(1).max(120).optional().default('Web Browser'),
  device_type: z.enum(['desktop', 'mobile', 'tablet']).optional().default('desktop')
}).strict();

const StepUpSchema = z.object({
  totp_code: z.string().regex(/^\d{6}$/)
}).strict();

const WebAuthnOptsSchema = z.object({
  device_id: z.string().max(80).optional().default('dev_web'),
  label: z.string().max(80).optional()
}).strict();

const WebAuthnLoginVerifySchema = z.object({
  challenge_id: z.string().min(8).max(128),
  credential_id: z.string().min(8).max(256),
  rawId: z.string().min(8).max(256),
  clientDataJSON: z.string().min(10).max(4096),
  authenticatorData: z.string().min(20).max(4096),
  signature: z.string().min(20).max(512),
  device_id: z.string().min(3).max(80).default('dev_web'),
  device_name: z.string().max(120).optional().default('Passkey Device'),
  device_type: z.enum(['desktop', 'mobile', 'tablet']).optional().default('desktop')
}).strict();

const WebAuthnRegVerifySchema = z.object({
  challenge_id: z.string().min(8).max(128),
  credential_id: z.string().min(8).max(256),
  label: z.string().min(1).max(80).optional().default('Passkey Utama'),
  clientDataJSON: z.string().min(10).max(4096),
  authenticatorData: z.string().max(4096).optional().default(''),
  publicKeySpki: z.string().min(20).max(2048),
  alg: z.number().int().optional().default(-7)
}).strict();

const SyncMutationSchema = z.object({
  mutation_id: z.string().min(3).max(128),
  table: z.enum(['app_state', 'calendar_collection', 'private_seed', 'vault_meta', 'calendar_events', 'timebox_blocks']),
  pk: z.string().min(1).max(160),
  op: z.enum(['UPSERT', 'DELETE']),
  updated_at: z.number().int().nonnegative(),
  deleted_at: z.number().int().nonnegative().nullable().optional(),
  key_version: z.number().int().min(1).max(1000).optional().default(1),
  encrypted_payload: z.string().max(1500000).optional().default('')
}).strict();

const SyncPushSchema = z.object({
  workspace_id: z.string().min(3).max(96),
  client_time_ms: z.number().int().nonnegative(),
  device_id: z.string().min(3).max(80),
  device_name: z.string().max(120).optional().default('Web Browser'),
  device_type: z.enum(['desktop', 'mobile', 'tablet']).optional().default('desktop'),
  last_known_cursor: z.number().int().nonnegative().optional().default(0),
  mutations: z.array(SyncMutationSchema).min(1).max(200)
}).strict();

const SyncPullSchema = z.object({
  workspace_id: z.string().min(3).max(96),
  since_cursor: z.number().int().nonnegative().default(0),
  limit: z.number().int().min(1).max(500).optional().default(200),
  client_time_ms: z.number().int().nonnegative().optional()
}).strict();

const PairingInitSchema = z.object({
  ephemeral_pub_jwk: z.object({
    kty: z.literal('EC'),
    crv: z.literal('P-256'),
    x: z.string().min(10).max(128),
    y: z.string().min(10).max(128),
    ext: z.boolean().optional(),
    key_ops: z.array(z.string()).optional()
  }).strict(),
  device_id: z.string().min(3).max(80)
}).strict();

const PairingClaimSchema = z.object({
  pairing_id: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
  responder_pub_jwk: z.object({
    kty: z.literal('EC'),
    crv: z.literal('P-256'),
    x: z.string().min(10).max(128),
    y: z.string().min(10).max(128),
    ext: z.boolean().optional(),
    key_ops: z.array(z.string()).optional()
  }).strict(),
  device_id: z.string().min(3).max(80),
  device_name: z.string().max(120).optional().default('Mobile Paired'),
  device_type: z.enum(['desktop', 'mobile', 'tablet']).optional().default('mobile')
}).strict();

const PairingStatusSchema = z.object({
  pairing_id: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/)
}).strict();

const PairingConfirmSchema = z.object({
  pairing_id: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
  approved: z.boolean(),
  sas_verified: z.boolean(),
  sas_code: z.string().max(12).optional().default('')
}).strict();

const DeviceRevokeSchema = z.object({
  device_id: z.string().min(3).max(80)
}).strict();

const EraseSchema = z.object({
  confirm: z.literal('HAPUS_PERMANEN_RESTU_COMPASS')
}).strict();

/* --------------------------------------------------------------------------
   2. Crypto, Encoding, Constant-Time Compare, PBKDF2-600k, TOTP, JWT, WebAuthn
   -------------------------------------------------------------------------- */
const te = new TextEncoder();
const td = new TextDecoder();

function b64uEncode(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64uDecode(str) {
  let b64 = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function timingSafeEqualStr(a, b) {
  const ua = te.encode(String(a || ''));
  const ub = te.encode(String(b || ''));
  const len = Math.max(ua.length, ub.length);
  let diff = ua.length ^ ub.length;
  for (let i = 0; i < len; i++) {
    diff |= (ua[i] || 0) ^ (ub[i] || 0);
  }
  return diff === 0;
}

async function sha256Hex(str) {
  const dig = await crypto.subtle.digest('SHA-256', te.encode(String(str || '')));
  return Array.from(new Uint8Array(dig)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomB64u(bytesLen = 32) {
  const buf = new Uint8Array(bytesLen);
  crypto.getRandomValues(buf);
  return b64uEncode(buf);
}

async function pbkdf2SixRounds100k(password, saltBytes) {
  let cur = te.encode(String(password || ''));
  for (let r = 0; r < 6; r++) {
    const key = await crypto.subtle.importKey('raw', cur, 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes,
      iterations: 100000
    }, key, 256);
    cur = new Uint8Array(bits);
  }
  return b64uEncode(cur);
}

async function verifyServerPassword(password, storedSpec) {
  const spec = String(storedSpec || '');
  if (!spec) return false;
  if (spec.startsWith('$rc-pbkdf2-600k$v1$')) {
    const parts = spec.split('$');
    if (parts.length !== 5) return false;
    const salt = b64uDecode(parts[3]);
    const calc = await pbkdf2SixRounds100k(password, salt);
    return timingSafeEqualStr(calc, parts[4]);
  }
  if (spec.startsWith('$pbkdf2-sha256$')) {
    const parts = spec.split('$');
    if (parts.length !== 5) return false;
    const iter = Math.min(600000, Math.max(100000, parseInt(parts[2], 10) || 100000));
    const salt = b64uDecode(parts[3]);
    const key = await crypto.subtle.importKey('raw', te.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
    return timingSafeEqualStr(b64uEncode(bits), parts[4]);
  }
  return false;
}

function decodeBase32(str) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = alphabet.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function verifyTotpCode(secretBase32, codeStr) {
  if (!secretBase32 || !/^\d{6}$/.test(String(codeStr || ''))) return false;
  const keyBytes = decodeBase32(secretBase32);
  if (!keyBytes.length) return false;
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const nowStep = Math.floor(Date.now() / 30000);
  for (let offset = -1; offset <= 1; offset++) {
    const step = nowStep + offset;
    const counter = new Uint8Array(8);
    let tmp = step;
    for (let i = 7; i >= 0; i--) {
      counter[i] = tmp & 255;
      tmp = Math.floor(tmp / 256);
    }
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, counter));
    const off = sig[sig.length - 1] & 0x0f;
    const bin = ((sig[off] & 0x7f) << 24) | ((sig[off + 1] & 0xff) << 16) | ((sig[off + 2] & 0xff) << 8) | (sig[off + 3] & 0xff);
    const otp = String(bin % 1000000).padStart(6, '0');
    if (timingSafeEqualStr(otp, codeStr)) return true;
  }
  return false;
}

async function signJwt(payload, secretKey) {
  const hdr = b64uEncode(te.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const bdy = b64uEncode(te.encode(JSON.stringify(payload)));
  const signingInput = `${hdr}.${bdy}`;
  const key = await crypto.subtle.importKey('raw', te.encode(secretKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, te.encode(signingInput)));
  return `${signingInput}.${b64uEncode(sig)}`;
}

async function verifyJwt(token, secretKey) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const signingInput = `${parts[0]}.${parts[1]}`;
  const key = await crypto.subtle.importKey('raw', te.encode(secretKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  let sigOk = false;
  try {
    sigOk = await crypto.subtle.verify('HMAC', key, b64uDecode(parts[2]), te.encode(signingInput));
  } catch (_) {
    return null;
  }
  if (!sigOk) return null;
  try {
    const claims = JSON.parse(td.decode(b64uDecode(parts[1])));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!claims || typeof claims.exp !== 'number' || claims.exp < nowSec) return null;
    return claims;
  } catch (_) {
    return null;
  }
}

function derSigToP1363(der) {
  if (!(der instanceof Uint8Array) || der.length === 64) return der;
  if (der[0] !== 0x30) throw new Error('Invalid ECDSA DER signature');
  let pos = 2;
  if (der[1] & 0x80) pos += (der[1] & 0x7f);
  if (der[pos] !== 0x02) throw new Error('Invalid DER R tag');
  const rLen = der[pos + 1];
  const rBytes = der.subarray(pos + 2, pos + 2 + rLen);
  pos += 2 + rLen;
  if (der[pos] !== 0x02) throw new Error('Invalid DER S tag');
  const sLen = der[pos + 1];
  const sBytes = der.subarray(pos + 2, pos + 2 + sLen);

  const out = new Uint8Array(64);
  const rTrim = rBytes.length > 32 ? rBytes.subarray(rBytes.length - 32) : rBytes;
  const sTrim = sBytes.length > 32 ? sBytes.subarray(sBytes.length - 32) : sBytes;
  out.set(rTrim, 32 - rTrim.length);
  out.set(sTrim, 64 - sTrim.length);
  return out;
}

/* --------------------------------------------------------------------------
   3. Security Policy Helpers (CORS, Headers, Rate Limits, Audit & Alerts)
   -------------------------------------------------------------------------- */
function getAllowedOrigins(env, requestOrigin) {
  const set = new Set(
    String(env.ALLOWED_ORIGINS || 'https://rstuhdt.github.io')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  if (String(env.ALLOW_DEV_ORIGIN || '') === 'true') {
    set.add('http://localhost:5173');
    set.add('http://127.0.0.1:5173');
    set.add('http://localhost:4173');
    set.add('http://127.0.0.1:4173');
    if (requestOrigin && /^http:\/\/(?:localhost|127\.0\.0\.1):\d{2,5}$/.test(requestOrigin)) {
      set.add(requestOrigin);
    }
  }
  return set;
}

function securityHeaders(originAllowed) {
  const hdr = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, private',
    'Pragma': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Vary': 'Origin'
  };
  if (originAllowed) {
    hdr['Access-Control-Allow-Origin'] = originAllowed;
    hdr['Access-Control-Allow-Credentials'] = 'true';
    hdr['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-RC-Device-ID, X-RC-Step-Up';
    hdr['Access-Control-Allow-Methods'] = 'GET, POST, PATCH, DELETE, OPTIONS';
  }
  return hdr;
}

function jsonResp(data, status = 200, originAllowed = null, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: Object.assign(securityHeaders(originAllowed), extraHeaders)
  });
}

function checkRateLimit(bucketKey, maxReq, windowMs) {
  const now = Date.now();
  const list = (rateBuckets.get(bucketKey) || []).filter((ts) => now - ts < windowMs);
  if (list.length >= maxReq) {
    rateBuckets.set(bucketKey, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(bucketKey, list);
  return true;
}

async function getClientIpHash(request, env) {
  const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || '0.0.0.0';
  return sha256Hex(`ip|${env.JWT_SIGNING_KEY || 'salt'}|${ip}`).then((h) => h.slice(0, 24));
}

async function auditEvent(env, request, eventCode, severity, deviceId, detailsObj) {
  try {
    const ipHash = await getClientIpHash(request, env);
    const cfCountry = (request.cf && request.cf.country) || 'XX';
    const now = Date.now();
    await env.DB.prepare(
      'INSERT INTO rc_security_audit_log (event_code, severity, ip_hash, cf_country, device_id, details_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(
      String(eventCode),
      String(severity),
      ipHash,
      String(cfCountry),
      String(deviceId || ''),
      JSON.stringify(detailsObj || {}),
      now
    ).run();

    if ((severity === 'HIGH' || severity === 'CRITICAL') && env.TELEGRAM_ALERT_BOT_TOKEN && env.TELEGRAM_ALERT_CHAT_ID) {
      const msg = `[RESTU COMPASS SECURITY ${severity}] ${eventCode}\ncountry=${cfCountry} ip=${ipHash.slice(0, 8)}`;
      await fetch(`https://api.telegram.org/bot${env.TELEGRAM_ALERT_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: env.TELEGRAM_ALERT_CHAT_ID, text: msg })
      }).catch(() => {});
    }
  } catch (_) {}
}

async function readStrictJson(request, schema) {
  const cl = Number(request.headers.get('content-length') || 0);
  if (cl > MAX_BODY_BYTES) {
    const err = new Error('Payload melebihi batas maksimal 2 MB.');
    err.status = 413;
    throw err;
  }
  const text = await request.text();
  if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
    const err = new Error('Payload melebihi batas maksimal 2 MB.');
    err.status = 413;
    throw err;
  }
  let parsed;
  try {
    parsed = text ? JSON.parse(text) : {};
  } catch (_) {
    const err = new Error('Body JSON tidak valid.');
    err.status = 400;
    throw err;
  }
  const res = schema.safeParse(parsed);
  if (!res.success) {
    const err = new Error('Validasi skema payload ditolak: ' + res.error.issues.map((i) => i.path.join('.') || 'body').join(', '));
    err.status = 400;
    throw err;
  }
  return res.data;
}

async function ensureOwnerAndWorkspace(env, wsId) {
  const now = Date.now();
  await env.DB.prepare(
    'INSERT OR IGNORE INTO owner_auth (owner_id, token_version, updated_at) VALUES (?, 1, ?)'
  ).bind('owner', now).run();
  await env.DB.prepare(
    'INSERT OR IGNORE INTO workspaces (id, owner_id, encryption_enabled, key_version, latest_cursor, created_at, updated_at) VALUES (?, ?, 1, 1, 0, ?, ?)'
  ).bind(wsId, 'owner', now, now).run();
}

async function requireAuthJwt(request, env, originAllowed) {
  const authHdr = request.headers.get('Authorization') || '';
  if (!authHdr.startsWith('Bearer ')) {
    return { errorResp: jsonResp({ ok: false, error: 'Authorization Bearer JWT required' }, 401, originAllowed) };
  }
  const token = authHdr.slice(7).trim();
  const claims = await verifyJwt(token, env.JWT_SIGNING_KEY || '');
  if (!claims || claims.sub !== 'owner') {
    return { errorResp: jsonResp({ ok: false, error: 'Invalid or expired access token' }, 401, originAllowed) };
  }
  const ownerRow = await env.DB.prepare(
    'SELECT token_version FROM owner_auth WHERE owner_id = ?'
  ).bind('owner').first();
  if (ownerRow && Number(ownerRow.token_version) !== Number(claims.tv)) {
    return { errorResp: jsonResp({ ok: false, error: 'Session revoked across devices' }, 401, originAllowed) };
  }
  return { claims, ownerRow };
}

async function verifyTurnstileIfConfigured(env, token, request) {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const form = new URLSearchParams({
    secret: env.TURNSTILE_SECRET_KEY,
    response: token,
    remoteip: ip
  });
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form
  });
  const j = await r.json().catch(() => ({ success: false }));
  return Boolean(j && j.success);
}

async function issueAuthBundle(env, authMethod, deviceId, wsId, originAllowed, request) {
  const nowSec = Math.floor(Date.now() / 1000);
  const nowMs = Date.now();
  await ensureOwnerAndWorkspace(env, wsId);
  const ownerRow = await env.DB.prepare('SELECT token_version FROM owner_auth WHERE owner_id = ?').bind('owner').first();
  const tv = (ownerRow && Number(ownerRow.token_version)) || 1;

  const accessToken = await signJwt({
    sub: 'owner',
    ws: wsId,
    tv,
    am: authMethod,
    did: deviceId,
    iat: nowSec,
    exp: nowSec + JWT_TTL_SEC
  }, env.JWT_SIGNING_KEY);

  const rawRefresh = randomB64u(32);
  const refHash = await sha256Hex(rawRefresh);
  const familyId = randomB64u(16);
  await env.DB.prepare(
    'INSERT INTO refresh_tokens (token_hash, family_id, owner_id, device_id, token_version, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(refHash, familyId, 'owner', deviceId, tv, nowMs + REFRESH_TTL_SEC * 1000, nowMs).run();

  await env.DB.prepare(
    'UPDATE owner_auth SET failed_attempts = 0, locked_until = 0, updated_at = ? WHERE owner_id = ?'
  ).bind(nowMs, 'owner').run();

  const cookieVal = `rc_rt=${rawRefresh}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/api/v1/auth; Max-Age=${REFRESH_TTL_SEC}`;
  await auditEvent(env, request, 'AUTH_LOGIN_SUCCESS', 'INFO', deviceId, { method: authMethod });

  return jsonResp({
    ok: true,
    access_token: accessToken,
    expires_in: JWT_TTL_SEC,
    has_refresh_cookie: true,
    workspace_id: wsId,
    subject: 'owner',
    auth_method: authMethod,
    token_version: tv
  }, 200, originAllowed, { 'Set-Cookie': cookieVal });
}

/* --------------------------------------------------------------------------
   4. Main Fetch Handler & Route Dispatcher
   -------------------------------------------------------------------------- */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const allowedSet = getAllowedOrigins(env, origin);
    const originAllowed = origin && allowedSet.has(origin) ? origin : null;

    if (origin && !originAllowed) {
      if (ctx && ctx.waitUntil) ctx.waitUntil(auditEvent(env, request, 'CORS_ORIGIN_BLOCKED', 'WARN', '', { origin, path: url.pathname }));
      return jsonResp({ ok: false, error: 'CORS Origin Blocked' }, 403, null);
    }

    if (request.method === 'OPTIONS') {
      if (!originAllowed) return jsonResp({ ok: false, error: 'CORS Origin Blocked' }, 403, null);
      return new Response(null, { status: 204, headers: securityHeaders(originAllowed) });
    }

    if (url.searchParams.has('sync_key') || url.searchParams.has('access_token') || url.searchParams.has('token')) {
      return jsonResp({ ok: false, error: 'Query-string credentials strictly forbidden' }, 400, originAllowed);
    }

    if (url.pathname === '/api/v1/health' && request.method === 'GET') {
      return jsonResp({ ok: true, service: 'restu-compass-zero-trust', zero_knowledge: true, now: Date.now() }, 200, originAllowed);
    }

    if (String(env.LOCKDOWN || '') === 'true') {
      return jsonResp({ ok: false, error: 'Service in emergency security lockdown' }, 503, originAllowed);
    }

    const ipHash = await getClientIpHash(request, env);
    const wsDefault = String(env.WORKSPACE_ID || 'ws_restu_hidayat_2026');

    try {
      // Rate Limit Tiers
      if (url.pathname.startsWith('/api/v1/auth/')) {
        if (!checkRateLimit(`auth:${ipHash}`, 10, 60000)) {
          return jsonResp({ ok: false, error: 'Terlalu banyak percobaan autentikasi. Coba lagi nanti.' }, 429, originAllowed);
        }
      } else if (url.pathname.startsWith('/api/v1/pairing/')) {
        if (!checkRateLimit(`pair:${ipHash}`, 5, 5 * 60000)) {
          return jsonResp({ ok: false, error: 'Batas rate-limit pairing terlampaui (maks 5 req/5 menit).' }, 429, originAllowed);
        }
      } else if (url.pathname.startsWith('/api/v1/sync/')) {
        if (!checkRateLimit(`sync:${ipHash}`, 60, 60000)) {
          return jsonResp({ ok: false, error: 'Rate limit sinkronisasi terlampaui.' }, 429, originAllowed);
        }
      }

      /* ---- POST /api/v1/auth/login ---- */
      if (url.pathname === '/api/v1/auth/login' && request.method === 'POST') {
        const body = await readStrictJson(request, LoginSchema);
        await ensureOwnerAndWorkspace(env, wsDefault);
        const ownerRow = await env.DB.prepare('SELECT failed_attempts, locked_until FROM owner_auth WHERE owner_id = ?').bind('owner').first();
        const nowMs = Date.now();
        if (ownerRow && Number(ownerRow.locked_until) > nowMs) {
          await auditEvent(env, request, 'AUTH_LOGIN_FAILED', 'CRITICAL', body.device_id, { reason: 'account_locked' });
          return jsonResp({ ok: false, error: 'Akun terkunci sementara karena terlalu banyak kegagalan login.', require_turnstile: true }, 429, originAllowed);
        }

        const turnstileOk = await verifyTurnstileIfConfigured(env, body.turnstile_token, request);
        const emailDigest = await sha256Hex(body.email.trim().toLowerCase());
        const emailMatch = timingSafeEqualStr(emailDigest, String(env.RC_OWNER_EMAIL_HASH || ''));
        const passOk = emailMatch && await verifyServerPassword(body.password, env.RC_OWNER_PASSWORD_HASH);
        const totpOk = passOk && await verifyTotpCode(env.RC_TOTP_SECRET, body.totp_code);

        if (!turnstileOk || !emailMatch || !passOk || !totpOk) {
          const fails = ((ownerRow && Number(ownerRow.failed_attempts)) || 0) + 1;
          const lockUntil = fails >= 5 ? (nowMs + 15 * 60000) : 0;
          await env.DB.prepare('UPDATE owner_auth SET failed_attempts = ?, locked_until = ?, updated_at = ? WHERE owner_id = ?').bind(fails, lockUntil, nowMs, 'owner').run();
          await auditEvent(env, request, 'AUTH_LOGIN_FAILED', fails >= 5 ? 'CRITICAL' : 'WARN', body.device_id, { attempt_count: fails });
          const status = fails >= 5 ? 429 : 401;
          return jsonResp({ ok: false, error: fails >= 5 ? 'Batas percobaan salah tercapai. Terkunci 15 menit.' : 'Kredensial atau kode MFA TOTP salah.', require_turnstile: fails >= 3 }, status, originAllowed);
        }

        await env.DB.prepare(
          'INSERT INTO devices (device_id, workspace_id, owner_id, device_label, device_type, last_seen_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(device_id) DO UPDATE SET device_label = excluded.device_label, last_seen_at = excluded.last_seen_at, is_revoked = 0'
        ).bind(body.device_id, wsDefault, 'owner', body.device_name, body.device_type, nowMs, nowMs).run();

        return await issueAuthBundle(env, 'password_totp', body.device_id, wsDefault, originAllowed, request);
      }

      /* ---- POST /api/v1/auth/webauthn/login-options ---- */
      if (url.pathname === '/api/v1/auth/webauthn/login-options' && request.method === 'POST') {
        await readStrictJson(request, WebAuthnOptsSchema);
        const chId = randomB64u(16);
        const challenge = randomB64u(32);
        const exp = Date.now() + 120000;
        await env.DB.prepare('INSERT INTO auth_challenges (challenge_id, purpose, challenge, expires_at) VALUES (?, ?, ?, ?)').bind(chId, 'login', challenge, exp).run();
        const creds = await env.DB.prepare('SELECT credential_id, transports_json FROM webauthn_credentials WHERE owner_id = ?').bind('owner').all();
        return jsonResp({
          ok: true,
          challenge_id: chId,
          publicKey: {
            challenge,
            timeout: 60000,
            rpId: String(env.RP_ID || 'rstuhdt.github.io'),
            userVerification: 'required',
            allowCredentials: (creds.results || []).map((c) => ({
              type: 'public-key',
              id: c.credential_id,
              transports: JSON.parse(c.transports_json || '["internal"]')
            }))
          }
        }, 200, originAllowed);
      }

      /* ---- POST /api/v1/auth/webauthn/login-verify ---- */
      if (url.pathname === '/api/v1/auth/webauthn/login-verify' && request.method === 'POST') {
        const body = await readStrictJson(request, WebAuthnLoginVerifySchema);
        const nowMs = Date.now();
        const chRow = await env.DB.prepare('SELECT * FROM auth_challenges WHERE challenge_id = ? AND purpose = ?').bind(body.challenge_id, 'login').first();
        if (!chRow || chRow.used_at || Number(chRow.expires_at) < nowMs) {
          return jsonResp({ ok: false, error: 'WebAuthn challenge kedaluwarsa atau telah terpakai.' }, 401, originAllowed);
        }
        await env.DB.prepare('UPDATE auth_challenges SET used_at = ? WHERE challenge_id = ?').bind(nowMs, body.challenge_id).run();

        const credRow = await env.DB.prepare('SELECT * FROM webauthn_credentials WHERE credential_id = ? AND owner_id = ?').bind(body.credential_id, 'owner').first();
        if (!credRow) {
          await auditEvent(env, request, 'AUTH_LOGIN_FAILED', 'WARN', body.device_id, { reason: 'unknown_passkey' });
          return jsonResp({ ok: false, error: 'Passkey tidak terdaftar.' }, 401, originAllowed);
        }

        const cDataBytes = b64uDecode(body.clientDataJSON);
        const cData = JSON.parse(td.decode(cDataBytes));
        if (cData.type !== 'webauthn.get' || !timingSafeEqualStr(cData.challenge, chRow.challenge) || !allowedSet.has(cData.origin)) {
          return jsonResp({ ok: false, error: 'WebAuthn clientDataJSON mismatch.' }, 401, originAllowed);
        }

        const authData = b64uDecode(body.authenticatorData);
        if (authData.length < 37) return jsonResp({ ok: false, error: 'Invalid authenticatorData' }, 400, originAllowed);
        const rpHashExpected = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(String(env.RP_ID || 'rstuhdt.github.io'))));
        for (let i = 0; i < 32; i++) {
          if (authData[i] !== rpHashExpected[i]) {
            return jsonResp({ ok: false, error: 'WebAuthn RP ID hash mismatch' }, 401, originAllowed);
          }
        }
        if ((authData[32] & 0x01) === 0) {
          return jsonResp({ ok: false, error: 'WebAuthn user presence required' }, 401, originAllowed);
        }

        const cHash = new Uint8Array(await crypto.subtle.digest('SHA-256', cDataBytes));
        const signedPayload = new Uint8Array(authData.length + cHash.length);
        signedPayload.set(authData, 0);
        signedPayload.set(cHash, authData.length);

        const pubKey = await crypto.subtle.importKey('spki', b64uDecode(credRow.public_key_spki), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        const sigRaw = derSigToP1363(b64uDecode(body.signature));
        const validSig = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pubKey, sigRaw, signedPayload);
        if (!validSig) {
          await auditEvent(env, request, 'AUTH_LOGIN_FAILED', 'HIGH', body.device_id, { reason: 'passkey_sig_invalid' });
          return jsonResp({ ok: false, error: 'Tanda tangan Passkey tidak valid.' }, 401, originAllowed);
        }

        await env.DB.prepare('UPDATE webauthn_credentials SET last_used_at = ? WHERE credential_id = ?').bind(nowMs, body.credential_id).run();
        return await issueAuthBundle(env, 'webauthn_passkey', body.device_id, wsDefault, originAllowed, request);
      }

      /* ---- POST /api/v1/auth/refresh (Rotation + Reuse Detection) ---- */
      if (url.pathname === '/api/v1/auth/refresh' && request.method === 'POST') {
        const cookieHdr = request.headers.get('Cookie') || '';
        const m = cookieHdr.match(/(?:^|;\s*)rc_rt=([^;]+)/);
        if (!m) return jsonResp({ ok: false, error: 'Refresh cookie missing' }, 401, originAllowed);
        const refHash = await sha256Hex(decodeURIComponent(m[1]));
        const tokRow = await env.DB.prepare('SELECT * FROM refresh_tokens WHERE token_hash = ?').bind(refHash).first();
        const nowMs = Date.now();
        if (!tokRow) return jsonResp({ ok: false, error: 'Invalid refresh session' }, 401, originAllowed);
        if (tokRow.revoked_at || Number(tokRow.expires_at) < nowMs) {
          await env.DB.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE family_id = ?').bind(nowMs, tokRow.family_id).run();
          await env.DB.prepare('UPDATE owner_auth SET token_version = token_version + 1, updated_at = ? WHERE owner_id = ?').bind(nowMs, 'owner').run();
          await auditEvent(env, request, 'AUTH_TOKEN_REUSE', 'CRITICAL', tokRow.device_id, { family_id: tokRow.family_id, action: 'REVOKE_ALL' });
          return jsonResp({ ok: false, error: 'Refresh token reuse detected. All sessions revoked.' }, 401, originAllowed);
        }
        await env.DB.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ?').bind(nowMs, refHash).run();
        return await issueAuthBundle(env, 'refresh_rotated', tokRow.device_id, wsDefault, originAllowed, request);
      }

      /* ---- POST /api/v1/pairing/claim (Public Ephemeral Claim, Single-Use, TTL 120s) ---- */
      if (url.pathname === '/api/v1/pairing/claim' && request.method === 'POST') {
        const body = await readStrictJson(request, PairingClaimSchema);
        const nowMs = Date.now();
        const pRow = await env.DB.prepare('SELECT * FROM pairing_sessions WHERE pairing_id = ?').bind(body.pairing_id).first();
        if (!pRow) return jsonResp({ ok: false, error: 'Pairing session not found' }, 401, originAllowed);
        if (Number(pRow.expires_at) < nowMs) {
          return jsonResp({ ok: false, error: 'QR Pairing telah kedaluwarsa (TTL 120 detik).' }, 410, originAllowed);
        }
        if (pRow.used_at || pRow.responder_pub_jwk) {
          return jsonResp({ ok: false, error: 'QR Pairing single-use sudah terpakai.' }, 410, originAllowed);
        }
        await env.DB.prepare(
          'UPDATE pairing_sessions SET responder_pub_jwk = ?, used_at = ? WHERE pairing_id = ?'
        ).bind(JSON.stringify(body.responder_pub_jwk), nowMs, body.pairing_id).run();
        await auditEvent(env, request, 'PAIRING_CLAIM', 'HIGH', body.device_id, { pairing_id: body.pairing_id });
        return jsonResp({ ok: true, status: 'awaiting_sas_confirmation', expires_at: Number(pRow.expires_at) }, 200, originAllowed);
      }

      /* ======================================================================
         AUTHENTICATED ROUTES (Require Valid In-Memory Bearer JWT)
         ====================================================================== */
      const authCheck = await requireAuthJwt(request, env, originAllowed);
      if (authCheck.errorResp) return authCheck.errorResp;
      const { claims } = authCheck;
      const nowMs = Date.now();

      /* ---- POST /api/v1/auth/step-up ---- */
      if (url.pathname === '/api/v1/auth/step-up' && request.method === 'POST') {
        const body = await readStrictJson(request, StepUpSchema);
        if (!(await verifyTotpCode(env.RC_TOTP_SECRET, body.totp_code))) {
          return jsonResp({ ok: false, error: 'Kode MFA TOTP Step-Up salah.' }, 401, originAllowed);
        }
        const stToken = await signJwt({ sub: 'owner', step_up: true, exp: Math.floor(nowMs / 1000) + 120 }, env.JWT_SIGNING_KEY);
        return jsonResp({ ok: true, step_up_token: stToken, expires_in: 120 }, 200, originAllowed);
      }

      /* ---- POST /api/v1/auth/webauthn/register-options ---- */
      if (url.pathname === '/api/v1/auth/webauthn/register-options' && request.method === 'POST') {
        await readStrictJson(request, WebAuthnOptsSchema);
        const chId = randomB64u(16);
        const challenge = randomB64u(32);
        await env.DB.prepare('INSERT INTO auth_challenges (challenge_id, purpose, challenge, expires_at) VALUES (?, ?, ?, ?)').bind(chId, 'register', challenge, nowMs + 120000).run();
        return jsonResp({
          ok: true,
          challenge_id: chId,
          publicKey: {
            challenge,
            timeout: 60000,
            rp: { name: 'RESTU COMPASS', id: String(env.RP_ID || 'rstuhdt.github.io') },
            user: { id: b64uEncode(te.encode('owner-ws-01')), name: 'owner@restucompass.local', displayName: 'Pemilik Vault' },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
            authenticatorSelection: { userVerification: 'required', residentKey: 'preferred' }
          }
        }, 200, originAllowed);
      }

      /* ---- POST /api/v1/auth/webauthn/register-verify ---- */
      if (url.pathname === '/api/v1/auth/webauthn/register-verify' && request.method === 'POST') {
        const body = await readStrictJson(request, WebAuthnRegVerifySchema);
        const chRow = await env.DB.prepare('SELECT * FROM auth_challenges WHERE challenge_id = ? AND purpose = ?').bind(body.challenge_id, 'register').first();
        if (!chRow || chRow.used_at || Number(chRow.expires_at) < nowMs) {
          return jsonResp({ ok: false, error: 'Challenge registrasi Passkey kedaluwarsa.' }, 401, originAllowed);
        }
        await env.DB.prepare('UPDATE auth_challenges SET used_at = ? WHERE challenge_id = ?').bind(nowMs, body.challenge_id).run();
        await env.DB.prepare(
          'INSERT OR REPLACE INTO webauthn_credentials (credential_id, owner_id, public_key_spki, alg, sign_count, transports_json, device_label, created_at, last_used_at) VALUES (?, ?, ?, ?, 0, ?, ?, ?, ?)'
        ).bind(body.credential_id, 'owner', body.publicKeySpki, body.alg, '["internal"]', body.label, nowMs, nowMs).run();
        await auditEvent(env, request, 'WEBAUTHN_REGISTERED', 'HIGH', claims.did || '', { label: body.label });
        return jsonResp({ ok: true, credential_id: body.credential_id }, 200, originAllowed);
      }

      /* ---- POST /api/v1/auth/logout-all ---- */
      if (url.pathname === '/api/v1/auth/logout-all' && request.method === 'POST') {
        await env.DB.prepare('UPDATE owner_auth SET token_version = token_version + 1, updated_at = ? WHERE owner_id = ?').bind(nowMs, 'owner').run();
        await env.DB.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE owner_id = ?').bind(nowMs, 'owner').run();
        await auditEvent(env, request, 'AUTH_LOGOUT_ALL', 'HIGH', claims.did || '', {});
        return jsonResp({ ok: true, revoked_all: true }, 200, originAllowed, {
          'Set-Cookie': 'rc_rt=; HttpOnly; Secure; SameSite=None; Partitioned; Path=/api/v1/auth; Max-Age=0'
        });
      }

      /* ---- POST /api/v1/account/erase ---- */
      if (url.pathname === '/api/v1/account/erase' && request.method === 'POST') {
        await readStrictJson(request, EraseSchema);
        await env.DB.batch([
          env.DB.prepare('DELETE FROM encrypted_records WHERE owner_id = ?').bind('owner'),
          env.DB.prepare('DELETE FROM sync_changelog WHERE owner_id = ?').bind('owner'),
          env.DB.prepare('DELETE FROM devices WHERE owner_id = ?').bind('owner'),
          env.DB.prepare('DELETE FROM pairing_sessions WHERE owner_id = ?').bind('owner'),
          env.DB.prepare('DELETE FROM refresh_tokens WHERE owner_id = ?').bind('owner'),
          env.DB.prepare('UPDATE owner_auth SET token_version = token_version + 1, updated_at = ? WHERE owner_id = ?').bind(nowMs, 'owner')
        ]);
        await auditEvent(env, request, 'ACCOUNT_ERASED_UUPDP', 'CRITICAL', claims.did || '', {});
        return jsonResp({ ok: true, erased: true }, 200, originAllowed);
      }

      /* ---- POST /api/v1/sync/push (Strict Full-Record Ciphertext Only) ---- */
      if (url.pathname === '/api/v1/sync/push' && request.method === 'POST') {
        const body = await readStrictJson(request, SyncPushSchema);
        if (Math.abs(nowMs - body.client_time_ms) > REPLAY_WINDOW_MS) {
          return jsonResp({ ok: false, error: 'Timestamp permintaan di luar jendela anti-replay (+/- 5 menit).' }, 400, originAllowed);
        }
        await ensureOwnerAndWorkspace(env, body.workspace_id);

        let deleteCount = 0;
        for (const m of body.mutations) {
          if (m.op === 'DELETE') deleteCount++;
          else if (!m.encrypted_payload || !m.encrypted_payload.startsWith('enc:v2:')) {
            return jsonResp({ ok: false, error: 'Data plaintext ditolak! Wajib enkripsi AES-256-GCM (enc:v2).' }, 400, originAllowed);
          }
        }

        const deleteLimit = Number(env.BULK_DELETE_LIMIT || 50);
        if (deleteCount > deleteLimit) {
          await auditEvent(env, request, 'SYNC_ANOMALY_BURST', 'HIGH', body.device_id, { op_count: deleteCount });
          return jsonResp({ ok: false, error: `Anomali: bulk delete (${deleteCount}) melebihi batas aman ${deleteLimit}.` }, 409, originAllowed);
        }

        const accepted = [];
        const conflicts = [];
        let rotatedKey = false;
        const stmts = [
          env.DB.prepare(
            'INSERT INTO devices (device_id, workspace_id, owner_id, device_label, device_type, last_seen_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(device_id) DO UPDATE SET device_label = excluded.device_label, last_seen_at = excluded.last_seen_at'
          ).bind(body.device_id, body.workspace_id, 'owner', body.device_name, body.device_type, nowMs, nowMs)
        ];

        for (const m of body.mutations) {
          const existing = await env.DB.prepare(
            'SELECT key_version, updated_at, encrypted_payload FROM encrypted_records WHERE workspace_id = ? AND owner_id = ? AND table_name = ? AND record_pk = ?'
          ).bind(body.workspace_id, 'owner', m.table, m.pk).first();

          if (existing && Number(existing.updated_at) > m.updated_at) {
            conflicts.push({ mutation_id: m.mutation_id, reason: 'stale_timestamp', table: m.table, pk: m.pk, server_record: existing });
            continue;
          }
          if (existing && m.key_version > Number(existing.key_version)) rotatedKey = true;

          const delAt = m.op === 'DELETE' ? (m.deleted_at || nowMs) : null;
          stmts.push(
            env.DB.prepare(
              'INSERT INTO encrypted_records (workspace_id, owner_id, table_name, record_pk, encrypted_payload, key_version, updated_at, updated_by_device, version, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?) ON CONFLICT(workspace_id, table_name, record_pk) DO UPDATE SET encrypted_payload = excluded.encrypted_payload, key_version = excluded.key_version, updated_at = excluded.updated_at, updated_by_device = excluded.updated_by_device, version = encrypted_records.version + 1, deleted_at = excluded.deleted_at'
            ).bind(body.workspace_id, 'owner', m.table, m.pk, m.encrypted_payload || '', m.key_version, m.updated_at, body.device_id, delAt)
          );
          stmts.push(
            env.DB.prepare(
              'INSERT INTO sync_changelog (workspace_id, owner_id, table_name, record_pk, op_type, encrypted_payload, key_version, device_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            ).bind(body.workspace_id, 'owner', m.table, m.pk, m.op, m.encrypted_payload || '', m.key_version, body.device_id, nowMs)
          );
          accepted.push(m.mutation_id);
        }

        if (stmts.length > 0) await env.DB.batch(stmts);
        if (rotatedKey) await auditEvent(env, request, 'VAULT_KEY_ROTATED', 'HIGH', body.device_id, {});

        const curRow = await env.DB.prepare('SELECT MAX(cursor_id) AS max_c FROM sync_changelog WHERE workspace_id = ? AND owner_id = ?').bind(body.workspace_id, 'owner').first();
        return jsonResp({
          ok: true,
          accepted,
          conflicts,
          new_cursor: (curRow && Number(curRow.max_c)) || 0,
          server_time_ms: nowMs
        }, 200, originAllowed);
      }

      /* ---- POST /api/v1/sync/pull ---- */
      if (url.pathname === '/api/v1/sync/pull' && request.method === 'POST') {
        const body = await readStrictJson(request, SyncPullSchema);
        const rows = await env.DB.prepare(
          'SELECT cursor_id, table_name AS "table", record_pk AS pk, op_type AS op, encrypted_payload, key_version, device_id, created_at FROM sync_changelog WHERE workspace_id = ? AND owner_id = ? AND cursor_id > ? ORDER BY cursor_id ASC LIMIT ?'
        ).bind(body.workspace_id, 'owner', body.since_cursor, body.limit).all();
        const curRow = await env.DB.prepare('SELECT MAX(cursor_id) AS max_c FROM sync_changelog WHERE workspace_id = ? AND owner_id = ?').bind(body.workspace_id, 'owner').first();
        return jsonResp({
          ok: true,
          deltas: rows.results || [],
          latest_cursor: (curRow && Number(curRow.max_c)) || body.since_cursor,
          server_time_ms: nowMs
        }, 200, originAllowed);
      }

      /* ---- POST /api/v1/pairing/init (TTL 120s, Single-Use) ---- */
      if (url.pathname === '/api/v1/pairing/init' && request.method === 'POST') {
        const body = await readStrictJson(request, PairingInitSchema);
        const pid = randomB64u(24);
        const expAt = nowMs + PAIRING_TTL_MS;
        await ensureOwnerAndWorkspace(env, claims.ws || wsDefault);
        await env.DB.prepare(
          'INSERT INTO pairing_sessions (pairing_id, workspace_id, owner_id, initiator_pub_jwk, single_use, expires_at, created_at) VALUES (?, ?, ?, ?, 1, ?, ?)'
        ).bind(pid, claims.ws || wsDefault, 'owner', JSON.stringify(body.ephemeral_pub_jwk), expAt, nowMs).run();
        await auditEvent(env, request, 'PAIRING_INIT', 'HIGH', body.device_id, { pairing_id: pid });
        return jsonResp({ ok: true, pairing_id: pid, expires_at: expAt }, 200, originAllowed);
      }

      /* ---- POST /api/v1/pairing/status ---- */
      if (url.pathname === '/api/v1/pairing/status' && request.method === 'POST') {
        const body = await readStrictJson(request, PairingStatusSchema);
        const pRow = await env.DB.prepare('SELECT * FROM pairing_sessions WHERE pairing_id = ? AND owner_id = ?').bind(body.pairing_id, 'owner').first();
        if (!pRow) return jsonResp({ ok: false, error: 'Pairing not found' }, 404, originAllowed);
        return jsonResp({
          ok: true,
          pairing_id: pRow.pairing_id,
          expired: Number(pRow.expires_at) < nowMs,
          sas_confirmed: Boolean(pRow.sas_confirmed),
          responder_pub_jwk: pRow.responder_pub_jwk ? JSON.parse(pRow.responder_pub_jwk) : null
        }, 200, originAllowed);
      }

      /* ---- POST /api/v1/pairing/confirm ---- */
      if (url.pathname === '/api/v1/pairing/confirm' && request.method === 'POST') {
        const body = await readStrictJson(request, PairingConfirmSchema);
        const pRow = await env.DB.prepare('SELECT * FROM pairing_sessions WHERE pairing_id = ? AND owner_id = ?').bind(body.pairing_id, 'owner').first();
        if (!pRow || Number(pRow.expires_at) < nowMs) {
          return jsonResp({ ok: false, error: 'Sesi pairing sudah kedaluwarsa.' }, 410, originAllowed);
        }
        await env.DB.prepare('UPDATE pairing_sessions SET sas_confirmed = ?, sas_code = ?, used_at = COALESCE(used_at, ?) WHERE pairing_id = ?').bind(body.approved ? 1 : 0, body.sas_code, nowMs, body.pairing_id).run();
        await auditEvent(env, request, 'PAIRING_COMPLETE', 'HIGH', claims.did || '', { pairing_id: body.pairing_id, sas_verified: body.sas_verified });
        return jsonResp({ ok: true, confirmed: body.approved }, 200, originAllowed);
      }

      /* ---- POST /api/v1/devices & /api/v1/devices/revoke ---- */
      if (url.pathname === '/api/v1/devices' && request.method === 'POST') {
        const rows = await env.DB.prepare(
          'SELECT device_id, device_label AS device_name, device_type, last_seen_at, is_revoked FROM devices WHERE owner_id = ? ORDER BY last_seen_at DESC'
        ).bind('owner').all();
        return jsonResp({ ok: true, devices: rows.results || [] }, 200, originAllowed);
      }

      if (url.pathname === '/api/v1/devices/revoke' && request.method === 'POST') {
        const body = await readStrictJson(request, DeviceRevokeSchema);
        await env.DB.prepare('UPDATE devices SET is_revoked = 1 WHERE device_id = ? AND owner_id = ?').bind(body.device_id, 'owner').run();
        await env.DB.prepare('UPDATE refresh_tokens SET revoked_at = ? WHERE device_id = ? AND owner_id = ?').bind(nowMs, body.device_id, 'owner').run();
        return jsonResp({ ok: true, revoked_device_id: body.device_id }, 200, originAllowed);
      }

      return jsonResp({ ok: false, error: 'Route not found' }, 404, originAllowed);
    } catch (err) {
      const st = err && err.status ? err.status : 500;
      return jsonResp({ ok: false, error: (err && err.message) || 'Internal security error' }, st, originAllowed);
    }
  }
};
