import React, { useState, useMemo } from 'react';
import { Student, Teacher, ScheduleItem, ActivityReport, SchoolLevel, AttendanceStatus } from '../types';
import { 
  ClipboardCheck, 
  FileText, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  Save, 
  Plus, 
  Search, 
  UserCheck, 
  Printer,
  RotateCcw,
  Layers,
  LayoutList,
  Filter,
  ArrowUpDown,
  X,
  HelpCircle
} from 'lucide-react';
import { PrintAttendanceModal } from './PrintAttendanceModal';
import { PrintReportsModal } from './PrintReportsModal';
import { compareClasses, compareStudentsByClassThenName } from '../utils/sortingUtils';

interface AttendanceViewProps {
  students: Student[];
  schedules: ScheduleItem[];
  reports: ActivityReport[];
  levelFilter: SchoolLevel;
  onUpdateAttendance: (studentId: string, scheduleId: string, status: AttendanceStatus, note?: string) => void;
  onBatchUpdateAttendance: (scheduleId: string, status: AttendanceStatus) => void;
  onClearAttendance?: (scheduleId: string) => void;
  onOpenReportModal: (scheduleId?: string) => void;
  onSaveAttendanceFeedback: () => void;
  initialScheduleId?: string;
  initialUnitFilter?: string;
  loggedInTeacher?: Teacher | null;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  students,
  schedules,
  reports,
  levelFilter,
  onUpdateAttendance,
  onBatchUpdateAttendance,
  onClearAttendance,
  onOpenReportModal,
  onSaveAttendanceFeedback,
  initialScheduleId,
  initialUnitFilter,
  loggedInTeacher = null
}) => {
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(() => {
    if (initialScheduleId && schedules.some(s => s.id === initialScheduleId)) {
      return initialScheduleId;
    }
    return schedules.length > 0 ? schedules[0].id : '';
  });
  const [searchStudent, setSearchStudent] = useState<string>('');
  const [activeSubTab, setActiveSubTab] = useState<'mark-attendance' | 'reports'>('mark-attendance');
  
  // Teacher units for role-based view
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

  // Sorting & Filtering State
  const [sortBy, setSortBy] = useState<'class' | 'unit' | 'name'>('class');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState<string>(() => {
    return initialUnitFilter || 'ALL';
  });
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [isPrintAttendanceModalOpen, setIsPrintAttendanceModalOpen] = useState(false);
  const [isPrintReportsModalOpen, setIsPrintReportsModalOpen] = useState(false);

  // Sync external navigation targets (e.g. from Dashboard click on specific unit/week)
  React.useEffect(() => {
    if (initialScheduleId) {
      setSelectedScheduleId(initialScheduleId);
    }
  }, [initialScheduleId]);

  React.useEffect(() => {
    if (initialUnitFilter) {
      setSelectedUnitFilter(initialUnitFilter);
    }
  }, [initialUnitFilter]);

  const availableSchedules = useMemo(() => {
    if (levelFilter === 'ALL') return schedules;
    return schedules.filter(s => s.target === 'ALL' || s.target === levelFilter);
  }, [schedules, levelFilter]);

  const activeSchedule = useMemo(() => {
    return schedules.find(s => s.id === selectedScheduleId) || availableSchedules[0] || null;
  }, [schedules, selectedScheduleId, availableSchedules]);

  // Extract unique classes - sorted by Year 3 -> Year 4 -> Year 5 -> Year 6
  const classesList = useMemo(() => {
    const set = new Set<string>();
    students.forEach(s => {
      if (s.class && s.class.trim()) set.add(s.class.trim());
    });
    return Array.from(set).sort(compareClasses);
  }, [students]);

  // Extract unique units for current schedule category or overall
  const unitsList = useMemo(() => {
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
    const all = Array.from(set).sort();
    if (loggedInTeacher && teacherUnits.length > 0) {
      const lowerTeacherUnits = teacherUnits.map(tu => tu.toLowerCase().trim());
      const filtered = all.filter(u => lowerTeacherUnits.some(tu => tu === u.toLowerCase() || u.toLowerCase().includes(tu) || tu.includes(u.toLowerCase())));
      if (filtered.length > 0) return filtered;
    }
    return all;
  }, [students, activeSchedule, loggedInTeacher, teacherUnits]);

  // Filtered & Sorted Students
  // User Requirement: "Bila saya dah buat pilihan atau sort (contohnya pilih Kelab Bahasa), pastikan senarai murid tidak disusun mengikut abjad nama (A to Z). Sebaliknya, susun mengikut kelas bermula daripada Year 3 (contohnya 3 Engineer), diikuti Year 4, Year 5, dan Year 6."
  const filteredAndSortedStudents = useMemo(() => {
    let list = students;

    // 1. Level filter
    if (levelFilter !== 'ALL') {
      list = list.filter(s => s.level === levelFilter);
    }

    // Role-based teacher filtering (e.g. Cikgu Akmal only sees his assigned units)
    if (loggedInTeacher && teacherUnits.length > 0) {
      const lowerTeacherUnits = teacherUnits.map(tu => tu.toLowerCase().trim());
      list = list.filter(s => {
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

    // 2. Class filter
    if (selectedClassFilter !== 'ALL') {
      list = list.filter(s => s.class === selectedClassFilter);
    }

    // 3. Unit filter - Flexible matching (exact or substring)
    if (selectedUnitFilter !== 'ALL') {
      const target = selectedUnitFilter.toLowerCase().trim();
      list = list.filter(s => {
        const u = (s.uniform || '').toLowerCase().trim();
        const sp = (s.sports || '').toLowerCase().trim();
        const cl = (s.club || '').toLowerCase().trim();

        if (u === target || sp === target || cl === target) return true;
        if (u && (u.includes(target) || target.includes(u))) return true;
        if (sp && (sp.includes(target) || target.includes(sp))) return true;
        if (cl && (cl.includes(target) || target.includes(cl))) return true;
        return false;
      });
    }

    // 4. Search query
    if (searchStudent.trim()) {
      const q = searchStudent.toLowerCase().trim();
      list = list.filter(s => 
        s.name.toLowerCase().includes(q) ||
        s.class.toLowerCase().includes(q) ||
        (s.studentId && s.studentId.toLowerCase().includes(q)) ||
        (s.uniform && s.uniform.toLowerCase().includes(q)) ||
        (s.sports && s.sports.toLowerCase().includes(q)) ||
        (s.club && s.club.toLowerCase().includes(q))
      );
    }

    // 5. Sorting: Always prioritise Class (Year 3 -> Year 4 -> Year 5 -> Year 6) unless user specifically chose 'name'
    return [...list].sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      
      if (sortBy === 'unit') {
        const cat = activeSchedule?.category;
        let unitA = a.club || '';
        let unitB = b.club || '';
        if (cat === 'Unit Beruniform') {
          unitA = a.uniform || '';
          unitB = b.uniform || '';
        } else if (cat === 'Sukan & Permainan') {
          unitA = a.sports || '';
          unitB = b.sports || '';
        }
        const unitComp = unitA.localeCompare(unitB);
        if (unitComp !== 0) return unitComp;
        // When unit matches or is selected (e.g. Kelab Bahasa), sort by Class (Year 3 -> 4 -> 5 -> 6), then name!
        return compareStudentsByClassThenName(a, b);
      }

      // Default & sortBy === 'class': sort by class (Year 3 -> 4 -> 5 -> 6), then name
      return compareStudentsByClassThenName(a, b);
    });
  }, [students, levelFilter, selectedClassFilter, selectedUnitFilter, searchStudent, sortBy, activeSchedule]);

  // Statistics
  const stats = useMemo(() => {
    if (!activeSchedule) return { present: 0, absent: 0, excused: 0, total: 0, rate: 0 };
    const schedId = activeSchedule.id;

    let present = 0;
    let absent = 0;
    let excused = 0;

    filteredAndSortedStudents.forEach(s => {
      const status = s.attendance?.[schedId];
      if (status === 'HADIR') present++;
      else if (status === 'TIDAK_HADIR') absent++;
      else if (status === 'BERSEBAB') excused++;
    });

    const total = filteredAndSortedStudents.length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;

    return { present, absent, excused, total, rate };
  }, [activeSchedule, filteredAndSortedStudents]);

  const handleResetAttendance = () => {
    if (!activeSchedule) return;
    if (onClearAttendance) {
      onClearAttendance(activeSchedule.id);
    }
    setShowClearConfirm(false);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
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
                Senarai murid dan unit disaring khas mengikut peranan anda ({teacherUnits.join(', ') || 'Semua Unit Seliaan'}).
              </p>
            </div>
          </div>
          <div className="text-xs bg-white/10 border border-white/10 px-3 py-1.5 rounded-xl font-bold text-white shrink-0">
            {filteredAndSortedStudents.length} murid seliaan
          </div>
        </div>
      )}

      {/* Top Header Card - Bento Grid Style */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-indigo-600" />
            <span>Kehadiran & Laporan Aktiviti Kokurikulum</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pengurusan rekod kehadiran murid, susunan mengikut kelas / unit, serta pengesahan laporan mingguan.
          </p>
        </div>

        {/* Sub Navigation Toggle */}
        <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200">
          <button
            onClick={() => setActiveSubTab('mark-attendance')}
            className={`px-3.5 py-1.5 rounded-lg transition flex items-center space-x-1.5 cursor-pointer ${
              activeSubTab === 'mark-attendance'
                ? 'bg-white shadow-xs text-indigo-700 font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Tanda Kehadiran Sesi</span>
          </button>
          <button
            onClick={() => setActiveSubTab('reports')}
            className={`px-3.5 py-1.5 rounded-lg transition flex items-center space-x-1.5 cursor-pointer ${
              activeSubTab === 'reports'
                ? 'bg-white shadow-xs text-indigo-700 font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Laporan Aktiviti ({reports.length})</span>
          </button>
        </div>
      </div>

      {activeSubTab === 'mark-attendance' ? (
        <div className="space-y-4">
          {/* Sesi Selection & Batch Actions Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
              
              {/* Select Schedule Dropdown */}
              <div className="md:col-span-6 space-y-1">
                <label className="block text-xs font-bold text-slate-700">
                  Pilih Sesi Perjumpaan Kokurikulum:
                </label>
                <select
                  value={activeSchedule?.id || ''}
                  onChange={(e) => setSelectedScheduleId(e.target.value)}
                  className="w-full text-xs sm:text-sm p-2.5 rounded-xl border border-slate-200 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-semibold cursor-pointer"
                >
                  {availableSchedules.map((sc) => (
                    <option key={sc.id} value={sc.id}>
                      {sc.date} | {sc.title} ({sc.category})
                    </option>
                  ))}
                </select>
              </div>

              {/* Action Buttons: Tanda Hadir, Batal/Kosongkan, Simpan */}
              <div className="md:col-span-6 flex flex-wrap justify-start md:justify-end items-center gap-2">
                {/* Tanda Semua Hadir */}
                <button
                  onClick={() => activeSchedule && onBatchUpdateAttendance(activeSchedule.id, 'HADIR')}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold px-3 py-2.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                  title="Tandakan semua murid sebagai Hadir"
                >
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tanda Semua Hadir</span>
                </button>

                {/* Batal / Kosongkan Kehadiran (Reset) */}
                <button
                  onClick={() => setShowClearConfirm(true)}
                  className="bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-xs font-bold px-3 py-2.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-2xs"
                  title="Kosongkan atau set semula kehadiran sesi ini jika tersilap tekan"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-rose-600" />
                  <span>Batal / Kosongkan</span>
                </button>

                {/* Butang Cetak Kehadiran */}
                <button
                  onClick={() => setIsPrintAttendanceModalOpen(true)}
                  className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-2xs cursor-pointer"
                  title="Cetak lembaran kehadiran murid mengikut kelas (Tahun 3 hingga 6)"
                >
                  <Printer className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Cetak Kehadiran</span>
                </button>

                {/* Simpan Rekod */}
                <button
                  onClick={onSaveAttendanceFeedback}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-xs flex items-center space-x-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Rekod</span>
                </button>
              </div>
            </div>

            {/* Attendance KPI Stats Bento Strip */}
            {activeSchedule && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                <div className="bg-emerald-50 border border-emerald-200/80 p-3 rounded-xl">
                  <div className="text-[10px] uppercase font-extrabold tracking-wider text-emerald-800">Hadir</div>
                  <div className="text-xl font-black text-emerald-950 mt-0.5">{stats.present} <span className="text-xs font-normal text-emerald-700">murid</span></div>
                </div>

                <div className="bg-rose-50 border border-rose-200/80 p-3 rounded-xl">
                  <div className="text-[10px] uppercase font-extrabold tracking-wider text-rose-800">Tidak Hadir</div>
                  <div className="text-xl font-black text-rose-950 mt-0.5">{stats.absent} <span className="text-xs font-normal text-rose-700">murid</span></div>
                </div>

                <div className="bg-amber-50 border border-amber-200/80 p-3 rounded-xl">
                  <div className="text-[10px] uppercase font-extrabold tracking-wider text-amber-800">Bersebab</div>
                  <div className="text-xl font-black text-amber-950 mt-0.5">{stats.excused} <span className="text-xs font-normal text-amber-700">murid</span></div>
                </div>

                <div className="bg-indigo-50 border border-indigo-200/80 p-3 rounded-xl">
                  <div className="text-[10px] uppercase font-extrabold tracking-wider text-indigo-800">Kadar Kehadiran</div>
                  <div className="text-xl font-black text-indigo-950 mt-0.5">{stats.rate}% <span className="text-xs font-normal text-indigo-700">kadar</span></div>
                </div>
              </div>
            )}
          </div>

          {/* Sorting & Filter Controls Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              
              {/* Susunan (Sort Mode) */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Susunan:</span>
                </span>
                <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200">
                  <button
                    onClick={() => setSortBy('class')}
                    className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                      sortBy === 'class' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutList className="w-3.5 h-3.5" />
                    <span>Kelas (Tahun 3 &rarr; 6)</span>
                  </button>
                  <button
                    onClick={() => setSortBy('unit')}
                    className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                      sortBy === 'unit' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Mengikut Unit</span>
                  </button>
                  <button
                    onClick={() => setSortBy('name')}
                    className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1 cursor-pointer ${
                      sortBy === 'name' ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>Nama (A-Z)</span>
                  </button>
                </div>
              </div>

              {/* Class & Unit Selectors */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">Kelas:</span>
                  <select
                    value={selectedClassFilter}
                    onChange={(e) => setSelectedClassFilter(e.target.value)}
                    className="text-xs p-1.5 rounded-lg border border-slate-200 bg-slate-50 font-medium"
                  >
                    <option value="ALL">Semua Kelas</option>
                    {classesList.map(cls => (
                      <option key={cls} value={cls}>Kelas {cls}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-slate-500">Unit:</span>
                  <select
                    value={selectedUnitFilter}
                    onChange={(e) => setSelectedUnitFilter(e.target.value)}
                    className="text-xs p-1.5 rounded-lg border border-slate-200 bg-slate-50 font-medium max-w-[160px] truncate"
                  >
                    <option value="ALL">Semua Unit</option>
                    {unitsList.map(unit => (
                      <option key={unit} value={unit}>{unit}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Active Unit Filter Badge if filtered */}
              {selectedUnitFilter !== 'ALL' && (
                <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-200 text-indigo-900 text-xs px-3 py-1.5 rounded-xl font-medium">
                  <span>Unit Semasa: <strong>{selectedUnitFilter}</strong></span>
                  <button
                    onClick={() => setSelectedUnitFilter('ALL')}
                    className="text-indigo-600 hover:text-indigo-900 font-bold ml-1 hover:underline cursor-pointer"
                    title="Kosongkan tapisan unit"
                  >
                    ✕ Papar Semua
                  </button>
                </div>
              )}
            </div>

            {/* Search Bar */}
            <div className="relative pt-1 border-t border-slate-100 flex items-center justify-between gap-3">
              <div className="relative w-full max-w-md">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchStudent}
                  onChange={(e) => setSearchStudent(e.target.value)}
                  placeholder="Cari nama murid, no matrik, kelas atau unit..."
                  className="w-full text-xs pl-10 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition"
                />
              </div>
              <span className="text-xs text-slate-500 font-medium shrink-0">
                Menunjukkan <strong>{filteredAndSortedStudents.length}</strong> murid
              </span>
            </div>
          </div>

          {/* Attendance Table - Bento Card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5 text-center w-10">#</th>
                    <th className="p-3.5">Nama Murid</th>
                    <th className="p-3.5 text-center w-24">No Matrik</th>
                    <th className="p-3.5 text-center w-20">Kelas</th>
                    <th className="p-3.5">Unit (Berasaskan Sesi)</th>
                    <th className="p-3.5 text-center w-72">Status Kehadiran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAndSortedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 text-xs">
                        Tiada murid ditemui untuk penapis atau kriteria ini.
                      </td>
                    </tr>
                  ) : (
                    filteredAndSortedStudents.map((s, idx) => {
                      const currentStatus = activeSchedule ? s.attendance?.[activeSchedule.id] : undefined;
                      const cat = activeSchedule?.category;
                      let displayUnit = s.club || '-';
                      if (cat === 'Unit Beruniform') displayUnit = s.uniform || '-';
                      else if (cat === 'Sukan & Permainan') displayUnit = s.sports || '-';

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/70 transition">
                          <td className="p-3.5 text-center font-bold text-slate-400">{idx + 1}</td>
                          <td className="p-3.5 font-bold text-slate-900">{s.name}</td>
                          <td className="p-3.5 text-center font-mono text-[11px] text-slate-600">{s.studentId || '-'}</td>
                          <td className="p-3.5 text-center">
                            <span className="font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-2 py-0.5 rounded-md">
                              {s.class}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-700 font-medium">
                            {displayUnit}
                          </td>
                          <td className="p-3.5 text-center">
                            {activeSchedule && (
                              <div className="inline-flex items-center gap-1.5">
                                {/* Hadir */}
                                <button
                                  onClick={() => onUpdateAttendance(s.id, activeSchedule.id, 'HADIR')}
                                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                                    currentStatus === 'HADIR'
                                      ? 'bg-emerald-600 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                                  }`}
                                >
                                  <CheckCircle className="w-3 h-3" />
                                  <span>Hadir</span>
                                </button>

                                {/* Tidak Hadir */}
                                <button
                                  onClick={() => onUpdateAttendance(s.id, activeSchedule.id, 'TIDAK_HADIR')}
                                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                                    currentStatus === 'TIDAK_HADIR'
                                      ? 'bg-rose-600 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-rose-50 hover:text-rose-700'
                                  }`}
                                >
                                  <XCircle className="w-3 h-3" />
                                  <span>Tidak Hadir</span>
                                </button>

                                {/* Bersebab */}
                                <button
                                  onClick={() => {
                                    const note = prompt('Masukkan catatan/sebab (Cth: Cuti sakit / Mewakili sekolah):');
                                    onUpdateAttendance(s.id, activeSchedule.id, 'BERSEBAB', note || undefined);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition cursor-pointer flex items-center gap-1 ${
                                    currentStatus === 'BERSEBAB'
                                      ? 'bg-amber-500 text-slate-950 font-extrabold shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-700'
                                  }`}
                                  title="Tanda Bersebab dengan catatan"
                                >
                                  <AlertCircle className="w-3 h-3" />
                                  <span>Bersebab</span>
                                </button>

                                {/* Revert / Clear Individual */}
                                {currentStatus && (
                                  <button
                                    onClick={() => onUpdateAttendance(s.id, activeSchedule.id, undefined as any)}
                                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                                    title="Kosongkan status murid ini"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* REPORTS TAB */
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Laporan Aktiviti Kokurikulum Mingguan
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Dokumentasi rasmi aktiviti perjumpaan mingguan yang telah disahkan oleh guru penasihat.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPrintReportsModalOpen(true)}
                className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-2xs cursor-pointer"
                title="Cetak kompilasi laporan aktiviti mingguan kokurikulum"
              >
                <Printer className="w-3.5 h-3.5 text-indigo-600" />
                <span>Cetak Laporan</span>
              </button>
              <button
                onClick={() => onOpenReportModal(activeSchedule?.id)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Daftar Laporan Baru</span>
              </button>
            </div>
          </div>

          {reports.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400">
              Belum ada laporan aktiviti yang didaftarkan.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((rep) => (
                <div key={rep.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {rep.category}
                      </span>
                      <h4 className="font-bold text-sm text-slate-900 mt-1">{rep.unitName || (rep as any).title}</h4>
                      <p className="text-xs text-slate-500">{rep.date} • {rep.venue}</p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-xl">
                    {rep.summary || (rep as any).description}
                  </p>
                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex justify-between">
                    <span>Disediakan Oleh: <strong>{rep.teacherInCharge}</strong></span>
                    <span>Kehadiran: <strong>{rep.attendeeCount ?? (rep as any).studentCount ?? 0}</strong> murid</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Clear Confirmation Modal */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  Kosongkan Kehadiran Sesi?
                </h3>
                <p className="text-xs text-slate-500">
                  Tindakan ini akan mengosongkan semula semua status kehadiran murid bagi sesi ini kepada belum ditanda.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Kembali
              </button>
              <button
                onClick={handleResetAttendance}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition shadow-xs cursor-pointer"
              >
                Ya, Kosongkan Kehadiran
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Attendance Modal (with Class Year 3 -> Year 6 sorting) */}
      <PrintAttendanceModal
        isOpen={isPrintAttendanceModalOpen}
        onClose={() => setIsPrintAttendanceModalOpen(false)}
        students={filteredAndSortedStudents}
        activeSchedule={activeSchedule}
        currentCategory={activeSchedule?.category || 'Umum/Munasabah'}
      />

      {/* Print Reports Modal */}
      <PrintReportsModal
        isOpen={isPrintReportsModalOpen}
        onClose={() => setIsPrintReportsModalOpen(false)}
        reports={reports}
      />

    </div>
  );
};
