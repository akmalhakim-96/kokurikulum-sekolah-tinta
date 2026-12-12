import React, { useState, useMemo } from 'react';
import { StudentAchievementRecord, SchoolLevel, Student } from '../types';
import { Printer, X, School, ArrowUpDown, Trophy, User } from 'lucide-react';
import { sortAchievementsList, compareClasses } from '../utils/sortingUtils';

interface PrintAchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  achievements: StudentAchievementRecord[];
  students?: Student[];
  schoolName?: string;
  badgeText?: string;
}

interface StudentGroup {
  studentKey: string;
  studentName: string;
  studentClass: string;
  studentLevel?: string;
  records: StudentAchievementRecord[];
}

export const PrintAchievementsModal: React.FC<PrintAchievementsModalProps> = ({
  isOpen,
  onClose,
  achievements,
  students = [],
  schoolName = 'SEKOLAH TINTA',
  badgeText = 'GLENMARIE'
}) => {
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [studentFilter, setStudentFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'class-asc' | 'student-asc' | 'event-level' | 'achievement' | 'date-desc'>('class-asc');

  // Extract unique classes
  const classes = useMemo(() => {
    const set = new Set<string>();
    achievements.forEach(a => {
      if (a.studentClass && a.studentClass.trim()) set.add(a.studentClass.trim());
    });
    return Array.from(set).sort(compareClasses);
  }, [achievements]);

  // Extract unique students with records
  const uniqueStudentsList = useMemo(() => {
    const map = new Map<string, { name: string; class: string }>();
    achievements.forEach(a => {
      if (a.studentName && a.studentName.trim()) {
        const key = a.studentName.trim();
        if (!map.has(key)) {
          map.set(key, { name: a.studentName.trim(), class: a.studentClass || '' });
        }
      }
    });

    // Also include students prop if available
    students.forEach(s => {
      if (s.name && !map.has(s.name.trim())) {
        map.set(s.name.trim(), { name: s.name.trim(), class: s.class || '' });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'ms'));
  }, [achievements, students]);

  const achievementsToPrint = useMemo(() => {
    let list = [...achievements];

    if (studentFilter !== 'ALL') {
      list = list.filter(a => a.studentName.trim().toLowerCase() === studentFilter.trim().toLowerCase());
    }

    if (levelFilter !== 'ALL') {
      list = list.filter(a => a.participationLevel === levelFilter);
    }

    if (categoryFilter !== 'ALL') {
      list = list.filter(a => a.category === categoryFilter);
    }

    if (classFilter !== 'ALL') {
      list = list.filter(a => a.studentClass === classFilter);
    }

    return sortAchievementsList(list, sortBy);
  }, [achievements, studentFilter, levelFilter, categoryFilter, classFilter, sortBy]);

  // Group achievements by student so the student's name is NOT repeated across rows
  const groupedStudents = useMemo(() => {
    const groups: StudentGroup[] = [];
    const map = new Map<string, StudentGroup>();

    achievementsToPrint.forEach(item => {
      const key = `${item.studentName.trim()}__${item.studentClass?.trim() || ''}`;
      if (!map.has(key)) {
        const grp: StudentGroup = {
          studentKey: key,
          studentName: item.studentName,
          studentClass: item.studentClass || '-',
          studentLevel: item.studentLevel,
          records: []
        };
        map.set(key, grp);
        groups.push(grp);
      }
      map.get(key)!.records.push(item);
    });

    return groups;
  }, [achievementsToPrint]);

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  const todayStr = new Date().toLocaleDateString('ms-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  const isSingleStudent = studentFilter !== 'ALL';
  const selectedStudentProfile = isSingleStudent && groupedStudents.length > 0 ? groupedStudents[0] : null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:shadow-none print:border-none print:w-full">
        
        {/* Modal Header (Hidden on Print) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h3 className="font-black text-sm sm:text-base">Pratonton Cetakan Rekod Pelibatan & Pencapaian Murid</h3>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {/* Pilihan Mengikut Murid (Penambahan) */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                <span>Pilih Murid (Individu / Semua):</span>
              </label>
              <select
                value={studentFilter}
                onChange={(e) => setStudentFilter(e.target.value)}
                className="w-full text-xs p-2 rounded-xl border border-indigo-300 focus:ring-2 focus:ring-indigo-500 bg-indigo-50/40 font-bold text-indigo-950 truncate"
              >
                <option value="ALL">Semua Murid (Gabungan Berkelompok)</option>
                {uniqueStudentsList.map(s => (
                  <option key={s.name} value={s.name}>
                    {s.name} {s.class ? `(${s.class})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Pilihan Kelas */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Tapis Kelas:</label>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="w-full text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Kelas</option>
                {classes.map(cls => (
                  <option key={cls} value={cls}>Kelas {cls}</option>
                ))}
              </select>
            </div>

            {/* Pilihan Peringkat */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Peringkat Acara:</label>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value)}
                className="w-full text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Peringkat</option>
                <option value="Antarabangsa">Antarabangsa</option>
                <option value="Kebangsaan">Kebangsaan</option>
                <option value="Negeri">Negeri</option>
                <option value="Daerah / Zon">Daerah / Zon</option>
                <option value="Sekolah">Sekolah</option>
              </select>
            </div>

            {/* Pilihan Kategori */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Kategori Kokurikulum:</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="Sukan & Permainan">Sukan & Permainan</option>
                <option value="Unit Beruniform">Unit Beruniform</option>
                <option value="Kelab & Persatuan">Kelab & Persatuan</option>
                <option value="Lain-lain">Lain-lain</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
            {/* Susunan / Sorting */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                <span>Susunan:</span>
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium text-slate-900"
              >
                <option value="class-asc">Kelas (Tahun 3 &rarr; 6) &rarr; Nama A-Z</option>
                <option value="student-asc">Nama Murid (A to Z)</option>
                <option value="event-level">Peringkat (Antarabangsa &rarr; Sekolah)</option>
                <option value="achievement">Pencapaian (Tempat 1 &rarr; 5 &rarr; Penyertaan)</option>
                <option value="date-desc">Tahun / Tarikh Terkini</option>
              </select>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600">
                {groupedStudents.length} Murid &bull; <strong className="text-indigo-700">{achievementsToPrint.length}</strong> Rekod
              </span>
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
              <p className="text-xs text-slate-600 tracking-wide uppercase">
                {isSingleStudent ? 'SLIP PENGLIBATAN & PENCAPAIAN KOKURIKULUM INDIVIDU MURID' : 'REKOD PENGLIBATAN & PENCAPAIAN KOKURIKULUM MURID (KOMPILASI DISATUKAN)'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                No. 1, Jalan Jurutera U1/23, Seksyen U1, Kawasan Perindustrian Hicom Glenmarie, 40150 Shah Alam, Selangor
              </p>
            </div>

            {/* Single Student Profile Banner (If printing individual student) */}
            {isSingleStudent && selectedStudentProfile && (
              <div className="bg-indigo-50/70 border border-indigo-200 p-4 rounded-xl mb-5 text-xs text-slate-800 flex flex-col sm:flex-row justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] text-indigo-700 font-bold uppercase tracking-wider">Maklumat Murid:</div>
                  <div className="text-base font-black text-slate-900">{selectedStudentProfile.studentName}</div>
                  <div className="text-xs text-slate-600 font-medium">
                    Kelas: <strong className="text-slate-900">{selectedStudentProfile.studentClass}</strong>
                    {selectedStudentProfile.studentLevel && (
                      <span className="ml-3 text-slate-500">Peringkat: <strong className="text-slate-700">{selectedStudentProfile.studentLevel}</strong></span>
                    )}
                  </div>
                </div>
                <div className="sm:text-right space-y-1">
                  <div className="text-[11px] text-slate-500">Jumlah Penyertaan / Rekod:</div>
                  <div className="text-lg font-black text-indigo-700">{selectedStudentProfile.records.length} Aktiviti</div>
                  <div className="text-[11px] text-slate-500">Tarikh Cetakan: <strong className="text-slate-800">{todayStr}</strong></div>
                </div>
              </div>
            )}

            {/* Document Meta Information (For full or multi student compilation) */}
            {!isSingleStudent && (
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs mb-5 gap-2">
                <div>
                  <span className="text-slate-500">DOKUMEN RASMI: </span>
                  <strong className="text-slate-900 uppercase">
                    LEMBARAN PENGLIBATAN & PENCAPAIAN MENGIKUT MURID
                  </strong>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Kelas: <strong className="text-slate-700">{classFilter === 'ALL' ? 'Semua Kelas (Tahun 3 - 6)' : classFilter}</strong> | 
                    Peringkat: <strong className="text-slate-700">{levelFilter === 'ALL' ? 'Semua Peringkat' : levelFilter}</strong> | 
                    Kategori: <strong className="text-slate-700">{categoryFilter === 'ALL' ? 'Semua Kategori' : categoryFilter}</strong>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-slate-500">Tarikh Cetakan: </span>
                  <span className="font-semibold text-slate-800">{todayStr}</span>
                </div>
              </div>
            )}

            {/* Grouped Achievements Table - Student name appears once per student */}
            <table className="w-full text-xs border-collapse mb-6">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold">
                  <th className="border border-slate-300 p-2 text-center w-10">Bil</th>
                  <th className="border border-slate-300 p-2 text-left w-52 sm:w-60">Nama Murid & Kelas</th>
                  <th className="border border-slate-300 p-2 text-center w-10">No</th>
                  <th className="border border-slate-300 p-2 text-left">Nama Aktiviti / Pertandingan</th>
                  <th className="border border-slate-300 p-2 text-center w-24">Peringkat</th>
                  <th className="border border-slate-300 p-2 text-center w-28">Pencapaian</th>
                  <th className="border border-slate-300 p-2 text-center w-16">Tahun</th>
                  <th className="border border-slate-300 p-2 text-center w-20">Pengesahan</th>
                </tr>
              </thead>
              <tbody>
                {groupedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border border-slate-300 p-8 text-center text-slate-400">
                      Tiada rekod pelibatan dan pencapaian ditemui untuk kriteria ini.
                    </td>
                  </tr>
                ) : (
                  groupedStudents.map((group, groupIdx) => {
                    return group.records.map((rec, recIdx) => (
                      <tr 
                        key={rec.id} 
                        className={`text-slate-800 ${recIdx === 0 ? 'border-t-2 border-slate-400' : ''}`}
                      >
                        {/* Student Name & Class cell spanned across all records for this student */}
                        {recIdx === 0 && (
                          <>
                            <td 
                              rowSpan={group.records.length} 
                              className="border border-slate-300 p-2.5 text-center font-bold bg-slate-50/50 align-top text-xs"
                            >
                              {groupIdx + 1}
                            </td>
                            <td 
                              rowSpan={group.records.length} 
                              className="border border-slate-300 p-2.5 bg-slate-50/50 align-top"
                            >
                              <div className="font-black text-slate-900 text-xs">{group.studentName}</div>
                              <div className="text-[11px] text-slate-600 mt-0.5">
                                Kelas: <strong className="text-slate-800">{group.studentClass}</strong>
                              </div>
                              <div className="mt-1.5 inline-block text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                {group.records.length} rekod aktiviti
                              </div>
                            </td>
                          </>
                        )}
                        
                        {/* Activity rows under this student */}
                        <td className="border border-slate-300 p-2 text-center text-[11px] font-mono text-slate-500">
                          {recIdx + 1}
                        </td>
                        <td className="border border-slate-300 p-2 font-medium">
                          <div className="font-bold text-slate-900 text-xs">{rec.activityName}</div>
                          <div className="text-[10px] text-slate-500 font-medium">{rec.category}</div>
                          {rec.notes && <div className="text-[10px] text-slate-600 italic mt-0.5">{rec.notes}</div>}
                        </td>
                        <td className="border border-slate-300 p-2 text-center">
                          <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 border border-slate-200">
                            {rec.participationLevel}
                          </span>
                          {rec.participationType && (
                            <div className="text-[9px] text-slate-600 font-semibold mt-0.5">
                              {rec.participationType === 'Penglibatan 1' ? '(Penglibatan 1 - Atlet/Utama)' :
                               rec.participationType === 'Penglibatan 2' ? '(Penglibatan 2 - Sokongan/Teknikal)' :
                               rec.participationType === 'Penglibatan 3' ? '(Penglibatan 3 - Penyokong)' : `(${rec.participationType})`}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 p-2 text-center font-bold">
                          <span className={`inline-block px-2 py-0.5 rounded text-[11px] border ${
                            rec.achievement.includes('Pertama') ? 'bg-amber-100 text-amber-900 border-amber-300' :
                            rec.achievement.includes('Kedua') ? 'bg-slate-200 text-slate-800 border-slate-400' :
                            rec.achievement.includes('Ketiga') ? 'bg-orange-100 text-orange-900 border-orange-300' :
                            'bg-slate-50 text-slate-700 border-slate-200'
                          }`}>
                            {rec.achievement}
                          </span>
                        </td>
                        <td className="border border-slate-300 p-2 text-center font-mono text-[11px]">
                          {rec.year || rec.date || '2026'}
                        </td>
                        
                        {/* Signature block spanned per student */}
                        {recIdx === 0 && (
                          <td 
                            rowSpan={group.records.length} 
                            className="border border-slate-300 p-2 text-center align-middle bg-slate-50/20"
                          >
                            <div className="w-12 h-6 border-b border-dashed border-slate-300 mx-auto"></div>
                          </td>
                        )}
                      </tr>
                    ));
                  })
                )}
              </tbody>
            </table>

            {/* Official Signatures Section */}
            <div className="grid grid-cols-2 gap-8 pt-12 mt-8 text-xs text-slate-800 border-t border-slate-300">
              <div className="space-y-12">
                <p className="font-semibold">Disediakan Oleh:</p>
                <div>
                  <div className="border-b border-slate-800 w-48 mb-1"></div>
                  <p className="font-bold text-slate-900">Guru Penasihat / Pengurus Pasukan</p>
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
