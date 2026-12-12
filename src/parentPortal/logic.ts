/**
 * Logik tulen Portal Ibu Bapa (tiada Firebase / React di sini supaya mudah diuji).
 * Jadual skor mengikut Garis Panduan PAJSK SR & SM:
 *   - Jadual 7  : Skor Penglibatan (Penglibatan I/II/III x Peringkat)
 *   - Jadual 11 : Skor Elemen Pencapaian (Johan..Kelima x Peringkat)
 */
import type { AchievementPlace, EventLevel, Student, StudentAchievementRecord } from '../types';
import type {
  CoordinatorDecision,
  DocumentAnalysis,
  ParentSubmission,
  PajskParticipationType,
  ReviewSuggestion,
} from './types';

export const EVENT_LEVELS: EventLevel[] = ['Antarabangsa', 'Kebangsaan', 'Negeri', 'Daerah / Zon', 'Sekolah'];

export const ACHIEVEMENT_PLACES: AchievementPlace[] = [
  'Tempat Pertama',
  'Tempat Kedua',
  'Tempat Ketiga',
  'Tempat Keempat',
  'Tempat Kelima',
  'Penyertaan Sahaja',
];

export const ACHIEVEMENT_PLACE_LABELS: Record<AchievementPlace, string> = {
  'Tempat Pertama': 'Johan (Tempat Pertama)',
  'Tempat Kedua': 'Naib Johan (Tempat Kedua)',
  'Tempat Ketiga': 'Tempat Ketiga',
  'Tempat Keempat': 'Tempat Keempat',
  'Tempat Kelima': 'Tempat Kelima',
  'Penyertaan Sahaja': 'Penyertaan sahaja / tiada kedudukan',
};

export const PARTICIPATION_TYPES: { id: PajskParticipationType; parentLabel: string; guideline: string }[] = [
  {
    id: 'Penglibatan 1',
    parentLabel: 'Peserta / atlet yang didaftarkan',
    guideline: 'Penglibatan I: didaftarkan sebagai atlet/peserta perkhemahan, kejohanan, kursus, karnival atau program pertandingan',
  },
  {
    id: 'Penglibatan 2',
    parentLabel: 'Jawatankuasa / petugas teknikal / persembahan selingan',
    guideline: 'Penglibatan II: jawatankuasa pelaksana, petugas teknikal, persembahan selingan',
  },
  {
    id: 'Penglibatan 3',
    parentLabel: 'Penyokong / kumpulan sorak',
    guideline: 'Penglibatan III: meramaikan majlis seperti penyokong, kumpulan sorak',
  },
];

// Jadual 7 (sama dalam SR & SM). Peringkat Sekolah = 0 (jadual SM, tiada baris dalam SR).
// Baris "Bahagian (Sabah/Sarawak)" tidak digunakan kerana tiada dalam senarai peringkat app.
const PARTICIPATION_SCORES: Record<EventLevel, Record<PajskParticipationType, number>> = {
  Antarabangsa: { 'Penglibatan 1': 20, 'Penglibatan 2': 15, 'Penglibatan 3': 10 },
  Kebangsaan: { 'Penglibatan 1': 17, 'Penglibatan 2': 12, 'Penglibatan 3': 8 },
  Negeri: { 'Penglibatan 1': 14, 'Penglibatan 2': 10, 'Penglibatan 3': 6 },
  'Daerah / Zon': { 'Penglibatan 1': 11, 'Penglibatan 2': 8, 'Penglibatan 3': 4 },
  Sekolah: { 'Penglibatan 1': 0, 'Penglibatan 2': 0, 'Penglibatan 3': 0 },
};

// Jadual 11 (sama dalam SR & SM).
const ACHIEVEMENT_SCORES: Record<EventLevel, number[]> = {
  Antarabangsa: [20, 19, 18, 17, 16],
  Kebangsaan: [17, 16, 15, 14, 13],
  Negeri: [14, 13, 12, 11, 10],
  'Daerah / Zon': [11, 10, 9, 8, 7],
  Sekolah: [8, 7, 6, 5, 4],
};

export function scoreParticipation(level: EventLevel, type: PajskParticipationType): number {
  return PARTICIPATION_SCORES[level]?.[type] ?? 0;
}

export function scoreAchievement(level: EventLevel, place: AchievementPlace): number {
  const idx = ACHIEVEMENT_PLACES.indexOf(place);
  if (idx < 0 || idx > 4) return 0; // Penyertaan Sahaja
  return ACHIEVEMENT_SCORES[level]?.[idx] ?? 0;
}

export function normalizeIc(ic: string): string {
  return (ic || '').replace(/\D/g, '');
}

function normalizeName(name: string): string {
  return (name || '').toUpperCase().replace(/\s+/g, ' ').trim();
}

export interface LinkInput {
  childName: string;
  childIcNumber: string;
  relationship: string;
}

export function validateLinkInput(input: LinkInput): string[] {
  const errors: string[] = [];
  if (!input.childName.trim()) errors.push('Sila isi nama penuh anak.');
  if (normalizeIc(input.childIcNumber).length !== 12) errors.push('No. MyKid / IC anak mestilah 12 digit.');
  if (!input.relationship.trim()) errors.push('Sila pilih hubungan dengan anak.');
  return errors;
}

export interface SubmissionInput {
  activityName: string;
  organizer: string;
  eventDate: string;
  participationLevel: EventLevel;
  participationType: PajskParticipationType;
  achievement: AchievementPlace;
  hasCertificate: boolean;
  hasLetter: boolean;
}

/** today dalam format YYYY-MM-DD (waktu tempatan). */
export function validateSubmissionInput(input: SubmissionInput, today: string): string[] {
  const errors: string[] = [];
  if (!input.activityName.trim()) errors.push('Sila isi nama pertandingan / aktiviti.');
  if (!input.organizer.trim()) errors.push('Sila isi nama penganjur.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.eventDate)) errors.push('Sila pilih tarikh aktiviti.');
  else if (input.eventDate > today) errors.push('Tarikh aktiviti tidak boleh pada masa hadapan.');
  if (!EVENT_LEVELS.includes(input.participationLevel)) errors.push('Sila pilih peringkat.');
  if (!PARTICIPATION_TYPES.some((p) => p.id === input.participationType)) errors.push('Sila pilih peranan anak.');
  if (!ACHIEVEMENT_PLACES.includes(input.achievement)) errors.push('Sila pilih pencapaian.');
  if (!input.hasCertificate) errors.push('Sila muat naik gambar atau PDF sijil.');
  if (!input.hasLetter) errors.push('Sila muat naik surat PAJSK daripada penganjur.');
  return errors;
}

/** Had PDF kerana fail disimpan dalam Firestore (had dokumen 1 MB selepas base64). */
export const MAX_PDF_BYTES = 700 * 1024;
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // gambar dimampatkan dalam pelayar sebelum disimpan

export function validateCertificateFile(file: { type: string; size: number }): string | null {
  if (file.type === 'application/pdf') {
    return file.size > MAX_PDF_BYTES
      ? 'Fail PDF terlalu besar (had 700 KB). Sila ambil gambar sijil (JPG/PNG) sebagai ganti.'
      : null;
  }
  if (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/heic') {
    return file.size > MAX_IMAGE_BYTES ? 'Gambar terlalu besar (had 20 MB).' : null;
  }
  return 'Jenis fail tidak diterima. Sila guna gambar (JPG/PNG) atau PDF.';
}

export interface StudentSuggestion {
  student: Student;
  icMatch: boolean;
}

/** Cadangan murid untuk penyelaras semasa mengesahkan pautan ibu bapa. */
export function suggestStudentsForLink(
  link: { childName: string; childIcNumber: string },
  students: Student[],
): StudentSuggestion[] {
  const ic = normalizeIc(link.childIcNumber);
  const name = normalizeName(link.childName);
  const tokens = name.split(' ').filter((t) => t.length > 1 && t !== 'BIN' && t !== 'BINTI' && t !== 'A/L' && t !== 'A/P');

  const scored = students
    .map((s) => {
      const icMatch = !!ic && normalizeIc(s.icNumber || '') === ic;
      const sName = normalizeName(s.name);
      const nameExact = sName === name;
      const tokenHits = tokens.filter((t) => sName.split(' ').includes(t)).length;
      const score = (icMatch ? 1000 : 0) + (nameExact ? 100 : 0) + tokenHits;
      return { student: s, icMatch, score, tokenHits, nameExact };
    })
    .filter((x) => x.icMatch || x.nameExact || (tokens.length > 0 && x.tokenHits >= Math.min(2, tokens.length)));

  scored.sort((a, b) => b.score - a.score || a.student.name.localeCompare(b.student.name));
  return scored.slice(0, 8).map(({ student, icMatch }) => ({ student, icMatch }));
}

/** Rekod pencapaian rasmi yang dicipta apabila penyelaras meluluskan penghantaran. */
export function buildAchievementRecord(
  sub: ParentSubmission,
  decision: CoordinatorDecision,
  student: Student | undefined,
  nowIso: string,
): StudentAchievementRecord {
  const noteParts = [
    `Dihantar oleh ibu bapa (${sub.parentName}).`,
    `Penganjur: ${sub.organizer}.`,
    sub.awardText ? `Anugerah dinyatakan: ${sub.awardText}.` : '',
    decision.note ? `Catatan penyelaras: ${decision.note}` : '',
  ].filter(Boolean);

  return {
    id: `ibubapa_${sub.id}`,
    studentId: sub.studentId,
    studentName: student?.name || sub.studentName,
    studentClass: student?.class || sub.studentClass,
    studentLevel: student?.level,
    activityName: sub.activityName,
    participationLevel: decision.level,
    participationType: decision.participationType,
    achievement: decision.achievement,
    achievementLevel: decision.level,
    category: decision.category,
    date: sub.eventDate,
    year: sub.eventDate.slice(0, 4),
    notes: noteParts.join(' '),
    recordedBy: `${decision.reviewerName} (Penyelaras Kokurikulum, via Portal Ibu Bapa)`,
    createdAt: nowIso,
  };
}

export function todayLocalIso(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ---------- Andaian semakan (berdasarkan bacaan AI ke atas sijil + surat PAJSK) ----------

const STOP_WORDS = new Set(['DAN', 'THE', 'OF', 'AND', 'BAGI', 'UNTUK', 'PERINGKAT', 'DI', 'KE']);

function titleTokens(t: string): string[] {
  return (t || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

/** Persamaan tajuk program (Jaccard perkataan), 0 hingga 1. */
export function titleSimilarity(a: string, b: string): number {
  const ta = new Set(titleTokens(a));
  const tb = new Set(titleTokens(b));
  if (!ta.size || !tb.size) return 0;
  let inter = 0;
  ta.forEach((w) => { if (tb.has(w)) inter++; });
  return inter / (ta.size + tb.size - inter);
}

export const TITLE_MATCH_THRESHOLD = 0.5;

const ROLE_TO_TYPE: Record<string, PajskParticipationType> = {
  Peserta: 'Penglibatan 1',
  'Jawatankuasa / Teknikal / Persembahan': 'Penglibatan 2',
  Penyokong: 'Penglibatan 3',
};

export function buildReviewSuggestion(
  a: DocumentAnalysis,
  claim: {
    participationLevel: EventLevel;
    participationType: PajskParticipationType;
    achievement: AchievementPlace;
    activityName: string;
  },
): ReviewSuggestion {
  const reasons: string[] = [];
  const warnings: string[] = [];

  // Peringkat: surat > sijil > tuntutan ibu bapa
  let level: EventLevel = claim.participationLevel;
  if (a.letter.found && a.letter.level !== 'Tidak pasti') {
    level = a.letter.level;
    reasons.push(`Peringkat "${level}" diambil daripada surat PAJSK.`);
  } else if (a.certificate.level !== 'Tidak pasti') {
    level = a.certificate.level;
    reasons.push(`Peringkat "${level}" diambil daripada sijil.`);
  } else {
    reasons.push(`Peringkat tidak jelas dalam dokumen; guna tuntutan ibu bapa ("${level}").`);
  }
  if (level !== claim.participationLevel) {
    warnings.push(`Ibu bapa menuntut peringkat "${claim.participationLevel}", dokumen menunjukkan "${level}".`);
  }

  // Jenis penglibatan
  let participationType = claim.participationType;
  const mapped = ROLE_TO_TYPE[a.letter.studentRole];
  if (mapped) {
    participationType = mapped;
    reasons.push(`Peranan murid "${a.letter.studentRole}" dalam surat = ${mapped}.`);
  } else {
    reasons.push(`Peranan murid tidak jelas; guna tuntutan ibu bapa (${participationType}).`);
  }

  // Pencapaian
  let achievement: AchievementPlace = claim.achievement;
  if (a.certificate.isMasteryAward) {
    achievement = 'Penyertaan Sahaja';
    warnings.push(
      `Anugerah "${a.certificate.awardText || 'Emas/Perak/Gangsa'}" ialah tahap penguasaan (cth. STEM/Seni) dan TIDAK DIKIRA sebagai pencapaian (Catatan 3, Jadual 11).`,
    );
  } else if (a.letter.achievementCounted === 'Tidak') {
    achievement = 'Penyertaan Sahaja';
    reasons.push('Surat PAJSK menyatakan pencapaian tidak dikira.');
  } else if (a.certificate.placement !== 'Tidak pasti') {
    achievement = a.certificate.placement;
    reasons.push(`Kedudukan "${ACHIEVEMENT_PLACE_LABELS[achievement]}" diambil daripada sijil.`);
  } else {
    reasons.push('Kedudukan tidak jelas pada sijil; guna tuntutan ibu bapa.');
  }
  if (achievement === 'Tempat Keempat' || achievement === 'Tempat Kelima') {
    warnings.push('Tempat keempat dan kelima hanya terpakai bagi acara individu sukan (Catatan 1, Jadual 11).');
  }

  // Surat
  if (!a.letter.found) {
    warnings.push('Surat PAJSK tidak dapat dikenal pasti dalam dokumen yang dimuat naik.');
  }
  let participationScore = scoreParticipation(level, participationType);
  if (a.letter.participationCounted === 'Tidak') {
    participationScore = 0;
    warnings.push('Surat PAJSK menyatakan penglibatan TIDAK DIKIRA untuk PAJSK.');
  }
  if (level === 'Sekolah') {
    reasons.push('Peringkat Sekolah tidak diberi skor penglibatan (Jadual 7).');
  }

  // Tajuk program
  const sim = titleSimilarity(a.certificate.programTitle, a.letter.programTitle);
  if (a.letter.found && sim < TITLE_MATCH_THRESHOLD) {
    warnings.push(
      `Tajuk program pada sijil ("${a.certificate.programTitle || '-'}") tidak sepadan dengan surat ("${a.letter.programTitle || '-'}").`,
    );
  }
  if (titleSimilarity(a.certificate.programTitle, claim.activityName) < TITLE_MATCH_THRESHOLD) {
    warnings.push(`Nama aktiviti yang ditaip ibu bapa ("${claim.activityName}") berbeza daripada tajuk pada sijil.`);
  }

  return {
    level,
    participationType,
    achievement,
    participationScore,
    achievementScore: scoreAchievement(level, achievement),
    reasons,
    warnings,
    titleSimilarity: sim,
  };
}

/** Markah akhir berdasarkan keputusan penyelaras. */
export function decisionScores(d: Pick<CoordinatorDecision, 'level' | 'participationType' | 'achievement' | 'participationCounted'>) {
  return {
    participationScore: d.participationCounted === false ? 0 : scoreParticipation(d.level, d.participationType),
    achievementScore: scoreAchievement(d.level, d.achievement),
  };
}

/** Hanya gambar JPG/PNG/WebP atau PDF dalam base64 dibenarkan dipaparkan. */
export function isSafeDocDataUrl(url: string): boolean {
  return /^data:(image\/(jpeg|png|webp)|application\/pdf);base64,[A-Za-z0-9+/]+=*$/.test(url || '');
}
