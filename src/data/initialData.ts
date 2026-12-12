import { 
  Student, 
  Teacher, 
  ScheduleItem, 
  ActivityReport, 
  VenueGuide, 
  UnitVenueAllocation, 
  CoCuMasterUnits,
  DutyLivingSkillSession,
  GoogleSheetsConfig
} from '../types';

// Senarai rasmi unit kokurikulum bagi pilihan dropdown pendaftaran guru & murid (dikawal oleh Admin/Master Admin)
export const DEFAULT_COCU_MASTER_UNITS: CoCuMasterUnits = {
  uniforms: [],
  sports: [],
  clubs: []
};

// Senarai rasmi unit kokurikulum dan lokasi perjumpaan di Sekolah Tinta
export const DEFAULT_TINTA_UNIT_VENUES: UnitVenueAllocation[] = [
  // Kelab & Persatuan
  { unitName: 'Kelab Media, Fotografi & Penyiaran', category: 'Kelab & Persatuan', venue: 'Bilik Kelas 3 Inspire (Tingkat 1)', notes: 'Studio rakaman, buletin & suntingan video' },
  { unitName: 'Kelab Bahasa & Pengucapan Awam', category: 'Kelab & Persatuan', venue: 'Bilik Kelas 3 Scientist (Tingkat 1)', notes: 'Pidato, debat Bahasa Melayu & English public speaking' },
  { unitName: 'Kelab Usahawan Muda & Kewangan', category: 'Kelab & Persatuan', venue: 'Bilik Kelas 3 Engineer (Tingkat 1)', notes: 'Projek jualan keusahawanan & pembentangan pitch' },
  { unitName: 'Rekacipta & Inovasi (Makers)', category: 'Kelab & Persatuan', venue: 'Makers Lab Sekolah Tinta (Tingkat 2)', notes: 'Prototaip reka cipta & kit inovasi STEM' },
  { unitName: 'Kelab Robotik & Koding', category: 'Kelab & Persatuan', venue: 'Makmal Komputer (Tingkat 2)', notes: 'Pengaturcaraan mikropengawal & kit Arduino' },
  { unitName: 'Kelab Catur & Permainan Minda', category: 'Kelab & Persatuan', venue: 'Bilik Kelas 4 Leader (Tingkat 2)', notes: 'Latihan catur pantas & analisis strategi pembukaan' },
  { unitName: 'Kelab Seni Kreatif & Kebudayaan', category: 'Kelab & Persatuan', venue: 'Studio Seni & Muzik (Tingkat 3)', notes: 'Seni visual, kaligrafi & apresiasi seni' },
  
  // Unit Beruniform
  { unitName: 'Pengakap Kanak-Kanak & Remaja', category: 'Unit Beruniform', venue: 'Dewan Utama (Main Hall - Zon A)', notes: 'Kawad asas & ikatan simpulan tali' },
  { unitName: 'Bulan Sabit Merah Malaysia (BSMM)', category: 'Unit Beruniform', venue: 'Foyer Level 3 (Blok B)', notes: 'Pertolongan cemas, anduh & balutan kecemasan' },
  { unitName: 'Kadet Remaja Sekolah (KRS)', category: 'Unit Beruniform', venue: 'Dataran Perhimpunan Sekolah', notes: 'Latihan kawad formasi dan disiplin ketenteraan' },
  { unitName: 'Tunas Kadet Remaja Sekolah (TKRS)', category: 'Unit Beruniform', venue: 'Dataran Perhimpunan (Zon B)', notes: 'Asas kawad kaki murid tahap satu & dua' },
  
  // Sukan & Permainan
  { unitName: 'Kelab Pickleball Tinta', category: 'Sukan & Permainan', venue: 'Gelanggang Terbuka Sekolah (Court 1 & 2)', notes: 'Latihan dink, smash & perlawanan mini' },
  { unitName: 'Kelab Ping Pong', category: 'Sukan & Permainan', venue: 'Foyer Level 4 (Zon Sukan Meja)', notes: 'Latihan servis putaran & teknik blocking' },
  { unitName: 'Kelab Badminton', category: 'Sukan & Permainan', venue: 'Dewan Utama (Gelanggang 1 & 2)', notes: 'Latihan footwork, rally & drop shot' },
  { unitName: 'Kelab Memanah Tradisional & Sukan', category: 'Sukan & Permainan', venue: 'Kawasan Hijau (Green Area / Lapang Sasar)', notes: 'Teknik bidikan sasaran & keselamatan memanah' }
];

// Senarai guru permulaan (Dikosongkan - tiada data dummy)
export const initialTeachers: Teacher[] = [];

// Senarai murid contoh Sekolah Tinta (Dikosongkan - tiada data dummy)
export const DEFAULT_SAMPLE_STUDENTS: Student[] = [];

export const initialStudents: Student[] = [];

// Senarai takwim dan jadual aktiviti mingguan (Dikosongkan - menunggu input atau import takwim oleh Admin)
export const initialSchedules: ScheduleItem[] = [];

export const initialReports: ActivityReport[] = [];

export const venueGuides: VenueGuide[] = [
  {
    id: 'ven-1',
    venueName: 'Dewan Utama (Main Hall)',
    levelFloor: 'Tingkat Bawah / Ground Level',
    unitsAssigned: ['Pengakap Kanak-Kanak', 'Kelab Pickleball', 'Perhimpunan Umum Kokurikulum'],
    capacity: '200 Murid',
    equipment: 'Sistem Audio, Projektor, Gelanggang Pickleball, Kipas Gergasi'
  },
  {
    id: 'ven-2',
    venueName: 'Makers Lab Sekolah Tinta',
    levelFloor: 'Tingkat 2',
    unitsAssigned: ['Rekacipta & Inovasi (Makers)', 'Bulan Sabit Merah (BSMM) - Teori'],
    capacity: '40 Murid',
    equipment: 'Peralatan Robotik, Meja Kerja Inovasi, Kit Pertolongan Cemas'
  },
  {
    id: 'ven-3',
    venueName: 'Foyer Level 3 & Level 4',
    levelFloor: 'Tingkat 3 & 4',
    unitsAssigned: ['Kelab Ping Pong', 'Latihan Kawad Kaki Alternatif'],
    capacity: '60 Murid',
    equipment: 'Meja Ping Pong ITTF, Penghadang Bola'
  },
  {
    id: 'ven-4',
    venueName: 'Bilik Kelas 3 Inspirer / 5 Leader / 3 Designer',
    levelFloor: 'Blok Akademik Rendah & Menengah',
    unitsAssigned: ['Kelab Media & Multimedia', 'Usahawan Muda', 'Kelab Bahasa & Debat', 'Catur'],
    capacity: '35 Murid setiap kelas',
    equipment: 'Papan Pintar (Smartboard), Wi-Fi Berkelajuan Tinggi, Papan Catur'
  },
  {
    id: 'ven-5',
    venueName: 'Makers Cafe & Kawasan Hijau (Green Area)',
    levelFloor: 'Kawasan Terbuka & Kafe',
    unitsAssigned: ['Kelab Rekreasi & Kelestarian', 'Kadet Polis / KRS (Kawad Terbuka)', 'Memanah'],
    capacity: '80 Murid',
    equipment: 'Sasaran Memanah Bertali, Kawasan Landskap Herba'
  }
];

// Data Asal Duty Living Skills (Dikosongkan - tiada data dummy, menunggu import atau input Admin)
export const DEFAULT_DUTY_LIVING_SKILLS: DutyLivingSkillSession[] = [];

export const DEFAULT_GOOGLE_SHEETS_CONFIG: GoogleSheetsConfig = {
  clubsUrl: '',
  uniformUrl: '',
  sportsUrl: '',
  teachersUrl: '',
  scheduleUrl: '',
  dutyLivingSkillUrl: '',
  autoSyncOnLoad: true,
  autoSyncEvery24Hours: true,
  syncIntervalHours: 24,
  lastSyncedAt: '',
  lastSyncedTimestamp: 0
};
