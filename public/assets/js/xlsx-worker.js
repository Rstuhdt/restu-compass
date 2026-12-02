/* ==========================================================================
   RESTU COMPASS - Dedicated Hardened Web Worker for .xlsx Parsing
   Zero-DOM, Anti-ZipBomb (<=20MB cumulative, <=100:1, <=50 entries),
   Anti-ZipSlip (no ..), Macro Rejection (.xlsm/vbaProject.bin), Anti-XXE
   ========================================================================== */
(function (scope) {
  'use strict';

  var MAX_FILE_BYTES = 5 * 1024 * 1024;
  var MAX_TOTAL_UNCOMP_BYTES = 20 * 1024 * 1024;
  var MAX_ZIP_ENTRIES = 50;
  var MAX_RATIO = 100;
  var MAX_DATA_ROWS = 2500;

  var utf8Decoder = typeof TextDecoder !== 'undefined' ? new TextDecoder('utf-8', { fatal: false }) : null;

  function utf8Decode(bytes) {
    if (utf8Decoder) return utf8Decoder.decode(bytes);
    var out = '';
    for (var i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
    return out;
  }

  function readU16LE(u8, off) {
    return (u8[off] | (u8[off + 1] << 8)) >>> 0;
  }

  function readU32LE(u8, off) {
    return (u8[off] | (u8[off + 1] << 8) | (u8[off + 2] << 16) | (u8[off + 3] << 24)) >>> 0;
  }

  function assertSafeEntryName(rawName) {
    var s = String(rawName || '');
    if (!s || s.indexOf('\x00') !== -1 || s.indexOf('\\') !== -1) {
      throw new Error('Zip Slip / karakter path ilegal terdeteksi di arsip .xlsx.');
    }
    var parts = s.replace(/^\/+/, '').split('/');
    for (var i = 0; i < parts.length; i++) {
      if (parts[i] === '..' || parts[i] === '.') {
        throw new Error('Zip Slip (../) ditolak di arsip .xlsx.');
      }
    }
    var clean = parts.join('/');
    if (/vbaProject\.bin$|\.xlsm$/i.test(clean) || /^xl\/macrosheets\//i.test(clean)) {
      throw new Error('File mengandung macro VBA yang tidak diizinkan.');
    }
    return clean;
  }

  async function inflateRawBounded(compressedBytes, declaredComp, declaredUncomp, remainingBudget) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser tidak mendukung DecompressionStream untuk membaca .xlsx terkompresi.');
    }
    var compLen = Math.max(compressedBytes.length, declaredComp || 0);
    if (compLen > 0 && declaredUncomp > compLen * MAX_RATIO) {
      throw new Error('Zip Bomb terdeteksi: rasio dekompresi melebihi 100:1.');
    }
    if (declaredUncomp > remainingBudget) {
      throw new Error('Ukuran total dekompresi .xlsx melebihi batas aman 20 MB.');
    }

    var ds = new DecompressionStream('deflate-raw');
    var writer = ds.writable.getWriter();
    var writePromise = writer.write(compressedBytes).then(function () {
      return writer.close();
    });

    var reader = ds.readable.getReader();
    var chunks = [];
    var totalOut = 0;
    var ratioCap = Math.max(65536, compLen * MAX_RATIO);

    try {
      while (true) {
        var step = await reader.read();
        if (step.done) break;
        var chunk = step.value;
        if (chunk && chunk.length) {
          totalOut += chunk.length;
          if (totalOut > remainingBudget || totalOut > MAX_TOTAL_UNCOMP_BYTES) {
            try { await reader.cancel(); } catch (_) {}
            throw new Error('Ukuran akumulatif dekompresi .xlsx melebihi batas aman 20 MB.');
          }
          if (compLen > 0 && totalOut > compLen * MAX_RATIO && totalOut > 1024) {
            try { await reader.cancel(); } catch (_) {}
            throw new Error('Zip Bomb terdeteksi saat dekompresi: rasio melebihi 100:1.');
          }
          if (totalOut > ratioCap && compLen > 640) {
            try { await reader.cancel(); } catch (_) {}
            throw new Error('Zip Bomb terdeteksi: rasio stream melebihi batas.');
          }
          chunks.push(chunk);
        }
      }
      await writePromise;
    } catch (err) {
      try { writer.abort(); } catch (_) {}
      throw err;
    }

    var out = new Uint8Array(totalOut);
    var pos = 0;
    for (var i = 0; i < chunks.length; i++) {
      out.set(chunks[i], pos);
      pos += chunks[i].length;
    }
    return out;
  }

  function parseZipDirectory(u8) {
    if (!u8 || u8.length < 22 || u8[0] !== 0x50 || u8[1] !== 0x4B || u8[2] !== 0x03 || u8[3] !== 0x04) {
      throw new Error('Magic bytes bukan arsip ZIP/.xlsx yang valid (50 4B 03 04).');
    }
    if (u8.length > MAX_FILE_BYTES) {
      throw new Error('Ukuran file melebihi batas maksimal 5 MB.');
    }

    var scanStart = Math.max(0, u8.length - 65557);
    var eocdPos = -1;
    for (var i = u8.length - 22; i >= scanStart; i--) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4B && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) {
        eocdPos = i;
        break;
      }
    }
    if (eocdPos === -1) {
      throw new Error('Struktur ZIP Central Directory tidak ditemukan.');
    }

    var cdCount = readU16LE(u8, eocdPos + 10);
    if (cdCount > MAX_ZIP_ENTRIES) {
      throw new Error('Jumlah entri arsip (' + cdCount + ') melebihi batas aman 50 entri.');
    }
    var cdOffset = readU32LE(u8, eocdPos + 16);
    var map = Object.create(null);
    var p = cdOffset;
    var declaredTotalUncomp = 0;

    for (var e = 0; e < cdCount; e++) {
      if (p + 46 > u8.length || readU32LE(u8, p) !== 0x02014b50) {
        throw new Error('Header Central Directory ZIP tidak valid.');
      }
      var method = readU16LE(u8, p + 10);
      var compSize = readU32LE(u8, p + 20);
      var uncompSize = readU32LE(u8, p + 24);
      var nameLen = readU16LE(u8, p + 28);
      var extraLen = readU16LE(u8, p + 30);
      var commentLen = readU16LE(u8, p + 32);
      var localOff = readU32LE(u8, p + 42);
      if (p + 46 + nameLen > u8.length) {
        throw new Error('Header nama entri ZIP terpotong.');
      }
      var cleanName = assertSafeEntryName(utf8Decode(u8.subarray(p + 46, p + 46 + nameLen)));

      if (uncompSize > MAX_TOTAL_UNCOMP_BYTES) {
        throw new Error('Ukuran entri "' + cleanName + '" melebihi batas 20 MB.');
      }
      if (compSize > 0 && (uncompSize / compSize) > MAX_RATIO) {
        throw new Error('Zip Bomb terdeteksi pada "' + cleanName + '" (rasio > 100:1).');
      }
      if (compSize === 0 && uncompSize > 0) {
        throw new Error('Header ukuran kompresi 0 tidak konsisten pada "' + cleanName + '".');
      }
      declaredTotalUncomp += uncompSize;
      if (declaredTotalUncomp > MAX_TOTAL_UNCOMP_BYTES) {
        throw new Error('Total ukuran terdeklarasi melebihi batas 20 MB.');
      }

      map[cleanName] = {
        name: cleanName,
        method: method,
        compSize: compSize,
        uncompSize: uncompSize,
        localOff: localOff
      };
      p += 46 + nameLen + extraLen + commentLen;
    }
    return map;
  }

  async function readZipEntryText(u8, entry, state) {
    if (!entry) return null;
    var lo = entry.localOff;
    if (lo + 30 > u8.length || readU32LE(u8, lo) !== 0x04034b50) {
      throw new Error('Local File Header ZIP rusak untuk "' + entry.name + '".');
    }
    var lnLen = readU16LE(u8, lo + 26);
    var leLen = readU16LE(u8, lo + 28);
    var dataStart = lo + 30 + lnLen + leLen;
    if (dataStart + entry.compSize > u8.length) {
      throw new Error('Payload ZIP terpotong untuk "' + entry.name + '".');
    }
    var slice = u8.subarray(dataStart, dataStart + entry.compSize);
    var remaining = MAX_TOTAL_UNCOMP_BYTES - state.uncompTotal;
    if (remaining <= 0) {
      throw new Error('Total ukuran dekompresi melebihi batas 20 MB.');
    }

    var rawBytes;
    if (entry.method === 0) {
      if (slice.length > remaining) {
        throw new Error('Total ukuran file melebihi batas 20 MB.');
      }
      rawBytes = slice;
    } else if (entry.method === 8) {
      rawBytes = await inflateRawBounded(slice, entry.compSize, entry.uncompSize, remaining);
    } else {
      throw new Error('Metode kompresi ZIP (' + entry.method + ') tidak didukung.');
    }

    state.uncompTotal += rawBytes.length;
    if (state.uncompTotal > MAX_TOTAL_UNCOMP_BYTES) {
      throw new Error('Ukuran akumulatif XML .xlsx melebihi batas 20 MB.');
    }
    var xmlText = utf8Decode(rawBytes);
    assertSafeXml(xmlText);
    return xmlText;
  }

  function assertSafeXml(xmlStr) {
    if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(xmlStr)) {
      throw new Error('XML mengandung deklarasi <!DOCTYPE>/<!ENTITY> yang dilarang (Anti-XXE).');
    }
  }

  function decodeXmlEntities(str) {
    if (!str || str.indexOf('&') === -1) return str || '';
    return str.replace(/&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos);/g, function (_, ent) {
      if (ent === 'amp') return '&';
      if (ent === 'lt') return '<';
      if (ent === 'gt') return '>';
      if (ent === 'quot') return '"';
      if (ent === 'apos') return "'";
      if (ent.charAt(0) === '#') {
        var code = (ent.charAt(1) === 'x' || ent.charAt(1) === 'X')
          ? parseInt(ent.slice(2), 16)
          : parseInt(ent.slice(1), 10);
        if (code >= 0x20 && code <= 0x10FFFF && code !== 0x7F) {
          try { return String.fromCodePoint(code); } catch (_) { return ''; }
        }
        return ent === '#10' ? '\n' : (ent === '#9' ? '\t' : '');
      }
      return '';
    });
  }

  function parseAttrs(attrText) {
    var attrs = Object.create(null);
    if (!attrText) return attrs;
    var re = /([A-Za-z_][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    var m;
    while ((m = re.exec(attrText)) !== null) {
      var val = decodeXmlEntities(m[2] !== undefined ? m[2] : (m[3] || ''));
      var key = m[1];
      attrs[key] = val;
      var localIdx = key.indexOf(':');
      if (localIdx !== -1) {
        var local = key.slice(localIdx + 1);
        if (!(local in attrs)) attrs[local] = val;
      }
    }
    return attrs;
  }

  function extractAllTText(fragment) {
    if (!fragment) return '';
    var buf = '';
    var re = /<(?:\w+:)?t(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g;
    var m;
    while ((m = re.exec(fragment)) !== null) {
      buf += decodeXmlEntities(m[1]);
    }
    return buf;
  }

  function extractSharedStrings(ssXml) {
    var out = [];
    if (!ssXml) return out;
    var re = /<(?:\w+:)?si(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?si>/g;
    var m;
    while ((m = re.exec(ssXml)) !== null) {
      out.push(extractAllTText(m[1]));
    }
    return out;
  }

  function resolveTargetSheetPath(entries, wbXml, wbRelsXml) {
    var sheets = [];
    var sRe = /<(?:\w+:)?sheet\b([^>]*)\/?\s*>/g;
    var sm;
    while ((sm = sRe.exec(wbXml)) !== null) {
      var attrs = parseAttrs(sm[1]);
      sheets.push({
        name: String(attrs.name || '').trim(),
        rid: String(attrs['r:id'] || attrs.id || '').trim()
      });
    }
    if (!sheets.length) return 'xl/worksheets/sheet1.xml';

    var target = sheets[0];
    for (var i = 0; i < sheets.length; i++) {
      var low = sheets[i].name.toLowerCase();
      if (low === 'template_agenda' || low === 'template agenda') {
        target = sheets[i];
        break;
      }
    }

    if (wbRelsXml && target.rid) {
      var rRe = /<(?:\w+:)?Relationship\b([^>]*)\/?\s*>/g;
      var rm;
      while ((rm = rRe.exec(wbRelsXml)) !== null) {
        var rAttrs = parseAttrs(rm[1]);
        if (rAttrs.Id === target.rid) {
          var tgt = String(rAttrs.Target || '').replace(/^\/+/, '');
          if (tgt.indexOf('xl/') !== 0) tgt = 'xl/' + tgt.replace(/^\.\//, '');
          tgt = assertSafeEntryName(tgt);
          if (entries[tgt]) return tgt;
        }
      }
    }
    if (entries['xl/worksheets/sheet1.xml']) return 'xl/worksheets/sheet1.xml';
    var keys = Object.keys(entries).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/i.test(k); });
    return keys[0] || '';
  }

  function colRefToIndex(refStr) {
    var m = /^([A-Za-z]+)\d+$/.exec(String(refStr || '').trim());
    if (!m) return -1;
    var letters = m[1].toUpperCase();
    var idx = 0;
    for (var i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return idx - 1;
  }

  function readCellInner(tAttr, innerXml, sharedStrings) {
    if (tAttr === 'inlineStr') {
      return extractAllTText(innerXml);
    }
    var vm = /<(?:\w+:)?v(?:\s+[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/.exec(innerXml);
    var vText = vm ? decodeXmlEntities(vm[1]) : '';
    if (tAttr === 's') {
      var ix = parseInt(vText, 10);
      return Number.isFinite(ix) && sharedStrings[ix] !== undefined ? sharedStrings[ix] : '';
    }
    if (tAttr === 'b') return vText === '1' ? 'TRUE' : 'FALSE';
    if (tAttr === 'str' || tAttr === 'e') return vText;
    if (vText !== '' && /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(vText.trim())) {
      return Number(vText.trim());
    }
    return vText;
  }

  function extractRowsFromSheetXml(sheetXml, sharedStrings) {
    var rows = [];
    var rowRe = /<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g;
    var rowMatch;
    var rowCounter = 0;

    while ((rowMatch = rowRe.exec(sheetXml)) !== null) {
      if (!rowMatch[2]) continue;
      rowCounter++;
      if (rowCounter > MAX_DATA_ROWS + 50) {
        throw new Error('Jumlah baris worksheet melebihi batas aman ' + MAX_DATA_ROWS + ' baris.');
      }
      var rAttrs = parseAttrs(rowMatch[1]);
      var rBody = rowMatch[2];
      var cells = [];
      var seq = 0;
      var cRe = /<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g;
      var cm;
      while ((cm = cRe.exec(rBody)) !== null) {
        var cAttrs = parseAttrs(cm[1]);
        var colIx = cAttrs.r ? colRefToIndex(cAttrs.r) : -1;
        if (colIx < 0) colIx = seq;
        seq = colIx + 1;
        if (colIx < 64) {
          cells[colIx] = cm[2] ? readCellInner(cAttrs.t || '', cm[2], sharedStrings) : '';
        }
      }
      var hasVal = false;
      for (var k = 0; k < cells.length; k++) {
        var val = cells[k];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          hasVal = true;
          break;
        }
      }
      if (hasVal) {
        rows.push({
          rowNum: parseInt(rAttrs.r || String(rowCounter), 10) || rowCounter,
          cells: cells
        });
      }
    }
    return rows;
  }

  async function processBuffer(ab, fileName) {
    if (fileName && /\.xlsm$/i.test(String(fileName))) {
      throw new Error('File macro-enabled (.xlsm) ditolak demi keamanan.');
    }
    var u8 = ab instanceof Uint8Array ? ab : new Uint8Array(ab);
    var entries = parseZipDirectory(u8);
    var wbEntry = entries['xl/workbook.xml'];
    if (!wbEntry) {
      throw new Error('Struktur OpenXML tidak lengkap (xl/workbook.xml tidak ditemukan).');
    }

    var state = { uncompTotal: 0 };
    var wbXml = await readZipEntryText(u8, wbEntry, state);
    var wbRelsXml = entries['xl/_rels/workbook.xml.rels']
      ? await readZipEntryText(u8, entries['xl/_rels/workbook.xml.rels'], state)
      : null;
    var ssXml = entries['xl/sharedStrings.xml']
      ? await readZipEntryText(u8, entries['xl/sharedStrings.xml'], state)
      : null;

    var sharedStrings = extractSharedStrings(ssXml);
    var sheetPath = resolveTargetSheetPath(entries, wbXml, wbRelsXml);
    if (!sheetPath || !entries[sheetPath]) {
      throw new Error('Worksheet data tidak ditemukan di dalam file .xlsx.');
    }
    var sheetXml = await readZipEntryText(u8, entries[sheetPath], state);
    var rawRows = extractRowsFromSheetXml(sheetXml, sharedStrings);
    return { ok: true, sheetPath: sheetPath, rawRows: rawRows };
  }

  scope.onmessage = function (ev) {
    var msg = ev && ev.data ? ev.data : {};
    if (msg.type !== 'parse-xlsx' || !msg.buffer) return;
    processBuffer(msg.buffer, msg.fileName || '')
      .then(function (res) {
        scope.postMessage({ ok: true, id: msg.id, result: res });
      })
      .catch(function (err) {
        scope.postMessage({ ok: false, id: msg.id, error: (err && err.message) || 'Gagal memparse .xlsx.' });
      });
  };
})(self);
