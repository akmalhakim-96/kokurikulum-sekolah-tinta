export type SchoolLevel = 'Rendah' | 'Menengah' | 'ALL';

export type CoCuCategory = 'Unit Beruniform' | 'Sukan & Permainan' | 'Kelab & Persatuan' | 'Umum/Munasabah';

export type RoleType = 
  | 'Pengerusi' 
  | 'Naib Pengerusi' 
  | 'Setiausaha' 
  | 'Bendahari' 
  | 'AJK' 
  | 'Kapten' 
  | 'Penolong Kapten' 
  | 'Ahli Aktif' 
  | 'Ahli Biasa';

export type AttendanceStatus = 'HADIR' | 'TIDAK_HADIR' | 'BERSEBAB';

export interface Student {
  id: string;
  name: string;
  icNumber?: string;
  studentId?: string;
  gender?: 'Lelaki' | 'Perempuan';
  level: 'Rendah' | 'Menengah';
  class: string;
  uniform: string;
  uniformRole: string;
  sports: string;
  sportsRole: string;
  club: string;
  clubRole: string;
  attendance: Record<string, AttendanceStatus>; // scheduleId -> status
  attendanceNotes?: Record<string, string>; // scheduleId -> reason note
  pajsk?: {
    uniformScore?: number;
    sportsScore?: number;
    clubScore?: number;
    overallGrade?: string;
  };
}

export interface Teacher {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  level: 'Rendah' | 'Menengah' | 'Semua';
  role: string; // e.g. Penyelaras Kokurikulum, Penolong Penyelaras, Guru Penasihat
  uniform?: string;
  sports?: string;
  club?: string;
  category?: CoCuCategory | 'ALL';
  assignedUnits?: string[];
}

export interface UnitVenueAllocation {
  unitName: string;
  category: CoCuCategory;
  venue: string;
  teacherInCharge?: string;
  notes?: string;
  details?: string;
}

export interface ScheduleItem {
  id: string;
  title: string;
  category: CoCuCategory;
  target: SchoolLevel;
  date: string; // YYYY-MM-DD
  time: string;
  venue: string;
  notes?: string;
  sessionNumber?: number;
  weekNumber?: number;
  timeRendah?: string; // e.g. "2:30 petang - 3:30 petang"
  timeMenengah?: string; // e.g. "2:30 petang - 4:00 petang"
  unit?: string;
  unitAllocations?: UnitVenueAllocation[];
}

export type TabType = 
  | 'dashboard' 
  | 'schedule' 
  | 'duty_living_skills' 
  | 'attendance' 
  | 'committee' 
  | 'achievements' 
  | 'pajsk' 
  | 'students' 
  | 'teachers' 
  | 'admin' 
  | 'settings';

export interface ActivityReport {
  id: string;
  scheduleId?: string;
  unitName: string;
  category: CoCuCategory;
  level: SchoolLevel;
  date: string;
  time?: string;
  venue?: string;
  teacherInCharge: string;
  attendeeCount: number;
  totalStudents: number;
  summary: string;
  highlights?: string;
  nextPlan?: string;
  createdAt: string;
}

export interface VenueGuide {
  id: string;
  venueName: string;
  levelFloor: string;
  unitsAssigned: string[];
  capacity: string;
  equipment: string;
}

export type AdminRole = 'none' | 'admin' | 'master_admin';

export interface SchoolBranding {
  schoolName: string;
  badgeText: string;
  subtitle: string;
  logoUrl?: string;
  bannerImageUrl?: string;   // Gambar Latar / Kampus Banner Hero Atas
  categoryBadge?: string;    // e.g. "SISTEM KOKURIKULUM"
  tagline?: string;          // e.g. "Aktiviti Hari Ini, Pemimpin Masa Depan —"
  motto?: string;            // e.g. "Kokurikulum Membina Karakter, Melahirkan Generasi Hebat"
  // Widget Carian Pantas & Info Penggal
  quickSearchPlaceholder?: string; // e.g. "Cari aktiviti, unit, guru atau laporan..."
  quickWidgetTitle?: string;       // e.g. "PENGGAL 3 (AKTIF)"
  quickWidgetUnit?: string;        // e.g. "Kelab & Persatuan"
  quickWidgetStatus?: string;      // e.g. "Sedang Berlangsung"
  // Mesej / Hebahan Terkini dari Pentadbir kepada Guru
  adminAnnouncement?: string;      // e.g. "Peringatan Pentadbir: Sila pastikan kehadiran murid..."
  adminAnnouncementDate?: string;  // e.g. "24 September 2026"
}

export interface CoCuMasterUnits {
  uniforms: string[];
  sports: string[];
  clubs: string[];
}

export type EventLevel = 
  | 'Antarabangsa' 
  | 'Kebangsaan' 
  | 'Negeri' 
  | 'Daerah / Zon' 
  | 'Sekolah';

export type AchievementPlace = 
  | 'Tempat Pertama' 
  | 'Tempat Kedua' 
  | 'Tempat Ketiga' 
  | 'Tempat Keempat' 
  | 'Tempat Kelima' 
  | 'Penyertaan Sahaja';

export type ParticipationType = 
  | 'Penglibatan 1' 
  | 'Penglibatan 2' 
  | 'Penglibatan 3';

export interface StudentAchievementRecord {
  id: string;
  studentId: string; // references Student.id
  studentName?: string;
  studentClass?: string;
  studentLevel?: SchoolLevel;
  activityName: string; // nama aktiviti, e.g. MSSD Olahraga
  participationLevel: EventLevel; // Peringkat Penglibatan
  participationType?: ParticipationType | string; // Jenis Penglibatan: Bersemuka / Dalam Talian
  achievement: AchievementPlace; // Tempat Pertama - Kelima / Penyertaan
  achievementLevel: EventLevel; // Peringkat Pencapaian
  category?: CoCuCategory;
  date?: string;
  year?: string;
  notes?: string;
  recordedBy?: string;
  createdAt?: string;
}

export type CloudSyncStatus = 'connected' | 'syncing' | 'offline' | 'error';
 
// Duty Living Skills Session Model
export interface DutyLivingSkillClassAssignment {
  kelas: string; // e.g. "1 Explorer", "1 Reader", "2 Maker", "2 Discoverer"
  gurus: string[]; // e.g. ["TC SARAH", "TC IMAN"]
}

export interface DutyLivingSkillSession {
  id: string;
  tarikh: string; // e.g. "23/1/2025" or "30/1/2026"
  masa: string; // e.g. "2.20 - 3.30 pm"
  aktiviti: string; // e.g. "I CAN TAKE CARE OF MYSELF"
  objektif: string[]; // array of bulleted objectives
  bahan?: string; // e.g. "- worksheet (disediakan oleh guru)"
  guruPengganti?: string[]; // e.g. ["Rassul", "Syahmi"]
  classAssignments: DutyLivingSkillClassAssignment[];
}

// Google Sheets & Drive Live Cloud Sync Configuration
export interface GoogleSheetsConfig {
  clubsUrl?: string; // Kelab & Persatuan (cth: fail mengandungi tab KELAB MEDIA, USAHAWAN MUDA dsb.)
  uniformUrl?: string; // Badan Beruniform / Kokurikulum
  sportsUrl?: string; // Sukan & Permainan
  teachersUrl?: string; // Senarai Nama Guru Penasihat (ID, Nama, Kelab, Koko, Sukan, Jawatan)
  scheduleUrl?: string; // Jadual dan Tempat Perjumpaan
  dutyLivingSkillUrl?: string; // Duty Living Skill (Tarikh, Masa, Kelas, Guru, Aktiviti, Objektif, Bahan)
  autoSyncOnLoad?: boolean;
  autoSyncEvery24Hours?: boolean; // Update sync automatik setiap 24 jam
  syncIntervalHours?: number; // Cth: 24 jam
  lastSyncedAt?: string;
  lastSyncedTimestamp?: number;
}

export interface GoogleSheetsSyncResult {
  success: boolean;
  message: string;
  category: string;
  count?: number;
  timestamp: string;
}

// Legacy / Alternate model for DutyLivingSkillItem
export interface DutyLivingSkillItem {
  id: string;
  date: string;
  time: string;
  className: string;
  teachers: string;
  activity: string;
  objectives: string;
  materials: string;
  substituteTeacher?: string;
}

export interface GoogleSheetsSyncConfig extends GoogleSheetsConfig {
  uniformsUrl?: string;
  livingSkillsUrl?: string;
  schedulesUrl?: string;
}

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  category: 'admin_announcement' | 'system' | 'sync' | 'schedule';
  isRead: boolean;
  priority?: 'high' | 'normal';
}

