import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { createWorkerHarness, generateTotp } from './mockD1EdgeServer.mjs';

const ROOT_DIR = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const API_MOCK_ORIGIN = 'https://rc-api.local.workers.dev';

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

async function setupMockApiRoute(page, harness) {
  await page.route(`${API_MOCK_ORIGIN}/**`, async (route) => {
    const req = route.request();
    const hdrs = await req.allHeaders();
    const body = req.postDataBuffer();
    const resp = await harness.callWorker(req.url(), {
      method: req.method(),
      headers: hdrs,
      body: body && body.length ? body : undefined
    });
    const respBuf = Buffer.from(await resp.arrayBuffer());
    const outHeaders = {};
    resp.headers.forEach((v, k) => {
      outHeaders[k] = v;
    });
    await route.fulfill({
      status: resp.status,
      headers: outHeaders,
      body: respBuf
    });
  });
}

test.describe('RESTU COMPASS Zero-Trust Security Suite (SEC-T01 .. SEC-T10)', () => {
  test('SEC-T01: Client auth bypass blocked & unauthenticated Worker API returns 401', async ({ page }) => {
    const harness = await createWorkerHarness();
    await page.goto('/restu-compass/');

    // Attempt legacy VULN-01 bypass via sessionStorage
    await page.evaluate(() => {
      sessionStorage.setItem('rc_auth_session_v1', 'verified');
    });
    await page.reload();
    await expect(page.locator('#rc-auth-form')).toBeVisible();
    await expect(page.locator('#auth-gate-overlay')).toHaveClass(/is-visible/);

    const lockCheck = await page.evaluate(() => ({
      lockedClass: document.documentElement.classList.contains('rc-auth-locked'),
      shellInert: Boolean(document.getElementById('app-shell')?.hasAttribute('inert')),
      overlayVisible: document.getElementById('auth-gate-overlay')?.classList.contains('is-visible'),
      profileName: (window.RC_DATA && window.RC_DATA.profile && window.RC_DATA.profile.name) || ''
    }));
    expect(lockCheck.lockedClass).toBe(true);
    expect(lockCheck.shellInert).toBe(true);
    expect(lockCheck.overlayVisible).toBe(true);
    expect(lockCheck.profileName).toBe('');

    const apiResp = await harness.callWorker('/api/v1/sync/pull', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', 'Content-Type': 'application/json' },
      body: JSON.stringify({ workspace_id: 'ws_restu_hidayat_2026', since_cursor: 0 })
    });
    expect(apiResp.status).toBe(401);
  });

  test('SEC-T02: Public HTML & built dist/ contain zero PII, password hashes, GAS URLs, or source maps', async ({ page }) => {
    await page.goto('/restu-compass/');
    const html = await page.content();
    const leakRe = new RegExp([
      ['restu', 'hidayatacc'].join(''),
      ['626104', '064221'].join(''),
      ['e3f3', 'bacc'].join(''),
      ['AKfyc', 'by'].join(''),
      ['AUTH_EXPECTED_', 'DIGEST'].join(''),
      ['X-RC-Sync-', 'Key'].join(''),
      ['sync_', 'key='].join('')
    ].join('|'), 'i');
    expect(leakRe.test(html)).toBe(false);

    const distFiles = walkFiles(DIST_DIR);
    expect(distFiles.length).toBeGreaterThan(0);
    for (const file of distFiles) {
      expect(file.endsWith('.map')).toBe(false);
      if (/\.(html|js|css|json|svg)$/i.test(file)) {
        const content = fs.readFileSync(file, 'utf8');
        expect(leakRe.test(content), `Leak found in ${path.relative(ROOT_DIR, file)}`).toBe(false);
      }
    }
  });

  test('SEC-T03: Strict CORS blocks evil origins (403), query sync_key rejected (400), JWT kept strictly in RAM', async ({ page }) => {
    const harness = await createWorkerHarness();

    const evilOpt = await harness.callWorker('/api/v1/sync/pull', {
      method: 'OPTIONS',
      headers: { Origin: 'https://evil.com' }
    });
    expect(evilOpt.status).toBe(403);

    const evilPost = await harness.callWorker('/api/v1/auth/login', {
      method: 'POST',
      headers: { Origin: 'https://evil.com', 'Content-Type': 'application/json' },
      body: '{}'
    });
    expect(evilPost.status).toBe(403);

    const qKey = ['sync_', 'key'].join('');
    const qsCred = await harness.callWorker(`/api/v1/health?${qKey}=secret123`, {
      method: 'GET',
      headers: { Origin: 'https://rstuhdt.github.io' }
    });
    expect(qsCred.status).toBe(400);

    // Verify JWT stays in closed RAM closure inside browser and never hits Web Storage
    const browserHarness = await createWorkerHarness({ allowDevOrigin: true });
    await setupMockApiRoute(page, browserHarness);
    await page.addInitScript((apiOrigin) => {
      window.RC_API_URL = apiOrigin;
    }, API_MOCK_ORIGIN);
    await page.goto('/restu-compass/');

    const totp = await generateTotp(browserHarness.totpSecret);
    await page.fill('#rc-auth-email', browserHarness.testEmail);
    await page.fill('#rc-auth-password', browserHarness.testPassword);
    await page.fill('#rc-auth-totp', totp);
    await page.fill('#rc-auth-vault-pass', 'MasterVaultPassphrase!2026UltraStrong');
    await page.click('#rc-auth-submit');

    await page.waitForSelector('#rc-auth-recovery-ok', { timeout: 25000 });
    await page.click('#rc-auth-recovery-ok');
    await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/);

    const storageDump = await page.evaluate(() => ({
      lsKeys: Object.keys(localStorage),
      ssKeys: Object.keys(sessionStorage),
      authInRam: Boolean(window.RC_AUTH_CLIENT && window.RC_AUTH_CLIENT.isAuthenticated()),
      lsJoined: JSON.stringify(localStorage)
    }));
    expect(storageDump.authInRam).toBe(true);
    const forbidLsRe = new RegExp(['syncKey', ['sync_', 'key'].join(''), 'eyJ'].join('|'));
    expect(storageDump.lsJoined).not.toMatch(forbidLsRe);
    expect(storageDump.ssKeys.length).toBe(0);
  });

  test('SEC-T04: Ephemeral pairing has 0 secrets, enforces single-use & 120s TTL (410 Gone)', async () => {
    const harness = await createWorkerHarness();
    const totp = await generateTotp(harness.totpSecret);
    const loginResp = await harness.callWorker('/api/v1/auth/login', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: harness.testEmail,
        password: harness.testPassword,
        totp_code: totp,
        device_id: 'dev_host_1'
      })
    });
    expect(loginResp.status).toBe(200);
    const { access_token: jwt } = await loginResp.json();

    const initResp = await harness.callWorker('/api/v1/pairing/init', {
      method: 'POST',
      headers: {
        Origin: 'https://rstuhdt.github.io',
        Authorization: `Bearer ${jwt}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ephemeral_pub_jwk: { kty: 'EC', crv: 'P-256', x: 'MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4', y: '4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM' },
        device_id: 'dev_host_1'
      })
    });
    expect(initResp.status).toBe(200);
    const { pairing_id, expires_at } = await initResp.json();
    expect(expires_at - Date.now()).toBeLessThanOrEqual(125000);

    const claim1 = await harness.callWorker('/api/v1/pairing/claim', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pairing_id,
        responder_pub_jwk: { kty: 'EC', crv: 'P-256', x: 'MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4', y: '4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM' },
        device_id: 'dev_mobile_2'
      })
    });
    expect(claim1.status).toBe(200);

    // Replay single-use token must fail with 410 Gone
    const claimReplay = await harness.callWorker('/api/v1/pairing/claim', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pairing_id,
        responder_pub_jwk: { kty: 'EC', crv: 'P-256', x: 'MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4', y: '4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM' },
        device_id: 'dev_mobile_3'
      })
    });
    expect(claimReplay.status).toBe(410);

    // Expired pairing (>120s) must fail with 410 Gone
    const initResp2 = await harness.callWorker('/api/v1/pairing/init', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ephemeral_pub_jwk: { kty: 'EC', crv: 'P-256', x: 'MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4', y: '4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM' },
        device_id: 'dev_host_1'
      })
    });
    const { pairing_id: expiredPid } = await initResp2.json();
    harness.db.tables.pairing_sessions.get(expiredPid).expires_at = Date.now() - 5000;
    const claimExpired = await harness.callWorker('/api/v1/pairing/claim', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pairing_id: expiredPid,
        responder_pub_jwk: { kty: 'EC', crv: 'P-256', x: 'MKBCTNIcKUSDii11ySs3526iDZ8AiTo7Tu6KPAqv7D4', y: '4Etl6SRW2YiLUrN5vfvVHuhp7x8PxltmWWlbbM4IFyM' },
        device_id: 'dev_mobile_4'
      })
    });
    expect(claimExpired.status).toBe(410);
  });

  test('SEC-T05: Strict CSP without unsafe-inline & iframe clickjacking blocker active', async ({ page }) => {
    const cspViolations = [];
    page.on('pageerror', (e) => cspViolations.push(e.message));
    await page.goto('/restu-compass/');

    const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
    expect(csp).toBeTruthy();
    expect(csp).toContain("script-src 'self'");
    expect(csp).toContain("style-src 'self'");
    expect(csp).toContain("require-trusted-types-for 'script'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');

    // Render inside a sandboxed attacker HTTP page (blocks top-nav bust, triggering frame-block banner)
    const targetUrl = page.url();
    const attackerUrl = new URL('/attacker-frame.html', targetUrl).href;
    await page.route(attackerUrl, (route) => {
      route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: `<!DOCTYPE html><html><body><iframe id="victim" sandbox="allow-scripts allow-same-origin" src="${targetUrl}" width="800" height="600"></iframe></body></html>`
      });
    });
    await page.goto(attackerUrl);
    const frame = page.frameLocator('#victim');
    await expect(frame.locator('.rc-frame-block-banner h1')).toHaveText(/Akses dalam iframe diblokir demi keamanan/);

    const iframeEl = await page.$('#victim');
    const cFrame = await iframeEl.contentFrame();
    const blockedState = await cFrame.evaluate(() => ({
      hasClass: document.documentElement.classList.contains('rc-frame-blocked'),
      shellChildren: document.getElementById('app-shell')?.children.length || 0,
      hasAuthForm: Boolean(document.getElementById('rc-auth-form'))
    }));
    expect(blockedState.hasClass).toBe(true);
    expect(blockedState.shellChildren).toBe(0);
    expect(blockedState.hasAuthForm).toBe(false);
    expect(cspViolations.length).toBe(0);
  });

  test('SEC-T06: Full-Record AES-256-GCM E2EE in IndexedDB & Worker refuses plaintext payloads', async ({ page }) => {
    const harness = await createWorkerHarness({ allowDevOrigin: true });
    await setupMockApiRoute(page, harness);
    await page.addInitScript((apiOrigin) => {
      window.RC_API_URL = apiOrigin;
    }, API_MOCK_ORIGIN);
    await page.goto('/restu-compass/');

    const totp = await generateTotp(harness.totpSecret);
    await page.fill('#rc-auth-email', harness.testEmail);
    await page.fill('#rc-auth-password', harness.testPassword);
    await page.fill('#rc-auth-totp', totp);
    await page.fill('#rc-auth-vault-pass', 'SuperSecretVaultKey!2026#XYZ');
    await page.click('#rc-auth-submit');
    await page.waitForSelector('#rc-auth-recovery-ok', { timeout: 25000 });
    await page.click('#rc-auth-recovery-ok');
    await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/);

    // Write secret record & verify IndexedDB contains strictly enc:v2 ciphertext + push to Worker
    const pushRes = await page.evaluate(async () => {
      window.RC_CRYPTO_VAULT.vaultSetJson('rc_custom_calendar_events_v1', [
        { id: 'EV-SEC-06', date: '2027-03-10', title: 'Rapat Sovereign Rahasia 2027' }
      ]);
      return await window.RC_SYNC.pushNow();
    });
    expect(pushRes && pushRes.ok, JSON.stringify(pushRes)).toBe(true);

    const idbCheck = await page.evaluate(async () => {
      const rows = await window.RC_CRYPTO_VAULT.idbGetAllRaw('vault_records');
      return JSON.stringify(rows);
    });
    expect(idbCheck).toContain('enc:v2:');
    expect(idbCheck).not.toContain('Rapat Sovereign Rahasia');

    // Verify Worker encrypted_records stores zero plaintext
    const workerRecordsJson = JSON.stringify(Array.from(harness.db.tables.encrypted_records.values()));
    expect(workerRecordsJson).toContain('enc:v2:');
    expect(workerRecordsJson).not.toContain('Rapat Sovereign Rahasia');

    // Reload & verify vault_meta persists, rejects wrong passphrase, and unlocks exact same vault
    await page.addInitScript(() => {
      window.RC_API_URL = '';
    });
    await page.reload();
    await expect(page.locator('#rc-auth-submit')).toContainText('Buka Vault');
    await page.fill('#rc-auth-vault-pass', 'WrongVaultPassword!2026');
    await page.click('#rc-auth-submit');
    await expect(page.locator('#rc-auth-error')).toContainText('salah');

    await page.fill('#rc-auth-vault-pass', 'SuperSecretVaultKey!2026#XYZ');
    await page.click('#rc-auth-submit');
    await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/, { timeout: 25000 });
    const reloadedEvents = await page.evaluate(() =>
      window.RC_CRYPTO_VAULT.vaultGetJson('rc_custom_calendar_events_v1', [])
    );
    expect(JSON.stringify(reloadedEvents)).toContain('Rapat Sovereign Rahasia 2027');

    // Direct plaintext injection attempt to Worker /sync/push must be rejected HTTP 400
    const login2 = await harness.callWorker('/api/v1/auth/login', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: harness.testEmail, password: harness.testPassword, totp_code: await generateTotp(harness.totpSecret), device_id: 'dev_test_2' })
    });
    const { access_token: jwt } = await login2.json();
    const badPush = await harness.callWorker('/api/v1/sync/push', {
      method: 'POST',
      headers: { Origin: 'https://rstuhdt.github.io', Authorization: `Bearer ${jwt}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        workspace_id: 'ws_restu_hidayat_2026',
        client_time_ms: Date.now(),
        device_id: 'dev_test_2',
        mutations: [{
          mutation_id: 'mut_plain_1',
          table: 'calendar_collection',
          pk: 'custom_events',
          op: 'UPSERT',
          updated_at: Date.now(),
          encrypted_payload: '{"plaintext":"unencrypted"}'
        }]
      })
    });
    expect(badPush.status).toBe(400);
  });

  test('SEC-T07: DOM XSS payloads & dangerous URL schemes neutralized by RC_SAFE_DOM', async ({ page }) => {
    await page.goto('/restu-compass/');
    const xssResult = await page.evaluate(() => {
      const host = document.createElement('div');
      document.body.appendChild(host);
      window.RC_SAFE_DOM.setSafeHtml(
        host,
        '<img id="ximg" src="https://example.com/a.png" onerror="window.__xssTriggered=1"><script>window.__xssScript=1</script><a id="xlink" href="javascript:alert(1)" target="_blank">Bad</a><div id="txt" style="color:red">SafeText</div>'
      );
      const a = host.querySelector('#xlink');
      const img = host.querySelector('#ximg');
      const txt = host.querySelector('#txt');
      return {
        xssTriggered: window.__xssTriggered || false,
        xssScript: window.__xssScript || false,
        imgHasOnError: img ? img.hasAttribute('onerror') : null,
        hrefAfter: a ? a.getAttribute('href') : '',
        hostHasJsProtocol: host.innerHTML.toLowerCase().includes('javascript:'),
        sanitizedJsUrl: window.RC_SAFE_DOM.sanitizeUrl('javascript:alert(1)'),
        sanitizedDataUrl: window.RC_SAFE_DOM.sanitizeUrl('data:text/html,<script>alert(1)</script>'),
        safeStyleApplied: txt ? txt.style.color : ''
      };
    });
    expect(xssResult.xssTriggered).toBe(false);
    expect(xssResult.xssScript).toBe(false);
    expect(xssResult.imgHasOnError).toBe(false);
    expect(xssResult.hrefAfter === null || xssResult.hrefAfter === '#').toBe(true);
    expect(xssResult.hostHasJsProtocol).toBe(false);
    expect(xssResult.sanitizedJsUrl).toBe('#');
    expect(xssResult.sanitizedDataUrl).toBe('#');
    expect(xssResult.safeStyleApplied).toBe('red');
  });

  test('SEC-T08: Hardened .xlsx Worker (Zip Bomb, XXE DOCTYPE, Formula Injection) & .ics CRLF/XSS/URL guards', async ({ page }) => {
    await page.goto('/restu-compass/');

    const res = await page.evaluate(async () => {
      function u16(v) { return [v & 255, (v >>> 8) & 255]; }
      function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
      function buildZip(entries, tamperOverride) {
        const te = new TextEncoder();
        const locals = [];
        const centrals = [];
        let off = 0;
        entries.forEach((e) => {
          const nm = te.encode(e.name);
          const data = typeof e.data === 'string' ? te.encode(e.data) : e.data;
          const compSize = tamperOverride ? (tamperOverride.compSize ?? data.length) : data.length;
          const uncompSize = tamperOverride ? (tamperOverride.uncompSize ?? data.length) : data.length;
          const lh = new Uint8Array([
            0x50, 0x4b, 0x03, 0x04, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            ...u32(compSize), ...u32(uncompSize), ...u16(nm.length), 0, 0
          ]);
          locals.push(lh, nm, data);
          const ch = new Uint8Array([
            0x50, 0x4b, 0x01, 0x02, 20, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            ...u32(compSize), ...u32(uncompSize), ...u16(nm.length), 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
            ...u32(off)
          ]);
          centrals.push(ch, nm);
          off += lh.length + nm.length + data.length;
        });
        const cdSize = centrals.reduce((s, a) => s + a.length, 0);
        const eocd = new Uint8Array([
          0x50, 0x4b, 0x05, 0x06, 0, 0, 0, 0, ...u16(entries.length), ...u16(entries.length),
          ...u32(cdSize), ...u32(off), 0, 0
        ]);
        const out = new Uint8Array(off + cdSize + eocd.length);
        let p = 0;
        for (const x of [...locals, ...centrals, eocd]) { out.set(x, p); p += x.length; }
        return out;
      }

      // 1. Zip bomb >100:1 check
      const t0 = performance.now();
      const bombBytes = buildZip([{ name: 'xl/workbook.xml', data: '<workbook/>' }], { compSize: 120, uncompSize: 900000 });
      const bombFile = new File([bombBytes], 'bomb.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      let bombErr = '';
      try { await window.RC_XLSX_ENGINE.parseXlsxFile(bombFile, {}); } catch (e) { bombErr = e.message; }
      const bombElapsed = performance.now() - t0;

      // 2. XXE <!DOCTYPE> rejection check
      const xxeBytes = buildZip([
        { name: 'xl/workbook.xml', data: '<!DOCTYPE foo [<!ENTITY xxe "pwn">]><workbook><sheets><sheet name="Template_Agenda" sheetId="1" r:id="rId1"/></sheets></workbook>' },
        { name: 'xl/worksheets/sheet1.xml', data: '<worksheet><sheetData/></worksheet>' }
      ]);
      const xxeFile = new File([xxeBytes], 'xxe.xlsx');
      let xxeErr = '';
      try { await window.RC_XLSX_ENGINE.parseXlsxFile(xxeFile, {}); } catch (e) { xxeErr = e.message; }

      // 3. Formula Injection neutralization check
      const fmlBytes = buildZip([
        { name: 'xl/workbook.xml', data: '<workbook><sheets><sheet name="Template_Agenda" sheetId="1" r:id="rId1"/></sheets></workbook>' },
        { name: 'xl/worksheets/sheet1.xml', data: '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Tanggal</t></is></c><c r="B1" t="inlineStr"><is><t>Judul_Agenda</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>2027-02-01</t></is></c><c r="B2" t="inlineStr"><is><t>=CMD|&apos;/C calc&apos;!A0</t></is></c></row></sheetData></worksheet>' }
      ]);
      const fmlFile = new File([fmlBytes], 'formula.xlsx');
      const fmlRes = await window.RC_XLSX_ENGINE.parseXlsxFile(fmlFile, {});

      // 4. .ics CRLF, HTML Strip & javascript: URL rejection
      const badIcs = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'BEGIN:VEVENT',
        'UID:test-1@evil',
        'DTSTART:20270301T090000Z',
        'DTEND:20270301T100000Z',
        'SUMMARY:Rapat <b>Penting</b>',
        'DESCRIPTION:Hello<script>alert(1)</script>',
        'URL:javascript:alert(1)',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');
      const parsedIcs = window.RC_ICS.parseICS(badIcs);
      const builtIcs = window.RC_ICS.buildICS([{
        id: 'ev1',
        date: '2027-03-01',
        title: 'Safe Title',
        url: 'javascript:alert(1)',
        description: 'Line1\r\nTRIGGER:evil'
      }], []);

      return {
        bombErr,
        bombElapsed,
        xxeErr,
        formulaTitle: fmlRes.rows[0]?.title || '',
        icsParsedTitle: parsedIcs[0]?.title || '',
        icsParsedDesc: parsedIcs[0]?.description || '',
        icsParsedUrl: parsedIcs[0]?.url || '',
        icsBuiltHasJsUrl: builtIcs.includes('javascript:'),
        icsBuiltHasInjectedTrigger: /\r\nTRIGGER:evil/i.test(builtIcs)
      };
    });

    expect(res.bombErr).toMatch(/Zip Bomb|rasio|100:1/i);
    expect(res.bombElapsed).toBeLessThan(2000);
    expect(res.xxeErr).toMatch(/DOCTYPE|ENTITY|Anti-XXE/i);
    expect(res.formulaTitle.startsWith("'=CMD")).toBe(true);
    expect(res.icsParsedTitle).toBe('Rapat Penting');
    expect(res.icsParsedDesc).not.toContain('<script>');
    expect(res.icsParsedUrl).toBe('');
    expect(res.icsBuiltHasJsUrl).toBe(false);
    expect(res.icsBuiltHasInjectedTrigger).toBe(false);
  });

  test('SEC-T09: Prototype Pollution payload rejected by RC_STORE.applySnap', async ({ page }) => {
    await page.goto('/restu-compass/');
    const polluted = await page.evaluate(() => {
      window.RC_STORE.applySnap('{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted2":true}},"state":{"theme":"dark","__proto__":{"polluted3":true}}}');
      return {
        p1: ({}).polluted,
        p2: ({}).polluted2,
        p3: ({}).polluted3
      };
    });
    expect(polluted.p1).toBeUndefined();
    expect(polluted.p2).toBeUndefined();
    expect(polluted.p3).toBeUndefined();
  });

  test('SEC-T10: Brute-force lockout (429), zero plain localStorage keys, & full UI parity across views', async ({ page }) => {
    const harness = await createWorkerHarness();

    // 6 failed login attempts trigger 429 lockout + CRITICAL audit log
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      const r = await harness.callWorker('/api/v1/auth/login', {
        method: 'POST',
        headers: { Origin: 'https://rstuhdt.github.io', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: harness.testEmail,
          password: 'WrongPassword1234!',
          totp_code: '000000',
          device_id: 'dev_brute'
        })
      });
      statuses.push(r.status);
    }
    expect(statuses[4]).toBe(429);
    expect(statuses[5]).toBe(429);
    const critLogs = harness.db.tables.rc_security_audit_log.filter((l) => l.event_code === 'AUTH_LOGIN_FAILED' && l.severity === 'CRITICAL');
    expect(critLogs.length).toBeGreaterThanOrEqual(1);

    // Local Vault Unlock + UI Module Parity Verification (0 console/page/CSP errors)
    const runtimeErrors = [];
    page.on('pageerror', (e) => runtimeErrors.push(`pageerror: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') runtimeErrors.push(`console.error: ${msg.text()}`);
    });

    await page.goto('/restu-compass/');
    await page.fill('#rc-auth-vault-pass', 'LocalParityPassphrase!2026Strong');
    await page.click('#rc-auth-submit');
    await page.waitForSelector('#rc-auth-recovery-ok', { timeout: 25000 });
    await page.click('#rc-auth-recovery-ok');
    await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/);

    // Ensure no legacy sensitive keys exist in localStorage
    const lsCheck = await page.evaluate(() => ({
      legacyState: localStorage.getItem('restu_compass_state_v1'),
      legacyEvents: localStorage.getItem('rc_custom_calendar_events_v1'),
      legacyAuth: localStorage.getItem('rc_auth_session_v1')
    }));
    expect(lsCheck.legacyState).toBeNull();
    expect(lsCheck.legacyEvents).toBeNull();
    expect(lsCheck.legacyAuth).toBeNull();

    // Navigate across core pages & check clean rendering
    for (const viewKey of ['dashboard', 'calendar', 'gantt', 'recruitment']) {
      await page.evaluate((vk) => window.RC_UI.navigate(vk), viewKey);
      await page.waitForTimeout(180);
      const hasContent = await page.evaluate(() => (document.getElementById('view-container')?.innerText || '').trim().length > 20);
      expect(hasContent, `View ${viewKey} did not render content`).toBe(true);
    }
    expect(runtimeErrors).toEqual([]);
  });
});
