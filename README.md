# RESTU COMPASS

Personal Career Operating System (2026-2031) - Hardened Vite Modular Edition.

## Architecture
- **Frontend:** Vanilla JS/CSS modular bundle built via Vite (`base: /restu-compass/`) with strict CSP (`script-src 'self'`, `style-src 'self'`, `require-trusted-types-for 'script'`), Liquid Glass iOS/macOS aesthetic, and Full-Screen Adaptive Mobile Viewport (`viewportEngine.js` + Fluid Typography & Scroll-Lock Restoration).
- **Zero-Knowledge Security:** Client-side Argon2id + AES-256-GCM encrypted vault (`cryptoVault.js`), RAM-only JWT (`authClient.js`), DOMPurify / Trusted Types DOM sanitizer (`safeDom.js`), Prototype-Pollution guard (`safeJson.js`), and isolated `.xlsx` Web Worker.
- **Sync API:** Cloudflare Worker (`worker/src/worker.js`) + D1 schema (`worker/schema.sql`).
- **Automated Verification:** Playwright Zero-Trust suite (`tests/security.spec.ts`) and Multi-Viewport Mobile/Landscape suite (`tests/mobile-viewport.spec.ts`).
