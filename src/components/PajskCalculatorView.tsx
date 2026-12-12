import React, { useState } from 'react';
import { Student, AdminRole, StudentAchievementRecord } from '../types';
import { 
  Award, 
  Info, 
  Printer, 
  Settings, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  X, 
  ExternalLink, 
  Sparkles, 
  Layers, 
  ChevronRight, 
  ShieldCheck, 
  Check,
  Shield,
  Trophy,
  Users,
  Trash2,
  Plus,
  Star
} from 'lucide-react';
import { PrintPajskModal, PajskBreakdown } from './PrintPajskModal';
import {
  calculateFullPajskScore,
  PajskUnitType,
  PajskUnitAssessment,
  PAJSK_ROLES_OPTIONS,
  PARTICIPATION_MATRIX,
  PARTICIPATION_TYPES,
  ACHIEVEMENT_RANKS,
  ACHIEVEMENT_MATRIX,
  COMMITMENT_OPTIONS,
  SERVICE_OPTIONS,
  ATTENDANCE_POINTS_TABLE,
  EKSTRA_PERKHIDMATAN_OPTIONS,
  EKSTRA_ANUGERAH_OPTIONS,
  EKSTRA_KHIDMAT_MASYARAKAT_SCALE,
  EKSTRA_KHIDMAT_MASYARAKAT_ACTIVITIES,
  EKSTRA_NILAM_OPTIONS,
  EKSTRA_PROGRAM_KHAS_OPTIONS
} from '../utils/pajskCalculator';

interface PajskCalculatorViewProps {
  students: Student[];
  adminRole?: AdminRole;
  achievements?: StudentAchievementRecord[];
  onNavigateToAchievements?: () => void;
}

interface PajskTextConfig {
  title: string;
  subtitle: string;
  attendanceDesc: string;
  positionDesc: string;
  participationDesc: string;
  achievementDesc: string;
  commitmentDesc: string;
  serviceDesc: string;
  extraDesc: string;
  footerNote: string;
}

const defaultPajskConfig: PajskTextConfig = {
  title: 'Kalkulator Pentaksiran PAJSK & Ekstra Kurikulum KPM',
  subtitle: 'Pemarkahan rasmi mengikut format KPM: 3 Unit Kokurikulum (Ambil 2 Terbaik, Tukar /100 & Puratakan) + Bonus Ekstra Kurikulum (10 Markah Terbaik daripada mana-mana 1 komponen).',
  attendanceDesc: 'Berdasarkan 12 kali perjumpaan setahun (12/12 = 40 markah penuh, 1 perjumpaan = 3.33 markah).',
  positionDesc: 'Markah jawatan tertinggi yang disandang murid dalam unit beruniform, sukan, atau kelab (Hierarki: 10 / 8 / 6 / 4 markah).',
  participationDesc: 'Peringkat dan jenis pelibatan aktiviti (Penglibatan 1: Atlet/Peserta, Penglibatan 2: Sokongan/Teknikal/Online, Penglibatan 3: Penyokong/Meramaikan).',
  achievementDesc: 'Tahap pencapaian atau kemenangan terbaik yang diraih sepanjang tahun (Johan hingga Kelima).',
  commitmentDesc: 'Pilih 4 kualiti dan komitmen murid (Maksimum 10 Markah mengikut borang rasmi KPM).',
  serviceDesc: 'Sumbangan teknikal (10m), persembahan (10m), pengurusan (8m), atau sokongan (5m).',
  extraDesc: 'Markah Ekstra Kurikulum diambil daripada markah tertinggi daripada mana-mana 5 komponen (Had maksimum 10 markah bonus).',
  footerNote: 'Gred PAJSK dikira mengikut standard rasmi Kementerian Pendidikan Malaysia (KPM). Jumlah Akhir = Purata 2 Unit Terbaik (100%) + Ekstra Kurikulum (Maks 10m).'
};

export interface UnitAssessmentState {
  unitName: string;
  attendanceSessions: number;
  positionMarks: number;
  positionName: string;
  participationLevel: string;
  participationType: string;
  achievementLevel: string;
  achievementRank: string;
  commitmentSelectedIds: string[];
  serviceOptionId: string;
}

export const PajskCalculatorView: React.FC<PajskCalculatorViewProps> = ({ 
  students,
  achievements = [],
  onNavigateToAchievements
}) => {
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  
  // Tab Unit Aktif: 'uniform' | 'sports' | 'club'
  const [activeUnitTab, setActiveUnitTab] = useState<PajskUnitType>('uniform');

  // Bahagian 1: Borang PAJSK 3 Unit Kokurikulum
  const [unitsState, setUnitsState] = useState<Record<PajskUnitType, UnitAssessmentState>>({
    uniform: {
      unitName: 'Kadet Remaja Sekolah',
      attendanceSessions: 12,
      positionMarks: 10,
      positionName: 'Pengerusi',
      participationLevel: 'Negeri',
      participationType: 'p1',
      achievementLevel: 'Negeri',
      achievementRank: 'ketiga',
      commitmentSelectedIds: ['c1', 'c2', 'c8', 'c10'],
      serviceOptionId: 'pengurusan'
    },
    sports: {
      unitName: 'Bola Sepak',
      attendanceSessions: 11,
      positionMarks: 8,
      positionName: 'Naib Pengerusi',
      participationLevel: 'Zon/Daerah',
      participationType: 'p1',
      achievementLevel: 'Zon/Daerah',
      achievementRank: 'naib',
      commitmentSelectedIds: ['c1', 'c3', 'c8', 'c9'],
      serviceOptionId: 'persembahan'
    },
    club: {
      unitName: 'Kelab STEM & Robotik',
      attendanceSessions: 10,
      positionMarks: 6,
      positionName: 'Setiausaha',
      participationLevel: 'Sekolah',
      participationType: 'p2',
      achievementLevel: 'Sekolah',
      achievementRank: 'ketiga',
      commitmentSelectedIds: ['c1', 'c2', 'c11', 'c13'],
      serviceOptionId: 'sokongan'
    }
  });

  // Bahagian 2: Ekstra Kurikulum State
  const [ekstraPerkhidmatanId, setEkstraPerkhidmatanId] = useState<string>('p_pu');
  const [ekstraAnugerahId, setEkstraAnugerahId] = useState<string>('a_arp_g');
  
  // Khidmat Masyarakat (Maksimum 5 Pilihan daripada dropdown, 1 aktiviti = 2m, maks 10m)
  const [selectedKhidmatDropdown, setSelectedKhidmatDropdown] = useState<string>(EKSTRA_KHIDMAT_MASYARAKAT_ACTIVITIES[0]);
  const [ekstraKhidmatCustomText, setEkstraKhidmatCustomText] = useState<string>('');
  const [ekstraKhidmatActivities, setEkstraKhidmatActivities] = useState<string[]>([
    'Aktiviti kejiranan atau komuniti',
    'Aktiviti alam sekitar',
    'Aktiviti kerohanian'
  ]); // 3 aktiviti = 6m

  const [ekstraNilamId, setEkstraNilamId] = useState<string>('nilam_sek_t');
  const [ekstraProgramKhasId, setEkstraProgramKhasId] = useState<string>('prog_tiada');

  // Master Admin Custom Text Configurations
  const [textConfig, setTextConfig] = useState<PajskTextConfig>(() => {
    const saved = localStorage.getItem('tinta_pajsk_text_config');
    if (saved) {
      try {
        return { ...defaultPajskConfig, ...JSON.parse(saved) };
      } catch (e) {
        // fallback
      }
    }
    return defaultPajskConfig;
  });

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [tempConfig, setTempConfig] = useState<PajskTextConfig>(textConfig);
  const [saveToast, setSaveToast] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Helper untuk kemaskini unit yang sedang aktif
  const currentUnit = unitsState[activeUnitTab];
  const updateCurrentUnit = (updates: Partial<UnitAssessmentState>) => {
    setUnitsState(prev => ({
      ...prev,
      [activeUnitTab]: {
        ...prev[activeUnitTab],
        ...updates
      }
    }));
  };

  // Toggle Komitmen Checkbox (Cap at 4) untuk unit aktif
  const handleToggleCommitment = (id: string) => {
    const currentList = currentUnit.commitmentSelectedIds;
    if (currentList.includes(id)) {
      updateCurrentUnit({ commitmentSelectedIds: currentList.filter(item => item !== id) });
    } else {
      if (currentList.length < 4) {
        updateCurrentUnit({ commitmentSelectedIds: [...currentList, id] });
      }
    }
  };

  // Tambah aktiviti Khidmat Masyarakat (Maks 5)
  const handleAddKhidmatActivity = () => {
    if (ekstraKhidmatActivities.length >= 5) return;
    const nameToAdd = selectedKhidmatDropdown === 'Lain-lain aktiviti'
      ? (ekstraKhidmatCustomText.trim() ? `Lain-lain: ${ekstraKhidmatCustomText.trim()}` : 'Lain-lain aktiviti')
      : selectedKhidmatDropdown;

    setEkstraKhidmatActivities(prev => [...prev, nameToAdd]);
    if (selectedKhidmatDropdown === 'Lain-lain aktiviti') {
      setEkstraKhidmatCustomText('');
    }
  };

  // Padam aktiviti Khidmat Masyarakat daripada senarai
  const handleRemoveKhidmatActivity = (indexToRemove: number) => {
    setEkstraKhidmatActivities(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Auto-populate when student is selected
  const handleSelectStudent = (id: string) => {
    setSelectedStudentId(id);
    const s = students.find(x => x.id === id);
    if (s) {
      const getRoleMarks = (roleName?: string) => {
        if (!roleName) return 4;
        const found = PAJSK_ROLES_OPTIONS.find(opt => opt.value === roleName);
        return found ? found.marks : 4;
      };

      const attendCount = Object.values(s.attendance || {}).filter(st => st === 'HADIR').length;
      const baseAttend = attendCount > 0 ? Math.min(attendCount, 12) : 11;

      setUnitsState({
        uniform: {
          ...unitsState.uniform,
          unitName: s.uniform || 'Unit Beruniform',
          positionName: s.uniformRole || 'Ahli Berdaftar',
          positionMarks: getRoleMarks(s.uniformRole),
          attendanceSessions: baseAttend
        },
        sports: {
          ...unitsState.sports,
          unitName: s.sports || 'Sukan dan Permainan',
          positionName: s.sportsRole || 'Ahli Berdaftar',
          positionMarks: getRoleMarks(s.sportsRole),
          attendanceSessions: Math.max(0, baseAttend - 1)
        },
        club: {
          ...unitsState.club,
          unitName: s.club || 'Kelab dan Persatuan',
          positionName: s.clubRole || 'Ahli Berdaftar',
          positionMarks: getRoleMarks(s.clubRole),
          attendanceSessions: Math.max(0, baseAttend - 2)
        }
      });
    }
  };

  // Ekstra item lookups
  const selectedPerkhidmatan = EKSTRA_PERKHIDMATAN_OPTIONS.find(o => o.id === ekstraPerkhidmatanId) || EKSTRA_PERKHIDMATAN_OPTIONS[0];
  const selectedAnugerah = EKSTRA_ANUGERAH_OPTIONS.find(o => o.id === ekstraAnugerahId) || EKSTRA_ANUGERAH_OPTIONS[0];
  const selectedNilam = EKSTRA_NILAM_OPTIONS.find(o => o.id === ekstraNilamId) || EKSTRA_NILAM_OPTIONS[0];
  const selectedProgramKhas = EKSTRA_PROGRAM_KHAS_OPTIONS.find(o => o.id === ekstraProgramKhasId) || EKSTRA_PROGRAM_KHAS_OPTIONS[0];

  // Khidmat Masyarakat Calculation: 1 aktiviti = 2 markah (maksimum 10m dengan 5 aktiviti)
  const khidmatMarks = Math.min(10, Math.max(0, ekstraKhidmatActivities.length * 2));
  const khidmatDetail = `${ekstraKhidmatActivities.length} aktiviti dipilih (${khidmatMarks} markah)`;

  // Full PAJSK Calculation with 3-Unit Evaluation (Best 2 of 3)
  const breakdown: PajskBreakdown = calculateFullPajskScore({
    units: {
      uniform: unitsState.uniform,
      sports: unitsState.sports,
      club: unitsState.club
    },
    ekstraPerkhidmatanMarks: selectedPerkhidmatan.marks,
    ekstraPerkhidmatanName: selectedPerkhidmatan.label,
    ekstraAnugerahMarks: selectedAnugerah.marks,
    ekstraAnugerahName: selectedAnugerah.label,
    ekstraKhidmatMasyarakatMarks: khidmatMarks,
    ekstraKhidmatMasyarakatName: khidmatDetail,
    ekstraKhidmatSelectedActivities: ekstraKhidmatActivities,
    ekstraNilamMarks: selectedNilam.marks,
    ekstraNilamName: selectedNilam.label,
    ekstraProgramKhasMarks: selectedProgramKhas.marks,
    ekstraProgramKhasName: selectedProgramKhas.label
  });

  // Identify which ekstra component gave the best score
  const ekstraScores = [
    { name: 'Perkhidmatan', score: selectedPerkhidmatan.marks, detail: selectedPerkhidmatan.label },
    { name: 'Anugerah Khas', score: selectedAnugerah.marks, detail: selectedAnugerah.label },
    { name: 'Khidmat Masyarakat', score: khidmatMarks, detail: khidmatDetail },
    { name: 'NILAM', score: selectedNilam.marks, detail: selectedNilam.label },
    { name: 'Program Khas', score: selectedProgramKhas.marks, detail: selectedProgramKhas.label }
  ];
  const bestEkstraComponent = ekstraScores.reduce((max, cur) => cur.score > max.score ? cur : max, ekstraScores[0]);

  // Current selected student
  const currentStudent = students.find(s => s.id === selectedStudentId);

  // Save Master Admin text configuration
  const handleSaveConfig = () => {
    setTextConfig(tempConfig);
    localStorage.setItem('tinta_pajsk_text_config', JSON.stringify(tempConfig));
    setIsEditModalOpen(false);
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 3000);
  };

  const handleResetDefaultConfig = () => {
    setTempConfig(defaultPajskConfig);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Top Banner */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-600" />
            <span>{textConfig.title}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
            {textConfig.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Master Admin Edit Description Button */}
          <button
            onClick={() => {
              setTempConfig(textConfig);
              setIsEditModalOpen(true);
            }}
            className="bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 border border-slate-200 cursor-pointer"
            title="Ubah teks dan penerangan kalkulator markah (Master Admin)"
          >
            <Settings className="w-3.5 h-3.5 text-indigo-600" />
            <span>Ubah Penerangan (Admin)</span>
          </button>

          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
            title="Cetak slip atau rumusan markah PAJSK murid"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Slip / Rumusan PAJSK</span>
          </button>
        </div>
      </div>

      {saveToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Penerangan kalkulator PAJSK telah berjaya dikemaskini dan disimpan!</span>
        </div>
      )}

      {/* Main Grid: Inputs (2 Cols) vs Output Card (1 Col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left 2 Cols: Form Sections */}
        <div className="lg:col-span-2 space-y-5">
          
          {/* Quick Student Selector */}
          <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <label className="block text-xs font-bold text-slate-800">
              Pilih Murid Untuk Ujian / Kira Markah (Pilihan):
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => handleSelectStudent(e.target.value)}
              className="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-semibold cursor-pointer"
            >
              <option value="">-- Buat Simulasi Bebas (Atau Pilih Murid) --</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.level} - {s.class}) - Uniform: {s.uniform || '-'} | Sukan: {s.sports || '-'} | Kelab: {s.club || '-'}
                </option>
              ))}
            </select>

            {currentStudent && (
              <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-900 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div>Murid: <strong>{currentStudent.name}</strong> ({currentStudent.class})</div>
                  <div className="text-[11px] text-slate-600 font-medium mt-0.5">
                    Jawatan ({activeUnitTab === 'uniform' ? 'Beruniform' : activeUnitTab === 'sports' ? 'Sukan' : 'Kelab'}): <span className="font-semibold text-slate-800">{currentUnit.positionName} ({currentUnit.positionMarks}m)</span>
                  </div>
                </div>
                {onNavigateToAchievements && (
                  <button
                    onClick={onNavigateToAchievements}
                    className="self-start sm:self-auto text-[11px] font-bold text-indigo-700 bg-white hover:bg-indigo-100/80 border border-indigo-300 px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <span>
                      {achievements.filter(a => a.studentId === currentStudent.id).length} Rekod Pencapaian
                    </span>
                    <ExternalLink className="w-3 h-3 text-indigo-600" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* BAHAGIAN 1: BORANG PAJSK 3 UNIT KOKURIKULUM (KPM RASMI) */}
          {/* ======================================================== */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs">
                  1
                </span>
                <div>
                  <h3 className="font-black text-sm text-slate-900 uppercase tracking-wide">
                    Borang PAJSK Kokurikulum (3 Unit)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Setiap unit dinilai atas 110 Markah Mentah &rarr; Tukar ke skala 100% &rarr; Ambil 2 markah terbaik dan puratakan.
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-black text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg">
                  Purata 2 Unit Terbaik: {breakdown.bestUnitsAverage100}%
                </span>
              </div>
            </div>

            {/* 3 UNIT TABS SELECTOR */}
            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Pilih Unit Untuk Kemaskini / Semak Markah:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['uniform', 'sports', 'club'] as PajskUnitType[]).map((uType) => {
                  const unitData = unitsState[uType];
                  const assessment = breakdown.units[uType];
                  const isActive = activeUnitTab === uType;
                  
                  // Semak sama ada unit ini antara 2 terbaik
                  const isBest1 = breakdown.bestUnits[0]?.unitType === uType;
                  const isBest2 = breakdown.bestUnits[1]?.unitType === uType;
                  const isDropped = breakdown.droppedUnit?.unitType === uType;

                  return (
                    <button
                      key={uType}
                      type="button"
                      onClick={() => setActiveUnitTab(uType)}
                      className={`text-left p-3 rounded-xl border-2 transition relative flex flex-col justify-between cursor-pointer ${
                        isActive 
                          ? 'border-indigo-600 bg-indigo-50/50 shadow-xs' 
                          : 'border-slate-200 bg-slate-50/70 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1 mb-1.5">
                        <div className="flex items-center gap-1.5 font-black text-xs text-slate-900">
                          {uType === 'uniform' && <Shield className="w-3.5 h-3.5 text-blue-600" />}
                          {uType === 'sports' && <Trophy className="w-3.5 h-3.5 text-amber-600" />}
                          {uType === 'club' && <Users className="w-3.5 h-3.5 text-emerald-600" />}
                          <span>
                            {uType === 'uniform' && '(a) Unit Beruniform'}
                            {uType === 'sports' && '(b) Sukan & Permainan'}
                            {uType === 'club' && '(c) Kelab & Persatuan'}
                          </span>
                        </div>

                        {/* Status Badge: Terbaik 1, Terbaik 2, Digugurkan */}
                        {isBest1 && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-600" />
                            <span>Terbaik 1</span>
                          </span>
                        )}
                        {isBest2 && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 border border-indigo-300 flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5 fill-indigo-500 text-indigo-600" />
                            <span>Terbaik 2</span>
                          </span>
                        )}
                        {isDropped && (
                          <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-600">
                            Digugurkan
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-semibold text-slate-600 truncate mb-2">
                        {unitData.unitName || (uType === 'uniform' ? 'Kadet / Beruniform' : uType === 'sports' ? 'Sukan / Permainan' : 'Kelab / Persatuan')}
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-200/80">
                        <span className="text-slate-500 font-mono text-[10px]">{assessment.rawBorangTotal}/110 m</span>
                        <span className={`font-black ${isActive ? 'text-indigo-700' : 'text-slate-800'}`}>
                          {assessment.borangScore100}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* KPM 2-BEST CALCULATION EXPLANATION BANNER */}
            <div className="p-3.5 bg-indigo-50/80 border border-indigo-200 rounded-xl text-xs space-y-1.5 text-indigo-950">
              <div className="flex items-center justify-between font-bold">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Kiraan Rasmi KPM: 2 Markah Terbaik Daripada 3 Unit Diambil</span>
                </span>
                <span className="font-mono text-indigo-700 font-black">
                  Purata: {breakdown.bestUnitsAverage100}%
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Unit Terbaik 1: <strong>{breakdown.bestUnits[0].unitTitle}</strong> ({breakdown.bestUnits[0].borangScore100}%) &bull; 
                Unit Terbaik 2: <strong>{breakdown.bestUnits[1].unitTitle}</strong> ({breakdown.bestUnits[1].borangScore100}%) &bull; 
                Unit Ke-3 Digugurkan: <span className="text-slate-500">{breakdown.droppedUnit.unitTitle} ({breakdown.droppedUnit.borangScore100}%)</span>
              </p>
              <div className="text-[11px] font-mono text-indigo-900 bg-white/80 p-2 rounded-lg border border-indigo-200/70">
                Formula Purata: ({breakdown.bestUnits[0].borangScore100}% + {breakdown.bestUnits[1].borangScore100}%) &divide; 2 = <strong>{breakdown.bestUnitsAverage100}%</strong>
              </div>
            </div>

            {/* ACTIVE UNIT TITLE & NAME INPUT */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs text-slate-800">
                  Mengubah Suai:{' '}
                  <span className="text-indigo-700 font-black">
                    {activeUnitTab === 'uniform' && '(a) Unit Beruniform'}
                    {activeUnitTab === 'sports' && '(b) Sukan dan Permainan'}
                    {activeUnitTab === 'club' && '(c) Kelab dan Persatuan'}
                  </span>
                </span>
              </div>
              <div className="w-full sm:w-72">
                <input
                  type="text"
                  value={currentUnit.unitName}
                  onChange={(e) => updateCurrentUnit({ unitName: e.target.value })}
                  placeholder="Nama Unit (cth: KRS / Bola Sepak)..."
                  className="w-full text-xs p-2 rounded-lg border border-slate-300 bg-white font-semibold focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* 1. Kehadiran (40 Markah) */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">1. Kehadiran (40 Markah)</span>
                <span className="font-black text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                  {breakdown.units[activeUnitTab].attendanceScore} / 40 Markah
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {textConfig.attendanceDesc}
              </p>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={1}
                  value={currentUnit.attendanceSessions}
                  onChange={(e) => updateCurrentUnit({ attendanceSessions: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-800 shrink-0 w-24 text-right">
                  {currentUnit.attendanceSessions} / 12 Sesi
                </span>
              </div>
              <div className="text-[10px] text-slate-400">
                Skala KPM: 1 sesi = 3.33m | 6 sesi = 19.98m | 12 sesi = 40.00m
              </div>
            </div>

            {/* 2. Jawatan Disandang (10 Markah) */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">2. Jawatan Disandang (10 Markah)</span>
                <span className="font-black text-indigo-800 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
                  {currentUnit.positionMarks} / 10 Markah
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {textConfig.positionDesc}
              </p>
              <select
                value={currentUnit.positionMarks}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  const opt = PAJSK_ROLES_OPTIONS.find(o => o.marks === m);
                  updateCurrentUnit({
                    positionMarks: m,
                    positionName: opt ? opt.value : 'Ahli'
                  });
                }}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-indigo-500 cursor-pointer font-medium"
              >
                {PAJSK_ROLES_OPTIONS.map((opt, idx) => (
                  <option key={idx} value={opt.marks}>
                    {opt.label} - {opt.value}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Peringkat Penyertaan (20 Markah) */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">3. Peringkat Penyertaan / Penglibatan (20 Markah)</span>
                <span className="font-black text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200">
                  {breakdown.units[activeUnitTab].participationLevel} / 20 Markah
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {textConfig.participationDesc}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Peringkat:</label>
                  <select
                    value={currentUnit.participationLevel}
                    onChange={(e) => updateCurrentUnit({ participationLevel: e.target.value })}
                    className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                  >
                    {Object.keys(PARTICIPATION_MATRIX).map(lvl => (
                      <option key={lvl} value={lvl}>Peringkat {lvl}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Jenis Penglibatan:</label>
                  <select
                    value={currentUnit.participationType}
                    onChange={(e) => updateCurrentUnit({ participationType: e.target.value })}
                    className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                  >
                    {PARTICIPATION_TYPES.map(pt => (
                      <option key={pt.id} value={pt.id}>{pt.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200 flex justify-between items-center">
                <span>Wajaran Dicapai: <strong>{currentUnit.participationLevel}</strong> &times; <strong>{PARTICIPATION_TYPES.find(p => p.id === currentUnit.participationType)?.label.split(' ')[1]}</strong></span>
                <span className="font-black text-amber-900">{breakdown.units[activeUnitTab].participationLevel} Markah</span>
              </div>
            </div>

            {/* 4. Tahap Pencapaian (20 Markah) */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">4. Tahap Pencapaian / Kemenangan (20 Markah)</span>
                <span className="font-black text-purple-800 bg-purple-50 px-2.5 py-0.5 rounded border border-purple-200">
                  {breakdown.units[activeUnitTab].achievementLevel} / 20 Markah
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {textConfig.achievementDesc}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Peringkat Pertandingan:</label>
                  <select
                    value={currentUnit.achievementLevel}
                    onChange={(e) => updateCurrentUnit({ achievementLevel: e.target.value })}
                    className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                  >
                    {Object.keys(ACHIEVEMENT_MATRIX).map(lvl => (
                      <option key={lvl} value={lvl}>Peringkat {lvl}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Kedudukan Kemenangan:</label>
                  <select
                    value={currentUnit.achievementRank}
                    onChange={(e) => updateCurrentUnit({ achievementRank: e.target.value })}
                    className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-slate-50 font-medium"
                  >
                    {ACHIEVEMENT_RANKS.map(rk => (
                      <option key={rk.id} value={rk.id}>{rk.label}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200 flex justify-between items-center">
                <span>Kemenangan: <strong>{ACHIEVEMENT_RANKS.find(r => r.id === currentUnit.achievementRank)?.label}</strong> (Peringkat {currentUnit.achievementLevel})</span>
                <span className="font-black text-purple-900">{breakdown.units[activeUnitTab].achievementLevel} Markah</span>
              </div>
            </div>

            {/* 5. Komitmen (10 Markah) *Pilih 4 Sahaja */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-800">5. Komitmen (10 Markah)</span>
                  <span className="text-[10px] font-semibold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                    *Pilih 4 Sahaja
                  </span>
                </div>
                <span className="font-black text-blue-800 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                  {breakdown.units[activeUnitTab].commitmentScore} / 10 Markah
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Pilih maksimum 4 elemen komitmen murid ({currentUnit.commitmentSelectedIds.length}/4 dipilih):
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                {COMMITMENT_OPTIONS.map((item) => {
                  const isChecked = currentUnit.commitmentSelectedIds.includes(item.id);
                  const isDisabled = !isChecked && currentUnit.commitmentSelectedIds.length >= 4;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleToggleCommitment(item.id)}
                      className={`text-left p-2.5 rounded-xl border text-xs transition flex items-center justify-between cursor-pointer ${
                        isChecked
                          ? 'bg-indigo-50/90 border-indigo-300 text-indigo-950 font-bold shadow-2xs'
                          : isDisabled
                          ? 'opacity-40 bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-4 h-4 rounded flex items-center justify-center text-[10px] border ${
                          isChecked ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-slate-300'
                        }`}>
                          {isChecked && <Check className="w-3 h-3" />}
                        </div>
                        <span>{item.label}</span>
                      </div>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                        isChecked ? 'bg-indigo-200/60 text-indigo-900' : 'bg-slate-100 text-slate-500'
                      }`}>
                        +{item.marks}m
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Khidmat Sumbangan Borang (10 Markah) */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">6. Khidmat Sumbangan (10 Markah)</span>
                <span className="font-black text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">
                  {breakdown.units[activeUnitTab].serviceScore} / 10 Markah
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                {textConfig.serviceDesc}
              </p>
              <select
                value={currentUnit.serviceOptionId}
                onChange={(e) => updateCurrentUnit({ serviceOptionId: e.target.value })}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-indigo-500 cursor-pointer font-medium"
              >
                {SERVICE_OPTIONS.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.label} - {srv.desc}
                  </option>
                ))}
              </select>
            </div>

            {/* Subtotal Unit Aktif Banner */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
              <div>
                <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] block">
                  Rumusan Markah Unit ({activeUnitTab === 'uniform' ? 'Unit Beruniform' : activeUnitTab === 'sports' ? 'Sukan & Permainan' : 'Kelab & Persatuan'}):
                </span>
                <p className="text-slate-600 mt-0.5 text-[11px]">
                  Rumus KPM: ({breakdown.units[activeUnitTab].rawBorangTotal} markah &divide; 110) &times; 100 = <strong>{breakdown.units[activeUnitTab].borangScore100}%</strong>
                </p>
              </div>
              <div className="text-right">
                <span className="text-base font-black text-indigo-900 bg-indigo-100/70 px-3 py-1 rounded-lg border border-indigo-300">
                  {breakdown.units[activeUnitTab].borangScore100} / 100%
                </span>
              </div>
            </div>

          </div>

          {/* ======================================================== */}
          {/* BAHAGIAN 2: BORANG EKSTRA KURIKULUM (Gambar 3 - Bonus 10m) */}
          {/* ======================================================== */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-xs">
                  2
                </span>
                <div>
                  <h3 className="font-black text-sm text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                    <span>Borang Ekstra Kurikulum</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Markah Bonus Ditambah Ke Dalam 100% PAJSK (Had Maksimum 10 Markah)
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-black text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                  Bonus Terbaik: +{breakdown.ekstraBestScore} Markah
                </span>
              </div>
            </div>

            <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs text-amber-950 flex items-start gap-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>Peraturan KPM:</strong> Daripada kelima-lima komponen dalam ekstra kurikulum ini, sistem akan mengambil <strong>10 markah yang terbaik sahaja</strong> daripada mana-mana satu kolum dan menambahkannya terus ke dalam markah borang PAJSK.
              </span>
            </div>

            {/* Ekstra 1: Perkhidmatan (10m) */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">1. Perkhidmatan Sekolah (10 Markah)</span>
                <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                  {selectedPerkhidmatan.marks} m
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Pilih 1 jawatan tertinggi murid dalam badan perkhidmatan sekolah (Pengawas, PRS, Ketua Kelas, dll).
              </p>
              <select
                value={ekstraPerkhidmatanId}
                onChange={(e) => setEkstraPerkhidmatanId(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                {EKSTRA_PERKHIDMATAN_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Ekstra 2: Anugerah Khas (10m) */}
            <div className="space-y-1.5 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">2. Anugerah Khas / Penghargaan (10 Markah)</span>
                <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                  {selectedAnugerah.marks} m
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Anugerah Remaja Perdana, Hang Tuah, Anugerah Pengakap Raja, Sukan, penyertaan luar negara, dll.
              </p>
              <select
                value={ekstraAnugerahId}
                onChange={(e) => setEkstraAnugerahId(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                {EKSTRA_ANUGERAH_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Ekstra 3: Khidmat Masyarakat (10m) */}
            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">3. Khidmat Masyarakat (10 Markah)</span>
                <span className="font-black text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
                  {khidmatMarks} / 10 Markah
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Pilih sehingga maksimum 5 aktiviti khidmat masyarakat. Setiap aktiviti bersamaan 2 markah (cth: 3 aktiviti = 6m, 5 aktiviti = 10m).
              </p>
              
              {/* Dropdown & Tambah Button */}
              <div className="space-y-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
                <label className="block text-[10px] font-bold text-slate-700 uppercase tracking-wider">
                  Pilih Jenis Aktiviti Untuk Ditambah (Maks 5):
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedKhidmatDropdown}
                    onChange={(e) => setSelectedKhidmatDropdown(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white font-medium cursor-pointer focus:ring-2 focus:ring-indigo-500"
                  >
                    {EKSTRA_KHIDMAT_MASYARAKAT_ACTIVITIES.map((act, i) => (
                      <option key={i} value={act}>{act}</option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={ekstraKhidmatActivities.length >= 5}
                    onClick={handleAddKhidmatActivity}
                    className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      ekstraKhidmatActivities.length >= 5
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ Tambah Aktiviti</span>
                  </button>
                </div>

                {/* Ruang kosong jika cikgu memilih "Lain-lain aktiviti" */}
                {selectedKhidmatDropdown === 'Lain-lain aktiviti' && (
                  <div className="p-3 bg-indigo-50/80 border border-indigo-200 rounded-xl space-y-1.5 animate-in fade-in duration-200">
                    <label className="block text-[11px] font-bold text-indigo-900">
                      Nyatakan Aktiviti Tersebut (Ruang Kosong Guru):
                    </label>
                    <input
                      type="text"
                      value={ekstraKhidmatCustomText}
                      onChange={(e) => setEkstraKhidmatCustomText(e.target.value)}
                      placeholder="Sila tulis nama aktiviti khidmat masyarakat di sini sebelum klik Tambah..."
                      className="w-full text-xs p-2.5 rounded-xl border border-indigo-300 bg-white font-medium focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                )}
              </div>

              {/* Senarai Aktiviti Yang Dipilih */}
              <div className="space-y-1.5 pt-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-bold text-slate-700">
                    Senarai Aktiviti Ditambah ({ekstraKhidmatActivities.length}/5):
                  </span>
                  <span className="font-semibold text-slate-500 text-[10px]">
                    {ekstraKhidmatActivities.length >= 5 ? 'Maksimum 5 aktiviti telah dipilih' : `Boleh tambah ${5 - ekstraKhidmatActivities.length} lagi`}
                  </span>
                </div>

                {ekstraKhidmatActivities.length === 0 ? (
                  <div className="p-3 bg-white border border-dashed border-slate-300 rounded-xl text-center text-xs text-slate-400">
                    Belum ada aktiviti dipilih. Sila pilih jenis aktiviti di atas dan klik butang "+ Tambah Aktiviti".
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {ekstraKhidmatActivities.map((actName, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 bg-white border border-indigo-100 rounded-xl text-xs flex items-center justify-between gap-2 shadow-2xs hover:border-indigo-200 transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold text-[10px] shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-slate-800 truncate">
                            {actName}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                            +2 Markah
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveKhidmatActivity(idx)}
                            className="text-slate-400 hover:text-rose-600 p-1 rounded-md hover:bg-rose-50 transition cursor-pointer"
                            title="Padam aktiviti ini"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="text-[11px] text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex justify-between items-center">
                <span>Kiraan Pemarkahan: <strong>{ekstraKhidmatActivities.length} aktiviti &times; 2 markah</strong></span>
                <span className="font-black text-indigo-900">{khidmatMarks} / 10 Markah (Maksimum)</span>
              </div>
            </div>

            {/* Ekstra 4: Program NILAM (10m) */}
            <div className="space-y-1.5 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">4. Program NILAM (10 Markah)</span>
                <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                  {selectedNilam.marks} m
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Peringkat NILAM (Kebangsaan / Negeri / Daerah / Sekolah) & Tahap Bintang / Pingat.
              </p>
              <select
                value={ekstraNilamId}
                onChange={(e) => setEkstraNilamId(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                {EKSTRA_NILAM_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Ekstra 5: Program Khas / TIMSS / PISA (10m) */}
            <div className="space-y-1.5 pt-3 border-t border-slate-100">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-800">5. Program Khas / TIMSS / PISA / Lain-lain (10 Markah)</span>
                <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
                  {selectedProgramKhas.marks} m
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Penyertaan dalam program khas antarabangsa, TIMSS, PISA atau program khas KPM.
              </p>
              <select
                value={ekstraProgramKhasId}
                onChange={(e) => setEkstraProgramKhasId(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-indigo-500 font-medium"
              >
                {EKSTRA_PROGRAM_KHAS_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id}>{opt.label}</option>
                ))}
              </select>
            </div>

            {/* Ekstra Best Score Badge */}
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-emerald-950 block">Markah Bonus Ekstra Kurikulum Diambil:</span>
                <span className="text-[11px] text-emerald-800">
                  Komponen Terbaik: <strong>{bestEkstraComponent.name}</strong> ({bestEkstraComponent.detail})
                </span>
              </div>
              <span className="text-base font-black text-emerald-700 bg-white px-3 py-1 rounded-lg border border-emerald-300 shadow-2xs">
                +{breakdown.ekstraBestScore} Markah
              </span>
            </div>

          </div>

        </div>

        {/* Right Column: Calculated Grade Slip & Summary */}
        <div className="space-y-4">
          <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-800 space-y-4 sticky top-4">
            <div className="text-center space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
                Pentaksiran Rasmi KPM
              </span>
              <h3 className="font-black text-base text-white">Slip Skor PAJSK & Ekstra</h3>
              <p className="text-[11px] text-slate-400">Sekolah Tinta Glenmarie</p>
            </div>

            {/* Big Score Card */}
            <div className="p-5 bg-slate-800/90 rounded-xl border border-slate-700/80 text-center space-y-3">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-bold">
                  Skor Akhir Keseluruhan (Maks 100%)
                </p>
                <p className="text-4xl font-black text-white mt-1">
                  {breakdown.finalScore100} <span className="text-lg text-slate-400 font-normal">/ 100</span>
                </p>
              </div>

              {/* Formula Explanation Box */}
              <div className="text-[11px] text-slate-300 bg-slate-900/80 p-3 rounded-lg border border-slate-700/60 text-left font-mono space-y-1.5">
                <div className="text-indigo-300 font-bold">Rumus Rasmi KPM:</div>
                <div className="text-[10px] space-y-0.5 text-slate-300">
                  <div>&bull; {breakdown.bestUnits[0].unitTitle}: <strong>{breakdown.bestUnits[0].borangScore100}%</strong> ({breakdown.bestUnits[0].rawBorangTotal}/110m)</div>
                  <div>&bull; {breakdown.bestUnits[1].unitTitle}: <strong>{breakdown.bestUnits[1].borangScore100}%</strong> ({breakdown.bestUnits[1].rawBorangTotal}/110m)</div>
                  <div className="text-slate-400">&bull; {breakdown.droppedUnit.unitTitle} (digugurkan): {breakdown.droppedUnit.borangScore100}%</div>
                </div>
                <div className="pt-1 border-t border-slate-800">
                  1. Purata 2 Terbaik: ({breakdown.bestUnits[0].borangScore100}% + {breakdown.bestUnits[1].borangScore100}%) &divide; 2 = <strong>{breakdown.bestUnitsAverage100}%</strong>
                </div>
                <div>2. Ekstra Bonus: <strong>+{breakdown.ekstraBestScore}%</strong> (dari {bestEkstraComponent.name})</div>
                <div className="text-emerald-400 pt-1 border-t border-slate-700 font-bold">
                  Skor PAJSK: {breakdown.bestUnitsAverage100} + {breakdown.ekstraBestScore} = {breakdown.finalScore100}%
                </div>
              </div>
              
              <div>
                <div className={`mt-1 py-1.5 px-4 rounded-xl border font-black text-sm inline-block ${breakdown.gradeColor}`}>
                  Gred {breakdown.grade} ({breakdown.gradeLabel})
                </div>
              </div>
            </div>

            {/* Breakdown Accordion / List */}
            <div className="space-y-2 text-xs border-t border-slate-800 pt-3">
              <div className="font-bold text-[11px] text-slate-400 uppercase tracking-wide">
                Markah 3 Unit Kokurikulum (/100%):
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Shield className="w-3 h-3 text-blue-400" />
                  <span>(a) Unit Beruniform:</span>
                </span>
                <span className="font-bold text-white">
                  {breakdown.units.uniform.borangScore100}% <span className="text-[10px] text-slate-400 font-mono">({breakdown.units.uniform.rawBorangTotal}/110)</span>
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Trophy className="w-3 h-3 text-amber-400" />
                  <span>(b) Sukan & Permainan:</span>
                </span>
                <span className="font-bold text-white">
                  {breakdown.units.sports.borangScore100}% <span className="text-[10px] text-slate-400 font-mono">({breakdown.units.sports.rawBorangTotal}/110)</span>
                </span>
              </div>
              <div className="flex justify-between items-center text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-emerald-400" />
                  <span>(c) Kelab & Persatuan:</span>
                </span>
                <span className="font-bold text-white">
                  {breakdown.units.club.borangScore100}% <span className="text-[10px] text-slate-400 font-mono">({breakdown.units.club.rawBorangTotal}/110)</span>
                </span>
              </div>

              <div className="flex justify-between text-indigo-300 font-bold pt-1 border-t border-slate-800">
                <span>Purata 2 Unit Terbaik:</span>
                <span className="font-mono">{breakdown.bestUnitsAverage100}%</span>
              </div>

              <div className="font-bold text-[11px] text-amber-400 uppercase tracking-wide pt-2 border-t border-slate-800">
                Bonus Ekstra Kurikulum:
              </div>
              <div className="flex justify-between text-slate-300">
                <span>Khidmat Masyarakat ({ekstraKhidmatActivities.length} aktiviti):</span>
                <span className="font-mono text-white">{khidmatMarks}m</span>
              </div>
              <div className="flex justify-between text-emerald-400 font-bold">
                <span>Markah Bonus Terbaik:</span>
                <span>+{breakdown.ekstraBestScore} markah</span>
              </div>
            </div>

            {/* Quick Action Button to Print */}
            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-4 rounded-xl transition shadow-xs flex items-center justify-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Slip Pentaksiran Rasmi</span>
            </button>

            <div className="p-3 bg-slate-800/80 rounded-xl text-[11px] text-slate-400 leading-relaxed flex items-start gap-2">
              <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
              <span>
                {textConfig.footerNote}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Edit Description Modal (Master Admin) */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            
            <div className="p-4 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Settings className="w-4 h-4 text-indigo-600" />
                <div>
                  <h3 className="font-black text-sm text-slate-900">Ubah Teks & Penerangan Kalkulator PAJSK</h3>
                  <p className="text-[11px] text-slate-500">
                    Konfigurasi tersuai ini disimpan terus ke dalam pelayar (Local Storage).
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tajuk Utama Kalkulator</label>
                <input
                  type="text"
                  value={tempConfig.title}
                  onChange={(e) => setTempConfig({ ...tempConfig, title: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Penerangan Ringkas Di Bawah Tajuk</label>
                <textarea
                  rows={2}
                  value={tempConfig.subtitle}
                  onChange={(e) => setTempConfig({ ...tempConfig, subtitle: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-300 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penerangan 1: Kehadiran (40m)</label>
                  <input
                    type="text"
                    value={tempConfig.attendanceDesc}
                    onChange={(e) => setTempConfig({ ...tempConfig, attendanceDesc: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penerangan 2: Jawatan (10m)</label>
                  <input
                    type="text"
                    value={tempConfig.positionDesc}
                    onChange={(e) => setTempConfig({ ...tempConfig, positionDesc: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penerangan 3: Penglibatan (20m)</label>
                  <input
                    type="text"
                    value={tempConfig.participationDesc}
                    onChange={(e) => setTempConfig({ ...tempConfig, participationDesc: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penerangan 4: Pencapaian (20m)</label>
                  <input
                    type="text"
                    value={tempConfig.achievementDesc}
                    onChange={(e) => setTempConfig({ ...tempConfig, achievementDesc: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penerangan 5: Komitmen (10m)</label>
                  <input
                    type="text"
                    value={tempConfig.commitmentDesc}
                    onChange={(e) => setTempConfig({ ...tempConfig, commitmentDesc: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penerangan 6: Khidmat Sumbangan (10m)</label>
                  <input
                    type="text"
                    value={tempConfig.serviceDesc}
                    onChange={(e) => setTempConfig({ ...tempConfig, serviceDesc: e.target.value })}
                    className="w-full p-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <label className="block font-bold text-slate-700 mb-1">Penerangan Ekstra Kurikulum</label>
                <input
                  type="text"
                  value={tempConfig.extraDesc}
                  onChange={(e) => setTempConfig({ ...tempConfig, extraDesc: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-300"
                />
              </div>

              <div className="pt-2 border-t border-slate-200">
                <label className="block font-bold text-slate-700 mb-1">Nota Kaki Rasmi Slip</label>
                <textarea
                  rows={2}
                  value={tempConfig.footerNote}
                  onChange={(e) => setTempConfig({ ...tempConfig, footerNote: e.target.value })}
                  className="w-full p-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                onClick={handleResetDefaultConfig}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Pulihkan Asal (Reset Default)</span>
              </button>

              <div className="flex gap-2">
                <button
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveConfig}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Perubahan</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Print PAJSK Modal (Single Slip & Class Summary Table) */}
      <PrintPajskModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        students={students}
        currentStudentId={selectedStudentId}
        currentBreakdown={breakdown}
      />

    </div>
  );
};
