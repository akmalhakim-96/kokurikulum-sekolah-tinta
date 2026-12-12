import React, { useState, useMemo, useRef } from 'react';
import { searchStudentsByName } from '../sheetsBackend';
import { 
  Student, 
  SchoolLevel, 
  CoCuCategory, 
  StudentAchievementRecord, 
  EventLevel, 
  AchievementPlace,
  ParticipationType,
  AdminRole
} from '../types';
import { 
  Trophy, 
  Medal, 
  Plus, 
  Trash2, 
  Copy, 
  Save, 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Printer, 
  CheckCircle2, 
  Sparkles, 
  Users, 
  ChevronRight, 
  Info,
  Calendar,
  Layers,
  Award,
  BookOpen,
  ArrowRight,
  HelpCircle,
  FileSpreadsheet
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  downloadAchievementsExcelTemplate, 
  exportAchievementsToExcel, 
  mapExcelRowsToAchievements 
} from '../utils/excelUtils';
import { PrintAchievementsModal } from './PrintAchievementsModal';

interface AchievementsViewProps {
  students: Student[];
  achievements: StudentAchievementRecord[];
  levelFilter: SchoolLevel;
  onSaveAchievements: (records: StudentAchievementRecord[]) => void;
  onShowToast: (msg: string, type?: 'success' | 'info' | 'error') => void;
  schoolName?: string;
  badgeText?: string;
  adminRole?: AdminRole;
  onRequireAdmin?: (actionName: string) => void;
}

const EVENT_LEVEL_OPTIONS: EventLevel[] = [
  'Antarabangsa',
  'Kebangsaan',
  'Negeri',
  'Daerah / Zon',
  'Sekolah'
];

const ACHIEVEMENT_OPTIONS: { label: string; value: AchievementPlace; badgeClass: string }[] = [
  { label: 'Tempat Pertama (Johan / Emas)', value: 'Tempat Pertama', badgeClass: 'bg-amber-100 text-amber-900 border-amber-300 font-bold' },
  { label: 'Tempat Kedua (Naib Johan / Perak)', value: 'Tempat Kedua', badgeClass: 'bg-slate-200 text-slate-800 border-slate-300 font-bold' },
  { label: 'Tempat Ketiga (Ketiga / Gangsa)', value: 'Tempat Ketiga', badgeClass: 'bg-amber-50 text-amber-800 border-amber-200 font-semibold' },
  { label: 'Tempat Keempat', value: 'Tempat Keempat', badgeClass: 'bg-blue-50 text-blue-800 border-blue-200' },
  { label: 'Tempat Kelima', value: 'Tempat Kelima', badgeClass: 'bg-blue-50 text-blue-800 border-blue-200' },
  { label: 'Penyertaan Sahaja', value: 'Penyertaan Sahaja', badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
];

const QUICK_ACTIVITY_SUGGESTIONS = [
  'MSSD Olahraga',
  'MSSD Hoki',
  'MSSD Bola Baling',
  'MSSD Badminton',
  'Kejohanan Catur MSSD',
  'Kem Perkhemahan Perdana Badan Beruniform',
  'Pertandingan Robotik & Inovasi STEM',
  'Pertandingan Debat Bahasa Melayu',
  'Pertandingan Pidato Piala Diraja',
  'Kejohanan Pickleball Terbuka',
  'Pertandingan Kawad Kaki Peringkat Daerah',
  'Program NILAM Peringkat Negeri'
];

export const AchievementsView: React.FC<AchievementsViewProps> = ({
  students,
  achievements,
  levelFilter,
  onSaveAchievements,
  onShowToast,
  schoolName = 'Sekolah Tinta',
  badgeText = 'Glenmarie',
  adminRole = 'none',
  onRequireAdmin
}) => {
  // Navigation modes
  const [activeSubTab, setActiveSubTab] = useState<'student-form' | 'master-table' | 'team-batch'>('student-form');

  // Student selection state
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentSearchQuery, setStudentSearchQuery] = useState<string>('');
  const [classFilter, setClassFilter] = useState<string>('ALL');

  // Local draft of records for selected student
  const [studentDraftRecords, setStudentDraftRecords] = useState<StudentAchievementRecord[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Master Table filters
  const [masterSearch, setMasterSearch] = useState<string>('');
  const [masterLevelFilter, setMasterLevelFilter] = useState<string>('ALL');
  const [masterAchieveFilter, setMasterAchieveFilter] = useState<string>('ALL');

  // Team Batch State
  const [batchActivityName, setBatchActivityName] = useState<string>('');
  const [batchParticipationLevel, setBatchParticipationLevel] = useState<EventLevel>('Daerah / Zon');
  const [batchParticipationType, setBatchParticipationType] = useState<ParticipationType>('Penglibatan 1');
  const [batchAchievement, setBatchAchievement] = useState<AchievementPlace>('Penyertaan Sahaja');
  const [batchAchievementLevel, setBatchAchievementLevel] = useState<EventLevel>('Daerah / Zon');
  const [batchCategory, setBatchCategory] = useState<CoCuCategory>('Sukan & Permainan');
  const [batchYear, setBatchYear] = useState<string>('2026');
  const [batchNotes, setBatchNotes] = useState<string>('');
  const [batchSelectedStudentIds, setBatchSelectedStudentIds] = useState<string[]>([]);
  const [batchClassFilter, setBatchClassFilter] = useState<string>('ALL');
  const [batchNameQuery, setBatchNameQuery] = useState<string>('');

  // Print slip state
  const [printStudent, setPrintStudent] = useState<Student | null>(null);
  const [isPrintAchievementsModalOpen, setIsPrintAchievementsModalOpen] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Filter students by level and class
  const filteredStudents = useMemo(() => {
    const inScope = students.filter(s => {
      const matchLevel = levelFilter === 'ALL' || s.level === levelFilter;
      const matchClass = classFilter === 'ALL' || s.class === classFilter;
      return matchLevel && matchClass;
    });
    const q = studentSearchQuery.trim();
    if (!q) return inScope;
    // Taip sebahagian nama; murid yang paling hampir dipaparkan dahulu (tidak perlu ID).
    const byName = searchStudentsByName(inScope, q, 30);
    if (byName.length) return byName;
    return inScope.filter(s => s.class.toLowerCase().includes(q.toLowerCase()));
  }, [students, levelFilter, classFilter, studentSearchQuery]);

  // Unique classes for filtering
  const uniqueClasses = useMemo(() => {
    const set = new Set<string>();
    students.forEach(s => {
      if (levelFilter === 'ALL' || s.level === levelFilter) {
        set.add(s.class);
      }
    });
    return Array.from(set).sort();
  }, [students, levelFilter]);

  // If no student is selected yet, select the first available student if exists
  React.useEffect(() => {
    if (!selectedStudentId && filteredStudents.length > 0) {
      handleSelectStudent(filteredStudents[0].id);
    }
  }, [filteredStudents, selectedStudentId]);

  // When a student is selected, load their existing records
  const handleSelectStudent = (stuId: string) => {
    setSelectedStudentId(stuId);
    const existing = achievements.filter(a => a.studentId === stuId);
    if (existing.length > 0) {
      setStudentDraftRecords(JSON.parse(JSON.stringify(existing)));
    } else {
      // Provide 1 initial empty row ready for teacher to fill
      const selectedStu = students.find(s => s.id === stuId);
      setStudentDraftRecords([createEmptyRecord(stuId, selectedStu)]);
    }
    setHasUnsavedChanges(false);
  };

  // Helper to create an empty record
  const createEmptyRecord = (stuId: string, stu?: Student): StudentAchievementRecord => {
    const student = stu || students.find(s => s.id === stuId);
    return {
      id: `ach-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      studentId: stuId,
      studentName: student?.name || '',
      studentClass: student?.class || '',
      studentLevel: student?.level || 'Menengah',
      activityName: '',
      participationLevel: 'Daerah / Zon',
      participationType: 'Penglibatan 1',
      achievement: 'Penyertaan Sahaja',
      achievementLevel: 'Daerah / Zon',
      category: 'Sukan & Permainan',
      year: '2026',
      notes: '',
      createdAt: new Date().toISOString()
    };
  };

  // Currently selected student object
  const currentStudent = useMemo(() => {
    return students.find(s => s.id === selectedStudentId);
  }, [students, selectedStudentId]);

  // Add 1 row
  const handleAddRow = () => {
    if (!selectedStudentId) {
      onShowToast('Sila pilih murid terlebih dahulu.', 'error');
      return;
    }
    const newRecord = createEmptyRecord(selectedStudentId, currentStudent);
    setStudentDraftRecords(prev => [...prev, newRecord]);
    setHasUnsavedChanges(true);
  };

  // Add 5 rows at once
  const handleAddFiveRows = () => {
    if (!selectedStudentId) {
      onShowToast('Sila pilih murid terlebih dahulu.', 'error');
      return;
    }
    const newRecords = Array.from({ length: 5 }).map(() => 
      createEmptyRecord(selectedStudentId, currentStudent)
    );
    setStudentDraftRecords(prev => [...prev, ...newRecords]);
    setHasUnsavedChanges(true);
    onShowToast('5 baris rekod baru ditambah. Cikgu boleh mula menaip!', 'info');
  };

  // Update specific draft row
  const handleUpdateDraftRow = (index: number, field: keyof StudentAchievementRecord, value: any) => {
    setStudentDraftRecords(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
    setHasUnsavedChanges(true);
  };

  // Duplicate a draft row
  const handleDuplicateRow = (index: number) => {
    const source = studentDraftRecords[index];
    const duplicated: StudentAchievementRecord = {
      ...source,
      id: `ach-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      notes: source.notes ? `${source.notes} (Salinan)` : ''
    };
    setStudentDraftRecords(prev => [
      ...prev.slice(0, index + 1),
      duplicated,
      ...prev.slice(index + 1)
    ]);
    setHasUnsavedChanges(true);
    onShowToast('Baris berjaya disalin.', 'info');
  };

  // Delete a draft row
  const handleDeleteRow = (index: number) => {
    if (studentDraftRecords.length <= 1) {
      // If only 1 row, just clear it instead of removing
      const empty = createEmptyRecord(selectedStudentId, currentStudent);
      setStudentDraftRecords([empty]);
      setHasUnsavedChanges(true);
      return;
    }
    setStudentDraftRecords(prev => prev.filter((_, idx) => idx !== index));
    setHasUnsavedChanges(true);
  };

  // Save changes for the selected student
  const handleSaveStudentRecords = () => {
    if (!selectedStudentId) return;

    // Filter out rows where activityName is completely empty
    const validRows = studentDraftRecords.filter(r => r.activityName.trim() !== '');

    // Ensure student name and class are synced
    const normalizedRows = validRows.map(r => ({
      ...r,
      studentName: currentStudent?.name || r.studentName,
      studentClass: currentStudent?.class || r.studentClass,
      studentLevel: currentStudent?.level || r.studentLevel
    }));

    // Replace existing records for this student in master list
    const otherRecords = achievements.filter(a => a.studentId !== selectedStudentId);
    const updatedMaster = [...otherRecords, ...normalizedRows];

    onSaveAchievements(updatedMaster);
    setStudentDraftRecords(normalizedRows.length > 0 ? normalizedRows : [createEmptyRecord(selectedStudentId, currentStudent)]);
    setHasUnsavedChanges(false);
    onShowToast(`Berjaya menyimpan ${normalizedRows.length} rekod penglibatan untuk ${currentStudent?.name}!`, 'success');
  };

  // Master Table Filtered List
  const filteredMasterRecords = useMemo(() => {
    return achievements.filter(a => {
      const matchSearch = !masterSearch.trim() ||
        (a.studentName && a.studentName.toLowerCase().includes(masterSearch.toLowerCase())) ||
        (a.studentClass && a.studentClass.toLowerCase().includes(masterSearch.toLowerCase())) ||
        a.activityName.toLowerCase().includes(masterSearch.toLowerCase()) ||
        (a.notes && a.notes.toLowerCase().includes(masterSearch.toLowerCase()));

      const matchLevel = masterLevelFilter === 'ALL' || a.participationLevel === masterLevelFilter || a.achievementLevel === masterLevelFilter;
      const matchAchieve = masterAchieveFilter === 'ALL' || a.achievement === masterAchieveFilter;

      return matchSearch && matchLevel && matchAchieve;
    });
  }, [achievements, masterSearch, masterLevelFilter, masterAchieveFilter]);

  // Master Table Statistics
  const stats = useMemo(() => {
    const totalRecords = achievements.length;
    const participatingStudents = new Set(achievements.map(a => a.studentId)).size;
    const topPlaces = achievements.filter(a => a.achievement === 'Tempat Pertama').length;
    const nationalIntl = achievements.filter(a => 
      a.participationLevel === 'Antarabangsa' || 
      a.participationLevel === 'Kebangsaan' || 
      a.achievementLevel === 'Antarabangsa' || 
      a.achievementLevel === 'Kebangsaan'
    ).length;

    return { totalRecords, participatingStudents, topPlaces, nationalIntl };
  }, [achievements]);

  // Handle Team Batch Registration
  const handleRegisterBatch = () => {
    if (!batchActivityName.trim()) {
      onShowToast('Sila masukkan Nama Aktiviti / Pertandingan.', 'error');
      return;
    }
    if (batchSelectedStudentIds.length === 0) {
      onShowToast('Sila pilih sekurang-kurangnya seorang murid.', 'error');
      return;
    }

    const newBatchRecords: StudentAchievementRecord[] = batchSelectedStudentIds.map((stuId, idx) => {
      const stu = students.find(s => s.id === stuId);
      return {
        id: `ach-team-${Date.now()}-${idx}`,
        studentId: stuId,
        studentName: stu?.name || '',
        studentClass: stu?.class || '',
        studentLevel: stu?.level || 'Menengah',
        activityName: batchActivityName.trim(),
        participationLevel: batchParticipationLevel,
        participationType: batchParticipationType,
        achievement: batchAchievement,
        achievementLevel: batchAchievementLevel,
        category: batchCategory,
        year: batchYear || '2026',
        notes: batchNotes || 'Penyertaan Pasukan Sekolah',
        createdAt: new Date().toISOString()
      };
    });

    const updated = [...achievements, ...newBatchRecords];
    onSaveAchievements(updated);
    onShowToast(`Berjaya mendaftarkan rekod '${batchActivityName}' kepada ${batchSelectedStudentIds.length} orang murid!`, 'success');

    // Reset batch form
    setBatchSelectedStudentIds([]);
    setBatchActivityName('');
    setBatchNotes('');
    setActiveSubTab('master-table');
  };

  // Toggle selection for batch
  const handleToggleBatchStudent = (id: string) => {
    setBatchSelectedStudentIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  // Select all in current class for batch
  const handleSelectAllBatchInClass = () => {
    const targetStudents = students.filter(s => {
      const matchLevel = levelFilter === 'ALL' || s.level === levelFilter;
      const matchClass = batchClassFilter === 'ALL' || s.class === batchClassFilter;
      return matchLevel && matchClass;
    });
    const ids = targetStudents.map(s => s.id);
    const allSelected = ids.every(id => batchSelectedStudentIds.includes(id));
    if (allSelected) {
      setBatchSelectedStudentIds(prev => prev.filter(id => !ids.includes(id)));
    } else {
      setBatchSelectedStudentIds(prev => Array.from(new Set([...prev, ...ids])));
    }
  };

  // Excel Upload Handler
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rows = XLSX.utils.sheet_to_json(ws);

        if (!rows || rows.length === 0) {
          onShowToast('Fail Excel kosong atau tidak mengandungi data.', 'error');
          return;
        }

        const parsed = mapExcelRowsToAchievements(rows, students);
        if (parsed.length === 0) {
          onShowToast('Tiada rekod sah dijumpai. Sila pastikan lajur fail mengikut templat.', 'error');
          return;
        }

        const combined = [...achievements, ...parsed];
        onSaveAchievements(combined);
        onShowToast(`${parsed.length} rekod penglibatan berjaya dimuat naik daripada Excel!`, 'success');
      } catch (err) {
        console.error(err);
        onShowToast('Ralat memproses fail Excel. Sila semak format fail.', 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Hidden file input for Excel upload */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileUpload} 
        accept=".xlsx, .xls, .csv" 
        className="hidden" 
      />

      {/* Main Header Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="p-3 bg-amber-500/10 text-amber-600 rounded-xl border border-amber-500/20 shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Rekod Penglibatan & Pencapaian Kokurikulum
                </h1>
                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider">
                  PAJSK KPM
                </span>
              </div>
              <p className="text-sm text-slate-600 mt-1 max-w-3xl">
                Borang dan pangkalan data khas guru untuk merekod penglibatan murid dalam pelbagai aktiviti kokurikulum serta pencapaian sehingga ke peringkat tertinggi tanpa had bilangan acara.
              </p>
            </div>
          </div>

          {/* Quick Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={downloadAchievementsExcelTemplate}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors shadow-2xs cursor-pointer"
              title="Muat turun templat Excel rasmi untuk mengisi rekod pencapaian"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Templat Excel</span>
            </button>

            <button
              onClick={() => {
                if (adminRole === 'none') {
                  if (onRequireAdmin) onRequireAdmin('Muat Naik Excel Pencapaian');
                  else onShowToast('Hanya Admin dan Master Admin sahaja yang dibenarkan memuat naik fail Excel.', 'error');
                  return;
                }
                fileInputRef.current?.click();
              }}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold hover:bg-emerald-100 transition-colors shadow-2xs cursor-pointer"
              title="Muat naik fail Excel senarai pencapaian murid (Admin sahaja)"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-600" />
              <span>Muat Naik Excel</span>
            </button>

            <button
              onClick={() => exportAchievementsToExcel(achievements)}
              disabled={achievements.length === 0}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 disabled:opacity-50 transition-colors shadow-2xs cursor-pointer"
              title="Eksport semua rekod ke fail Excel"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Eksport Data ({achievements.length})</span>
            </button>

            <button
              onClick={() => setIsPrintAchievementsModalOpen(true)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs font-bold hover:bg-slate-800 transition-colors shadow-2xs cursor-pointer"
              title="Cetak senarai rumusan atau slip pencapaian murid dengan susunan kelas"
            >
              <Printer className="w-3.5 h-3.5 text-amber-400" />
              <span>Cetak Rekod</span>
            </button>
          </div>
        </div>

        {/* Quick Highlights / Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-5 border-t border-slate-100">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/70">
            <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Jumlah Rekod Acara</div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">{stats.totalRecords}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Penyertaan direkodkan</div>
          </div>
          <div className="bg-indigo-50/60 rounded-xl p-3 border border-indigo-100">
            <div className="text-[11px] font-semibold text-indigo-700 uppercase tracking-wider">Murid Terlibat</div>
            <div className="text-xl sm:text-2xl font-black text-indigo-900 mt-0.5">{stats.participatingStudents}</div>
            <div className="text-[11px] text-indigo-600 mt-0.5">Daripada {students.length} orang murid</div>
          </div>
          <div className="bg-amber-50/60 rounded-xl p-3 border border-amber-200/80">
            <div className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider">Johan / Tempat Pertama</div>
            <div className="text-xl sm:text-2xl font-black text-amber-900 mt-0.5">{stats.topPlaces}</div>
            <div className="text-[11px] text-amber-700 mt-0.5">Kemenangan pingat emas</div>
          </div>
          <div className="bg-emerald-50/60 rounded-xl p-3 border border-emerald-100">
            <div className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider">Kebangsaan & Antarabangsa</div>
            <div className="text-xl sm:text-2xl font-black text-emerald-900 mt-0.5">{stats.nationalIntl}</div>
            <div className="text-[11px] text-emerald-700 mt-0.5">Peringkat tertinggi</div>
          </div>
        </div>

        {/* Sub-Navigation Tabs */}
        <div className="flex items-center space-x-2 mt-5 pt-4 border-t border-slate-100 overflow-x-auto">
          <button
            onClick={() => setActiveSubTab('student-form')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
              activeSubTab === 'student-form'
                ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Borang Penglibatan Murid (Taip & Tambah)</span>
          </button>

          <button
            onClick={() => setActiveSubTab('master-table')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
              activeSubTab === 'master-table'
                ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Pangkalan Data Keseluruhan ({achievements.length})</span>
          </button>

          <button
            onClick={() => setActiveSubTab('team-batch')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-2 whitespace-nowrap cursor-pointer ${
              activeSubTab === 'team-batch'
                ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Pendaftaran Pasukan / Berkelompok</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* SUB-TAB 1: BORANG PENGLIBATAN & PENCAPAIAN MURID */}
      {/* ========================================================================= */}
      {activeSubTab === 'student-form' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Student Selector & Directory (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>Pilih Murid</span>
                </h2>
                <span className="text-[11px] font-semibold text-slate-500">
                  {filteredStudents.length} murid dijumpai
                </span>
              </div>

              {/* Filters */}
              <div className="space-y-2.5">
                {/* Search */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={studentSearchQuery}
                    onChange={(e) => setStudentSearchQuery(e.target.value)}
                    placeholder="Cari nama atau kelas..."
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>

                {/* Class Filter */}
                <div className="flex items-center space-x-2">
                  <select
                    value={classFilter}
                    onChange={(e) => setClassFilter(e.target.value)}
                    className="w-full py-1.5 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden"
                  >
                    <option value="ALL">Semua Kelas ({uniqueClasses.length})</option>
                    {uniqueClasses.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Student List */}
              <div className="mt-3.5 space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
                {filteredStudents.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400">
                    Tiada murid dijumpai dalam carian ini.
                  </div>
                ) : (
                  filteredStudents.map(student => {
                    const isSelected = student.id === selectedStudentId;
                    const studentRecordsCount = achievements.filter(a => a.studentId === student.id).length;
                    return (
                      <button
                        key={student.id}
                        onClick={() => handleSelectStudent(student.id)}
                        className={`w-full text-left p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-400/50 shadow-2xs'
                            : 'bg-slate-50/60 border-slate-200/60 hover:bg-slate-100/80 hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <div className={`text-xs font-bold truncate ${isSelected ? 'text-amber-950 font-black' : 'text-slate-900'}`}>
                            {student.name}
                          </div>
                          <div className="flex items-center space-x-2 mt-0.5 text-[11px] text-slate-500">
                            <span className="font-semibold text-slate-600">{student.class}</span>
                            <span>•</span>
                            <span>{student.level}</span>
                          </div>
                        </div>

                        <div className="shrink-0 flex items-center space-x-1">
                          {studentRecordsCount > 0 ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                              <Trophy className="w-2.5 h-2.5 mr-1" />
                              {studentRecordsCount}
                            </span>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-medium px-1.5 py-0.5">
                              0 rekod
                            </span>
                          )}
                          <ChevronRight className={`w-3.5 h-3.5 ${isSelected ? 'text-amber-600' : 'text-slate-300'}`} />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Dynamic Participation & Achievement Form (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {currentStudent ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
                {/* Selected Student Banner */}
                <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-amber-400 text-slate-950">
                        {currentStudent.level}
                      </span>
                      <span className="text-xs text-slate-300 font-medium">
                        Kelas: <strong className="text-white">{currentStudent.class}</strong>
                      </span>
                      {currentStudent.studentId && (
                        <span className="text-xs text-slate-400">
                          ID: {currentStudent.studentId}
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg sm:text-xl font-black text-white mt-1 tracking-tight">
                      {currentStudent.name}
                    </h2>
                    <div className="flex flex-wrap gap-2 text-xs text-slate-300 mt-1.5">
                      <span>Uniform: <strong className="text-slate-100">{currentStudent.uniform || '-'}</strong></span>
                      <span>•</span>
                      <span>Sukan: <strong className="text-slate-100">{currentStudent.sports || '-'}</strong></span>
                      <span>•</span>
                      <span>Kelab: <strong className="text-slate-100">{currentStudent.club || '-'}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 self-start sm:self-center">
                    <button
                      onClick={() => setPrintStudent(currentStudent)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors cursor-pointer"
                      title="Cetak Slip Rekod Penglibatan & Pencapaian Murid"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Cetak Slip</span>
                    </button>

                    <button
                      onClick={handleSaveStudentRecords}
                      className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black transition-all shadow-md cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Rekod</span>
                    </button>
                  </div>
                </div>

                {/* Unsaved Warning if applicable */}
                {hasUnsavedChanges && (
                  <div className="bg-amber-50 border-b border-amber-200 px-4 py-2 flex items-center justify-between text-xs text-amber-900">
                    <div className="flex items-center space-x-1.5 font-medium">
                      <Sparkles className="w-4 h-4 text-amber-600" />
                      <span>Terdapat perubahan yang belum disimpan. Sila tekan butang <strong>Simpan Rekod</strong> apabila selesai.</span>
                    </div>
                    <button
                      onClick={handleSaveStudentRecords}
                      className="text-xs font-black text-amber-800 underline hover:text-amber-950 cursor-pointer"
                    >
                      Simpan Sekarang
                    </button>
                  </div>
                )}

                {/* Form Body: List of participation & achievement rows */}
                <div className="p-4 sm:p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
                        <span>Senarai Penglibatan & Pencapaian</span>
                        <span className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-full font-bold">
                          {studentDraftRecords.length} Acara
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Cikgu boleh menaip seberapa banyak penyertaan (10, 20 atau lebih acara) dan memilih peringkat yang berkenaan.
                      </p>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        onClick={handleAddRow}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold hover:bg-amber-400 transition-colors shadow-2xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Tambah 1 Acara</span>
                      </button>

                      <button
                        onClick={handleAddFiveRows}
                        className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors cursor-pointer"
                        title="Tambah 5 baris kosong sekaligus untuk mengisi dengan cepat"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Tambah 5 Baris</span>
                      </button>
                    </div>
                  </div>

                  {/* Rows Container */}
                  <div className="space-y-4">
                    {studentDraftRecords.map((record, index) => {
                      return (
                        <div 
                          key={record.id || index}
                          className="bg-slate-50/80 rounded-2xl p-4 border border-slate-200 hover:border-slate-300 transition-all space-y-3.5 relative group"
                        >
                          {/* Row Header & Index */}
                          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                            <div className="flex items-center space-x-2">
                              <span className="w-6 h-6 rounded-full bg-slate-900 text-amber-400 text-xs font-black flex items-center justify-center">
                                {index + 1}
                              </span>
                              <span className="text-xs font-bold text-slate-700">
                                {record.activityName ? record.activityName : `Acara / Aktiviti #${index + 1}`}
                              </span>
                              {record.achievement && record.achievement !== 'Penyertaan Sahaja' && (
                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300">
                                  {record.achievement}
                                </span>
                              )}
                            </div>

                            {/* Row Action Buttons */}
                            <div className="flex items-center space-x-1">
                              <button
                                type="button"
                                onClick={() => handleDuplicateRow(index)}
                                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/70 transition-colors cursor-pointer"
                                title="Salin / Duplikasi baris ini"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteRow(index)}
                                className="p-1.5 text-rose-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                                title="Padam baris ini"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Section 1 & Section 2 Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* 1. PENGLIBATAN */}
                            <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800">
                                <Award className="w-3.5 h-3.5 text-indigo-600" />
                                <span>1. Penglibatan (Nama & Peringkat)</span>
                              </div>

                              {/* Ruang taip nama aktiviti */}
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                  Nama Aktiviti / Pertandingan:
                                </label>
                                <input
                                  type="text"
                                  value={record.activityName}
                                  onChange={(e) => handleUpdateDraftRow(index, 'activityName', e.target.value)}
                                  placeholder="Cth: MSSD Olahraga / MSSD Hoki / Kem KRS..."
                                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden font-semibold text-slate-900"
                                />

                                {/* Quick Click Suggestions */}
                                <div className="flex flex-wrap gap-1 mt-1.5">
                                  {QUICK_ACTIVITY_SUGGESTIONS.slice(0, 4).map(sug => (
                                    <button
                                      key={sug}
                                      type="button"
                                      onClick={() => handleUpdateDraftRow(index, 'activityName', sug)}
                                      className="text-[9px] px-1.5 py-0.5 rounded-md bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-colors cursor-pointer"
                                    >
                                      + {sug}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Dropdown Menu Peringkat Penglibatan & Jenis Penglibatan */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                <div>
                                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                    Peringkat Penglibatan:
                                  </label>
                                  <select
                                    value={record.participationLevel}
                                    onChange={(e) => handleUpdateDraftRow(index, 'participationLevel', e.target.value as EventLevel)}
                                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden font-bold text-slate-800"
                                  >
                                    {EVENT_LEVEL_OPTIONS.map(lvl => (
                                      <option key={lvl} value={lvl}>
                                        {lvl === 'Antarabangsa' ? '(a) Antarabangsa' :
                                         lvl === 'Kebangsaan' ? '(b) Kebangsaan' :
                                         lvl === 'Negeri' ? '(c) Negeri' :
                                         lvl === 'Daerah / Zon' ? '(d) Daerah / Zon' : '(e) Sekolah'}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                    Jenis Penglibatan:
                                  </label>
                                  <select
                                    value={record.participationType || 'Penglibatan 1'}
                                    onChange={(e) => handleUpdateDraftRow(index, 'participationType', e.target.value as ParticipationType)}
                                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden font-bold text-slate-800 cursor-pointer"
                                  >
                                    <option value="Penglibatan 1">1. Penglibatan 1 (Atlet / Peserta Utama)</option>
                                    <option value="Penglibatan 2">2. Penglibatan 2 (Aktiviti Sokongan / Teknikal / Jawatankuasa / Program Online)</option>
                                    <option value="Penglibatan 3">3. Penglibatan 3 (Meramaikan Majlis / Penyokong)</option>
                                  </select>
                                </div>
                              </div>
                            </div>

                            {/* 2. PENCAPAIAN */}
                            <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-slate-200/70 shadow-2xs">
                              <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-800">
                                <Trophy className="w-3.5 h-3.5 text-amber-500" />
                                <span>2. Pencapaian (Tempat & Peringkat)</span>
                              </div>

                              {/* Ruang pilih pencapaian */}
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                  Pencapaian / Kedudukan:
                                </label>
                                <select
                                  value={record.achievement}
                                  onChange={(e) => handleUpdateDraftRow(index, 'achievement', e.target.value as AchievementPlace)}
                                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden font-bold text-slate-800"
                                >
                                  {ACHIEVEMENT_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Dropdown Menu Peringkat Pencapaian */}
                              <div>
                                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                                  Peringkat Pencapaian:
                                </label>
                                <select
                                  value={record.achievementLevel}
                                  onChange={(e) => handleUpdateDraftRow(index, 'achievementLevel', e.target.value as EventLevel)}
                                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden font-bold text-slate-800"
                                >
                                  {EVENT_LEVEL_OPTIONS.map(lvl => (
                                    <option key={lvl} value={lvl}>
                                      {lvl === 'Antarabangsa' ? '(a) Antarabangsa' :
                                       lvl === 'Kebangsaan' ? '(b) Kebangsaan' :
                                       lvl === 'Negeri' ? '(c) Negeri' :
                                       lvl === 'Daerah / Zon' ? '(d) Daerah / Zon' : '(e) Sekolah'}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>

                          {/* Additional Optional Metadata row */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                Kategori Kokurikulum:
                              </label>
                              <select
                                value={record.category || 'Sukan & Permainan'}
                                onChange={(e) => handleUpdateDraftRow(index, 'category', e.target.value as CoCuCategory)}
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
                              >
                                <option value="Sukan & Permainan">Sukan & Permainan</option>
                                <option value="Unit Beruniform">Unit Beruniform</option>
                                <option value="Kelab & Persatuan">Kelab & Persatuan</option>
                                <option value="Umum/Munasabah">Umum / Lain-lain</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                Tahun / Tarikh:
                              </label>
                              <input
                                type="text"
                                value={record.year || '2026'}
                                onChange={(e) => handleUpdateDraftRow(index, 'year', e.target.value)}
                                placeholder="Cth: 2026 atau 15/07/2026"
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                Catatan Tambahan (Pilihan):
                              </label>
                              <input
                                type="text"
                                value={record.notes || ''}
                                onChange={(e) => handleUpdateDraftRow(index, 'notes', e.target.value)}
                                placeholder="Cth: Pingat Emas 100M / Kapten"
                                className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={handleAddRow}
                        className="inline-flex items-center space-x-1.5 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black transition-colors shadow-xs cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>+ Tambah Acara Baru</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAddFiveRows}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>+ 5 Baris</span>
                      </button>
                    </div>

                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => handleSelectStudent(selectedStudentId)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-medium hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        Batal Perubahan
                      </button>

                      <button
                        type="button"
                        onClick={handleSaveStudentRecords}
                        className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-400 text-xs font-black transition-all shadow-md cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        <span>Simpan Rekod {currentStudent.name}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-12 border border-slate-200/80 text-center shadow-xs">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-800">Pilih Murid Untuk Mula Mengisi</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Sila klik salah satu murid pada senarai di sebelah kiri untuk melihat dan merekodkan penglibatan serta pencapaian kokurikulum.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 2: PANGKALAN DATA KESELURUHAN SEKOLAH */}
      {/* ========================================================================= */}
      {activeSubTab === 'master-table' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Table Header & Controls */}
          <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center space-x-2">
                  <Layers className="w-4 h-4 text-indigo-600" />
                  <span>Pangkalan Data Keseluruhan Penglibatan & Pencapaian</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Menampilkan semua rekod aktiviti yang telah didaftarkan oleh guru bagi seluruh warga sekolah.
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => exportAchievementsToExcel(filteredMasterRecords)}
                  disabled={filteredMasterRecords.length === 0}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Muat Turun Excel</span>
                </button>
              </div>
            </div>

            {/* Filter Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={masterSearch}
                  onChange={(e) => setMasterSearch(e.target.value)}
                  placeholder="Cari murid, kelas, atau nama aktiviti..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                />
              </div>

              <div>
                <select
                  value={masterLevelFilter}
                  onChange={(e) => setMasterLevelFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden"
                >
                  <option value="ALL">Semua Peringkat (Penglibatan/Pencapaian)</option>
                  {EVENT_LEVEL_OPTIONS.map(lvl => (
                    <option key={lvl} value={lvl}>{lvl}</option>
                  ))}
                </select>
              </div>

              <div>
                <select
                  value={masterAchieveFilter}
                  onChange={(e) => setMasterAchieveFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-hidden"
                >
                  <option value="ALL">Semua Pencapaian</option>
                  {ACHIEVEMENT_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Master Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4 w-12 text-center">Bil</th>
                  <th className="py-3 px-4">Nama Murid & Kelas</th>
                  <th className="py-3 px-4">Nama Aktiviti / Pertandingan</th>
                  <th className="py-3 px-4">Peringkat Penglibatan</th>
                  <th className="py-3 px-4">Pencapaian</th>
                  <th className="py-3 px-4">Peringkat Pencapaian</th>
                  <th className="py-3 px-4">Kategori / Tahun</th>
                  <th className="py-3 px-4 text-center w-24">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMasterRecords.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <Trophy className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                      <div>Tiada rekod penglibatan dijumpai.</div>
                      <button
                        onClick={() => setActiveSubTab('student-form')}
                        className="mt-2 text-xs font-bold text-amber-600 hover:text-amber-800 underline cursor-pointer"
                      >
                        Mula Mengisi Rekod Murid Sekarang
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredMasterRecords.map((rec, idx) => {
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 text-center font-bold text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{rec.studentName || 'Murid'}</div>
                          <div className="text-[11px] text-slate-500">{rec.studentClass} • {rec.studentLevel}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{rec.activityName}</div>
                          {rec.notes && <div className="text-[10px] text-slate-400">{rec.notes}</div>}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-col gap-1 items-start">
                            <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
                              {rec.participationLevel}
                            </span>
                            {rec.participationType && (
                              <span className={`inline-block px-1.5 py-0.5 text-[10px] font-bold rounded border ${
                                rec.participationType === 'Penglibatan 1'
                                  ? 'bg-amber-50 text-amber-900 border-amber-200'
                                  : rec.participationType === 'Penglibatan 2'
                                  ? 'bg-blue-50 text-blue-800 border-blue-200'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}>
                                {rec.participationType === 'Penglibatan 1' ? 'Penglibatan 1 (Atlet / Utama)' :
                                 rec.participationType === 'Penglibatan 2' ? 'Penglibatan 2 (Sokongan / Teknikal)' :
                                 rec.participationType === 'Penglibatan 3' ? 'Penglibatan 3 (Penyokong)' : rec.participationType}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[11px] border ${
                            rec.achievement === 'Tempat Pertama'
                              ? 'bg-amber-100 text-amber-900 border-amber-300 font-extrabold'
                              : rec.achievement === 'Tempat Kedua'
                              ? 'bg-slate-200 text-slate-800 border-slate-300 font-bold'
                              : rec.achievement === 'Tempat Ketiga'
                              ? 'bg-amber-50 text-amber-800 border-amber-200 font-semibold'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}>
                            {rec.achievement}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="inline-block px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                            {rec.achievementLevel}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-[11px] text-slate-600 font-medium">{rec.category || 'Kokurikulum'}</div>
                          <div className="text-[10px] text-slate-400">{rec.year || '2026'}</div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <div className="flex items-center justify-center space-x-1">
                            <button
                              onClick={() => {
                                handleSelectStudent(rec.studentId);
                                setActiveSubTab('student-form');
                              }}
                              className="px-2 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold transition-colors cursor-pointer"
                              title="Buka dan sunting rekod murid ini"
                            >
                              Sunting
                            </button>
                            <button
                              onClick={() => {
                                const next = achievements.filter(a => a.id !== rec.id);
                                onSaveAchievements(next);
                                onShowToast('Rekod berjaya dipadam.', 'info');
                              }}
                              className="p-1 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Padam rekod"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* SUB-TAB 3: PENDAFTARAN PASUKAN / BERKELOMPOK (BATCH ENTRY) */}
      {/* ========================================================================= */}
      {activeSubTab === 'team-batch' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-6">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                <Users className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-base font-black text-slate-900 tracking-tight">
                  Pendaftaran Penglibatan Pasukan / Berkelompok
                </h2>
                <p className="text-xs text-slate-500">
                  Daftarkan satu aktiviti atau kejohanan (contohnya MSSD Bola Baling / Perkhemahan Unit Beruniform) kepada sekumpulan murid sekaligus dengan 1-klik.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Batch Activity Details Form (6 cols) */}
            <div className="lg:col-span-6 space-y-4 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200/80">
              <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center space-x-1.5">
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Maklumat Aktiviti & Pencapaian Pasukan</span>
              </h3>

              {/* Nama Aktiviti */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  1. Nama Aktiviti / Pertandingan Pasukan: *
                </label>
                <input
                  type="text"
                  value={batchActivityName}
                  onChange={(e) => setBatchActivityName(e.target.value)}
                  placeholder="Cth: MSSD Bola Baling L18 / Perkhemahan Pandu Puteri..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 font-bold text-slate-900 focus:outline-hidden"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {QUICK_ACTIVITY_SUGGESTIONS.map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setBatchActivityName(s)}
                      className="text-[9px] px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-800 transition-colors cursor-pointer"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Peringkat Penglibatan & Jenis Penglibatan Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Peringkat Penglibatan:
                  </label>
                  <select
                    value={batchParticipationLevel}
                    onChange={(e) => setBatchParticipationLevel(e.target.value as EventLevel)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-hidden"
                  >
                    {EVENT_LEVEL_OPTIONS.map(lvl => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jenis Penglibatan:
                  </label>
                  <select
                    value={batchParticipationType}
                    onChange={(e) => setBatchParticipationType(e.target.value as ParticipationType)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-hidden cursor-pointer"
                  >
                    <option value="Penglibatan 1">1. Penglibatan 1 (Atlet / Peserta Utama)</option>
                    <option value="Penglibatan 2">2. Penglibatan 2 (Aktiviti Sokongan / Teknikal / Jawatankuasa / Program Online)</option>
                    <option value="Penglibatan 3">3. Penglibatan 3 (Meramaikan Majlis / Penyokong)</option>
                  </select>
                </div>
              </div>

              {/* Pencapaian Pasukan Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Pencapaian Pasukan:
                  </label>
                  <select
                    value={batchAchievement}
                    onChange={(e) => setBatchAchievement(e.target.value as AchievementPlace)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-hidden"
                  >
                    {ACHIEVEMENT_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Peringkat Pencapaian:
                  </label>
                  <select
                    value={batchAchievementLevel}
                    onChange={(e) => setBatchAchievementLevel(e.target.value as EventLevel)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-hidden"
                  >
                    {EVENT_LEVEL_OPTIONS.map(lvl => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori Kokurikulum:
                  </label>
                  <select
                    value={batchCategory}
                    onChange={(e) => setBatchCategory(e.target.value as CoCuCategory)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-hidden"
                  >
                    <option value="Sukan & Permainan">Sukan & Permainan</option>
                    <option value="Unit Beruniform">Unit Beruniform</option>
                    <option value="Kelab & Persatuan">Kelab & Persatuan</option>
                    <option value="Umum/Munasabah">Umum</option>
                  </select>
                </div>
              </div>

              {/* Catatan & Tahun */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Tahun:
                  </label>
                  <input
                    type="text"
                    value={batchYear}
                    onChange={(e) => setBatchYear(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Catatan Pasukan:
                  </label>
                  <input
                    type="text"
                    value={batchNotes}
                    onChange={(e) => setBatchNotes(e.target.value)}
                    placeholder="Cth: Naib Johan Zon Petaling"
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-xl font-medium text-slate-800 focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Right: Student Checklist (6 cols) */}
            <div className="lg:col-span-6 space-y-3 bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200/80">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700 tracking-wider">
                    Pilih Murid Ahli Pasukan ({batchSelectedStudentIds.length} dipilih)
                  </h3>
                  <div className="text-[11px] text-slate-500">Tandakan murid yang menyertai kejohanan ini</div>
                </div>

                <button
                  type="button"
                  onClick={handleSelectAllBatchInClass}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 underline cursor-pointer"
                >
                  Pilih Semua Dalam Kelas
                </button>
              </div>

              {/* Class Filter for Checklist */}
              <div>
                <select
                  value={batchClassFilter}
                  onChange={(e) => setBatchClassFilter(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-hidden"
                >
                  <option value="ALL">Semua Kelas</option>
                  {uniqueClasses.map(c => (
                    <option key={c} value={c}>Kelas: {c}</option>
                  ))}
                </select>
              </div>

              {/* Carian nama: taip nama, klik murid yang betul */}
              <div>
                <input
                  type="text"
                  value={batchNameQuery}
                  onChange={(e) => setBatchNameQuery(e.target.value)}
                  placeholder="Taip nama murid untuk cari..."
                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl text-slate-700 font-medium focus:outline-hidden"
                />
              </div>

              {/* Scrollable Student List */}
              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {(() => {
                  const scoped = students.filter(s => (levelFilter === 'ALL' || s.level === levelFilter) && (batchClassFilter === 'ALL' || s.class === batchClassFilter));
                  const q = batchNameQuery.trim();
                  if (!q) return scoped;
                  // Murid yang sudah ditanda kekal di atas supaya tidak hilang semasa mencari.
                  const picked = scoped.filter(s => batchSelectedStudentIds.includes(s.id));
                  const found = searchStudentsByName<Student>(scoped, q, 15).filter(s => !batchSelectedStudentIds.includes(s.id));
                  return [...picked, ...found];
                })()
                  .map(s => {
                    const isChecked = batchSelectedStudentIds.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={`flex items-center space-x-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors ${
                          isChecked
                            ? 'bg-amber-50 border-amber-300 font-bold text-amber-950'
                            : 'bg-white border-slate-200/70 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleBatchStudent(s.id)}
                          className="w-4 h-4 text-amber-600 rounded-sm border-slate-300 focus:ring-amber-500"
                        />
                        <span className="flex-1 truncate">{s.name}</span>
                        <span className="text-[10px] px-2 py-0.5 bg-slate-100 rounded-md text-slate-500 font-semibold">{s.class}</span>
                      </label>
                    );
                  })}
              </div>

              {/* Batch Submit Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleRegisterBatch}
                  disabled={batchSelectedStudentIds.length === 0 || !batchActivityName.trim()}
                  className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-amber-400 text-xs font-black rounded-xl transition-all shadow-md flex items-center justify-center space-x-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-400" />
                  <span>Daftar Kepada {batchSelectedStudentIds.length} Murid Terpilih</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* PRINT SLIP MODAL */}
      {/* ========================================================================= */}
      {printStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            {/* Modal Actions */}
            <div className="flex items-center justify-between no-print border-b border-slate-100 pb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Pratonton Slip Penglibatan Kokurikulum
              </span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-400" />
                  <span>Cetak</span>
                </button>
                <button
                  onClick={() => setPrintStudent(null)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>

            {/* Printable Area */}
            <div className="space-y-5 print:p-0">
              {/* Header Letterhead */}
              <div className="text-center border-b-2 border-slate-900 pb-4">
                <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">
                  {schoolName} {badgeText && `(${badgeText})`}
                </h1>
                <p className="text-xs text-slate-600 font-semibold tracking-wider uppercase mt-0.5">
                  Rekod Rasmi Penglibatan & Pencapaian Kokurikulum Murid
                </p>
                <p className="text-[11px] text-slate-500">
                  Pentaksiran Aktiviti Jasmani, Sukan & Kokurikulum (PAJSK KPM)
                </p>
              </div>

              {/* Student Metadata Box */}
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
                <div>
                  <span className="text-slate-500 font-medium">Nama Murid:</span>{' '}
                  <strong className="text-slate-900 block font-bold text-sm">{printStudent.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500 font-medium">Kelas & Peringkat:</span>{' '}
                  <strong className="text-slate-900 block font-bold text-sm">{printStudent.class} ({printStudent.level})</strong>
                </div>
                <div>
                  <span className="text-slate-500 font-medium">Unit Beruniform:</span>{' '}
                  <span className="text-slate-800 font-semibold">{printStudent.uniform || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-medium">Sukan & Permainan:</span>{' '}
                  <span className="text-slate-800 font-semibold">{printStudent.sports || '-'}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-500 font-medium">Kelab & Persatuan:</span>{' '}
                  <span className="text-slate-800 font-semibold">{printStudent.club || '-'}</span>
                </div>
              </div>

              {/* Records Table */}
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Senarai Acara & Pencapaian Yang Disertai
                </h4>
                <table className="w-full text-xs text-left border border-slate-300">
                  <thead className="bg-slate-100 font-bold border-b border-slate-300 text-slate-700">
                    <tr>
                      <th className="p-2 border-r border-slate-300 w-8 text-center">Bil</th>
                      <th className="p-2 border-r border-slate-300">Nama Aktiviti / Pertandingan</th>
                      <th className="p-2 border-r border-slate-300">Peringkat Penglibatan</th>
                      <th className="p-2 border-r border-slate-300">Pencapaian</th>
                      <th className="p-2">Peringkat Menang</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {achievements.filter(a => a.studentId === printStudent.id).length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-slate-400">
                          Tiada rekod penyertaan direkodkan untuk murid ini.
                        </td>
                      </tr>
                    ) : (
                      achievements.filter(a => a.studentId === printStudent.id).map((item, idx) => (
                        <tr key={item.id}>
                          <td className="p-2 text-center border-r border-slate-300 font-bold">{idx + 1}</td>
                          <td className="p-2 border-r border-slate-300 font-semibold text-slate-900">
                            {item.activityName}
                            {item.notes && <div className="text-[10px] text-slate-500">{item.notes}</div>}
                          </td>
                          <td className="p-2 border-r border-slate-300 font-medium">{item.participationLevel}</td>
                          <td className="p-2 border-r border-slate-300 font-bold text-slate-900">{item.achievement}</td>
                          <td className="p-2 font-medium">{item.achievementLevel}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-8 text-xs text-center">
                <div>
                  <div className="h-14"></div>
                  <div className="border-t border-slate-400 pt-1 font-bold text-slate-800">
                    Tandatangan Guru Penasihat / Penyelaras
                  </div>
                  <div className="text-[11px] text-slate-500">Tarikh: ...................................</div>
                </div>
                <div>
                  <div className="h-14"></div>
                  <div className="border-t border-slate-400 pt-1 font-bold text-slate-800">
                    Pengesahan Penolong Kanan Kokurikulum
                  </div>
                  <div className="text-[11px] text-slate-500">Tarikh: ...................................</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Print Achievements & Participation Modal */}
      <PrintAchievementsModal
        isOpen={isPrintAchievementsModalOpen}
        onClose={() => setIsPrintAchievementsModalOpen(false)}
        achievements={achievements}
        students={students}
        schoolName={schoolName}
      />
    </div>
  );
};
