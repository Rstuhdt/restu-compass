/* ==========================================================================
   RESTU COMPASS - MODULE 11: CALENDAR DATABASE, OFFLINE-FIRST PERSISTENCE &
   RFC 5545 .ICS EXPORTER / PARSER / LIVE WEBCAL ENGINE
   Zero External Dependencies | Zero U+2014 Em-Dashes | Zero Native Popups
   ========================================================================== */
(function (global) {
  'use strict';

  var IDB_NAME = 'restu_compass_idb_v2';
  var CUSTOM_EVENTS_KEY = 'rc_custom_calendar_events_v1';
  var DELETED_EVENTS_KEY = 'rc_cal_deleted_event_ids_v1';
  var BACKLOG_KEY = 'rc_tb_backlog_tasks_v1';
  var POMO_KEY = 'rc_tb_pomo_state_v1';
  var FEED_META_KEY = 'rc_cal_feed_meta_v1';
  var PENDING_OPS_KEY = 'rc_cal_pending_ops_v1';

  /* --------------------------------------------------------------------------
     Strict ISO Date Validator (Leap-Year Accurate: 2028-02-29 OK, 2027-02-29 No)
     -------------------------------------------------------------------------- */
  function isValidIsoDate(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    var parts = iso.split('-');
    var y = Number(parts[0]);
    var m = Number(parts[1]);
    var d = Number(parts[2]);
    if (y < 2020 || y > 2040 || m < 1 || m > 12 || d < 1 || d > 31) return false;
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function addDaysISO(isoDate, days) {
    var p = String(isoDate).split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + (days || 0)));
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }

  function addMonthsISO(isoDate, months) {
    var p = String(isoDate).split('-').map(Number);
    var dt = new Date(Date.UTC(p[0], p[1] - 1 + (months || 0), 1));
    var dim = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
    return dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(Math.min(p[2], dim));
  }

  /* ==========================================================================
     PART A: RFC 5545 ICS EXPORTER, PARSER & RRULE EXPANSION ENGINE (RC_ICS)
     ========================================================================== */
  function escICS(str) {
    return String(str == null ? '' : str)
      .replace(/\\/g, '\\\\')
      .replace(/\r\n|\r|\n/g, '\\n')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,');
  }

  function unescICS(str) {
    return String(str == null ? '' : str)
      .replace(/\\n/gi, '\n')
      .replace(/\\,/g, ',')
      .replace(/\\;/g, ';')
      .replace(/\\\\/g, '\\');
  }

  function sanitizeIcsText(str) {
    return String(str == null ? '' : str)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, '');
  }

  function sanitizeIcsUrl(rawUrl) {
    var clean = String(rawUrl || '').replace(/[\r\n\u0000-\u001f\u007f]+/g, '').trim();
    if (!clean) return '';
    if (global.RC_SAFE_DOM && typeof global.RC_SAFE_DOM.sanitizeUrl === 'function') {
      var safe = global.RC_SAFE_DOM.sanitizeUrl(clean, { emptyOnInvalid: true });
      return /^https?:\/\//i.test(safe) ? safe : '';
    }
    return /^https?:\/\//i.test(clean) ? clean : '';
  }

  function utf8Len(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s).length;
    return unescape(encodeURIComponent(s)).length;
  }

  function foldLine(line) {
    var str = String(line || '');
    if (utf8Len(str) <= 75) return str;
    var chars = Array.from(str);
    var out = [];
    var cur = '';
    var curBytes = 0;
    for (var i = 0; i < chars.length; i++) {
      var ch = chars[i];
      var chLen = utf8Len(ch);
      var limit = out.length === 0 ? 75 : 74;
      if (curBytes + chLen > limit && cur.length > 0) {
        out.push(cur);
        cur = ' ' + ch;
        curBytes = 1 + chLen;
      } else {
        cur += ch;
        curBytes += chLen;
      }
    }
    if (cur) out.push(cur);
    return out.join('\r\n');
  }

  function formatDTStampUTC(dateObj) {
    var d = dateObj || new Date();
    return d.getUTCFullYear() + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()) + 'T' +
      pad2(d.getUTCHours()) + pad2(d.getUTCMinutes()) + pad2(d.getUTCSeconds()) + 'Z';
  }

  function minutesToHHMMSS(min) {
    var clamped = Math.max(0, Math.min(1439, Math.round(Number(min) || 0)));
    var h = Math.floor(clamped / 60);
    var m = clamped % 60;
    return pad2(h) + pad2(m) + '00';
  }

  function hhmmToMinutesLocal(str) {
    var parts = String(str || '').trim().split(':');
    if (parts.length < 2) return null;
    var h = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
    return Math.max(0, Math.min(1439, h * 60 + m));
  }

  function buildICS(events, timeboxBlocks, calName) {
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//RESTU COMPASS//Calendar Engine v2.1//ID',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:' + escICS(calName || 'RESTU COMPASS 2026-2031'),
      'X-WR-TIMEZONE:Asia/Jakarta',
      'BEGIN:VTIMEZONE',
      'TZID:Asia/Jakarta',
      'X-LIC-LOCATION:Asia/Jakarta',
      'BEGIN:STANDARD',
      'TZOFFSETFROM:+0700',
      'TZOFFSETTO:+0700',
      'TZNAME:WIB',
      'DTSTART:19700101T000000',
      'END:STANDARD',
      'END:VTIMEZONE'
    ];
    var stamp = formatDTStampUTC(new Date());

    (events || []).forEach(function (ev, idx) {
      if (!ev || ev.deleted_at || ev.deletedAt) return;
      var iso = String(ev.event_date || ev.date || '').slice(0, 10);
      if (!isValidIsoDate(iso)) return;
      var evId = ev.event_id || ev.id || ('EV-' + idx);
      var uid = ev.ics_uid || ev.icsUid || ('rc-ev-' + evId + '@restucompass.app');
      var dateStr = iso.replace(/-/g, '');

      var hasExplicitTime = ev.is_all_day === 0 && Number.isFinite(Number(ev.start_minute));
      var hasStartHourProp = ev.startMinute != null || typeof ev.startHour === 'number' || (typeof ev.startHour === 'string' && ev.startHour.indexOf(':') !== -1);
      var isTimed = hasExplicitTime || (ev.is_all_day !== 1 && hasStartHourProp);

      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + uid);
      lines.push('DTSTAMP:' + stamp);
      lines.push('SEQUENCE:' + (Number(ev.ics_sequence || ev.icsSequence) || 0));

      if (isTimed) {
        var sMin = Number.isFinite(Number(ev.start_minute))
          ? Number(ev.start_minute)
          : (Number.isFinite(Number(ev.startMinute))
            ? Number(ev.startMinute)
            : (typeof ev.startHour === 'number' ? Math.round(ev.startHour * 60) : (hhmmToMinutesLocal(ev.startHour) || 540)));
        var dur = Number(ev.duration_minutes || ev.durationMinutes || ev.durationMin) || 60;
        var endMin = Math.min(1439, sMin + dur);
        lines.push('DTSTART;TZID=Asia/Jakarta:' + dateStr + 'T' + minutesToHHMMSS(sMin));
        lines.push('DTEND;TZID=Asia/Jakarta:' + dateStr + 'T' + minutesToHHMMSS(endMin));
      } else {
        var endBase = String(ev.end_date || ev.endDate || iso).slice(0, 10);
        if (!isValidIsoDate(endBase)) endBase = iso;
        var nextDay = addDaysISO(endBase, 1).replace(/-/g, '');
        lines.push('DTSTART;VALUE=DATE:' + dateStr);
        lines.push('DTEND;VALUE=DATE:' + nextDay);
      }

      var rawTitle = ev.title || ev.program || 'Agenda Karier';
      var summaryText = ev.category && rawTitle.indexOf('[') !== 0 ? ('[' + ev.category + '] ' + rawTitle) : rawTitle;
      lines.push('SUMMARY:' + escICS(summaryText));

      var descParts = [];
      if (ev.description) descParts.push(ev.description);
      else if (ev.detail) descParts.push(ev.detail);
      if (ev.semester) descParts.push('Semester: ' + ev.semester);
      if (ev.source) descParts.push('Sumber: ' + ev.source);
      if (ev.deliverable) descParts.push('Deliverable: ' + ev.deliverable);
      if (ev.auditNote) descParts.push('Audit: ' + ev.auditNote);
      var fullDesc = descParts.filter(Boolean).join(' | ');
      if (fullDesc) lines.push('DESCRIPTION:' + escICS(fullDesc));
      if (ev.location) lines.push('LOCATION:' + escICS(ev.location));
      if (ev.category) lines.push('CATEGORIES:' + escICS(ev.category));
      var safeEvUrl = sanitizeIcsUrl(ev.url);
      if (safeEvUrl) lines.push('URL:' + safeEvUrl);
      lines.push('STATUS:CONFIRMED');

      var alarmMin = ev.alarm_minutes_before !== undefined ? Number(ev.alarm_minutes_before) : 1440;
      if (alarmMin !== 0) {
        lines.push('BEGIN:VALARM');
        lines.push('ACTION:DISPLAY');
        lines.push('DESCRIPTION:' + escICS('Pengingat: ' + rawTitle));
        lines.push('TRIGGER:-PT' + (alarmMin > 0 ? alarmMin : 1440) + 'M');
        lines.push('END:VALARM');
      }
      lines.push('END:VEVENT');
    });

    (timeboxBlocks || []).forEach(function (tb, idx) {
      if (!tb || tb.deleted_at || tb.deletedAt) return;
      var iso = String(tb.block_date || tb.date || '').slice(0, 10);
      if (!isValidIsoDate(iso)) return;
      var dateStr = iso.replace(/-/g, '');
      var tbId = tb.block_id || tb.id || ('TB-' + idx);
      var uid = tb.ics_uid || tb.icsUid || ('rc-tb-' + tbId + '@restucompass.app');
      var startMin = tb.start_minute != null ? Number(tb.start_minute) : (tb.startMinute != null ? Number(tb.startMinute) : 540);
      var durMin = tb.duration_minutes != null ? Number(tb.duration_minutes) : (tb.durationMinutes != null ? Number(tb.durationMinutes) : (tb.durationMin != null ? Number(tb.durationMin) : 60));
      var endMin = Math.min(1380, startMin + Math.max(15, durMin));
      var isDone = Boolean(tb.is_done || tb.completed || tb.done);

      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + uid);
      lines.push('DTSTAMP:' + stamp);
      lines.push('DTSTART;TZID=Asia/Jakarta:' + dateStr + 'T' + minutesToHHMMSS(startMin));
      lines.push('DTEND;TZID=Asia/Jakarta:' + dateStr + 'T' + minutesToHHMMSS(endMin));
      lines.push('SUMMARY:' + escICS('[Timebox] ' + (tb.title || 'Blok Fokus')));
      lines.push('CATEGORIES:' + escICS(tb.category || 'Timeboxing'));
      if (tb.notes) lines.push('DESCRIPTION:' + escICS(tb.notes));
      lines.push('STATUS:' + (isDone ? 'COMPLETED' : 'CONFIRMED'));
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push('DESCRIPTION:' + escICS('Mulai Timebox: ' + (tb.title || 'Blok Fokus')));
      lines.push('TRIGGER:-PT15M');
      lines.push('END:VALARM');
      lines.push('END:VEVENT');
    });

    lines.push('END:VCALENDAR');
    return lines.map(foldLine).join('\r\n') + '\r\n';
  }

  function parseICSDate(val) {
    if (!val) return null;
    if (/^\d{8}$/.test(val)) {
      var isoA = val.slice(0, 4) + '-' + val.slice(4, 6) + '-' + val.slice(6, 8);
      if (!isValidIsoDate(isoA)) return null;
      return { isoDate: isoA, isAllDay: true, minuteOfDay: null };
    }
    var m = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/);
    if (!m) return null;
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), hh = Number(m[4]), mm = Number(m[5]);
    var isoCheck = m[1] + '-' + m[2] + '-' + m[3];
    if (!isValidIsoDate(isoCheck)) return null;
    if (m[7] === 'Z') {
      // Convert UTC -> Asia/Jakarta (UTC+7)
      var dt = new Date(Date.UTC(y, mo - 1, d, hh + 7, mm, 0));
      var wibIso = dt.getUTCFullYear() + '-' + pad2(dt.getUTCMonth() + 1) + '-' + pad2(dt.getUTCDate());
      return {
        isoDate: wibIso,
        isAllDay: false,
        minuteOfDay: dt.getUTCHours() * 60 + dt.getUTCMinutes()
      };
    }
    return {
      isoDate: isoCheck,
      isAllDay: false,
      minuteOfDay: Math.max(0, Math.min(1439, hh * 60 + mm))
    };
  }

  function expandRRuleEvent(baseEv, maxOccurrences) {
    var cap = Math.min(60, Math.max(1, Number(maxOccurrences) || 60));
    if (!baseEv || !baseEv.rrule) return [baseEv];
    var parts = {};
    String(baseEv.rrule).split(';').forEach(function (kv) {
      var idx = kv.indexOf('=');
      if (idx > 0) parts[kv.slice(0, idx).trim().toUpperCase()] = kv.slice(idx + 1).trim().toUpperCase();
    });
    var freq = parts.FREQ || '';
    if (!freq) return [baseEv];
    var interval = Math.max(1, Math.min(12, parseInt(parts.INTERVAL || '1', 10) || 1));
    var count = parts.COUNT ? Math.min(cap, Math.max(1, parseInt(parts.COUNT, 10) || 1)) : null;
    var untilIso = null;
    if (parts.UNTIL) {
      var uParsed = parseICSDate(parts.UNTIL);
      if (uParsed && uParsed.isoDate) untilIso = uParsed.isoDate;
    }
    var targetTotal = count || cap;
    var out = [];
    var baseUid = baseEv.ics_uid || ('rc-imp-' + baseEv.event_date + '-' + String(baseEv.title).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 18));
    var dayMap = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
    var byDays = parts.BYDAY ? parts.BYDAY.split(',').map(function (s) { return dayMap[s.trim()]; }).filter(function (v) { return v !== undefined; }) : null;

    if (freq === 'WEEKLY' && byDays && byDays.length > 0) {
      var pStart = baseEv.event_date.split('-').map(Number);
      var startUtc = new Date(Date.UTC(pStart[0], pStart[1] - 1, pStart[2]));
      var startDow = startUtc.getUTCDay();
      var weekAnchorOffset = -((startDow + 6) % 7); // Monday of start week
      var curWeek = 0;
      while (out.length < targetTotal && curWeek < 120) {
        for (var dowIdx = 0; dowIdx < 7 && out.length < targetTotal; dowIdx++) {
          var isoCand = addDaysISO(baseEv.event_date, weekAnchorOffset + curWeek * 7 * interval + dowIdx);
          if (isoCand < baseEv.event_date) continue;
          if (untilIso && isoCand > untilIso) return out.length ? out : [baseEv];
          var cp = isoCand.split('-').map(Number);
          var candDow = new Date(Date.UTC(cp[0], cp[1] - 1, cp[2])).getUTCDay();
          if (byDays.indexOf(candDow) !== -1) {
            var occ = Object.assign({}, baseEv, {
              event_date: isoCand,
              ics_uid: out.length === 0 ? baseUid : (baseUid + '#r-' + out.length)
            });
            out.push(occ);
          }
        }
        curWeek++;
      }
      return out.length ? out : [baseEv];
    }

    for (var i = 0; i < targetTotal; i++) {
      var nextIso = baseEv.event_date;
      if (i > 0) {
        if (freq === 'DAILY') nextIso = addDaysISO(baseEv.event_date, i * interval);
        else if (freq === 'WEEKLY') nextIso = addDaysISO(baseEv.event_date, i * 7 * interval);
        else if (freq === 'MONTHLY') nextIso = addMonthsISO(baseEv.event_date, i * interval);
        else break;
      }
      if (!isValidIsoDate(nextIso)) continue;
      if (untilIso && nextIso > untilIso) break;
      out.push(Object.assign({}, baseEv, {
        event_date: nextIso,
        ics_uid: i === 0 ? baseUid : (baseUid + '#r-' + i)
      }));
    }
    return out.length ? out : [baseEv];
  }

  function parseICS(rawText, opts) {
    var options = opts || {};
    var unfolded = String(rawText || '').replace(/\r?\n[ \t]/g, '');
    var rawLines = unfolded.split(/\r?\n/);
    var rawEvents = [];
    var cur = null;
    var inAlarm = false;
    var inTimezone = false;

    for (var i = 0; i < rawLines.length; i++) {
      var line = rawLines[i];
      if (!line) continue;
      if (line === 'BEGIN:VTIMEZONE') { inTimezone = true; continue; }
      if (line === 'END:VTIMEZONE') { inTimezone = false; continue; }
      if (inTimezone) continue;
      if (line === 'BEGIN:VALARM') { inAlarm = true; continue; }
      if (line === 'END:VALARM') { inAlarm = false; continue; }
      if (inAlarm) continue;

      if (line === 'BEGIN:VEVENT') { cur = { is_all_day: 1, ics_sequence: 0 }; continue; }
      if (line === 'END:VEVENT' && cur) {
        if (cur.title && cur.event_date && isValidIsoDate(cur.event_date)) {
          rawEvents.push(cur);
        }
        cur = null;
        continue;
      }
      if (!cur) continue;

      var colonIdx = line.indexOf(':');
      if (colonIdx === -1) continue;
      var propPart = line.slice(0, colonIdx);
      var val = line.slice(colonIdx + 1);
      var propName = propPart.split(';')[0].toUpperCase();

      if (propName === 'UID') cur.ics_uid = val.trim();
      else if (propName === 'SUMMARY') cur.title = sanitizeIcsText(unescICS(val)).trim();
      else if (propName === 'DESCRIPTION') cur.description = sanitizeIcsText(unescICS(val)).trim();
      else if (propName === 'LOCATION') cur.location = sanitizeIcsText(unescICS(val)).trim();
      else if (propName === 'CATEGORIES') cur.category = sanitizeIcsText(unescICS(val)).split(',')[0].trim();
      else if (propName === 'URL') cur.url = sanitizeIcsUrl(val);
      else if (propName === 'RRULE') cur.rrule = val.trim();
      else if (propName === 'SEQUENCE') cur.ics_sequence = parseInt(val.trim(), 10) || 0;
      else if (propName === 'DTSTART' || propName === 'DTEND') {
        var parsed = parseICSDate(val.trim());
        if (parsed) {
          if (propName === 'DTSTART') {
            cur.event_date = parsed.isoDate;
            cur.is_all_day = parsed.isAllDay ? 1 : 0;
            cur.start_minute = parsed.minuteOfDay;
          } else {
            cur._endParsed = parsed;
          }
        }
      }
    }

    var finalEvents = [];
    rawEvents.forEach(function (ev, idx) {
      if (ev.is_all_day === 0 && ev._endParsed && ev._endParsed.minuteOfDay != null && ev.start_minute != null) {
        var diff = ev._endParsed.minuteOfDay - ev.start_minute;
        if (diff <= 0 && ev._endParsed.isoDate > ev.event_date) diff += 1440;
        ev.duration_minutes = diff > 0 ? Math.min(720, Math.max(30, Math.round(diff / 30) * 30)) : 60;
      } else if (ev.is_all_day === 0) {
        ev.duration_minutes = 60;
      } else {
        ev.duration_minutes = null;
      }
      if (!ev.ics_uid) {
        ev.ics_uid = 'rc-imp-' + ev.event_date + '-' + idx + '-' + String(ev.title || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14);
      }
      delete ev._endParsed;

      if (options.expandRRule !== false && ev.rrule) {
        var expanded = expandRRuleEvent(ev, options.maxOccurrences || 60);
        expanded.forEach(function (item) { finalEvents.push(item); });
      } else {
        finalEvents.push(ev);
      }
    });

    return finalEvents;
  }

  function auditImportEvents(parsedEvents, existingCustomEvents, seedEvents, existingTimeboxBlocks) {
    var uidSet = new Set();
    (existingCustomEvents || []).forEach(function (e) {
      if (e && !e.deleted_at && !e.deletedAt) {
        uidSet.add(e.ics_uid || e.icsUid || ('rc-ev-' + (e.event_id || e.id) + '@restucompass.app'));
      }
    });
    (existingTimeboxBlocks || []).forEach(function (b) {
      if (b && !b.deleted_at && !b.deletedAt) {
        uidSet.add(b.ics_uid || b.icsUid || ('rc-tb-' + (b.block_id || b.id) + '@restucompass.app'));
      }
    });

    var seedByDate = {};
    (seedEvents || []).forEach(function (ev) {
      if (!ev || !ev.date) return;
      if (!seedByDate[ev.date]) seedByDate[ev.date] = [];
      seedByDate[ev.date].push(ev);
    });
    (existingCustomEvents || []).forEach(function (ev) {
      var d = ev && (ev.date || ev.event_date);
      if (!d || ev.deleted_at || ev.deletedAt) return;
      if (!seedByDate[d]) seedByDate[d] = [];
      seedByDate[d].push(ev);
    });

    var duplicateCount = 0;
    var conflictCount = 0;
    var audited = (parsedEvents || []).map(function (ev) {
      var isDuplicate = !!(ev.ics_uid && uidSet.has(ev.ics_uid));
      if (isDuplicate) duplicateCount++;
      var dateConflicts = seedByDate[ev.event_date] || [];
      if (dateConflicts.length > 0) conflictCount++;
      var canBeTimebox = ev.is_all_day === 0 && ev.start_minute != null && ev.start_minute >= 300 && ev.start_minute < 1380;
      return Object.assign({}, ev, {
        isDuplicate: isDuplicate,
        conflicts: dateConflicts.map(function (c) { return { id: c.id || c.event_id, title: c.title, category: c.category, isCritical: !!c.isCritical }; }),
        canBeTimebox: canBeTimebox
      });
    });

    return {
      events: audited,
      totalCount: audited.length,
      duplicateCount: duplicateCount,
      conflictCount: conflictCount
    };
  }

  /* ==========================================================================
     PART B: WRITE-THROUGH STORAGE, BACKLOG, POMODORO & CLOUD D1 SYNC (RC_CAL_DB)
     ========================================================================== */
  function hasLS() {
    try { return typeof global.localStorage !== 'undefined' && !!global.localStorage; } catch (_) { return false; }
  }

  function lsReadJson(key, fallback) {
    if (!hasLS()) return fallback;
    try {
      var raw = global.localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed !== undefined ? parsed : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function lsWriteJson(key, val) {
    if (!hasLS()) return;
    try { global.localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  var _idbConn = null;
  function openIdb() {
    if (_idbConn) return Promise.resolve(_idbConn);
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise(function (resolve) {
      try {
        var req = indexedDB.open(IDB_NAME);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains('records')) db.createObjectStore('records', { keyPath: 'key' });
          if (!db.objectStoreNames.contains('outbox_queue')) db.createObjectStore('outbox_queue', { keyPath: 'mutation_id' });
          if (!db.objectStoreNames.contains('sync_meta')) db.createObjectStore('sync_meta', { keyPath: 'key' });
        };
        req.onsuccess = function (e) {
          _idbConn = e.target.result;
          resolve(_idbConn);
        };
        req.onerror = function () { resolve(null); };
      } catch (_) {
        resolve(null);
      }
    });
  }

  function writeIdbRecord(table, pk, dataObj, deletedAt) {
    return openIdb().then(function (db) {
      if (!db || !db.objectStoreNames.contains('records')) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('records', 'readwrite');
          tx.objectStore('records').put({
            key: table + ':' + pk,
            table: table,
            pk: pk,
            updated_at: (dataObj && Number(dataObj.updated_at || dataObj.updatedAt)) || Date.now(),
            deleted_at: deletedAt || null,
            data: dataObj
          });
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (_) {
          resolve(false);
        }
      });
    });
  }

  function putIdbOutbox(entry) {
    return openIdb().then(function (db) {
      if (!db || !db.objectStoreNames.contains('outbox_queue')) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('outbox_queue', 'readwrite');
          tx.objectStore('outbox_queue').put(entry);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (_) { resolve(false); }
      });
    });
  }

  function deleteIdbOutbox(mutationId) {
    if (!mutationId) return Promise.resolve();
    return openIdb().then(function (db) {
      if (!db || !db.objectStoreNames.contains('outbox_queue')) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction('outbox_queue', 'readwrite');
          tx.objectStore('outbox_queue').delete(mutationId);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (_) { resolve(false); }
      });
    });
  }

  function getCloudConfig() {
    if (global.RC_SYNC && typeof global.RC_SYNC.getConfig === 'function') {
      return global.RC_SYNC.getConfig() || {};
    }
    return lsReadJson('rc_cloud_sync_config_v1', {}) || {};
  }

  function getDeviceId() {
    if (global.RC_SYNC && typeof global.RC_SYNC.getDeviceId === 'function') {
      return global.RC_SYNC.getDeviceId();
    }
    return lsReadJson('rc_cloud_device_id_v1', 'dev_local') || 'dev_local';
  }

  function isCloudReady() {
    var cfg = getCloudConfig();
    return !!(cfg && cfg.apiUrl && cfg.syncKey && cfg.syncKey.length >= 24);
  }

  function parseGasJson(res) {
    return res.text().then(function (txt) {
      var data = {};
      try { data = JSON.parse(txt); } catch (_) { data = { ok: false, error: 'HTTP ' + res.status }; }
      if (!res.ok || (data && data.ok === false)) {
        var err = new Error((data && data.error) || ('HTTP ' + res.status));
        err.status = (data && data.status) || res.status || 400;
        err.data = data;
        throw err;
      }
      return data;
    });
  }

  function gasApiRequest(method, path, body) {
    var cfg = getCloudConfig();
    var base = String(cfg.apiUrl || '').replace(/\/+$/, '');
    var wsId = cfg.workspaceId || 'ws_restu_hidayat_2026';
    var syncKey = cfg.syncKey || '';
    var devId = getDeviceId();

    function gGet(action, extra) {
      var u = base + '?action=' + encodeURIComponent(action) +
        '&workspace_id=' + encodeURIComponent(wsId) +
        '&sync_key=' + encodeURIComponent(syncKey) +
        '&device_id=' + encodeURIComponent(devId) +
        (extra || '');
      return fetch(u, { method: 'GET', redirect: 'follow' }).then(parseGasJson);
    }

    function gPost(action, payload) {
      var pkt = Object.assign({
        action: action,
        workspace_id: wsId,
        sync_key: syncKey,
        device_id: devId,
        device_name: typeof navigator !== 'undefined' && /Mobi|iPhone|Android/i.test(navigator.userAgent || '') ? 'Mobile PWA' : 'Desktop Browser',
        device_type: typeof navigator !== 'undefined' && /Mobi|iPhone|Android/i.test(navigator.userAgent || '') ? 'mobile' : 'desktop'
      }, payload || {});
      return fetch(base, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(pkt)
      }).then(parseGasJson).then(function (res) {
        if (res && Array.isArray(res.conflicts) && res.conflicts.length > 0 && (!res.accepted || res.accepted.length === 0)) {
          var cErr = new Error(res.conflicts[0].reason || 'stale_timestamp');
          cErr.status = 409;
          cErr.data = res.conflicts[0];
          throw cErr;
        }
        return res;
      });
    }

    var cleanPath = String(path || '').split('?')[0];
    var nowTs = Date.now();

    if (cleanPath === '/api/v1/calendar/range' && method === 'GET') {
      return Promise.all([gGet('snapshot'), gGet('pull', '&since=0')]).then(function (pair) {
        var snap = (pair[0] && pair[0].snapshot) || {};
        var deltas = (pair[1] && pair[1].deltas) || [];
        var delBlocks = [];
        var delEvents = [];
        deltas.forEach(function (d) {
          if (!d || d.op !== 'DELETE') return;
          if (d.table === 'timebox_blocks') delBlocks.push({ block_id: d.pk, deleted_at: (d.data && d.data.deleted_at) || d.created_at });
          if (d.table === 'calendar_events' || d.table === 'custom_calendar_events') {
            delEvents.push({ event_id: d.pk, deleted_at: (d.data && d.data.deleted_at) || d.created_at });
          }
        });
        var ev1 = Array.isArray(snap.calendar_events) ? snap.calendar_events : [];
        var ev2 = Array.isArray(snap.custom_calendar_events) ? snap.custom_calendar_events : [];
        var seenEv = {};
        var combinedEv = [];
        ev1.concat(ev2).forEach(function (ev) {
          var eid = ev && (ev.event_id || ev.id);
          if (eid && !seenEv[eid]) { seenEv[eid] = true; combinedEv.push(ev); }
        });
        return {
          ok: true,
          events: combinedEv,
          blocks: Array.isArray(snap.timebox_blocks) ? snap.timebox_blocks : [],
          backlog: Array.isArray(snap.timebox_backlog_tasks) ? snap.timebox_backlog_tasks : [],
          pomodoro: Array.isArray(snap.pomodoro_sessions) ? snap.pomodoro_sessions : [],
          deleted_blocks: delBlocks,
          deleted_events: delEvents,
          feed_token: '',
          server_time_ms: (pair[0] && pair[0].server_time_ms) || nowTs
        };
      });
    }

    if (cleanPath === '/api/v1/timebox/blocks' && method === 'POST') {
      var tbData = Object.assign({}, body || {}, {
        block_id: (body && (body.block_id || body.id)) || ('TB-' + nowTs),
        ics_uid: (body && body.ics_uid) || ('rc-tb-' + ((body && (body.block_id || body.id)) || nowTs) + '@restucompass.app')
      });
      var mutsPost = [{
        mutation_id: 'gas_tb_' + nowTs + '_' + Math.random().toString(36).slice(2, 5),
        table: 'timebox_blocks',
        pk: tbData.block_id,
        op: 'UPSERT',
        updated_at: Number(tbData.updated_at) || nowTs,
        data: tbData
      }];
      return gPost('push', { mutations: mutsPost }).then(function (r) {
        return { ok: true, block: tbData, cursor: r.new_cursor, server_time_ms: r.server_time_ms || nowTs };
      });
    }

    if (cleanPath.indexOf('/api/v1/timebox/blocks/') === 0 && cleanPath !== '/api/v1/timebox/blocks/batch') {
      var bid = decodeURIComponent(cleanPath.slice('/api/v1/timebox/blocks/'.length));
      if (method === 'PATCH') {
        var patchObj = Object.assign({}, body || {}, { block_id: bid, deleted_at: null });
        return gPost('push', {
          mutations: [{
            mutation_id: 'gas_tbp_' + nowTs,
            table: 'timebox_blocks',
            pk: bid,
            op: 'UPSERT',
            updated_at: (body && body.restore) ? nowTs : (Number(body && body.updated_at) || nowTs),
            data: patchObj
          }]
        }).then(function (r) { return { ok: true, block: patchObj, cursor: r.new_cursor }; });
      }
      if (method === 'DELETE') {
        return gPost('push', {
          mutations: [{
            mutation_id: 'gas_tbd_' + nowTs,
            table: 'timebox_blocks',
            pk: bid,
            op: 'DELETE',
            updated_at: nowTs,
            deleted_at: nowTs,
            data: { block_id: bid, deleted_at: nowTs }
          }]
        }).then(function (r) { return { ok: true, deleted_block_id: bid, cursor: r.new_cursor }; });
      }
    }

    if (cleanPath === '/api/v1/timebox/blocks/batch' && method === 'POST') {
      var blks = Array.isArray(body && body.blocks) ? body.blocks : [];
      var prepMuts = (body && body.replace_date)
        ? gGet('snapshot').then(function (sRes) {
            var oldRows = (sRes && sRes.snapshot && Array.isArray(sRes.snapshot.timebox_blocks)) ? sRes.snapshot.timebox_blocks : [];
            var muts = [];
            oldRows.forEach(function (ob) {
              if (ob && ob.block_date === body.replace_date) {
                muts.push({
                  mutation_id: 'gas_del_' + nowTs + '_' + ob.block_id,
                  table: 'timebox_blocks',
                  pk: ob.block_id,
                  op: 'DELETE',
                  updated_at: nowTs,
                  deleted_at: nowTs,
                  data: { block_id: ob.block_id, deleted_at: nowTs }
                });
              }
            });
            return muts;
          })
        : Promise.resolve([]);
      return prepMuts.then(function (muts) {
        blks.forEach(function (b, idx) {
          var bid2 = b.block_id || b.id || ('TB-' + nowTs + '-' + idx);
          muts.push({
            mutation_id: 'gas_bat_' + nowTs + '_' + idx,
            table: 'timebox_blocks',
            pk: bid2,
            op: 'UPSERT',
            updated_at: Number(b.updated_at) || nowTs,
            data: Object.assign({}, b, { block_id: bid2 })
          });
        });
        return gPost('push', { mutations: muts }).then(function (r) {
          return { ok: true, saved_count: blks.length, blocks: blks, cursor: r.new_cursor };
        });
      });
    }

    if (cleanPath === '/api/v1/calendar/events' && method === 'POST') {
      var eidNew = (body && (body.event_id || body.id)) || ('CAL-USR-' + nowTs);
      var evObj = Object.assign({}, body || {}, { event_id: eidNew });
      return gPost('push', {
        mutations: [{
          mutation_id: 'gas_ev_' + nowTs,
          table: 'calendar_events',
          pk: eidNew,
          op: 'UPSERT',
          updated_at: Number(evObj.updated_at || evObj.updatedAt) || nowTs,
          data: evObj
        }]
      }).then(function (r) { return { ok: true, event: evObj, cursor: r.new_cursor }; });
    }

    if (cleanPath.indexOf('/api/v1/calendar/events/') === 0) {
      var evIdTarget = decodeURIComponent(cleanPath.slice('/api/v1/calendar/events/'.length));
      var isDelEv = method === 'DELETE';
      return gPost('push', {
        mutations: [{
          mutation_id: 'gas_evop_' + nowTs,
          table: 'calendar_events',
          pk: evIdTarget,
          op: isDelEv ? 'DELETE' : 'UPSERT',
          updated_at: nowTs,
          deleted_at: isDelEv ? nowTs : null,
          data: Object.assign({}, body || {}, { event_id: evIdTarget })
        }]
      });
    }

    if (cleanPath === '/api/v1/timebox/backlog' && method === 'POST') {
      var actBl = String((body && body.action) || 'upsert').toLowerCase() === 'delete' ? 'DELETE' : 'UPSERT';
      var blList = Array.isArray(body && body.tasks) ? body.tasks : (body && body.task ? [body.task] : [body]);
      var blMuts = blList.filter(Boolean).map(function (t, i) {
        var tid = t.task_id || t.id || ('TASK-' + nowTs + '-' + i);
        return {
          mutation_id: 'gas_bl_' + nowTs + '_' + i,
          table: 'timebox_backlog_tasks',
          pk: tid,
          op: actBl,
          updated_at: Number(t.updated_at) || nowTs,
          deleted_at: actBl === 'DELETE' ? nowTs : null,
          data: Object.assign({}, t, { task_id: tid })
        };
      });
      return gPost('push', { mutations: blMuts });
    }

    if (cleanPath === '/api/v1/timebox/pomodoro' && method === 'POST') {
      var sid = (body && body.session_id) || ('POMO-' + nowTs);
      return gPost('push', {
        mutations: [{
          mutation_id: 'gas_pom_' + nowTs,
          table: 'pomodoro_sessions',
          pk: sid,
          op: 'UPSERT',
          updated_at: nowTs,
          data: Object.assign({}, body || {}, { session_id: sid })
        }]
      });
    }

    if (cleanPath === '/api/v1/calendar/ics/import' && method === 'POST') {
      var impTarget = (body && body.target === 'timebox') ? 'timebox' : 'calendar';
      var tblImp = impTarget === 'timebox' ? 'timebox_blocks' : 'calendar_events';
      var impEvs = Array.isArray(body && body.events) ? body.events : [];
      var impMuts = impEvs.map(function (ev, i) {
        var pkImp = impTarget === 'timebox'
          ? (ev.block_id || ('TB-ICS-' + nowTs + '-' + i))
          : (ev.event_id || ('EV-ICS-' + nowTs + '-' + i));
        return {
          mutation_id: 'gas_ics_' + nowTs + '_' + i,
          table: tblImp,
          pk: pkImp,
          op: 'UPSERT',
          updated_at: nowTs,
          data: Object.assign({}, ev, impTarget === 'timebox' ? {
            block_id: pkImp,
            block_date: ev.event_date,
            start_minute: ev.start_minute != null ? Number(ev.start_minute) : 540,
            duration_minutes: ev.duration_minutes != null ? Number(ev.duration_minutes) : 60,
            category: ev.category || (body && body.default_category) || 'Kuliah'
          } : {
            event_id: pkImp,
            origin_type: 'ics_import',
            source: 'Import ICS',
            category: ev.category || (body && body.default_category) || 'Kuliah'
          })
        };
      });
      return gPost('push', { mutations: impMuts });
    }

    if (cleanPath === '/api/v1/calendar/feed/rotate') {
      return Promise.reject(new Error('Live WebCal Feed URL membutuhkan Cloudflare Workers (gunakan Export .ics untuk Google Sheets Backend)'));
    }

    return Promise.reject(new Error('Unsupported GAS action: ' + cleanPath));
  }

  function apiRequest(method, path, body) {
    var cfg = getCloudConfig();
    if (!cfg || !cfg.apiUrl || !cfg.syncKey) {
      return Promise.reject(new Error('Cloud Sync belum dipasangkan'));
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return Promise.reject(new Error('Offline'));
    }
    if (cfg.adapter === 'gas') {
      return gasApiRequest(method, path, body);
    }
    var base = String(cfg.apiUrl).replace(/\/+$/, '');
    var opts = {
      method: method,
      mode: 'cors',
      headers: {
        'Content-Type': 'application/json',
        'X-RC-Workspace': cfg.workspaceId || 'ws_restu_hidayat_2026',
        'X-RC-Sync-Key': cfg.syncKey,
        'X-RC-Device-ID': getDeviceId()
      }
    };
    if (body !== undefined && method !== 'GET') {
      opts.body = JSON.stringify(body);
    }
    return fetch(base + path, opts).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var err = new Error(data.error || ('HTTP ' + res.status));
          err.status = res.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  /* ---- Pending Outbox Queue (Survives Offline + Browser Reload) ---- */
  function getPendingOps() {
    var list = lsReadJson(PENDING_OPS_KEY, []);
    return Array.isArray(list) ? list : [];
  }

  function savePendingOps(list) {
    lsWriteJson(PENDING_OPS_KEY, Array.isArray(list) ? list : []);
  }

  function enqueuePendingOp(method, path, body, table, pk, opType) {
    var ops = getPendingOps();
    var opId = 'calop_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    var entry = {
      id: opId,
      mutation_id: opId,
      method: method,
      path: path,
      body: body,
      table: table || 'timebox_blocks',
      pk: pk || opId,
      op: opType || 'UPSERT',
      updated_at: Date.now(),
      data: body
    };
    // Coalesce pending PATCH updates to same path
    if (method === 'PATCH') {
      ops = ops.filter(function (x) { return !(x.method === 'PATCH' && x.path === path); });
    }
    ops.push(entry);
    savePendingOps(ops);
    putIdbOutbox({
      mutation_id: opId,
      table: entry.table,
      pk: entry.pk,
      op: entry.op,
      updated_at: entry.updated_at,
      data: entry.data
    });
    return entry;
  }

  function dequeuePendingOp(opId) {
    var ops = getPendingOps().filter(function (x) { return x.id !== opId; });
    savePendingOps(ops);
    deleteIdbOutbox(opId);
  }

  var _flushingPromise = null;
  function flushPendingOps() {
    if (!isCloudReady()) return Promise.resolve({ flushed: 0 });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve({ flushed: 0, offline: true });
    if (_flushingPromise) return _flushingPromise;

    if (getPendingOps().length === 0) return Promise.resolve({ flushed: 0 });

    _flushingPromise = (async function () {
      var flushed = 0;
      try {
        while (isCloudReady() && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
          var currentOps = getPendingOps();
          if (currentOps.length === 0) break;
          var op = currentOps[0];
          try {
            var res = await apiRequest(op.method, op.path, op.body);
            if (res && res.feed_token) saveFeedMeta({ feed_token: res.feed_token });
            dequeuePendingOp(op.id);
            flushed++;
          } catch (err) {
            if (err && err.status === 409) {
              var cLogs = lsReadJson('rc_cal_conflict_log_v1', []);
              if (!Array.isArray(cLogs)) cLogs = [];
              cLogs.unshift({
                id: op.id,
                table: op.table,
                pk: op.pk,
                reason: (err.data && err.data.reason) || 'stale_timestamp',
                local_updated_at: op.updated_at,
                server_record: (err.data && (err.data.block || err.data.event || err.data.server_record)) || null,
                resolved_at: Date.now()
              });
              lsWriteJson('rc_cal_conflict_log_v1', cLogs.slice(0, 50));
            }
            if (err && err.status >= 400 && err.status < 500 && err.status !== 408 && err.status !== 429) {
              dequeuePendingOp(op.id);
            } else {
              break;
            }
          }
        }
      } finally {
        _flushingPromise = null;
      }
      return { flushed: flushed };
    })();

    return _flushingPromise;
  }

  function sendOrQueue(method, path, body, table, pk, opType) {
    var queued = enqueuePendingOp(method, path, body, table, pk, opType);
    if (!isCloudReady() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      return Promise.resolve({ ok: true, queued: true, id: queued.id });
    }
    return flushPendingOps();
  }

  /* ---- Persistent Backlog Tasks ---- */
  var _backlogCache = null;
  function loadBacklogFromStorage() {
    var list = lsReadJson(BACKLOG_KEY, []);
    _backlogCache = Array.isArray(list) ? list : [];
    return _backlogCache;
  }

  function saveBacklogLocal(list) {
    _backlogCache = Array.isArray(list) ? list : [];
    lsWriteJson(BACKLOG_KEY, _backlogCache);
  }

  function getBacklogTasks(includeArchived) {
    if (_backlogCache === null) loadBacklogFromStorage();
    return _backlogCache.filter(function (t) {
      if (!t || t.deleted_at) return false;
      if (!includeArchived && t.status === 'archived') return false;
      return true;
    }).sort(function (a, b) {
      if ((a.sort_order || 0) !== (b.sort_order || 0)) return (a.sort_order || 0) - (b.sort_order || 0);
      return (b.updated_at || 0) - (a.updated_at || 0);
    });
  }

  function addBacklogTask(taskInput) {
    if (!taskInput || !String(taskInput.title || '').trim()) return null;
    if (_backlogCache === null) loadBacklogFromStorage();
    var now = Date.now();
    var task = {
      task_id: taskInput.task_id || ('TASK-' + now + '-' + Math.random().toString(36).slice(2, 6)),
      title: String(taskInput.title).trim(),
      category: String(taskInput.category || 'Timeboxing'),
      estimated_minutes: Math.max(15, Math.min(480, Number(taskInput.estimated_minutes || taskInput.estimatedMinutes) || 60)),
      due_date: String(taskInput.due_date || ''),
      status: String(taskInput.status || 'inbox'),
      scheduled_block_id: String(taskInput.scheduled_block_id || ''),
      linked_entity_id: String(taskInput.linked_entity_id || ''),
      sort_order: Number.isFinite(Number(taskInput.sort_order)) ? Number(taskInput.sort_order) : 0,
      updated_at: now,
      deleted_at: null
    };
    _backlogCache.unshift(task);
    saveBacklogLocal(_backlogCache);
    writeIdbRecord('timebox_backlog_tasks', task.task_id, task, null);
    sendOrQueue('POST', '/api/v1/timebox/backlog', { action: 'upsert', task: task }, 'timebox_backlog_tasks', task.task_id, 'UPSERT');
    return task;
  }

  function markBacklogScheduled(taskId, blockId) {
    if (!taskId) return null;
    if (_backlogCache === null) loadBacklogFromStorage();
    var now = Date.now();
    var found = null;
    _backlogCache = _backlogCache.map(function (t) {
      if (t && t.task_id === taskId) {
        found = Object.assign({}, t, {
          status: 'scheduled',
          scheduled_block_id: blockId || '',
          updated_at: now
        });
        return found;
      }
      return t;
    });
    if (found) {
      saveBacklogLocal(_backlogCache);
      writeIdbRecord('timebox_backlog_tasks', taskId, found, null);
      sendOrQueue('POST', '/api/v1/timebox/backlog', { action: 'upsert', task: found }, 'timebox_backlog_tasks', taskId, 'UPSERT');
    }
    return found;
  }

  function unscheduleBacklogTask(taskId) {
    if (!taskId) return null;
    if (_backlogCache === null) loadBacklogFromStorage();
    var now = Date.now();
    var found = null;
    _backlogCache = _backlogCache.map(function (t) {
      if (t && t.task_id === taskId) {
        found = Object.assign({}, t, { status: 'inbox', scheduled_block_id: '', updated_at: now });
        return found;
      }
      return t;
    });
    if (found) {
      saveBacklogLocal(_backlogCache);
      writeIdbRecord('timebox_backlog_tasks', taskId, found, null);
      sendOrQueue('POST', '/api/v1/timebox/backlog', { action: 'upsert', task: found }, 'timebox_backlog_tasks', taskId, 'UPSERT');
    }
    return found;
  }

  function deleteBacklogTask(taskId) {
    if (!taskId) return;
    if (_backlogCache === null) loadBacklogFromStorage();
    var now = Date.now();
    _backlogCache = _backlogCache.filter(function (t) { return t && t.task_id !== taskId; });
    saveBacklogLocal(_backlogCache);
    writeIdbRecord('timebox_backlog_tasks', taskId, { task_id: taskId, deleted_at: now, updated_at: now }, now);
    sendOrQueue('POST', '/api/v1/timebox/backlog', { action: 'delete', task: { task_id: taskId, deleted_at: now } }, 'timebox_backlog_tasks', taskId, 'DELETE');
  }

  /* ---- Persistent Custom Calendar Events + Deleted Tombstones ---- */
  function getDeletedEventMap() {
    var m = lsReadJson(DELETED_EVENTS_KEY, {});
    return m && typeof m === 'object' ? m : {};
  }

  function getCustomEvents() {
    var list = lsReadJson(CUSTOM_EVENTS_KEY, []);
    var delMap = getDeletedEventMap();
    if (!Array.isArray(list)) return [];
    return list.filter(function (e) {
      if (!e || e.deleted_at || e.deletedAt) return false;
      var id = e.id || e.event_id;
      if (id && delMap[id] && (!e.updatedAt || delMap[id] >= Number(e.updatedAt))) return false;
      return true;
    });
  }

  function saveCustomEventsLocal(list) {
    lsWriteJson(CUSTOM_EVENTS_KEY, Array.isArray(list) ? list : []);
  }

  function normalizeCalendarEventForClient(ev) {
    var iso = String(ev.event_date || ev.date || '2027-01-06').slice(0, 10);
    var p = iso.split('-').map(Number);
    var id = ev.id || ev.event_id || ('CAL-USR-' + Date.now());
    var isAllDay = ev.is_all_day === 0 ? 0 : (ev.isAllDay === false ? 0 : 1);
    return {
      id: id,
      event_id: id,
      ics_uid: ev.ics_uid || ev.icsUid || ('rc-ev-' + id + '@restucompass.app'),
      origin_type: ev.origin_type || 'user',
      date: iso,
      event_date: iso,
      end_date: ev.end_date || '',
      year: p[0],
      month: p[1],
      day: p[2],
      is_all_day: isAllDay,
      startTime: ev.startTime || (ev.start_minute != null ? (String(Math.floor(Number(ev.start_minute) / 60)).padStart(2, '0') + ':' + String(Number(ev.start_minute) % 60).padStart(2, '0')) : ''),
      start_minute: ev.start_minute != null ? Number(ev.start_minute) : (ev.startMinute != null ? Number(ev.startMinute) : null),
      durationMinutes: ev.durationMinutes != null ? Number(ev.durationMinutes) : (ev.duration_minutes != null ? Number(ev.duration_minutes) : 60),
      duration_minutes: ev.duration_minutes != null ? Number(ev.duration_minutes) : (ev.durationMinutes != null ? Number(ev.durationMinutes) : null),
      semester: ev.semester || '',
      source: ev.source || 'Restu Pribadi',
      category: ev.category || 'Lomba',
      program: ev.title,
      title: String(ev.title || 'Agenda Karier').trim(),
      detail: String(ev.detail || ev.description || '').trim(),
      description: String(ev.description || ev.detail || '').trim(),
      deliverable: String(ev.deliverable || '').trim(),
      location: String(ev.location || '').trim(),
      url: String(ev.url || '').trim(),
      rrule: String(ev.rrule || '').trim(),
      urgency: Number(ev.urgency) || 4,
      impact: Number(ev.impact) || 4,
      tracks: Array.isArray(ev.tracks) && ev.tracks.length ? ev.tracks : ['TRACK_1', 'TRACK_2', 'TRACK_3', 'TRACK_4'],
      isCritical: Number(ev.urgency) >= 5,
      auditNote: ev.auditNote || '',
      ics_sequence: Number(ev.ics_sequence) || 0,
      updatedAt: Number(ev.updatedAt || ev.updated_at) || Date.now(),
      origin: ev.origin || (ev.origin_type === 'auto-xlsx' ? 'auto-xlsx' : ''),
      batchId: ev.batchId || '',
      linkedEntity: ev.linkedEntity || null,
      strategy: ev.strategy || '',
      isRoutine: Boolean(ev.isRoutine),
      isPrep: Boolean(ev.isPrep),
      movable: ev.movable !== false,
      isCustom: true
    };
  }

  function upsertCustomEvent(evObj) {
    if (!evObj || !evObj.title || !isValidIsoDate(String(evObj.date || evObj.event_date || ''))) return null;
    var norm = normalizeCalendarEventForClient(evObj);
    var list = getCustomEvents().filter(function (x) { return (x.id || x.event_id) !== norm.id; });
    list.push(norm);
    saveCustomEventsLocal(list);
    var delMap = getDeletedEventMap();
    if (delMap[norm.id]) { delete delMap[norm.id]; lsWriteJson(DELETED_EVENTS_KEY, delMap); }
    writeIdbRecord('calendar_events', norm.id, norm, null);
    sendOrQueue('POST', '/api/v1/calendar/events', norm, 'calendar_events', norm.id, 'UPSERT');
    return norm;
  }

  function deleteCustomEvent(id) {
    if (!id) return;
    var now = Date.now();
    var list = getCustomEvents().filter(function (e) { return (e.id || e.event_id) !== id; });
    saveCustomEventsLocal(list);
    var delMap = getDeletedEventMap();
    delMap[id] = now;
    lsWriteJson(DELETED_EVENTS_KEY, delMap);
    writeIdbRecord('calendar_events', id, { event_id: id, deleted_at: now, updated_at: now }, now);
    sendOrQueue('DELETE', '/api/v1/calendar/events/' + encodeURIComponent(id), undefined, 'calendar_events', id, 'DELETE');
  }

  /* ---- Write-Through Timebox Block Hooks (0ms Instant & 600ms Debounced) ---- */
  function toApiBlock(blk) {
    return {
      block_id: blk.id,
      ics_uid: blk.icsUid || ('rc-tb-' + blk.id + '@restucompass.app'),
      block_date: blk.date,
      start_minute: Number(blk.startMinute) || 540,
      duration_minutes: Number(blk.durationMinutes || blk.durationMin) || 60,
      title: blk.title || 'Blok Fokus',
      category: blk.category || 'Timeboxing',
      priority: Number(blk.priority) || 3,
      linked_task_id: blk.linkedTaskId || '',
      linked_event_id: blk.linkedEventId || '',
      linked_entity_id: blk.linkedEventId || '',
      is_done: blk.completed ? 1 : 0,
      done_at: blk.doneAt || (blk.completed ? Date.now() : null),
      focus_seconds_logged: Number(blk.focusSecondsLogged) || 0,
      focus_minutes_logged: Math.round((Number(blk.focusSecondsLogged) || 0) / 60),
      notes: blk.notes || '',
      alarm_minutes_before: Number(blk.alarmMinutesBefore) || 15,
      updated_at: Number(blk.updatedAt) || Date.now()
    };
  }

  var _patchTimers = {};
  function onTimeboxAdded(blk) {
    if (!blk || !blk.id) return;
    var apiBlk = toApiBlock(blk);
    writeIdbRecord('timebox_blocks', blk.id, apiBlk, null);
    if (blk.linkedTaskId) {
      markBacklogScheduled(blk.linkedTaskId, blk.id);
    }
    sendOrQueue('POST', '/api/v1/timebox/blocks', apiBlk, 'timebox_blocks', blk.id, 'UPSERT');
  }

  function onTimeboxUpdated(blk, immediate) {
    if (!blk || !blk.id) return;
    var apiBlk = toApiBlock(blk);
    writeIdbRecord('timebox_blocks', blk.id, apiBlk, null);
    if (immediate) {
      if (_patchTimers[blk.id]) { clearTimeout(_patchTimers[blk.id]); delete _patchTimers[blk.id]; }
      sendOrQueue('PATCH', '/api/v1/timebox/blocks/' + encodeURIComponent(blk.id), apiBlk, 'timebox_blocks', blk.id, 'UPSERT');
      return;
    }
    if (_patchTimers[blk.id]) clearTimeout(_patchTimers[blk.id]);
    _patchTimers[blk.id] = setTimeout(function () {
      delete _patchTimers[blk.id];
      sendOrQueue('PATCH', '/api/v1/timebox/blocks/' + encodeURIComponent(blk.id), apiBlk, 'timebox_blocks', blk.id, 'UPSERT');
    }, 600);
  }

  function onTimeboxDeleted(blk, unscheduleTask) {
    var id = typeof blk === 'string' ? blk : (blk && blk.id);
    if (!id) return;
    if (_patchTimers[id]) { clearTimeout(_patchTimers[id]); delete _patchTimers[id]; }
    var now = Date.now();
    writeIdbRecord('timebox_blocks', id, { block_id: id, deleted_at: now, updated_at: now }, now);
    if (unscheduleTask && blk && blk.linkedTaskId) {
      unscheduleBacklogTask(blk.linkedTaskId);
    }
    var q = unscheduleTask ? '?unschedule_task=1' : '';
    sendOrQueue('DELETE', '/api/v1/timebox/blocks/' + encodeURIComponent(id) + q, undefined, 'timebox_blocks', id, 'DELETE');
  }

  function onTimeboxRestored(blk) {
    if (!blk || !blk.id) return;
    var apiBlk = Object.assign(toApiBlock(blk), { deleted_at: null, restore: true, updated_at: Date.now() });
    writeIdbRecord('timebox_blocks', blk.id, apiBlk, null);
    sendOrQueue('PATCH', '/api/v1/timebox/blocks/' + encodeURIComponent(blk.id), apiBlk, 'timebox_blocks', blk.id, 'UPSERT');
  }

  function onTimeboxBatch(blocks, replaceDate, source) {
    var list = (blocks || []).map(toApiBlock);
    list.forEach(function (apiBlk) {
      writeIdbRecord('timebox_blocks', apiBlk.block_id, apiBlk, null);
    });
    sendOrQueue('POST', '/api/v1/timebox/blocks/batch', {
      blocks: list,
      replace_date: replaceDate || null,
      source: source || 'batch'
    }, 'timebox_blocks', 'batch_' + Date.now(), 'UPSERT');
  }

  /* ---- Pomodoro State & Sessions ---- */
  function loadPomodoroState() {
    return lsReadJson(POMO_KEY, null);
  }

  function savePomodoroState(st) {
    lsWriteJson(POMO_KEY, st);
    if (st && st.sessionId) {
      var row = {
        session_id: st.sessionId,
        block_id: st.blockId || '',
        session_date: st.sessionDate || '2027-01-06',
        started_at: st.startedAt || Date.now(),
        ended_at: st.endedAt || null,
        planned_seconds: Number(st.totalSec) || 1500,
        actual_seconds: Number(st.actualSeconds) || 0,
        status: st.status || (st.running ? 'running' : 'paused'),
        updated_at: Date.now()
      };
      writeIdbRecord('pomodoro_sessions', row.session_id, row, null);
    }
  }

  function pushPomodoroSession(sessionObj) {
    if (!sessionObj || !sessionObj.session_id) return;
    writeIdbRecord('pomodoro_sessions', sessionObj.session_id, sessionObj, null);
    sendOrQueue('POST', '/api/v1/timebox/pomodoro', sessionObj, 'pomodoro_sessions', sessionObj.session_id, 'UPSERT');
  }

  /* ---- Live WebCal Feed URL & Token Rotation ---- */
  function getFeedMeta() {
    return lsReadJson(FEED_META_KEY, {}) || {};
  }

  function saveFeedMeta(patch) {
    var next = Object.assign({}, getFeedMeta(), patch || {});
    lsWriteJson(FEED_META_KEY, next);
    return next;
  }

  function getLiveFeedUrl() {
    var cfg = getCloudConfig();
    var meta = getFeedMeta();
    if (!cfg.apiUrl || !meta.feed_token) return '';
    return String(cfg.apiUrl).replace(/\/+$/, '') + '/api/v1/calendar/feed/' + meta.feed_token + '.ics';
  }

  function rotateFeedToken() {
    if (!isCloudReady()) {
      return Promise.reject(new Error('Hubungkan Cloud Sync di Profil sebelum mengaktifkan Live WebCal Feed'));
    }
    return apiRequest('POST', '/api/v1/calendar/feed/rotate', {}).then(function (res) {
      if (res && res.feed_token) {
        saveFeedMeta({ feed_token: res.feed_token, rotated_at: res.rotated_at || Date.now() });
      }
      return {
        ok: true,
        feed_token: res.feed_token,
        feed_url: getLiveFeedUrl(),
        rotated_at: res.rotated_at
      };
    });
  }

  /* ---- Batch Import .ics (Calendar or Timebox) ---- */
  function importICSBatch(parsedEvents, opts) {
    var options = opts || {};
    var target = options.target === 'timebox' ? 'timebox' : 'calendar';
    var mode = options.mode === 'update' ? 'update' : 'skip';
    var defCat = options.defaultCategory || 'Kuliah';
    var conflictCount = Number(options.conflictCount) || 0;
    var store = options.store || global.RC_STORE;
    var now = Date.now();

    var localInserted = 0;
    var localUpdated = 0;
    var localSkipped = 0;

    if (target === 'timebox' && store) {
      var stNow = store.getState ? store.getState() : { timeboxBlocks: [] };
      var existingUidBlocks = {};
      (stNow.timeboxBlocks || []).forEach(function (b) {
        existingUidBlocks[b.icsUid || ('rc-tb-' + b.id + '@restucompass.app')] = b;
      });
      var toBatch = [];
      var queuedImp = [];
      (parsedEvents || []).forEach(function (ev, idx) {
        if (!ev || !ev.title || !isValidIsoDate(ev.event_date)) return;
        var uid = ev.ics_uid || ('rc-tb-ics-' + ev.event_date + '-' + idx);
        var found = existingUidBlocks[uid];
        if (found && mode === 'skip') { localSkipped++; return; }
        var sm = ev.start_minute != null ? Number(ev.start_minute) : 540;
        sm = Math.max(300, Math.min(1350, sm));
        var dm = ev.duration_minutes != null ? Number(ev.duration_minutes) : 60;
        if (sm + dm > 1380) dm = Math.max(30, 1380 - sm);
        var assignedBlkId = found ? found.id : ('TB-ICS-' + now + '-' + idx);
        queuedImp.push({ ev: ev, block_id: assignedBlkId });
        if (found) {
          store.updateTimeboxBlock(found.id, {
            date: ev.event_date,
            startMinute: sm,
            durationMinutes: dm,
            title: ev.title,
            category: ev.category || defCat,
            notes: ev.description || ev.location || '',
            updatedAt: now
          });
          localUpdated++;
        } else {
          var created = store.addTimeboxBlock({
            id: assignedBlkId,
            icsUid: uid,
            date: ev.event_date,
            startMinute: sm,
            durationMinutes: dm,
            title: ev.title,
            category: ev.category || defCat,
            notes: ev.description || ev.location || '',
            completed: false,
            updatedAt: now
          });
          if (created) toBatch.push(toApiBlock(created));
          localInserted++;
        }
      });
    } else {
      var curEvs = getCustomEvents();
      var byUid = {};
      curEvs.forEach(function (e, idx) {
        var u = e.ics_uid || ('rc-ev-' + (e.id || e.event_id) + '@restucompass.app');
        byUid[u] = { item: e, idx: idx };
      });
      var queuedEvMap = {};
      (parsedEvents || []).forEach(function (ev, idx) {
        if (!ev || !ev.title || !isValidIsoDate(ev.event_date)) return;
        var uid = ev.ics_uid || ('rc-imp-' + ev.event_date + '-' + idx);
        var found = byUid[uid];
        if (found && mode === 'skip') { localSkipped++; return; }
        var assignedEvId = found ? (found.item.id || found.item.event_id) : ('EV-ICS-' + now + '-' + idx);
        queuedEvMap[uid] = assignedEvId;
        var obj = normalizeCalendarEventForClient({
          id: assignedEvId,
          ics_uid: uid,
          origin_type: 'ics_import',
          title: ev.title,
          event_date: ev.event_date,
          end_date: ev.end_date || '',
          is_all_day: ev.is_all_day === 0 ? 0 : 1,
          start_minute: ev.start_minute,
          duration_minutes: ev.duration_minutes,
          category: ev.category || defCat,
          source: 'Import ICS',
          location: ev.location || '',
          description: ev.description || '',
          url: ev.url || '',
          rrule: ev.rrule || '',
          ics_sequence: found ? ((Number(found.item.ics_sequence) || 0) + 1) : (Number(ev.ics_sequence) || 0),
          updatedAt: now
        });
        if (found) {
          curEvs[found.idx] = obj;
          localUpdated++;
        } else {
          curEvs.push(obj);
          byUid[uid] = { item: obj, idx: curEvs.length - 1 };
          localInserted++;
        }
        writeIdbRecord('calendar_events', obj.id, obj, null);
      });
      saveCustomEventsLocal(curEvs);
    }

    var queuedBlkMap = {};
    if (typeof queuedImp !== 'undefined' && Array.isArray(queuedImp)) {
      queuedImp.forEach(function (q) { if (q.ev && q.ev.ics_uid) queuedBlkMap[q.ev.ics_uid] = q.block_id; });
    }
    var cloudPayload = {
      filename: options.filename || 'import.ics',
      events: (parsedEvents || []).map(function (ev, idx) {
        var uid = ev.ics_uid || ('rc-tb-ics-' + ev.event_date + '-' + idx);
        return {
          block_id: queuedBlkMap[uid] || undefined,
          event_id: (typeof queuedEvMap !== 'undefined' && queuedEvMap[uid]) ? queuedEvMap[uid] : undefined,
          ics_uid: ev.ics_uid,
          title: ev.title,
          event_date: ev.event_date,
          end_date: ev.end_date || '',
          is_all_day: ev.is_all_day === 0 ? 0 : 1,
          start_minute: ev.start_minute,
          duration_minutes: ev.duration_minutes,
          category: ev.category || defCat,
          location: ev.location || '',
          description: ev.description || '',
          url: ev.url || '',
          rrule: ev.rrule || '',
          ics_sequence: ev.ics_sequence || 0
        };
      }),
      mode: mode,
      target: target,
      default_category: defCat,
      conflict_count: conflictCount
    };

    var syncPromise = sendOrQueue('POST', '/api/v1/calendar/ics/import', cloudPayload, 'calendar_events', 'ics_' + now, 'UPSERT');
    return {
      insertedCount: localInserted,
      updatedCount: localUpdated,
      skippedDuplicateCount: localSkipped,
      syncPromise: syncPromise
    };
  }

  /* ---- Remote Pull & Merge into Local Store/Cache ---- */
  var _syncInFlight = null;
  var _suppressRehydrateEvent = false;
  function syncFromCloud(opts) {
    if (!isCloudReady()) return Promise.resolve({ ok: false, reason: 'unconfigured' });
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve({ ok: false, reason: 'offline' });
    if (_syncInFlight) return _syncInFlight;

    _syncInFlight = (async function () {
      try {
        await flushPendingOps();
        var data = await apiRequest('GET', '/api/v1/calendar/range?from=2026-01-01&to=2032-12-31');
        if (!data || !data.ok) return { ok: false };
        var changed = false;

        if (data.feed_token) {
          var prevMeta = getFeedMeta();
          if (prevMeta.feed_token !== data.feed_token) {
            saveFeedMeta({ feed_token: data.feed_token });
          }
        }

        // Pull sync_changelog deletes via RC_SYNC if available too, plus reconcile timebox_blocks
        var store = global.RC_STORE;
        if (store && typeof store.getState === 'function' && Array.isArray(data.blocks)) {
          var curSt = store.getState();
          var localById = {};
          (curSt.timeboxBlocks || []).forEach(function (b) { localById[b.id] = b; });

          var remoteMap = {};
          var pendingIds = {};
          getPendingOps().forEach(function (op) {
            if (op.table === 'timebox_blocks' && op.pk) pendingIds[op.pk] = op.op;
          });

          var remoteDelBlocks = {};
          (data.deleted_blocks || []).forEach(function (dbk) {
            if (dbk && dbk.block_id) remoteDelBlocks[dbk.block_id] = Number(dbk.deleted_at) || 1;
          });

          var nextBlocks = [];
          data.blocks.forEach(function (rb) {
            if (!rb || rb.deleted_at) return;
            remoteMap[rb.block_id] = true;
            var lb = localById[rb.block_id];
            if (lb && Number(lb.updatedAt || 0) > Number(rb.updated_at || 0)) {
              nextBlocks.push(lb);
              return;
            }
            var mergedBlk = {
              id: rb.block_id,
              icsUid: rb.ics_uid,
              date: rb.block_date,
              startMinute: Number(rb.start_minute),
              durationMinutes: Number(rb.duration_minutes),
              title: rb.title,
              category: rb.category,
              priority: Number(rb.priority) || 3,
              notes: rb.notes || '',
              completed: Number(rb.is_done) === 1,
              doneAt: rb.done_at || null,
              focusSecondsLogged: Number(rb.focus_seconds_logged) || 0,
              linkedTaskId: rb.linked_task_id || null,
              linkedEventId: rb.linked_event_id || rb.linked_entity_id || null,
              alarmMinutesBefore: Number(rb.alarm_minutes_before) || 15,
              updatedAt: Number(rb.updated_at) || Date.now()
            };
            if (!lb || lb.updatedAt !== mergedBlk.updatedAt || lb.completed !== mergedBlk.completed || lb.startMinute !== mergedBlk.startMinute || lb.durationMinutes !== mergedBlk.durationMinutes || lb.title !== mergedBlk.title || lb.notes !== mergedBlk.notes) {
              changed = true;
            }
            nextBlocks.push(mergedBlk);
          });

          // Preserve local blocks unless deleted remotely (tombstone) or pending delete
          (curSt.timeboxBlocks || []).forEach(function (lb) {
            if (remoteMap[lb.id]) return;
            if (pendingIds[lb.id] === 'DELETE') return;
            var delTs = remoteDelBlocks[lb.id];
            if (delTs && delTs >= Number(lb.updatedAt || 0)) {
              changed = true;
              return;
            }
            nextBlocks.push(lb);
          });

          if (changed) {
            var exp = JSON.parse(store.getSnap());
            exp.state.timeboxBlocks = nextBlocks;
            _suppressRehydrateEvent = true;
            try { store.applySnap(exp); } finally { _suppressRehydrateEvent = false; }
          }
        }

        // Reconcile Backlog Tasks
        if (Array.isArray(data.backlog)) {
          var delBlPending = {};
          getPendingOps().forEach(function (op) {
            if (op.table === 'timebox_backlog_tasks' && op.op === 'DELETE') delBlPending[op.pk] = true;
          });
          var remoteBl = data.backlog.filter(function (t) { return t && !t.deleted_at && !delBlPending[t.task_id]; });
          var curBlJson = JSON.stringify(getBacklogTasks(true));
          var newBlJson = JSON.stringify(remoteBl);
          if (curBlJson !== newBlJson && (remoteBl.length > 0 || getBacklogTasks(true).length > 0)) {
            saveBacklogLocal(remoteBl);
            changed = true;
          }
        }

        // Reconcile Custom Calendar Events + Delete tombstones
        if (Array.isArray(data.events)) {
          var delEvMap = getDeletedEventMap();
          var remoteDelEvs = {};
          (data.deleted_events || []).forEach(function (dev) {
            if (dev && dev.event_id) {
              remoteDelEvs[dev.event_id] = Number(dev.deleted_at) || 1;
              if (!delEvMap[dev.event_id] || Number(dev.deleted_at) > delEvMap[dev.event_id]) {
                delEvMap[dev.event_id] = Number(dev.deleted_at);
              }
            }
          });
          lsWriteJson(DELETED_EVENTS_KEY, delEvMap);

          var pendingUpsertEv = {};
          getPendingOps().forEach(function (op) {
            if (op.table === 'calendar_events' && op.op === 'UPSERT') pendingUpsertEv[op.pk] = true;
          });
          var remoteEvIds = {};
          var mergedEvs = [];
          data.events.forEach(function (re) {
            if (!re || re.deleted_at) return;
            if (delEvMap[re.event_id] && delEvMap[re.event_id] >= Number(re.updated_at || 0)) return;
            remoteEvIds[re.event_id] = true;
            mergedEvs.push(normalizeCalendarEventForClient(re));
          });
          getCustomEvents().forEach(function (le) {
            var eid = le.id || le.event_id;
            if (remoteEvIds[eid]) return;
            var remDel = remoteDelEvs[eid];
            if (remDel && remDel >= Number(le.updatedAt || 0) && !pendingUpsertEv[eid]) return;
            if (pendingUpsertEv[eid] || !remDel) mergedEvs.push(le);
          });
          var prevEvStr = JSON.stringify(getCustomEvents());
          var nextEvStr = JSON.stringify(mergedEvs);
          if (prevEvStr !== nextEvStr) {
            saveCustomEventsLocal(mergedEvs);
            changed = true;
          }
        }

        if (changed && typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('rc:cal:remote-updated', { detail: { at: Date.now() } }));
        }
        return { ok: true, changed: changed };
      } catch (err) {
        return { ok: false, error: err && err.message ? err.message : 'sync_error' };
      } finally {
        _syncInFlight = null;
      }
    })();

    return _syncInFlight;
  }

  /* ---- 5-Second Apple Undo Snackbar (Zero Native confirm/alert) ---- */
  var _undoTimer = null;
  function dismissUndoToast() {
    if (_undoTimer) { clearTimeout(_undoTimer); _undoTimer = null; }
    if (typeof document === 'undefined') return;
    var old = document.getElementById('rc-cal-undo-toast');
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }

  function showUndoToast(message, onUndo) {
    if (typeof document === 'undefined') return;
    dismissUndoToast();
    var el = document.createElement('div');
    el.id = 'rc-cal-undo-toast';
    el.setAttribute('role', 'status');
    el.style.cssText = [
      'position:fixed',
      'left:50%',
      'bottom:calc(80px + env(safe-area-inset-bottom))',
      'transform:translateX(-50%)',
      'z-index:260',
      'display:inline-flex',
      'align-items:center',
      'gap:12px',
      'padding:8px 10px 8px 16px',
      'border-radius:9999px',
      'background:rgba(28,28,34,0.92)',
      'color:#FFFFFF',
      'backdrop-filter:saturate(180%) blur(18px)',
      '-webkit-backdrop-filter:saturate(180%) blur(18px)',
      'box-shadow:0 12px 30px rgba(0,0,0,0.28)',
      'font-size:13px',
      'font-weight:500',
      'max-width:calc(100% - 24px)'
    ].join(';');

    var txtSpan = document.createElement('span');
    txtSpan.textContent = String(message || 'Blok dihapus');
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'rc-cal-undo-btn';
    btn.textContent = 'Urungkan';
    btn.style.cssText = 'background:rgba(10,132,255,0.24);color:#5AC8FA;border:none;border-radius:9999px;padding:6px 14px;min-height:44px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;';
    btn.addEventListener('click', function () {
      dismissUndoToast();
      if (typeof onUndo === 'function') onUndo();
    });

    el.appendChild(txtSpan);
    el.appendChild(btn);
    document.body.appendChild(el);

    _undoTimer = setTimeout(function () {
      dismissUndoToast();
    }, 5000);
  }

  function rehydrateLocal() {
    _backlogCache = null;
    loadBacklogFromStorage();
    if (!_suppressRehydrateEvent && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('rc:cal:remote-updated', { detail: { at: Date.now(), source: 'cloudHydrate' } }));
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('online', function () {
      flushPendingOps().then(function () { return syncFromCloud({ reason: 'online' }); });
    });
    window.addEventListener('focus', function () {
      flushPendingOps();
    });
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'visible') flushPendingOps();
      });
    }
  }

  global.RC_ICS = {
    buildICS: buildICS,
    parseICS: parseICS,
    auditImportEvents: auditImportEvents,
    isValidIsoDate: isValidIsoDate
  };

  function getConflicts() {
    var logs = lsReadJson('rc_cal_conflict_log_v1', []);
    return Array.isArray(logs) ? logs : [];
  }

  global.RC_CAL_DB = {
    isValidIsoDate: isValidIsoDate,
    isCloudReady: isCloudReady,
    apiRequest: apiRequest,
    getPendingOps: getPendingOps,
    getConflicts: getConflicts,
    flushPendingOps: flushPendingOps,
    syncFromCloud: syncFromCloud,
    rehydrateLocal: rehydrateLocal,
    getBacklogTasks: getBacklogTasks,
    addBacklogTask: addBacklogTask,
    markBacklogScheduled: markBacklogScheduled,
    unscheduleBacklogTask: unscheduleBacklogTask,
    deleteBacklogTask: deleteBacklogTask,
    getCustomEvents: getCustomEvents,
    getDeletedEventMap: getDeletedEventMap,
    upsertCustomEvent: upsertCustomEvent,
    deleteCustomEvent: deleteCustomEvent,
    normalizeCalendarEvent: normalizeCalendarEventForClient,
    onTimeboxAdded: onTimeboxAdded,
    onTimeboxUpdated: onTimeboxUpdated,
    onTimeboxDeleted: onTimeboxDeleted,
    onTimeboxRestored: onTimeboxRestored,
    onTimeboxBatch: onTimeboxBatch,
    loadPomodoroState: loadPomodoroState,
    savePomodoroState: savePomodoroState,
    pushPomodoroSession: pushPomodoroSession,
    getFeedMeta: getFeedMeta,
    saveFeedMeta: saveFeedMeta,
    getLiveFeedUrl: getLiveFeedUrl,
    rotateFeedToken: rotateFeedToken,
    importICSBatch: importICSBatch,
    showUndoToast: showUndoToast,
    dismissUndoToast: dismissUndoToast
  };
})(typeof window !== 'undefined' ? window : globalThis);
