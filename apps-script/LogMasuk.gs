/**
 * Log masuk tanpa Google Cloud. Semakan dibuat dalam Apps Script sahaja.
 *
 *   Ibu bapa : cari nama anak, taip No. KP / MyKid anak (lajur MURID "NO. KP / MYKID").
 *              Tiada pendaftaran. Token sesi memegang senarai ID murid yang disahkan.
 *   Penyelaras: satu kata laluan (Script Property PENYELARAS_PASSWORD) untuk halaman semakan.
 *   Guru     : tiada log masuk (app guru seperti biasa). Guru tidak boleh meluluskan hantaran
 *              ibu bapa dan tidak menerima No. KP murid daripada skrip.
 *
 * Token sesi: <data base64>.<tandatangan HMAC>, kunci rahsia dalam Script Properties
 * (SESSION_SECRET, dicipta automatik). Tukar / padam kunci itu untuk log keluar semua orang.
 */

var COORD_SESSION_DAYS = 7;
var PARENT_SESSION_DAYS = 30;
var MAX_FAILS = 5;            // cubaan gagal ...
var FAIL_WINDOW_SEC = 1800;   // ... dalam 30 minit

// ---------------------------------------------------------------- Token

function sessionSecret_() {
  var props = PropertiesService.getScriptProperties();
  var s = props.getProperty('SESSION_SECRET');
  if (!s) {
    s = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('SESSION_SECRET', s);
  }
  return s;
}

function b64_(bytesOrString) {
  return Utilities.base64EncodeWebSafe(bytesOrString).replace(/=+$/, '');
}

function signSession_(payload) {
  var data = b64_(Utilities.newBlob(JSON.stringify(payload)).getBytes());
  var sig = b64_(Utilities.computeHmacSha256Signature(data, sessionSecret_()));
  return data + '.' + sig;
}

/** Pulangkan payload token jika sah dan belum tamat, jika tidak null. */
function verifySession_(token) {
  if (!token || typeof token !== 'string' || token.indexOf('.') < 0) return null;
  var parts = token.split('.');
  if (parts.length !== 2) return null;
  var expect = b64_(Utilities.computeHmacSha256Signature(parts[0], sessionSecret_()));
  if (!safeEqual_(expect, parts[1])) return null;
  try {
    var pad = parts[0] + '==='.slice((parts[0].length + 3) % 4);
    var p = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(pad)).getDataAsString());
    if (!p || !p.exp || p.exp < Date.now()) return null;
    return p;
  } catch (err) {
    return null;
  }
}

function safeEqual_(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// ---------------------------------------------------------------- Had cubaan

function tooManyFails_(key) {
  return Number(CacheService.getScriptCache().get('fail_' + key) || 0) >= MAX_FAILS;
}

function noteFail_(key) {
  var c = CacheService.getScriptCache();
  c.put('fail_' + key, String(Number(c.get('fail_' + key) || 0) + 1), FAIL_WINDOW_SEC);
}

function clearFails_(key) {
  CacheService.getScriptCache().remove('fail_' + key);
}

// ---------------------------------------------------------------- Ibu bapa (No. KP anak)

function icDigits_(v) {
  var d = String(v === undefined || v === null ? '' : v).replace(/\D/g, '');
  // No. KP yang disimpan sebagai nombor boleh hilang sifar di depan (cth. lahir 2009).
  while (d.length > 0 && d.length < 12) d = '0' + d;
  return d;
}

/**
 * b: {studentId, ic, token?}. Jika token ibu bapa sedia ada dihantar, anak baharu
 * ditambah ke senarai yang sama (seorang ibu bapa, beberapa anak).
 */
function loginParent_(b) {
  var id = String(b.studentId || '').trim();
  if (!id) throw new Error('Sila pilih nama anak.');
  var failKey = 'ic_' + id;
  if (tooManyFails_(failKey)) throw new Error('Terlalu banyak cubaan. Cuba lagi selepas 30 minit.');
  var murid = readTab_('MURID').filter(function (m) { return String(m['ID MURID']) === id; })[0];
  var stored = murid ? icDigits_(murid['NO. KP / MYKID']) : '';
  var given = icDigits_(b.ic);
  if (!murid || !stored || stored === '000000000000') {
    throw new Error('No. KP murid ini belum ada dalam rekod sekolah. Sila hubungi guru kelas.');
  }
  if (!given || !safeEqual_(stored, given)) {
    noteFail_(failKey);
    throw new Error('No. KP / MyKid tidak sepadan dengan nama yang dipilih.');
  }
  clearFails_(failKey);
  var prev = verifySession_(b.token);
  var ids = prev && prev.k === 'p' ? prev.s.slice() : [];
  if (ids.indexOf(id) < 0) ids.push(id);
  var exp = Date.now() + PARENT_SESSION_DAYS * 86400000;
  log_('IBU BAPA', 'LOG MASUK IBU BAPA', 'MURID', id, murid['NAMA PENUH']);
  return { token: signSession_({ k: 'p', s: ids, exp: exp }), exp: exp, students: studentsBrief_(ids) };
}

function studentsBrief_(ids) {
  return readTab_('MURID').filter(function (m) { return ids.indexOf(String(m['ID MURID'])) >= 0; })
    .map(function (m) { return { id: m['ID MURID'], name: m['NAMA PENUH'], kelas: m['KELAS'], tahap: m['TAHAP'] }; });
}

// ---------------------------------------------------------------- Penyelaras (kata laluan)

/**
 * b: {password}. Kata laluan dalam Script Properties "PENYELARAS_PASSWORD"
 * (Apps Script > Project Settings > Script Properties), bukan dalam Sheet,
 * supaya guru yang boleh buka Sheet tidak nampak.
 */
function loginCoordinator_(b) {
  var expected = PropertiesService.getScriptProperties().getProperty('PENYELARAS_PASSWORD') || '';
  if (expected.length < 8) {
    throw new Error('Kata laluan penyelaras belum ditetapkan (Script Property PENYELARAS_PASSWORD, sekurang-kurangnya 8 aksara).');
  }
  if (tooManyFails_('coord')) throw new Error('Terlalu banyak cubaan. Cuba lagi selepas 30 minit.');
  if (!safeEqual_(String(b.password || ''), expected)) {
    noteFail_('coord');
    throw new Error('Kata laluan salah.');
  }
  clearFails_('coord');
  var exp = Date.now() + COORD_SESSION_DAYS * 86400000;
  log_('PENYELARAS', 'LOG MASUK PENYELARAS', '', '', '');
  return { token: signSession_({ k: 'a', exp: exp }), exp: exp };
}

// ---------------------------------------------------------------- Staf: guru, admin, master admin

var STAFF_SESSION_DAYS = { guru: 30, admin: 7, master_admin: 7 };

/**
 * b: {password}. Kata laluan staf disimpan dalam Script Properties sahaja (bukan dalam kod app):
 *   MASTER_PASSWORD  Master Admin (tetapan sistem, penjenamaan, tetapan semula)
 *   ADMIN_PASSWORD   Admin / HOD (urus murid, guru, takwim, import Excel)
 *   GURU_PASSWORD    kata laluan bersama guru (kehadiran, laporan, pencapaian)
 * Setiap satu mesti sekurang-kurangnya 8 aksara, jika tidak ia tidak diterima.
 * Peranan ditentukan oleh skrip ini, bukan oleh pelayar.
 */
function loginStaff_(b) {
  var props = PropertiesService.getScriptProperties();
  var given = String(b.password || '').trim();
  if (!given) throw new Error('Sila masukkan kata laluan.');
  var levels = [['master_admin', 'MASTER_PASSWORD'], ['admin', 'ADMIN_PASSWORD'], ['guru', 'GURU_PASSWORD']];
  var configured = levels.filter(function (l) { return String(props.getProperty(l[1]) || '').length >= 8; });
  if (!configured.length) {
    throw new Error('Kata laluan staf belum ditetapkan dalam Apps Script (Script Properties MASTER_PASSWORD / ADMIN_PASSWORD / GURU_PASSWORD).');
  }
  if (tooManyFails_('staff')) throw new Error('Terlalu banyak cubaan. Cuba lagi selepas 30 minit.');
  var level = '';
  configured.forEach(function (l) {
    if (!level && safeEqual_(given, String(props.getProperty(l[1])))) level = l[0];
  });
  if (!level) {
    noteFail_('staff');
    throw new Error('Kata laluan tidak sah.');
  }
  clearFails_('staff');
  var exp = Date.now() + STAFF_SESSION_DAYS[level] * 86400000;
  var who = String(b.user || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 100);
  log_(who || level.toUpperCase(), 'LOG MASUK ' + level.toUpperCase(), '', '', '');
  return { token: signSession_({ k: 's', l: level, exp: exp }), exp: exp, level: level };
}
