/**
 * Lapisan data app: Google Sheets + Drive melalui Apps Script (ganti Firebase).
 *
 * Fail ini mengeksport fungsi dengan nama yang sama seperti firebase.ts lama
 * (subscribeToStudents, syncStudentToCloud, ...) supaya komponen app tidak perlu berubah.
 * Semua data datang daripada Sheet "PANGKALAN DATA KOKURIKULUM" melalui Web App Apps Script
 * (lihat apps-script/Code.gs). App membaca semula data setiap 60 saat dan selepas setiap simpanan.
 */
import {
  Student,
  Teacher,
  ScheduleItem,
  ActivityReport,
  StudentAchievementRecord,
  SchoolBranding,
  CoCuMasterUnits,
  CoCuCategory,
  DutyLivingSkillSession,
  AttendanceStatus,
  EventLevel,
  AchievementPlace,
  SchoolLevel,
  UnitVenueAllocation
} from './types';

// ---------------------------------------------------------------- Sambungan

const URL_STORAGE_KEY = 'tinta_apps_script_url';
const POLL_MS = 60_000;

// Pautan sekali guna untuk menetapkan URL: https://app/?apps_script=<URL Web App>
try {
  const fromQuery = new URLSearchParams(window.location.search).get('apps_script');
  if (fromQuery && /^https:\/\/script\.google\.com\//.test(fromQuery)) {
    localStorage.setItem(URL_STORAGE_KEY, fromQuery);
  }
} catch {
  // tiada window (ujian)
}

export function getBackendUrl(): string {
  const fromEnv = (import.meta as any).env?.VITE_APPS_SCRIPT_URL as string | undefined;
  if (fromEnv) return fromEnv;
  try {
    return localStorage.getItem(URL_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setBackendUrl(url: string) {
  localStorage.setItem(URL_STORAGE_KEY, url.trim());
}

let idToken: string | null = null;
/** Token sesi (apps-script/LogMasuk.gs). Semua tulisan memerlukan token staf yang sah. */
export function setIdToken(token: string | null) {
  idToken = token;
  refreshSoon(0);
}

// ---------------------------------------------------------------- Sesi staf (guru / admin / master admin)
//
// Kata laluan disemak oleh Apps Script (Script Properties), bukan dalam kod app.
// Pelayar hanya menyimpan token bertandatangan; peranan sebenar disahkan semula
// oleh skrip (whoami) setiap kali app dibuka.

export type StaffLevel = 'guru' | 'admin' | 'master_admin';
export interface StaffSession {
  token: string;
  exp: number;
  level: StaffLevel;
}
const STAFF_KEY = 'tinta_sesi_staf';

export function loadStaffSession(): StaffSession | null {
  try {
    const raw = localStorage.getItem(STAFF_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as StaffSession;
    if (!s?.token || !s.exp || s.exp < Date.now() + 60_000) return null;
    return s;
  } catch {
    return null;
  }
}

function saveStaffSession(s: StaffSession | null) {
  try {
    if (s) localStorage.setItem(STAFF_KEY, JSON.stringify(s));
    else localStorage.removeItem(STAFF_KEY);
  } catch {
    // mod peribadi
  }
}

{
  const s = loadStaffSession();
  if (s) idToken = s.token;
}

/** Log masuk staf. Pulangkan peranan yang ditentukan oleh Apps Script. */
export async function loginStaff(password: string): Promise<StaffSession> {
  const r = await call<{ token: string; exp: number; level: StaffLevel }>('loginStaff', { password });
  const s: StaffSession = { token: r.token, exp: r.exp, level: r.level };
  saveStaffSession(s);
  setIdToken(s.token);
  return s;
}

/** Sahkan token tersimpan dengan Apps Script. Pulangkan peranan sah, atau null. */
export async function verifyStaffSession(): Promise<StaffLevel | null> {
  const s = loadStaffSession();
  if (!s) return null;
  const r = await call<{ role: string; level?: string }>('whoami');
  const level = r.level as StaffLevel;
  if ((r.role === 'admin' || r.role === 'guru') && (level === 'guru' || level === 'admin' || level === 'master_admin')) {
    if (level !== s.level) saveStaffSession({ ...s, level });
    return level;
  }
  logoutStaff();
  return null;
}

export function logoutStaff() {
  saveStaffSession(null);
  setIdToken(null);
}

const writeErrorListeners = new Set<(e: Error) => void>();
/** Dipanggil bila sesuatu tulisan ditolak oleh Apps Script (cth. belum log masuk). */
export function onWriteError(fn: (e: Error) => void): () => void {
  writeErrorListeners.add(fn);
  return () => {
    writeErrorListeners.delete(fn);
  };
}

let currentUser = 'app';
/** Nama / emel pengguna untuk lajur DIREKOD OLEH dan LOG (mod terbuka sahaja). */
export function setCurrentUserLabel(label: string) {
  currentUser = label || 'app';
}

async function call<T = any>(action: string, body: Record<string, unknown> = {}): Promise<T> {
  const url = getBackendUrl();
  if (!url) throw new Error('URL Apps Script belum ditetapkan.');
  const res = await fetch(url, {
    method: 'POST',
    // text/plain mengelakkan preflight CORS yang tidak disokong oleh Apps Script.
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, idToken, user: currentUser, ...body })
  });
  if (!res.ok) throw new Error(`Apps Script (${res.status})`);
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Ralat Apps Script');
  return json as T;
}

// ---------------------------------------------------------------- Cache + polling

type Row = Record<string, any>;
interface Snapshot {
  tabs: Record<string, Row[]>;
  settings: Record<string, any>;
  units: { unit: string; kategori: string }[];
}

let snapshot: Snapshot | null = null;
type Listener = (s: Snapshot) => void;
const listeners = new Set<Listener>();
const errorListeners = new Set<(e: Error) => void>();
let pollTimer: ReturnType<typeof setInterval> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
let inflight: Promise<void> | null = null;
let pendingWrites = 0;

async function refresh(): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    try {
      const res = await call<{ data: Record<string, any> }>('getAll');
      const data = res.data || {};
      const { TETAPAN, UNIT, ...tabs } = data;
      snapshot = { tabs, settings: TETAPAN || {}, units: UNIT || [] };
      // Jangan timpa perubahan tempatan yang belum sampai ke Sheet.
      if (pendingWrites === 0) listeners.forEach((l) => l(snapshot!));
    } catch (e) {
      errorListeners.forEach((l) => l(e as Error));
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

function refreshSoon(delay = 1500) {
  if (refreshTimer) clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => refresh(), delay);
}

function listen(onSnap: Listener, onError?: (e: Error) => void): () => void {
  listeners.add(onSnap);
  if (onError) errorListeners.add(onError);
  if (snapshot) onSnap(snapshot);
  if (!pollTimer) {
    pollTimer = setInterval(() => refresh(), POLL_MS);
    refresh();
  }
  return () => {
    listeners.delete(onSnap);
    if (onError) errorListeners.delete(onError);
    if (listeners.size === 0 && pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };
}

async function write(action: string, body: Record<string, unknown>) {
  pendingWrites++;
  try {
    return await call(action, body);
  } catch (e) {
    writeErrorListeners.forEach((l) => l(e as Error));
    throw e;
  } finally {
    pendingWrites--;
    refreshSoon();
  }
}

// ---------------------------------------------------------------- Penukaran nilai

const str = (v: any) => (v === undefined || v === null ? '' : String(v).trim());
const num = (v: any) => (v === '' || v === undefined || v === null || isNaN(Number(v)) ? undefined : Number(v));

/** Padankan teks Sheet (huruf besar) dengan nilai enum app, tanpa mengira huruf besar/kecil. */
function matchEnum<T extends string>(value: any, options: readonly T[], fallback: T): T {
  const v = str(value).toUpperCase();
  return options.find((o) => o.toUpperCase() === v) || fallback;
}

const CATEGORIES: CoCuCategory[] = ['Unit Beruniform', 'Sukan & Permainan', 'Kelab & Persatuan', 'Umum/Munasabah'];
const EVENT_LEVELS: EventLevel[] = ['Antarabangsa', 'Kebangsaan', 'Negeri', 'Daerah / Zon', 'Sekolah'];
const PLACES: AchievementPlace[] = [
  'Tempat Pertama', 'Tempat Kedua', 'Tempat Ketiga', 'Tempat Keempat', 'Tempat Kelima', 'Penyertaan Sahaja'
];

const toCategory = (v: any) => matchEnum(v, CATEGORIES, 'Umum/Munasabah');
const up = (v: any) => str(v).toUpperCase();

const ATT_FROM_SHEET: Record<string, AttendanceStatus> = {
  'HADIR': 'HADIR',
  'TIDAK HADIR': 'TIDAK_HADIR',
  'BERSEBAB': 'BERSEBAB'
};
const ATT_TO_SHEET: Record<AttendanceStatus, string> = {
  HADIR: 'HADIR',
  TIDAK_HADIR: 'TIDAK HADIR',
  BERSEBAB: 'BERSEBAB'
};

function isoDate(v: any): string {
  const s = str(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return s;
}

// ---------------------------------------------------------------- Murid

function studentsFrom(s: Snapshot): Student[] {
  const att: Record<string, { a: Record<string, AttendanceStatus>; n: Record<string, string> }> = {};
  for (const k of s.tabs['KEHADIRAN'] || []) {
    const id = str(k['ID MURID']);
    const sesi = str(k['ID SESI']);
    const status = ATT_FROM_SHEET[up(k['STATUS'])];
    if (!id || !sesi || !status) continue;
    att[id] ||= { a: {}, n: {} };
    att[id].a[sesi] = status;
    if (str(k['CATATAN'])) att[id].n[sesi] = str(k['CATATAN']);
  }
  return (s.tabs['MURID'] || [])
    .filter((m) => str(m['ID MURID']) && up(m['STATUS']) !== 'TAMAT' && up(m['STATUS']) !== 'BERPINDAH')
    .map((m) => {
      const id = str(m['ID MURID']);
      const student: Student = {
        id,
        studentId: id,
        name: str(m['NAMA PENUH']),
        icNumber: str(m['NO. KP / MYKID']),
        gender: up(m['JANTINA']) === 'PEREMPUAN' ? 'Perempuan' : up(m['JANTINA']) === 'LELAKI' ? 'Lelaki' : undefined,
        level: up(m['TAHAP']) === 'MENENGAH' ? 'Menengah' : 'Rendah',
        class: str(m['KELAS']),
        uniform: str(m['UNIT BERUNIFORM']),
        uniformRole: str(m['JAWATAN (BERUNIFORM)']),
        sports: str(m['SUKAN & PERMAINAN']),
        sportsRole: str(m['JAWATAN (SUKAN)']),
        club: str(m['KELAB & PERSATUAN']),
        clubRole: str(m['JAWATAN (KELAB)']),
        attendance: att[id]?.a || {},
        attendanceNotes: att[id]?.n || {}
      };
      return student;
    });
}

function studentRow(st: Student): Row {
  return {
    'ID MURID': st.id,
    'NAMA PENUH': st.name,
    'NO. KP / MYKID': st.icNumber || '',
    'JANTINA': st.gender ? st.gender.toUpperCase() : '',
    'TAHAP': st.level === 'Menengah' ? 'MENENGAH' : 'RENDAH',
    'KELAS': st.class,
    'UNIT BERUNIFORM': st.uniform || '',
    'JAWATAN (BERUNIFORM)': st.uniformRole || '',
    'SUKAN & PERMAINAN': st.sports || '',
    'JAWATAN (SUKAN)': st.sportsRole || '',
    'KELAB & PERSATUAN': st.club || '',
    'JAWATAN (KELAB)': st.clubRole || '',
    'STATUS': 'AKTIF'
  };
}

/** Ingatan bentuk terakhir setiap murid di Sheet supaya hanya perubahan dihantar. */
const lastStudentRow = new Map<string, string>();
const lastStudentAtt = new Map<string, Record<string, string>>();

function rememberStudents(list: Student[]) {
  for (const st of list) {
    lastStudentRow.set(st.id, JSON.stringify(studentRow(st)));
    lastStudentAtt.set(st.id, attKeyMap(st));
  }
}

function attKeyMap(st: Student): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [sesi, status] of Object.entries(st.attendance || {})) {
    out[sesi] = `${status}|${st.attendanceNotes?.[sesi] || ''}`;
  }
  return out;
}

/** Rumah sukan murid (lajur RUMAH SUKAN dalam MURID), untuk sesi perjumpaan rumah sukan. */
function houseOf(studentId: string): string {
  const m = (snapshot?.tabs['MURID'] || []).find((r) => str(r['ID MURID']) === studentId);
  const h = up(m?.['RUMAH SUKAN']);
  if (!h) return '';
  return h.startsWith('RUMAH SUKAN') ? h : `RUMAH SUKAN ${h}`;
}

function unitFor(st: Student, category: string, sch?: ScheduleItem): string {
  const isHouseSession = !!sch?.unitAllocations?.length &&
    sch.unitAllocations.every((a) => up(a.unitName).startsWith('RUMAH SUKAN'));
  if (isHouseSession) return houseOf(st.id);
  const c = toCategory(category);
  if (c === 'Unit Beruniform') return st.uniform || '';
  if (c === 'Sukan & Permainan') return st.sports || '';
  if (c === 'Kelab & Persatuan') return st.club || '';
  return '';
}

async function pushStudents(list: Student[]) {
  const scheduleById = new Map((snapshot ? schedulesFrom(snapshot) : []).map((s) => [s.id, s]));
  const rows: Row[] = [];
  const upserts: Row[] = [];
  const deletes: Row[] = [];
  for (const st of list) {
    const row = studentRow(st);
    const json = JSON.stringify(row);
    if (lastStudentRow.get(st.id) !== json) rows.push(row);

    const before = lastStudentAtt.get(st.id) || {};
    const after = attKeyMap(st);
    for (const [sesi, val] of Object.entries(after)) {
      if (before[sesi] === val) continue;
      const sch = scheduleById.get(sesi);
      upserts.push({
        'ID SESI': sesi,
        'ID MURID': st.id,
        'NAMA MURID': st.name,
        'KELAS': st.class,
        'STATUS': ATT_TO_SHEET[st.attendance[sesi]],
        'CATATAN': st.attendanceNotes?.[sesi] || '',
        'TARIKH': sch?.date || '',
        'SESI KE-': sch?.sessionNumber ?? '',
        'KATEGORI': sch ? up(sch.category) : '',
        'NAMA UNIT': sch ? unitFor(st, sch.category, sch) : ''
      });
    }
    for (const sesi of Object.keys(before)) {
      if (!(sesi in after)) deletes.push({ 'ID SESI': sesi, 'ID MURID': st.id });
    }
  }
  if (rows.length) await write('upsertRows', { tab: 'MURID', rows });
  if (upserts.length || deletes.length) await write('saveAttendance', { upserts, deletes });
  rememberStudents(list);
}

// ---------------------------------------------------------------- Guru

function teacherId(g: Row): string {
  const id = str(g['ID GURU']);
  return id && up(id) !== 'TIADA' ? id : `NAMA:${str(g['NAMA PENUH GURU'])}`;
}

function teachersFrom(s: Snapshot): Teacher[] {
  return (s.tabs['GURU'] || [])
    .filter((g) => str(g['NAMA PENUH GURU']))
    .map((g) => {
      const units = [g['UNIT BERUNIFORM'], g['SUKAN & PERMAINAN'], g['KELAB & PERSATUAN']].map(str).filter(Boolean);
      return {
        id: teacherId(g),
        name: str(g['NAMA PENUH GURU']),
        email: str(g['EMEL']),
        phone: str(g['NO TELEFON']),
        level: 'Semua',
        role: str(g['JAWATAN / PERANAN']),
        uniform: str(g['UNIT BERUNIFORM']),
        sports: str(g['SUKAN & PERMAINAN']),
        club: str(g['KELAB & PERSATUAN']),
        category: 'ALL',
        assignedUnits: units
      } as Teacher;
    });
}

function teacherRow(t: Teacher): Row {
  return {
    'ID GURU': t.id.startsWith('NAMA:') ? 'TIADA' : t.id,
    'NAMA PENUH GURU': t.name,
    'JAWATAN / PERANAN': t.role || '',
    'UNIT BERUNIFORM': t.uniform || '',
    'SUKAN & PERMAINAN': t.sports || '',
    'KELAB & PERSATUAN': t.club || '',
    'EMEL': t.email || '',
    'NO TELEFON': t.phone || ''
  };
}

// ---------------------------------------------------------------- Takwim (jadual)

const CAT_LABEL: Record<string, string> = {
  'Unit Beruniform': 'Unit Beruniform',
  'Sukan & Permainan': 'Sukan & Permainan',
  'Kelab & Persatuan': 'Kelab & Persatuan',
  'Umum/Munasabah': 'Umum'
};

function schedulesFrom(s: Snapshot): ScheduleItem[] {
  const groups = new Map<string, Row[]>();
  for (const t of s.tabs['TAKWIM'] || []) {
    const id = str(t['ID SESI']);
    if (!id) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(t);
  }
  const out: ScheduleItem[] = [];
  groups.forEach((rows, id) => {
    const f = rows[0];
    const category = toCategory(f['KATEGORI KOKURIKULUM']);
    const sesi = num(f['SESI KE-']);
    const minggu = num(f['MINGGU']);
    const allocations: UnitVenueAllocation[] = rows
      .filter((r) => str(r['NAMA UNIT KOKURIKULUM']))
      .map((r) => ({
        unitName: str(r['NAMA UNIT KOKURIKULUM']),
        category: toCategory(r['KATEGORI KOKURIKULUM']),
        venue: str(r['TEMPAT']),
        teacherInCharge: str(r['GURU BERTUGAS']) || undefined,
        notes: str(r['CATATAN']) || undefined
      }));
    const target = up(f['SASARAN']);
    const title =
      str(f['TAJUK PERJUMPAAN']) ||
      (sesi
        ? `Minggu ${minggu ?? sesi}: Perjumpaan ${CAT_LABEL[category]} (Sesi ${sesi})`
        : str(f['CATATAN']) || `Perjumpaan ${CAT_LABEL[category]}`);
    out.push({
      id,
      title,
      category,
      target: (target === 'RENDAH' ? 'Rendah' : target === 'MENENGAH' ? 'Menengah' : 'ALL') as SchoolLevel,
      date: isoDate(f['TARIKH']),
      time: str(f['MASA (SR)']),
      timeRendah: str(f['MASA (SR)']) || undefined,
      timeMenengah: str(f['MASA (SM)']) || undefined,
      venue: allocations.length > 1 ? `${allocations.length} Bilik / Zon Aktiviti` : str(f['TEMPAT']),
      notes: str(f['CATATAN']) || undefined,
      sessionNumber: sesi,
      weekNumber: minggu,
      unit: allocations.length === 1 ? allocations[0].unitName : undefined,
      unitAllocations: allocations
    });
  });
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

function scheduleRows(sc: ScheduleItem): Row[] {
  const base = {
    'ID SESI': sc.id,
    'MINGGU': sc.weekNumber ?? '',
    'TARIKH': sc.date,
    'KATEGORI KOKURIKULUM': up(sc.category),
    'SESI KE-': sc.sessionNumber ?? '',
    'TAJUK PERJUMPAAN': sc.title,
    'SASARAN': sc.target === 'Rendah' ? 'RENDAH' : sc.target === 'Menengah' ? 'MENENGAH' : 'SEMUA',
    'MASA (SR)': sc.timeRendah || sc.time || '',
    'MASA (SM)': sc.timeMenengah || ''
  };
  const allocs = sc.unitAllocations?.length
    ? sc.unitAllocations
    : [{ unitName: sc.unit || '', category: sc.category, venue: sc.venue, notes: sc.notes } as UnitVenueAllocation];
  return allocs.map((a) => ({
    ...base,
    'KATEGORI KOKURIKULUM': up(a.category || sc.category),
    'NAMA UNIT KOKURIKULUM': a.unitName,
    'TEMPAT': a.venue || '',
    'GURU BERTUGAS': a.teacherInCharge || '',
    'CATATAN': a.notes || sc.notes || ''
  }));
}

// ---------------------------------------------------------------- Laporan aktiviti

function reportsFrom(s: Snapshot): ActivityReport[] {
  return (s.tabs['LAPORAN AKTIVITI'] || [])
    .filter((r) => str(r['ID LAPORAN']))
    .map((r) => ({
      id: str(r['ID LAPORAN']),
      scheduleId: str(r['ID SESI']) || undefined,
      unitName: str(r['NAMA UNIT']),
      category: toCategory(r['KATEGORI']),
      level: (up(r['PERINGKAT']) === 'RENDAH' ? 'Rendah' : up(r['PERINGKAT']) === 'MENENGAH' ? 'Menengah' : 'ALL') as SchoolLevel,
      date: isoDate(r['TARIKH']),
      time: str(r['MASA']) || undefined,
      venue: str(r['TEMPAT']) || undefined,
      teacherInCharge: str(r['GURU BERTANGGUNGJAWAB']),
      attendeeCount: num(r['BIL. HADIR']) ?? 0,
      totalStudents: num(r['JUMLAH AHLI']) ?? 0,
      summary: str(r['RINGKASAN AKTIVITI']),
      highlights: str(r['PERKARA MENARIK']) || undefined,
      nextPlan: str(r['PERANCANGAN SETERUSNYA']) || undefined,
      createdAt: str(r['MASA HANTAR'])
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function reportRow(r: ActivityReport): Row {
  return {
    'ID LAPORAN': r.id,
    'ID SESI': r.scheduleId || '',
    'TARIKH': r.date,
    'MASA': r.time || '',
    'KATEGORI': up(r.category),
    'NAMA UNIT': r.unitName,
    'PERINGKAT': r.level === 'ALL' ? 'SEMUA' : up(r.level),
    'TEMPAT': r.venue || '',
    'GURU BERTANGGUNGJAWAB': r.teacherInCharge,
    'BIL. HADIR': r.attendeeCount,
    'JUMLAH AHLI': r.totalStudents,
    'RINGKASAN AKTIVITI': r.summary,
    'PERKARA MENARIK': r.highlights || '',
    'PERANCANGAN SETERUSNYA': r.nextPlan || '',
    'DIHANTAR OLEH': currentUser,
    'MASA HANTAR': r.createdAt || new Date().toISOString()
  };
}

// ---------------------------------------------------------------- Pencapaian

function achievementsFrom(s: Snapshot): StudentAchievementRecord[] {
  return (s.tabs['PENCAPAIAN'] || [])
    .filter((a) => str(a['ID BUKTI']))
    // Hantaran ibu bapa yang belum diluluskan / ditolak tidak dikira sebagai pencapaian.
    .filter((a) => !['MENUNGGU', 'DITOLAK'].includes(up(a['STATUS SEMAKAN'])))
    .map((a) => {
      const date = isoDate(a['TARIKH ACARA']);
      return {
        id: str(a['ID BUKTI']),
        studentId: str(a['ID MURID']),
        studentName: str(a['NAMA MURID']) || undefined,
        studentClass: str(a['KELAS']) || undefined,
        activityName: str(a['NAMA PROGRAM']),
        participationLevel: matchEnum(a['PERINGKAT PENGLIBATAN'], EVENT_LEVELS, 'Sekolah'),
        participationType: str(a['JAWATAN / PENGLIBATAN']) || undefined,
        achievement: matchEnum(a['PENCAPAIAN'], PLACES, 'Penyertaan Sahaja'),
        achievementLevel: matchEnum(a['PERINGKAT PENCAPAIAN'] || a['PERINGKAT PENGLIBATAN'], EVENT_LEVELS, 'Sekolah'),
        category: str(a['KATEGORI']) ? toCategory(a['KATEGORI']) : undefined,
        date: date || undefined,
        year: date ? date.slice(0, 4) : undefined,
        notes: str(a['CATATAN PENYELARAS']) || undefined,
        recordedBy: str(a['DIHANTAR OLEH']) || undefined,
        createdAt: str(a['MASA HANTAR']) || undefined
      } as StudentAchievementRecord;
    });
}

function achievementRow(a: StudentAchievementRecord): Row {
  return {
    'ID BUKTI': a.id,
    'NAMA PROGRAM': a.activityName,
    'ID MURID': a.studentId,
    'NAMA MURID': a.studentName || '',
    'KELAS': a.studentClass || '',
    'KATEGORI': a.category ? up(a.category) : '',
    'PERINGKAT PENGLIBATAN': up(a.participationLevel),
    'JAWATAN / PENGLIBATAN': a.participationType || '',
    'PENCAPAIAN': up(a.achievement),
    'PERINGKAT PENCAPAIAN': up(a.achievementLevel),
    'SUMBER': 'GURU',
    'DIHANTAR OLEH': a.recordedBy || currentUser,
    'MASA HANTAR': a.createdAt || new Date().toISOString(),
    'STATUS SEMAKAN': 'LULUS',
    'CATATAN PENYELARAS': a.notes || '',
    'TARIKH ACARA': a.date || ''
  };
}

// ---------------------------------------------------------------- Tetapan (branding + unit)

const BRANDING_KEYS: [keyof SchoolBranding, string][] = [
  ['schoolName', 'NAMA SEKOLAH'],
  ['badgeText', 'KOD SEKOLAH'],
  ['subtitle', 'SUBTAJUK'],
  ['logoUrl', 'LOGO (PAUTAN)'],
  ['bannerImageUrl', 'GAMBAR BANNER (PAUTAN)'],
  ['categoryBadge', 'LABEL KATEGORI'],
  ['tagline', 'TAGLINE'],
  ['motto', 'MOTO'],
  ['quickSearchPlaceholder', 'TEKS CARIAN'],
  ['quickWidgetTitle', 'PENGGAL AKTIF'],
  ['quickWidgetUnit', 'UNIT PENGGAL AKTIF'],
  ['quickWidgetStatus', 'STATUS PENGGAL'],
  ['adminAnnouncement', 'HEBAHAN PENTADBIR'],
  ['adminAnnouncementDate', 'TARIKH HEBAHAN']
];
// Sel Google Sheets terhad kepada 50,000 aksara; gambar base64 yang besar tidak disimpan.
const MAX_CELL = 45_000;

function brandingFrom(s: Snapshot): SchoolBranding {
  const b: any = {};
  for (const [k, label] of BRANDING_KEYS) {
    const v = str(s.settings[label]);
    if (v) b[k] = v;
  }
  return b as SchoolBranding;
}

function unitsFrom(s: Snapshot): CoCuMasterUnits {
  const pick = (cat: string) => s.units.filter((u) => up(u.kategori) === cat).map((u) => u.unit);
  return {
    uniforms: pick('UNIT BERUNIFORM'),
    sports: pick('SUKAN & PERMAINAN'),
    clubs: pick('KELAB & PERSATUAN')
  };
}

// ---------------------------------------------------------------- Duty Living Skills

function dlsFrom(s: Snapshot): DutyLivingSkillSession[] {
  const groups = new Map<string, Row[]>();
  for (const r of s.tabs['DUTY LIVING SKILLS'] || []) {
    const id = str(r['ID SESI']);
    if (!id) continue;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id)!.push(r);
  }
  const split = (v: any, sep: RegExp) => str(v).split(sep).map((x) => x.trim()).filter(Boolean);
  return [...groups.entries()].map(([id, rows]) => {
    const f = rows[0];
    return {
      id,
      tarikh: str(f['TARIKH']),
      masa: str(f['MASA']),
      aktiviti: str(f['AKTIVITI']),
      objektif: split(f['OBJEKTIF'], /\n+/),
      bahan: str(f['BAHAN']) || undefined,
      guruPengganti: split(f['GURU PENGGANTI'], /\s*,\s*/),
      classAssignments: rows
        .filter((r) => str(r['KELAS']))
        .map((r) => ({ kelas: str(r['KELAS']), gurus: split(r['GURU'], /\s*,\s*/) }))
    };
  });
}

function dlsRows(d: DutyLivingSkillSession): Row[] {
  const base = {
    'ID SESI': d.id,
    'TARIKH': d.tarikh,
    'MASA': d.masa,
    'AKTIVITI': d.aktiviti,
    'OBJEKTIF': (d.objektif || []).join('\n'),
    'BAHAN': d.bahan || '',
    'GURU PENGGANTI': (d.guruPengganti || []).join(', ')
  };
  const classes = d.classAssignments?.length ? d.classAssignments : [{ kelas: '', gurus: [] }];
  return classes.map((c) => ({ ...base, 'KELAS': c.kelas, 'GURU': c.gurus.join(', ') }));
}

// ================================================================ API (sama seperti firebase.ts lama)

/** App guru tidak perlu log masuk (mod terbuka Apps Script). */
export async function ensureAnonymousAuth() {
  return;
}

export async function testFirestoreConnection(): Promise<boolean> {
  if (!getBackendUrl()) return false;
  try {
    await refresh();
    return snapshot !== null;
  } catch {
    return false;
  }
}

/** Sheet ialah sumber data sebenar: app tidak sekali-kali mengisi data contoh ke dalamnya. */
export async function isCloudDatabaseEmpty(): Promise<boolean> {
  return false;
}

export function subscribeToStudents(onUpdate: (s: Student[]) => void, onError?: (e: Error) => void) {
  return listen((snap) => {
    const list = studentsFrom(snap);
    rememberStudents(list);
    onUpdate(list);
  }, onError);
}
export function subscribeToTeachers(onUpdate: (t: Teacher[]) => void, onError?: (e: Error) => void) {
  return listen((snap) => onUpdate(teachersFrom(snap)), onError);
}
export function subscribeToSchedules(onUpdate: (s: ScheduleItem[]) => void, onError?: (e: Error) => void) {
  return listen((snap) => onUpdate(schedulesFrom(snap)), onError);
}
export function subscribeToReports(onUpdate: (r: ActivityReport[]) => void, onError?: (e: Error) => void) {
  return listen((snap) => onUpdate(reportsFrom(snap)), onError);
}
const lastAchievement = new Map<string, string>();

export function subscribeToAchievements(onUpdate: (a: StudentAchievementRecord[]) => void, onError?: (e: Error) => void) {
  return listen((snap) => {
    const list = achievementsFrom(snap);
    lastAchievement.clear();
    for (const a of list) lastAchievement.set(a.id, JSON.stringify(achievementRow(a)));
    onUpdate(list);
  }, onError);
}

/**
 * Simpan senarai penuh pencapaian dari app: hanya rekod baharu / berubah dihantar
 * (satu panggilan untuk semua), dan rekod yang dibuang dari senarai dipadam.
 */
export async function syncAchievementsDiff(records: StudentAchievementRecord[]) {
  const rows: Row[] = [];
  const keep = new Set<string>();
  for (const a of records) {
    keep.add(a.id);
    const row = achievementRow(a);
    const json = JSON.stringify(row);
    if (lastAchievement.get(a.id) !== json) {
      rows.push(row);
      lastAchievement.set(a.id, json);
    }
  }
  const removed = [...lastAchievement.keys()].filter((id) => !keep.has(id));
  removed.forEach((id) => lastAchievement.delete(id));
  if (rows.length) await write('upsertRows', { tab: 'PENCAPAIAN', rows });
  if (removed.length) await write('deleteRows', { tab: 'PENCAPAIAN', match: removed.map((id) => ({ 'ID BUKTI': id })) });
}
export function subscribeToBranding(onUpdate: (b: SchoolBranding) => void, onError?: (e: Error) => void) {
  return listen((snap) => onUpdate(brandingFrom(snap)), onError);
}
export function subscribeToMasterUnits(onUpdate: (u: CoCuMasterUnits) => void, onError?: (e: Error) => void) {
  return listen((snap) => onUpdate(unitsFrom(snap)), onError);
}
export function subscribeToDutyLivingSkills(onUpdate: (d: DutyLivingSkillSession[]) => void, onError?: (e: Error) => void) {
  return listen((snap) => onUpdate(dlsFrom(snap)), onError);
}

export async function syncStudentToCloud(student: Student) {
  await pushStudents([student]);
}
export async function syncBatchStudentsToCloud(list: Student[]) {
  await pushStudents(list);
}
export async function deleteStudentFromCloud(studentId: string) {
  // Murid tidak dipadam dari Sheet; status ditukar supaya rekod kehadiran dan bukti kekal untuk audit.
  await write('upsertRows', { tab: 'MURID', rows: [{ 'ID MURID': studentId, 'STATUS': 'BERPINDAH' }] });
  lastStudentRow.delete(studentId);
  lastStudentAtt.delete(studentId);
}

export async function syncTeacherToCloud(t: Teacher) {
  await write('upsertRows', { tab: 'GURU', rows: [teacherRow(t)] });
}
export async function syncBatchTeachersToCloud(list: Teacher[]) {
  if (list.length) await write('upsertRows', { tab: 'GURU', rows: list.map(teacherRow) });
}
export async function deleteTeacherFromCloud(id: string) {
  const match = id.startsWith('NAMA:')
    ? { 'ID GURU': 'TIADA', 'NAMA PENUH GURU': id.slice(5) }
    : { 'ID GURU': id };
  await write('deleteRows', { tab: 'GURU', match: [match] });
}

export async function syncScheduleToCloud(sc: ScheduleItem) {
  await write('replaceGroup', { tab: 'TAKWIM', column: 'ID SESI', value: sc.id, rows: scheduleRows(sc) });
}
export async function syncBatchSchedulesToCloud(list: ScheduleItem[]) {
  for (const sc of list) await syncScheduleToCloud(sc);
}
export async function deleteScheduleFromCloud(id: string) {
  await write('deleteRows', { tab: 'TAKWIM', match: [{ 'ID SESI': id }] });
}

export async function syncReportToCloud(r: ActivityReport) {
  await write('upsertRows', { tab: 'LAPORAN AKTIVITI', rows: [reportRow(r)] });
}

export async function syncAchievementToCloud(a: StudentAchievementRecord) {
  await write('upsertRows', { tab: 'PENCAPAIAN', rows: [achievementRow(a)] });
}
export async function deleteAchievementFromCloud(id: string) {
  await write('deleteRows', { tab: 'PENCAPAIAN', match: [{ 'ID BUKTI': id }] });
}

export async function syncBrandingToCloud(b: SchoolBranding) {
  const settings: Record<string, string> = {};
  for (const [k, label] of BRANDING_KEYS) {
    const v = (b as any)[k];
    if (v === undefined) continue;
    const s = String(v);
    if (s.length > MAX_CELL) {
      console.warn(`${label} terlalu besar untuk disimpan dalam Sheet. Gunakan pautan gambar (URL).`);
      continue;
    }
    settings[label] = s;
  }
  await write('saveSettings', { settings });
}

export async function syncMasterUnitsToCloud(u: CoCuMasterUnits) {
  const units = [
    ...u.uniforms.map((x) => ({ unit: x, kategori: 'UNIT BERUNIFORM' })),
    ...u.sports.map((x) => ({ unit: x, kategori: 'SUKAN & PERMAINAN' })),
    ...u.clubs.map((x) => ({ unit: x, kategori: 'KELAB & PERSATUAN' }))
  ];
  await write('saveUnits', { units });
}

export async function syncDutyLivingSkillToCloud(d: DutyLivingSkillSession) {
  await write('replaceGroup', { tab: 'DUTY LIVING SKILLS', column: 'ID SESI', value: d.id, rows: dlsRows(d) });
}
export async function syncBatchDutyLivingSkillsToCloud(list: DutyLivingSkillSession[]) {
  for (const d of list) await syncDutyLivingSkillToCloud(d);
}
export async function deleteDutyLivingSkillFromCloud(id: string) {
  await write('deleteRows', { tab: 'DUTY LIVING SKILLS', match: [{ 'ID SESI': id }] });
}

// ---------------------------------------------------------------- Fail bukti (Drive)

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Muat naik sijil / surat ke folder murid di Drive. Pulangkan pautan fail. */
export async function uploadEvidence(opts: {
  file: File;
  target: 'murid' | 'acara';
  studentId?: string;
  date?: string;
  category?: string;
  programName?: string;
  kind: 'SIJIL' | 'SURAT' | 'BUKTI';
}): Promise<string> {
  const base64 = await fileToBase64(opts.file);
  const res = await write('uploadFile', {
    target: opts.target,
    studentId: opts.studentId,
    base64,
    mimeType: opts.file.type,
    fileName: opts.file.name,
    date: opts.date,
    category: opts.category,
    programName: opts.programName,
    kind: opts.kind
  });
  return (res as any).url as string;
}

// ---------------------------------------------------------------- Carian nama murid

/** Normalkan nama untuk carian: huruf besar, buang "BIN/BINTI" dan tanda baca. */
function normName(s: string): string {
  return s
    .toUpperCase()
    .replace(/[^A-Z0-9 ]+/g, ' ')
    .replace(/\b(BIN|BINTI|BT|BTE|B)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Jarak Levenshtein ringkas untuk tolak salah ejaan kecil. */
function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/**
 * Cari murid ikut nama. Pengguna taip sebahagian nama (boleh salah eja sedikit),
 * dan fungsi ini pulangkan murid yang paling hampir dahulu.
 */
export function searchStudentsByName<T extends { name: string }>(list: T[], query: string, limit = 8): T[] {
  const q = normName(query);
  if (q.length < 2) return [];
  const qWords = q.split(' ');
  const scored: { item: T; score: number }[] = [];
  for (const item of list) {
    const n = normName(item.name);
    const nWords = n.split(' ');
    let score = 0;
    let matched = 0;
    for (const w of qWords) {
      let best = 0;
      for (const nw of nWords) {
        if (nw === w) best = Math.max(best, 3);
        else if (nw.startsWith(w)) best = Math.max(best, 2.5);
        else if (nw.includes(w)) best = Math.max(best, 1.5);
        else if (w.length >= 4 && editDistance(w, nw.slice(0, w.length + 1)) <= 1) best = Math.max(best, 1);
      }
      if (best > 0) matched++;
      score += best;
    }
    if (matched === 0) continue;
    // Utamakan nama yang padan semua perkataan carian.
    score += matched === qWords.length ? 5 : 0;
    scored.push({ item, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.item);
}
