#!/usr/bin/env node
/**
 * RESTU COMPASS - Offline Local Seed Encryption & Cloudflare D1 Seeder
 * Reads .local_vault_seed/private_seed.json (excluded from git),
 * encrypts using Argon2id (RFC 9106 m=64MiB t=3 p=1) + AES-256-GCM + AAD
 * matching browser window.RC_CRYPTO_VAULT envelope ("enc:v2:v1:..."),
 * and emits worker/seed_encrypted.sql (or pushes to live Worker API).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { argon2id } from '@noble/hashes/argon2';

function parseArgs(argv) {
  const out = {};
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      out[k] = v;
    }
  }
  return out;
}

function sqlEsc(str) {
  return "'" + String(str).replace(/'/g, "''") + "'";
}

function b64(u8) {
  return Buffer.from(u8).toString('base64');
}

async function main() {
  const args = parseArgs(process.argv);
  const passphrase = args.passphrase || process.env.RC_VAULT_PASSPHRASE || '';
  if (passphrase.length < 16) {
    console.error('Error: Provide --passphrase (min 16 characters) or set RC_VAULT_PASSPHRASE.');
    process.exit(1);
  }

  const seedPath = path.resolve(args.seed || '.local_vault_seed/private_seed.json');
  if (!fs.existsSync(seedPath)) {
    console.error('Error: Seed file not found at ' + seedPath);
    process.exit(1);
  }

  const rawSeed = JSON.parse(fs.readFileSync(seedPath, 'utf8'));
  const workspaceId = args.workspace || 'ws_restu_hidayat_2026';
  const keyVersion = 1;

  const salt = crypto.randomBytes(32);
  const kek = argon2id(Buffer.from(passphrase, 'utf8'), salt, {
    m: 65536,
    t: 3,
    p: 1,
    dkLen: 32
  });

  const dek = crypto.randomBytes(32);
  const wrapIv = crypto.randomBytes(12);
  const wrapCipher = crypto.createCipheriv('aes-256-gcm', kek, wrapIv);
  wrapCipher.setAAD(Buffer.from(`dek-wrap|v${keyVersion}`, 'utf8'));
  const wrappedCt = Buffer.concat([wrapCipher.update(dek), wrapCipher.final(), wrapCipher.getAuthTag()]);

  function encryptRecord(table, pk, obj) {
    const iv = crypto.randomBytes(12);
    const aad = Buffer.from(`${workspaceId}|${table}|${pk}|${keyVersion}`, 'utf8');
    const cipher = crypto.createCipheriv('aes-256-gcm', dek, iv);
    cipher.setAAD(aad);
    const pt = Buffer.from(JSON.stringify(obj), 'utf8');
    const ct = Buffer.concat([cipher.update(pt), cipher.final(), cipher.getAuthTag()]);
    const packet = {
      v: 2,
      kv: keyVersion,
      alg: 'AES-256-GCM',
      iv: b64(iv),
      ct: b64(ct)
    };
    return `enc:v2:v${keyVersion}:` + Buffer.from(JSON.stringify(packet), 'utf8').toString('base64');
  }

  const verifier = encryptRecord('vault_meta', 'verifier_v1', {
    check: 'RESTU_COMPASS_VAULT_OK',
    createdAt: Date.now()
  });

  const records = [
    {
      table: 'private_seed',
      pk: 'profile_vault',
      payload: rawSeed.profile || {}
    },
    {
      table: 'private_seed',
      pk: 'avatar_vault',
      payload: { dataUri: rawSeed.avatarDataUri || '' }
    },
    {
      table: 'private_seed',
      pk: 'calendar_seed',
      payload: Array.isArray(rawSeed.calendarEvents) ? rawSeed.calendarEvents : []
    }
  ];

  const nowMs = Date.now();
  const outSqlPath = path.resolve(args['out-sql'] || 'worker/seed_encrypted.sql');
  const stmts = [
    '-- Auto-generated Zero-Knowledge Encrypted Seed (Do NOT commit to Git)',
    `INSERT OR IGNORE INTO workspaces (id, owner_id, encryption_enabled, encryption_salt, key_version, latest_cursor, created_at, updated_at) VALUES (${sqlEsc(workspaceId)}, 'owner', 1, ${sqlEsc(b64(salt))}, ${keyVersion}, 0, ${nowMs}, ${nowMs});`
  ];

  const headerObj = {
    version: 2,
    active_version: keyVersion,
    kdf: 'argon2id',
    salt_b64: b64(salt),
    wrapped_dek_b64: b64(wrappedCt),
    wrap_iv_b64: b64(wrapIv),
    verifier: verifier,
    created_at: nowMs
  };
  const encryptedHeader = encryptRecord('vault_meta', 'vault_header', headerObj);
  stmts.push(
    `INSERT OR REPLACE INTO encrypted_records (workspace_id, owner_id, table_name, record_pk, encrypted_payload, key_version, updated_at, updated_by_device, version, deleted_at) VALUES (${sqlEsc(workspaceId)}, 'owner', 'vault_meta', 'vault_header', ${sqlEsc(encryptedHeader)}, ${keyVersion}, ${nowMs}, 'cli_seeder', 1, NULL);`
  );

  for (const r of records) {
    const encPayload = encryptRecord(r.table, r.pk, r.payload);
    stmts.push(
      `INSERT OR REPLACE INTO encrypted_records (workspace_id, owner_id, table_name, record_pk, encrypted_payload, key_version, updated_at, updated_by_device, version, deleted_at) VALUES (${sqlEsc(workspaceId)}, 'owner', ${sqlEsc(r.table)}, ${sqlEsc(r.pk)}, ${sqlEsc(encPayload)}, ${keyVersion}, ${nowMs}, 'cli_seeder', 1, NULL);`
    );
  }

  fs.mkdirSync(path.dirname(outSqlPath), { recursive: true });
  fs.writeFileSync(outSqlPath, stmts.join('\n') + '\n', 'utf8');
  kek.fill(0);
  dek.fill(0);
  console.log(`Encrypted ${records.length} private seed records -> ${outSqlPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
