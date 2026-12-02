/* RESTU COMPASS - Vite Entry Module (Strict CSP + Zero-Knowledge Security Layer) */

import './styles/01_base.css';
import './styles/11_mobile.css';
import './styles/12_motion.css';
import './styles/mod_dashboard.css';
import './styles/mod_calendar.css';
import './styles/mod_gantt.css';
import './styles/mod_competitions.css';
import './styles/mod_certifications.css';
import './styles/mod_scholarships.css';
import './styles/mod_organizations.css';
import './styles/mod_internships.css';
import './styles/mod_recruitment.css';

import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);
if (typeof window !== 'undefined') {
  window.Chart = Chart;
}

import './security/safeJson.js';
import './security/safeDom.js';
import './security/cryptoVault.js';
import './security/authClient.js';

import './modules/04_database.js';
import './modules/05_store.js';
import './modules/05b_cloud_sync_engine.js';
import './mobile/viewportEngine.js';
import './modules/05c_motion_engine.js';
import './modules/03_core_ui.js';
import './modules/06_mod_dashboard.js';
import './modules/07b_calendar_db_ics.js';
import './modules/07c_xlsx_engine.js';
import './modules/07_mod_calendar.js';
import './modules/08_mod_gantt.js';
import './modules/09a_mod_competitions.js';
import './modules/09b_mod_certifications.js';
import './modules/09c_mod_scholarships.js';
import './modules/09d_mod_organizations.js';
import './modules/09e_mod_internships.js';
import './modules/10_mod_recruitment.js';

if (typeof window !== 'undefined' && !window.__RC_FRAME_BLOCKED) {
  if (window.RC_UI && typeof window.RC_UI.boot === 'function') {
    window.RC_UI.boot();
  }
  if (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    window.addEventListener('load', function () {
      var swUrl = (window.RC_SAFE_DOM && typeof window.RC_SAFE_DOM.toSafeWorkerUrl === 'function')
        ? window.RC_SAFE_DOM.toSafeWorkerUrl('./sw.js')
        : './sw.js';
      navigator.serviceWorker.register(swUrl, { scope: './' }).catch(function () {});
    });
  }
}
