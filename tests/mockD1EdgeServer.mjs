import crypto from 'node:crypto';
import worker from '../worker/src/worker.js';

export function createMockD1() {
  const tables = {
    owner_auth: new Map(),
    webauthn_credentials: new Map(),
    auth_challenges: new Map(),
    refresh_tokens: new Map(),
    workspaces: new Map(),
    devices: new Map(),
    encrypted_records: new Map(),
    sync_changelog: [],
    pairing_sessions: new Map(),
    rc_security_audit_log: []
  };

  function execStmt(sql, params) {
    const s = sql.replace(/\s+/g, ' ').trim();

    if (s.startsWith('INSERT OR IGNORE INTO owner_auth')) {
      const [owner_id, updated_at] = params;
      if (!tables.owner_auth.has(owner_id)) {
        tables.owner_auth.set(owner_id, { owner_id, token_version: 1, failed_attempts: 0, locked_until: 0, updated_at });
      }
      return { success: true };
    }
    if (s.startsWith('SELECT token_version FROM owner_auth')) {
      const row = tables.owner_auth.get(params[0]) || null;
      return row ? { token_version: row.token_version } : null;
    }
    if (s.startsWith('SELECT failed_attempts, locked_until FROM owner_auth')) {
      const row = tables.owner_auth.get(params[0]) || null;
      return row ? { failed_attempts: row.failed_attempts, locked_until: row.locked_until } : null;
    }
    if (s.startsWith('UPDATE owner_auth SET failed_attempts = 0')) {
      const [updated_at, owner_id] = params;
      const row = tables.owner_auth.get(owner_id);
      if (row) { row.failed_attempts = 0; row.locked_until = 0; row.updated_at = updated_at; }
      return { success: true };
    }
    if (s.startsWith('UPDATE owner_auth SET failed_attempts = ?')) {
      const [fails, locked_until, updated_at, owner_id] = params;
      const row = tables.owner_auth.get(owner_id);
      if (row) { row.failed_attempts = fails; row.locked_until = locked_until; row.updated_at = updated_at; }
      return { success: true };
    }
    if (s.startsWith('UPDATE owner_auth SET token_version = token_version + 1')) {
      const [updated_at, owner_id] = params;
      const row = tables.owner_auth.get(owner_id);
      if (row) { row.token_version += 1; row.updated_at = updated_at; }
      return { success: true };
    }
    if (s.startsWith('INSERT OR IGNORE INTO workspaces')) {
      const [id, owner_id, created_at, updated_at] = params;
      if (!tables.workspaces.has(id)) {
        tables.workspaces.set(id, { id, owner_id, encryption_enabled: 1, key_version: 1, latest_cursor: 0, created_at, updated_at });
      }
      return { success: true };
    }
    if (s.startsWith('INSERT INTO devices')) {
      const [device_id, workspace_id, owner_id, device_label, device_type, last_seen_at, created_at] = params;
      const prev = tables.devices.get(device_id);
      tables.devices.set(device_id, {
        device_id, workspace_id, owner_id, device_label, device_type,
        last_seen_at, is_revoked: 0, created_at: prev ? prev.created_at : created_at
      });
      return { success: true };
    }
    if (s.startsWith('SELECT device_id, device_label AS device_name')) {
      return { results: Array.from(tables.devices.values()).filter((d) => d.owner_id === params[0]) };
    }
    if (s.startsWith('UPDATE devices SET is_revoked = 1')) {
      const [did, owner_id] = params;
      const d = tables.devices.get(did);
      if (d && d.owner_id === owner_id) d.is_revoked = 1;
      return { success: true };
    }
    if (s.startsWith('INSERT INTO refresh_tokens')) {
      const [token_hash, family_id, owner_id, device_id, token_version, expires_at, created_at] = params;
      tables.refresh_tokens.set(token_hash, { token_hash, family_id, owner_id, device_id, token_version, expires_at, revoked_at: null, created_at });
      return { success: true };
    }
    if (s.startsWith('SELECT * FROM refresh_tokens WHERE token_hash = ?')) {
      return tables.refresh_tokens.get(params[0]) || null;
    }
    if (s.startsWith('UPDATE refresh_tokens SET revoked_at = ? WHERE token_hash = ?')) {
      const row = tables.refresh_tokens.get(params[1]);
      if (row) row.revoked_at = params[0];
      return { success: true };
    }
    if (s.startsWith('UPDATE refresh_tokens SET revoked_at = ? WHERE family_id = ?')) {
      for (const r of tables.refresh_tokens.values()) if (r.family_id === params[1]) r.revoked_at = params[0];
      return { success: true };
    }
    if (s.startsWith('UPDATE refresh_tokens SET revoked_at = ? WHERE owner_id = ?')) {
      for (const r of tables.refresh_tokens.values()) if (r.owner_id === params[1]) r.revoked_at = params[0];
      return { success: true };
    }
    if (s.startsWith('UPDATE refresh_tokens SET revoked_at = ? WHERE device_id = ?')) {
      for (const r of tables.refresh_tokens.values()) if (r.device_id === params[1] && r.owner_id === params[2]) r.revoked_at = params[0];
      return { success: true };
    }
    if (s.startsWith('SELECT key_version, updated_at, encrypted_payload FROM encrypted_records')) {
      const [ws, owner, tbl, pk] = params;
      const row = tables.encrypted_records.get(`${ws}::${tbl}::${pk}`);
      return (row && row.owner_id === owner) ? row : null;
    }
    if (s.startsWith('INSERT INTO encrypted_records')) {
      const [workspace_id, owner_id, table_name, record_pk, encrypted_payload, key_version, updated_at, updated_by_device, deleted_at] = params;
      const k = `${workspace_id}::${table_name}::${record_pk}`;
      const prev = tables.encrypted_records.get(k);
      tables.encrypted_records.set(k, {
        workspace_id, owner_id, table_name, record_pk, encrypted_payload,
        key_version, updated_at, updated_by_device, version: prev ? prev.version + 1 : 1, deleted_at
      });
      return { success: true };
    }
    if (s.startsWith('INSERT INTO sync_changelog')) {
      const [workspace_id, owner_id, table_name, record_pk, op_type, encrypted_payload, key_version, device_id, created_at] = params;
      const cursor_id = tables.sync_changelog.length + 1;
      tables.sync_changelog.push({ cursor_id, workspace_id, owner_id, table_name, record_pk, op_type, encrypted_payload, key_version, device_id, created_at });
      return { success: true };
    }
    if (s.startsWith('SELECT MAX(cursor_id) AS max_c FROM sync_changelog')) {
      const [ws, owner] = params;
      let max_c = 0;
      for (const r of tables.sync_changelog) if (r.workspace_id === ws && r.owner_id === owner && r.cursor_id > max_c) max_c = r.cursor_id;
      return { max_c };
    }
    if (s.startsWith('SELECT cursor_id, table_name AS "table"')) {
      const [ws, owner, since, limit] = params;
      const results = tables.sync_changelog
        .filter((r) => r.workspace_id === ws && r.owner_id === owner && r.cursor_id > since)
        .slice(0, limit)
        .map((r) => ({ cursor_id: r.cursor_id, table: r.table_name, pk: r.record_pk, op: r.op_type, encrypted_payload: r.encrypted_payload, key_version: r.key_version, device_id: r.device_id, created_at: r.created_at }));
      return { results };
    }
    if (s.startsWith('INSERT INTO pairing_sessions')) {
      const [pairing_id, workspace_id, owner_id, initiator_pub_jwk, expires_at, created_at] = params;
      tables.pairing_sessions.set(pairing_id, {
        pairing_id, workspace_id, owner_id, initiator_pub_jwk, responder_pub_jwk: '',
        sas_code: '', sas_confirmed: 0, single_use: 1, used_at: null, expires_at, created_at
      });
      return { success: true };
    }
    if (s.startsWith('SELECT * FROM pairing_sessions WHERE pairing_id = ?')) {
      const row = tables.pairing_sessions.get(params[0]) || null;
      if (params[1] && row && row.owner_id !== params[1]) return null;
      return row;
    }
    if (s.startsWith('UPDATE pairing_sessions SET responder_pub_jwk = ?')) {
      const [pub, used_at, pid] = params;
      const row = tables.pairing_sessions.get(pid);
      if (row) { row.responder_pub_jwk = pub; row.used_at = used_at; }
      return { success: true };
    }
    if (s.startsWith('UPDATE pairing_sessions SET sas_confirmed = ?')) {
      const [confirmed, sas_code, nowMs, pid] = params;
      const row = tables.pairing_sessions.get(pid);
      if (row) { row.sas_confirmed = confirmed; row.sas_code = sas_code; if (!row.used_at) row.used_at = nowMs; }
      return { success: true };
    }
    if (s.startsWith('INSERT INTO rc_security_audit_log')) {
      const [event_code, severity, ip_hash, cf_country, device_id, details_json, created_at] = params;
      tables.rc_security_audit_log.push({ log_id: tables.rc_security_audit_log.length + 1, event_code, severity, ip_hash, cf_country, device_id, details_json, created_at });
      return { success: true };
    }
    if (s.startsWith('SELECT credential_id, transports_json FROM webauthn_credentials')) {
      return { results: Array.from(tables.webauthn_credentials.values()).filter((c) => c.owner_id === params[0]) };
    }
    if (s.startsWith('INSERT INTO auth_challenges')) {
      const [challenge_id, purpose, challenge, expires_at] = params;
      tables.auth_challenges.set(challenge_id, { challenge_id, purpose, challenge, expires_at, used_at: null });
      return { success: true };
    }
    if (s.startsWith('DELETE FROM encrypted_records')) { tables.encrypted_records.clear(); return { success: true }; }
    if (s.startsWith('DELETE FROM sync_changelog')) { tables.sync_changelog.length = 0; return { success: true }; }
    if (s.startsWith('DELETE FROM devices')) { tables.devices.clear(); return { success: true }; }
    if (s.startsWith('DELETE FROM pairing_sessions')) { tables.pairing_sessions.clear(); return { success: true }; }
    if (s.startsWith('DELETE FROM refresh_tokens')) { tables.refresh_tokens.clear(); return { success: true }; }
    return { results: [] };
  }

  return {
    tables,
    prepare(sql) {
      return {
        _sql: sql,
        _params: [],
        bind(...args) { this._params = args; return this; },
        async first() { return execStmt(this._sql, this._params); },
        async all() { return execStmt(this._sql, this._params); },
        async run() { return execStmt(this._sql, this._params); }
      };
    },
    async batch(stmts) {
      const out = [];
      for (const st of stmts) out.push(execStmt(st._sql, st._params));
      return out;
    }
  };
}

export async function generateTotp(secretBase32) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = secretBase32.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, value = 0;
  const keyBytes = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = alphabet.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) { keyBytes.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const mac = crypto.createHmac('sha1', Buffer.from(keyBytes)).update(counter).digest();
  const off = mac[mac.length - 1] & 0x0f;
  const bin = ((mac[off] & 0x7f) << 24) | ((mac[off + 1] & 0xff) << 16) | ((mac[off + 2] & 0xff) << 8) | (mac[off + 3] & 0xff);
  return String(bin % 1000000).padStart(6, '0');
}

export async function createWorkerHarness(opts = {}) {
  const db = createMockD1();
  const testEmail = 'test-owner@example.invalid';
  const testPassword = 'TestOwnerPassword!2026';
  const totpSecret = 'JBSWY3DPEHPK3PXP';
  const jwtSigningKey = 'test-signing-key-256-bit-minimum-entropy-value-2026';
  const emailHash = crypto.createHash('sha256').update(testEmail).digest('hex');

  const salt = crypto.randomBytes(16);
  let cur = Buffer.from(testPassword, 'utf8');
  for (let r = 0; r < 6; r++) {
    cur = crypto.pbkdf2Sync(cur, salt, 100000, 32, 'sha256');
  }
  const passSpec = `$rc-pbkdf2-600k$v1$${salt.toString('base64url')}$${cur.toString('base64url')}`;

  const env = {
    DB: db,
    ALLOWED_ORIGINS: opts.allowedOrigins || 'https://rstuhdt.github.io',
    ALLOW_DEV_ORIGIN: opts.allowDevOrigin ? 'true' : 'false',
    RP_ID: 'rstuhdt.github.io',
    BULK_DELETE_LIMIT: '50',
    WORKSPACE_ID: 'ws_restu_hidayat_2026',
    JWT_SIGNING_KEY: jwtSigningKey,
    RC_OWNER_EMAIL_HASH: emailHash,
    RC_OWNER_PASSWORD_HASH: passSpec,
    RC_TOTP_SECRET: totpSecret
  };

  return {
    db,
    env,
    testEmail,
    testPassword,
    totpSecret,
    async callWorker(path, init = {}) {
      const url = path.startsWith('http') ? path : `https://rc-api.local.workers.dev${path}`;
      const req = new Request(url, init);
      return worker.fetch(req, env, { waitUntil() {} });
    }
  };
}
