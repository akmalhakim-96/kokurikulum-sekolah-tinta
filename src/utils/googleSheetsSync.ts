import { 
  DutyLivingSkillSession, 
  Teacher, 
  Student, 
  ScheduleItem,
  CoCuCategory 
} from '../types';

export interface ParsedSheetInfo {
  isValid: boolean;
  spreadsheetId: string | null;
  gid: string | null;
  csvUrl: string | null;
  embedUrl: string | null;
  editUrl: string | null;
}

/**
 * Extracts spreadsheet ID and GID from any Google Drive / Google Sheets URL
 */
export function parseGoogleDriveOrSheetUrl(url: string): ParsedSheetInfo {
  if (!url || typeof url !== 'string') {
    return { isValid: false, spreadsheetId: null, gid: null, csvUrl: null, embedUrl: null, editUrl: null };
  }

  const cleanUrl = url.trim();

  // Pattern 1: https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/...
  // Pattern 2: https://drive.google.com/file/d/SPREADSHEET_ID/...
  // Pattern 3: https://drive.google.com/open?id=SPREADSHEET_ID
  let spreadsheetId: string | null = null;
  const matchSpreadsheet = cleanUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  const matchDriveFile = cleanUrl.match(/\/file\/d\/([a-zA-Z0-9-_]+)/);
  const matchDriveId = cleanUrl.match(/[?&]id=([a-zA-Z0-9-_]+)/);

  if (matchSpreadsheet && matchSpreadsheet[1]) {
    spreadsheetId = matchSpreadsheet[1];
  } else if (matchDriveFile && matchDriveFile[1]) {
    spreadsheetId = matchDriveFile[1];
  } else if (matchDriveId && matchDriveId[1]) {
    spreadsheetId = matchDriveId[1];
  }

  // Extract GID (tab sheet ID) if present (e.g. #gid=0 or ?gid=12345678)
  let gid: string | null = null;
  const gidMatch = cleanUrl.match(/[#?&]gid=([0-9]+)/);
  if (gidMatch && gidMatch[1]) {
    gid = gidMatch[1];
  }

  if (!spreadsheetId) {
    return { isValid: false, spreadsheetId: null, gid: null, csvUrl: null, embedUrl: null, editUrl: null };
  }

  // Google's gviz endpoint supports CORS when sharing is set to "Anyone with the link can view"
  const csvUrl = gid 
    ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv&gid=${gid}`
    : `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:csv`;

  const embedUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/htmlembed?widget=true&headers=false${gid ? `&gid=${gid}` : ''}`;
  const editUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit${gid ? `#gid=${gid}` : ''}`;

  return {
    isValid: true,
    spreadsheetId,
    gid,
    csvUrl,
    embedUrl,
    editUrl
  };
}

/**
 * Robust CSV and TSV (Tab Separated) parser that handles:
 * - RFC 4180 quotes with newlines inside cells
 * - Tab-delimited text copied directly from Google Sheets via clipboard
 * - Comma-delimited CSV files
 */
export function parseCsvString(rawText: string): string[][] {
  if (!rawText || !rawText.trim()) return [];

  // Detect if delimiter is tab (\t) or comma (,) by inspecting lines that have separators
  const lines = rawText.split(/\r?\n/);
  let totalTabs = 0;
  let totalCommas = 0;
  for (const line of lines.slice(0, 60)) {
    totalTabs += (line.match(/\t/g) || []).length;
    totalCommas += (line.match(/,/g) || []).length;
  }
  const delimiter = totalTabs >= totalCommas && totalTabs > 0 ? '\t' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < rawText.length; i++) {
    const char = rawText[i];
    const nextChar = rawText[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === delimiter) {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r') {
        // ignore carriage return
      } else if (char === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some(field => field.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some(field => field.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

/**
 * Fetch Google Sheet CSV data with direct request and multiple resilient CORS proxies
 */
export async function fetchGoogleSheetCsv(url: string, sheetName?: string): Promise<string> {
  const info = parseGoogleDriveOrSheetUrl(url);
  if (!info.isValid || !info.spreadsheetId) {
    throw new Error('Pautan Google Drive / Sheets tidak sah. Sila masukkan pautan yang mengandungi ID fail Google Sheets.');
  }

  const primaryGvizUrl = info.gid
    ? `https://docs.google.com/spreadsheets/d/${info.spreadsheetId}/gviz/tq?tqx=out:csv&gid=${info.gid}`
    : (sheetName 
        ? `https://docs.google.com/spreadsheets/d/${info.spreadsheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(sheetName)}`
        : `https://docs.google.com/spreadsheets/d/${info.spreadsheetId}/gviz/tq?tqx=out:csv`);

  const exportCsvUrl = info.gid
    ? `https://docs.google.com/spreadsheets/d/${info.spreadsheetId}/export?format=csv&gid=${info.gid}`
    : `https://docs.google.com/spreadsheets/d/${info.spreadsheetId}/export?format=csv`;

  // Candidate URLs to try in order
  const urlsToTry = [
    primaryGvizUrl,
    exportCsvUrl
  ];

  // Attempt 1: Direct fetch
  for (const targetUrl of urlsToTry) {
    try {
      const res = await fetch(targetUrl, { mode: 'cors' });
      if (res.ok) {
        const text = await res.text();
        if (isValidSpreadsheetCsv(text)) {
          return text;
        }
      }
    } catch {
      // Continue to proxy fallbacks
    }
  }

  // Attempt 2: CodeTabs CORS Proxy
  for (const targetUrl of urlsToTry) {
    try {
      const proxyUrl = `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`;
      const res = await fetch(proxyUrl);
      if (res.ok) {
        const text = await res.text();
        if (isValidSpreadsheetCsv(text)) {
          return text;
        }
      }
    } catch {
      // Continue to next proxy
    }
  }

  // Attempt 3: CorsProxy.io
  for (const targetUrl of urlsToTry) {
    try {
      const corsProxyUrl = `https://corsproxy.io/?url=${encodeURIComponent(targetUrl)}`;
      const res = await fetch(corsProxyUrl);
      if (res.ok) {
        const text = await res.text();
        if (isValidSpreadsheetCsv(text)) {
          return text;
        }
      }
    } catch {
      // Continue
    }
  }

  // Attempt 4: AllOrigins
  for (const targetUrl of urlsToTry) {
    try {
      const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
      const res = await fetch(proxyUrl);
      if (res.ok) {
        const text = await res.text();
        if (isValidSpreadsheetCsv(text)) {
          return text;
        }
      }
    } catch {
      // Continue
    }
  }

  throw new Error(
    'Gagal membaca pautan Google Sheets. Pastikan akses Google Sheets ditetapkan kepada: "Anyone with the link can view" (Sesiapa dengan pautan boleh melihat).'
  );
}

function isValidSpreadsheetCsv(text: string): boolean {
  if (!text || text.length < 10) return false;
  const lower = text.toLowerCase();
  // If Google returns HTML login or error page, it's not a valid spreadsheet export
  if (lower.includes('<!doctype html') || lower.includes('<html') || lower.includes('google accounts')) {
    return false;
  }
  return true;
}

/**
 * Detects if a given string is actually a co-curricular unit name or category header
 * rather than an actual human teacher name.
 */
export function isCoCuUnitName(name: string): boolean {
  if (!name || typeof name !== 'string') return false;
  const clean = name.trim().toLowerCase();
  const normalized = clean.replace(/[()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();

  // Unit names and category headers
  const unitExactOrContains = [
    'kadet remaja sekolah',
    'krs',
    'tunas kadet remaja sekolah',
    'tkrs',
    'pengakap',
    'scout',
    'bulan sabit merah',
    'bsmm',
    'red crescent',
    'pandu puteri',
    'puteri islam',
    'ppim',
    'st john',
    'st. john',
    'bomba',
    'polis',
    'pertahanan awam',
    'jpj',
    'maritim',
    'silat',
    'taekwondo',
    'karate',
    'pickleball',
    'badminton',
    'bola sepak',
    'bola jaring',
    'bola keranjang',
    'bola tampar',
    'ping pong',
    'catur',
    'memanah',
    'olahraga',
    'ragbi',
    'sepak takraw',
    'futsal',
    'boling',
    'kelab',
    'persatuan',
    'unit beruniform',
    'sukan & permainan',
    'sukan dan permainan',
    'badan beruniform',
    'kokurikulum',
    'living skills'
  ];

  for (const kw of unitExactOrContains) {
    if (normalized === kw || normalized.startsWith(kw + ' ') || normalized.includes(kw)) {
      return true;
    }
  }

  return false;
}

/**
 * Split teachers listed inside a single cell:
 * Separators: Newline (\n), semicolon (;), or comma (,)
 * DOES NOT split on '/' so that dual/co-teacher roles like 'TC FADHILAH / TC INTAN' stay intact!
 */
export function splitTeacherNames(text: string): string[] {
  if (!text || !text.trim()) return [];
  return text
    .split(/\r?\n|;|,/)
    .map(t => t.trim())
    .filter(t => t.length > 0 && !t.toLowerCase().startsWith('guru') && t !== '-' && !isCoCuUnitName(t));
}

/**
 * Helper to check if a string looks like a valid time (e.g. "2.20 - 3.30 pm", "2:30 petang", "14:00")
 * and is not notes, stationery, or materials (pensel, krayon, etc.)
 */
export function isLikelyTime(text: string): boolean {
  if (!text || !text.trim()) return false;
  const clean = text.trim().toLowerCase();

  // If text contains non-time words like stationery or notes, it's definitely not a time
  if (/(pensel|krayon|warna|buku|kertas|gunting|gam|marker|bahan|catatan|aktiviti|guru|kelas|objektif|keperluan)/i.test(clean)) {
    return false;
  }

  // Must contain digits and a time indicator (. , : , - , pm, am, petang, pagi)
  const hasDigits = /\d/.test(clean);
  const hasTimeIndicator = /(am|pm|petang|pagi|tgh|tengah\s*hari|[:\-\.])/i.test(clean);
  return hasDigits && hasTimeIndicator;
}

/**
 * Check if a string looks like a teacher name or list of teachers rather than an activity title
 */
export function isTeacherNameOrTitle(text: string): boolean {
  if (!text || !text.trim()) return false;
  const clean = text.trim();
  // Starts with typical honorary prefixes used in Malaysian schools
  if (/^(tc|sir|ustaz|ustazah|ust|cikgu|madam|mr|ms|teacher|pn|puan|en|encik)\b/i.test(clean)) {
    return true;
  }
  return false;
}

/**
 * Extract value following a keyword like "Tarikh" or "Masa"
 * Handles "Tarikh : 2/10/2026", "Tarikh", ": 2/10/2026", "2/10/2026", etc.
 */
function extractValueAfterColon(row: string[], keyword: string): string {
  const kw = keyword.toLowerCase();
  for (let i = 0; i < Math.min(row.length, 6); i++) {
    const text = row[i]?.trim() || '';
    if (text.toLowerCase().startsWith(kw) || text.toLowerCase() === kw) {
      // Case 1: Same cell: "Tarikh : 2/10/2026" or "Tarikh: 2/10/2026"
      const colonIdx = text.indexOf(':');
      if (colonIdx !== -1) {
        const after = text.substring(colonIdx + 1).replace(/^[:\-\s]+/, '').trim();
        if (after) return after;
      }

      // Case 2: Next cell contains ": 2/10/2026" or "2/10/2026"
      for (let j = i + 1; j < Math.min(i + 4, row.length); j++) {
        const next = row[j]?.trim();
        if (next) {
          const clean = next.replace(/^[:\-\s]+/, '').trim();
          if (clean) return clean;
        }
      }
    }
  }
  return '';
}

/**
 * Parse Duty Living Skills Sheet matching the school's layout:
 * Title row: Duty Living Skills
 * Tarikh: 16/10/2026 (or 23/1/2025, 30/1/2026)
 * Masa: 2.20 - 3.30 pm
 * Table Headers: KELAS | GURU | AKTIVITI | OBJEKTIF | BAHAN
 * Rows:
 * 1 Explorer | TC SAFIYA\nTC SYARIFAH\nTC DARIN | (blank) | (blank) | (blank)
 * 1 Reader | TC IZZATY\nSIR HUSAIN\nUST AFIF | (blank) | (blank) | (blank)
 * 2 Maker | TC SHUHADA / TC AKMA\nSIR HARRIS | (blank) | (blank) | (blank)
 * 2 Discoverer | TC FADHILAH / TC INTAN\nSIR HAMIDI | (blank) | (blank) | (blank)
 * Guru Pengganti | TC ZAZA\nTC FAZIRAH
 */
export function parseDutyLivingSkillsCsv(csvOrTsvText: string): DutyLivingSkillSession[] {
  const rows = parseCsvString(csvOrTsvText);
  if (!rows || rows.length === 0) return [];

  const sessions: DutyLivingSkillSession[] = [];
  let currentSession: Partial<DutyLivingSkillSession> | null = null;
  let isInsideTable = false;
  let currentAktiviti = '';
  let currentObjektifLines: string[] = [];
  let currentBahan = '';

  // Dynamic column indices for headers
  let kelasColIdx = 0;
  let guruColIdx = 1;
  let aktivitiColIdx = 2;
  let objektifColIdx = 3;
  let bahanColIdx = 4;

  const pushCurrentSession = () => {
    if (currentSession && (currentSession.tarikh || (currentSession.classAssignments && currentSession.classAssignments.length > 0))) {
      sessions.push(finalizeSession(currentSession, currentAktiviti, currentObjektifLines, currentBahan));
    }
    currentSession = null;
    isInsideTable = false;
    currentAktiviti = '';
    currentObjektifLines = [];
    currentBahan = '';
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const fullRowText = row.join(' ').toLowerCase();

    // Check for start of a new session block
    const isSessionTitle = fullRowText.includes('duty living skill');
    const firstCell = (row[0] || '').trim().toLowerCase();
    const secondCell = (row[1] || '').trim().toLowerCase();
    const hasTarikhAtStart = firstCell.startsWith('tarikh') || secondCell.startsWith('tarikh') || firstCell === 'tarikh';

    // If we encounter a new "Duty Living Skills" or a new "Tarikh" when we already have an active session with assignments, push previous!
    if (isSessionTitle || (hasTarikhAtStart && currentSession?.classAssignments && currentSession.classAssignments.length > 0)) {
      pushCurrentSession();
    }

    if (isSessionTitle) {
      currentSession = {
        id: `dls-${Date.now()}-${sessions.length + 1}`,
        classAssignments: [],
        guruPengganti: []
      };
      isInsideTable = false;
      continue;
    }

    // Check for Tarikh row (only when not inside the table)
    if (!isInsideTable && hasTarikhAtStart) {
      if (!currentSession) {
        currentSession = {
          id: `dls-${Date.now()}-${sessions.length + 1}`,
          classAssignments: [],
          guruPengganti: []
        };
      }
      const val = extractValueAfterColon(row, 'tarikh');
      if (val) currentSession.tarikh = val;
      continue;
    }

    // Check for Masa row (STRICT: only when outside table, and strictly starts with 'masa')
    const hasMasaAtStart = !isInsideTable && (
      firstCell.startsWith('masa') || 
      secondCell.startsWith('masa') || 
      firstCell === 'masa' ||
      secondCell === 'masa'
    );

    if (hasMasaAtStart) {
      if (!currentSession) {
        currentSession = {
          id: `dls-${Date.now()}-${sessions.length + 1}`,
          classAssignments: [],
          guruPengganti: []
        };
      }
      const val = extractValueAfterColon(row, 'masa');
      // Validate that it is actually a time and not notes/materials
      if (val && isLikelyTime(val)) {
        currentSession.masa = val;
      }
      continue;
    }

    // Check for Table Header row: KELAS | GURU | AKTIVITI | OBJEKTIF | BAHAN
    const hasKelasHeader = row.some(cell => cell.toUpperCase().trim().includes('KELAS'));
    const hasGuruHeader = row.some(cell => cell.toUpperCase().trim().includes('GURU'));

    if (hasKelasHeader && hasGuruHeader) {
      isInsideTable = true;
      if (!currentSession) {
        currentSession = {
          id: `dls-${Date.now()}-${sessions.length + 1}`,
          classAssignments: [],
          guruPengganti: []
        };
      }

      // Reset and map dynamic column indices
      kelasColIdx = -1;
      guruColIdx = -1;
      aktivitiColIdx = -1;
      objektifColIdx = -1;
      bahanColIdx = -1;

      row.forEach((cell, idx) => {
        const c = cell.toUpperCase().trim();
        if (c.includes('KELAS') && kelasColIdx === -1) kelasColIdx = idx;
        else if (c.includes('GURU') && guruColIdx === -1) guruColIdx = idx;
        else if (c.includes('AKTIVITI') && aktivitiColIdx === -1) aktivitiColIdx = idx;
        else if (c.includes('OBJEKTIF') && objektifColIdx === -1) objektifColIdx = idx;
        else if (c.includes('BAHAN') && bahanColIdx === -1) bahanColIdx = idx;
      });

      // Sensible defaults if not found
      if (kelasColIdx === -1) kelasColIdx = 0;
      if (guruColIdx === -1) guruColIdx = 1;
      if (aktivitiColIdx === -1) aktivitiColIdx = 2;
      if (objektifColIdx === -1) objektifColIdx = 3;
      if (bahanColIdx === -1) bahanColIdx = 4;

      continue;
    }

    // Process rows inside the table
    if (isInsideTable && currentSession) {
      const colKelas = (kelasColIdx !== -1 && row[kelasColIdx] !== undefined ? row[kelasColIdx] : (row[0] || '')).trim();
      const colGuru = (guruColIdx !== -1 && row[guruColIdx] !== undefined ? row[guruColIdx] : (row[1] || '')).trim();
      const colAktiviti = (aktivitiColIdx !== -1 && row[aktivitiColIdx] !== undefined ? row[aktivitiColIdx] : '').trim();
      const colObjektif = (objektifColIdx !== -1 && row[objektifColIdx] !== undefined ? row[objektifColIdx] : '').trim();
      const colBahan = (bahanColIdx !== -1 && row[bahanColIdx] !== undefined ? row[bahanColIdx] : '').trim();

      // Check for Guru Pengganti row
      if (
        colKelas.toLowerCase().includes('guru pengganti') ||
        colGuru.toLowerCase().includes('guru pengganti') ||
        fullRowText.includes('guru pengganti')
      ) {
        const rawSubs = colGuru || (colKelas.toLowerCase().includes('guru pengganti') ? '' : colKelas) || (row[2] || '');
        const subs = splitTeacherNames(rawSubs);
        if (subs.length > 0) {
          currentSession.guruPengganti = subs;
        }
        continue;
      }

      // Check if this row is a class assignment (e.g. 1 Explorer, 1 Reader, 2 Maker, 2 Discoverer, or any numbered class)
      const isClassRow = Boolean(
        colKelas && (
          colKelas.toLowerCase().includes('explorer') ||
          colKelas.toLowerCase().includes('reader') ||
          colKelas.toLowerCase().includes('maker') ||
          colKelas.toLowerCase().includes('discoverer') ||
          colKelas.toLowerCase().includes('leader') ||
          colKelas.toLowerCase().includes('inventor') ||
          colKelas.toLowerCase().includes('scholar') ||
          colKelas.toLowerCase().includes('scientist') ||
          /\d/.test(colKelas)
        )
      );

      if (isClassRow) {
        const teachersList = splitTeacherNames(colGuru);

        currentSession.classAssignments = currentSession.classAssignments || [];
        currentSession.classAssignments.push({
          kelas: colKelas,
          gurus: teachersList
        });

        // Only set AKTIVITI if colAktiviti is legitimately filled AND is not a teacher name
        if (colAktiviti && !currentAktiviti) {
          const isTeacher = isTeacherNameOrTitle(colAktiviti) || colAktiviti === colGuru;
          if (!isTeacher) {
            currentAktiviti = colAktiviti;
          }
        }

        // Only add OBJEKTIF if present
        if (colObjektif) {
          colObjektif.split(/\r?\n/).forEach(line => {
            const clean = line.replace(/^[•\-\*\d\.]\s*/, '').trim();
            if (clean && !currentObjektifLines.includes(clean)) {
              currentObjektifLines.push(clean);
            }
          });
        }

        // Only set BAHAN if present
        if (colBahan && !currentBahan) {
          currentBahan = colBahan;
        }
      }
    }
  }

  // Push final session
  pushCurrentSession();

  return sessions;
}

function finalizeSession(
  session: Partial<DutyLivingSkillSession>, 
  aktiviti: string, 
  objektif: string[], 
  bahan: string
): DutyLivingSkillSession {
  // If aktiviti, objektif or bahan are empty in Google Sheets, keep them empty!
  return {
    id: session.id || `dls-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    tarikh: session.tarikh || 'Tarikh Belum Ditetapkan',
    masa: session.masa || '2.20 - 3.30 pm',
    aktiviti: (aktiviti || session.aktiviti || '').trim(),
    objektif: objektif.length > 0 ? objektif : (session.objektif && session.objektif.length > 0 ? session.objektif : []),
    bahan: (bahan || session.bahan || '').trim(),
    guruPengganti: session.guruPengganti || [],
    classAssignments: session.classAssignments || []
  };
}

/**
 * Parse date string in format D/M/YYYY or DD/MM/YYYY or YYYY-MM-DD to a real Date object
 */
export function parseDateString(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const clean = dateStr.trim();

  // Pattern D/M/YYYY or DD/MM/YYYY or D-M-YYYY
  const dmyMatch = clean.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/);
  if (dmyMatch) {
    const day = parseInt(dmyMatch[1], 10);
    const month = parseInt(dmyMatch[2], 10) - 1; // 0-indexed
    let year = parseInt(dmyMatch[3], 10);
    if (year < 100) year += 2000;
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }

  // ISO pattern YYYY-MM-DD
  const isoMatch = clean.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) return d;
  }

  return null;
}

/**
 * Finds the current or closest upcoming session among all sessions.
 * If a session matches today, it selects that.
 * Otherwise, it selects the nearest upcoming session.
 * If all are in the past, it selects the most recent one.
 */
export function findCurrentOrClosestSession(sessions: DutyLivingSkillSession[]): DutyLivingSkillSession | null {
  if (!sessions || sessions.length === 0) return null;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let exactMatch: DutyLivingSkillSession | null = null;
  let nearestUpcoming: { session: DutyLivingSkillSession; diff: number } | null = null;
  let mostRecentPast: { session: DutyLivingSkillSession; diff: number } | null = null;

  for (const s of sessions) {
    const parsed = parseDateString(s.tarikh);
    if (!parsed) continue;
    parsed.setHours(0, 0, 0, 0);

    const diff = parsed.getTime() - today.getTime();

    // Exact match today
    if (diff === 0) {
      exactMatch = s;
      break;
    }

    if (diff > 0) {
      if (!nearestUpcoming || diff < nearestUpcoming.diff) {
        nearestUpcoming = { session: s, diff };
      }
    } else {
      const pastDiff = Math.abs(diff);
      if (!mostRecentPast || pastDiff < mostRecentPast.diff) {
        mostRecentPast = { session: s, diff: pastDiff };
      }
    }
  }

  if (exactMatch) return exactMatch;
  if (nearestUpcoming) return nearestUpcoming.session;
  if (mostRecentPast) return mostRecentPast.session;

  return sessions[0];
}

/**
 * Parse Google Sheet containing Club / Uniform / Sport membership
 * matching Image 1:
 * Row 1: Merged title "KELAB MEDIA"
 * Row 2: BIL | NAMA | KELAS | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11
 */
export function parseStudentsUnitCsv(
  csvText: string, 
  category: CoCuCategory, 
  unitNameHint?: string
): { students: Partial<Student>[]; unitName: string } {
  const rows = parseCsvString(csvText);
  if (!rows || rows.length === 0) {
    return { students: [], unitName: unitNameHint || 'Kelab' };
  }

  let determinedUnitName = unitNameHint || '';

  // Check top rows for merged unit title (e.g. "KELAB MEDIA", "PENGAKAP")
  for (let i = 0; i < Math.min(3, rows.length); i++) {
    const firstCell = rows[i][0] || rows[i][1] || '';
    if (firstCell && !firstCell.toLowerCase().includes('bil') && !firstCell.toLowerCase().includes('nama')) {
      determinedUnitName = firstCell.trim();
      break;
    }
  }

  // Find header row: BIL, NAMA, KELAS
  let headerIndex = -1;
  let nameColIdx = 1;
  let classColIdx = 2;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i].map(c => c.toUpperCase());
    const hasBil = row.includes('BIL') || row.includes('NO');
    const hasNama = row.includes('NAMA') || row.includes('NAME') || row.some(c => c.includes('NAMA'));
    if (hasBil || hasNama) {
      headerIndex = i;
      nameColIdx = row.findIndex(c => c.includes('NAMA') || c.includes('NAME'));
      if (nameColIdx === -1) nameColIdx = 1;
      classColIdx = row.findIndex(c => c.includes('KELAS') || c.includes('CLASS'));
      if (classColIdx === -1) classColIdx = 2;
      break;
    }
  }

  if (headerIndex === -1) {
    headerIndex = 0;
  }

  const students: Partial<Student>[] = [];
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    const name = row[nameColIdx]?.trim();
    if (!name || name.toUpperCase() === 'NAMA' || name.length < 2) continue;

    const studentClass = row[classColIdx]?.trim() || 'Umum';
    const isMenengah = studentClass.includes('Menengah') || studentClass.startsWith('Form') || studentClass.startsWith('Tingkatan');
    const level: 'Rendah' | 'Menengah' = isMenengah ? 'Menengah' : 'Rendah';

    const student: Partial<Student> = {
      id: `st-${Date.now()}-${students.length + 1}`,
      name,
      class: studentClass,
      level,
      attendance: {},
      attendanceNotes: {}
    };

    if (category === 'Kelab & Persatuan') {
      student.club = determinedUnitName;
      student.clubRole = 'Ahli Biasa';
    } else if (category === 'Unit Beruniform') {
      student.uniform = determinedUnitName;
      student.uniformRole = 'Ahli Biasa';
    } else if (category === 'Sukan & Permainan') {
      student.sports = determinedUnitName;
      student.sportsRole = 'Ahli Biasa';
    }

    students.push(student);
  }

  return { students, unitName: determinedUnitName };
}

/**
 * Parse Teachers Sheet from Google Sheets
 * Format: ID Guru | Nama Guru | Jawatan / Peranan | Peringkat | Unit Beruniform | Sukan & Permainan | Kelab & Persatuan | Emel | Telefon
 */
export function parseTeachersCsv(csvText: string): Partial<Teacher>[] {
  const rows = parseCsvString(csvText);
  if (!rows || rows.length === 0) return [];

  let headerIndex = -1;
  for (let i = 0; i < Math.min(5, rows.length); i++) {
    const row = rows[i].map(c => c.toUpperCase());
    if (row.some(c => c.includes('NAMA') || c.includes('GURU'))) {
      headerIndex = i;
      break;
    }
  }

  if (headerIndex === -1) headerIndex = 0;

  const headerRow = rows[headerIndex].map(c => c.trim().toLowerCase());
  const findCol = (keys: string[]) => headerRow.findIndex(h => keys.some(k => h.includes(k)));

  const idCol = findCol(['id guru', 'id', 'no guru', 'kod guru']);
  const nameCol = findCol(['nama guru', 'nama', 'guru']);
  const roleCol = findCol(['jawatan', 'peranan', 'role', 'position']);
  const levelCol = findCol(['peringkat', 'level', 'tahap']);
  const uniformCol = findCol(['unit beruniform', 'uniform', 'badan beruniform']);
  const sportsCol = findCol(['sukan', 'permainan', 'sports']);
  const clubCol = findCol(['kelab', 'persatuan', 'club']);
  const emailCol = findCol(['emel', 'email']);
  const phoneCol = findCol(['telefon', 'phone', 'tel', 'hp']);

  const teachers: Partial<Teacher>[] = [];

  for (let i = headerIndex + 1; i < rows.length; i++) {
    const row = rows[i];
    const name = (nameCol !== -1 ? row[nameCol] : row[1])?.trim();
    if (!name || name.toLowerCase().includes('nama') || name.length < 2) continue;

    // Skip if name is a co-curricular unit name or category (e.g. Kadet Remaja Sekolah, Pengakap, etc.)
    if (isCoCuUnitName(name)) continue;

    const rawId = idCol !== -1 ? row[idCol]?.trim() : '';
    // Use exact ID provided by Master Admin, or leave blank ("") if none provided
    const id = rawId ? rawId.toUpperCase().trim() : '';
    const role = (roleCol !== -1 ? row[roleCol]?.trim() : '') || 'Guru Penasihat';
    
    let level: 'Rendah' | 'Menengah' | 'Semua' = 'Semua';
    if (levelCol !== -1 && row[levelCol]) {
      const l = row[levelCol].toLowerCase();
      if (l.includes('rendah')) level = 'Rendah';
      else if (l.includes('menengah')) level = 'Menengah';
    }

    const uniform = uniformCol !== -1 ? row[uniformCol]?.trim() : undefined;
    const sports = sportsCol !== -1 ? row[sportsCol]?.trim() : undefined;
    const club = clubCol !== -1 ? row[clubCol]?.trim() : undefined;
    const email = emailCol !== -1 ? row[emailCol]?.trim() : undefined;
    const phone = phoneCol !== -1 ? row[phoneCol]?.trim() : undefined;

    const assigned = [uniform, sports, club].filter(Boolean) as string[];

    teachers.push({
      id,
      name,
      role,
      level,
      uniform: uniform || undefined,
      sports: sports || undefined,
      club: club || undefined,
      email: email || undefined,
      phone: phone || undefined,
      assignedUnits: assigned
    });
  }

  return teachers;
}

export const MALAY_MONTH_NAMES = [
  'OKTOBER', 
  'SEPTEMBER', 
  'NOVEMBER', 
  'OGOS', 
  'JULAI', 
  'JUN', 
  'MEI', 
  'APRIL', 
  'MAC', 
  'JAN', 
  'DISEMBER'
];

/**
 * Parse Takwim & Jadual Perjumpaan Kokurikulum (Hari Jumaat) matching the school's Google Sheet layout:
 * - Merged Title / Month Header: "JADUAL PERJUMPAAN KOKURIKULUM 2026 (OKTOBER)" / "BULAN OKTOBER 2026"
 * - Columns: NO. | AKTIVITI / TARIKH | UNIT | TEMPAT
 * - Handles merged rows with multi-line date and session: "KELAB PERSATUAN\n2.10.2026\n(4)"
 * - Handles unit & venue allocations (Media -> 3 Inspirer, Rekreasi -> Makers Cafe, etc.)
 * - Handles special exam/event dates (e.g. "9.10.2026" -> "UJIAN AKHIR SEMESTER AKADEMIK")
 */
export function parseMonthlyScheduleCsv(csvOrTsvText: string): ScheduleItem[] {
  const rows = parseCsvString(csvOrTsvText);
  if (!rows || rows.length === 0) return [];

  // Find header row: NO., AKTIVITI / TARIKH, UNIT, TEMPAT
  let headerIdx = -1;
  let noCol = 0;
  let aktCol = 1;
  let unitCol = 2;
  let tempatCol = 3;

  for (let i = 0; i < Math.min(10, rows.length); i++) {
    const row = rows[i].map(c => c.toUpperCase().trim());
    if (row.some(c => c.includes('AKTIVITI') || c.includes('TARIKH')) && row.some(c => c.includes('UNIT'))) {
      headerIdx = i;
      noCol = row.findIndex(c => c === 'NO.' || c === 'NO' || c === 'BIL');
      aktCol = row.findIndex(c => c.includes('AKTIVITI') || c.includes('TARIKH'));
      unitCol = row.findIndex(c => c.includes('UNIT'));
      tempatCol = row.findIndex(c => c.includes('TEMPAT') || c.includes('LOKASI') || c.includes('VENUE'));
      if (noCol === -1) noCol = 0;
      if (aktCol === -1) aktCol = 1;
      if (unitCol === -1) unitCol = 2;
      if (tempatCol === -1) tempatCol = 3;
      break;
    }
  }

  const startIdx = headerIdx !== -1 ? headerIdx + 1 : 0;
  const schedules: ScheduleItem[] = [];
  let currentSchedule: ScheduleItem | null = null;

  for (let i = startIdx; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0) continue;

    const colNo = (row[noCol] || '').trim();
    const colAkt = (row[aktCol] || '').trim();
    const colUnit = (row[unitCol] || '').trim();
    const colTempat = (row[tempatCol] || '').trim();

    // Look for date in the row (format: D.M.YYYY, DD.MM.YYYY, D/M/YYYY, DD/MM/YYYY, or YYYY-MM-DD)
    const combinedText = [colAkt, colNo, colUnit, colTempat].join(' ');
    const dateMatch = combinedText.match(/(\d{1,2})[\.\/\-](\d{1,2})[\.\/\-](\d{4})/);

    // If this row has a date and either a row number in Col A or content in Col B, it's a new schedule block!
    const isNewScheduleBlock = Boolean(dateMatch && (/^\d+$/.test(colNo) || colAkt.length > 0 || colNo.length > 0));

    if (isNewScheduleBlock && dateMatch) {
      if (currentSchedule) {
        schedules.push(currentSchedule);
      }

      const day = dateMatch[1].padStart(2, '0');
      const month = dateMatch[2].padStart(2, '0');
      const year = dateMatch[3];
      const isoDate = `${year}-${month}-${day}`;

      // Extract session/week number (e.g. (4), (5), (6), or session index)
      const sessionMatch = colAkt.match(/\((\d+)\)/) || colNo.match(/\((\d+)\)/);
      const sessionNum = sessionMatch ? parseInt(sessionMatch[1], 10) : (schedules.length + 1);

      // Determine Category
      let category: CoCuCategory = 'Kelab & Persatuan';
      const upperAkt = colAkt.toUpperCase();
      if (upperAkt.includes('UNIFORM') || upperAkt.includes('BERUNIFORM')) {
        category = 'Unit Beruniform';
      } else if (upperAkt.includes('SUKAN') || upperAkt.includes('PERMAINAN')) {
        category = 'Sukan & Permainan';
      }

      // Check if this row is an exam or academic test
      const isExam = colUnit.toUpperCase().includes('UJIAN') || 
                    colUnit.toUpperCase().includes('PEPERIKSAAN') || 
                    colUnit.toUpperCase().includes('SEMESTER') ||
                    colAkt.toUpperCase().includes('UJIAN');

      const title = isExam 
        ? (colUnit || 'Ujian Akhir Semester Akademik') 
        : `Minggu ${sessionNum}: Perjumpaan ${category} (Sesi ${sessionNum})`;

      const allocations: UnitVenueAllocation[] = [];
      if (!isExam && colUnit && colTempat && !colUnit.toUpperCase().includes('BULAN')) {
        allocations.push({
          unitName: colUnit,
          venue: colTempat,
          category
        });
      }

      currentSchedule = {
        id: `sch-${isoDate}-${sessionNum}`,
        title,
        date: isoDate,
        category: isExam ? 'Kelab & Persatuan' : category,
        time: '2:30 PM - 3:30 PM (SR) / 4:00 PM (SM)',
        timeRendah: '2:30 petang - 3:30 petang',
        timeMenengah: '2:30 petang - 4:00 petang',
        venue: isExam 
          ? 'Dewan Utama & Bilik Peperiksaan' 
          : (allocations.length > 0 ? `Lokasi Mengikut Unit (${colTempat})` : 'Lokasi Mengikut Unit'),
        notes: isExam 
          ? (colUnit || 'Ujian Akhir Semester Akademik') 
          : `Perjumpaan ${category} mingguan (Hari Jumaat) mengikut agihan bilik dan makmal.`,
        sessionNumber: sessionNum,
        weekNumber: sessionNum,
        unitAllocations: allocations
      };
      continue;
    }

    // Continuation rows: Col No and Col Akt are empty or blank (merged row), but Col Unit and Col Tempat have unit allocations!
    if (currentSchedule && colUnit && colTempat && !colNo && !colAkt) {
      if (!colUnit.toUpperCase().includes('BULAN') && !colUnit.toUpperCase().includes('UNIT')) {
        currentSchedule.unitAllocations = currentSchedule.unitAllocations || [];
        currentSchedule.unitAllocations.push({
          unitName: colUnit,
          venue: colTempat,
          category: currentSchedule.category
        });
      }
    }
  }

  if (currentSchedule) {
    schedules.push(currentSchedule);
  }

  return schedules;
}
