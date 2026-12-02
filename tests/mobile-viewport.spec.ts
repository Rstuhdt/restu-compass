import { test, expect } from '@playwright/test';

const EXPECTED_EMAIL = 'restuhidayatacc@gmail.com';
const EXPECTED_PASS = '1!Restupath';

const MOBILE_VIEWPORTS = [
  { name: '320x667 Compact SE / Foldable Cover', width: 320, height: 667, landscape: false },
  { name: '360x800 Android Compact', width: 360, height: 800, landscape: false },
  { name: '375x667 iPhone SE / 8', width: 375, height: 667, landscape: false },
  { name: '393x852 iPhone 15 / 16 Pro', width: 393, height: 852, landscape: false },
  { name: '414x896 Hero iPhone 11', width: 414, height: 896, landscape: false },
  { name: '412x915 Pixel / Galaxy Standard', width: 412, height: 915, landscape: false },
  { name: '430x932 iPhone Pro Max', width: 430, height: 932, landscape: false },
  { name: '896x414 iPhone 11 Landscape', width: 896, height: 414, landscape: true }
];

const ALL_VIEWS = [
  'dashboard',
  'calendar',
  'calendar:timebox',
  'gantt',
  'competitions',
  'certifications',
  'scholarships',
  'organizations',
  'internships',
  'recruitment'
];

async function unlockAppForTest(page) {
  await page.goto('/restu-compass/');
  await page.waitForSelector('#rc-auth-form', { state: 'visible', timeout: 15000 });

  // Ensure Zero-Trust / Master Vault wording & endpoints are absent
  const authText = await page.locator('#auth-gate-overlay').innerText();
  expect(authText).not.toMatch(/Zero-Trust|Zero-Knowledge|Master Vault|Passphrase|TOTP|Passkey/i);

  await page.fill('#rc-auth-email', EXPECTED_EMAIL);
  await page.fill('#rc-auth-password', EXPECTED_PASS);
  await page.locator('#rc-auth-submit').scrollIntoViewIfNeeded();
  await page.click('#rc-auth-submit');

  await expect(page.locator('html')).not.toHaveClass(/rc-auth-locked/, { timeout: 15000 });
}

async function navigateToRoute(page, routeKey) {
  if (routeKey === 'calendar:timebox') {
    await page.evaluate(() => {
      if (window.RC_UI && typeof window.RC_UI.navigate === 'function') {
        window.RC_UI.navigate('calendar', { preserveScroll: true });
      }
    });
    await page.waitForSelector('#rc-cal-mode-seg button[data-cal-mode="timebox"]');
    await page.click('#rc-cal-mode-seg button[data-cal-mode="timebox"]');
    await page.waitForSelector('.rc-timebox-canvas, .rc-tb-studio-grid', { timeout: 8000 });
  } else {
    await page.evaluate((key) => {
      if (window.RC_UI && typeof window.RC_UI.navigate === 'function') {
        window.RC_UI.navigate(key);
      }
    }, routeKey);
  }
  await page.evaluate(async () => {
    const vc = document.getElementById('view-container');
    await new Promise((resolve) => setTimeout(resolve, 260));
    if (vc && typeof vc.getAnimations === 'function') {
      const anims = vc.getAnimations().filter((a) => a.playState === 'running');
      if (anims.length) {
        await Promise.race([
          Promise.allSettled(anims.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 800))
        ]);
      }
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

test.describe('RESTU COMPASS Full-Screen Mobile Viewport & Zero-Overflow Suite', () => {
  for (const vp of MOBILE_VIEWPORTS) {
    test(`VIEW-M: ${vp.name} - 0px overflow across 10 views, >=16px inputs, persistent bottom tabbar labels & document-root scroll`, async ({ page }) => {
      const consoleErrors = [];
      const pageErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });
      page.on('pageerror', (err) => pageErrors.push(String(err)));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await unlockAppForTest(page);

      const dataStats = await page.evaluate(() => ({
        profileName: (window.RC_DATA && window.RC_DATA.profile && window.RC_DATA.profile.name) || '',
        calendarCount: Array.isArray(window.RC_DATA && window.RC_DATA.calendarEvents) ? window.RC_DATA.calendarEvents.length : 0
      }));
      expect(dataStats.profileName).toBe('Restu Hidayat');
      expect(dataStats.calendarCount).toBeGreaterThanOrEqual(500);

      for (const routeKey of ALL_VIEWS) {
        await navigateToRoute(page, routeKey);

        if (routeKey === 'calendar') {
          const calRendered = await page.evaluate(() => {
            const vc = document.getElementById('view-container');
            return vc ? (vc.innerText || '').trim().length : 0;
          });
          expect(calRendered).toBeGreaterThan(50);
        }

        const audit = await page.evaluate((currentVpWidth) => {
          const docEl = document.documentElement;
          const body = document.body;
          const shell = document.getElementById('app-shell');
          const mw = document.getElementById('main-wrapper');
          const vc = document.getElementById('view-container');

          const smallInputs = [];
          const fields = document.querySelectorAll(
            'input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), select, textarea'
          );
          for (const el of fields) {
            const style = getComputedStyle(el);
            const rect = el.getBoundingClientRect();
            if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) {
              continue;
            }
            const fs = parseFloat(style.fontSize || '0');
            if (fs < 15.9) {
              smallInputs.push({ tag: el.tagName, id: el.id || el.className, fontSize: fs });
            }
          }

          const overflowEls = [];
          const scrollIgnoreSel = '.rc-gantt-scroll, .rc-table-wrap, .rc-dash-table-wrap, .rc-cal-week-scroll, .rc-cal-week-strip, .rc-int-kanban, .rc-rec-chart-wrap, .rc-rec-subseg-wrap, .rc-segmented, .rc-toolbar-chips, .rc-pb-pills, .rc-org-pills, .rc-cert-mini-badges, .rc-dash-track-strip, .rc-tb-templates-strip, .rc-tb-templates-row, .rc-scroll-x-isolated';
          for (const node of document.querySelectorAll('#app-shell *')) {
            const st = getComputedStyle(node);
            if (st.display === 'none' || st.visibility === 'hidden') continue;
            if (node.closest(scrollIgnoreSel) && !node.matches(scrollIgnoreSel)) continue;
            const r = node.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.right > currentVpWidth + 0.5 || node.scrollWidth > node.clientWidth + 1) {
              if (r.right > currentVpWidth + 0.5 || node.matches('#view-container, #view-container > *')) {
                overflowEls.push({
                  tag: node.tagName,
                  id: node.id,
                  cls: String(node.className || '').slice(0, 60),
                  left: Math.round(r.left * 10) / 10,
                  right: Math.round(r.right * 10) / 10,
                  sw: node.scrollWidth,
                  cw: node.clientWidth
                });
              }
            }
          }

          const clippedBounds = [];
          const checkSelectors = '#app-shell, #main-wrapper, #view-container, #view-container > *, .rc-kpi-card, .rc-bento-card, #mobile-tabbar';
          for (const node of document.querySelectorAll(checkSelectors)) {
            const st = getComputedStyle(node);
            if (st.display === 'none' || st.visibility === 'hidden') continue;
            const r = node.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.right > currentVpWidth + 1.5 || r.left < -1.5) {
              clippedBounds.push({
                id: node.id || node.className,
                left: Math.round(r.left * 10) / 10,
                right: Math.round(r.right * 10) / 10
              });
            }
          }

          const vcStyle = vc ? getComputedStyle(vc) : null;
          const kpiGrid = document.querySelector('.rc-kpi-grid');
          const kpiCols = kpiGrid ? getComputedStyle(kpiGrid).gridTemplateColumns.trim().split(/\s+/).length : 0;
          const chartStages = Array.from(document.querySelectorAll('.chart-stage:not(.is-bi07-stage)')).map((c) => {
            const r = c.getBoundingClientRect();
            return { height: Math.round(r.height), width: Math.round(r.width) };
          });

          return {
            docScrollWidth: docEl.scrollWidth,
            bodyScrollWidth: body.scrollWidth,
            innerWidth: window.innerWidth,
            shellOverflow: shell ? getComputedStyle(shell).overflow : '',
            shellOverflowY: shell ? getComputedStyle(shell).overflowY : '',
            mwOverflowY: mw ? getComputedStyle(mw).overflowY : '',
            smallInputs,
            overflowEls: overflowEls.slice(0, 8),
            clippedBounds,
            vcPadLeft: vcStyle ? parseFloat(vcStyle.paddingLeft) : 0,
            vcPadRight: vcStyle ? parseFloat(vcStyle.paddingRight) : 0,
            vcPadTop: vcStyle ? parseFloat(vcStyle.paddingTop) : 0,
            kpiCols,
            chartStages
          };
        }, vp.width);

        expect(
          audit.docScrollWidth,
          `${vp.name} [${routeKey}] docScrollWidth=${audit.docScrollWidth} > innerWidth=${audit.innerWidth} | overflowEls=${JSON.stringify(audit.overflowEls)}`
        ).toBeLessThanOrEqual(audit.innerWidth);
        expect(
          audit.bodyScrollWidth,
          `${vp.name} [${routeKey}] bodyScrollWidth=${audit.bodyScrollWidth} > innerWidth=${audit.innerWidth} | overflowEls=${JSON.stringify(audit.overflowEls)}`
        ).toBeLessThanOrEqual(audit.innerWidth);
        expect(audit.smallInputs, `${vp.name} [${routeKey}] inputs < 16px`).toEqual([]);
        expect(audit.clippedBounds, `${vp.name} [${routeKey}] clippedBounds`).toEqual([]);
        expect(audit.shellOverflowY).toBe('visible');
        expect(audit.mwOverflowY).toBe('visible');

        if (vp.width <= 359 && audit.kpiCols > 0) {
          expect(audit.kpiCols, `${vp.name} should collapse KPI grid to 1 col`).toBe(1);
        }
        if (vp.width === 414 && vp.height === 896 && routeKey === 'dashboard') {
          expect(Math.round(audit.vcPadLeft)).toBeGreaterThanOrEqual(13);
          expect(Math.round(audit.vcPadLeft)).toBeLessThanOrEqual(15);
          expect(Math.round(audit.vcPadRight)).toBeGreaterThanOrEqual(13);
          expect(Math.round(audit.vcPadRight)).toBeLessThanOrEqual(15);
          expect(Math.round(audit.vcPadTop)).toBeLessThanOrEqual(8);
          for (const ch of audit.chartStages) {
            expect(ch.height).toBeLessThanOrEqual(262);
          }
        }
      }

      // Document-root scroll must work while bottom tabbar NEVER shrinks or hides text labels
      await navigateToRoute(page, 'dashboard');
      await page.evaluate(() => {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      });
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      );
      await page.evaluate(() => {
        window.scrollTo({ top: 300, left: 0, behavior: 'instant' });
        window.dispatchEvent(new Event('scroll'));
      });
      await page.evaluate(
        () => new Promise((r) => setTimeout(() => requestAnimationFrame(r), 80))
      );
      const scrollState = await page.evaluate(() => {
        const tb = document.getElementById('mobile-tabbar');
        const thumb = tb ? tb.querySelector('.rc-mobile-tab-thumb') : null;
        const tbStyle = tb ? getComputedStyle(tb) : null;
        const thumbStyle = thumb ? getComputedStyle(thumb) : null;
        const labelSpans = Array.from(document.querySelectorAll('#mobile-tabbar .rc-mobile-tab span:last-child'));
        const visibleLabels = labelSpans.filter((sp) => {
          const st = getComputedStyle(sp);
          const rect = sp.getBoundingClientRect();
          return parseFloat(st.opacity) > 0.9 && rect.height >= 8 && sp.textContent.trim().length > 0;
        });
        return {
          theme: document.documentElement.getAttribute('data-theme') || 'light',
          scrollY: window.scrollY,
          tabbarCompact: Boolean(tb && tb.classList.contains('rc-tabbar-compact')),
          tabbarTransform: tbStyle ? tbStyle.transform : '',
          tabbarBgImg: tbStyle ? tbStyle.backgroundImage : '',
          tabbarBoxShadow: tbStyle ? tbStyle.boxShadow : '',
          thumbBgImg: thumbStyle ? thumbStyle.backgroundImage : '',
          thumbBoxShadow: thumbStyle ? thumbStyle.boxShadow : '',
          labelCount: labelSpans.length,
          visibleLabelCount: visibleLabels.length,
          labels: visibleLabels.map((s) => s.textContent.trim())
        };
      });
      expect(scrollState.scrollY).toBeGreaterThan(0);
      expect(scrollState.tabbarCompact).toBe(false);
      expect(scrollState.tabbarTransform).toBe('none');
      expect(scrollState.tabbarBgImg).toBe('none');
      expect(scrollState.tabbarBoxShadow).toContain('inset');
      expect(scrollState.tabbarBoxShadow).not.toMatch(/rgba?\(0,\s*0,\s*0/);
      expect(scrollState.thumbBgImg).toBe('none');
      expect(scrollState.thumbBoxShadow).toContain('inset');
      expect(scrollState.thumbBoxShadow).not.toMatch(/rgba?\(0,\s*0,\s*0/);
      expect(scrollState.labelCount).toBe(5);
      expect(scrollState.visibleLabelCount).toBe(5);
      expect(scrollState.labels).toEqual(['Dashboard', 'Calendar', 'Roadmap', 'Menu', 'Rekrutmen']);

      expect(consoleErrors, `${vp.name} console errors`).toEqual([]);
      expect(pageErrors, `${vp.name} page errors`).toEqual([]);
    });
  }

  test('VIEW-LOCK: iPhone 11 (414x896) restores exact window.scrollY=500 on modal open/close & theme-color sync', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 414, height: 896 });
    await unlockAppForTest(page);
    await navigateToRoute(page, 'dashboard');

    const vpMeta = await page.locator('meta[name="viewport"]').getAttribute('content');
    expect(vpMeta).not.toContain('user-scalable=no');

    // Scroll document root to 500px
    await page.evaluate(() => {
      window.scrollTo({ top: 500, left: 0, behavior: 'instant' });
      window.dispatchEvent(new Event('scroll'));
    });
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    );
    const beforeY = await page.evaluate(() => window.scrollY);
    expect(beforeY).toBeGreaterThanOrEqual(480);

    // Open mobile bottom sheet via tabbar Databases button
    const moreTab = page.locator('#mobile-tabbar button[data-mob-tab="databases"]');
    await moreTab.click();
    await expect(page.locator('#mobile-sheet-modal')).toHaveClass(/open/);
    await expect(page.locator('html')).toHaveClass(/rc-scroll-locked/);

    // Close mobile bottom sheet and verify exact scroll restoration
    await page.click('#rc-sheet-close-btn');
    await expect(page.locator('#mobile-sheet-modal')).not.toHaveClass(/open/);
    await expect(page.locator('html')).not.toHaveClass(/rc-scroll-locked/);
    const afterSheetY = await page.evaluate(() => window.scrollY);
    expect(Math.abs(afterSheetY - beforeY)).toBeLessThanOrEqual(2);

    // Verify dynamic theme-color sync between Light (#F5F5F7) and Dark (#0D0D10) & zero background mesh
    const initialThemeColor = await page.locator('#rc-theme-color').getAttribute('content');
    expect(['#F5F5F7', '#0D0D10']).toContain(initialThemeColor);
    const bgState = await page.evaluate(() => ({
      meshVar: getComputedStyle(document.documentElement).getPropertyValue('--bg-mesh').trim(),
      bodyBgImg: getComputedStyle(document.body).backgroundImage,
      beforeContent: getComputedStyle(document.body, '::before').content
    }));
    expect(bgState.meshVar).toBe('none');
    expect(bgState.bodyBgImg).toBe('none');

    await moreTab.click();
    await expect(page.locator('#mobile-sheet-modal')).toHaveClass(/open/);
    const themeToggle = page.locator('#mobile-sheet-modal button:has-text("Mode"), #mobile-sheet-modal button:has-text("Dark"), #mobile-sheet-modal button:has-text("Light")').first();
    if (await themeToggle.count()) {
      await themeToggle.click();
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      );
      const dataTheme = await page.locator('html').getAttribute('data-theme');
      const updatedMetaColor = await page.locator('#rc-theme-color').getAttribute('content');
      expect(updatedMetaColor).toBe(dataTheme === 'dark' ? '#0D0D10' : '#F5F5F7');
    }

    // Verify keyboard open class hides floating tabbar after CSS transition completes
    await page.evaluate(() => {
      document.documentElement.classList.add('rc-keyboard-open');
    });
    await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const tb = document.getElementById('mobile-tabbar');
            const st = tb ? getComputedStyle(tb) : null;
            return st ? { pointerEvents: st.pointerEvents, opacity: parseFloat(st.opacity) } : null;
          }),
        { timeout: 3000 }
      )
      .toMatchObject({ pointerEvents: 'none' });

    await expect
      .poll(
        async () =>
          page.evaluate(() => {
            const tb = document.getElementById('mobile-tabbar');
            return tb ? parseFloat(getComputedStyle(tb).opacity) : 1;
          }),
        { timeout: 3000 }
      )
      .toBeLessThan(0.1);

    expect(consoleErrors).toEqual([]);
  });

  test('VIEW-DESK: Desktop (1366x840) preserves split-pane sidebar shell parity & 0px overflow', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1366, height: 840 });
    await unlockAppForTest(page);
    await navigateToRoute(page, 'dashboard');

    const desk = await page.evaluate(() => {
      const shell = document.getElementById('app-shell');
      const sidebar = document.getElementById('sidebar');
      const mw = document.getElementById('main-wrapper');
      const tabbar = document.getElementById('mobile-tabbar');
      return {
        docScrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        shellOverflow: shell ? getComputedStyle(shell).overflow : '',
        sidebarDisplay: sidebar ? getComputedStyle(sidebar).display : '',
        mwOverflowY: mw ? getComputedStyle(mw).overflowY : '',
        tabbarDisplay: tabbar ? getComputedStyle(tabbar).display : ''
      };
    });

    expect(desk.docScrollWidth).toBeLessThanOrEqual(desk.innerWidth);
    expect(desk.shellOverflow).toBe('hidden');
    expect(desk.sidebarDisplay).toBe('flex');
    expect(desk.mwOverflowY).toBe('auto');
    expect(desk.tabbarDisplay).toBe('none');
    expect(consoleErrors).toEqual([]);
  });
});
