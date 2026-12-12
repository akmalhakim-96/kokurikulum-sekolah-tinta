import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { auth } from '../firebase';
import { isCoCuUnitName } from '../utils/googleSheetsSync';
import { 
  Student, 
  Teacher, 
  ScheduleItem, 
  DutyLivingSkillItem, 
  GoogleSheetsSyncConfig,
  CoCuCategory,
  SchoolLevel,
  AttendanceStatus 
} from '../types';

// In-memory token cache (Do NOT store in localStorage per security guidelines)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/spreadsheets.readonly');
googleProvider.addScope('https://www.googleapis.com/auth/drive.readonly');

/**
 * Sign in with Google to get an OAuth access token for Google Sheets API
 */
export async function googleSignIn(): Promise<{ user: User; accessToken: string }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan token capaian Google.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Google sign-in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
}

/**
 * Sign out Google user and clear cached token
 */
export async function googleSignOut(): Promise<void> {
  await signOut(auth);
  cachedAccessToken = null;
}

/**
 * Returns currently cached Google access token in memory
 */
export async function getGoogleAccessToken(): Promise<string | null> {
  return cachedAccessToken;
}

/**
 * Subscribes to Firebase Auth state for Google user
 */
export function subscribeToGoogleUser(
  callback: (user: User | null, token: string | null) => void
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (user && !user.isAnonymous) {
      callback(user, cachedAccessToken);
    } else {
      if (!isSigningIn) {
        cachedAccessToken = null;
      }
      callback(null, null);
    }
  });
}

/**
 * Extracts Google Spreadsheet ID from any valid Google Sheets URL
 */
export function extractSpreadsheetId(url?: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  return match ? match[1] : null;
}

/**
 * Extracts Sheet GID from Google Sheets URL
 */
export function extractGid(url?: string): string | null {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/[#&?]gid=([0-9]+)/);
  return match ? match[1] : null;
}

/**
 * Fetch raw sheet data via Google Sheets REST API v4 using Bearer access token
 */
export async function fetchGoogleSpreadsheetAPI(
  spreadsheetId: string, 
  token: string
): Promise<any> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?includeGridData=true`;
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });

  if (!res.ok) {
    if (res.status === 401) {
      cachedAccessToken = null;
      throw new Error('Sesi Google telah tamat tempoh. Sila log masuk semula dengan akaun Google.');
    }
    const errText = await res.text();
    throw new Error(`Ralat Google Sheets API (${res.status}): ${errText}`);
  }

  return await res.json();
}

/**
 * Fallback to fetch public/shared CSV export from Google Sheets
 */
export async function fetchGoogleSpreadsheetCSV(
  spreadsheetId: string, 
  gid?: string | null
): Promise<string[][]> {
  const gidParam = gid ? `&gid=${gid}` : '';
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv${gidParam}`;
  
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Gagal memuat turun CSV Google Sheets (${res.status}). Pastikan dokumen telah dikongsi dengan pautan.`);
  }

  const csvText = await res.text();
  return parseCsvText(csvText);
}

/**
 * Minimal robust CSV Parser
 */
function parseCsvText(text: string): string[][] {
  const lines = text.split(/\r?\n/);
  const rows: string[][] = [];

  for (const line of lines) {
    if (!line.trim()) continue;
    const row: string[] = [];
    let insideQuote = false;
    let entry = '';

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (insideQuote && line[i + 1] === '"') {
          entry += '"';
          i++;
        } else {
          insideQuote = !insideQuote;
        }
      } else if (char === ',' && !insideQuote) {
        row.push(entry.trim());
        entry = '';
      } else {
        entry += char;
      }
    }
    row.push(entry.trim());
    rows.push(row);
  }

  return rows;
}

/**
 * Converts 2D array of rows from API gridData
 */
function convertGridDataToRows(gridData: any): string[][] {
  if (!gridData || !Array.isArray(gridData.rowData)) return [];
  return gridData.rowData.map((row: any) => {
    if (!row || !Array.isArray(row.values)) return [];
    return row.values.map((cell: any) => {
      if (!cell) return '';
      return String(cell.formattedValue || cell.userEnteredValue?.stringValue || cell.userEnteredValue?.numberValue || '').trim();
    });
  });
}

/**
 * Helper to determine school level from class name
 */
function determineLevelFromClass(className: string): 'Rendah' | 'Menengah' {
  const lower = className.toLowerCase();
  if (
    lower.startsWith('1 ') || lower.startsWith('2 ') || lower.startsWith('3 ') ||
    lower.startsWith('4 ') || lower.startsWith('5 ') || lower.startsWith('6 ') ||
    lower.includes('scholar') || lower.includes('scientist') || lower.includes('engineer') ||
    lower.includes('innovator') || lower.includes('inventor') || lower.includes('explorer') ||
    lower.includes('reader') || lower.includes('maker') || lower.includes('discoverer')
  ) {
    return 'Rendah';
  }
  return 'Menengah';
}

/**
 * PARSER 1: Club / Unit / Sports Roster & Attendance Sheet
 * Matches User's Screenshot 1:
 * - Row 1: Club Title (e.g. KELAB MEDIA)
 * - Row 3: BIL | NAMA | KELAS | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
 * - Row 4+: Student rows with meeting session marks
 */
export function parseRosterAndAttendanceSheet(
  sheetTitle: string,
  rows: string[][],
  category: CoCuCategory,
  existingStudents: Student[] = []
): { students: Student[]; updatedCount: number; newCount: number } {
  const normalizedCategory = category;
  const unitName = sheetTitle.trim();

  // Find the header row that contains 'NAMA' or 'NAME' and 'KELAS' or 'CLASS'
  let headerRowIndex = -1;
  let nameColIdx = 1;
  let classColIdx = 2;
  const sessionColIndices: { sessionNum: number; colIdx: number }[] = [];

  for (let r = 0; r < Math.min(rows.length, 10); r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const val = (row[c] || '').toUpperCase();
      if (val === 'NAMA' || val === 'NAME' || val.includes('NAMA MURID')) {
        headerRowIndex = r;
        nameColIdx = c;
      }
      if (val === 'KELAS' || val === 'CLASS' || val.includes('TINGKATAN')) {
        classColIdx = c;
      }
    }
    if (headerRowIndex !== -1) {
      // Find session number columns (1, 2, 3, 4, ...)
      for (let c = 0; c < row.length; c++) {
        const val = (row[c] || '').trim();
        const num = parseInt(val, 10);
        if (!isNaN(num) && num > 0 && num <= 30 && c !== 0) {
          sessionColIndices.push({ sessionNum: num, colIdx: c });
        }
      }
      break;
    }
  }

  if (headerRowIndex === -1) {
    return { students: existingStudents, updatedCount: 0, newCount: 0 };
  }

  const resultStudents: Student[] = [...existingStudents];
  let updatedCount = 0;
  let newCount = 0;

  for (let r = headerRowIndex + 1; r < rows.length; r++) {
    const row = rows[r];
    const name = (row[nameColIdx] || '').trim();
    if (!name || name.toUpperCase() === 'NAMA' || name.length < 3) continue;

    const className = (row[classColIdx] || '').trim() || 'Umum';
    const level = determineLevelFromClass(className);

    // Extract attendance records for sessions
    const attendance: Record<string, AttendanceStatus> = {};
    for (const item of sessionColIndices) {
      const mark = (row[item.colIdx] || '').trim().toUpperCase();
      if (mark) {
        const key = `session-${item.sessionNum}`;
        if (mark === '1' || mark === '/' || mark === '✓' || mark === 'H' || mark === 'HADIR' || mark === 'Y') {
          attendance[key] = 'HADIR';
        } else if (mark === 'B' || mark === 'BERSEBAB' || mark === 'S' || mark === 'SAKIT') {
          attendance[key] = 'BERSEBAB';
        } else if (mark === '0' || mark === 'X' || mark === 'TH' || mark === 'TIDAK HADIR') {
          attendance[key] = 'TIDAK_HADIR';
        }
      }
    }

    // Match existing student or add new
    const existingIndex = resultStudents.findIndex(
      (s) => s.name.toLowerCase().trim() === name.toLowerCase().trim()
    );

    if (existingIndex >= 0) {
      const current = resultStudents[existingIndex];
      const mergedAttendance = { ...(current.attendance || {}), ...attendance };
      
      const updated: Student = {
        ...current,
        class: className || current.class,
        level: level || current.level,
        attendance: mergedAttendance
      };

      if (normalizedCategory === 'Kelab & Persatuan') {
        updated.club = unitName;
      } else if (normalizedCategory === 'Unit Beruniform') {
        updated.uniform = unitName;
      } else if (normalizedCategory === 'Sukan & Permainan') {
        updated.sports = unitName;
      }

      resultStudents[existingIndex] = updated;
      updatedCount++;
    } else {
      const newStudent: Student = {
        id: `std-gs-${Date.now()}-${r}`,
        name: name.toUpperCase(),
        level,
        class: className,
        uniform: normalizedCategory === 'Unit Beruniform' ? unitName : '',
        uniformRole: 'Ahli Aktif',
        sports: normalizedCategory === 'Sukan & Permainan' ? unitName : '',
        sportsRole: 'Ahli Aktif',
        club: normalizedCategory === 'Kelab & Persatuan' ? unitName : '',
        clubRole: 'Ahli Aktif',
        attendance
      };
      resultStudents.push(newStudent);
      newCount++;
    }
  }

  return { students: resultStudents, updatedCount, newCount };
}

/**
 * PARSER 2: Teachers Sheet
 * User format: (id, nama, kelab, koko, sukan, jawatan)
 */
export function parseTeachersSheet(
  rows: string[][],
  existingTeachers: Teacher[] = []
): { teachers: Teacher[]; updatedCount: number; newCount: number } {
  if (rows.length < 2) return { teachers: existingTeachers, updatedCount: 0, newCount: 0 };

  // Detect header row
  let headerIdx = -1;
  let idCol = -1;
  let nameCol = -1;
  let clubCol = -1;
  let uniformCol = -1;
  let sportsCol = -1;
  let roleCol = -1;

  for (let r = 0; r < Math.min(rows.length, 5); r++) {
    const row = rows[r].map((c) => c.toUpperCase());
    for (let c = 0; c < row.length; c++) {
      const val = row[c];
      if (val === 'ID' || val === 'ID GURU' || val === 'KOD') idCol = c;
      if (val.includes('NAMA') || val === 'GURU') nameCol = c;
      if (val.includes('KELAB') || val.includes('PERSATUAN')) clubCol = c;
      if (val.includes('KOKO') || val.includes('UNIFORM') || val.includes('BERUNIFORM')) uniformCol = c;
      if (val.includes('SUKAN') || val.includes('PERMAINAN')) sportsCol = c;
      if (val.includes('JAWATAN') || val.includes('PERANAN') || val.includes('ROLE')) roleCol = c;
    }
    if (nameCol !== -1) {
      headerIdx = r;
      break;
    }
  }

  if (headerIdx === -1) {
    // Fallback: Assume col 0 = ID, 1 = Name, 2 = Jawatan, 3 = Koko, 4 = Sukan, 5 = Kelab
    headerIdx = 0;
    idCol = 0;
    nameCol = 1;
    roleCol = 2;
    uniformCol = 3;
    sportsCol = 4;
    clubCol = 5;
  }

  const resultTeachers: Teacher[] = [...existingTeachers];
  let updatedCount = 0;
  let newCount = 0;

  for (let r = headerIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const name = (row[nameCol] || '').trim();
    if (!name || name.toUpperCase() === 'NAMA GURU' || isCoCuUnitName(name)) continue;

    const id = idCol >= 0 && row[idCol] ? row[idCol].trim() : '';
    const club = clubCol >= 0 ? (row[clubCol] || '').trim() : '';
    const uniform = uniformCol >= 0 ? (row[uniformCol] || '').trim() : '';
    const sports = sportsCol >= 0 ? (row[sportsCol] || '').trim() : '';
    const role = roleCol >= 0 ? (row[roleCol] || '').trim() || 'Guru Penasihat' : 'Guru Penasihat';

    const assigned = [uniform, sports, club].filter(Boolean);

    const existingIdx = resultTeachers.findIndex(
      (t) => t.id.toLowerCase() === id.toLowerCase() || t.name.toLowerCase() === name.toLowerCase()
    );

    if (existingIdx >= 0) {
      resultTeachers[existingIdx] = {
        ...resultTeachers[existingIdx],
        id,
        name,
        role: role || resultTeachers[existingIdx].role,
        club: club || resultTeachers[existingIdx].club,
        uniform: uniform || resultTeachers[existingIdx].uniform,
        sports: sports || resultTeachers[existingIdx].sports,
        assignedUnits: assigned.length > 0 ? assigned : resultTeachers[existingIdx].assignedUnits
      };
      updatedCount++;
    } else {
      resultTeachers.push({
        id,
        name,
        role,
        level: 'Semua',
        club: club || undefined,
        uniform: uniform || undefined,
        sports: sports || undefined,
        assignedUnits: assigned
      });
      newCount++;
    }
  }

  return { teachers: resultTeachers, updatedCount, newCount };
}

/**
 * PARSER 3: Duty Living Skills Sheet
 * Matches User's Screenshot 2:
 * Blocks separated by:
 * "Duty Living Skills"
 * "Tarikh : 23/1/2025" (or 23/1/2026)
 * "Masa   : 2.20 - 3.30 pm"
 * Table: KELAS | GURU | AKTIVITI | OBJEKTIF | BAHAN
 * 1 Explorer | TC SARAH, TC IMAN | ...
 * 1 Reader   | TC AISYAH, TC SAIDA | ...
 * 2 Maker    | TC AMY, FAZIRAH | ...
 * 2 Discoverer | SIR AKMAL, HAMIDI | ...
 * Guru Pengganti | ...
 */
export function parseDutyLivingSkillsSheet(rows: string[][]): DutyLivingSkillItem[] {
  const items: DutyLivingSkillItem[] = [];

  let currentDate = '';
  let currentTime = '2.20 - 3.30 pm';

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const fullRowText = row.join(' ').toLowerCase();

    // Check for Date label (e.g. Tarikh : 23/1/2025)
    if (fullRowText.includes('tarikh')) {
      for (const cell of row) {
        if (cell.toLowerCase().includes('tarikh')) {
          const match = cell.match(/tarikh\s*[:\s]+([0-9\/\-\.]+)/i);
          if (match) currentDate = match[1].trim();
        } else if (cell.match(/[0-9]{1,2}[\/\-\.][0-9]{1,2}[\/\-\.][0-9]{2,4}/)) {
          currentDate = cell.trim();
        }
      }
    }

    // Check for Time label (e.g. Masa : 2.20 - 3.30 pm)
    if (fullRowText.includes('masa')) {
      for (const cell of row) {
        if (cell.toLowerCase().includes('masa')) {
          const parts = cell.split(/[:\s]+/);
          if (parts.length > 1) {
            currentTime = cell.replace(/masa\s*[:\s]*/i, '').trim();
          }
        }
      }
    }

    // Check for Data row (KELAS, GURU, AKTIVITI, OBJEKTIF, BAHAN)
    // Common classes: 1 Explorer, 1 Reader, 2 Maker, 2 Discoverer, Guru Pengganti
    const col0 = (row[0] || '').trim();
    const isHeader = col0.toUpperCase() === 'KELAS' || col0.toUpperCase().includes('DUTY');
    
    if (!isHeader && col0) {
      const className = col0;
      const teachers = (row[1] || '').trim();
      const activity = (row[2] || '').trim();
      const objectives = (row[3] || '').trim();
      const materials = (row[4] || '').trim();

      if (className.toLowerCase().includes('pengganti')) {
        // Teacher replacement note
        if (items.length > 0) {
          items[items.length - 1].substituteTeacher = teachers || activity || '';
        }
      } else if (teachers || activity) {
        items.push({
          id: `dls-${Date.now()}-${r}`,
          date: currentDate || '2026',
          time: currentTime || '2.20 - 3.30 pm',
          className,
          teachers,
          activity,
          objectives,
          materials
        });
      }
    }
  }

  return items;
}

/**
 * PARSER 4: Schedules & Venues Sheet
 * Matches Jadual dan Tempat Perjumpaan
 */
export function parseSchedulesSheet(
  rows: string[][],
  existingSchedules: ScheduleItem[] = []
): { schedules: ScheduleItem[]; count: number } {
  if (rows.length < 2) return { schedules: existingSchedules, count: 0 };

  const schedules: ScheduleItem[] = [...existingSchedules];
  let count = 0;

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    const title = (row[0] || '').trim();
    if (!title || title.toUpperCase().includes('TAJUK')) continue;

    const date = (row[1] || '').trim() || new Date().toISOString().slice(0, 10);
    const category = ((row[2] || '').trim() as CoCuCategory) || 'Kelab & Persatuan';
    const venue = (row[3] || '').trim() || 'Dewan Sekolah';
    const time = (row[4] || '').trim() || '1:30 PM - 3:30 PM';
    const target = ((row[5] || '').trim() as SchoolLevel) || 'ALL';

    const newSch: ScheduleItem = {
      id: `sch-gs-${Date.now()}-${r}`,
      title,
      date,
      category,
      venue,
      time,
      target,
      sessionNumber: schedules.length + 1
    };

    schedules.push(newSch);
    count++;
  }

  return { schedules, count };
}

/**
 * Master Sync Controller
 * Synchronizes configured Google Sheets into system records
 */
export async function syncAllGoogleSheets(
  config: GoogleSheetsSyncConfig,
  currentStudents: Student[],
  currentTeachers: Teacher[],
  currentSchedules: ScheduleItem[]
): Promise<{
  students: Student[];
  teachers: Teacher[];
  schedules: ScheduleItem[];
  livingSkills: DutyLivingSkillItem[];
  summaryMessage: string;
}> {
  let updatedStudents = [...currentStudents];
  let updatedTeachers = [...currentTeachers];
  let updatedSchedules = [...currentSchedules];
  let livingSkills: DutyLivingSkillItem[] = [];

  const logs: string[] = [];
  const token = await getGoogleAccessToken();

  // 1. Sync Kelab & Persatuan / Co-cu Roster
  if (config.clubsUrl) {
    try {
      const spreadsheetId = extractSpreadsheetId(config.clubsUrl);
      const gid = extractGid(config.clubsUrl);

      if (spreadsheetId) {
        if (token) {
          // Fetch via Google Sheets API (fetches all sheets/tabs!)
          const apiData = await fetchGoogleSpreadsheetAPI(spreadsheetId, token);
          if (Array.isArray(apiData.sheets)) {
            for (const sheet of apiData.sheets) {
              const sheetTitle = sheet.properties?.title || 'Kelab';
              const rows = convertGridDataToRows(sheet.data?.[0]);
              if (rows.length > 0) {
                const res = parseRosterAndAttendanceSheet(sheetTitle, rows, 'Kelab & Persatuan', updatedStudents);
                updatedStudents = res.students;
                logs.push(`Tab "${sheetTitle}": ${res.newCount} murid baru, ${res.updatedCount} dikemaskini.`);
              }
            }
          }
        } else {
          // Direct CSV fetch
          const rows = await fetchGoogleSpreadsheetCSV(spreadsheetId, gid);
          const res = parseRosterAndAttendanceSheet('Kelab Media', rows, 'Kelab & Persatuan', updatedStudents);
          updatedStudents = res.students;
          logs.push(`Kelab Media (CSV): ${res.newCount} murid baru, ${res.updatedCount} dikemaskini.`);
        }
      }
    } catch (err: any) {
      console.warn('Sync Clubs error:', err);
      logs.push(`Ralat Kelab: ${err.message}`);
    }
  }

  // 2. Sync Unit Beruniform
  if (config.uniformsUrl) {
    try {
      const spreadsheetId = extractSpreadsheetId(config.uniformsUrl);
      const gid = extractGid(config.uniformsUrl);
      if (spreadsheetId) {
        if (token) {
          const apiData = await fetchGoogleSpreadsheetAPI(spreadsheetId, token);
          for (const sheet of apiData.sheets || []) {
            const sheetTitle = sheet.properties?.title || 'Uniform';
            const rows = convertGridDataToRows(sheet.data?.[0]);
            const res = parseRosterAndAttendanceSheet(sheetTitle, rows, 'Unit Beruniform', updatedStudents);
            updatedStudents = res.students;
          }
        } else {
          const rows = await fetchGoogleSpreadsheetCSV(spreadsheetId, gid);
          const res = parseRosterAndAttendanceSheet('Unit Beruniform', rows, 'Unit Beruniform', updatedStudents);
          updatedStudents = res.students;
        }
        logs.push('Unit Beruniform berjaya disegerakkan.');
      }
    } catch (err: any) {
      logs.push(`Ralat Unit Beruniform: ${err.message}`);
    }
  }

  // 3. Sync Sukan & Permainan
  if (config.sportsUrl) {
    try {
      const spreadsheetId = extractSpreadsheetId(config.sportsUrl);
      const gid = extractGid(config.sportsUrl);
      if (spreadsheetId) {
        if (token) {
          const apiData = await fetchGoogleSpreadsheetAPI(spreadsheetId, token);
          for (const sheet of apiData.sheets || []) {
            const sheetTitle = sheet.properties?.title || 'Sukan';
            const rows = convertGridDataToRows(sheet.data?.[0]);
            const res = parseRosterAndAttendanceSheet(sheetTitle, rows, 'Sukan & Permainan', updatedStudents);
            updatedStudents = res.students;
          }
        } else {
          const rows = await fetchGoogleSpreadsheetCSV(spreadsheetId, gid);
          const res = parseRosterAndAttendanceSheet('Sukan & Permainan', rows, 'Sukan & Permainan', updatedStudents);
          updatedStudents = res.students;
        }
        logs.push('Sukan & Permainan berjaya disegerakkan.');
      }
    } catch (err: any) {
      logs.push(`Ralat Sukan: ${err.message}`);
    }
  }

  // 4. Sync Senarai Guru Penasihat
  if (config.teachersUrl) {
    try {
      const spreadsheetId = extractSpreadsheetId(config.teachersUrl);
      const gid = extractGid(config.teachersUrl);
      if (spreadsheetId) {
        let rows: string[][] = [];
        if (token) {
          const apiData = await fetchGoogleSpreadsheetAPI(spreadsheetId, token);
          rows = convertGridDataToRows(apiData.sheets?.[0]?.data?.[0]);
        } else {
          rows = await fetchGoogleSpreadsheetCSV(spreadsheetId, gid);
        }
        const res = parseTeachersSheet(rows, updatedTeachers);
        updatedTeachers = res.teachers;
        logs.push(`Guru Penasihat: ${res.newCount} guru baru, ${res.updatedCount} dikemaskini.`);
      }
    } catch (err: any) {
      logs.push(`Ralat Guru: ${err.message}`);
    }
  }

  // 5. Sync Jadual & Tempat Perjumpaan
  if (config.schedulesUrl) {
    try {
      const spreadsheetId = extractSpreadsheetId(config.schedulesUrl);
      const gid = extractGid(config.schedulesUrl);
      if (spreadsheetId) {
        let rows: string[][] = [];
        if (token) {
          const apiData = await fetchGoogleSpreadsheetAPI(spreadsheetId, token);
          rows = convertGridDataToRows(apiData.sheets?.[0]?.data?.[0]);
        } else {
          rows = await fetchGoogleSpreadsheetCSV(spreadsheetId, gid);
        }
        const res = parseSchedulesSheet(rows, updatedSchedules);
        updatedSchedules = res.schedules;
        logs.push(`Jadual Takwim: ${res.count} sesi disegerakkan.`);
      }
    } catch (err: any) {
      logs.push(`Ralat Jadual: ${err.message}`);
    }
  }

  // 6. Sync Duty Living Skills
  if (config.livingSkillsUrl) {
    try {
      const spreadsheetId = extractSpreadsheetId(config.livingSkillsUrl);
      const gid = extractGid(config.livingSkillsUrl);
      if (spreadsheetId) {
        let rows: string[][] = [];
        if (token) {
          const apiData = await fetchGoogleSpreadsheetAPI(spreadsheetId, token);
          rows = convertGridDataToRows(apiData.sheets?.[0]?.data?.[0]);
        } else {
          rows = await fetchGoogleSpreadsheetCSV(spreadsheetId, gid);
        }
        livingSkills = parseDutyLivingSkillsSheet(rows);
        logs.push(`Duty Living Skills: ${livingSkills.length} rekod tugasan disegerakkan.`);
      }
    } catch (err: any) {
      logs.push(`Ralat Duty Living Skills: ${err.message}`);
    }
  }

  const summaryMessage = logs.length > 0 ? logs.join(' | ') : 'Tiada pautan Google Sheets dikonfigurasikan.';
  return {
    students: updatedStudents,
    teachers: updatedTeachers,
    schedules: updatedSchedules,
    livingSkills,
    summaryMessage
  };
}
