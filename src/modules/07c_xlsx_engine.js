/* ==========================================================================
   RESTU COMPASS · Module 12: Zero-Dependency OpenXML .xlsx Engine
   Pure Vanilla JS Writer (ZIP Store + ECMA-376) & Reader (DeflateStream + XML)
   Global API: window.RC_XLSX_ENGINE
   ========================================================================== */
(function (global) {
  'use strict';

  var MAX_FILE_BYTES = 5 * 1024 * 1024;       // 5 MB max upload
  var MAX_ENTRY_BYTES = 20 * 1024 * 1024;     // 20 MB cumulative Zip-Bomb guard
  var MAX_ZIP_ENTRIES = 50;                   // 50 ZIP entries max
  var MAX_ZIP_RATIO = 100;                    // 100:1 decompression ratio guard
  var WORKER_TIMEOUT_MS = 10000;              // 10s Worker timeout
  var MAX_DATA_ROWS = 2500;                   // 2500 rows max per upload

  var VALID_CATEGORIES = [
    'Lomba', 'Sertifikasi', 'Beasiswa', 'Organisasi', 'Magang',
    'Rekrutmen', 'Skripsi', 'Kebugaran', 'Kuliah', 'Timebox'
  ];

  var EXAMPLE_ROWS = [
    [
      '2027-01-09',
      '[CONTOH] Lari Endurance 2.4km Pagi',
      'Timebox',
      'Kebugaran',
      '06:30',
      60,
      'Restu Pribadi',
      4,
      '1. Pemanasan dinamis 10 mnt. 2. Lari tempo target >= 2.400m dalam 12 mnt untuk standar CPNS/KSSK. 3. Pendinginan & catat pace.',
      'Log lari >= 2.4 km + HR stabil'
    ],
    [
      '2027-01-10',
      '[CONTOH] Deep Work Bloomberg BMC Modul 1',
      'Timebox',
      'Sertifikasi',
      '09:00',
      90,
      'Restu Pribadi',
      5,
      '1. Buka Bloomberg Terminal di Perpus UNAIR Kampus B. 2. Selesaikan Economic Indicators & Currencies. 3. Rangkum 10 fungsi shortcut kunci.',
      'Progres BMC 50% + Catatan fungsi'
    ],
    [
      '2027-01-12',
      '[CONTOH] Riset Awal Lomba KBMK 2027',
      'Agenda',
      'Lomba',
      '19:30',
      90,
      'Tim Insan Airlangga',
      5,
      '1. Bedah panduan KBMK tahun sebelumnya. 2. Bagi peran riset Keuangan & Audit Investigatif bersama tim. 3. Tetapkan timeline draf makalah.',
      'Outline riset KBMK & pembagian tugas'
    ],
    [
      '2027-01-15',
      '[CONTOH] Audit Berkas Beasiswa Unggulan',
      'Keduanya',
      'Beasiswa',
      '16:00',
      60,
      'Restu Pribadi',
      5,
      '1. Cek kelengkapan sertifikat Juara 1 KEC 2026 & transkrip IPK. 2. Draft esai kontribusi ekonomi Indonesia 1.500 kata. 3. Simpan PDF di Drive.',
      'Checklist berkas BU 100% + Draf Esai v1'
    ]
  ];

  /* --------------------------------------------------------------------------
     1. UTF-8, XML Escape & IEEE 802.3 CRC-32 Helpers
     -------------------------------------------------------------------------- */
  function utf8Encode(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str || ''));
    }
    var utf8 = unescape(encodeURIComponent(String(str || '')));
    var out = new Uint8Array(utf8.length);
    for (var i = 0; i < utf8.length; i++) out[i] = utf8.charCodeAt(i);
    return out;
  }

  function utf8Decode(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(bytes);
    }
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(s)); } catch (_) { return s; }
  }

  function xmlEsc(str) {
    return String(str === undefined || str === null ? '' : str)
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function sanitizeFormulaText(str) {
    var s = String(str === undefined || str === null ? '' : str);
    if (!s) return s;
    if (/^[=+\-@\t\r]/.test(s)) return "'" + s;
    return s;
  }

  var CRC_TABLE = (function () {
    var tbl = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      }
      tbl[n] = c >>> 0;
    }
    return tbl;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    }
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  /* --------------------------------------------------------------------------
     2. PKZIP 2.0 Store Writer (Compression Method 0)
     -------------------------------------------------------------------------- */
  function writeU16LE(buf, off, val) {
    buf[off] = val & 0xFF;
    buf[off + 1] = (val >>> 8) & 0xFF;
  }

  function writeU32LE(buf, off, val) {
    buf[off] = val & 0xFF;
    buf[off + 1] = (val >>> 8) & 0xFF;
    buf[off + 2] = (val >>> 16) & 0xFF;
    buf[off + 3] = (val >>> 24) & 0xFF;
  }

  function readU16LE(buf, off) {
    return (buf[off] | (buf[off + 1] << 8)) >>> 0;
  }

  function readU32LE(buf, off) {
    return (buf[off] | (buf[off + 1] << 8) | (buf[off + 2] << 16) | (buf[off + 3] << 24)) >>> 0;
  }

  function dosNowPair() {
    var d = new Date();
    var yr = Math.max(1980, d.getFullYear()) - 1980;
    var dosDate = (yr << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    var dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
    return { date: dosDate & 0xFFFF, time: dosTime & 0xFFFF };
  }

  function buildZipStore(entries) {
    var dos = dosNowPair();
    var locals = [];
    var centrals = [];
    var offset = 0;

    for (var i = 0; i < entries.length; i++) {
      var ent = entries[i];
      var nameBytes = utf8Encode(ent.name);
      var dataBytes = ent.data instanceof Uint8Array ? ent.data : utf8Encode(ent.data || '');
      var crc = crc32(dataBytes);
      var len = dataBytes.length;

      var localHdr = new Uint8Array(30 + nameBytes.length);
      writeU32LE(localHdr, 0, 0x04034b50);
      writeU16LE(localHdr, 4, 20);
      writeU16LE(localHdr, 6, 0x0800);
      writeU16LE(localHdr, 8, 0);
      writeU16LE(localHdr, 10, dos.time);
      writeU16LE(localHdr, 12, dos.date);
      writeU32LE(localHdr, 14, crc);
      writeU32LE(localHdr, 18, len);
      writeU32LE(localHdr, 22, len);
      writeU16LE(localHdr, 26, nameBytes.length);
      writeU16LE(localHdr, 28, 0);
      localHdr.set(nameBytes, 30);

      locals.push(localHdr, dataBytes);

      var cdHdr = new Uint8Array(46 + nameBytes.length);
      writeU32LE(cdHdr, 0, 0x02014b50);
      writeU16LE(cdHdr, 4, 20);
      writeU16LE(cdHdr, 6, 20);
      writeU16LE(cdHdr, 8, 0x0800);
      writeU16LE(cdHdr, 10, 0);
      writeU16LE(cdHdr, 12, dos.time);
      writeU16LE(cdHdr, 14, dos.date);
      writeU32LE(cdHdr, 16, crc);
      writeU32LE(cdHdr, 20, len);
      writeU32LE(cdHdr, 24, len);
      writeU16LE(cdHdr, 28, nameBytes.length);
      writeU16LE(cdHdr, 30, 0);
      writeU16LE(cdHdr, 32, 0);
      writeU16LE(cdHdr, 34, 0);
      writeU16LE(cdHdr, 36, 0);
      writeU32LE(cdHdr, 38, 0);
      writeU32LE(cdHdr, 42, offset);
      cdHdr.set(nameBytes, 46);
      centrals.push(cdHdr);

      offset += localHdr.length + dataBytes.length;
    }

    var cdSize = 0;
    for (var j = 0; j < centrals.length; j++) cdSize += centrals[j].length;

    var eocd = new Uint8Array(22);
    writeU32LE(eocd, 0, 0x06054b50);
    writeU16LE(eocd, 4, 0);
    writeU16LE(eocd, 6, 0);
    writeU16LE(eocd, 8, entries.length);
    writeU16LE(eocd, 10, entries.length);
    writeU32LE(eocd, 12, cdSize);
    writeU32LE(eocd, 16, offset);
    writeU16LE(eocd, 20, 0);

    var totalLen = offset + cdSize + eocd.length;
    var out = new Uint8Array(totalLen);
    var pos = 0;
    for (var a = 0; a < locals.length; a++) {
      out.set(locals[a], pos);
      pos += locals[a].length;
    }
    for (var b = 0; b < centrals.length; b++) {
      out.set(centrals[b], pos);
      pos += centrals[b].length;
    }
    out.set(eocd, pos);
    return out;
  }

  /* --------------------------------------------------------------------------
     3. ECMA-376 OpenXML Template Builders
     -------------------------------------------------------------------------- */
  function colLetter(idx0) {
    var s = '';
    var n = idx0 + 1;
    while (n > 0) {
      var rem = (n - 1) % 26;
      s = String.fromCharCode(65 + rem) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  function makeCellXml(ref, val, styleId) {
    var sAttr = styleId !== undefined ? (' s="' + styleId + '"') : '';
    if (typeof val === 'number' && Number.isFinite(val)) {
      return '<c r="' + ref + '"' + sAttr + '><v>' + val + '</v></c>';
    }
    var txt = sanitizeFormulaText(String(val === undefined || val === null ? '' : val));
    var preserve = /^\s|\s$|\n/.test(txt) ? ' xml:space="preserve"' : '';
    return '<c r="' + ref + '"' + sAttr + ' t="inlineStr"><is><t' + preserve + '>' + xmlEsc(txt) + '</t></is></c>';
  }

  function buildContentTypesXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
      '<Default Extension="xml" ContentType="application/xml"/>',
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
      '<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>',
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
      '</Types>'
    ].join('');
  }

  function buildRootRelsXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>',
      '</Relationships>'
    ].join('');
  }

  function buildWorkbookXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">',
      '<bookViews><workbookView xWindow="0" yWindow="0" windowWidth="22000" windowHeight="13000"/></bookViews>',
      '<sheets>',
      '<sheet name="Template_Agenda" sheetId="1" r:id="rId1"/>',
      '<sheet name="Panduan_Isi" sheetId="2" r:id="rId2"/>',
      '</sheets>',
      '</workbook>'
    ].join('');
  }

  function buildWorkbookRelsXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>',
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>',
      '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
      '</Relationships>'
    ].join('');
  }

  function buildStylesXml() {
    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
      '<fonts count="3">',
      '<font><sz val="11"/><name val="Calibri"/><color rgb="FF1D1D1F"/></font>',
      '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>',
      '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FF1D1D1F"/></font>',
      '</fonts>',
      '<fills count="4">',
      '<fill><patternFill patternType="none"/></fill>',
      '<fill><patternFill patternType="gray125"/></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FF248A3D"/></patternFill></fill>',
      '<fill><patternFill patternType="solid"><fgColor rgb="FFF2FAF4"/></patternFill></fill>',
      '</fills>',
      '<borders count="3">',
      '<border><left/><right/><top/><bottom/><diagonal/></border>',
      '<border><left/><right/><top/><bottom style="thin"><color rgb="FF1B6B2E"/></bottom><diagonal/></border>',
      '<border><left style="thin"><color rgb="FFD8E2DC"/></left><right style="thin"><color rgb="FFD8E2DC"/></right><top style="thin"><color rgb="FFD8E2DC"/></top><bottom style="thin"><color rgb="FFD8E2DC"/></bottom><diagonal/></border>',
      '</borders>',
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>',
      '<cellXfs count="4">',
      '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>',
      '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>',
      '<xf numFmtId="0" fontId="0" fillId="3" borderId="2" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>',
      '<xf numFmtId="0" fontId="2" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>',
      '</cellXfs>',
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>',
      '</styleSheet>'
    ].join('');
  }

  function buildTemplateSheetXml() {
    var headers = [
      'Tanggal', 'Judul_Agenda', 'Tipe', 'Kategori', 'Jam_Mulai',
      'Durasi_Menit', 'Sumber', 'Prioritas', 'Deskripsi_Langkah', 'Target_Output'
    ];
    var widths = [14, 36, 14, 16, 13, 14, 22, 11, 52, 32];

    var colsXml = '<cols>' + widths.map(function (w, idx) {
      return '<col min="' + (idx + 1) + '" max="' + (idx + 1) + '" width="' + w + '" customWidth="1"/>';
    }).join('') + '</cols>';

    var rowsXml = [];
    rowsXml.push('<row r="1" ht="26" customHeight="1">' + headers.map(function (h, c) {
      return makeCellXml(colLetter(c) + '1', h, 1);
    }).join('') + '</row>');

    EXAMPLE_ROWS.forEach(function (rArr, rIdx) {
      var rNum = rIdx + 2;
      rowsXml.push('<row r="' + rNum + '" ht="44" customHeight="1">' + rArr.map(function (val, c) {
        return makeCellXml(colLetter(c) + rNum, val, 2);
      }).join('') + '</row>');
    });

    var validations = [
      '<dataValidation type="list" allowBlank="1" sqref="C2:C1000"><formula1>&quot;Agenda,Timebox,Keduanya&quot;</formula1></dataValidation>',
      '<dataValidation type="list" allowBlank="1" sqref="D2:D1000"><formula1>&quot;Lomba,Sertifikasi,Beasiswa,Organisasi,Magang,Rekrutmen,Skripsi,Kebugaran,Kuliah,Timebox&quot;</formula1></dataValidation>',
      '<dataValidation type="list" allowBlank="1" sqref="F2:F1000"><formula1>&quot;30,60,90,120,150,180,240&quot;</formula1></dataValidation>',
      '<dataValidation type="list" allowBlank="1" sqref="G2:G1000"><formula1>&quot;Restu Pribadi,Tim Insan Airlangga,Sinergi Tim+Restu&quot;</formula1></dataValidation>',
      '<dataValidation type="list" allowBlank="1" sqref="H2:H1000"><formula1>&quot;1,2,3,4,5&quot;</formula1></dataValidation>'
    ].join('');

    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
      '<sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>',
      '<sheetFormatPr defaultRowHeight="20"/>',
      colsXml,
      '<sheetData>' + rowsXml.join('') + '</sheetData>',
      '<dataValidations count="5">' + validations + '</dataValidations>',
      '</worksheet>'
    ].join('');
  }

  function buildGuideSheetXml() {
    var rowsData = [
      ['PANDUAN RESMI TEMPLATE RESTU COMPASS (.XLSX)', 'Ringkasan Pengisian Cepat & Otomatisasi Kalender', ''],
      ['1. Unduh & Isi', 'Isi agenda pada sheet Template_Agenda mulai baris ke-2 (atau baris 6 jika baris [CONTOH] ingin dilewati).', 'Gunakan drag-fill di Excel/Sheets untuk jadwal mingguan rutin.'],
      ['2. Kolom Wajib', 'Kolom A (Tanggal) dan Kolom B (Judul_Agenda) wajib terisi pada setiap baris.', 'Format tanggal mendukung YYYY-MM-DD, DD/MM/YYYY, maupun tanggal native Excel.'],
      ['3. Pilihan Tipe (Kolom C)', 'Agenda (All-Day / Kalender), Timebox (Blok Waktu 05:00-23:00 WIB), atau Keduanya.', 'Kosong = default Agenda.'],
      ['4. Kategori Resmi (Kolom D)', 'Lomba, Sertifikasi, Beasiswa, Organisasi, Magang, Rekrutmen, Skripsi, Kebugaran, Kuliah, Timebox.', 'Menentukan warna pill di kalender & filter My Calendars.'],
      ['5. Jam & Durasi (Kolom E-F)', 'Jam_Mulai format 24 jam WIB (contoh 06:30 atau rentang 09:00-10:30). Durasi dalam menit (30-480).', 'Untuk Timebox, jika Jam_Mulai kosong otomatis masuk 09:00 WIB.'],
      ['6. Sumber & Prioritas (G-H)', 'Sumber: Restu Pribadi / Tim Insan Airlangga / Sinergi Tim+Restu. Prioritas 1-5.', 'Prioritas 5 otomatis menampilkan ikon bintang Kritis di kalender.'],
      ['7. Langkah & Output (I-J)', 'Isi langkah detail & target deliverable untuk muncul utuh di Sidebar Inspector.', 'Mendukung baris baru (Alt+Enter di Excel).'],
      ['8. Pindah-Pindahkan Mudah', 'Setelah diunggah ke RESTU COMPASS, seret pill agenda antar tanggal di Month/Week View atau ubah jam di Timebox Studio.', 'Di iPhone/HP gunakan tombol Quick Move (-1H / +1H / Tanggal) di Inspector.']
    ];

    var colsXml = '<cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="2" width="54" customWidth="1"/><col min="3" max="3" width="46" customWidth="1"/></cols>';
    var rXml = rowsData.map(function (r, idx) {
      var rNum = idx + 1;
      var sId = idx === 0 ? 1 : (idx <= 8 ? 3 : 2);
      var cStyle = idx === 0 ? 1 : (idx % 2 === 1 ? 2 : 0);
      return '<row r="' + rNum + '" ht="' + (idx === 0 ? 26 : 32) + '" customHeight="1">' + r.map(function (v, ci) {
        return makeCellXml(colLetter(ci) + rNum, v, idx === 0 ? 1 : (ci === 0 ? sId : cStyle));
      }).join('') + '</row>';
    }).join('');

    return [
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">',
      '<sheetViews><sheetView workbookViewId="0"/></sheetViews>',
      '<sheetFormatPr defaultRowHeight="20"/>',
      colsXml,
      '<sheetData>' + rXml + '</sheetData>',
      '</worksheet>'
    ].join('');
  }

  function generateTemplateBlob() {
    var files = [
      { name: '[Content_Types].xml', data: utf8Encode(buildContentTypesXml()) },
      { name: '_rels/.rels', data: utf8Encode(buildRootRelsXml()) },
      { name: 'xl/workbook.xml', data: utf8Encode(buildWorkbookXml()) },
      { name: 'xl/_rels/workbook.xml.rels', data: utf8Encode(buildWorkbookRelsXml()) },
      { name: 'xl/styles.xml', data: utf8Encode(buildStylesXml()) },
      { name: 'xl/worksheets/sheet1.xml', data: utf8Encode(buildTemplateSheetXml()) },
      { name: 'xl/worksheets/sheet2.xml', data: utf8Encode(buildGuideSheetXml()) }
    ];
    return new Blob([buildZipStore(files)], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    });
  }

  function downloadTemplate() {
    var blob = generateTemplateBlob();
    var filename = 'RESTU_COMPASS_Template_Agenda.xlsx';
    if (global.RC_UI && typeof global.RC_UI.triggerDownloadBlob === 'function') {
      global.RC_UI.triggerDownloadBlob(filename, blob, blob.type);
    } else if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }
    return filename;
  }

  /* --------------------------------------------------------------------------
     4. PKZIP Central Directory Reader + DeflateStream Decompressor
     -------------------------------------------------------------------------- */
  async function inflateRawBytes(compressedBytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser ini belum mendukung DecompressionStream untuk membaca .xlsx terkompresi.');
    }
    var ds = new DecompressionStream('deflate-raw');
    var writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    var res = new Response(ds.readable);
    var ab = await res.arrayBuffer();
    return new Uint8Array(ab);
  }

  function parseZipDirectory(u8) {
    if (!u8 || u8.length < 22 || u8[0] !== 0x50 || u8[1] !== 0x4B || u8[2] !== 0x03 || u8[3] !== 0x04) {
      throw new Error('File bukan format .xlsx yang valid. Pastikan kamu mengunggah file Excel (.xlsx) dari template.');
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
      throw new Error('Struktur ZIP Central Directory pada file .xlsx tidak ditemukan.');
    }

    var cdCount = readU16LE(u8, eocdPos + 10);
    if (cdCount > MAX_ZIP_ENTRIES) {
      throw new Error('Jumlah entri ZIP melebihi batas aman 50 entri.');
    }
    var cdOffset = readU32LE(u8, eocdPos + 16);
    var map = Object.create(null);
    var p = cdOffset;
    var declaredTotal = 0;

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
      var rawName = utf8Decode(u8.subarray(p + 46, p + 46 + nameLen)).replace(/^\/+/, '');
      if (rawName.indexOf('\x00') !== -1 || rawName.indexOf('\\') !== -1 || /(?:^|\/)\.\.(?:\/|$)/.test(rawName)) {
        throw new Error('Zip Slip (../) ditolak di arsip .xlsx.');
      }
      if (/vbaProject\.bin$|\.xlsm$/i.test(rawName)) {
        throw new Error('File macro VBA tidak diizinkan.');
      }
      if (compSize > 0 && (uncompSize / compSize) > MAX_ZIP_RATIO) {
        throw new Error('Zip Bomb terdeteksi: rasio kompresi melebihi 100:1.');
      }
      declaredTotal += uncompSize;
      if (declaredTotal > MAX_ENTRY_BYTES) {
        throw new Error('Total ukuran XML internal .xlsx melebihi batas aman 20 MB.');
      }
      map[rawName] = {
        name: rawName,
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
    state = state || { uncompTotal: 0 };
    if (entry.uncompSize > MAX_ENTRY_BYTES || entry.compSize > MAX_ENTRY_BYTES) {
      throw new Error('Ukuran XML internal .xlsx melebihi batas aman 20 MB.');
    }
    var lo = entry.localOff;
    if (lo + 30 > u8.length || readU32LE(u8, lo) !== 0x04034b50) {
      throw new Error('Local File Header ZIP rusak untuk "' + entry.name + '".');
    }
    var lnLen = readU16LE(u8, lo + 26);
    var leLen = readU16LE(u8, lo + 28);
    var dataStart = lo + 30 + lnLen + leLen;
    var slice = u8.subarray(dataStart, dataStart + entry.compSize);

    var rawBytes;
    if (entry.method === 0) {
      rawBytes = slice;
    } else if (entry.method === 8) {
      rawBytes = await inflateRawBytes(slice);
    } else {
      throw new Error('Metode kompresi ZIP (' + entry.method + ') belum didukung.');
    }
    if (slice.length > 0 && (rawBytes.length / slice.length) > MAX_ZIP_RATIO) {
      throw new Error('Zip Bomb terdeteksi saat dekompresi (> 100:1).');
    }
    state.uncompTotal += rawBytes.length;
    if (state.uncompTotal > MAX_ENTRY_BYTES) {
      throw new Error('Data XML terdekompresi melebihi batas aman 20 MB.');
    }
    return utf8Decode(rawBytes);
  }

  /* --------------------------------------------------------------------------
     5. OpenXML Spreadsheet Parser & Smart Date / Time / Category Normalizer
     -------------------------------------------------------------------------- */
  function parseXmlDoc(xmlStr) {
    var cleanXml = String(xmlStr || '');
    if (/<!\s*(DOCTYPE|ENTITY)\b/i.test(cleanXml)) {
      throw new Error('XML mengandung deklarasi <!DOCTYPE>/<!ENTITY> yang dilarang (Anti-XXE).');
    }
    var parser = new DOMParser();
    var xmlArg = (global.RC_SAFE_DOM && typeof global.RC_SAFE_DOM.toSafeXml === 'function')
      ? global.RC_SAFE_DOM.toSafeXml(cleanXml)
      : cleanXml;
    var doc = parser.parseFromString(xmlArg, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length > 0) {
      throw new Error('XML internal di dalam file .xlsx gagal diparse.');
    }
    return doc;
  }

  function childElementsByLocal(el, localName) {
    var out = [];
    if (!el || !el.childNodes) return out;
    for (var i = 0; i < el.childNodes.length; i++) {
      var ch = el.childNodes[i];
      if (ch && ch.nodeType === 1 && (ch.localName === localName || ch.nodeName === localName || (ch.nodeName && ch.nodeName.split(':').pop() === localName))) {
        out.push(ch);
      }
    }
    return out;
  }

  function allElementsByLocal(root, localName) {
    var list = root.getElementsByTagName('*');
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el.localName === localName || (el.nodeName && el.nodeName.split(':').pop() === localName)) {
        out.push(el);
      }
    }
    return out;
  }

  function collectRichText(containerEl) {
    var ts = allElementsByLocal(containerEl, 't');
    var buf = '';
    for (var i = 0; i < ts.length; i++) {
      buf += ts[i].textContent || '';
    }
    return buf;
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

  function normalizeHeaderKey(raw) {
    var key = String(raw || '').trim().toLowerCase().replace(/[\s_-]+/g, '');
    if (/^(tanggal|date|tgl|hari)$/.test(key)) return 'date';
    if (/^(judulagenda|judul|title|namaagenda|kegiatan|agenda|event|program)$/.test(key)) return 'title';
    if (/^(tipe|type|jenis|mode)$/.test(key)) return 'kind';
    if (/^(kategori|category|cat|label)$/.test(key)) return 'category';
    if (/^(jammulai|jam|waktu|starttime|time|pukul)$/.test(key)) return 'startTime';
    if (/^(durasimenit|durasi|duration|menit|lama)$/.test(key)) return 'duration';
    if (/^(sumber|source|tim|pemilik)$/.test(key)) return 'source';
    if (/^(prioritas|priority|urgensi|urgency|level)$/.test(key)) return 'priority';
    if (/^(deskripsilangkah|deskripsi|detail|catatan|langkah|notes|description)$/.test(key)) return 'detail';
    if (/^(targetoutput|output|deliverable|target|hasil)$/.test(key)) return 'deliverable';
    return null;
  }

  function isValidYMD(y, m, d) {
    if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d)) return false;
    if (y < 2020 || y > 2038 || m < 1 || m > 12 || d < 1 || d > 31) return false;
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === m && dt.getUTCDate() === d;
  }

  function pad2(n) {
    var x = Math.floor(Number(n) || 0);
    return x < 10 ? '0' + x : String(x);
  }

  var MONTH_MAP = {
    jan: 1, januari: 1, january: 1,
    feb: 2, februari: 2, february: 2,
    mar: 3, maret: 3, march: 3,
    apr: 4, april: 4,
    mei: 5, may: 5,
    jun: 6, juni: 6, june: 6,
    jul: 7, juli: 7, july: 7,
    agu: 8, agustus: 8, aug: 8, august: 8,
    sep: 9, september: 9, sept: 9,
    okt: 10, oktober: 10, oct: 10, october: 10,
    nov: 11, november: 11,
    des: 12, desember: 12, dec: 12, december: 12
  };

  function normalizeExcelDate(raw) {
    if (raw === undefined || raw === null) return { ok: false, error: 'Tanggal kosong' };
    var str = String(raw).trim();
    if (!str) return { ok: false, error: 'Tanggal kosong' };

    // Excel Serial Date (integer or float)
    if (typeof raw === 'number' || /^\d+(\.\d+)?$/.test(str)) {
      var num = Number(str);
      if (num >= 40000 && num <= 60000) {
        var serialInt = Math.floor(num);
        var frac = num - serialInt;
        var dt = new Date(Date.UTC(1899, 11, 30) + serialInt * 86400000);
        var yy = dt.getUTCFullYear();
        var mm = dt.getUTCMonth() + 1;
        var dd = dt.getUTCDate();
        if (!isValidYMD(yy, mm, dd)) return { ok: false, error: 'Tanggal serial Excel di luar rentang' };
        return { ok: true, iso: yy + '-' + pad2(mm) + '-' + pad2(dd), timeFrac: frac > 0.0001 ? frac : null };
      }
      return { ok: false, error: 'Angka tanggal tidak dikenali ("' + str + '")' };
    }

    // YYYY-MM-DD or YYYY/MM/DD
    var isoM = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})(?:[T\s](\d{1,2}):(\d{2}))?/.exec(str);
    if (isoM) {
      var y1 = parseInt(isoM[1], 10);
      var m1 = parseInt(isoM[2], 10);
      var d1 = parseInt(isoM[3], 10);
      if (!isValidYMD(y1, m1, d1)) return { ok: false, error: 'Tanggal kalender tidak valid ("' + str + '")' };
      var extraHm = (isoM[4] !== undefined && isoM[5] !== undefined) ? (pad2(isoM[4]) + ':' + isoM[5]) : '';
      return { ok: true, iso: y1 + '-' + pad2(m1) + '-' + pad2(d1), timeStr: extraHm };
    }

    // DD/MM/YYYY or DD-MM-YYYY
    var idM = /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/.exec(str);
    if (idM) {
      var d2 = parseInt(idM[1], 10);
      var m2 = parseInt(idM[2], 10);
      var y2 = parseInt(idM[3], 10);
      if (!isValidYMD(y2, m2, d2)) return { ok: false, error: 'Tanggal kalender tidak valid ("' + str + '")' };
      return { ok: true, iso: y2 + '-' + pad2(m2) + '-' + pad2(d2) };
    }

    // 15 Jan 2027 / 15 Agu 2027
    var txtM = /^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/.exec(str);
    if (txtM) {
      var d3 = parseInt(txtM[1], 10);
      var mName = txtM[2].toLowerCase();
      var m3 = MONTH_MAP[mName] || MONTH_MAP[mName.slice(0, 3)] || 0;
      var y3 = parseInt(txtM[3], 10);
      if (!isValidYMD(y3, m3, d3)) return { ok: false, error: 'Format tanggal teks tidak valid ("' + str + '")' };
      return { ok: true, iso: y3 + '-' + pad2(m3) + '-' + pad2(d3) };
    }

    return { ok: false, error: 'Format tanggal tidak dikenali ("' + str + '")' };
  }

  function normalizeTimeAndDuration(rawTime, rawDur, fallbackTimeStr, fallbackTimeFrac) {
    var durExplicit = Number(rawDur);
    var hasExplicitDur = Number.isFinite(durExplicit) && durExplicit > 0;
    var duration = hasExplicitDur ? Math.max(30, Math.min(480, Math.round(durExplicit))) : 60;

    var src = (rawTime !== undefined && rawTime !== null && String(rawTime).trim() !== '')
      ? rawTime
      : (fallbackTimeStr || (fallbackTimeFrac != null ? fallbackTimeFrac : ''));

    if (src === undefined || src === null || String(src).trim() === '') {
      return { hasTime: false, startTime: '', startMinute: null, duration: duration };
    }

    if (typeof src === 'number' || /^\d*\.?\d+$/.test(String(src).trim())) {
      var num = Number(src);
      if (Number.isFinite(num) && num >= 0) {
        var frac = num >= 1 ? (num % 1) : num;
        var mins = Math.round(frac * 1440);
        mins = Math.max(0, Math.min(1439, mins));
        var hh = Math.floor(mins / 60);
        var mm = mins % 60;
        return { hasTime: true, startTime: pad2(hh) + ':' + pad2(mm), startMinute: mins, duration: duration };
      }
    }

    var str = String(src).trim().replace(/wib/gi, '').trim();
    // Range e.g. 09:00-10:30 or 09.00 - 10.30
    var rangeM = /^(\d{1,2})[:.](\d{2})\s*[-]\s*(\d{1,2})[:.](\d{2})$/.exec(str);
    if (rangeM) {
      var sh = Math.max(0, Math.min(23, parseInt(rangeM[1], 10)));
      var sm = Math.max(0, Math.min(59, parseInt(rangeM[2], 10)));
      var eh = Math.max(0, Math.min(23, parseInt(rangeM[3], 10)));
      var em = Math.max(0, Math.min(59, parseInt(rangeM[4], 10)));
      var startM = sh * 60 + sm;
      var endM = eh * 60 + em;
      if (!hasExplicitDur && endM > startM) {
        duration = Math.max(30, Math.min(480, endM - startM));
      }
      return { hasTime: true, startTime: pad2(sh) + ':' + pad2(sm), startMinute: startM, duration: duration };
    }

    var singleM = /^(\d{1,2})[:.](\d{2})$/.exec(str);
    if (singleM) {
      var h1 = Math.max(0, Math.min(23, parseInt(singleM[1], 10)));
      var m1 = Math.max(0, Math.min(59, parseInt(singleM[2], 10)));
      return { hasTime: true, startTime: pad2(h1) + ':' + pad2(m1), startMinute: h1 * 60 + m1, duration: duration };
    }

    return { hasTime: false, startTime: '', startMinute: null, duration: duration };
  }

  function normalizeKind(raw) {
    var k = String(raw || '').trim().toLowerCase();
    if (/^(timebox|tb|blok|timeboxing|fokus)$/.test(k)) return 'timebox';
    if (/^(keduanya|both|all|agenda\+timebox|duaduanya)$/.test(k)) return 'both';
    return 'event';
  }

  function normalizeCategory(raw, titleStr) {
    var s = String(raw || '').trim();
    if (s) {
      var low = s.toLowerCase();
      for (var i = 0; i < VALID_CATEGORIES.length; i++) {
        if (VALID_CATEGORIES[i].toLowerCase() === low) return VALID_CATEGORIES[i];
      }
      if (/^(timeboxing|fokus)$/.test(low)) return 'Timebox';
      if (/^(olahraga|lari|fisik|gym|health)$/.test(low)) return 'Kebugaran';
      if (/^(akademik|kelas|uts|uas)$/.test(low)) return 'Kuliah';
      if (/^(kompetisi|contest)$/.test(low)) return 'Lomba';
      if (/^(sertif|bahasa|toefl|ielts|cfa|bmc)$/.test(low)) return 'Sertifikasi';
      if (/^(org|kspm|hima|bem)$/.test(low)) return 'Organisasi';
      if (/^(internship|pkL)$/.test(low)) return 'Magang';
    }
    var tl = String(titleStr || '').toLowerCase();
    if (/(lari|endurance|gym|kebugaran|kesemaptaan|pushup|jogging)/.test(tl)) return 'Kebugaran';
    if (/(beasiswa|unggulan|bulps|genbi|djarum|lpdp|bi )/.test(tl)) return 'Beasiswa';
    if (/(lomba|kbmk|keuangan|rgs|research|call for|hackathon|kompetisi)/.test(tl)) return 'Lomba';
    if (/(sertifikasi|cfa|bmc|bloomberg|pl-300|fmva|brevet|sap|toefl|ielts|wmi)/.test(tl)) return 'Sertifikasi';
    if (/(kuliah|uts|uas|matkul|akuntansi|sks)/.test(tl)) return 'Kuliah';
    if (/(skripsi|sempro|sidang)/.test(tl)) return 'Skripsi';
    if (/(magang|intern|ojk|kemenkeu|mandiri|bni|danantara)/.test(tl)) return 'Magang';
    if (/(kspm|bem|hima|komunita|organisasi)/.test(tl)) return 'Organisasi';
    return 'Rekrutmen';
  }

  function normalizeSource(raw) {
    var s = String(raw || '').trim();
    if (!s) return 'Restu Pribadi';
    var low = s.toLowerCase();
    if (low.indexOf('sinergi') !== -1) return 'Sinergi Tim+Restu';
    if (low.indexOf('tim') !== -1 || low.indexOf('airlangga') !== -1) return 'Tim Insan Airlangga';
    return 'Restu Pribadi';
  }

  function readCellValue(cEl, sharedStrings) {
    var t = cEl.getAttribute('t') || '';
    if (t === 'inlineStr') {
      var isArr = childElementsByLocal(cEl, 'is');
      return isArr.length ? collectRichText(isArr[0]) : collectRichText(cEl);
    }
    var vArr = childElementsByLocal(cEl, 'v');
    var vText = vArr.length ? (vArr[0].textContent || '') : '';
    if (t === 's') {
      var ix = parseInt(vText, 10);
      return Number.isFinite(ix) && sharedStrings[ix] !== undefined ? sharedStrings[ix] : '';
    }
    if (t === 'b') return vText === '1' ? 'TRUE' : 'FALSE';
    if (t === 'str' || t === 'e') return vText;
    if (vText !== '' && /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(vText.trim())) {
      return Number(vText.trim());
    }
    return vText;
  }

  function extractRowsFromSheetXml(sheetXmlStr, sharedStrings) {
    var doc = parseXmlDoc(sheetXmlStr);
    var rowEls = allElementsByLocal(doc, 'row');
    var rows = [];
    for (var i = 0; i < rowEls.length; i++) {
      var cEls = childElementsByLocal(rowEls[i], 'c');
      var rowArr = [];
      var seq = 0;
      for (var j = 0; j < cEls.length; j++) {
        var cEl = cEls[j];
        var ref = cEl.getAttribute('r');
        var colIx = ref ? colRefToIndex(ref) : -1;
        if (colIx < 0) colIx = seq;
        seq = colIx + 1;
        rowArr[colIx] = readCellValue(cEl, sharedStrings);
      }
      var hasVal = rowArr.some(function (cell) {
        return cell !== undefined && cell !== null && String(cell).trim() !== '';
      });
      if (hasVal) rows.push({ rowNum: parseInt(rowEls[i].getAttribute('r') || String(i + 1), 10) || (i + 1), cells: rowArr });
    }
    return rows;
  }

  function resolveTargetSheetPath(entries, wbXml, wbRelsXml) {
    var wbDoc = parseXmlDoc(wbXml);
    var sheets = allElementsByLocal(wbDoc, 'sheet');
    if (!sheets.length) return 'xl/worksheets/sheet1.xml';

    var targetSheetEl = sheets[0];
    for (var i = 0; i < sheets.length; i++) {
      var nm = String(sheets[i].getAttribute('name') || '').trim().toLowerCase();
      if (nm === 'template_agenda' || nm === 'template agenda') {
        targetSheetEl = sheets[i];
        break;
      }
    }

    var rid = targetSheetEl.getAttribute('r:id') || targetSheetEl.getAttribute('id') || '';
    if (wbRelsXml && rid) {
      var relsDoc = parseXmlDoc(wbRelsXml);
      var rels = allElementsByLocal(relsDoc, 'Relationship');
      for (var k = 0; k < rels.length; k++) {
        if (rels[k].getAttribute('Id') === rid) {
          var tgt = String(rels[k].getAttribute('Target') || '').replace(/^\/+/, '');
          if (tgt.indexOf('xl/') !== 0) tgt = 'xl/' + tgt.replace(/^\.\//, '');
          if (entries[tgt]) return tgt;
        }
      }
    }
    if (entries['xl/worksheets/sheet1.xml']) return 'xl/worksheets/sheet1.xml';
    var keys = Object.keys(entries).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/i.test(k); });
    return keys[0] || '';
  }

  async function extractRowsInSandbox(ab, fileName) {
    if (typeof Worker !== 'undefined' && typeof window !== 'undefined') {
      return await new Promise(function (resolve, reject) {
        var workerUrl = './assets/js/xlsx-worker.js';
        try {
          workerUrl = new URL('./assets/js/xlsx-worker.js', window.location.href).href;
        } catch (_) {}
        var w;
        var timer = null;
        var settled = false;
        function finish(fn, val) {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          try { if (w) w.terminate(); } catch (_) {}
          fn(val);
        }
        try {
          var safeUrl = (global.RC_SAFE_DOM && typeof global.RC_SAFE_DOM.toSafeWorkerUrl === 'function')
            ? global.RC_SAFE_DOM.toSafeWorkerUrl(workerUrl)
            : workerUrl;
          w = new Worker(safeUrl);
        } catch (_) {
          finish(resolve, null);
          return;
        }
        timer = setTimeout(function () {
          finish(reject, new Error('Timeout: parsing file .xlsx melebihi batas aman 10 detik.'));
        }, WORKER_TIMEOUT_MS);
        w.onmessage = function (ev) {
          var d = ev && ev.data ? ev.data : {};
          if (d.ok && d.result) {
            finish(resolve, d.result);
          } else {
            finish(reject, new Error(d.error || 'Gagal memproses file .xlsx di sandbox Worker.'));
          }
        };
        w.onerror = function (err) {
          finish(reject, new Error((err && err.message) || 'Worker .xlsx mengalami error keamanan.'));
        };
        var copyAb = ab.slice(0);
        w.postMessage({ type: 'parse-xlsx', id: 'rx-' + Date.now(), fileName: fileName, buffer: copyAb }, [copyAb]);
      });
    }
    return null;
  }

  async function parseXlsxFile(file, context) {
    context = context || {};
    if (!file) throw new Error('Tidak ada file yang dipilih.');
    var fileName = String(file.name || 'jadwal.xlsx');
    if (/\.xlsm$/i.test(fileName)) {
      throw new Error('File macro-enabled (.xlsm) ditolak demi keamanan.');
    }
    if (file.name && !/\.xlsx$/i.test(fileName)) {
      throw new Error('Format file "' + fileName + '" tidak didukung. Gunakan template .xlsx resmi dari tombol Unduh Template di atas.');
    }
    if (typeof file.size === 'number' && file.size > MAX_FILE_BYTES) {
      throw new Error('Ukuran file (' + (file.size / (1024 * 1024)).toFixed(2) + ' MB) melebihi batas maksimal 5 MB.');
    }

    var ab = typeof file.arrayBuffer === 'function'
      ? await file.arrayBuffer()
      : await new Response(file).arrayBuffer();
    var u8 = new Uint8Array(ab);
    if (u8.length < 22 || u8[0] !== 0x50 || u8[1] !== 0x4B || u8[2] !== 0x03 || u8[3] !== 0x04) {
      throw new Error('Magic bytes bukan arsip ZIP/.xlsx yang valid (50 4B 03 04).');
    }

    var workerRes = await extractRowsInSandbox(ab, fileName);
    var sheetPath = '';
    var rawRows = null;

    if (workerRes && Array.isArray(workerRes.rawRows)) {
      sheetPath = workerRes.sheetPath || 'xl/worksheets/sheet1.xml';
      rawRows = workerRes.rawRows;
    } else {
      var entries = parseZipDirectory(u8);
      var wbEntry = entries['xl/workbook.xml'];
      if (!wbEntry) {
        throw new Error('Struktur OpenXML tidak lengkap (xl/workbook.xml tidak ditemukan).');
      }
      var zipState = { uncompTotal: 0 };
      var wbXml = await readZipEntryText(u8, wbEntry, zipState);
      var wbRelsXml = entries['xl/_rels/workbook.xml.rels'] ? await readZipEntryText(u8, entries['xl/_rels/workbook.xml.rels'], zipState) : null;
      var ssXml = entries['xl/sharedStrings.xml'] ? await readZipEntryText(u8, entries['xl/sharedStrings.xml'], zipState) : null;

      var sharedStrings = [];
      if (ssXml) {
        var ssDoc = parseXmlDoc(ssXml);
        var siEls = allElementsByLocal(ssDoc, 'si');
        for (var i = 0; i < siEls.length; i++) {
          sharedStrings.push(collectRichText(siEls[i]));
        }
      }

      sheetPath = resolveTargetSheetPath(entries, wbXml, wbRelsXml);
      if (!sheetPath || !entries[sheetPath]) {
        throw new Error('Worksheet data tidak ditemukan di dalam file .xlsx.');
      }
      var sheetXml = await readZipEntryText(u8, entries[sheetPath], zipState);
      rawRows = extractRowsFromSheetXml(sheetXml, sharedStrings);
    }
    if (rawRows.length < 1) {
      throw new Error('Sheet "' + sheetPath + '" kosong tanpa baris header.');
    }

    var headerCells = rawRows[0].cells;
    var colMap = {};
    for (var c = 0; c < headerCells.length; c++) {
      var field = normalizeHeaderKey(headerCells[c]);
      if (field && colMap[field] === undefined) colMap[field] = c;
    }
    if (colMap.date === undefined || colMap.title === undefined) {
      throw new Error('Header kolom wajib "Tanggal" dan "Judul_Agenda" tidak ditemukan. Unduh ulang template resmi RESTU_COMPASS_Template_Agenda.xlsx.');
    }

    var dataRows = rawRows.slice(1);
    if (dataRows.length > MAX_DATA_ROWS) {
      throw new Error('Jumlah baris data (' + dataRows.length + ') melebihi batas maksimal 2.500 baris per unggahan.');
    }

    // Build duplicate & conflict lookup sets
    var existingEvents = []
      .concat(Array.isArray(context.customEvents) ? context.customEvents : [])
      .concat(Array.isArray(context.seedEvents) ? context.seedEvents : []);
    var existingBlocks = Array.isArray(context.timeboxBlocks) ? context.timeboxBlocks : [];

    var seenEvKeys = new Set();
    var seenTbKeys = new Set();
    var criticalByDate = {};

    existingEvents.forEach(function (ev) {
      if (!ev || !ev.date) return;
      var dIso = String(ev.date).slice(0, 10);
      var tKey = String(ev.title || ev.program || '').trim().toLowerCase();
      if (tKey) seenEvKeys.add(dIso + '|' + tKey);
      if (!criticalByDate[dIso]) criticalByDate[dIso] = [];
      if (ev.isCritical || Number(ev.urgency) >= 5 || !ev.isCustom) {
        criticalByDate[dIso].push(String(ev.title || ev.program || 'Agenda'));
      }
    });

    existingBlocks.forEach(function (b) {
      if (!b || !b.date) return;
      var dIso = String(b.date).slice(0, 10);
      var tKey = String(b.title || '').trim().toLowerCase();
      var sm = Number(b.startMinute) || 540;
      if (tKey) seenTbKeys.add(dIso + '|' + tKey + '|' + sm);
    });

    var parsedRows = [];
    for (var r = 0; r < dataRows.length; r++) {
      var dr = dataRows[r];
      var cells = dr.cells;
      var rawDate = colMap.date !== undefined ? cells[colMap.date] : '';
      var rawTitle = colMap.title !== undefined ? cells[colMap.title] : '';
      var rawKind = colMap.kind !== undefined ? cells[colMap.kind] : '';
      var rawCat = colMap.category !== undefined ? cells[colMap.category] : '';
      var rawTime = colMap.startTime !== undefined ? cells[colMap.startTime] : '';
      var rawDur = colMap.duration !== undefined ? cells[colMap.duration] : '';
      var rawSrc = colMap.source !== undefined ? cells[colMap.source] : '';
      var rawPrio = colMap.priority !== undefined ? cells[colMap.priority] : '';
      var rawDet = colMap.detail !== undefined ? cells[colMap.detail] : '';
      var rawOut = colMap.deliverable !== undefined ? cells[colMap.deliverable] : '';

      var titleStr = sanitizeFormulaText(String(rawTitle === undefined || rawTitle === null ? '' : rawTitle).trim()).slice(0, 160);
      var dateNorm = normalizeExcelDate(rawDate);
      var timeNorm = normalizeTimeAndDuration(rawTime, rawDur, dateNorm.timeStr, dateNorm.timeFrac);
      var kind = normalizeKind(rawKind);
      var category = normalizeCategory(rawCat, titleStr);
      var source = normalizeSource(rawSrc);
      var prioNum = parseInt(rawPrio, 10);
      var priority = Number.isFinite(prioNum) ? Math.max(1, Math.min(5, prioNum)) : 4;
      var detail = sanitizeFormulaText(String(rawDet === undefined || rawDet === null ? '' : rawDet).trim());
      var deliverable = sanitizeFormulaText(String(rawOut === undefined || rawOut === null ? '' : rawOut).trim());

      var isExample = /^\[contoh\]/i.test(titleStr);
      var errorMsg = '';
      if (!dateNorm.ok) {
        errorMsg = 'Baris ' + dr.rowNum + ': ' + dateNorm.error;
      } else if (!titleStr) {
        errorMsg = 'Baris ' + dr.rowNum + ': Judul_Agenda wajib diisi';
      }

      var status = 'VALID';
      var noteMsg = '';
      var dateIso = dateNorm.ok ? dateNorm.iso : String(rawDate || '');
      var tbMin = timeNorm.hasTime ? Math.max(300, Math.min(1350, timeNorm.startMinute)) : 540;

      if (errorMsg) {
        status = 'ERROR';
        noteMsg = errorMsg;
      } else if (isExample) {
        status = 'EXAMPLE';
        noteMsg = 'Baris contoh bawaan template';
      } else {
        var titleLow = titleStr.toLowerCase();
        var evDup = (kind === 'event' || kind === 'both') && seenEvKeys.has(dateIso + '|' + titleLow);
        var tbDup = (kind === 'timebox' || kind === 'both') && seenTbKeys.has(dateIso + '|' + titleLow + '|' + tbMin);
        if ((kind === 'both' && evDup && tbDup) || (kind === 'event' && evDup) || (kind === 'timebox' && tbDup)) {
          status = 'DUPLICATE';
          noteMsg = 'Sudah ada di kalender / file';
        } else if (criticalByDate[dateIso] && criticalByDate[dateIso].length > 0) {
          status = 'CONFLICT_INFO';
          noteMsg = 'Ada agenda lain di tanggal ini (' + criticalByDate[dateIso][0] + ')';
        }
        if (status === 'VALID' || status === 'CONFLICT_INFO') {
          if (kind === 'event' || kind === 'both') seenEvKeys.add(dateIso + '|' + titleLow);
          if (kind === 'timebox' || kind === 'both') seenTbKeys.add(dateIso + '|' + titleLow + '|' + tbMin);
        }
      }

      parsedRows.push({
        uid: 'XROW-' + r + '-' + dr.rowNum,
        rowNum: dr.rowNum,
        date: dateIso,
        title: titleStr,
        kind: kind,
        category: category,
        startTime: timeNorm.hasTime ? timeNorm.startTime : (kind === 'timebox' ? '09:00' : ''),
        startMinute: timeNorm.hasTime ? tbMin : (kind === 'timebox' ? 540 : null),
        duration: timeNorm.duration,
        source: source,
        priority: priority,
        detail: detail,
        deliverable: deliverable,
        status: status,
        noteMsg: noteMsg,
        isExample: isExample
      });
    }

    return {
      ok: true,
      fileName: fileName,
      rows: parsedRows
    };
  }

  global.RC_XLSX_ENGINE = {
    VALID_CATEGORIES: VALID_CATEGORIES.slice(),
    EXAMPLE_ROWS: EXAMPLE_ROWS.slice(),
    generateTemplateBlob: generateTemplateBlob,
    downloadTemplate: downloadTemplate,
    parseXlsxFile: parseXlsxFile,
    normalizeExcelDate: normalizeExcelDate,
    normalizeTimeAndDuration: normalizeTimeAndDuration
  };
})(typeof window !== 'undefined' ? window : globalThis);
