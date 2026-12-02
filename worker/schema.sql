-- ============================================================================
-- RESTU COMPASS - ZERO-TRUST & ZERO-KNOWLEDGE D1 SCHEMA (v3.0.0)
-- Cloudflare D1 (SQLite Edge) | Strictly Ciphertext Records | Zero Plaintext PII
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. OWNER_AUTH: Single-owner server authentication & Vault key metadata (No PII)
CREATE TABLE IF NOT EXISTS owner_auth (
  owner_id TEXT PRIMARY KEY DEFAULT 'owner',
  token_version INTEGER NOT NULL DEFAULT 1,
  vault_salt TEXT NOT NULL DEFAULT '',
  vault_key_version INTEGER NOT NULL DEFAULT 1,
  wrapped_dek_passphrase TEXT NOT NULL DEFAULT '',
  wrapped_dek_recovery TEXT NOT NULL DEFAULT '',
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);

-- 2. WEBAUTHN_CREDENTIALS: FIDO2 Passkeys bound strictly to rpID = rstuhdt.github.io
CREATE TABLE IF NOT EXISTS webauthn_credentials (
  credential_id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'owner',
  public_key_spki TEXT NOT NULL,
  alg INTEGER NOT NULL DEFAULT -7,
  sign_count INTEGER NOT NULL DEFAULT 0,
  transports_json TEXT NOT NULL DEFAULT '[]',
  device_label TEXT NOT NULL DEFAULT 'Passkey',
  created_at INTEGER NOT NULL,
  last_used_at INTEGER NOT NULL
);

-- 3. AUTH_CHALLENGES: Short-lived single-use challenges (WebAuthn / Step-Up)
CREATE TABLE IF NOT EXISTS auth_challenges (
  challenge_id TEXT PRIMARY KEY,
  purpose TEXT NOT NULL,
  challenge TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);

-- 4. REFRESH_TOKENS: Opaque 256-bit hashes with reuse-detection family revocation
CREATE TABLE IF NOT EXISTS refresh_tokens (
  token_hash TEXT PRIMARY KEY,
  family_id TEXT NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'owner',
  device_id TEXT NOT NULL,
  token_version INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  created_at INTEGER NOT NULL
);

-- 5. WORKSPACES: Encrypted sync workspace header (Zero-PII, no plaintext name/NIM)
CREATE TABLE IF NOT EXISTS workspaces (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'owner',
  encryption_enabled INTEGER NOT NULL DEFAULT 1,
  encryption_salt TEXT NOT NULL DEFAULT '',
  key_version INTEGER NOT NULL DEFAULT 1,
  latest_cursor INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 6. DEVICES: Authenticated client devices (Bearer JWT + device_id binding)
CREATE TABLE IF NOT EXISTS devices (
  device_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'owner',
  device_label TEXT NOT NULL DEFAULT 'Browser',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  last_seen_at INTEGER NOT NULL,
  last_synced_cursor INTEGER NOT NULL DEFAULT 0,
  is_revoked INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

-- 7. ENCRYPTED_RECORDS: Full-Record AES-256-GCM Ciphertext Store (0 Plaintext PII/Data)
CREATE TABLE IF NOT EXISTS encrypted_records (
  workspace_id TEXT NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'owner',
  table_name TEXT NOT NULL,
  record_pk TEXT NOT NULL,
  encrypted_payload TEXT NOT NULL,
  key_version INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL,
  updated_by_device TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  deleted_at INTEGER,
  PRIMARY KEY (workspace_id, table_name, record_pk),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

-- 8. SYNC_CHANGELOG: Append-only encrypted delta feed for multi-device sync
CREATE TABLE IF NOT EXISTS sync_changelog (
  cursor_id INTEGER PRIMARY KEY AUTOINCREMENT,
  workspace_id TEXT NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'owner',
  table_name TEXT NOT NULL,
  record_pk TEXT NOT NULL,
  op_type TEXT NOT NULL DEFAULT 'UPSERT',
  encrypted_payload TEXT NOT NULL,
  key_version INTEGER NOT NULL DEFAULT 1,
  device_id TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

-- 9. PAIRING_SESSIONS: Ephemeral 120s single-use ECDH + 6-digit SAS pairing
CREATE TABLE IF NOT EXISTS pairing_sessions (
  pairing_id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  owner_id TEXT NOT NULL DEFAULT 'owner',
  initiator_pub_jwk TEXT NOT NULL,
  responder_pub_jwk TEXT NOT NULL DEFAULT '',
  sas_code TEXT NOT NULL DEFAULT '',
  sas_confirmed INTEGER NOT NULL DEFAULT 0,
  wrapped_vault_grant TEXT NOT NULL DEFAULT '',
  single_use INTEGER NOT NULL DEFAULT 1,
  used_at INTEGER,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- 10. RC_SECURITY_AUDIT_LOG: Zero-PII structured append-only security audit log
CREATE TABLE IF NOT EXISTS rc_security_audit_log (
  log_id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_code TEXT NOT NULL,
  severity TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  cf_country TEXT NOT NULL DEFAULT 'XX',
  device_id TEXT NOT NULL DEFAULT '',
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_enc_records_ws ON encrypted_records(workspace_id, deleted_at, updated_at);
CREATE INDEX IF NOT EXISTS idx_changelog_ws_cur ON sync_changelog(workspace_id, cursor_id);
CREATE INDEX IF NOT EXISTS idx_audit_time ON rc_security_audit_log(created_at DESC, event_code);
CREATE INDEX IF NOT EXISTS idx_pairing_exp ON pairing_sessions(expires_at);
