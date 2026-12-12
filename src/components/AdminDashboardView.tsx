import React, { useState, useRef } from 'react';
import { 
  Student, 
  Teacher, 
  ScheduleItem, 
  SchoolLevel,
  AdminRole,
  SchoolBranding,
  GoogleSheetsConfig
} from '../types';
import { 
  downloadTeacherExcelTemplate, 
  downloadStudentExcelTemplate, 
  downloadAchievementsExcelTemplate,
  downloadWeeklyScheduleExcelTemplate,
  readExcelFile, 
  mapExcelToTeachers, 
  mapExcelToStudents,
  mapExcelRowsToSchedules
} from '../utils/excelUtils';
import { 
  Shield, 
  Users, 
  UserCheck, 
  CalendarDays, 
  FileSpreadsheet, 
  Upload, 
  Download, 
  Plus, 
  Edit3, 
  Trash2, 
  Search, 
  ArrowLeft, 
  CheckCircle, 
  AlertCircle, 
  X, 
  FileCheck, 
  Layers, 
  Sparkles,
  Database,
  FileCode,
  RotateCcw,
  CheckCircle2,
  CalendarPlus,
  UserPlus,
  Crown,
  Lock,
  ShieldAlert,
  Settings
} from 'lucide-react';
import { MasterAdminControlPanel } from './MasterAdminControlPanel';

interface AdminDashboardViewProps {
  students: Student[];
  teachers: Teacher[];
  schedules: ScheduleItem[];
  levelFilter: SchoolLevel;
  setLevelFilter: (level: SchoolLevel) => void;
  onExitAdminView: () => void;
  onOpenAddStudent: () => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (id: string, name: string) => void;
  onImportStudents: (newStudents: Student[], replace: boolean) => void;
  onOpenAddTeacher: () => void;
  onEditTeacher: (teacher: Teacher) => void;
  onDeleteTeacher: (id: string, name: string) => void;
  onImportTeachers: (newTeachers: Teacher[], replace: boolean) => void;
  onOpenManageUnits?: () => void;
  onOpenAddSchedule: () => void;
  onEditSchedule: (schedule: ScheduleItem) => void;
  onDeleteSchedule: (id: string, title: string) => void;
  onImportSchedules: (newSchedules: ScheduleItem[], replace: boolean) => void;
  academicYear?: string;
  availableYears?: string[];
  onSelectYear?: (year: string) => void;
  onAddNewYear?: (year: string, carryOverStudents: boolean) => void;
  onExportJSON: () => void;
  onExportStudentsCSV: () => void;
  onExportAttendanceCSV: () => void;
  onImportJSON: (data: any) => void;
  onResetToSample: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  adminRole: AdminRole;
  branding: SchoolBranding;
  onUpdateBranding: (newBranding: SchoolBranding) => void;
  adminPassword: string;
  masterPassword: string;
  onUpdateAdminPassword: (newPass: string) => void;
  onUpdateMasterPassword: (newPass: string) => void;
  onElevateToMaster: (passwordAttempt: string) => boolean;
  googleSheetsConfig: GoogleSheetsConfig;
  onUpdateGoogleSheetsConfig: (newConfig: GoogleSheetsConfig) => void;
  onSyncAllGoogleSheets: () => Promise<void>;
  onSyncSingleGoogleSheet?: (categoryKey: keyof GoogleSheetsConfig) => Promise<void>;
  isSyncingSheets?: boolean;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  students,
  teachers,
  schedules,
  levelFilter,
  setLevelFilter,
  onExitAdminView,
  onOpenAddStudent,
  onEditStudent,
  onDeleteStudent,
  onImportStudents,
  onOpenAddTeacher,
  onEditTeacher,
  onDeleteTeacher,
  onImportTeachers,
  onOpenManageUnits,
  onOpenAddSchedule,
  onEditSchedule,
  onDeleteSchedule,
  onImportSchedules,
  academicYear = '2026',
  availableYears = ['2025', '2026'],
  onSelectYear,
  onAddNewYear,
  onExportJSON,
  onExportStudentsCSV,
  onExportAttendanceCSV,
  onImportJSON,
  onResetToSample,
  onShowToast,
  adminRole,
  branding,
  onUpdateBranding,
  adminPassword,
  masterPassword,
  onUpdateAdminPassword,
  onUpdateMasterPassword,
  onElevateToMaster,
  googleSheetsConfig,
  onUpdateGoogleSheetsConfig,
  onSyncAllGoogleSheets,
  onSyncSingleGoogleSheet,
  isSyncingSheets = false
}) => {
  const [adminTab, setAdminTab] = useState<'guru' | 'murid' | 'takwim' | 'data' | 'master'>('guru');

  // Search queries
  const [searchTeacher, setSearchTeacher] = useState('');
  const [searchStudent, setSearchStudent] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('ALL');

  // File Inputs
  const teacherFileInputRef = useRef<HTMLInputElement>(null);
  const studentFileInputRef = useRef<HTMLInputElement>(null);
  const scheduleFileInputRef = useRef<HTMLInputElement>(null);
  const backupFileInputRef = useRef<HTMLInputElement>(null);

  // Excel Preview States
  const [teacherPreview, setTeacherPreview] = useState<{
    isOpen: boolean;
    fileName: string;
    teachers: Teacher[];
    replace: boolean;
  }>({
    isOpen: false,
    fileName: '',
    teachers: [],
    replace: false
  });

  const [studentPreview, setStudentPreview] = useState<{
    isOpen: boolean;
    fileName: string;
    students: Student[];
    replace: boolean;
  }>({
    isOpen: false,
    fileName: '',
    students: [],
    replace: false
  });

  const [schedulePreview, setSchedulePreview] = useState<{
    isOpen: boolean;
    fileName: string;
    schedules: ScheduleItem[];
    replace: boolean;
  }>({
    isOpen: false,
    fileName: '',
    schedules: [],
    replace: false
  });

  // New Academic Year Modal State
  const [isNewYearModalOpen, setIsNewYearModalOpen] = useState(false);
  const [newYearInput, setNewYearInput] = useState(() => {
    const nextY = parseInt(academicYear, 10) + 1;
    return isNaN(nextY) ? '2027' : String(nextY);
  });
  const [carryOverStudents, setCarryOverStudents] = useState(true);

  // Handle Teacher Excel Upload
  const handleTeacherFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (adminRole !== 'admin' && adminRole !== 'master_admin') {
      onShowToast('Akses Ditolak: Hanya Admin dan Master Admin dibenarkan memuat naik fail Excel.', 'error');
      if (e.target) e.target.value = '';
      return;
    }

    try {
      const rawRows = await readExcelFile(file);
      const parsedTeachers = mapExcelToTeachers(rawRows);

      if (parsedTeachers.length === 0) {
        onShowToast('Tiada maklumat guru yang sah ditemui dalam fail Excel.', 'error');
        return;
      }

      setTeacherPreview({
        isOpen: true,
        fileName: file.name,
        teachers: parsedTeachers,
        replace: false
      });
    } catch (err: any) {
      onShowToast(`Ralat membaca fail Excel: ${err.message || 'Format tidak disokong'}`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Confirm Teacher Import
  const handleConfirmTeacherImport = () => {
    if (adminRole !== 'admin' && adminRole !== 'master_admin') {
      onShowToast('Akses Ditolak: Hanya Admin dan Master Admin dibenarkan memuat naik fail Excel.', 'error');
      return;
    }
    onImportTeachers(teacherPreview.teachers, teacherPreview.replace);
    setTeacherPreview({ isOpen: false, fileName: '', teachers: [], replace: false });
    onShowToast(`Berjaya memuat naik ${teacherPreview.teachers.length} rekod guru penasihat dari Excel!`, 'success');
  };

  // Handle Student Excel Upload
  const handleStudentFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (adminRole !== 'admin' && adminRole !== 'master_admin') {
      onShowToast('Akses Ditolak: Hanya Admin dan Master Admin dibenarkan memuat naik fail Excel.', 'error');
      if (e.target) e.target.value = '';
      return;
    }

    try {
      const rawRows = await readExcelFile(file);
      const parsedStudents = mapExcelToStudents(rawRows);

      if (parsedStudents.length === 0) {
        onShowToast('Tiada maklumat murid yang sah ditemui dalam fail Excel.', 'error');
        return;
      }

      setStudentPreview({
        isOpen: true,
        fileName: file.name,
        students: parsedStudents,
        replace: false
      });
    } catch (err: any) {
      onShowToast(`Ralat membaca fail Excel: ${err.message || 'Format tidak disokong'}`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Confirm Student Import
  const handleConfirmStudentImport = () => {
    if (adminRole !== 'admin' && adminRole !== 'master_admin') {
      onShowToast('Akses Ditolak: Hanya Admin dan Master Admin dibenarkan memuat naik fail Excel.', 'error');
      return;
    }
    onImportStudents(studentPreview.students, studentPreview.replace);
    setStudentPreview({ isOpen: false, fileName: '', students: [], replace: false });
    onShowToast(`Berjaya memuat naik ${studentPreview.students.length} rekod murid dari Excel!`, 'success');
  };

  // Handle Schedule Excel Upload
  const handleScheduleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (adminRole !== 'admin' && adminRole !== 'master_admin') {
      onShowToast('Akses Ditolak: Hanya Admin dan Master Admin dibenarkan memuat naik fail Excel.', 'error');
      if (e.target) e.target.value = '';
      return;
    }

    try {
      const rawRows = await readExcelFile(file);
      const parsedSchedules = mapExcelRowsToSchedules(rawRows);

      if (parsedSchedules.length === 0) {
        onShowToast('Tiada maklumat tarikh/aktiviti yang sah ditemui dalam fail Excel. Sila pastikan format templat digunakan.', 'error');
        return;
      }

      setSchedulePreview({
        isOpen: true,
        fileName: file.name,
        schedules: parsedSchedules,
        replace: false
      });
    } catch (err: any) {
      onShowToast(`Ralat membaca fail Excel: ${err.message || 'Format tidak disokong'}`, 'error');
    } finally {
      e.target.value = '';
    }
  };

  // Confirm Schedule Import
  const handleConfirmScheduleImport = () => {
    if (adminRole !== 'admin' && adminRole !== 'master_admin') {
      onShowToast('Akses Ditolak: Hanya Admin dan Master Admin dibenarkan memuat naik fail Excel.', 'error');
      return;
    }
    onImportSchedules(schedulePreview.schedules, schedulePreview.replace);
    const count = schedulePreview.schedules.length;
    setSchedulePreview({ isOpen: false, fileName: '', schedules: [], replace: false });
    onShowToast(`Berjaya mengimport ${count} tarikh perjumpaan takwim dengan lokasi aktiviti dari Excel!`, 'success');
  };

  // Submit New Year
  const handleCreateNewYear = () => {
    const cleanYear = newYearInput.trim();
    if (!cleanYear) {
      onShowToast('Sila masukkan tahun akademik yang sah (contoh: 2027).', 'error');
      return;
    }
    if (availableYears.includes(cleanYear)) {
      onShowToast(`Tahun ${cleanYear} sudah wujud dalam sistem. Sila pilih tahun tersebut dari senarai.`, 'info');
      if (onSelectYear) onSelectYear(cleanYear);
      setIsNewYearModalOpen(false);
      return;
    }
    if (onAddNewYear) {
      onAddNewYear(cleanYear, carryOverStudents);
      setIsNewYearModalOpen(false);
    }
  };

  // Filtered teachers for admin table
  const filteredTeachers = teachers.filter((t) => {
    if (levelFilter !== 'ALL' && t.level !== 'Semua' && t.level !== levelFilter) {
      return false;
    }
    if (!searchTeacher.trim()) return true;
    const q = searchTeacher.toLowerCase();
    return (
      t.name.toLowerCase().includes(q) ||
      t.role.toLowerCase().includes(q) ||
      (t.uniform && t.uniform.toLowerCase().includes(q)) ||
      (t.sports && t.sports.toLowerCase().includes(q)) ||
      (t.club && t.club.toLowerCase().includes(q))
    );
  });

  // Filtered students for admin table
  const filteredStudents = students.filter((s) => {
    if (levelFilter !== 'ALL' && s.level !== levelFilter) {
      return false;
    }
    if (studentClassFilter !== 'ALL' && s.class !== studentClassFilter) {
      return false;
    }
    if (!searchStudent.trim()) return true;
    const q = searchStudent.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.class.toLowerCase().includes(q) ||
      (s.studentId && s.studentId.toLowerCase().includes(q)) ||
      (s.uniform && s.uniform.toLowerCase().includes(q)) ||
      (s.sports && s.sports.toLowerCase().includes(q)) ||
      (s.club && s.club.toLowerCase().includes(q))
    );
  });

  // Unique classes for filtering
  const availableClasses = Array.from(new Set(students.map((s) => s.class))).sort();

  if (adminRole !== 'admin' && adminRole !== 'master_admin') {
    return (
      <div className="max-w-xl mx-auto my-12 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 text-center space-y-4 shadow-sm animate-in fade-in duration-200">
        <div className="w-14 h-14 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto border border-amber-200">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-black text-slate-900">
            Akses Terhad: Pusat Kawalan Pentadbir
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            Fungsi muat naik fail Excel (seperti jadual dan takwim, senarai murid, dan nama guru penasihat) hanya boleh diakses oleh <strong>Admin</strong> dan <strong>Master Admin</strong> sahaja.
          </p>
        </div>
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700 text-left space-y-1.5">
          <div className="font-bold flex items-center gap-1.5 text-slate-900">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>Fungsi Guru Tetap Dibuka:</span>
          </div>
          <p className="text-[11px] text-slate-500">
            Semua guru dibenarkan mencetak apa-apa paparan pada papan pemuka termasuk jadual mingguan, kehadiran, senarai murid, dan rekod penglibatan/pencapaian.
          </p>
        </div>
        <div className="pt-2 flex justify-center gap-2">
          <button
            onClick={onExitAdminView}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer shadow-xs"
          >
            Kembali ke Papan Pemuka
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Admin Command Header - Bento Dark Style */}
      <div className="bg-slate-900 text-white p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black shadow-inner shrink-0">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-black tracking-tight text-white uppercase">
                Pusat Kawalan Pentadbir (Dashboard Admin)
              </h1>
              <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">
                Akses Penuh
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Urus dan tetapkan senarai guru, murid, muat naik fail Excel, dan susun takwim kokurikulum secara berpusat.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end">
          <button
            onClick={onExitAdminView}
            className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Portal Guru</span>
          </button>
        </div>
      </div>

      {/* Admin KPI Quick Stats - Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div 
          onClick={() => setAdminTab('guru')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Guru Penasihat</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{teachers.length}</div>
          <div className="text-[11px] text-indigo-600 font-semibold mt-1 flex items-center gap-1">
            <span>Urus & Muat Naik Excel</span>
            <span>&rarr;</span>
          </div>
        </div>

        <div 
          onClick={() => setAdminTab('murid')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Pendaftaran Murid</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{students.length}</div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
            <span>Urus & Muat Naik Excel</span>
            <span>&rarr;</span>
          </div>
        </div>

        <div 
          onClick={() => setAdminTab('takwim')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Takwim Perjumpaan</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{schedules.length}</div>
          <div className="text-[11px] text-amber-700 font-semibold mt-1 flex items-center gap-1">
            <span>Rancang & Kemaskini Sesi</span>
            <span>&rarr;</span>
          </div>
        </div>

        <div 
          onClick={() => setAdminTab('data')}
          className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 transition cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Pangkalan Data</span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <Database className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">Aktif</div>
          <div className="text-[11px] text-purple-700 font-semibold mt-1 flex items-center gap-1">
            <span>Sandaran JSON & Reset</span>
            <span>&rarr;</span>
          </div>
        </div>
      </div>

      {/* Admin Subtabs Bar - Bento Pill Strip */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-2">
        <button
          onClick={() => setAdminTab('guru')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-2 cursor-pointer ${
            adminTab === 'guru'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>Pengurusan Guru Penasihat & Upload Excel</span>
        </button>

        <button
          onClick={() => setAdminTab('murid')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-2 cursor-pointer ${
            adminTab === 'murid'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Pengurusan Murid & Upload Excel</span>
        </button>

        <button
          onClick={() => setAdminTab('takwim')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-2 cursor-pointer ${
            adminTab === 'takwim'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>Pengurusan Jadual & Takwim</span>
        </button>

        <button
          onClick={() => setAdminTab('data')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-2 cursor-pointer ${
            adminTab === 'data'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Sandaran & Arkib Pangkalan Data</span>
        </button>

        <button
          onClick={() => setAdminTab('master')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs transition flex items-center space-x-2 cursor-pointer ${
            adminTab === 'master'
              ? 'bg-amber-500 text-slate-950 shadow-xs border border-amber-400 font-extrabold'
              : 'text-amber-800 bg-amber-50/70 hover:bg-amber-100 hover:text-amber-950 border border-amber-200/80'
          }`}
        >
          <Crown className="w-4 h-4 text-amber-600" />
          <span>Kawalan Master Admin</span>
          {adminRole === 'master_admin' ? (
            <span className="bg-slate-950 text-amber-300 text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase">
              👑 Aktif
            </span>
          ) : (
            <span className="bg-amber-200 text-amber-900 text-[9px] px-1.5 py-0.5 rounded-md font-bold uppercase">
              🔒 Perlu Kata Laluan
            </span>
          )}
        </button>
      </div>

      {/* SUBTAB 1: GURU PENASIHAT & EXCEL IMPORT */}
      {adminTab === 'guru' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Excel Import Card for Teachers - Bento Style */}
          <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="bg-indigo-500/30 text-indigo-300 border border-indigo-400/40 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md">
                    Import Excel / CSV
                  </span>
                  <h3 className="text-base font-bold text-white">
                    Muat Naik Fail Excel Guru Penasihat
                  </h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Sediakan fail Excel mengandungi <strong>ID Guru</strong> (cth: G01, G02 untuk kemudahan guru log masuk), nama guru, jawatan/peranan, unit beruniform, sukan, dan kelab untuk dimuat naik terus ke pangkalan data sekolah tanpa perlu menaip satu demi satu.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={downloadTeacherExcelTemplate}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
                  title="Muat turun contoh format fail Excel untuk guru lengkap dengan ruangan ID Guru"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Muat Turun Templat Excel Guru (.xlsx)</span>
                </button>

                <input
                  type="file"
                  ref={teacherFileInputRef}
                  onChange={handleTeacherFileChange}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />

                <button
                  onClick={() => teacherFileInputRef.current?.click()}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-md cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pilih Fail Excel / CSV Guru</span>
                </button>
              </div>
            </div>
          </div>

          {/* Teacher Management Table Card - Bento Style */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  <span>Senarai Guru Penasihat Semasa ({filteredTeachers.length})</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tambah manual, kemaskini jawatan atau padam rekod guru penasihat.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                {onOpenManageUnits && (
                  <button
                    onClick={onOpenManageUnits}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
                    title="Urus senarai jenis uniform, sukan, dan kelab bagi pilihan scroll down"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Urus Pilihan Dropdown Unit</span>
                  </button>
                )}

                <button
                  onClick={onOpenAddTeacher}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>+ Tambah Guru Penasihat (Manual)</span>
                </button>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTeacher}
                  onChange={(e) => setSearchTeacher(e.target.value)}
                  placeholder="Cari nama guru, jawatan, atau unit penasihat..."
                  className="w-full text-xs pl-10 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                />
              </div>

              <div>
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as SchoolLevel)}
                  className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold cursor-pointer"
                >
                  <option value="ALL">Semua Peringkat Sekolah</option>
                  <option value="Rendah">Sekolah Rendah Sahaja</option>
                  <option value="Menengah">Sekolah Menengah Sahaja</option>
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="p-3 w-12 text-center">#</th>
                    <th className="p-3 w-24">ID Guru</th>
                    <th className="p-3">Nama Guru</th>
                    <th className="p-3">Jawatan / Peranan</th>
                    <th className="p-3">Peringkat</th>
                    <th className="p-3">Unit Beruniform</th>
                    <th className="p-3">Sukan & Permainan</th>
                    <th className="p-3">Kelab & Persatuan</th>
                    <th className="p-3 text-center">Tindakan Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTeachers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400 text-xs">
                        Tiada rekod guru penasihat ditemui.
                      </td>
                    </tr>
                  ) : (
                    filteredTeachers.map((t, idx) => (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                        <td className="p-3">
                          <span className="font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200/90 px-2 py-0.5 rounded text-[11px]">
                            {t.id}
                          </span>
                        </td>
                        <td className="p-3 font-bold text-slate-900">{t.name}</td>
                        <td className="p-3">
                          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-bold">
                            {t.role}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            t.level === 'Semua' ? 'bg-purple-100 text-purple-800' :
                            t.level === 'Rendah' ? 'bg-teal-100 text-teal-800' :
                            'bg-indigo-100 text-indigo-800'
                          }`}>
                            {t.level === 'Semua' ? 'Rendah & Menengah' : `Sekolah ${t.level}`}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 font-medium">{t.uniform || '-'}</td>
                        <td className="p-3 text-slate-600 font-medium">{t.sports || '-'}</td>
                        <td className="p-3 text-slate-600 font-medium">{t.club || '-'}</td>
                        <td className="p-3 text-center">
                          <div className="inline-flex items-center space-x-1">
                            <button
                              onClick={() => onEditTeacher(t)}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                              title="Edit Maklumat Guru"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteTeacher(t.id, t.name)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Padam Guru"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: PENDAFTARAN MURID & EXCEL IMPORT */}
      {adminTab === 'murid' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          {/* Excel Import Card for Students - Bento Style */}
          <div className="bg-gradient-to-r from-emerald-950 to-slate-900 text-white p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-xs">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="bg-emerald-500/30 text-emerald-300 border border-emerald-400/40 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md">
                    Import Excel / CSV
                  </span>
                  <h3 className="text-base font-bold text-white">
                    Muat Naik Fail Excel Senarai Murid
                  </h3>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Muat naik fail Excel senarai murid bersama kelas, peringkat, dan pendaftaran unit kokurikulum (Uniform, Sukan, Kelab) untuk kemasukan pukal segera.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={downloadStudentExcelTemplate}
                  className="bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
                  title="Muat turun templat Excel rasmi untuk murid"
                >
                  <Download className="w-4 h-4 text-emerald-400" />
                  <span>Muat Turun Templat Excel Murid (.xlsx)</span>
                </button>

                <input
                  type="file"
                  ref={studentFileInputRef}
                  onChange={handleStudentFileChange}
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                />

                <button
                  onClick={() => studentFileInputRef.current?.click()}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-md cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pilih Fail Excel / CSV Murid</span>
                </button>
              </div>
            </div>
          </div>

          {/* Student Management Table Card - Bento Style */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>Senarai Murid Semasa ({filteredStudents.length} orang)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Daftar murid manual, kemaskini unit kokurikulum dan peranan jawatan, atau padam rekod murid.
                </p>
              </div>

              <button
                onClick={onOpenAddStudent}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer self-start md:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Daftar Murid Baru (Manual)</span>
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-2 relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchStudent}
                  onChange={(e) => setSearchStudent(e.target.value)}
                  placeholder="Cari nama murid, kelas, atau unit..."
                  className="w-full text-xs pl-10 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50"
                />
              </div>

              <div>
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as SchoolLevel)}
                  className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold cursor-pointer"
                >
                  <option value="ALL">Semua Peringkat</option>
                  <option value="Rendah">Sekolah Rendah</option>
                  <option value="Menengah">Sekolah Menengah</option>
                </select>
              </div>

              <div>
                <select
                  value={studentClassFilter}
                  onChange={(e) => setStudentClassFilter(e.target.value)}
                  className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-slate-50 font-semibold cursor-pointer"
                >
                  <option value="ALL">Semua Kelas</option>
                  {availableClasses.map((c) => (
                    <option key={c} value={c}>
                      Kelas: {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="p-3 w-12 text-center">#</th>
                    <th className="p-3">Nama Murid</th>
                    <th className="p-3">Kelas</th>
                    <th className="p-3">Peringkat</th>
                    <th className="p-3">Unit Beruniform</th>
                    <th className="p-3">Sukan & Permainan</th>
                    <th className="p-3">Kelab & Persatuan</th>
                    <th className="p-3 text-center">Tindakan Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400 text-xs">
                        Tiada rekod murid ditemui untuk tapisan ini.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                        <td className="p-3">
                          <p className="font-bold text-slate-900">{s.name}</p>
                          <p className="text-[10px] text-slate-400">{s.studentId || '-'}</p>
                        </td>
                        <td className="p-3">
                          <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-bold">
                            {s.class}
                          </span>
                        </td>
                        <td className="p-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            s.level === 'Rendah' ? 'bg-teal-100 text-teal-800' : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {s.level}
                          </span>
                        </td>
                        <td className="p-3 text-slate-600 font-medium">
                          {s.uniform || '-'}
                          {s.uniformRole && s.uniformRole !== 'Ahli Biasa' && (
                            <span className="block text-[10px] text-indigo-600 font-bold">{s.uniformRole}</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-600 font-medium">
                          {s.sports || '-'}
                          {s.sportsRole && s.sportsRole !== 'Ahli Biasa' && (
                            <span className="block text-[10px] text-amber-700 font-bold">{s.sportsRole}</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-600 font-medium">
                          {s.club || '-'}
                          {s.clubRole && s.clubRole !== 'Ahli Biasa' && (
                            <span className="block text-[10px] text-purple-700 font-bold">{s.clubRole}</span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <div className="inline-flex items-center space-x-1">
                            <button
                              onClick={() => onEditStudent(s)}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                              title="Edit Maklumat Murid"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteStudent(s.id, s.name)}
                              className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Padam Murid"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: JADUAL & TAKWIM */}
      {adminTab === 'takwim' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          
          {/* EXCEL IMPORT / EXPORT BANNER FOR JADUAL & TAKWIM */}
          <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
            <div className="flex items-center gap-3.5">
              <div className="p-3 bg-amber-600 text-white rounded-xl shadow-xs shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-slate-900 text-xs sm:text-sm">
                  Pengurusan Takwim Mingguan Melalui Fail Excel (.xlsx)
                </h4>
                <p className="text-[11px] text-slate-600 mt-0.5 max-w-xl">
                  Muat naik fail jadual yang mengandungi tarikh, masa Sekolah Rendah/Menengah, serta perincian penempatan lokasi setiap aktiviti unit kokurikulum.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={downloadWeeklyScheduleExcelTemplate}
                className="bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-2xs cursor-pointer"
                title="Muat turun templat takwim mingguan rasmi Sekolah Tinta"
              >
                <Download className="w-3.5 h-3.5 text-amber-700" />
                <span>Templat Takwim (.xlsx)</span>
              </button>

              <button
                onClick={() => scheduleFileInputRef.current?.click()}
                className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
                title="Muat naik fail Excel jadual takwim"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Muat Naik Fail Excel</span>
              </button>

              <input
                ref={scheduleFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleScheduleFileChange}
                className="hidden"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-amber-600" />
                  <span>Pengurusan Takwim Perjumpaan Kokurikulum ({schedules.length} sesi)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tambah perjumpaan baru, kemaskini tarikh/masa/zon tempat, atau padam sesi takwim.
                </p>
              </div>

              <button
                onClick={onOpenAddSchedule}
                className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer self-start md:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Rancang Perjumpaan Baru</span>
              </button>
            </div>

            {/* Schedule Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-extrabold border-b border-slate-200">
                  <tr>
                    <th className="p-3 w-12 text-center">#</th>
                    <th className="p-3">Tarikh</th>
                    <th className="p-3">Masa</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Aktiviti / Tajuk Perjumpaan</th>
                    <th className="p-3">Zon Tempat</th>
                    <th className="p-3">Sasaran</th>
                    <th className="p-3 text-center">Tindakan Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schedules.map((sc, idx) => (
                    <tr key={sc.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3 text-center text-slate-400 font-semibold">{idx + 1}</td>
                      <td className="p-3 font-bold text-slate-900 whitespace-nowrap">{sc.date}</td>
                      <td className="p-3 text-slate-600 whitespace-nowrap">{sc.time}</td>
                      <td className="p-3">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          sc.category === 'Unit Beruniform' ? 'bg-emerald-100 text-emerald-800' :
                          sc.category === 'Sukan & Permainan' ? 'bg-amber-100 text-amber-800' :
                          'bg-purple-100 text-purple-800'
                        }`}>
                          {sc.category}
                        </span>
                      </td>
                      <td className="p-3 font-semibold text-slate-800">{sc.title}</td>
                      <td className="p-3 text-slate-600">{sc.venue}</td>
                      <td className="p-3">
                        <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
                          {sc.target}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="inline-flex items-center space-x-1">
                          <button
                            onClick={() => onEditSchedule(sc)}
                            className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                            title="Edit Jadual"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteSchedule(sc.id, sc.title)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                            title="Padam Jadual"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 4: DATA & BACKUP */}
      {adminTab === 'data' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          
          {/* PENGURUSAN SESI TAHUN PERSEKOLAHAN & ARKIB SEJARAH */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                    <CalendarDays className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                      Pengurusan Sesi Tahun Persekolahan & Arkib Sejarah Kokurikulum
                    </h3>
                    <p className="text-xs text-slate-500">
                      Sistem menyimpan rekod secara berasingan mengikut tahun persekolahan. Data tahun-tahun lepas tidak dipadam dan kekal sebagai arkib rujukan sekolah.
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  const nextY = parseInt(academicYear, 10) + 1;
                  setNewYearInput(isNaN(nextY) ? '2027' : String(nextY));
                  setCarryOverStudents(true);
                  setIsNewYearModalOpen(true);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer self-start md:self-auto shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>+ Tambah Sesi Tahun Baharu</span>
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200/80">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-700">Sesi Aktif Semasa:</span>
                <span className="bg-indigo-600 text-white font-black text-xs px-3 py-1 rounded-lg shadow-2xs">
                  Sesi {academicYear}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">Pilih / Buka Arkib Tahun:</span>
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    onClick={() => {
                      if (onSelectYear && yr !== academicYear) {
                        onSelectYear(yr);
                        onShowToast(`Beralih ke rekod sesi kokurikulum ${yr}.`, 'info');
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center space-x-1.5 border ${
                      yr === academicYear
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-2xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{yr}</span>
                    {yr === academicYear ? (
                      <span className="text-[10px] bg-indigo-600 text-white px-1.5 py-0.2 rounded font-bold">Aktif</span>
                    ) : (
                      <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded font-semibold">Arkib</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Card 1: Backup & Export */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                  <Download className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-slate-900">Eksport Sandaran Penuh</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Muat turun fail sandaran pangkalan data sistem (JSON) dan hamparan murid (CSV) untuk arkib sekolah.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  onClick={onExportJSON}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <FileCode className="w-4 h-4" />
                  <span>Muat Turun Sandaran (JSON)</span>
                </button>
                <button
                  onClick={onExportStudentsCSV}
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  <span>Eksport CSV Murid</span>
                </button>
                <button
                  onClick={onExportAttendanceCSV}
                  className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 border border-slate-200 cursor-pointer"
                >
                  <FileCheck className="w-4 h-4 text-indigo-600" />
                  <span>Eksport Matriks Kehadiran (CSV)</span>
                </button>
                <button
                  onClick={downloadAchievementsExcelTemplate}
                  className="w-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-700" />
                  <span>Templat Excel Pencapaian (.xlsx)</span>
                </button>
              </div>
            </div>

            {/* Card 2: Pulihkan Data / Import JSON */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                  <Upload className="w-5 h-5" />
                </div>
                <h4 className="font-bold text-sm text-slate-900">Pulihkan Sandaran (JSON)</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Muat naik fail sandaran JSON yang telah dieksport terdahulu untuk memulihkan rekod kokurikulum.
                </p>
              </div>

              <div className="pt-2">
                <input
                  type="file"
                  ref={backupFileInputRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (event) => {
                      try {
                        const json = JSON.parse(event.target?.result as string);
                        onImportJSON(json);
                      } catch {
                        onShowToast('Fail JSON tidak sah.', 'error');
                      }
                    };
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                  accept=".json"
                  className="hidden"
                />
                <button
                  onClick={() => backupFileInputRef.current?.click()}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
                >
                  <Upload className="w-4 h-4" />
                  <span>Pilih Fail Sandaran JSON</span>
                </button>
              </div>
            </div>

            {/* Card 3: Reset Data Sekolah Tinta - Eksklusif Master Admin */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                    <RotateCcw className="w-5 h-5" />
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    adminRole === 'master_admin' 
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}>
                    {adminRole === 'master_admin' ? '👑 Master Sah' : '🔒 Khas Master Admin'}
                  </span>
                </div>
                <h4 className="font-bold text-sm text-slate-900">Tetapan Semula Data Asal</h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Padamkan semua data murid dan guru sedia ada supaya pangkalan data menjadi kosong dan bersedia untuk muat naik fail Excel sebenar Sekolah Tinta Glenmarie.
                </p>
                {adminRole !== 'master_admin' && (
                  <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200 font-medium">
                    Hanya Master Admin yang dibenarkan untuk memadamkan semua data sistem.
                  </p>
                )}
              </div>

              <div className="pt-2">
                {adminRole === 'master_admin' ? (
                  <button
                    onClick={onResetToSample}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer shadow-xs"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Data Sekolah Tinta</span>
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      onShowToast('Akses Terhad: Hanya Master Admin dibenarkan membuat Reset Data. Sila masukkan kata laluan Master Admin.', 'info');
                      setAdminTab('master');
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer border border-slate-300"
                  >
                    <Lock className="w-4 h-4 text-amber-600" />
                    <span>Reset Data (Kebenaran Master Admin Diperlukan)</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: KAWALAN MASTER ADMIN */}
      {adminTab === 'master' && (
        <MasterAdminControlPanel
          isMasterAdmin={adminRole === 'master_admin'}
          branding={branding}
          onUpdateBranding={onUpdateBranding}
          adminPassword={adminPassword}
          masterPassword={masterPassword}
          onUpdateAdminPassword={onUpdateAdminPassword}
          onUpdateMasterPassword={onUpdateMasterPassword}
          onResetAllData={onResetToSample}
          onElevateToMaster={onElevateToMaster}
          onShowToast={onShowToast}
          onOpenManageUnits={onOpenManageUnits}
          googleSheetsConfig={googleSheetsConfig}
          onUpdateGoogleSheetsConfig={onUpdateGoogleSheetsConfig}
          onSyncAllGoogleSheets={onSyncAllGoogleSheets}
          onSyncSingleGoogleSheet={onSyncSingleGoogleSheet}
          isSyncingSheets={isSyncingSheets}
        />
      )}

      {/* TEACHER EXCEL PREVIEW MODAL */}
      {teacherPreview.isOpen && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base">
                    Sahkan Muat Naik Excel Guru Penasihat
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Fail: <strong>{teacherPreview.fileName}</strong> ({teacherPreview.teachers.length} rekod dikesan)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setTeacherPreview({ isOpen: false, fileName: '', teachers: [], replace: false })}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="p-3.5 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-900 flex items-center justify-between">
                <span>
                  Sistem telah menganalisis fail Excel anda dan bersedia untuk memasukkan <strong>{teacherPreview.teachers.length} orang guru</strong>.
                </span>
                <span className="font-bold">Format disokong: .xlsx / .xls / .csv</span>
              </div>

              {/* Mode Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Pilihan Kemasukan Data:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setTeacherPreview((prev) => ({ ...prev, replace: false }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      !teacherPreview.replace
                        ? 'bg-indigo-50/70 border-indigo-500 text-indigo-900'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                      <span>Tambah ke Senarai Sedia Ada (Append)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Kekalkan senarai guru sedia ada dan tambahkan guru baru dari fail ini.
                    </p>
                  </div>

                  <div
                    onClick={() => setTeacherPreview((prev) => ({ ...prev, replace: true }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      teacherPreview.replace
                        ? 'bg-rose-50/70 border-rose-500 text-rose-900'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>Gantikan Keseluruhan Senarai (Replace)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Padam semua rekod guru sedia ada dan gantikan sepenuhnya dengan fail ini.
                    </p>
                  </div>
                </div>
              </div>

              {/* Preview Table */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-800">Pratonton Rekod Guru Yang Dikesan:</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-64">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-extrabold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Nama Guru</th>
                        <th className="p-2.5">Jawatan</th>
                        <th className="p-2.5">Peringkat</th>
                        <th className="p-2.5">Uniform</th>
                        <th className="p-2.5">Sukan</th>
                        <th className="p-2.5">Kelab</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {teacherPreview.teachers.map((t, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-900">{t.name}</td>
                          <td className="p-2.5 text-slate-600">{t.role}</td>
                          <td className="p-2.5">{t.level}</td>
                          <td className="p-2.5 text-slate-600">{t.uniform || '-'}</td>
                          <td className="p-2.5 text-slate-600">{t.sports || '-'}</td>
                          <td className="p-2.5 text-slate-600">{t.club || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setTeacherPreview({ isOpen: false, fileName: '', teachers: [], replace: false })}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmTeacherImport}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Sahkan & Masukkan ({teacherPreview.teachers.length} Guru)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STUDENT EXCEL PREVIEW MODAL */}
      {studentPreview.isOpen && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base">
                    Sahkan Muat Naik Excel Senarai Murid
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Fail: <strong>{studentPreview.fileName}</strong> ({studentPreview.students.length} murid dikesan)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setStudentPreview({ isOpen: false, fileName: '', students: [], replace: false })}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center justify-between">
                <span>
                  Sistem telah menganalisis fail Excel anda dan bersedia untuk memasukkan <strong>{studentPreview.students.length} orang murid</strong>.
                </span>
                <span className="font-bold">Format disokong: .xlsx / .xls / .csv</span>
              </div>

              {/* Mode Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Pilihan Kemasukan Data:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setStudentPreview((prev) => ({ ...prev, replace: false }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      !studentPreview.replace
                        ? 'bg-emerald-50/70 border-emerald-500 text-emerald-900'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Tambah ke Senarai Sedia Ada (Append)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Kekalkan rekod murid sedia ada dan tambahkan murid baru dari fail ini.
                    </p>
                  </div>

                  <div
                    onClick={() => setStudentPreview((prev) => ({ ...prev, replace: true }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      studentPreview.replace
                        ? 'bg-rose-50/70 border-rose-500 text-rose-900'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>Gantikan Keseluruhan Senarai (Replace)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Padam semua murid sedia ada dan gantikan sepenuhnya dengan fail ini.
                    </p>
                  </div>
                </div>
              </div>

              {/* Preview Table */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-800">Pratonton Rekod Murid Yang Dikesan:</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-64">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-extrabold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Nama Murid</th>
                        <th className="p-2.5">Kelas</th>
                        <th className="p-2.5">Peringkat</th>
                        <th className="p-2.5">Uniform</th>
                        <th className="p-2.5">Sukan</th>
                        <th className="p-2.5">Kelab</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {studentPreview.students.map((s, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-900">{s.name}</td>
                          <td className="p-2.5 text-slate-700 font-semibold">{s.class}</td>
                          <td className="p-2.5">{s.level}</td>
                          <td className="p-2.5 text-slate-600">{s.uniform || '-'}</td>
                          <td className="p-2.5 text-slate-600">{s.sports || '-'}</td>
                          <td className="p-2.5 text-slate-600">{s.club || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setStudentPreview({ isOpen: false, fileName: '', students: [], replace: false })}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmStudentImport}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Sahkan & Masukkan ({studentPreview.students.length} Murid)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SCHEDULE EXCEL PREVIEW MODAL */}
      {schedulePreview.isOpen && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[85vh]">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <FileSpreadsheet className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-bold text-sm sm:text-base">
                    Sahkan Muat Naik Excel Jadual & Takwim
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Fail: <strong>{schedulePreview.fileName}</strong> ({schedulePreview.schedules.length} perjumpaan dikesan)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSchedulePreview({ isOpen: false, fileName: '', schedules: [], replace: false })}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center justify-between">
                <span>
                  Sistem telah membaca fail Excel anda dan bersedia memasukkan <strong>{schedulePreview.schedules.length} tarikh aktiviti</strong> berserta penempatan lokasi.
                </span>
                <span className="font-bold text-amber-800">Format: .xlsx / .xls / .csv</span>
              </div>

              {/* Mode Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700">Pilihan Kemasukan Data:</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    onClick={() => setSchedulePreview((prev) => ({ ...prev, replace: false }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      !schedulePreview.replace
                        ? 'bg-amber-50/70 border-amber-500 text-amber-950'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-amber-600" />
                      <span>Tambah ke Takwim Sedia Ada (Append)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Kekalkan jadual perjumpaan yang sedia ada dan tambahkan sesi baru dari fail ini.
                    </p>
                  </div>

                  <div
                    onClick={() => setSchedulePreview((prev) => ({ ...prev, replace: true }))}
                    className={`p-3 rounded-xl border cursor-pointer transition ${
                      schedulePreview.replace
                        ? 'bg-rose-50/70 border-rose-500 text-rose-900'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-rose-600" />
                      <span>Gantikan Keseluruhan Takwim (Replace)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Padam jadual takwim lama dan gantikan sepenuhnya dengan takwim baharu dari fail ini.
                    </p>
                  </div>
                </div>
              </div>

              {/* Preview Table */}
              <div className="space-y-1.5">
                <h4 className="text-xs font-bold text-slate-800">Pratonton Perjumpaan Yang Dikesan:</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl max-h-64">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-700 uppercase text-[10px] font-extrabold sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Tarikh</th>
                        <th className="p-2.5">Hari</th>
                        <th className="p-2.5">Kategori</th>
                        <th className="p-2.5">Masa Rendah</th>
                        <th className="p-2.5">Masa Menengah</th>
                        <th className="p-2.5">Lokasi Aktiviti</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {schedulePreview.schedules.map((sc, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="p-2.5 font-bold text-slate-900 whitespace-nowrap">{sc.date}</td>
                          <td className="p-2.5 text-slate-700">{sc.dayName || '-'}</td>
                          <td className="p-2.5">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                              {sc.category}
                            </span>
                          </td>
                          <td className="p-2.5 text-slate-600 whitespace-nowrap">{sc.primaryTime || sc.time}</td>
                          <td className="p-2.5 text-slate-600 whitespace-nowrap">{sc.secondaryTime || sc.time}</td>
                          <td className="p-2.5 text-slate-700">
                            {sc.unitAllocations && sc.unitAllocations.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                {sc.unitAllocations.map((a, aIdx) => (
                                  <span key={aIdx} className="bg-slate-100 border border-slate-200 text-[10px] px-1.5 py-0.5 rounded text-slate-700">
                                    {a.unitName}: <strong className="text-slate-900">{a.venue}</strong>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-500 italic">{sc.venue}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setSchedulePreview({ isOpen: false, fileName: '', schedules: [], replace: false })}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmScheduleImport}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Sahkan & Masukkan ({schedulePreview.schedules.length} Sesi)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* NEW ACADEMIC YEAR MODAL */}
      {isNewYearModalOpen && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center space-x-2">
                <CalendarDays className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-sm sm:text-base">
                  Tambah Sesi Tahun Baharu
                </h3>
              </div>
              <button
                onClick={() => setIsNewYearModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Tahun / Sesi Persekolahan:
                </label>
                <input
                  type="text"
                  value={newYearInput}
                  onChange={(e) => setNewYearInput(e.target.value)}
                  placeholder="Contoh: 2027 atau 2026/2027"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
                <label className="flex items-start space-x-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={carryOverStudents}
                    onChange={(e) => setCarryOverStudents(e.target.checked)}
                    className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 w-4 h-4"
                  />
                  <span className="text-xs text-slate-800 leading-snug">
                    <strong>Bawa ke hadapan (Carry forward) senarai murid & guru</strong> dari sesi sedia ada ({academicYear}) ke sesi baharu.
                  </span>
                </label>
                <p className="text-[11px] text-slate-500 pl-6.5">
                  Rekod kehadiran dan sesi takwim tahun baharu akan dikosongkan untuk perancangan baharu.
                </p>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-900 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Jaminan Arkib Sejarah:</span>
                </div>
                <p className="leading-relaxed">
                  Data bagi tahun <strong>{academicYear}</strong> tidak akan dipadam. Ia akan kekal disimpan sebagai arkib rujukan sekolah dan boleh dipilih semula bila-bila masa.
                </p>
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                onClick={() => setIsNewYearModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleCreateNewYear}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Cipta Sesi {newYearInput}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
