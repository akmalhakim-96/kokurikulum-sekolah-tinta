import type { AchievementPlace, CoCuCategory, EventLevel } from '../types';

/** Jenis penglibatan mengikut Jadual 6 Garis Panduan PAJSK (SR & SM). */
export type PajskParticipationType = 'Penglibatan 1' | 'Penglibatan 2' | 'Penglibatan 3';

/** Satu baris tab IBU BAPA (pautan ibu bapa -> anak). */
export interface ParentLinkRow {
  'EMEL IBU BAPA': string;
  'NAMA IBU / BAPA / PENJAGA'?: string;
  HUBUNGAN?: string;
  'NO TELEFON'?: string;
  'ID MURID': string;
  'NAMA MURID'?: string;
  KELAS?: string;
  'STATUS AKAUN'?: string; // MENUNGGU PENGESAHAN | AKTIF | DITOLAK
  'TARIKH DAFTAR'?: string;
}

/** Satu baris tab PENCAPAIAN (lajur ikut tajuk Sheet). */
export type AchievementRow = Record<string, string | number | undefined>;

/** Maklumat yang diisi ibu bapa dalam borang. */
export interface ParentClaim {
  studentId: string;
  studentName: string;
  studentClass?: string;
  activityName: string;
  organizer: string;
  eventDate: string;
  participationLevel: EventLevel;
  participationType: PajskParticipationType;
  achievement: AchievementPlace;
  awardText?: string;
  description?: string;
}

export interface CoordinatorDecision {
  category: CoCuCategory;
  level: EventLevel;
  participationType: PajskParticipationType;
  achievement: AchievementPlace;
  participationCounted?: boolean; // false jika surat menyatakan penglibatan tidak dikira
  note?: string;
}

/** Hasil bacaan AI ke atas sijil dan surat PAJSK (dipulangkan oleh /api/semak-dokumen). */
export interface DocumentAnalysis {
  certificate: {
    programTitle: string;
    studentName: string;
    level: EventLevel | 'Tidak pasti';
    placement: AchievementPlace | 'Tidak pasti';
    awardText: string;
    isMasteryAward: boolean; // Emas/Perak/Gangsa STEM/Seni = tahap penguasaan, tidak dikira
  };
  letter: {
    found: boolean;
    programTitle: string;
    level: EventLevel | 'Tidak pasti';
    participationCounted: 'Ya' | 'Tidak' | 'Tidak dinyatakan';
    achievementCounted: 'Ya' | 'Tidak' | 'Tidak dinyatakan';
    studentRole: 'Peserta' | 'Jawatankuasa / Teknikal / Persembahan' | 'Penyokong' | 'Tidak pasti';
    notes: string;
  };
  summary: string;
}

export interface ReviewSuggestion {
  level: EventLevel;
  participationType: PajskParticipationType;
  achievement: AchievementPlace;
  participationCounted: boolean;
  participationScore: number;
  achievementScore: number;
  reasons: string[];
  warnings: string[];
  titleSimilarity: number; // 0..1, sijil berbanding surat
}

/** Disimpan sebagai JSON dalam lajur SEMAKAN AI. */
export interface StoredReview {
  v: 1;
  claim: Pick<ParentClaim, 'organizer' | 'awardText' | 'description' | 'participationLevel' | 'participationType' | 'achievement'>;
  analysis?: DocumentAnalysis;
  suggestion?: ReviewSuggestion;
  aiError?: string;
}
