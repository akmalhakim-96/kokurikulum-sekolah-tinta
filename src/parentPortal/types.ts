import type { AchievementPlace, CoCuCategory, EventLevel } from '../types';

/** Jenis penglibatan mengikut Jadual 6 Garis Panduan PAJSK (SR & SM). */
export type PajskParticipationType = 'Penglibatan 1' | 'Penglibatan 2' | 'Penglibatan 3';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

/** Permohonan ibu bapa untuk dipautkan kepada anak (disahkan oleh Penyelaras Kokurikulum). */
export interface ParentLink {
  id: string;
  parentUid: string;
  parentName: string;
  parentEmail: string;
  parentPhone?: string;
  relationship: string; // Bapa / Ibu / Penjaga
  childName: string; // seperti ditaip oleh ibu bapa
  childIcNumber: string; // No. MyKid / IC (digit sahaja)
  childClass?: string; // seperti ditaip oleh ibu bapa
  status: ReviewStatus;
  // Diisi oleh penyelaras semasa lulus
  studentId?: string;
  studentName?: string;
  studentClass?: string;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

/** Pencapaian luar sekolah yang dihantar oleh ibu bapa. */
export interface ParentSubmission {
  id: string;
  parentUid: string;
  parentName: string;
  linkId: string;
  studentId: string;
  studentName: string;
  studentClass?: string;
  activityName: string;
  organizer: string;
  eventDate: string; // YYYY-MM-DD
  participationLevel: EventLevel; // peringkat yang dituntut ibu bapa
  participationType: PajskParticipationType; // peranan anak yang dituntut ibu bapa
  achievement: AchievementPlace; // pencapaian yang dituntut ibu bapa
  awardText?: string; // cth. "Pingat Emas" (STEM/Seni) - tidak dikira sebagai pencapaian
  description?: string;
  hasCertificate: boolean;
  certificateMime?: string;
  hasLetter: boolean; // surat PAJSK daripada penganjur
  letterMime?: string;
  status: ReviewStatus;
  // Keputusan penyelaras
  approvedCategory?: CoCuCategory;
  approvedLevel?: EventLevel;
  approvedParticipationType?: PajskParticipationType;
  participationScore?: number;
  achievementScore?: number;
  approvedAchievement?: AchievementPlace;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  achievementRecordId?: string;
  createdAt: string;
}

/** Sijil disimpan berasingan supaya senarai semakan tidak memuat turun semua fail. */
export type ParentDocKind = 'sijil' | 'surat';

export interface ParentCertificate {
  id: string; // `${submissionId}` untuk sijil, `${submissionId}_surat` untuk surat PAJSK
  submissionId: string;
  kind: ParentDocKind;
  parentUid: string;
  mime: string;
  fileName: string;
  dataUrl: string;
  createdAt: string;
}

export interface CoordinatorDecision {
  category: CoCuCategory;
  level: EventLevel;
  participationType: PajskParticipationType;
  achievement: AchievementPlace;
  participationCounted?: boolean; // false jika surat menyatakan penglibatan tidak dikira
  note?: string;
  reviewerName: string;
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
  participationScore: number;
  achievementScore: number;
  reasons: string[];
  warnings: string[];
  titleSimilarity: number; // 0..1, sijil berbanding surat
}
