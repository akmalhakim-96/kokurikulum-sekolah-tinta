/**
 * Backend Apps Script untuk Sistem Kokurikulum Sekolah Tinta.
 *
 * Semua data disimpan dalam Google Sheet "PANGKALAN DATA KOKURIKULUM" dan
 * semua fail bukti (sijil, surat) disimpan dalam folder Drive BUKTI KOKURIKULUM.
 * App web (React) memanggil skrip ini melalui URL Web App:
 *   GET  ?action=getAll                 -> semua data untuk app
 *   POST {action: ..., ...}             -> tulis data (body dihantar sebagai text/plain)
 *
 * Skrip ini generik: ia membaca dan menulis baris mengikut TAJUK LAJUR di baris 1.
 * Jangan tukar tajuk lajur dalam Sheet tanpa tukar app.
 */

// ID Sheet induk. Jika skrip ini dicipta dari menu Extensions > Apps Script
// di dalam Sheet itu sendiri, biarkan kosong.
var SPREADSHEET_ID = '';

// Tab yang boleh dibaca oleh app.
var READ_TABS = [
  'MURID', 'GURU', 'IBU BAPA', 'TAKWIM', 'KEHADIRAN', 'LAPORAN AKTIVITI',
  'DUTY LIVING SKILLS', 'ACARA', 'PENCAPAIAN', 'HEBAHAN'
];

// Tab yang boleh ditulis oleh app, dan lajur kunci setiap tab.
var WRITE_TABS = {
  'MURID': ['ID MURID'],
  'GURU': ['ID GURU', 'NAMA PENUH GURU'],
  'IBU BAPA': ['EMEL IBU BAPA', 'ID MURID'],
  'TAKWIM': ['ID SESI', 'NAMA UNIT KOKURIKULUM'],
  'KEHADIRAN': ['ID MURID', 'ID SESI'],
  'LAPORAN AKTIVITI': ['ID LAPORAN'],
  'DUTY LIVING SKILLS': ['ID SESI', 'KELAS'],
  'ACARA': ['ID ACARA'],
  'PENCAPAIAN': ['ID BUKTI'],
  'HEBAHAN': ['ID HEBAHAN']
};

// ---------------------------------------------------------------- HTTP

function doGet(e) {
  var p = (e && e.parameter) || {};
  try {
    if (p.action === 'ping') return json_({ ok: true, time: new Date().toISOString() });
    // Bacaan juga boleh melalui POST (disyorkan, supaya token tidak muncul dalam URL).
    var who = identify_(p.idToken);
    return json_(read_(who, p.action || 'getAll', p));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'Data tidak sah' });
  }
  // Semakan AI (SemakanAI.gs) mengambil masa; jalankan tanpa kunci skrip supaya tulisan lain tidak tersekat.
  if (body.action === 'analyseDocuments') {
    try {
      return json_(Object.assign({ ok: true }, analyseDocuments_(identify_(body.idToken), body)));
    } catch (err) {
      return json_({ ok: false, error: String(err && err.message || err) });
    }
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var result = handle_(body);
    SpreadsheetApp.flush();
    return json_(Object.assign({ ok: true }, result || {}));
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function handle_(b) {
  var who = identify_(b.idToken);
  var user = who.role === 'ibubapa' ? 'IBU BAPA' : (who.email || b.user || 'app');
  if (READ_ACTIONS.indexOf(b.action) >= 0) return read_(who, b.action, b);
  if (b.action === 'submitParentAchievement') {
    requireParentOf_(who, (b.row || {})['ID MURID']);
    var by = String(b.submittedBy || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 150);
    return submitParentAchievement_(who.role === 'ibubapa' ? 'IBU BAPA: ' + (by || '-') : user, b);
  }
  if (b.action === 'loginParent') return loginParent_(b);
  if (b.action === 'loginCoordinator') return loginCoordinator_(b);
  if (b.action === 'loginTeacher') return loginTeacher_(b);
  if (b.action === 'reviewAchievement') {
    requireAdmin_(who);
    return reviewAchievement_(user, b);
  }
  // Semua tindakan tulis lain: guru atau admin sahaja.
  requireRole_(who, ['admin', 'guru']);
  if (who.role === 'ibubapa' || who.role === 'none') throw new Error('Sila masukkan kod guru.');
  if ((b.action === 'upsertRows' || b.action === 'deleteRows') && b.tab === 'PENCAPAIAN' && who.role !== 'admin') {
    guardParentRows_(b.action === 'deleteRows' ? (b.match || []) : (b.rows || []));
  }
  if (b.action === 'upsertRows' && b.tab === 'MURID' && who.role !== 'admin') {
    // App guru tidak menerima No. KP; jangan padam No. KP sedia ada bila baris murid disimpan.
    (b.rows || []).forEach(function (r) { if (!String(r[IC_COLUMN] || '').trim()) delete r[IC_COLUMN]; });
  }
  if ((b.action === 'saveSettings' || b.action === 'saveUnits') && who.role !== 'admin' && who.role !== 'open') {
    throw new Error('Hanya admin boleh menukar tetapan.');
  }
  switch (b.action) {
    case 'upsertRows':
      checkTab_(b.tab);
      var n = upsertRows_(b.tab, b.keys || WRITE_TABS[b.tab], b.rows || []);
      log_(user, 'KEMAS KINI', b.tab, '', n + ' baris');
      return { count: n };
    case 'deleteRows':
      checkTab_(b.tab);
      var d = deleteRows_(b.tab, b.match || []);
      log_(user, 'PADAM', b.tab, '', d + ' baris');
      return { count: d };
    case 'replaceGroup':
      // Padam semua baris dengan nilai lajur tertentu, kemudian tulis baris baharu.
      checkTab_(b.tab);
      var m = {};
      m[b.column] = b.value;
      deleteRows_(b.tab, [m]);
      appendRows_(b.tab, b.rows || []);
      log_(user, 'GANTI', b.tab, b.value, (b.rows || []).length + ' baris');
      return {};
    case 'saveAttendance':
      return saveAttendance_(user, b.upserts || [], b.deletes || []);
    case 'saveSettings':
      saveSettings_(b.settings || {});
      log_(user, 'KEMAS KINI', 'TETAPAN', '', Object.keys(b.settings || {}).join(', '));
      return {};
    case 'saveUnits':
      saveUnits_(b.units || []);
      log_(user, 'KEMAS KINI', 'TETAPAN', 'SENARAI UNIT', (b.units || []).length + ' unit');
      return {};
    case 'uploadFile':
      return { url: uploadFile_(b) };
    default:
      throw new Error('Tindakan tidak dikenali: ' + b.action);
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function checkTab_(tab) {
  if (!WRITE_TABS[tab]) throw new Error('Tab tidak boleh ditulis: ' + tab);
}

// ---------------------------------------------------------------- Sheet helpers

function ss_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function sheet_(tab) {
  var sh = ss_().getSheetByName(tab);
  if (!sh) throw new Error('Tab tidak dijumpai: ' + tab);
  return sh;
}

function headers_(sh) {
  return sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) {
    return String(h).trim();
  });
}

/** Lajur bertajuk "(AUTO)" ialah formula: skrip tidak menulis ke lajur itu atau lajur selepasnya. */
function writableWidth_(head) {
  for (var i = 0; i < head.length; i++) if (/\(AUTO\)/.test(head[i])) return i;
  return head.length;
}

function cellOut_(v) {
  if (v instanceof Date) {
    return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return v;
}

function readTab_(tab) {
  var sh = sheet_(tab);
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return [];
  var head = headers_(sh);
  var values = sh.getRange(2, 1, lastRow - 1, head.length).getValues();
  var out = [];
  for (var r = 0; r < values.length; r++) {
    var row = values[r];
    if (row.every(function (c) { return c === '' || c === null; })) continue;
    var obj = {};
    for (var c = 0; c < head.length; c++) {
      if (head[c]) obj[head[c]] = cellOut_(row[c]);
    }
    out.push(obj);
  }
  return out;
}

function keyOf_(obj, keys) {
  return keys.map(function (k) { return String(obj[k] === undefined ? '' : obj[k]).trim(); }).join('\u0001');
}

/** Kemas kini baris yang sepadan dengan lajur kunci, atau tambah baris baharu. */
function upsertRows_(tab, keys, rows) {
  if (!rows.length) return 0;
  var sh = sheet_(tab);
  var head = headers_(sh);
  head = head.slice(0, writableWidth_(head));
  var lastRow = lastDataRow_(sh, head.length);
  var existing = lastRow > 1 ? sh.getRange(2, 1, lastRow - 1, head.length).getValues() : [];
  var index = {};
  existing.forEach(function (row, i) {
    var o = {};
    head.forEach(function (h, c) { o[h] = row[c]; });
    var k = keyOf_(o, keys);
    if (k.replace(/\u0001/g, '') !== '') index[k] = i;
  });
  var toAppend = [];
  rows.forEach(function (obj) {
    var k = keyOf_(obj, keys);
    if (index.hasOwnProperty(k)) {
      var i = index[k];
      head.forEach(function (h, c) {
        if (obj.hasOwnProperty(h)) existing[i][c] = obj[h];
      });
      existing[i]._dirty = true;
    } else {
      var newRow = head.map(function (h) { return obj.hasOwnProperty(h) ? obj[h] : ''; });
      index[k] = existing.length + toAppend.length;
      toAppend.push(newRow);
    }
  });
  // Tulis semula hanya baris yang berubah (berkumpulan) supaya formula lain tidak tersentuh.
  existing.forEach(function (row, i) {
    if (row._dirty) {
      delete row._dirty;
      sh.getRange(i + 2, 1, 1, head.length).setValues([row.slice(0, head.length)]);
    }
  });
  if (toAppend.length) {
    sh.getRange(lastRow + 1, 1, toAppend.length, head.length).setValues(toAppend);
  }
  return rows.length;
}

function appendRows_(tab, rows) {
  if (!rows.length) return;
  var sh = sheet_(tab);
  var head = headers_(sh);
  head = head.slice(0, writableWidth_(head));
  var data = rows.map(function (obj) {
    return head.map(function (h) { return obj.hasOwnProperty(h) ? obj[h] : ''; });
  });
  sh.getRange(lastDataRow_(sh, head.length) + 1, 1, data.length, head.length).setValues(data);
}

/** Baris terakhir yang ada data dalam lajur boleh-tulis (abaikan lajur formula yang melimpah). */
function lastDataRow_(sh, width) {
  var last = sh.getLastRow();
  if (last < 2) return 1;
  var vals = sh.getRange(2, 1, last - 1, width).getValues();
  for (var r = vals.length - 1; r >= 0; r--) {
    if (vals[r].some(function (c) { return c !== '' && c !== null; })) return r + 2;
  }
  return 1;
}

/** Padam baris yang sepadan dengan mana-mana objek dalam senarai `match`. */
function deleteRows_(tab, match) {
  if (!match.length) return 0;
  var sh = sheet_(tab);
  var head = headers_(sh);
  var lastRow = sh.getLastRow();
  if (lastRow < 2) return 0;
  var values = sh.getRange(2, 1, lastRow - 1, head.length).getValues();
  var toDelete = [];
  values.forEach(function (row, i) {
    var hit = match.some(function (m) {
      return Object.keys(m).every(function (k) {
        var c = head.indexOf(k);
        return c >= 0 && String(row[c]).trim() === String(m[k]).trim();
      });
    });
    if (hit) toDelete.push(i + 2);
  });
  for (var j = toDelete.length - 1; j >= 0; j--) sh.deleteRow(toDelete[j]);
  return toDelete.length;
}

function log_(user, action, tab, id, detail) {
  try {
    sheet_('LOG').appendRow([new Date(), user, action, tab, id, detail]);
  } catch (e) { /* log tidak wajib */ }
}

// ---------------------------------------------------------------- Kehadiran

function saveAttendance_(user, upserts, deletes) {
  // Lengkapkan maklumat sesi (tarikh, sesi ke-, kategori) daripada TAKWIM.
  var takwim = readTab_('TAKWIM');
  var sesi = {};
  takwim.forEach(function (t) { if (!sesi[t['ID SESI']]) sesi[t['ID SESI']] = t; });
  var now = new Date();
  var rows = upserts.map(function (u) {
    var t = sesi[u['ID SESI']] || {};
    return {
      'ID REKOD': u['ID MURID'] + '|' + u['ID SESI'],
      'ID SESI': u['ID SESI'],
      'TARIKH': u['TARIKH'] || t['TARIKH'] || '',
      'SESI KE-': u['SESI KE-'] || t['SESI KE-'] || '',
      'KATEGORI': u['KATEGORI'] || t['KATEGORI KOKURIKULUM'] || '',
      'NAMA UNIT': u['NAMA UNIT'] || '',
      'ID MURID': u['ID MURID'],
      'NAMA MURID': u['NAMA MURID'] || '',
      'KELAS': u['KELAS'] || '',
      'STATUS': u['STATUS'],
      'CATATAN': u['CATATAN'] || '',
      'DIREKOD OLEH': user,
      'MASA DIREKOD': now
    };
  });
  upsertRows_('KEHADIRAN', ['ID MURID', 'ID SESI'], rows);
  var removed = deleteRows_('KEHADIRAN', deletes.map(function (d) {
    return { 'ID MURID': d['ID MURID'], 'ID SESI': d['ID SESI'] };
  }));
  log_(user, 'KEHADIRAN', 'KEHADIRAN', '', rows.length + ' ditanda, ' + removed + ' dikosongkan');
  return { count: rows.length, removed: removed };
}

// ---------------------------------------------------------------- Tetapan

function readSettings_() {
  var sh = sheet_('TETAPAN');
  var values = sh.getRange(4, 1, Math.max(sh.getLastRow() - 3, 1), 2).getValues();
  var out = {};
  values.forEach(function (r) { if (String(r[0]).trim()) out[String(r[0]).trim()] = cellOut_(r[1]); });
  return out;
}

function readUnits_() {
  var sh = sheet_('TETAPAN');
  var values = sh.getRange(4, 12, Math.max(sh.getLastRow() - 3, 1), 2).getValues();
  return values.filter(function (r) { return String(r[0]).trim(); })
    .map(function (r) { return { unit: String(r[0]).trim(), kategori: String(r[1]).trim() }; });
}

function saveSettings_(settings) {
  var sh = sheet_('TETAPAN');
  var last = Math.max(sh.getLastRow(), 4);
  var range = sh.getRange(4, 1, last - 3, 2);
  var values = range.getValues();
  Object.keys(settings).forEach(function (key) {
    var found = false;
    for (var i = 0; i < values.length; i++) {
      if (String(values[i][0]).trim() === key) { values[i][1] = settings[key]; found = true; break; }
    }
    if (!found) {
      // Cari baris kosong pertama dalam lajur A.
      for (var j = 0; j < values.length; j++) {
        if (!String(values[j][0]).trim()) { values[j][0] = key; values[j][1] = settings[key]; found = true; break; }
      }
      if (!found) values.push([key, settings[key]]);
    }
  });
  sh.getRange(4, 1, values.length, 2).setValues(values);
}

function saveUnits_(units) {
  var sh = sheet_('TETAPAN');
  var last = Math.max(sh.getLastRow(), 4);
  sh.getRange(4, 12, last - 3, 2).clearContent();
  if (units.length) {
    sh.getRange(4, 12, units.length, 2).setValues(units.map(function (u) { return [u.unit, u.kategori]; }));
  }
}

// ---------------------------------------------------------------- Drive

function folderByName_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}

// ---------------------------------------------------------------- Senarai murid (ibu bapa)

// Sheet "LIST PELAJAR SEKOLAH TINTA" (senarai rasmi sekolah) digunakan untuk ibu bapa
// mencari nama anak dan mengesahkan No. KP. Lajur: ID MURID, NAMA MURID, KELAS,
// KAD PENGENALAN, PERINGKAT. Kosongkan ID untuk guna tab MURID sahaja.
var SENARAI_MURID_ID = '1N03oo5Eja14nD93yqtobRPHWd9g_2_qBfIiygqLORgc';
var SENARAI_MURID_TAB = 'LIST MURID SEKOLAH TINTA';

/**
 * Murid dalam bentuk lajur tab MURID ('ID MURID','NAMA PENUH','KELAS','NO. KP / MYKID','TAHAP').
 * Senarai sekolah didahulukan; murid tab MURID yang tiada dalam senarai itu ditambah.
 */
function allStudents_() {
  var out = [], seen = {};
  if (SENARAI_MURID_ID) {
    var sh = SpreadsheetApp.openById(SENARAI_MURID_ID).getSheetByName(SENARAI_MURID_TAB);
    var values = sh ? sh.getDataRange().getValues() : [];
    var head = (values[0] || []).map(function (h) { return String(h).trim().toUpperCase(); });
    var col = function (name) { return head.indexOf(name); };
    var cId = col('ID MURID'), cNama = col('NAMA MURID'), cKelas = col('KELAS'), cKp = col('KAD PENGENALAN'), cTahap = col('PERINGKAT');
    for (var r = 1; r < values.length; r++) {
      var id = String(values[r][cId] || '').trim();
      if (!id || seen[id]) continue;
      seen[id] = true;
      out.push({
        'ID MURID': id,
        'NAMA PENUH': String(values[r][cNama] || '').trim(),
        'KELAS': String(values[r][cKelas] || '').trim(),
        'NO. KP / MYKID': cKp >= 0 ? values[r][cKp] : '',
        'TAHAP': cTahap >= 0 ? String(values[r][cTahap] || '').trim() : ''
      });
    }
  }
  readTab_('MURID').forEach(function (m) {
    var id = String(m['ID MURID'] || '').trim();
    if (id && !seen[id]) { seen[id] = true; out.push(m); }
  });
  return out;
}

function findStudent_(studentId) {
  var id = String(studentId || '').trim();
  return allStudents_().filter(function (m) { return String(m['ID MURID']) === id; })[0];
}

// ---------------------------------------------------------------- Bukti ibu bapa (audit)

// Fail yang ibu bapa muat naik disimpan dalam folder sekolah "KOKURIKULUM 2027" (Shared drive):
//   KOKURIKULUM 2027 / BUKTI PAJSK IBU BAPA / <KELAS> / <ID MURID - NAMA> /
//     2027-03-14_NEGERI_SUKAN-&-PERMAINAN_Kejohanan-Catur_SIJIL.pdf
// Selepas penyelaras menyemak, nama fail diawali LULUS_ atau DITOLAK_ supaya juruaudit
// nampak status setiap bukti terus dalam Drive.
var FOLDER_BUKTI_IBU_BAPA_ID = '1Wu8fpUoJ9Sx2iwsrBeZNUHJJfUJmI6Mo';
var NAMA_FOLDER_BUKTI_IBU_BAPA = 'BUKTI PAJSK IBU BAPA';

function parentEvidenceFolder_(studentId) {
  var murid = findStudent_(studentId);
  if (!murid) throw new Error('Murid tidak dijumpai: ' + studentId);
  var root = folderByName_(DriveApp.getFolderById(FOLDER_BUKTI_IBU_BAPA_ID), NAMA_FOLDER_BUKTI_IBU_BAPA);
  var kelas = folderByName_(root, String(murid['KELAS'] || 'TANPA KELAS').toUpperCase().trim());
  return folderByName_(kelas, studentId + ' - ' + murid['NAMA PENUH']);
}

/** Tambah awalan status (LULUS_/DITOLAK_) pada fail bukti dalam pautan Drive. */
function markEvidenceFiles_(urls, status) {
  urls.forEach(function (url) {
    var m = String(url || '').match(/[-\w]{25,}/);
    if (!m) return;
    try {
      var f = DriveApp.getFileById(m[0]);
      var base = f.getName().replace(/^(LULUS|DITOLAK|MENUNGGU)_/, '');
      f.setName(status === 'MENUNGGU' ? base : status + '_' + base);
    } catch (err) {
      // fail dipadam / tiada akses: abaikan, status tetap direkod dalam Sheet
    }
  });
}

/** Folder bukti murid: BUKTI KOKURIKULUM <tahun>/<KELAS>/<ID - NAMA>. */
function studentFolder_(studentId) {
  var settings = readSettings_();
  var root = DriveApp.getFolderById(String(settings['ID FOLDER BUKTI']));
  var murid = findStudent_(studentId);
  if (!murid) throw new Error('Murid tidak dijumpai: ' + studentId);
  var kelas = folderByName_(root, String(murid['KELAS'] || 'TANPA KELAS').toUpperCase());
  var folder = folderByName_(kelas, studentId + ' - ' + murid['NAMA PENUH']);
  if (!murid['FOLDER BUKTI'] && readTab_('MURID').some(function (m) { return String(m['ID MURID']) === String(studentId); })) {
    upsertRows_('MURID', ['ID MURID'], [{ 'ID MURID': studentId, 'FOLDER BUKTI': folder.getUrl() }]);
  }
  return folder;
}

function safeName_(s) {
  return String(s || '').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, '-').slice(0, 80);
}

/**
 * Muat naik satu fail (base64). b.target: 'murid' (perlukan b.studentId) atau 'acara'.
 * Nama fail: TARIKH_KATEGORI_NAMA-ACARA_JENIS.ext
 */
function uploadFile_(b) {
  var folder;
  if (b.target === 'acara') {
    folder = DriveApp.getFolderById(String(readSettings_()['ID FOLDER SURAT ACARA']));
  } else if (b.target === 'ibubapa') {
    folder = parentEvidenceFolder_(b.studentId);
  } else {
    folder = studentFolder_(b.studentId);
  }
  var ext = (String(b.fileName || '').match(/\.[A-Za-z0-9]+$/) || [''])[0];
  var name = [
    b.date || Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    safeName_(b.level),
    safeName_(b.category),
    safeName_(b.programName),
    (b.kind || 'BUKTI').toUpperCase()
  ].filter(String).join('_') + ext;
  var blob = Utilities.newBlob(Utilities.base64Decode(b.base64), b.mimeType || 'application/octet-stream', name);
  var file = folder.createFile(blob);
  return file.getUrl();
}

/** Ibu bapa hantar pencapaian luar: muat naik sijil + surat, tambah baris MENUNGGU. */
function submitParentAchievement_(user, b) {
  var row = b.row || {};
  var common = { target: 'ibubapa', studentId: row['ID MURID'], date: row['TARIKH ACARA'], level: row['PERINGKAT PENGLIBATAN'],
    category: row['KATEGORI'], programName: row['NAMA PROGRAM'] };
  if (b.certificate) {
    row['SIJIL (PAUTAN)'] = uploadFile_(Object.assign({}, common, b.certificate, { target: 'ibubapa', kind: 'SIJIL' }));
  }
  if (b.letter) {
    row['SURAT PAJSK / BSKK (PAUTAN)'] = uploadFile_(Object.assign({}, common, b.letter, { target: 'ibubapa', kind: 'SURAT' }));
  }
  row['ID BUKTI'] = row['ID BUKTI'] || 'IB-' + new Date().getTime();
  row['SUMBER'] = 'IBU BAPA';
  row['STATUS SEMAKAN'] = 'MENUNGGU';
  row['MASA HANTAR'] = new Date();
  row['DIHANTAR OLEH'] = user;
  // Medan kelulusan hanya boleh diisi oleh penyelaras.
  delete row['MARKAH DILULUSKAN']; delete row['DISEMAK OLEH']; delete row['TARIKH SEMAK'];
  appendRows_('PENCAPAIAN', [row]);
  log_(user, 'HANTAR IBU BAPA', 'PENCAPAIAN', row['ID BUKTI'], row['NAMA PROGRAM']);
  return { id: row['ID BUKTI'], certificateUrl: row['SIJIL (PAUTAN)'] || '', letterUrl: row['SURAT PAJSK / BSKK (PAUTAN)'] || '' };
}

// ---------------------------------------------------------------- Identiti dan kebenaran
//
// Tiada Google Cloud. Token sesi dicipta oleh LogMasuk.gs:
//   admin   : penyelaras, log masuk dengan kata laluan (Script Property PENYELARAS_PASSWORD)
//   ibubapa : ibu bapa, log masuk dengan nama anak + No. KP / MyKid anak (hanya anak itu)
//   open    : app guru (token kod guru, atau tanpa token jika Script Property GURU_KOD
//             kosong). Boleh baca/tulis data biasa, tetapi TIDAK boleh meluluskan hantaran
//             ibu bapa, mengubah baris hantaran ibu bapa, menghantar bagi pihak ibu bapa,
//             atau melihat No. KP murid.
//   none    : tanpa token bila GURU_KOD ditetapkan. Hanya boleh cari nama murid dan log masuk.

var READ_ACTIONS = ['getAll', 'getParentData', 'searchStudents', 'whoami'];
var IC_COLUMN = 'NO. KP / MYKID';

function identify_(token) {
  var p = verifySession_(token);
  if (p && p.k === 'a') return { role: 'admin', email: 'PENYELARAS', studentIds: [] };
  if (p && p.k === 'p') return { role: 'ibubapa', email: '', studentIds: (p.s || []).map(String) };
  if (p && p.k === 'g') return { role: 'open', email: 'GURU', studentIds: [] };
  return { role: teacherCode_() ? 'none' : 'open', email: '', studentIds: [] };
}

function requireRole_(who, roles) {
  if (who.role === 'open') return;
  if (roles.indexOf(who.role) < 0) throw new Error('Tiada kebenaran.');
}

/** Hanya penyelaras yang log masuk (mod terbuka tidak dikira). */
function requireAdmin_(who) {
  if (who.role !== 'admin') throw new Error('Hanya penyelaras kokurikulum boleh berbuat demikian. Sila log masuk di halaman semakan.');
}

function requireParentOf_(who, studentId) {
  if (who.role === 'admin') return;
  if (who.role !== 'ibubapa' || who.studentIds.indexOf(String(studentId)) < 0) {
    throw new Error('Sila log masuk dengan No. KP / MyKid anak ini dahulu.');
  }
}

/** Guru tidak boleh mengubah hantaran ibu bapa (hanya penyelaras). */
function guardParentRows_(rows) {
  var parentIds = {};
  readTab_('PENCAPAIAN').forEach(function (r) { if (r['SUMBER'] === 'IBU BAPA') parentIds[r['ID BUKTI']] = true; });
  rows.forEach(function (r) {
    if (parentIds[r['ID BUKTI']]) throw new Error('Hantaran ibu bapa hanya boleh disemak oleh penyelaras.');
  });
}

function read_(who, action, p) {
  if (action === 'whoami') return { ok: true, role: who.role, email: who.email, studentIds: who.studentIds };
  if (action === 'searchStudents') {
    // Untuk ibu bapa log masuk: nama dan kelas sahaja, tiada No. KP dipulangkan.
    var q = String(p.q || '').toUpperCase().trim();
    if (q.length < 3) return { ok: true, results: [] };
    var words = q.split(/\s+/);
    var results = allStudents_().filter(function (m) {
      var n = String(m['NAMA PENUH']).toUpperCase();
      return words.every(function (w) { return n.indexOf(w) >= 0; });
    }).slice(0, 15).map(function (m) {
      return { id: m['ID MURID'], name: m['NAMA PENUH'], kelas: m['KELAS'] };
    });
    return { ok: true, results: results };
  }
  if (action === 'getParentData') {
    var ids = who.role === 'ibubapa' ? who.studentIds
      : who.role === 'admin' ? String(p.studentIds || '').split(',').filter(String) : [];
    var ach = readTab_('PENCAPAIAN').filter(function (a) { return ids.indexOf(String(a['ID MURID'])) >= 0; });
    return { ok: true, role: who.role, children: studentsBrief_(ids), achievements: ach };
  }
  // getAll: app guru (mod terbuka) dan penyelaras. No. KP hanya untuk penyelaras.
  if (who.role === 'ibubapa' || who.role === 'none') throw new Error('Sila masukkan kod guru.');
  var out = getAll_();
  if (who.role !== 'admin') {
    (out.data['MURID'] || []).forEach(function (m) { delete m[IC_COLUMN]; });
  }
  out.role = who.role;
  out.email = who.email;
  return out;
}

/** Penyelaras lulus / tolak hantaran. */
function reviewAchievement_(user, b) {
  var status = String(b.status || '').toUpperCase();
  if (['LULUS', 'DITOLAK', 'MENUNGGU'].indexOf(status) < 0) throw new Error('Status tidak sah.');
  var row = {
    'ID BUKTI': b.id,
    'STATUS SEMAKAN': status,
    'DISEMAK OLEH': user,
    'TARIKH SEMAK': new Date()
  };
  if (b.score !== undefined) row['MARKAH DILULUSKAN'] = b.score;
  if (b.category !== undefined) row['KATEGORI'] = b.category;
  if (b.note !== undefined) row['CATATAN PENYELARAS'] = b.note;
  upsertRows_('PENCAPAIAN', ['ID BUKTI'], [row]);
  var saved = readTab_('PENCAPAIAN').filter(function (r) { return String(r['ID BUKTI']) === String(b.id); })[0];
  if (saved && saved['SUMBER'] === 'IBU BAPA') {
    markEvidenceFiles_([saved['SIJIL (PAUTAN)'], saved['SURAT PAJSK / BSKK (PAUTAN)']], status);
  }
  log_(user, 'SEMAK ' + status, 'PENCAPAIAN', b.id, b.note || '');
  return {};
}

// ---------------------------------------------------------------- getAll

function getAll_() {
  var data = {};
  READ_TABS.forEach(function (t) { data[t] = readTab_(t); });
  data['TETAPAN'] = readSettings_();
  data['UNIT'] = readUnits_();
  return { ok: true, data: data, time: new Date().toISOString() };
}
