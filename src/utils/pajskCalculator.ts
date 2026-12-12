// Formula dan Definisi Pentaksiran PAJSK KPM Rasmi
// Mengikut Borang PAJSK (Gambar 2) & Borang Ekstra Kurikulum (Gambar 3)

export type PajskUnitType = 'uniform' | 'sports' | 'club';

export interface PajskUnitAssessment {
  unitType: PajskUnitType;
  unitTitle: string; // e.g. "Unit Beruniform", "Sukan dan Permainan", "Kelab dan Persatuan"
  unitName?: string; // e.g. "Pengakap", "Bola Sepak", "Kelab STEM"
  attendanceSessions: number; // 0 - 12
  attendanceScore: number; // 0 - 40
  positionScore: number; // 0 - 10
  positionName: string;
  participationLevel: number; // 0 - 20
  participationLevelName: string;
  participationTypeName: string;
  achievementLevel: number; // 0 - 20
  achievementLevelName: string;
  achievementRankName: string;
  commitmentScore: number; // 0 - 10 (Pilih 4)
  commitmentSelectedIds: string[];
  serviceScore: number; // 0 - 10 (Khidmat Sumbangan Borang)
  serviceName: string;
  rawBorangTotal: number; // maks 110
  borangScore100: number; // (rawBorangTotal / 110) * 100
}

export interface PajskBreakdown {
  // Komponen Unit Aktif / Paparan Umum (110 Markah Mentah)
  attendanceSessions: number; // 0 - 12
  attendanceScore: number; // 0 - 40
  positionScore: number; // 0 - 10
  positionName: string;
  participationLevel: number; // 0 - 20
  participationLevelName: string;
  participationTypeName: string;
  achievementLevel: number; // 0 - 20
  achievementLevelName: string;
  achievementRankName: string;
  commitmentScore: number; // 0 - 10 (Pilih 4)
  commitmentSelectedIds: string[];
  serviceScore: number; // 0 - 10 (Khidmat Sumbangan Borang)
  serviceName: string;

  rawBorangTotal: number; // maks 110
  borangScore100: number; // (rawBorangTotal / 110) * 100

  // Struktur 3 Unit Kokurikulum (KPM Rasmi)
  units: {
    uniform: PajskUnitAssessment;
    sports: PajskUnitAssessment;
    club: PajskUnitAssessment;
  };
  bestUnits: PajskUnitAssessment[]; // 2 unit terbaik yang diambil
  droppedUnit: PajskUnitAssessment; // 1 unit yang digugurkan
  bestUnitsAverage100: number; // Purata markah 2 unit terbaik (/100%)

  // Komponen Ekstra Kurikulum (Bonus Maksimum 10 Markah)
  ekstraPerkhidmatan: number;
  ekstraPerkhidmatanName: string;
  ekstraAnugerahKhas: number;
  ekstraAnugerahKhasName: string;
  ekstraKhidmatMasyarakat: number;
  ekstraKhidmatMasyarakatName: string;
  ekstraKhidmatSelectedActivities: string[]; // Senarai aktiviti dipilih (maks 5)
  ekstraKhidmatSumbangan: number; // alias
  ekstraKhidmatSumbanganName: string; // alias
  ekstraNilam: number;
  ekstraNilamName: string;
  ekstraProgramKhas: number;
  ekstraProgramKhasName: string;
  ekstraBestScore: number; // Skor terbaik daripada mana-mana komponen ekstra (maks 10)

  // Jumlah Akhir (Markah Sebenar PAJSK = Purata 2 Unit Terbaik + Bonus Ekstra)
  finalScore100: number; // bestUnitsAverage100 + ekstraBestScore (Maks 100)
  grade: string;
  gradeLabel: string;
  gradeColor: string;
}

// 1. JAWATAN (10 Markah) - Rujuk Gambar 2
export const PAJSK_ROLES_OPTIONS = [
  { label: 'Pengerusi (10m)', value: 'Pengerusi', marks: 10 },
  { label: 'Ketua Rumah (10m)', value: 'Ketua Rumah', marks: 10 },
  { label: 'Kapten Pasukan (10m)', value: 'Kapten Pasukan', marks: 10 },
  { label: 'Naib Pengerusi (8m)', value: 'Naib Pengerusi', marks: 8 },
  { label: 'Penolong Kapten (8m)', value: 'Penolong Kapten', marks: 8 },
  { label: 'Penolong Ketua Rumah (8m)', value: 'Penolong Ketua Rumah', marks: 8 },
  { label: 'Setiausaha (8m)', value: 'Setiausaha', marks: 8 },
  { label: 'Bendahari (8m)', value: 'Bendahari', marks: 8 },
  { label: 'Penolong Setiausaha (6m)', value: 'Penolong Setiausaha', marks: 6 },
  { label: 'Penolong Bendahari (6m)', value: 'Penolong Bendahari', marks: 6 },
  { label: 'Ahli Jawatankuasa (6m)', value: 'Ahli Jawatankuasa', marks: 6 },
  { label: 'Ahli Aktif (4m)', value: 'Ahli Aktif', marks: 4 },
  { label: 'Ahli Berdaftar (4m)', value: 'Ahli Berdaftar', marks: 4 },
  { label: 'Tiada Jawatan (0m)', value: 'Tiada Jawatan', marks: 0 }
];

// 2. PERINGKAT PENYERTAAN / PENGLIBATAN (20 Markah) - Rujuk Gambar 2
// Kolum: Penglibatan 1, Penglibatan 2, Penglibatan 3
export const PARTICIPATION_MATRIX: Record<string, { p1: number; p2: number; p3: number }> = {
  'Antarabangsa': { p1: 20, p2: 15, p3: 10 },
  'Kebangsaan': { p1: 17, p2: 12, p3: 8 },
  'Negeri': { p1: 14, p2: 10, p3: 6 },
  'Zon/Daerah': { p1: 11, p2: 8, p3: 4 },
  'Sekolah': { p1: 8, p2: 5, p3: 2 }
};

export const PARTICIPATION_TYPES = [
  { id: 'p1', label: 'Penglibatan 1 (Atlet / Peserta Utama)' },
  { id: 'p2', label: 'Penglibatan 2 (Aktiviti Sokongan / Teknikal / Jawatankuasa / Program Online)' },
  { id: 'p3', label: 'Penglibatan 3 (Meramaikan Majlis / Penyokong)' }
];

// 3. TAHAP PENCAPAIAN (20 Markah) - Rujuk Gambar 2
export const ACHIEVEMENT_RANKS = [
  { id: 'johan', label: 'Johan' },
  { id: 'naib', label: 'Naib Johan' },
  { id: 'ketiga', label: 'Ketiga' },
  { id: 'keempat', label: 'Keempat' },
  { id: 'kelima', label: 'Kelima' }
];

export const ACHIEVEMENT_MATRIX: Record<string, Record<string, number>> = {
  'Antarabangsa': { johan: 20, naib: 19, ketiga: 18, keempat: 17, kelima: 16 },
  'Kebangsaan': { johan: 17, naib: 16, ketiga: 15, keempat: 14, kelima: 13 },
  'Negeri': { johan: 14, naib: 13, ketiga: 12, keempat: 11, kelima: 10 },
  'Zon/Daerah': { johan: 11, naib: 10, ketiga: 9, keempat: 8, kelima: 7 },
  'Sekolah': { johan: 8, naib: 7, ketiga: 6, keempat: 5, kelima: 4 }
};

// 4. KOMITMEN (10 Markah) *Pilih 4 Sahaja - Rujuk Gambar 2
export interface CommitmentOption {
  id: string;
  label: string;
  marks: number;
}

export const COMMITMENT_OPTIONS: CommitmentOption[] = [
  { id: 'c1', label: 'Menunjukkan Kepimpinan', marks: 3 },
  { id: 'c2', label: 'Mengurus Aktiviti', marks: 3 },
  { id: 'c3', label: 'Membantu Guru atau Rakan', marks: 2 },
  { id: 'c4', label: 'Menyedia Peralatan', marks: 2 },
  { id: 'c5', label: 'Mengemas Peralatan', marks: 2 },
  { id: 'c6', label: 'Membersih kawasan', marks: 2 },
  { id: 'c7', label: 'Mana-mana Nilai Murni Yang Boleh Diperhatikan', marks: 2 },
  { id: 'c8', label: 'Menepati Waktu', marks: 2 },
  { id: 'c9', label: 'Menunjukkan Minat', marks: 2 },
  { id: 'c10', label: 'Menunjukkan Kesungguhan', marks: 2 },
  { id: 'c11', label: 'Mengikut Arahan', marks: 2 },
  { id: 'c12', label: 'Mencuba', marks: 2 },
  { id: 'c13', label: 'Memberi Kerjasama', marks: 2 }
];

// 5. KHIDMAT SUMBANGAN (10 Markah) - Rujuk Gambar 2
export const SERVICE_OPTIONS = [
  { 
    id: 'teknikal', 
    label: 'TEKNIKAL (10 Markah)', 
    desc: 'Melibatkan Kemahiran Khusus - Referi/Pengadil, Jurulatih Pasukan Aspek Teknikal.',
    marks: 10 
  },
  { 
    id: 'persembahan', 
    label: 'PERSEMBAHAN (10 Markah)', 
    desc: 'Murid Yang Didaftarkan Sebagai Atlet Atau Peserta Kejohanan / Pertandingan.',
    marks: 10 
  },
  { 
    id: 'pengurusan', 
    label: 'PENGURUSAN (8 Markah)', 
    desc: 'Penglibatan Murid Yang Terlibat Dalam Aktiviti Seperti Persembahan Selingan.',
    marks: 8 
  },
  { 
    id: 'sokongan', 
    label: 'SOKONGAN (5 Markah)', 
    desc: 'Membantu Dari Segi Menjayakan Aktiviti Kelab Sukan & Sukan Sekolah (Perbarisan, Kumpulan Sorak/Penyokong, Hias Khemah).',
    marks: 5 
  },
  { 
    id: 'tiada', 
    label: 'Tiada Sumbangan (0 Markah)', 
    desc: 'Tiada khidmat sumbangan khusus direkodkan.',
    marks: 0 
  }
];

// 6. KEHADIRAN (40 Markah) - Rujuk Gambar 2 (12 Sesi, 1 = 3.33)
export const ATTENDANCE_POINTS_TABLE: Record<number, number> = {
  0: 0,
  1: 3.33,
  2: 6.66,
  3: 9.99,
  4: 13.32,
  5: 16.65,
  6: 19.98,
  7: 23.31,
  8: 26.64,
  9: 29.97,
  10: 33.30,
  11: 36.63,
  12: 40.00
};

// ==========================================
// BORANG EKSTRA KURIKULUM (Gambar 3)
// ==========================================

// Ekstra 1: Perkhidmatan (10m)
export const EKSTRA_PERKHIDMATAN_OPTIONS = [
  { id: 'p_km', label: 'Ketua Murid (10m)', marks: 10 },
  { id: 'p_tkm', label: 'Timbalan / Penolong Ketua Murid (8m)', marks: 8 },
  { id: 'p_pu', label: 'Pengurusan Utama Pembantu Sekolah (Pegawas / Ketua Asrama / Ketua PRS / Pengerusi BPS) (7m)', marks: 7 },
  { id: 'p_pka', label: 'Pen. Ketua Asrama / Pengawas PSS / Lembaga Pengarah Koperasi (6m)', marks: 6 },
  { id: 'p_ajk_u', label: 'AJK Utama Badan Perkhidmatan / Bendahari / Setiausaha / Biro Asrama / PRS / Sijil SLAD / PROSTAR (5m)', marks: 5 },
  { id: 'p_ajk_s', label: 'AJK Perkhidmatan & Sokongan / AJK Kecil Biro / Ketua Dorm / Ketua Kelas / Ketua Tingkatan (3m)', marks: 3 },
  { id: 'p_pk', label: 'Penolong Ketua Kelas / Penolong Ketua Bilik (2m)', marks: 2 },
  { id: 'p_tiada', label: 'Tiada Perkhidmatan (0m)', marks: 0 }
];

// Ekstra 2: Anugerah Khas (10m)
export const EKSTRA_ANUGERAH_OPTIONS = [
  { id: 'a_arp_e', label: 'Anugerah Remaja Perdana (ARP) - Penerima / Emas (10m)', marks: 10 },
  { id: 'a_ht', label: 'Pingat Hang Tuah Kebangsaan / Tunas Jaya Kebangsaan - Penerima (10m)', marks: 10 },
  { id: 'a_raja', label: 'Anugerah Pengakap Raja / Pandu Puteri Raja - Penerima (10m)', marks: 10 },
  { id: 'a_sukan_keb', label: 'Anugerah Khas Sukan / Setara - Kebangsaan (10m)', marks: 10 },
  { id: 'a_arp_p', label: 'Anugerah Remaja Perdana (ARP) - Perak (7m)', marks: 7 },
  { id: 'a_sukan_neg', label: 'Anugerah Khas Sukan / Setara - Negeri (7m)', marks: 7 },
  { id: 'a_arp_g', label: 'Anugerah Remaja Perdana (ARP) - Gangsa (5m)', marks: 5 },
  { id: 'a_sukan_dae', label: 'Anugerah Khas Sukan / Setara - Daerah (5m)', marks: 5 },
  { id: 'a_luar_iktiraf', label: 'Penyertaan Kokurikulum Luar/Dalam Negara (Dengan Pengiktirafan KPM/JPN) (5m)', marks: 5 },
  { id: 'a_sukan_sek', label: 'Anugerah Khas Sukan / Setara - Sekolah (2m)', marks: 2 },
  { id: 'a_luar_tanpa', label: 'Penyertaan Kokurikulum Luar/Dalam Negara (Tanpa Pengiktirafan KPM/JPN) (2m)', marks: 2 },
  { id: 'a_tiada', label: 'Tiada Anugerah Khas (0m)', marks: 0 }
];

// Ekstra 3: Khidmat Masyarakat (10m)
export const EKSTRA_KHIDMAT_MASYARAKAT_SCALE = [
  { id: 'km_0', count: 0, label: 'Tiada penyertaan (0 markah)', marks: 0 },
  { id: 'km_1', count: 1, label: '1 aktiviti (2 markah)', marks: 2 },
  { id: 'km_2', count: 2, label: '2 aktiviti (4 markah)', marks: 4 },
  { id: 'km_3', count: 3, label: '3 aktiviti (6 markah)', marks: 6 },
  { id: 'km_4', count: 4, label: '4 aktiviti (8 markah)', marks: 8 },
  { id: 'km_5', count: 5, label: '5 aktiviti ke atas (10 markah)', marks: 10 }
];

// Alias for backwards compatibility
export const EKSTRA_KHIDMAT_SCALE = EKSTRA_KHIDMAT_MASYARAKAT_SCALE;

export const EKSTRA_KHIDMAT_MASYARAKAT_ACTIVITIES = [
  'Aktiviti kejiranan atau komuniti',
  'Aktiviti alam sekitar',
  'Aktiviti bencana alam',
  'Aktiviti khidmat jabatan atau agensi',
  'Aktiviti kebudayaan atau kesenian atau integrasi',
  'Aktiviti kerohanian',
  'Aktiviti insaniah',
  'Lain-lain aktiviti'
];

// Alias for backwards compatibility
export const EKSTRA_KHIDMAT_ACTIVITIES = EKSTRA_KHIDMAT_MASYARAKAT_ACTIVITIES;

// Ekstra 4: Program NILAM (10m)
export const EKSTRA_NILAM_OPTIONS = [
  { id: 'nilam_keb_t', label: 'Kebangsaan - Tokoh NILAM (10m)', marks: 10 },
  { id: 'nilam_keb_e', label: 'Kebangsaan - Emas (9m)', marks: 9 },
  { id: 'nilam_neg_t', label: 'Negeri - Tokoh NILAM (9m)', marks: 9 },
  { id: 'nilam_keb_p', label: 'Kebangsaan - Perak (8m)', marks: 8 },
  { id: 'nilam_neg_e', label: 'Negeri - Emas (8m)', marks: 8 },
  { id: 'nilam_dae_t', label: 'Daerah - Tokoh NILAM (8m)', marks: 8 },
  { id: 'nilam_keb_g', label: 'Kebangsaan - Gangsa (7m)', marks: 7 },
  { id: 'nilam_neg_p', label: 'Negeri - Perak (7m)', marks: 7 },
  { id: 'nilam_dae_e', label: 'Daerah - Emas (7m)', marks: 7 },
  { id: 'nilam_sek_t', label: 'Sekolah - Tahap NILAM (7m)', marks: 7 },
  { id: 'nilam_neg_g', label: 'Negeri - Gangsa (6m)', marks: 6 },
  { id: 'nilam_dae_p', label: 'Daerah - Perak (6m)', marks: 6 },
  { id: 'nilam_sek_e', label: 'Sekolah - Emas (6m)', marks: 6 },
  { id: 'nilam_dae_g', label: 'Daerah - Gangsa (5m)', marks: 5 },
  { id: 'nilam_sek_p', label: 'Sekolah - Perak (5m)', marks: 5 },
  { id: 'nilam_sek_g', label: 'Sekolah - Gangsa (4m)', marks: 4 },
  { id: 'nilam_tiada', label: 'Tiada Rekod NILAM (0m)', marks: 0 }
];

// Ekstra 5: Program Khas / TIMSS / PISA / Lain-lain (10m)
export const EKSTRA_PROGRAM_KHAS_OPTIONS = [
  { id: 'prog_antarabangsa', label: 'Program Khas Antarabangsa / PISA / TIMSS (10m)', marks: 10 },
  { id: 'prog_kebangsaan', label: 'Program Khas Peringkat Kebangsaan (8m)', marks: 8 },
  { id: 'prog_negeri', label: 'Program Khas Peringkat Negeri (6m)', marks: 6 },
  { id: 'prog_daerah', label: 'Program Khas Peringkat Daerah (4m)', marks: 4 },
  { id: 'prog_tiada', label: 'Tiada Program Khas (0m)', marks: 0 }
];

// Unit Assessment Calculation Function
export interface UnitAssessmentParams {
  unitType: PajskUnitType;
  unitTitle: string;
  unitName?: string;
  attendanceSessions?: number;
  positionMarks?: number;
  positionName?: string;
  participationLevel?: string;
  participationType?: string;
  achievementLevel?: string;
  achievementRank?: string;
  commitmentSelectedIds?: string[];
  serviceOptionId?: string;
}

export function calculateUnitAssessment(params: UnitAssessmentParams): PajskUnitAssessment {
  // 1. Kehadiran (40m)
  const sessions = Math.max(0, Math.min(12, params.attendanceSessions ?? 12));
  const attendanceScore = ATTENDANCE_POINTS_TABLE[sessions] ?? Number(((sessions / 12) * 40).toFixed(2));

  // 2. Jawatan (10m)
  const positionScore = Math.max(0, Math.min(10, params.positionMarks ?? 10));
  const positionName = params.positionName ?? 'Pengerusi';

  // 3. Penyertaan (20m)
  let participationLevel = 0;
  const partLvl = params.participationLevel ?? 'Negeri';
  const partType = params.participationType ?? 'p1';
  if (PARTICIPATION_MATRIX[partLvl] && PARTICIPATION_MATRIX[partLvl][partType as 'p1' | 'p2' | 'p3'] !== undefined) {
    participationLevel = PARTICIPATION_MATRIX[partLvl][partType as 'p1' | 'p2' | 'p3'];
  }

  // 4. Pencapaian (20m)
  let achievementLevel = 0;
  const achLvl = params.achievementLevel ?? 'Negeri';
  const achRnk = params.achievementRank ?? 'ketiga';
  if (ACHIEVEMENT_MATRIX[achLvl] && ACHIEVEMENT_MATRIX[achLvl][achRnk] !== undefined) {
    achievementLevel = ACHIEVEMENT_MATRIX[achLvl][achRnk];
  }

  // 5. Komitmen (10m - Maks 4 pilihan)
  const selectedCommitment = params.commitmentSelectedIds ?? ['c1', 'c2', 'c8', 'c10'];
  const validCommitment = selectedCommitment.slice(0, 4);
  let commitmentScore = 0;
  validCommitment.forEach(id => {
    const opt = COMMITMENT_OPTIONS.find(c => c.id === id);
    if (opt) commitmentScore += opt.marks;
  });
  commitmentScore = Math.min(10, commitmentScore);

  // 6. Khidmat Sumbangan Borang (10m)
  let serviceScore = 0;
  const srvOpt = SERVICE_OPTIONS.find(s => s.id === (params.serviceOptionId ?? 'pengurusan'));
  if (srvOpt) serviceScore = srvOpt.marks;

  // Borang Total (110)
  const rawBorangTotal = Number((attendanceScore + positionScore + participationLevel + achievementLevel + commitmentScore + serviceScore).toFixed(2));
  
  // Borang to 100
  const borangScore100 = Number(((rawBorangTotal / 110) * 100).toFixed(2));

  return {
    unitType: params.unitType,
    unitTitle: params.unitTitle,
    unitName: params.unitName,
    attendanceSessions: sessions,
    attendanceScore,
    positionScore,
    positionName,
    participationLevel,
    participationLevelName: partLvl,
    participationTypeName: PARTICIPATION_TYPES.find(p => p.id === partType)?.label || partType,
    achievementLevel,
    achievementLevelName: achLvl,
    achievementRankName: ACHIEVEMENT_RANKS.find(r => r.id === achRnk)?.label || achRnk,
    commitmentScore,
    commitmentSelectedIds: validCommitment,
    serviceScore,
    serviceName: srvOpt?.label || 'Tiada',
    rawBorangTotal,
    borangScore100
  };
}

export interface CalculatePajskParams {
  // Option 1: Provide full 3 units
  units?: {
    uniform?: Partial<UnitAssessmentParams>;
    sports?: Partial<UnitAssessmentParams>;
    club?: Partial<UnitAssessmentParams>;
  };

  // Option 2: Active or default unit parameters (for backward compatibility)
  attendanceSessions?: number;
  positionMarks?: number;
  positionName?: string;
  participationLevel?: string;
  participationType?: string;
  achievementLevel?: string;
  achievementRank?: string;
  commitmentSelectedIds?: string[];
  serviceOptionId?: string;
  
  // Ekstra Kurikulum
  ekstraPerkhidmatanMarks?: number;
  ekstraPerkhidmatanName?: string;
  ekstraAnugerahMarks?: number;
  ekstraAnugerahName?: string;
  ekstraKhidmatMasyarakatMarks?: number;
  ekstraKhidmatMasyarakatName?: string;
  ekstraKhidmatSelectedActivities?: string[];
  ekstraKhidmatMarks?: number; // alias
  ekstraKhidmatName?: string; // alias
  ekstraNilamMarks?: number;
  ekstraNilamName?: string;
  ekstraProgramKhasMarks?: number;
  ekstraProgramKhasName?: string;
}

// Full PAJSK Calculation Function with 3 Units & Ekstra Kurikulum
export function calculateFullPajskScore(params: CalculatePajskParams): PajskBreakdown {
  // 1. Calculate the 3 units: (a) Uniform, (b) Sports, (c) Club
  const uniformAssessment = calculateUnitAssessment({
    unitType: 'uniform',
    unitTitle: 'Unit Beruniform',
    unitName: params.units?.uniform?.unitName || 'Pengakap Kanak-Kanak',
    attendanceSessions: params.units?.uniform?.attendanceSessions ?? params.attendanceSessions ?? 12,
    positionMarks: params.units?.uniform?.positionMarks ?? params.positionMarks ?? 10,
    positionName: params.units?.uniform?.positionName ?? params.positionName ?? 'Pengerusi',
    participationLevel: params.units?.uniform?.participationLevel ?? params.participationLevel ?? 'Negeri',
    participationType: params.units?.uniform?.participationType ?? params.participationType ?? 'p1',
    achievementLevel: params.units?.uniform?.achievementLevel ?? params.achievementLevel ?? 'Negeri',
    achievementRank: params.units?.uniform?.achievementRank ?? params.achievementRank ?? 'ketiga',
    commitmentSelectedIds: params.units?.uniform?.commitmentSelectedIds ?? params.commitmentSelectedIds ?? ['c1', 'c2', 'c8', 'c10'],
    serviceOptionId: params.units?.uniform?.serviceOptionId ?? params.serviceOptionId ?? 'pengurusan'
  });

  const sportsAssessment = calculateUnitAssessment({
    unitType: 'sports',
    unitTitle: 'Sukan dan Permainan',
    unitName: params.units?.sports?.unitName || 'Bola Sepak / Sukan',
    attendanceSessions: params.units?.sports?.attendanceSessions ?? (params.attendanceSessions !== undefined ? Math.max(0, params.attendanceSessions - 1) : 11),
    positionMarks: params.units?.sports?.positionMarks ?? 8,
    positionName: params.units?.sports?.positionName ?? 'Naib Pengerusi',
    participationLevel: params.units?.sports?.participationLevel ?? 'Zon/Daerah',
    participationType: params.units?.sports?.participationType ?? 'p1',
    achievementLevel: params.units?.sports?.achievementLevel ?? 'Zon/Daerah',
    achievementRank: params.units?.sports?.achievementRank ?? 'naib',
    commitmentSelectedIds: params.units?.sports?.commitmentSelectedIds ?? ['c1', 'c3', 'c8', 'c9'],
    serviceOptionId: params.units?.sports?.serviceOptionId ?? 'persembahan'
  });

  const clubAssessment = calculateUnitAssessment({
    unitType: 'club',
    unitTitle: 'Kelab dan Persatuan',
    unitName: params.units?.club?.unitName || 'Kelab STEM & Robotik',
    attendanceSessions: params.units?.club?.attendanceSessions ?? (params.attendanceSessions !== undefined ? Math.max(0, params.attendanceSessions - 2) : 10),
    positionMarks: params.units?.club?.positionMarks ?? 6,
    positionName: params.units?.club?.positionName ?? 'Setiausaha',
    participationLevel: params.units?.club?.participationLevel ?? 'Sekolah',
    participationType: params.units?.club?.participationType ?? 'p2',
    achievementLevel: params.units?.club?.achievementLevel ?? 'Sekolah',
    achievementRank: params.units?.club?.achievementRank ?? 'ketiga',
    commitmentSelectedIds: params.units?.club?.commitmentSelectedIds ?? ['c1', 'c2', 'c11', 'c13'],
    serviceOptionId: params.units?.club?.serviceOptionId ?? 'sokongan'
  });

  // 2. Evaluasi 3 Unit: Ambil 2 Markah Terbaik
  const allUnits = [uniformAssessment, sportsAssessment, clubAssessment];
  // Susun mengikut markah borang tertinggi (/100%)
  const sortedUnits = [...allUnits].sort((a, b) => b.borangScore100 - a.borangScore100);
  const bestUnits = [sortedUnits[0], sortedUnits[1]];
  const droppedUnit = sortedUnits[2];

  // 3. Purata 2 Unit Terbaik (/100%)
  const bestUnitsAverage100 = Number(((bestUnits[0].borangScore100 + bestUnits[1].borangScore100) / 2).toFixed(2));

  // 4. Ekstra Kurikulum (Ambil 1 yang terbaik, maks 10m)
  const ekstraPerkhidmatan = params.ekstraPerkhidmatanMarks ?? 5;
  const ekstraAnugerahKhas = params.ekstraAnugerahMarks ?? 5;
  const ekstraKhidmatMasyarakat = params.ekstraKhidmatMasyarakatMarks ?? params.ekstraKhidmatMarks ?? 6;
  const ekstraKhidmatSumbangan = ekstraKhidmatMasyarakat;
  const ekstraNilam = params.ekstraNilamMarks ?? 6;
  const ekstraProgramKhas = params.ekstraProgramKhasMarks ?? 0;

  const ekstraBestScore = Math.min(10, Math.max(
    ekstraPerkhidmatan,
    ekstraAnugerahKhas,
    ekstraKhidmatMasyarakat,
    ekstraNilam,
    ekstraProgramKhas
  ));

  // 5. Skor Sebenar PAJSK = Purata 2 Unit Terbaik (/100%) + Bonus Ekstra Kurikulum (Maks 10m)
  const finalScore100 = Number(Math.min(100, bestUnitsAverage100 + ekstraBestScore).toFixed(2));

  // 6. Penggredan Rasmi KPM
  let grade = 'E';
  let gradeLabel = 'Pencapaian Asas';
  let gradeColor = 'text-rose-700 bg-rose-50 border-rose-300';

  if (finalScore100 >= 80) {
    grade = 'A';
    gradeLabel = 'Cemerlang';
    gradeColor = 'text-emerald-700 bg-emerald-50 border-emerald-300';
  } else if (finalScore100 >= 60) {
    grade = 'B';
    gradeLabel = 'Kepujian';
    gradeColor = 'text-indigo-700 bg-indigo-50 border-indigo-300';
  } else if (finalScore100 >= 40) {
    grade = 'C';
    gradeLabel = 'Memuaskan';
    gradeColor = 'text-amber-700 bg-amber-50 border-amber-300';
  } else if (finalScore100 >= 20) {
    grade = 'D';
    gradeLabel = 'Kurang Memuaskan';
    gradeColor = 'text-orange-700 bg-orange-50 border-orange-300';
  }

  // Active / Primary unit for backward compatibility (using top unit or uniform)
  const primaryUnit = uniformAssessment;

  return {
    attendanceSessions: primaryUnit.attendanceSessions,
    attendanceScore: primaryUnit.attendanceScore,
    positionScore: primaryUnit.positionScore,
    positionName: primaryUnit.positionName,
    participationLevel: primaryUnit.participationLevel,
    participationLevelName: primaryUnit.participationLevelName,
    participationTypeName: primaryUnit.participationTypeName,
    achievementLevel: primaryUnit.achievementLevel,
    achievementLevelName: primaryUnit.achievementLevelName,
    achievementRankName: primaryUnit.achievementRankName,
    commitmentScore: primaryUnit.commitmentScore,
    commitmentSelectedIds: primaryUnit.commitmentSelectedIds,
    serviceScore: primaryUnit.serviceScore,
    serviceName: primaryUnit.serviceName,
    rawBorangTotal: primaryUnit.rawBorangTotal,
    borangScore100: primaryUnit.borangScore100,

    // 3 Units Evaluation
    units: {
      uniform: uniformAssessment,
      sports: sportsAssessment,
      club: clubAssessment
    },
    bestUnits,
    droppedUnit,
    bestUnitsAverage100,

    // Ekstra Kurikulum
    ekstraPerkhidmatan,
    ekstraPerkhidmatanName: params.ekstraPerkhidmatanName || '',
    ekstraAnugerahKhas,
    ekstraAnugerahKhasName: params.ekstraAnugerahName || '',
    ekstraKhidmatMasyarakat,
    ekstraKhidmatMasyarakatName: params.ekstraKhidmatMasyarakatName || params.ekstraKhidmatName || '',
    ekstraKhidmatSelectedActivities: params.ekstraKhidmatSelectedActivities || [],
    ekstraKhidmatSumbangan,
    ekstraKhidmatSumbanganName: params.ekstraKhidmatMasyarakatName || params.ekstraKhidmatName || '',
    ekstraNilam,
    ekstraNilamName: params.ekstraNilamName || '',
    ekstraProgramKhas,
    ekstraProgramKhasName: params.ekstraProgramKhasName || '',
    ekstraBestScore,

    // Final PAJSK Score
    finalScore100,
    grade,
    gradeLabel,
    gradeColor
  };
}
