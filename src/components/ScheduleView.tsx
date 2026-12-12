import React, { useState, useMemo, useEffect } from 'react';
import { ScheduleItem, SchoolLevel, CoCuCategory, AdminRole, UnitVenueAllocation, Student, Teacher } from '../types';
import { 
  CalendarDays, 
  MapPin, 
  Clock, 
  Calendar as CalendarIcon, 
  StickyNote, 
  Info,
  Plus, 
  Edit3, 
  Trash2, 
  Printer,
  ChevronDown,
  ChevronUp,
  BookOpen,
  User,
  Sparkles,
  Layers,
  Check,
  Flame
} from 'lucide-react';
import { PrintScheduleModal } from './PrintScheduleModal';
import { DEFAULT_TINTA_UNIT_VENUES } from '../data/initialData';

interface ScheduleViewProps {
  schedules: ScheduleItem[];
  levelFilter: SchoolLevel;
  onOpenVenueGuide: () => void;
  onOpenAddSchedule?: () => void;
  onOpenEditSchedule?: (schedule: ScheduleItem) => void;
  onDeleteSchedule?: (id: string, title: string) => void;
  adminRole?: AdminRole;
  onRequireAdmin?: (callback: () => void) => void;
  students?: Student[];
  teachers?: Teacher[];
  masterUnits?: CoCuMasterUnits;
}

export const ScheduleView: React.FC<ScheduleViewProps> = ({
  schedules,
  levelFilter,
  onOpenVenueGuide,
  onOpenAddSchedule,
  onOpenEditSchedule,
  onDeleteSchedule,
  adminRole = 'none',
  onRequireAdmin,
  students = [],
  teachers = [],
  masterUnits = { uniforms: [], sports: [], clubs: [] }
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [teacherNotes, setTeacherNotes] = useState<string>('');
  const [notesSaveStatus, setNotesSaveStatus] = useState<string>('');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [expandedUnitWeeks, setExpandedUnitWeeks] = useState<Record<string, boolean>>({});

  const canManageSchedule = adminRole === 'admin' || adminRole === 'master_admin';

  const toggleWeekUnits = (weekId: string) => {
    setExpandedUnitWeeks(prev => ({
      ...prev,
      [weekId]: !prev[weekId]
    }));
  };

  useEffect(() => {
    const saved = localStorage.getItem('tinta_teacher_notes');
    if (saved) {
      setTeacherNotes(saved);
    }
  }, []);

  const handleNotesChange = (val: string) => {
    setTeacherNotes(val);
    localStorage.setItem('tinta_teacher_notes', val);
    setNotesSaveStatus('✓ Disimpan');
    setTimeout(() => {
      setNotesSaveStatus('');
    }, 2000);
  };

  const filteredSchedules = useMemo(() => {
    let result = schedules;

    if (levelFilter !== 'ALL') {
      result = result.filter(s => s.target === 'ALL' || s.target === levelFilter);
    }

    if (selectedCategory !== 'ALL') {
      result = result.filter(s => s.category === selectedCategory);
    }

    // Sort chronologically by date
    return [...result].sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) {
        return timeA - timeB;
      }
      return (a.weekNumber || 0) - (b.weekNumber || 0);
    });
  }, [schedules, levelFilter, selectedCategory]);

  const getCategoryTheme = (cat: CoCuCategory) => {
    switch (cat) {
      case 'Unit Beruniform':
        return {
          badge: 'bg-emerald-50 text-emerald-800 border-emerald-300',
          dot: 'bg-emerald-500',
          headerBg: 'bg-emerald-50/50'
        };
      case 'Sukan & Permainan':
        return {
          badge: 'bg-amber-50 text-amber-800 border-amber-300',
          dot: 'bg-amber-500',
          headerBg: 'bg-amber-50/50'
        };
      case 'Kelab & Persatuan':
        return {
          badge: 'bg-purple-50 text-purple-800 border-purple-300',
          dot: 'bg-purple-500',
          headerBg: 'bg-purple-50/50'
        };
      default:
        return {
          badge: 'bg-indigo-50 text-indigo-800 border-indigo-300',
          dot: 'bg-indigo-500',
          headerBg: 'bg-indigo-50/50'
        };
    }
  };

  const formatMalayDate = (dateStr: string) => {
    if (!dateStr) return { dayNumber: '01', monthName: 'Januari', year: '2026', dayName: 'Jumaat' };
    
    // Check YYYY-MM-DD
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const y = parts[0];
      const mIdx = parseInt(parts[1], 10) - 1;
      const d = parseInt(parts[2], 10);
      const months = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
      const monthName = months[mIdx] || 'Sesi';
      const dayNumber = d.toString().padStart(2, '0');
      return { dayNumber, monthName, year: y, dayName: 'Jumaat' };
    }

    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) {
      const months = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'];
      return {
        dayNumber: d.getDate().toString().padStart(2, '0'),
        monthName: months[d.getMonth()] || 'Sesi',
        year: d.getFullYear().toString(),
        dayName: 'Jumaat'
      };
    }

    return { dayNumber: '01', monthName: 'Sesi', year: '2026', dayName: 'Jumaat' };
  };

  // Helper to ensure unit allocations exist for display
  const getDisplayAllocations = (sc: ScheduleItem): UnitVenueAllocation[] => {
    if (sc.unitAllocations && sc.unitAllocations.length > 0) {
      return sc.unitAllocations;
    }

    if (sc.unit && sc.unit.trim() && sc.unit !== 'ALL' && sc.unit !== 'Semua Unit') {
      return [
        {
          unitName: sc.unit,
          category: sc.category,
          venue: sc.venue,
          details: sc.notes || 'Perjumpaan mingguan mengikut modul kokurikulum'
        }
      ];
    }

    return [];
  };

  // Dapatkan senarai unit dinamik mengikut kategori dari Master Admin / data rasmi
  const getUnitsByCategory = (category: 'Unit Beruniform' | 'Sukan & Permainan' | 'Kelab & Persatuan') => {
    const set = new Set<string>();

    // 1. Dari Master Admin masterUnits
    if (masterUnits) {
      if (category === 'Unit Beruniform' && Array.isArray(masterUnits.uniforms)) {
        masterUnits.uniforms.forEach(u => u && u.trim() && set.add(u.trim()));
      } else if (category === 'Sukan & Permainan' && Array.isArray(masterUnits.sports)) {
        masterUnits.sports.forEach(u => u && u.trim() && set.add(u.trim()));
      } else if (category === 'Kelab & Persatuan' && Array.isArray(masterUnits.clubs)) {
        masterUnits.clubs.forEach(u => u && u.trim() && set.add(u.trim()));
      }
    }

    // 2. Dari murid yang disegerakkan
    const targetStudents = levelFilter === 'ALL' 
      ? students 
      : students.filter(s => s.level === levelFilter);
    const sourceStudents = targetStudents.length > 0 ? targetStudents : students;

    sourceStudents.forEach(s => {
      if (category === 'Unit Beruniform' && s.uniform && s.uniform.trim() && s.uniform !== '-') {
        set.add(s.uniform.trim());
      } else if (category === 'Sukan & Permainan' && s.sports && s.sports.trim() && s.sports !== '-') {
        set.add(s.sports.trim());
      } else if (category === 'Kelab & Persatuan' && s.club && s.club.trim() && s.club !== '-') {
        set.add(s.club.trim());
      }
    });

    // 3. Dari guru yang disegerakkan
    teachers.forEach(t => {
      if (t.assignedUnits && Array.isArray(t.assignedUnits)) {
        t.assignedUnits.forEach(u => {
          if (u && u.trim() && u !== '-') set.add(u.trim());
        });
      }
    });

    return Array.from(set).sort();
  };

  const uniformUnits = useMemo(() => getUnitsByCategory('Unit Beruniform'), [students, teachers, schedules, levelFilter]);
  const sportsUnits = useMemo(() => getUnitsByCategory('Sukan & Permainan'), [students, teachers, schedules, levelFilter]);
  const clubUnits = useMemo(() => getUnitsByCategory('Kelab & Persatuan'), [students, teachers, schedules, levelFilter]);

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      
      {/* Top Header Card - Bento Grid Style */}
      <div className="bg-white p-5 sm:p-6 rounded-3xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#1D4ED8]" />
            <span>Takwim & Jadual Perjumpaan Kokurikulum (Hari Jumaat)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 max-w-2xl">
            Susunan aktiviti mingguan mengikut tarikh. Masa Sekolah Rendah: <strong className="text-slate-800 font-bold">2:30 PM - 3:30 PM</strong> | Masa Sekolah Menengah: <strong className="text-slate-800 font-bold">2:30 PM - 4:00 PM</strong> serta penempatan lokasi bagi setiap unit aktiviti.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Print Button - Open to ALL teachers */}
          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
            title="Cetak jadual dan takwim kokurikulum (Semua Guru)"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Takwim</span>
          </button>

          {/* Venue Guide Button */}
          <button
            onClick={onOpenVenueGuide}
            className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-2xs cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Panduan Zon Tempat</span>
          </button>

          {/* Add Session (Admin only) */}
          {canManageSchedule && onOpenAddSchedule && (
            <button
              onClick={onOpenAddSchedule}
              className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Tambah Sesi</span>
            </button>
          )}
        </div>
      </div>

      {/* STATUS PENGGAL KOKURIKULUM SEKOLAH (Ditempatkan di dalam Jadual & Takwim) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
              <span>Status Pelaksanaan Kokurikulum Mengikut Penggal (2026)</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik pada mana-mana penggal untuk menapis jadual aktiviti di bawah.
            </p>
          </div>
          <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200/70 px-3 py-1 rounded-full self-start sm:self-auto">
            Tahun Semasa: 2026
          </span>
        </div>

        {/* 3 Penggal Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          
          {/* Penggal 1: Unit Beruniform */}
          <div 
            onClick={() => setSelectedCategory(selectedCategory === 'Unit Beruniform' ? 'ALL' : 'Unit Beruniform')}
            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between space-y-3 ${
              selectedCategory === 'Unit Beruniform' 
                ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20 shadow-xs' 
                : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Penggal 1
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                <Check className="w-3 h-3 stroke-[3]" />
                <span>Selesai</span>
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-slate-900 text-sm">Unit Beruniform</h4>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-md">
                  {uniformUnits.length} Unit
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {uniformUnits.length > 0 ? (
                  <>
                    {uniformUnits.slice(0, 5).map((unitName, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-800 bg-white border border-slate-200/90 px-2 py-0.5 rounded-md shadow-2xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0"></span>
                        <span className="truncate max-w-[140px]">{unitName}</span>
                      </span>
                    ))}
                    {uniformUnits.length > 5 && (
                      <span className="text-[10px] text-slate-400 font-bold self-center">+{uniformUnits.length - 5} lagi</span>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-slate-400 italic py-0.5">Belum dimasukkan oleh Master Admin</p>
                )}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Sesi perjumpaan & aktiviti</span>
              <span className="font-bold text-indigo-600 text-[10px]">Tapis Jadual →</span>
            </div>
          </div>

          {/* Penggal 2: Sukan dan Permainan */}
          <div 
            onClick={() => setSelectedCategory(selectedCategory === 'Sukan & Permainan' ? 'ALL' : 'Sukan & Permainan')}
            className={`p-4 rounded-xl border transition cursor-pointer flex flex-col justify-between space-y-3 ${
              selectedCategory === 'Sukan & Permainan' 
                ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-500/20 shadow-xs' 
                : 'border-slate-200 bg-slate-50/70 hover:bg-slate-100/70'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Penggal 2
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                <Check className="w-3 h-3 stroke-[3]" />
                <span>Selesai</span>
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-slate-900 text-sm">Sukan dan Permainan</h4>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 px-2 py-0.5 rounded-md">
                  {sportsUnits.length} Unit
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {sportsUnits.length > 0 ? (
                  <>
                    {sportsUnits.slice(0, 5).map((unitName, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-800 bg-white border border-slate-200/90 px-2 py-0.5 rounded-md shadow-2xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                        <span className="truncate max-w-[140px]">{unitName}</span>
                      </span>
                    ))}
                    {sportsUnits.length > 5 && (
                      <span className="text-[10px] text-slate-400 font-bold self-center">+{sportsUnits.length - 5} lagi</span>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-slate-400 italic py-0.5">Belum dimasukkan oleh Master Admin</p>
                )}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center justify-between">
              <span>Latihan kemahiran & pertandingan</span>
              <span className="font-bold text-indigo-600 text-[10px]">Tapis Jadual →</span>
            </div>
          </div>

          {/* Penggal 3: Kelab dan Persatuan (Sedang Berlangsung) */}
          <div 
            onClick={() => setSelectedCategory(selectedCategory === 'Kelab & Persatuan' ? 'ALL' : 'Kelab & Persatuan')}
            className={`p-4 rounded-xl border-2 transition cursor-pointer flex flex-col justify-between space-y-3 relative overflow-hidden ${
              selectedCategory === 'Kelab & Persatuan' 
                ? 'border-indigo-600 bg-indigo-100/60 ring-2 ring-indigo-500/30 shadow-xs' 
                : 'border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50/80 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                <span>Penggal 3 (Aktif)</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-950 bg-amber-300 border border-amber-400 px-2.5 py-0.5 rounded-full shadow-2xs animate-pulse">
                <span className="w-2 h-2 rounded-full bg-indigo-900"></span>
                <span>Sedang Berlangsung</span>
              </span>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-bold text-indigo-950 text-sm">Kelab dan Persatuan</h4>
                <span className="text-[10px] font-bold text-indigo-900 bg-indigo-200/80 px-2 py-0.5 rounded-md">
                  {clubUnits.length} Unit
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {clubUnits.length > 0 ? (
                  <>
                    {clubUnits.slice(0, 5).map((unitName, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-indigo-950 bg-white/95 border border-indigo-200/90 px-2 py-0.5 rounded-md shadow-2xs"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0"></span>
                        <span className="truncate max-w-[140px]">{unitName}</span>
                      </span>
                    ))}
                    {clubUnits.length > 5 && (
                      <span className="text-[10px] text-indigo-900 font-bold self-center">+{clubUnits.length - 5} lagi</span>
                    )}
                  </>
                ) : (
                  <p className="text-[11px] text-indigo-900/70 italic py-0.5">Belum dimasukkan oleh Master Admin</p>
                )}
              </div>
            </div>
            <div className="pt-2 border-t border-indigo-200 text-[11px] text-indigo-900 font-semibold flex items-center justify-between">
              <span>Berlangsung hingga hujung tahun</span>
              <span className="bg-indigo-600 text-white px-2 py-0.5 rounded text-[10px]">Tapis Jadual →</span>
            </div>
          </div>

        </div>
      </div>

      {/* Category Tabs Filter */}
      <div className="flex items-center space-x-2 text-xs overflow-x-auto pb-1">
        <span className="font-bold text-slate-400 text-xs shrink-0 uppercase tracking-wider">Kategori:</span>
        <button
          onClick={() => setSelectedCategory('ALL')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
            selectedCategory === 'ALL'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          Semua Tarikh ({schedules.length})
        </button>
        <button
          onClick={() => setSelectedCategory('Kelab & Persatuan')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
            selectedCategory === 'Kelab & Persatuan'
              ? 'bg-purple-600 text-white shadow-xs'
              : 'bg-white text-purple-800 hover:bg-purple-50 border border-slate-200'
          }`}
        >
          🎨 Kelab & Persatuan
        </button>
        <button
          onClick={() => setSelectedCategory('Unit Beruniform')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
            selectedCategory === 'Unit Beruniform'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'bg-white text-emerald-800 hover:bg-emerald-50 border border-slate-200'
          }`}
        >
          🛡️ Unit Beruniform
        </button>
        <button
          onClick={() => setSelectedCategory('Sukan & Permainan')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
            selectedCategory === 'Sukan & Permainan'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'bg-white text-amber-800 hover:bg-amber-50 border border-slate-200'
          }`}
        >
          ⚽ Sukan & Permainan
        </button>
        <button
          onClick={() => setSelectedCategory('Umum/Munasabah')}
          className={`px-3.5 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
            selectedCategory === 'Umum/Munasabah'
              ? 'bg-slate-800 text-white shadow-xs'
              : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
          }`}
        >
          📢 Perhimpunan / Umum
        </button>
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Date-Centric Schedule Bento Cards */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-extrabold text-slate-800 text-xs sm:text-sm flex items-center space-x-2">
                <CalendarIcon className="w-4 h-4 text-indigo-600" />
                <span>Susunan Perjumpaan Mengikut Tarikh & Masa (Hari Jumaat)</span>
              </h3>
              <span className="text-xs bg-indigo-50 text-indigo-700 font-bold px-3 py-1 rounded-full border border-indigo-200">
                {filteredSchedules.length} Sesi Terjadual
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredSchedules.length === 0 ? (
                <div className="p-12 text-center text-slate-400 text-xs space-y-2">
                  <CalendarDays className="w-8 h-8 text-slate-300 mx-auto" />
                  <div>Tiada jadual takwim dijumpai untuk kategori ini.</div>
                  <div className="text-[11px] text-slate-400">
                    Pentadbir boleh memuat naik fail Excel jadual baharu melalui Papan Pemuka Admin.
                  </div>
                </div>
              ) : (
                filteredSchedules.map((sc, idx) => {
                  const { dayNumber, monthName, year, dayName } = formatMalayDate(sc.date);
                  const theme = getCategoryTheme(sc.category);
                  const allocations = getDisplayAllocations(sc);
                  const isExpanded = expandedUnitWeeks[sc.id] ?? true; // expanded by default

                  return (
                    <div key={sc.id} className="p-4 sm:p-5 hover:bg-slate-50/50 transition-colors space-y-3.5">
                      
                      {/* (a) HEADER TARIKH & MASA LENGKAP */}
                      <div className="bg-slate-50/90 p-3 sm:p-4 rounded-xl border border-slate-200/90 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          {/* Tarikh, Hari & Kategori */}
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col items-center justify-center text-center shrink-0">
                              <span className="text-[9px] font-black text-indigo-600 uppercase leading-none">
                                {monthName.slice(0, 3)}
                              </span>
                              <span className="text-base font-black text-slate-900 leading-tight">
                                {dayNumber}
                              </span>
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-extrabold text-slate-900">
                                  {dayNumber} {monthName} {year} ({dayName})
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${theme.badge}`}>
                                  {sc.category}
                                </span>
                                {sc.weekNumber && (
                                  <span className="text-[10px] font-extrabold bg-indigo-600 text-white px-2 py-0.5 rounded shadow-2xs">
                                    Minggu {sc.weekNumber}
                                  </span>
                                )}
                                <span className="text-[10px] font-semibold bg-white text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                                  Sasaran: {sc.target === 'ALL' ? 'Semua (SR & SM)' : `Sekolah ${sc.target}`}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons for Admin */}
                          {canManageSchedule && (
                            <div className="flex items-center gap-1 self-end sm:self-center">
                              {onOpenEditSchedule && (
                                <button
                                  onClick={() => onOpenEditSchedule(sc)}
                                  className="text-slate-600 hover:text-indigo-600 hover:bg-white p-1.5 rounded-lg border border-slate-200 transition cursor-pointer"
                                  title="Edit maklumat sesi ini"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                              )}
                              {onDeleteSchedule && (
                                <button
                                  onClick={() => onDeleteSchedule(sc.id, sc.title)}
                                  className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg border border-slate-200 transition cursor-pointer"
                                  title="Padam sesi ini"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Masa Lengkap Sekolah Rendah & Menengah */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-slate-200/60">
                          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                            <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-500 text-[11px]">Sekolah Rendah:</span>
                              <span className="font-extrabold text-slate-900">{sc.timeRendah || '2:30 petang - 3:30 petang'}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs">
                            <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-slate-500 text-[11px]">Sekolah Menengah:</span>
                              <span className="font-extrabold text-slate-900">{sc.timeMenengah || '2:30 petang - 4:00 petang'}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* (b) BUTIRAN LOKASI BAGI SETIAP AKTIVITI */}
                      <div className="space-y-2">
                        <div 
                          onClick={() => toggleWeekUnits(sc.id)}
                          className="flex items-center justify-between cursor-pointer px-1"
                        >
                          <div className="flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-indigo-600" />
                            <span className="text-xs font-black text-slate-900">
                              Butiran Lokasi & Bilik Aktiviti ({allocations.length} Unit Kokurikulum):
                            </span>
                          </div>
                          <button className="text-slate-500 hover:text-slate-800 text-xs flex items-center gap-1 font-semibold">
                            <span>{isExpanded ? 'Tutup' : 'Buka'}</span>
                            {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        {isExpanded && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                            {allocations.map((alloc, aIdx) => (
                              <div
                                key={aIdx}
                                className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs hover:border-indigo-300 transition-colors flex flex-col justify-between space-y-2"
                              >
                                <div>
                                  <div className="flex items-start justify-between gap-1.5">
                                    <span className="font-extrabold text-xs text-slate-900 leading-snug line-clamp-2">
                                      {alloc.unitName}
                                    </span>
                                  </div>

                                  <div className="mt-1.5 inline-flex items-center gap-1 bg-indigo-50/80 text-indigo-900 border border-indigo-200 px-2 py-0.5 rounded text-[11px] font-extrabold">
                                    <MapPin className="w-3 h-3 text-indigo-600 shrink-0" />
                                    <span>{alloc.venue}</span>
                                  </div>
                                </div>

                                {alloc.details && (
                                  <div className="text-[10px] text-slate-500 bg-slate-50 p-1.5 rounded-lg border border-slate-100 leading-tight">
                                    <span className="font-bold text-slate-700">Perincian: </span>
                                    {alloc.details}
                                  </div>
                                )}

                                {alloc.teacherInCharge && (
                                  <div className="text-[10px] text-slate-500 flex items-center gap-1 pt-0.5">
                                    <User className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span className="truncate">{alloc.teacherInCharge}</span>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Catatan / Objektif Perjumpaan Keseluruhan jika ada */}
                      {sc.notes && !allocations.some(a => a.details === sc.notes) && (
                        <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200/70 flex items-start gap-2">
                          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-slate-800">Catatan Sesi: </span>
                            {sc.notes}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Teacher Memo Notes Pad & School Schedule Guide */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-xs sm:text-sm flex items-center space-x-2">
                <StickyNote className="w-4 h-4 text-indigo-600" />
                <span>Nota & Memo Perancangan Guru</span>
              </h3>
              <span className="text-[10px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-bold">
                Auto-Save
              </span>
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed">
              Catatan peribadi guru untuk perancangan aktiviti mingguan, alatan sukan, atau persediaan aktiviti kelab:
            </p>

            <textarea
              value={teacherNotes}
              onChange={(e) => handleNotesChange(e.target.value)}
              rows={8}
              placeholder="Contoh: Perlu tempah alatan paddle pickleball tambahan dari stor sukan untuk perjumpaan minggu depan. Sediakan borang kebenaran ibu bapa bagi aktiviti luar kampus..."
              className="w-full text-xs p-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 leading-relaxed shadow-2xs resize-none"
            />

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-slate-400" />
                <span>Tersimpan dalam pelayar</span>
              </span>
              <span className="font-bold text-emerald-600">{notesSaveStatus}</span>
            </div>
          </div>

          {/* Quick Info Box */}
          <div className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-4 text-xs text-indigo-950 space-y-2.5">
            <div className="font-extrabold flex items-center gap-1.5 text-indigo-900">
              <Clock className="w-4 h-4 text-indigo-600" />
              <span>Waktu Tetap Kokurikulum Sekolah Tinta</span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-indigo-950/90 list-disc list-inside leading-relaxed">
              <li>Hari: <strong className="text-slate-900">Setiap Jumaat</strong></li>
              <li>Sekolah Rendah (Tahun 3 - 6): <strong className="text-slate-900">2:30 PM - 3:30 PM</strong></li>
              <li>Sekolah Menengah (Tingkatan 1 - 5): <strong className="text-slate-900">2:30 PM - 4:00 PM</strong></li>
              <li>Semua guru dibenarkan mencetak lembaran takwim mingguan untuk edaran murid dan rujukan kelas.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Print Schedule Modal */}
      <PrintScheduleModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        schedules={schedules}
        currentLevelFilter={levelFilter}
      />
    </div>
  );
};
