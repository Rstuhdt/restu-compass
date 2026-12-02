import { test, expect } from '@playwright/test';

const EXPECTED_EMAIL = 'restuhidayatacc@gmail.com';
const EXPECTED_PASS = '1!Restupath';

async function unlockAuthGate(page) {
  await page.waitForSelector('#rc-auth-form', { state: 'visible', timeout: 15000 });
  await expect(page.locator('#auth-gate-overlay')).toHaveClass(/is-visible/);
  await page.fill('#rc-auth-email', EXPECTED_EMAIL);
  await page.fill('#rc-auth-password', EXPECTED_PASS);
  await page.locator('#rc-auth-submit').scrollIntoViewIfNeeded();
  await page.click('#rc-auth-submit');
  await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/, { timeout: 15000 });
}

test.describe('RESTU COMPASS Functional Auth, Database & Parser Hardening Suite', () => {
  test('FUNC-T01: Email + Password login rejects invalid credentials, unlocks with 1!Restupath, and removes Zero-Trust copy', async ({ page }) => {
    await page.goto('/restu-compass/');

    await expect(page.locator('#rc-auth-form')).toBeVisible();
    await expect(page.locator('#auth-gate-overlay')).toHaveClass(/is-visible/);

    const overlayText = await page.locator('#auth-gate-overlay').innerText();
    expect(overlayText).not.toMatch(/Zero-Trust|Zero-Knowledge|Master Vault|Passphrase|TOTP|Passkey/i);
    expect(await page.locator('#rc-auth-vault-pass').count()).toBe(0);

    // Wrong password rejected
    await page.fill('#rc-auth-email', EXPECTED_EMAIL);
    await page.fill('#rc-auth-password', 'WrongPass123!');
    await page.click('#rc-auth-submit');
    await expect(page.locator('#rc-auth-error')).toContainText('Email atau password salah.');
    await expect(page.locator('html')).toHaveClass(/rc-auth-locked/);

    // Eye toggle reveals password without TrustedTypes errors
    await page.click('#rc-auth-eye');
    expect(await page.locator('#rc-auth-password').getAttribute('type')).toBe('text');

    // Valid credentials unlock and load full database + calendar events
    await page.fill('#rc-auth-email', EXPECTED_EMAIL);
    await page.fill('#rc-auth-password', EXPECTED_PASS);
    await page.click('#rc-auth-submit');
    await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/, { timeout: 10000 });

    const state = await page.evaluate(() => ({
      sessionFlag: sessionStorage.getItem('rc_auth_session_v1'),
      profileName: (window.RC_DATA && window.RC_DATA.profile && window.RC_DATA.profile.name) || '',
      calendarCount: Array.isArray(window.RC_DATA && window.RC_DATA.calendarEvents) ? window.RC_DATA.calendarEvents.length : 0,
      syncCfg: window.RC_SYNC && window.RC_SYNC.getConfig ? window.RC_SYNC.getConfig() : null
    }));
    expect(state.sessionFlag).toBe('verified');
    expect(state.profileName).toBe('Restu Hidayat');
    expect(state.calendarCount).toBeGreaterThanOrEqual(500);
    expect(state.syncCfg && state.syncCfg.adapter).toBe('gas');
    expect(state.syncCfg && state.syncCfg.apiUrl).toContain('script.google.com/macros/s/');

    // Session stays authenticated across page reload
    await page.reload();
    await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/);
  });

  test('FUNC-T02: Cloud Sync modal renders GAS Koneksi / QR Pairing / Perangkat cleanly under Trusted Types', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    await page.goto('/restu-compass/');
    await unlockAuthGate(page);

    await page.evaluate(() => {
      window.RC_UI.openCloudSyncModal('koneksi');
    });
    await expect(page.locator('#sync-modal')).toHaveClass(/open/);
    const modalText = await page.locator('#sync-modal').innerText();
    expect(modalText).toContain('Cloud Sync & Perangkat');
    expect(modalText).not.toMatch(/Zero-Trust|Zero-Knowledge/i);
    expect(await page.locator('#rc-sync-adapter').inputValue()).toBe('gas');

    // Switch to QR Pairing & verify SVG QR frame renders
    await page.click('#sync-modal [data-sync-tab="pairing"]');
    await expect(page.locator('#sync-modal .rc-sync-qr-frame svg')).toBeVisible();

    await page.click('#rc-sync-close');
    await expect(page.locator('#sync-modal')).not.toHaveClass(/open/);
    expect(errors).toEqual([]);
  });

  test('FUNC-T03: Consistent pill buttons, neutral Liquid Glass cards/stats, no Aturan Paralel 2030 button, and live device date sync', async ({ page }) => {
    await page.goto('/restu-compass/');
    await unlockAuthGate(page);

    // Dashboard: default Action Deck anchor is today, and buttons are pill-shaped with Liquid Glass
    const dashAudit = await page.evaluate(() => {
      const now = new Date();
      const todayIso = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      const todaySeg = document.querySelector('#rc-upnext-anchor-seg [data-upnext-anchor="today"]');
      const sortBtn = document.getElementById('rc-bi01-sort-btn');
      const metricSeg = document.getElementById('rc-bi01-metric-seg');
      const tbBtn = document.querySelector('[data-upnext-timebox]');
      const kpiCard = document.querySelector('.rc-dash-root .rc-kpi-card');
      return {
        todayIso,
        todaySegActive: Boolean(todaySeg && todaySeg.classList.contains('active')),
        sortRadius: sortBtn ? parseFloat(getComputedStyle(sortBtn).borderTopLeftRadius) : 0,
        segRadius: metricSeg ? parseFloat(getComputedStyle(metricSeg).borderTopLeftRadius) : 0,
        tbRadius: tbBtn ? parseFloat(getComputedStyle(tbBtn).borderTopLeftRadius) : 0,
        kpiBg: kpiCard ? getComputedStyle(kpiCard).backgroundImage : '',
        kpiBlur: kpiCard ? (getComputedStyle(kpiCard).backdropFilter || getComputedStyle(kpiCard).webkitBackdropFilter || '') : ''
      };
    });
    expect(dashAudit.todaySegActive).toBe(true);
    expect(dashAudit.sortRadius).toBeGreaterThanOrEqual(50);
    expect(dashAudit.segRadius).toBeGreaterThanOrEqual(50);
    expect(dashAudit.tbRadius).toBeGreaterThanOrEqual(50);
    expect(dashAudit.kpiBg).toContain('linear-gradient');
    expect(dashAudit.kpiBlur).toContain('blur');

    // Gantt / Roadmap: Program Aktif stat tile has Liquid Glass + mini pills rounded
    await page.evaluate(() => window.RC_UI.navigate('gantt'));
    await page.waitForTimeout(200);
    const ganttAudit = await page.evaluate(() => {
      const tile = document.querySelector('.rc-gantt-stat-tile');
      const miniSeg = document.querySelector('.rc-gantt-mini-seg');
      return {
        tileBg: tile ? getComputedStyle(tile).backgroundImage : '',
        tileBlur: tile ? (getComputedStyle(tile).backdropFilter || getComputedStyle(tile).webkitBackdropFilter || '') : '',
        tileShadow: tile ? getComputedStyle(tile).boxShadow : '',
        miniSegRadius: miniSeg ? parseFloat(getComputedStyle(miniSeg).borderTopLeftRadius) : 0
      };
    });
    expect(ganttAudit.tileBg).toContain('linear-gradient');
    expect(ganttAudit.tileBlur).toContain('blur');
    expect(ganttAudit.tileShadow).not.toBe('none');
    expect(ganttAudit.miniSegRadius).toBeGreaterThanOrEqual(50);

    // Recruitment: "Aturan Paralel 2030" header button removed & view switch is pill
    await page.evaluate(() => window.RC_UI.navigate('recruitment'));
    await page.waitForTimeout(200);
    const recAudit = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button')).map((b) => (b.textContent || '').trim());
      const sw = document.querySelector('.rc-rec-view-switch');
      return {
        hasAturanBtn: btns.some((t) => /Aturan Paralel 2030/i.test(t)),
        swRadius: sw ? parseFloat(getComputedStyle(sw).borderTopLeftRadius) : 0
      };
    });
    expect(recAudit.hasAturanBtn).toBe(false);
    if (recAudit.swRadius > 0) expect(recAudit.swRadius).toBeGreaterThanOrEqual(50);

    // Calendar: default activeDate matches local device date (today)
    await page.evaluate(() => window.RC_UI.navigate('calendar'));
    await page.waitForTimeout(250);
    const calAudit = await page.evaluate(() => {
      const now = new Date();
      const todayIso = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      return {
        todayIso,
        activeDate: window.RC_CALENDAR && window.RC_CALENDAR.state ? window.RC_CALENDAR.state.activeDate : '',
        anchorMode: window.RC_CALENDAR && window.RC_CALENDAR.state ? window.RC_CALENDAR.state.anchorMode : ''
      };
    });
    expect(calAudit.anchorMode).toBe('realtime');
    expect(calAudit.activeDate).toBe(calAudit.todayIso);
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
    expect(csp).toContain('https://script.google.com');
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toContain('unsafe-eval');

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

      const t0 = performance.now();
      const bombBytes = buildZip([{ name: 'xl/workbook.xml', data: '<workbook/>' }], { compSize: 120, uncompSize: 900000 });
      const bombFile = new File([bombBytes], 'bomb.xlsx', { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      let bombErr = '';
      try { await window.RC_XLSX_ENGINE.parseXlsxFile(bombFile, {}); } catch (e) { bombErr = e.message; }
      const bombElapsed = performance.now() - t0;

      const xxeBytes = buildZip([
        { name: 'xl/workbook.xml', data: '<!DOCTYPE foo [<!ENTITY xxe "pwn">]><workbook><sheets><sheet name="Template_Agenda" sheetId="1" r:id="rId1"/></sheets></workbook>' },
        { name: 'xl/worksheets/sheet1.xml', data: '<worksheet><sheetData/></worksheet>' }
      ]);
      const xxeFile = new File([xxeBytes], 'xxe.xlsx');
      let xxeErr = '';
      try { await window.RC_XLSX_ENGINE.parseXlsxFile(xxeFile, {}); } catch (e) { xxeErr = e.message; }

      const fmlBytes = buildZip([
        { name: 'xl/workbook.xml', data: '<workbook><sheets><sheet name="Template_Agenda" sheetId="1" r:id="rId1"/></sheets></workbook>' },
        { name: 'xl/worksheets/sheet1.xml', data: '<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>Tanggal</t></is></c><c r="B1" t="inlineStr"><is><t>Judul_Agenda</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>2027-02-01</t></is></c><c r="B2" t="inlineStr"><is><t>=CMD|&apos;/C calc&apos;!A0</t></is></c></row></sheetData></worksheet>' }
      ]);
      const fmlFile = new File([fmlBytes], 'formula.xlsx');
      const fmlRes = await window.RC_XLSX_ENGINE.parseXlsxFile(fmlFile, {});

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
});
