import React, { useState, useMemo } from 'react';
import { Student } from '../types';
import { Printer, X, School, ArrowUpDown, Award, User, LayoutList, CheckCircle2, Sparkles } from 'lucide-react';
import { compareClasses, compareStudentsByClassThenName } from '../utils/sortingUtils';
import { 
  PajskBreakdown, 
  calculateFullPajskScore,
  PAJSK_ROLES_OPTIONS,
  ATTENDANCE_POINTS_TABLE
} from '../utils/pajskCalculator';

export type { PajskBreakdown };

// Helper function for backward compatibility and calculation
export function computePajskScore(
  attendanceSessions: number = 10,
  positionScore: number = 6,
  participationLevel: number = 14,
  achievementLevel: number = 12,
  commitmentScore: number = 8,
  serviceScore: number = 8,
  ekstraScore: number = 10
): PajskBreakdown {
  return calculateFullPajskScore({
    attendanceSessions,
    positionMarks: positionScore,
    ekstraPerkhidmatanMarks: ekstraScore,
    ekstraKhidmatMasyarakatMarks: 6,
    ekstraKhidmatSelectedActivities: ['Aktiviti kejiranan atau komuniti', 'Aktiviti alam sekitar', 'Aktiviti kerohanian']
  });
}

interface PrintPajskModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  currentStudentId?: string;
  currentBreakdown: PajskBreakdown;
}

export const PrintPajskModal: React.FC<PrintPajskModalProps> = ({
  isOpen,
  onClose,
  students,
  currentStudentId,
  currentBreakdown
}) => {
  const [printMode, setPrintMode] = useState<'single' | 'summary'>(currentStudentId ? 'single' : 'summary');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(currentStudentId || students[0]?.id || '');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'class-asc' | 'score-desc' | 'score-asc' | 'name-asc'>('class-asc');

  // Unique classes
  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach(s => {
      if (s.class && s.class.trim()) set.add(s.class.trim());
    });
    return Array.from(set).sort(compareClasses);
  }, [students]);

  const selectedStudent = useMemo(() => {
    return students.find(s => s.id === selectedStudentId) || students[0];
  }, [students, selectedStudentId]);

  // Compute student scores for summary table
  const studentsSummaryList = useMemo(() => {
    let list = students.map(s => {
      const getRoleMarks = (roleName?: string) => {
        if (!roleName) return 4;
        const found = PAJSK_ROLES_OPTIONS.find(opt => opt.value === roleName);
        return found ? found.marks : 4;
      };

      const attendCount = Object.values(s.attendance || {}).filter(st => st === 'HADIR').length;
      const baseAttend = attendCount > 0 ? Math.min(attendCount, 12) : 11;

      // 3 Unit PAJSK calculation for each student
      const breakdown = calculateFullPajskScore({
        units: {
          uniform: {
            unitName: s.uniform || 'Unit Beruniform',
            positionMarks: getRoleMarks(s.uniformRole),
            positionName: s.uniformRole || 'Ahli Berdaftar',
            attendanceSessions: baseAttend,
            participationLevel: 'Negeri',
            participationType: 'p1',
            achievementLevel: 'Negeri',
            achievementRank: 'ketiga',
            commitmentSelectedIds: ['c1', 'c2', 'c8', 'c10'],
            serviceOptionId: 'pengurusan'
          },
          sports: {
            unitName: s.sports || 'Sukan dan Permainan',
            positionMarks: getRoleMarks(s.sportsRole),
            positionName: s.sportsRole || 'Ahli Berdaftar',
            attendanceSessions: Math.max(0, baseAttend - 1),
            participationLevel: 'Zon/Daerah',
            participationType: 'p1',
            achievementLevel: 'Zon/Daerah',
            achievementRank: 'naib',
            commitmentSelectedIds: ['c1', 'c3', 'c8', 'c9'],
            serviceOptionId: 'persembahan'
          },
          club: {
            unitName: s.club || 'Kelab dan Persatuan',
            positionMarks: getRoleMarks(s.clubRole),
            positionName: s.clubRole || 'Ahli Berdaftar',
            attendanceSessions: Math.max(0, baseAttend - 2),
            participationLevel: 'Sekolah',
            participationType: 'p2',
            achievementLevel: 'Sekolah',
            achievementRank: 'ketiga',
            commitmentSelectedIds: ['c1', 'c2', 'c11', 'c13'],
            serviceOptionId: 'sokongan'
          }
        },
        ekstraPerkhidmatanMarks: 7,
        ekstraAnugerahMarks: 5,
        ekstraKhidmatMasyarakatMarks: 6,
        ekstraKhidmatSelectedActivities: ['Aktiviti kejiranan atau komuniti', 'Aktiviti alam sekitar', 'Aktiviti kerohanian'],
        ekstraNilamMarks: 6
      });

      return {
        student: s,
        breakdown
      };
    });

    if (selectedClass !== 'ALL') {
      list = list.filter(item => item.student.class === selectedClass);
    }

    switch (sortBy) {
      case 'class-asc':
        return list.sort((a, b) => compareStudentsByClassThenName(a.student, b.student));
      case 'score-desc':
        return list.sort((a, b) => b.breakdown.finalScore100 - a.breakdown.finalScore100 || (a.student.name || '').localeCompare(b.student.name || ''));
      case 'score-asc':
        return list.sort((a, b) => a.breakdown.finalScore100 - b.breakdown.finalScore100 || (a.student.name || '').localeCompare(b.student.name || ''));
      case 'name-asc':
        return list.sort((a, b) => (a.student.name || '').localeCompare(b.student.name || ''));
      default:
        return list;
    }
  }, [students, selectedClass, sortBy]);

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  const todayStr = new Date().toLocaleDateString('ms-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:shadow-none print:border-none print:w-full">
        
        {/* Modal Header (Hidden on Print) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <Award className="w-5 h-5 text-amber-400" />
            <h3 className="font-black text-sm sm:text-base">Pratonton Cetakan Dokumen Pentaksiran PAJSK KPM</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Controls Bar (Hidden on Print) */}
        <div className="p-4 bg-white border-b border-slate-200 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            
            {/* Mode Switcher */}
            <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200">
              <button
                onClick={() => setPrintMode('single')}
                className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                  printMode === 'single'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Slip Murid Individu</span>
              </button>
              <button
                onClick={() => setPrintMode('summary')}
                className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                  printMode === 'summary'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
                <span>Lembaran Rumusan Keseluruhan</span>
              </button>
            </div>

            {/* Sub Controls */}
            {printMode === 'single' ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Pilih Murid:</span>
                <select
                  value={selectedStudentId}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium max-w-xs truncate"
                >
                  {students.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.class})
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600">Kelas:</span>
                  <select
                    value={selectedClass}
                    onChange={(e) => setSelectedClass(e.target.value)}
                    className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
                  >
                    <option value="ALL">Semua Kelas</option>
                    {classes.map(cls => (
                      <option key={cls} value={cls}>Kelas {cls}</option>
                    ))}
                  </select>
                </div>

                {/* Susunan / Sorting */}
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Susunan:</span>
                  </span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="text-xs p-2 rounded-xl border border-indigo-300 focus:ring-2 focus:ring-indigo-500 bg-indigo-50/50 font-bold text-indigo-950"
                  >
                    <option value="class-asc">Kelas (Tahun 3 &rarr; 6) &rarr; Nama A-Z</option>
                    <option value="score-desc">Markah Tertinggi (100% &rarr; 0%)</option>
                    <option value="score-asc">Markah Terendah</option>
                    <option value="name-asc">Nama Murid (A to Z)</option>
                  </select>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Dokumen</span>
              </button>
            </div>
          </div>
        </div>

        {/* Printable Paper Area */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-100 print:bg-white print:p-0 print:overflow-visible">
          <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-xs border border-slate-200 print:shadow-none print:border-none print:p-0 print:max-w-none">
            
            {/* School Letterhead */}
            <div className="text-center pb-4 border-b-2 border-slate-900 mb-5">
              <div className="flex items-center justify-center gap-2 mb-1">
                <School className="w-6 h-6 text-slate-900" />
                <h1 className="text-xl sm:text-2xl font-black tracking-wider text-slate-900 uppercase">
                  SEKOLAH TINTA GLENMARIE
                </h1>
              </div>
              <p className="text-xs text-slate-600 tracking-wide uppercase font-semibold">
                PENTAKSIRAN AKTIVITI JASMANI, SUKAN DAN KOKURIKULUM (PAJSK) KPM SESI 2026
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                No. 1, Jalan Jurutera U1/23, Seksyen U1, Kawasan Perindustrian Hicom Glenmarie, 40150 Shah Alam, Selangor
              </p>
            </div>

            {printMode === 'single' ? (
              /* INDIVIDUAL STUDENT SLIP */
              <div className="space-y-6">
                
                {/* Meta Header */}
                <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">DOKUMEN RASMI: </span>
                    <strong className="text-slate-900 uppercase">SLIP KEPUTUSAN PENTAKSIRAN PAJSK & EKSTRA KURIKULUM</strong>
                  </div>
                  <div>
                    <span className="text-slate-500">Tarikh Cetakan: </span>
                    <strong className="text-slate-800">{todayStr}</strong>
                  </div>
                </div>

                {/* Student Biodata Box */}
                {selectedStudent && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-4 rounded-xl border border-slate-300 text-xs">
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Nama Murid</span>
                      <strong className="text-slate-900 text-sm">{selectedStudent.name}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">No Matrik</span>
                      <strong className="text-slate-800 font-mono text-sm">{selectedStudent.studentId}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Kelas</span>
                      <strong className="text-slate-800 text-sm">{selectedStudent.class}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px] uppercase font-bold">Jantina</span>
                      <strong className="text-slate-800 text-sm">{selectedStudent.gender || '-'}</strong>
                    </div>
                  </div>
                )}

                {/* Score Summary Banner */}
                <div className="p-5 bg-slate-900 text-white rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="text-xs uppercase font-bold text-indigo-400 tracking-wider">
                      Keputusan Keseluruhan PAJSK KPM (Maksimum 100%)
                    </span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-4xl font-black text-white">{currentBreakdown.finalScore100}</span>
                      <span className="text-xl text-slate-300 font-normal">/ 100 markah</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Purata 2 Unit Terbaik: <strong className="text-white">{currentBreakdown.bestUnitsAverage100}%</strong> + Bonus Ekstra: <strong className="text-emerald-400">+{currentBreakdown.ekstraBestScore} markah</strong>
                    </p>
                  </div>

                  <div className="text-center sm:text-right">
                    <div className={`px-4 py-2 rounded-xl border text-base font-black inline-block ${currentBreakdown.gradeColor}`}>
                      Gred {currentBreakdown.grade} ({currentBreakdown.gradeLabel})
                    </div>
                    <div className="text-[10px] text-slate-400 mt-1">
                      Penggredan Rasmi KPM
                    </div>
                  </div>
                </div>

                {/* Section 1: 3 Unit Kokurikulum Comparison & 2 Best Units */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                      BAHAGIAN 1: PENTAKSIRAN 3 UNIT KOKURIKULUM (AMBIL 2 TERBAIK)
                    </h4>
                    <span className="text-xs font-black text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded border border-indigo-200">
                      Purata 2 Terbaik: {currentBreakdown.bestUnitsAverage100}%
                    </span>
                  </div>

                  {/* 3 Units Table */}
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-bold">
                        <th className="border border-slate-300 p-2 text-center w-10">Unit</th>
                        <th className="border border-slate-300 p-2 text-left">Bidang Kokurikulum</th>
                        <th className="border border-slate-300 p-2 text-left">Nama Kelab / Sukan / Uniform</th>
                        <th className="border border-slate-300 p-2 text-center w-24">Markah Mentah (/110)</th>
                        <th className="border border-slate-300 p-2 text-center w-24">Tukar Skala (/100%)</th>
                        <th className="border border-slate-300 p-2 text-center w-36">Status Pengiraan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(['uniform', 'sports', 'club'] as const).map((unitKey, idx) => {
                        const unit = currentBreakdown.units[unitKey];
                        const isBest1 = currentBreakdown.bestUnits[0]?.type === unitKey;
                        const isBest2 = currentBreakdown.bestUnits[1]?.type === unitKey;
                        const isDropped = currentBreakdown.droppedUnit?.type === unitKey;

                        return (
                          <tr key={unitKey} className={`text-slate-800 ${isDropped ? 'bg-slate-50/70 text-slate-500' : 'bg-white font-medium'}`}>
                            <td className="border border-slate-300 p-2 text-center font-bold">
                              {unitKey === 'uniform' ? '(a)' : unitKey === 'sports' ? '(b)' : '(c)'}
                            </td>
                            <td className="border border-slate-300 p-2 font-semibold">
                              {unit.unitTitle}
                            </td>
                            <td className="border border-slate-300 p-2">
                              {unit.unitName || '-'}
                            </td>
                            <td className="border border-slate-300 p-2 text-center font-bold">
                              {unit.rawBorangTotal} / 110
                            </td>
                            <td className="border border-slate-300 p-2 text-center font-black text-indigo-700">
                              {unit.borangScore100}%
                            </td>
                            <td className="border border-slate-300 p-2 text-center">
                              {isBest1 && (
                                <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold text-[10px]">
                                  Terbaik 1 (Diambil)
                                </span>
                              )}
                              {isBest2 && (
                                <span className="inline-block px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-300 font-bold text-[10px]">
                                  Terbaik 2 (Diambil)
                                </span>
                              )}
                              {isDropped && (
                                <span className="inline-block px-2 py-0.5 rounded bg-slate-200 text-slate-600 font-semibold text-[10px]">
                                  Digugurkan (Ke-3)
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      <tr className="bg-indigo-50 font-black text-indigo-950">
                        <td colSpan={3} className="border border-slate-300 p-2 text-right">
                          PURATA 2 UNIT TERBAIK KOKURIKULUM:
                        </td>
                        <td colSpan={3} className="border border-slate-300 p-2 text-left font-mono text-[11px]">
                          ({currentBreakdown.bestUnits[0]?.borangScore100}% + {currentBreakdown.bestUnits[1]?.borangScore100}%) &divide; 2 = <strong className="text-sm text-indigo-900">{currentBreakdown.bestUnitsAverage100}%</strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Component Breakdown Table of the Primary Unit */}
                  <div className="pt-1">
                    <div className="text-[11px] font-bold text-slate-700 mb-1">
                      Pecahan 6 Komponen Unit Terbaik ({currentBreakdown.bestUnits[0]?.unitTitle}):
                    </div>
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-slate-800 font-bold text-[11px]">
                          <th className="border border-slate-300 p-1.5 text-center w-8">Bil</th>
                          <th className="border border-slate-300 p-1.5 text-left">Komponen Pentaksiran</th>
                          <th className="border border-slate-300 p-1.5 text-center w-24">Maks</th>
                          <th className="border border-slate-300 p-1.5 text-center w-24">Markah</th>
                          <th className="border border-slate-300 p-1.5 text-left">Kriteria / Catatan</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="text-slate-800">
                          <td className="border border-slate-300 p-1.5 text-center font-bold">1</td>
                          <td className="border border-slate-300 p-1.5 font-semibold">Kehadiran Aktiviti Perjumpaan</td>
                          <td className="border border-slate-300 p-1.5 text-center">40m</td>
                          <td className="border border-slate-300 p-1.5 text-center font-black text-indigo-700">{currentBreakdown.attendanceScore}</td>
                          <td className="border border-slate-300 p-1.5 text-[11px] text-slate-600">{currentBreakdown.attendanceSessions} / 12 Perjumpaan (1 = 3.33m)</td>
                        </tr>
                        <tr className="text-slate-800">
                          <td className="border border-slate-300 p-1.5 text-center font-bold">2</td>
                          <td className="border border-slate-300 p-1.5 font-semibold">Jawatan Disandang</td>
                          <td className="border border-slate-300 p-1.5 text-center">10m</td>
                          <td className="border border-slate-300 p-1.5 text-center font-black text-indigo-700">{currentBreakdown.positionScore}</td>
                          <td className="border border-slate-300 p-1.5 text-[11px] text-slate-600">{currentBreakdown.positionName || 'Jawatan Unit'}</td>
                        </tr>
                        <tr className="text-slate-800">
                          <td className="border border-slate-300 p-1.5 text-center font-bold">3</td>
                          <td className="border border-slate-300 p-1.5 font-semibold">Peringkat Penyertaan</td>
                          <td className="border border-slate-300 p-1.5 text-center">20m</td>
                          <td className="border border-slate-300 p-1.5 text-center font-black text-indigo-700">{currentBreakdown.participationLevel}</td>
                          <td className="border border-slate-300 p-1.5 text-[11px] text-slate-600">
                            {currentBreakdown.participationLevelName} ({currentBreakdown.participationTypeName})
                          </td>
                        </tr>
                        <tr className="text-slate-800">
                          <td className="border border-slate-300 p-1.5 text-center font-bold">4</td>
                          <td className="border border-slate-300 p-1.5 font-semibold">Tahap Pencapaian</td>
                          <td className="border border-slate-300 p-1.5 text-center">20m</td>
                          <td className="border border-slate-300 p-1.5 text-center font-black text-indigo-700">{currentBreakdown.achievementLevel}</td>
                          <td className="border border-slate-300 p-1.5 text-[11px] text-slate-600">
                            {currentBreakdown.achievementRankName} (Peringkat {currentBreakdown.achievementLevelName})
                          </td>
                        </tr>
                        <tr className="text-slate-800">
                          <td className="border border-slate-300 p-1.5 text-center font-bold">5</td>
                          <td className="border border-slate-300 p-1.5 font-semibold">Komitmen (*Pilih 4 Sahaja)</td>
                          <td className="border border-slate-300 p-1.5 text-center">10m</td>
                          <td className="border border-slate-300 p-1.5 text-center font-black text-indigo-700">{currentBreakdown.commitmentScore}</td>
                          <td className="border border-slate-300 p-1.5 text-[11px] text-slate-600">Dinilai berdasarkan 4 kualiti & sikap murid</td>
                        </tr>
                        <tr className="text-slate-800">
                          <td className="border border-slate-300 p-1.5 text-center font-bold">6</td>
                          <td className="border border-slate-300 p-1.5 font-semibold">Khidmat Sumbangan</td>
                          <td className="border border-slate-300 p-1.5 text-center">10m</td>
                          <td className="border border-slate-300 p-1.5 text-center font-black text-indigo-700">{currentBreakdown.serviceScore}</td>
                          <td className="border border-slate-300 p-1.5 text-[11px] text-slate-600">{currentBreakdown.serviceName}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 2: Borang Ekstra Kurikulum Table */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>BAHAGIAN 2: BORANG EKSTRA KURIKULUM (BONUS HAD MAKSIMUM 10 MARKAH)</span>
                    </h4>
                    <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Markah Terbaik: +{currentBreakdown.ekstraBestScore} Markah
                    </span>
                  </div>
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 font-bold">
                        <th className="border border-slate-300 p-2 text-center w-10">Bil</th>
                        <th className="border border-slate-300 p-2 text-left">Komponen Ekstra Kurikulum</th>
                        <th className="border border-slate-300 p-2 text-center w-28">Skor Dicapai</th>
                        <th className="border border-slate-300 p-2 text-left">Penerangan / Peringkat</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center">1</td>
                        <td className="border border-slate-300 p-2 font-semibold">Perkhidmatan Sekolah (10m)</td>
                        <td className="border border-slate-300 p-2 text-center font-bold">{currentBreakdown.ekstraPerkhidmatan} m</td>
                        <td className="border border-slate-300 p-2 text-[11px] text-slate-600">{currentBreakdown.ekstraPerkhidmatanName || 'Jawatan Badan Perkhidmatan Sekolah'}</td>
                      </tr>
                      <tr className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center">2</td>
                        <td className="border border-slate-300 p-2 font-semibold">Anugerah Khas / Pengiktirafan (10m)</td>
                        <td className="border border-slate-300 p-2 text-center font-bold">{currentBreakdown.ekstraAnugerahKhas} m</td>
                        <td className="border border-slate-300 p-2 text-[11px] text-slate-600">{currentBreakdown.ekstraAnugerahKhasName || 'Pengiktirafan / Anugerah'}</td>
                      </tr>
                      <tr className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center">3</td>
                        <td className="border border-slate-300 p-2 font-semibold">Khidmat Masyarakat (10m)</td>
                        <td className="border border-slate-300 p-2 text-center font-bold">
                          {currentBreakdown.ekstraKhidmatMasyarakat ?? currentBreakdown.ekstraKhidmatSumbangan} m
                        </td>
                        <td className="border border-slate-300 p-2 text-[11px] text-slate-600">
                          {currentBreakdown.ekstraKhidmatSelectedActivities && currentBreakdown.ekstraKhidmatSelectedActivities.length > 0 ? (
                            <div>
                              <span className="font-bold text-slate-700">
                                {currentBreakdown.ekstraKhidmatSelectedActivities.length} Aktiviti Terpilih ({currentBreakdown.ekstraKhidmatSelectedActivities.length * 2} Markah):
                              </span>
                              <div className="mt-0.5 space-y-0.5 text-[10px]">
                                {currentBreakdown.ekstraKhidmatSelectedActivities.map((act, aIdx) => (
                                  <div key={aIdx} className="flex items-center gap-1">
                                    <span className="w-3 text-slate-400">{aIdx + 1}.</span>
                                    <span>{act}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ) : (
                            currentBreakdown.ekstraKhidmatMasyarakatName || 'Aktiviti Khidmat Masyarakat'
                          )}
                        </td>
                      </tr>
                      <tr className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center">4</td>
                        <td className="border border-slate-300 p-2 font-semibold">Program NILAM (10m)</td>
                        <td className="border border-slate-300 p-2 text-center font-bold">{currentBreakdown.ekstraNilam} m</td>
                        <td className="border border-slate-300 p-2 text-[11px] text-slate-600">{currentBreakdown.ekstraNilamName || 'Tahap NILAM Sekolah/Daerah/Negeri'}</td>
                      </tr>
                      <tr className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center">5</td>
                        <td className="border border-slate-300 p-2 font-semibold">Program Khas / TIMSS / PISA / Lain-lain (10m)</td>
                        <td className="border border-slate-300 p-2 text-center font-bold">{currentBreakdown.ekstraProgramKhas} m</td>
                        <td className="border border-slate-300 p-2 text-[11px] text-slate-600">{currentBreakdown.ekstraProgramKhasName || 'Program Khas'}</td>
                      </tr>
                      <tr className="bg-emerald-50 font-black text-emerald-950">
                        <td colSpan={2} className="border border-slate-300 p-2 text-right">MARKAH BONUS EKSTRA KURIKULUM DIAMBIL:</td>
                        <td className="border border-slate-300 p-2 text-center text-sm text-emerald-800">+{currentBreakdown.ekstraBestScore} m</td>
                        <td className="border border-slate-300 p-2 text-[11px] font-bold text-emerald-900">
                          Diambil 1 markah tertinggi daripada 5 komponen di atas
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Final Total Calculation Card */}
                <div className="p-4 bg-slate-50 rounded-xl border-2 border-indigo-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-800 uppercase tracking-wide">Pengiraan Markah Keseluruhan:</span>
                    <p className="text-slate-600 mt-0.5 font-mono">
                      Purata 2 Unit Terbaik (<strong>{currentBreakdown.bestUnitsAverage100}%</strong>) + Bonus Ekstra Kurikulum (<strong>+{currentBreakdown.ekstraBestScore}%</strong>) = <strong className="text-indigo-700 text-sm">{currentBreakdown.finalScore100}%</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-600">Gred Akhir:</span>
                    <span className={`px-3 py-1 rounded-lg border font-black text-sm ${currentBreakdown.gradeColor}`}>
                      Gred {currentBreakdown.grade} ({currentBreakdown.gradeLabel})
                    </span>
                  </div>
                </div>

                {/* KPM Grading Reference */}
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 space-y-1">
                  <span className="font-bold text-slate-800">Skala Penggredan Rasmi PAJSK KPM (Peratusan 100%):</span>
                  <div className="grid grid-cols-5 gap-2 pt-1 font-medium text-center">
                    <span className="text-emerald-800 bg-emerald-50/70 p-1 rounded border border-emerald-200">Gred A: 80 - 100%</span>
                    <span className="text-indigo-800 bg-indigo-50/70 p-1 rounded border border-indigo-200">Gred B: 60 - 79.99%</span>
                    <span className="text-amber-800 bg-amber-50/70 p-1 rounded border border-amber-200">Gred C: 40 - 59.99%</span>
                    <span className="text-orange-800 bg-orange-50/70 p-1 rounded border border-orange-200">Gred D: 20 - 39.99%</span>
                    <span className="text-rose-800 bg-rose-50/70 p-1 rounded border border-rose-200">Gred E: 0 - 19.99%</span>
                  </div>
                </div>

              </div>
            ) : (
              /* SUMMARY TABLE OF ALL STUDENTS */
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 font-medium">DOKUMEN RASMI: </span>
                    <strong className="text-slate-900 uppercase">LEMBARAN RUMUSAN MARKAH PAJSK KOKURIKULUM</strong>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Kelas: <strong className="text-slate-700">{selectedClass === 'ALL' ? 'Semua Kelas (Tahun 3 - 6)' : selectedClass}</strong> | 
                      Jumlah Murid: <strong className="text-indigo-700">{studentsSummaryList.length} orang</strong>
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-500">Tarikh Cetakan: </span>
                    <strong className="text-slate-800">{todayStr}</strong>
                  </div>
                </div>

                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 font-bold">
                      <th className="border border-slate-300 p-2 text-center w-10">Bil</th>
                      <th className="border border-slate-300 p-2 text-left">Nama Murid</th>
                      <th className="border border-slate-300 p-2 text-center w-20">No Matrik</th>
                      <th className="border border-slate-300 p-2 text-center w-16">Kelas</th>
                      <th className="border border-slate-300 p-2 text-center w-20">Borang (/110)</th>
                      <th className="border border-slate-300 p-2 text-center w-20">Borang (100%)</th>
                      <th className="border border-slate-300 p-2 text-center w-20">Ekstra (+m)</th>
                      <th className="border border-slate-300 p-2 text-center w-24">Jumlah Akhir</th>
                      <th className="border border-slate-300 p-2 text-center w-16">Gred</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentsSummaryList.map((item, idx) => (
                      <tr key={item.student.id} className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center font-medium">{idx + 1}</td>
                        <td className="border border-slate-300 p-2 font-bold">{item.student.name}</td>
                        <td className="border border-slate-300 p-2 text-center font-mono text-[11px] text-slate-600">{item.student.studentId}</td>
                        <td className="border border-slate-300 p-2 text-center font-semibold text-slate-800">{item.student.class}</td>
                        <td className="border border-slate-300 p-2 text-center font-mono">{item.breakdown.rawBorangTotal}</td>
                        <td className="border border-slate-300 p-2 text-center font-medium">{item.breakdown.borangScore100}%</td>
                        <td className="border border-slate-300 p-2 text-center font-medium text-emerald-700">+{item.breakdown.ekstraBestScore}</td>
                        <td className="border border-slate-300 p-2 text-center font-black text-indigo-700 text-xs">
                          {item.breakdown.finalScore100}%
                        </td>
                        <td className="border border-slate-300 p-2 text-center font-bold">
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] border ${item.breakdown.gradeColor}`}>
                            {item.breakdown.grade}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Official Signatures Section */}
            <div className="grid grid-cols-2 gap-8 pt-10 mt-8 text-xs text-slate-800 border-t border-slate-300">
              <div className="space-y-12">
                <p className="font-semibold">Disediakan Oleh:</p>
                <div>
                  <div className="border-b border-slate-800 w-48 mb-1"></div>
                  <p className="font-bold text-slate-900">Guru Penasihat / Pentaksir PAJSK</p>
                  <p className="text-[11px] text-slate-500">Sekolah Tinta Glenmarie</p>
                </div>
              </div>

              <div className="space-y-12 text-right flex flex-col items-end">
                <p className="font-semibold">Disahkan Oleh:</p>
                <div className="text-right">
                  <div className="border-b border-slate-800 w-48 mb-1 ml-auto"></div>
                  <p className="font-bold text-slate-900">Penolong Kanan Kokurikulum</p>
                  <p className="text-[11px] text-slate-500">Sekolah Tinta Glenmarie</p>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Modal Footer (Hidden on Print) */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            Tutup
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Sekarang</span>
          </button>
        </div>

      </div>
    </div>
  );
};
