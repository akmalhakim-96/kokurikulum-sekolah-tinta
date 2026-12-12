import React, { useState, useMemo } from 'react';
import { Student, Teacher, SchoolLevel, CoCuCategory } from '../types';
import { 
  Search, 
  Shield, 
  Trophy, 
  Palette, 
  GraduationCap, 
  Download, 
  Layers, 
  LayoutList,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  ArrowRight,
  Printer,
  UserCheck
} from 'lucide-react';
import { PrintStudentsModal } from './PrintStudentsModal';

interface StudentsViewProps {
  students: Student[];
  levelFilter: SchoolLevel;
  onExportCSV: () => void;
  onNavigateToAdmin?: () => void;
  onNavigateToCommittee?: () => void;
  loggedInTeacher?: Teacher | null;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  students,
  levelFilter,
  onExportCSV,
  onNavigateToAdmin,
  onNavigateToCommittee,
  loggedInTeacher = null
}) => {
  const [viewMode, setViewMode] = useState<'by-class' | 'by-unit'>('by-class');
  const [searchQuery, setSearchQuery] = useState('');
  const [unitCategoryFilter, setUnitCategoryFilter] = useState<'ALL' | 'Beruniform' | 'Sukan' | 'Kelab'>('ALL');
  const [selectedStudentForDetail, setSelectedStudentForDetail] = useState<Student | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  // Teacher units for role-based view (e.g. Cikgu Akmal)
  const teacherUnits = useMemo(() => {
    if (!loggedInTeacher) return [];
    const list = [
      loggedInTeacher.uniform,
      loggedInTeacher.sports,
      loggedInTeacher.club,
      ...(loggedInTeacher.assignedUnits || [])
    ].filter(Boolean) as string[];
    return Array.from(new Set(list));
  }, [loggedInTeacher]);

  // Filter students based on level, teacher role, and search query
  const filteredStudents = useMemo(() => {
    let result = students;

    if (levelFilter !== 'ALL') {
      result = result.filter(s => s.level === levelFilter);
    }

    // Role-based filtering for teacher
    if (loggedInTeacher && teacherUnits.length > 0) {
      const lowerTeacherUnits = teacherUnits.map(tu => tu.toLowerCase().trim());
      result = result.filter(s => {
        const u = (s.uniform || '').toLowerCase().trim();
        const sp = (s.sports || '').toLowerCase().trim();
        const cl = (s.club || '').toLowerCase().trim();
        return lowerTeacherUnits.some(tu => 
          (u && (tu === u || u.includes(tu) || tu.includes(u))) ||
          (sp && (tu === sp || sp.includes(tu) || tu.includes(sp))) ||
          (cl && (tu === cl || cl.includes(tu) || tu.includes(cl)))
        );
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(s => 
        s.name.toLowerCase().includes(q) ||
        s.class.toLowerCase().includes(q) ||
        (s.studentId && s.studentId.toLowerCase().includes(q)) ||
        (s.uniform && s.uniform.toLowerCase().includes(q)) ||
        (s.sports && s.sports.toLowerCase().includes(q)) ||
        (s.club && s.club.toLowerCase().includes(q)) ||
        (s.uniformRole && s.uniformRole.toLowerCase().includes(q)) ||
        (s.sportsRole && s.sportsRole.toLowerCase().includes(q)) ||
        (s.clubRole && s.clubRole.toLowerCase().includes(q))
      );
    }

    return result;
  }, [students, levelFilter, searchQuery, loggedInTeacher, teacherUnits]);

  // Group by Class
  const groupedByClass = useMemo(() => {
    const map: Record<string, Student[]> = {};
    filteredStudents.forEach(s => {
      const key = `${s.level === 'Rendah' ? 'Sekolah Rendah' : 'Sekolah Menengah'} - Kelas ${s.class}`;
      if (!map[key]) map[key] = [];
      map[key].push(s);
    });
    return map;
  }, [filteredStudents]);

  // Group by Unit
  const groupedByUnit = useMemo(() => {
    const map: Record<string, { unitType: string; category: string; students: { student: Student; role: string }[] }> = {};

    filteredStudents.forEach(s => {
      // Uniform
      if ((unitCategoryFilter === 'ALL' || unitCategoryFilter === 'Beruniform') && s.uniform) {
        const key = `[Unit Beruniform] ${s.uniform}`;
        if (!map[key]) {
          map[key] = { unitType: s.uniform, category: 'Unit Beruniform', students: [] };
        }
        map[key].students.push({ student: s, role: s.uniformRole || 'Ahli Aktif' });
      }

      // Sports
      if ((unitCategoryFilter === 'ALL' || unitCategoryFilter === 'Sukan') && s.sports) {
        const key = `[Sukan & Permainan] ${s.sports}`;
        if (!map[key]) {
          map[key] = { unitType: s.sports, category: 'Sukan & Permainan', students: [] };
        }
        map[key].students.push({ student: s, role: s.sportsRole || 'Ahli Aktif' });
      }

      // Club
      if ((unitCategoryFilter === 'ALL' || unitCategoryFilter === 'Kelab') && s.club) {
        const key = `[Kelab & Persatuan] ${s.club}`;
        if (!map[key]) {
          map[key] = { unitType: s.club, category: 'Kelab & Persatuan', students: [] };
        }
        map[key].students.push({ student: s, role: s.clubRole || 'Ahli Aktif' });
      }
    });

    return map;
  }, [filteredStudents, unitCategoryFilter]);

  const getRoleBadgeColor = (role: string) => {
    if (['Pengerusi', 'Kapten'].includes(role)) {
      return 'bg-amber-100 text-amber-900 border-amber-300 font-bold';
    }
    if (['Naib Pengerusi', 'Penolong Kapten', 'Setiausaha', 'Bendahari'].includes(role)) {
      return 'bg-blue-100 text-blue-900 border-blue-200 font-semibold';
    }
    if (role === 'AJK') {
      return 'bg-teal-100 text-teal-900 border-teal-200 font-medium';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200';
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Teacher Role View Notice Banner */}
      {loggedInTeacher && (
        <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-xs border border-blue-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/40 text-blue-300 flex items-center justify-center font-black shrink-0">
              <UserCheck className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-black text-sm text-white">Sesi Guru: Cikgu {loggedInTeacher.name}</span>
                <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Mod Guru Penasihat
                </span>
              </div>
              <p className="text-xs text-blue-200/90 mt-0.5">
                Senarai nama murid disaring khas mengikut peranan anda ({teacherUnits.join(', ') || 'Semua Unit Seliaan'}).
              </p>
            </div>
          </div>
          <div className="text-xs bg-white/10 border border-white/10 px-3 py-1.5 rounded-xl font-bold text-white shrink-0">
            {filteredStudents.length} orang murid seliaan
          </div>
        </div>
      )}

      {/* Control Card - Bento Grid Style */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
              <span>Senarai Nama Murid Sekolah Tinta Glenmarie</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paparan berstruktur mengikut kelas atau unit kokurikulum, peranan jawatan, dan skor kehadiran PAJSK.
            </p>
          </div>

          {/* View Toggle */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-bold self-start md:self-auto border border-slate-200">
            <button
              onClick={() => setViewMode('by-class')}
              className={`px-3.5 py-1.5 rounded-lg transition flex items-center space-x-1.5 cursor-pointer ${
                viewMode === 'by-class'
                  ? 'bg-white shadow-xs text-indigo-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>1. Mengikut Kelas</span>
            </button>
            <button
              onClick={() => setViewMode('by-unit')}
              className={`px-3.5 py-1.5 rounded-lg transition flex items-center space-x-1.5 cursor-pointer ${
                viewMode === 'by-unit'
                  ? 'bg-white shadow-xs text-indigo-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>2. Mengikut Unit</span>
            </button>
          </div>
        </div>

        {/* Search & Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama murid, kelas, jawatan atau nama unit..."
              className="w-full text-xs sm:text-sm pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50/60 focus:bg-white transition"
            />
          </div>

          <div className="flex sm:col-span-2 justify-end items-center gap-2">
            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
              title="Cetak senarai murid mengikut kelas atau unit"
            >
              <Printer className="w-3.5 h-3.5 text-white" />
              <span>Cetak Senarai</span>
            </button>
            <button
              onClick={onExportCSV}
              className="bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold px-3.5 py-2.5 rounded-xl transition border border-slate-200 flex items-center space-x-1.5 shadow-2xs cursor-pointer"
              title="Eksport data murid ke fail CSV (Excel)"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden lg:inline">Eksport CSV</span>
            </button>
          </div>
        </div>

        {/* Sub filter when grouping by unit */}
        {viewMode === 'by-unit' && (
          <div className="flex space-x-2 border-t border-slate-100 pt-3 text-xs overflow-x-auto">
            <button
              onClick={() => setUnitCategoryFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                unitCategoryFilter === 'ALL'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Semua Unit
            </button>
            <button
              onClick={() => setUnitCategoryFilter('Beruniform')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                unitCategoryFilter === 'Beruniform'
                  ? 'bg-emerald-700 text-white shadow-xs'
                  : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Unit Beruniform</span>
            </button>
            <button
              onClick={() => setUnitCategoryFilter('Sukan')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                unitCategoryFilter === 'Sukan'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Sukan & Permainan</span>
            </button>
            <button
              onClick={() => setUnitCategoryFilter('Kelab')}
              className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                unitCategoryFilter === 'Kelab'
                  ? 'bg-purple-700 text-white shadow-xs'
                  : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Kelab & Persatuan</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Student List Container */}
      <div className="space-y-6">
        {filteredStudents.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-slate-300 text-slate-500 space-y-4 max-w-lg mx-auto shadow-xs">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Pangkalan Data Murid Kosong</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
                Semua nama default telah dibuang. Sila muat naik fail Excel senarai murid Sekolah Tinta yang sebenar di <strong>Dashboard Admin</strong>.
              </p>
            </div>
            {onNavigateToAdmin && (
              <button
                onClick={onNavigateToAdmin}
                className="inline-flex items-center gap-2 bg-indigo-900 hover:bg-indigo-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer shadow-xs"
              >
                <span>Buka Dashboard Admin (Upload Excel)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ) : viewMode === 'by-class' ? (
          Object.keys(groupedByClass).sort().map((classKey) => {
            const list = groupedByClass[classKey];
            return (
              <div key={classKey} className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-900 text-white flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    <GraduationCap className="w-4 h-4 text-indigo-400" />
                    <h3 className="font-bold text-xs sm:text-sm tracking-wide">{classKey}</h3>
                  </div>
                  <span className="bg-indigo-600 text-white text-[11px] px-3 py-0.5 rounded-full font-bold">
                    {list.length} Murid
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="p-3 text-center w-10">#</th>
                        <th className="p-3">Nama Penuh Murid</th>
                        <th className="p-3">ID / IC</th>
                        <th className="p-3">🛡️ Unit Beruniform</th>
                        <th className="p-3">⚽ Sukan & Permainan</th>
                        <th className="p-3">🎨 Kelab & Persatuan</th>
                        <th className="p-3 text-center">Gred PAJSK</th>
                        <th className="p-3 text-right no-print">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {list.map((s, i) => (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition">
                          <td className="p-3 text-center text-slate-400 font-semibold">{i + 1}</td>
                          <td className="p-3">
                            <p className="font-bold text-slate-900">{s.name}</p>
                            <span className="text-[10px] text-slate-400">{s.gender || 'Murid'}</span>
                          </td>
                          <td className="p-3 font-mono text-[11px] text-slate-500">
                            {s.studentId || '-'}
                          </td>
                          <td className="p-3">
                            <span className="inline-flex flex-col gap-0.5">
                              <span className="font-bold text-slate-800">{s.uniform || '-'}</span>
                              {s.uniform && (
                                <span className={`text-[9px] px-1.5 py-0.2 rounded-md border w-fit ${getRoleBadgeColor(s.uniformRole)}`}>
                                  {s.uniformRole || 'Ahli'}
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="inline-flex flex-col gap-0.5">
                              <span className="font-bold text-slate-800">{s.sports || '-'}</span>
                              {s.sports && (
                                <span className={`text-[9px] px-1.5 py-0.2 rounded-md border w-fit ${getRoleBadgeColor(s.sportsRole)}`}>
                                  {s.sportsRole || 'Ahli'}
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className="inline-flex flex-col gap-0.5">
                              <span className="font-bold text-slate-800">{s.club || '-'}</span>
                              {s.club && (
                                <span className={`text-[9px] px-1.5 py-0.2 rounded-md border w-fit ${getRoleBadgeColor(s.clubRole)}`}>
                                  {s.clubRole || 'Ahli'}
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-black text-xs">
                              {s.pajsk?.overallGrade || 'A'}
                            </span>
                          </td>
                          <td className="p-3 text-right no-print">
                            <button
                              onClick={() => setSelectedStudentForDetail(s)}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                              title="Lihat Profil Kokurikulum"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        ) : (
          Object.keys(groupedByUnit).sort().map((unitKey) => {
            const unitData = groupedByUnit[unitKey];
            return (
              <div key={unitKey} className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 bg-slate-900 text-white flex justify-between items-center">
                  <div className="flex items-center space-x-2">
                    {unitData.category === 'Unit Beruniform' && <Shield className="w-4 h-4 text-emerald-400" />}
                    {unitData.category === 'Sukan & Permainan' && <Trophy className="w-4 h-4 text-amber-400" />}
                    {unitData.category === 'Kelab & Persatuan' && <Palette className="w-4 h-4 text-purple-400" />}
                    <h3 className="font-bold text-xs sm:text-sm">{unitKey}</h3>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="bg-white/10 text-slate-200 text-[11px] px-3 py-0.5 rounded-full font-bold">
                      {unitData.students.length} Ahli
                    </span>
                    {onNavigateToCommittee && (
                      <button
                        onClick={onNavigateToCommittee}
                        className="inline-flex items-center px-2.5 py-1 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-lg text-[10px] transition-colors cursor-pointer"
                      >
                        Isi & Urus AJK
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-extrabold border-b border-slate-200">
                      <tr>
                        <th className="p-3 text-center w-10">#</th>
                        <th className="p-3">Nama Murid</th>
                        <th className="p-3">Peringkat & Kelas</th>
                        <th className="p-3">Jawatan Dalam Unit</th>
                        <th className="p-3 text-center">Kehadiran Direkodkan</th>
                        <th className="p-3 text-right no-print">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {unitData.students.map((item, i) => {
                        const s = item.student;
                        const totalRecorded = Object.keys(s.attendance || {}).length;
                        const presentCount = Object.values(s.attendance || {}).filter(v => v === 'HADIR').length;
                        return (
                          <tr key={`${s.id}-${i}`} className="hover:bg-slate-50 transition">
                            <td className="p-3 text-center text-slate-400 font-semibold">{i + 1}</td>
                            <td className="p-3 font-bold text-slate-800">{s.name}</td>
                            <td className="p-3">
                              <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-md font-semibold text-[11px]">
                                {s.level} - {s.class}
                              </span>
                            </td>
                            <td className="p-3">
                              <span className={`text-[10px] px-2 py-0.5 rounded-md border ${getRoleBadgeColor(item.role)}`}>
                                {item.role}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <span className="font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100 text-[11px]">
                                {presentCount} / {totalRecorded || 0} Hadir
                              </span>
                            </td>
                            <td className="p-3 text-right no-print">
                              <button
                                onClick={() => setSelectedStudentForDetail(s)}
                                className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                                title="Lihat Profil"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Student Detail Modal */}
      {selectedStudentForDetail && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center font-black text-sm">
                  {selectedStudentForDetail.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base">{selectedStudentForDetail.name}</h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {selectedStudentForDetail.level} • {selectedStudentForDetail.class} • {selectedStudentForDetail.studentId || 'Tiada ID'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudentForDetail(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto text-xs">
              {/* Unit Cards */}
              <div className="space-y-2.5">
                <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                  Penglibatan Unit Kokurikulum
                </h4>

                <div className="p-3.5 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-800 uppercase">🛡️ Unit Beruniform</span>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedStudentForDetail.uniform || 'Belum didaftarkan'}</p>
                  </div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-lg border ${getRoleBadgeColor(selectedStudentForDetail.uniformRole)}`}>
                    {selectedStudentForDetail.uniformRole || 'Ahli'}
                  </span>
                </div>

                <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-2xl flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-bold text-amber-800 uppercase">⚽ Sukan & Permainan</span>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedStudentForDetail.sports || 'Belum didaftarkan'}</p>
                  </div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-lg border ${getRoleBadgeColor(selectedStudentForDetail.sportsRole)}`}>
                    {selectedStudentForDetail.sportsRole || 'Ahli'}
                  </span>
                </div>

                <div className="p-3.5 bg-purple-50/80 border border-purple-200 rounded-2xl flex justify-between items-center">
                  <div>
                    <span className="text-[10px] font-bold text-purple-800 uppercase">🎨 Kelab & Persatuan</span>
                    <p className="font-bold text-slate-900 text-sm mt-0.5">{selectedStudentForDetail.club || 'Belum didaftarkan'}</p>
                  </div>
                  <span className={`text-[10px] px-2.5 py-1 rounded-lg border ${getRoleBadgeColor(selectedStudentForDetail.clubRole)}`}>
                    {selectedStudentForDetail.clubRole || 'Ahli'}
                  </span>
                </div>
              </div>

              {/* PAJSK Scores */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800">Skor Anggaran PAJSK KPM</span>
                  <span className="bg-emerald-600 text-white font-black text-xs px-2.5 py-0.5 rounded-full">
                    Gred {selectedStudentForDetail.pajsk?.overallGrade || 'A'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-medium">Uniform</p>
                    <p className="font-black text-sm text-slate-800 mt-0.5">{selectedStudentForDetail.pajsk?.uniformScore || 85}%</p>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-medium">Sukan</p>
                    <p className="font-black text-sm text-slate-800 mt-0.5">{selectedStudentForDetail.pajsk?.sportsScore || 82}%</p>
                  </div>
                  <div className="bg-white p-2.5 rounded-xl border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-medium">Kelab</p>
                    <p className="font-black text-sm text-slate-800 mt-0.5">{selectedStudentForDetail.pajsk?.clubScore || 88}%</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedStudentForDetail(null)}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Students Modal */}
      <PrintStudentsModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        students={filteredStudents}
      />
    </div>
  );
};
