import React, { useState, useMemo } from 'react';
import { Student, SchoolLevel, ScheduleItem, AttendanceStatus } from '../types';
import { Printer, X, School, ArrowUpDown, CheckSquare, Users } from 'lucide-react';
import { sortStudentsList, compareClasses } from '../utils/sortingUtils';

interface PrintAttendanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  activeSchedule?: ScheduleItem | null;
  currentCategory?: string;
  levelFilter?: SchoolLevel;
}

export const PrintAttendanceModal: React.FC<PrintAttendanceModalProps> = ({
  isOpen,
  onClose,
  students,
  activeSchedule,
  currentCategory = 'Kokurikulum',
  levelFilter = 'ALL'
}) => {
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'class-asc' | 'name-asc' | 'name-desc' | 'id-asc' | 'status'>('class-asc');

  // Unique classes - sorted Year 3 -> Year 6
  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach(s => {
      if (s.class && s.class.trim()) set.add(s.class.trim());
    });
    return Array.from(set).sort(compareClasses);
  }, [students]);

  // Unique units
  const units = useMemo(() => {
    const set = new Set<string>();
    const cat = activeSchedule?.category;
    students.forEach(s => {
      if (cat === 'Unit Beruniform' && s.uniform) set.add(s.uniform.trim());
      else if (cat === 'Sukan & Permainan' && s.sports) set.add(s.sports.trim());
      else if (cat === 'Kelab & Persatuan' && s.club) set.add(s.club.trim());
      else {
        if (s.uniform) set.add(s.uniform.trim());
        if (s.sports) set.add(s.sports.trim());
        if (s.club) set.add(s.club.trim());
      }
    });
    return Array.from(set).sort();
  }, [students, activeSchedule]);

  // Quick lookup for attendance of this schedule
  const attendanceMap = useMemo(() => {
    const map: Record<string, AttendanceStatus> = {};
    if (!activeSchedule) return map;
    students.forEach(s => {
      if (s.attendance && s.attendance[activeSchedule.id]) {
        map[s.id] = s.attendance[activeSchedule.id];
      }
    });
    return map;
  }, [students, activeSchedule]);

  // Filter & sort students
  const studentsToPrint = useMemo(() => {
    let list = [...students];

    if (levelFilter !== 'ALL') {
      list = list.filter(s => s.level === levelFilter);
    }

    if (selectedClass !== 'ALL') {
      list = list.filter(s => s.class === selectedClass);
    }

    if (selectedUnit !== 'ALL') {
      list = list.filter(s => 
        s.uniform === selectedUnit || s.sports === selectedUnit || s.club === selectedUnit
      );
    }

    if (sortBy === 'status') {
      const statusWeight: Record<string, number> = {
        'HADIR': 1,
        'BERSEBAB': 2,
        'TIDAK_HADIR': 3
      };
      return list.sort((a, b) => {
        const sA = statusWeight[attendanceMap[a.id] || ''] || 4;
        const sB = statusWeight[attendanceMap[b.id] || ''] || 4;
        if (sA !== sB) return sA - sB;
        return compareClasses(a.class, b.class) || a.name.localeCompare(b.name);
      });
    }

    return sortStudentsList(list, sortBy);
  }, [students, levelFilter, selectedClass, selectedUnit, sortBy, attendanceMap]);

  // Statistics
  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let excused = 0;

    studentsToPrint.forEach(s => {
      const st = attendanceMap[s.id];
      if (st === 'HADIR') present++;
      else if (st === 'TIDAK_HADIR') absent++;
      else if (st === 'BERSEBAB') excused++;
    });

    const total = studentsToPrint.length;
    const markedTotal = present + absent + excused;
    const rate = markedTotal > 0 ? Math.round((present / markedTotal) * 100) : (total > 0 ? 0 : 100);
    return { present, absent, excused, total, rate };
  }, [studentsToPrint, attendanceMap]);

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
            <CheckSquare className="w-5 h-5 text-emerald-400" />
            <h3 className="font-black text-sm sm:text-base">Pratonton Cetakan Rekod Kehadiran Kokurikulum</h3>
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
            {/* Activity info */}
            <div className="flex flex-wrap items-center gap-3">
              {activeSchedule && (
                <div className="text-xs bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-300 font-semibold text-slate-800">
                  Aktiviti: <strong className="text-indigo-700">{activeSchedule.title}</strong> ({activeSchedule.date})
                </div>
              )}

              <span className="text-xs font-semibold text-slate-600 ml-2">Unit:</span>
              <select
                value={selectedUnit}
                onChange={(e) => setSelectedUnit(e.target.value)}
                className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium max-w-[170px] truncate"
              >
                <option value="ALL">Semua Unit</option>
                {units.map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>

              <span className="text-xs font-semibold text-slate-600 ml-2">Kelas:</span>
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
                <option value="name-asc">Nama Murid (A to Z)</option>
                <option value="name-desc">Nama Murid (Z to A)</option>
                <option value="status">Status (Hadir &rarr; Bersebab &rarr; Tidak Hadir)</option>
                <option value="id-asc">No Matrik Murid</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">
                Jumlah: <strong className="text-indigo-700">{studentsToPrint.length}</strong> murid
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
                BORANG REKOD KEHADIRAN AKTIVITI KOKURIKULUM SESI 2026
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                No. 1, Jalan Jurutera U1/23, Seksyen U1, Kawasan Perindustrian Hicom Glenmarie, 40150 Shah Alam, Selangor
              </p>
            </div>

            {/* Document Meta Information */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs mb-4 gap-2">
              <div>
                <span className="text-slate-500">DOKUMEN RASMI: </span>
                <strong className="text-slate-900 uppercase">
                  {activeSchedule ? `LEMBARAN KEHADIRAN: ${activeSchedule.title}` : 'LEMBARAN KEHADIRAN KOKURIKULUM'}
                </strong>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Unit: <strong className="text-slate-700">{selectedUnit === 'ALL' ? 'Semua Unit' : selectedUnit}</strong> | 
                  Kelas: <strong className="text-slate-700">{selectedClass === 'ALL' ? 'Semua Kelas (Tahun 3 - 6)' : selectedClass}</strong>
                  {activeSchedule && (
                    <span> | Tarikh Sesi: <strong className="text-slate-700">{activeSchedule.date}</strong> | Tempat: <strong className="text-slate-700">{activeSchedule.venue || '-'}</strong></span>
                  )}
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-slate-500">Tarikh Cetakan: </span>
                <span className="font-semibold text-slate-800">{todayStr}</span>
              </div>
            </div>

            {/* Attendance Summary Strip */}
            <div className="grid grid-cols-4 gap-3 mb-5 text-center text-xs">
              <div className="p-2.5 rounded-lg border border-slate-200 bg-slate-50">
                <span className="text-[10px] text-slate-500 font-bold uppercase block">Jumlah Murid</span>
                <span className="text-base font-black text-slate-800">{stats.total} orang</span>
              </div>
              <div className="p-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-900">
                <span className="text-[10px] text-emerald-700 font-bold uppercase block">Hadir</span>
                <span className="text-base font-black text-emerald-700">{stats.present} orang</span>
              </div>
              <div className="p-2.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-900">
                <span className="text-[10px] text-rose-700 font-bold uppercase block">Tidak Hadir</span>
                <span className="text-base font-black text-rose-700">{stats.absent} orang</span>
              </div>
              <div className="p-2.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-900">
                <span className="text-[10px] text-indigo-700 font-bold uppercase block">Peratus Kehadiran</span>
                <span className="text-base font-black text-indigo-700">{stats.rate}%</span>
              </div>
            </div>

            {/* Attendance Table */}
            <table className="w-full text-xs border-collapse mb-6">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold">
                  <th className="border border-slate-300 p-2 text-center w-10">Bil</th>
                  <th className="border border-slate-300 p-2 text-left">Nama Murid</th>
                  <th className="border border-slate-300 p-2 text-center w-24">No Matrik</th>
                  <th className="border border-slate-300 p-2 text-center w-28">Kelas</th>
                  <th className="border border-slate-300 p-2 text-left">Unit Kokurikulum</th>
                  <th className="border border-slate-300 p-2 text-center w-28">Status Kehadiran</th>
                  <th className="border border-slate-300 p-2 text-center w-24">Tandatangan</th>
                </tr>
              </thead>
              <tbody>
                {studentsToPrint.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="border border-slate-300 p-6 text-center text-slate-400">
                      Tiada rekod murid ditemui untuk kriteria ini.
                    </td>
                  </tr>
                ) : (
                  studentsToPrint.map((s, idx) => {
                    const status = attendanceMap[s.id];
                    let statusLabel = 'Belum Ditanda';
                    let statusBg = 'text-slate-400 italic font-medium';
                    if (status === 'HADIR') {
                      statusLabel = 'Hadir';
                      statusBg = 'text-emerald-700 font-bold';
                    } else if (status === 'TIDAK_HADIR') {
                      statusLabel = 'Tidak Hadir';
                      statusBg = 'text-rose-700 font-bold';
                    } else if (status === 'BERSEBAB') {
                      statusLabel = 'Bersebab';
                      statusBg = 'text-amber-700 font-bold';
                    }

                    return (
                      <tr key={s.id} className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center font-medium">{idx + 1}</td>
                        <td className="border border-slate-300 p-2 font-bold">{s.name}</td>
                        <td className="border border-slate-300 p-2 text-center font-mono text-[11px] text-slate-600">{s.studentId}</td>
                        <td className="border border-slate-300 p-2 text-center font-semibold text-slate-800">{s.class}</td>
                        <td className="border border-slate-300 p-2 text-[11px]">{s.club || s.sports || s.uniform || '-'}</td>
                        <td className={`border border-slate-300 p-2 text-center text-xs ${statusBg}`}>
                          {statusLabel}
                        </td>
                        <td className="border border-slate-300 p-2 text-center"></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Official Signatures Section */}
            <div className="grid grid-cols-2 gap-8 pt-12 mt-8 text-xs text-slate-800 border-t border-slate-300">
              <div className="space-y-12">
                <p className="font-semibold">Dicatat & Disemak Oleh:</p>
                <div>
                  <div className="border-b border-slate-800 w-48 mb-1"></div>
                  <p className="font-bold text-slate-900">Guru Penasihat Bertugas</p>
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
