/**
 * Logik tulen Portal Ibu Bapa (tiada Firebase / React di sini supaya mudah diuji).
 * Jadual skor mengikut Garis Panduan PAJSK SR & SM:
 *   - Jadual 7  : Skor Penglibatan (Penglibatan I/II/III x Peringkat)
 *   - Jadual 11 : Skor Elemen Pencapaian (Johan..Kelima x Peringkat)
 */
import type { AchievementPlace, EventLevel } from '../types';
import type {
  AchievementRow,
  CoordinatorDecision,
  DocumentAnalysis,
  ParentClaim,
  PajskParticipationType,
  ReviewSuggestion,
  StoredReview,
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

export interface RegistrationInput {
  studentId: string;
  parentName: string;
  relation: string;
}

export function validateRegistration(input: RegistrationInput): string[] {
  const errors: string[] = [];
  if (!input.studentId) errors.push('Sila cari dan pilih anak daripada senarai.');
  if (!input.parentName.trim()) errors.push('Sila isi nama anda.');
  if (!input.relation.trim()) errors.push('Sila pilih hubungan dengan anak.');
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

/** Had PDF (fail dihantar sebagai base64 ke Apps Script dan Gemini). */
export const MAX_PDF_BYTES = 8 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 20 * 1024 * 1024; // gambar dimampatkan dalam pelayar sebelum disimpan

export function validateCertificateFile(file: { type: string; size: number }): string | null {
  if (file.type === 'application/pdf') {
    return file.size > MAX_PDF_BYTES
      ? 'Fail PDF terlalu besar (had 8 MB). Sila ambil gambar (JPG/PNG) sebagai ganti.'
      : null;
  }
  if (file.type === 'image/jpeg' || file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/heic') {
    return file.size > MAX_IMAGE_BYTES ? 'Gambar terlalu besar (had 20 MB).' : null;
  }
  return 'Jenis fail tidak diterima. Sila guna gambar (JPG/PNG) atau PDF.';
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
  const participationCounted = a.letter.participationCounted !== 'Tidak';
  const participationScore = participationCounted ? scoreParticipation(level, participationType) : 0;
  if (!participationCounted) {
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
    participationCounted,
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

// ---------- Pemetaan ke baris Sheet (tab PENCAPAIAN) ----------

const up = (v: string) => v.toUpperCase();

export function formatSuggestedScore(s: { participationScore: number; achievementScore: number }): string {
  return `PENGLIBATAN ${s.participationScore}; PENCAPAIAN ${s.achievementScore}`;
}

/** Baris PENCAPAIAN untuk submitParentAchievement (Apps Script set SUMBER/STATUS/masa). */
export function buildSubmissionRow(
  claim: ParentClaim,
  ai?: { analysis?: DocumentAnalysis; suggestion?: ReviewSuggestion; error?: string },
): AchievementRow {
  const stored: StoredReview = {
    v: 1,
    claim: {
      organizer: claim.organizer,
      awardText: claim.awardText,
      description: claim.description,
      participationLevel: claim.participationLevel,
      participationType: claim.participationType,
      achievement: claim.achievement,
    },
    analysis: ai?.analysis,
    suggestion: ai?.suggestion,
    aiError: ai?.error,
  };
  const keterangan = [claim.awardText ? `Anugerah: ${claim.awardText}` : '', claim.description || '']
    .filter(Boolean)
    .join('. ');
  return {
    'ID MURID': claim.studentId,
    'NAMA MURID': claim.studentName,
    KELAS: claim.studentClass || '',
    'NAMA PROGRAM': claim.activityName,
    PENGANJUR: claim.organizer,
    KETERANGAN: keterangan,
    'TARIKH ACARA': claim.eventDate,
    'PERINGKAT PENGLIBATAN': up(claim.participationLevel),
    'PERINGKAT PENCAPAIAN': up(claim.participationLevel),
    'JAWATAN / PENGLIBATAN': claim.participationType,
    PENCAPAIAN: up(claim.achievement),
    'MARKAH CADANGAN': ai?.suggestion ? formatSuggestedScore(ai.suggestion) : '',
    'SEMAKAN AI': JSON.stringify(stored).slice(0, 45000),
  };
}

export function parseStoredReview(text: string): StoredReview | null {
  try {
    const v = JSON.parse(text);
    return v && v.v === 1 && v.claim ? (v as StoredReview) : null;
  } catch {
    return null;
  }
}

/**
 * Keputusan penyelaras. `row` ditulis dengan upsertRows (kunci ID BUKTI);
 * `score` (markah pencapaian, nombor) dan `category` dihantar melalui reviewAchievement.
 * MARKAH DILULUSKAN mesti nombor kerana RUMUSAN PAJSK menggunakan MAXIFS.
 */
export function buildReviewRow(id: string, d: CoordinatorDecision) {
  const { participationScore, achievementScore } = decisionScores(d);
  return {
    row: {
      'ID BUKTI': id,
      'PERINGKAT PENGLIBATAN': up(d.level),
      'PERINGKAT PENCAPAIAN': up(d.level),
      'JAWATAN / PENGLIBATAN': d.participationType,
      PENCAPAIAN: up(d.achievement),
      'MARKAH PENGLIBATAN DILULUSKAN': participationScore,
    } as AchievementRow,
    score: achievementScore,
    participationScore,
    category: up(d.category),
  };
}

/** Pautan fail bukti mesti fail Google Drive / Docs. */
export function isDriveUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && (u.hostname === 'drive.google.com' || u.hostname === 'docs.google.com');
  } catch {
    return false;
  }
}

/** Tukar nilai huruf besar Sheet kepada nilai enum app. */
export function fromSheetEnum<T extends string>(value: unknown, options: readonly T[]): T | undefined {
  const v = String(value ?? '').trim().toUpperCase();
  return options.find((o) => o.toUpperCase() === v);
}
