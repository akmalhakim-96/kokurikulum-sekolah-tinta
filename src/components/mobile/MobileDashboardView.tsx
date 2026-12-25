import React, { useState, useMemo } from 'react';
import { 
  Student, 
  Teacher, 
  ScheduleItem, 
  ActivityReport, 
  SchoolLevel, 
  StudentAchievementRecord, 
  SchoolBranding,
  CoCuMasterUnits 
} from '../../types';
import { TabType } from '../Navigation';
import campusBannerImg from '../../assets/images/tinta_campus_banner_1790132028839.jpg';
import { 
  CalendarDays, 
  ClipboardCheck, 
  Trophy, 
  Users, 
  Zap, 
  Flame, 
  Clock, 
  MapPin, 
  ChevronRight, 
  CheckCircle2, 
  Layers, 
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  ShieldCheck,
  Info
} from 'lucide-react';

interface MobileDashboardViewProps {
  students: Student[];
  teachers: Teacher[];
  schedules: ScheduleItem[];
  reports: ActivityReport[];
  achievements?: StudentAchievementRecord[];
  levelFilter: SchoolLevel;
  onNavigateTab: (tab: TabType) => void;
  onDirectAttendance?: (scheduleId: string, unitName?: string) => void;
  branding?: SchoolBranding;
  academicYear?: string;
  masterUnits?: CoCuMasterUnits;
}

export const MobileDashboardView: React.FC<MobileDashboardViewProps> = ({
  students,
  teachers,
  schedules,
  reports,
  achievements = [],
  levelFilter,
  onNavigateTab,
  onDirectAttendance,
  branding,
  academicYear = '2026',
  masterUnits
}) => {
  const [activeUnitDrawer, setActiveUnitDrawer] = useState<string | null>(null);

  // Selected teacher from quick profile in localStorage
  const [selectedTeacherId] = useState<string>(() => {
    return localStorage.getItem('tinta_dashboard_selected_teacher') || '';
  });

  const currentSelectedTeacher = useMemo(() => {
    return teachers.find(t => t.id === selectedTeacherId) || null;
  }, [teachers, selectedTeacherId]);

  // Today in YYYY-MM-DD
  const todayStr = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  // Filter schedules by target level
  const levelSchedules = useMemo(() => {
    if (levelFilter === 'ALL') return schedules;
    return schedules.filter(sc => sc.target === 'ALL' || sc.target === levelFilter);
  }, [schedules, levelFilter]);

  // Sort chronologically
  const sortedSchedules = useMemo(() => {
    return [...levelSchedules].sort((a, b) => {
      const timeA = a.date ? new Date(a.date).getTime() : 0;
      const timeB = b.date ? new Date(b.date).getTime() : 0;
      if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) {
        return timeA - timeB;
      }
      return (a.weekNumber || 0) - (b.weekNumber || 0);
    });
  }, [levelSchedules]);

  // Upcoming sessions
  const liveUpcomingSchedules = useMemo(() => {
    return sortedSchedules.filter(sc => {
      if (!sc.date) return true;
      return sc.date >= todayStr;
    });
  }, [sortedSchedules, todayStr]);

  const nearestSession = liveUpcomingSchedules[0] || sortedSchedules[0];
  const subsequentSessions = liveUpcomingSchedules.slice(1);

  // Extract units for a schedule (Master Admin configured units only)
  const getScheduleUnits = (schedule: ScheduleItem): string[] => {
    const set = new Set<string>();

    if (schedule.unit && schedule.unit.trim() && schedule.unit !== 'ALL' && schedule.unit !== 'Semua Unit') {
      set.add(schedule.unit.trim());
    }

    if (schedule.unitAllocations && Array.isArray(schedule.unitAllocations)) {
      schedule.unitAllocations.forEach(ua => {
        if (ua.unitName && ua.unitName.trim()) set.add(ua.unitName.trim());
      });
    }

    if (masterUnits) {
      if (schedule.category === 'Unit Beruniform' && Array.isArray(masterUnits.uniforms)) {
        masterUnits.uniforms.forEach(u => u && u.trim() && set.add(u.trim()));
      } else if (schedule.category === 'Sukan & Permainan' && Array.isArray(masterUnits.sports)) {
        masterUnits.sports.forEach(u => u && u.trim() && set.add(u.trim()));
      } else if (schedule.category === 'Kelab & Persatuan' && Array.isArray(masterUnits.clubs)) {
        masterUnits.clubs.forEach(u => u && u.trim() && set.add(u.trim()));
      }
    }

    return Array.from(set).sort();
  };

  const handleTakeAttendance = (scheduleId: string, unitName?: string) => {
    if (onDirectAttendance) {
      onDirectAttendance(scheduleId, unitName || 'ALL');
    } else {
      onNavigateTab('attendance');
    }
  };

  const formatDateMobile = (dateStr?: string) => {
    if (!dateStr) return { day: '25', month: 'SEP', weekday: 'Jumaat', full: '25 September 2026' };
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { day: '25', month: 'SEP', weekday: 'Jumaat', full: dateStr };
    const day = d.getDate().toString().padStart(2, '0');
    const month = d.toLocaleString('ms-MY', { month: 'short' }).toUpperCase();
    const weekday = d.toLocaleDateString('ms-MY', { weekday: 'long' });
    const full = d.toLocaleDateString('ms-MY', { day: 'numeric', month: 'long', year: 'numeric' });
    return { day, month, weekday, full };
  };

  return (
    <div className="space-y-4 pb-20 animate-in fade-in duration-200">
      
      {/* 1. COMPACT MOBILE HERO BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] p-4 text-white shadow-xs">
        <div className="absolute right-0 top-0 bottom-0 w-1/2 opacity-30 pointer-events-none">
          <img src={branding?.bannerImageUrl || campusBannerImg} alt="Sekolah Tinta" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] to-transparent" />
        </div>

        <div className="relative z-10 space-y-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-[#FACC15] flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FACC15] animate-pulse"></span>
            <span>{branding?.categoryBadge || 'SISTEM KOKURIKULUM'} {academicYear}</span>
          </div>
          <h1 className="text-xl font-black tracking-tight text-white uppercase">
            {branding?.schoolName || 'SEKOLAH TINTA'}
          </h1>
          <p className="text-[11px] font-medium text-blue-100">
            {branding?.tagline || 'Aktiviti Hari Ini, Pemimpin Masa Depan'}
          </p>
          {branding?.motto && (
            <p className="text-[10px] italic text-blue-200/90 pt-1 flex items-center gap-1">
              <span className="text-[#FACC15] font-serif font-bold text-xs">“</span>
              <span>{branding.motto}</span>
              <span className="text-[#FACC15] font-serif font-bold text-xs">”</span>
            </p>
          )}
        </div>
      </div>

      {/* 2. QUICK ACCESS TOUCH CAROUSEL (4 LARGE TOUCH-FRIENDLY BUTTONS) */}
      <div>
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 px-1">
          Pautan Pantas
        </h3>
        <div className="grid grid-cols-4 gap-2">
          {/* Jadual */}
          <button
            onClick={() => onNavigateTab('schedule')}
            className="p-3 bg-white hover:bg-slate-50 active:scale-95 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col items-center justify-center text-center transition cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-1">
              <CalendarDays className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-black text-slate-800">Jadual</span>
          </button>

          {/* Kehadiran */}
          <button
            onClick={() => {
              if (nearestSession) {
                handleTakeAttendance(nearestSession.id, 'ALL');
              } else {
                onNavigateTab('attendance');
              }
            }}
            className="p-3 bg-white hover:bg-slate-50 active:scale-95 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col items-center justify-center text-center transition cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-1">
              <ClipboardCheck className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-black text-slate-800">Kehadiran</span>
          </button>

          {/* Pencapaian */}
          <button
            onClick={() => onNavigateTab('achievements')}
            className="p-3 bg-white hover:bg-slate-50 active:scale-95 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col items-center justify-center text-center transition cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-1">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-black text-slate-800">Pencapaian</span>
          </button>

          {/* Senarai Ahli */}
          <button
            onClick={() => onNavigateTab('students')}
            className="p-3 bg-white hover:bg-slate-50 active:scale-95 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col items-center justify-center text-center transition cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-1">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-black text-slate-800">Ahli</span>
          </button>
        </div>
      </div>

      {/* 3. NEAREST SESSION SINGLE-COLUMN CARD (LARGE TOUCH TARGETS) */}
      {nearestSession && (() => {
        const dt = formatDateMobile(nearestSession.date);
        const units = getScheduleUnits(nearestSession);
        const isDrawerOpen = activeUnitDrawer === nearestSession.id;

        return (
          <div className="bg-white rounded-3xl border-2 border-blue-600/30 p-4 shadow-xs space-y-3 relative overflow-hidden">
            {/* Top Indicator */}
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-[#FEF08A] text-[#854D0E] px-2.5 py-0.5 rounded-full border border-yellow-300">
                <Flame className="w-3 h-3 text-red-600 fill-red-600" />
                <span>PERJUMPAAN TERDEKAT</span>
              </span>

              <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-800 px-2 py-0.5 rounded-md">
                {nearestSession.category}
              </span>
            </div>

            {/* Date & Week Header */}
            <div className="flex items-center space-x-3 pt-1">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#6366F1] to-[#7C3AED] text-white flex flex-col items-center justify-center text-center shrink-0 shadow-2xs">
                <span className="text-[9px] font-black uppercase text-indigo-100">{dt.month}</span>
                <span className="text-xl font-black leading-tight font-mono">{dt.day}</span>
                <span className="text-[9px] font-bold text-[#FACC15]">{dt.weekday}</span>
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-black text-slate-900 leading-snug">
                  {nearestSession.title}
                </h3>
                <div className="flex items-center gap-2 text-[11px] text-slate-500 font-semibold mt-1">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>{nearestSession.time || '2:30 PM - 3:30 PM'}</span>
                  </span>
                  {nearestSession.weekNumber && (
                    <span className="bg-slate-100 text-slate-700 px-1.5 py-0.2 rounded font-bold">
                      #MG-{nearestSession.weekNumber}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Venue Details */}
            <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80">
              <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="truncate">{nearestSession.venue || 'Makers Lab, Kelas & Dewan'}</span>
            </div>

            {/* PRIMARY TOUCH CTA: LARGE AMBIL KEHADIRAN BUTTON */}
            <div className="pt-1">
              <button
                onClick={() => {
                  if (units.length <= 1) {
                    handleTakeAttendance(nearestSession.id, units[0] || 'ALL');
                  } else {
                    setActiveUnitDrawer(isDrawerOpen ? null : nearestSession.id);
                  }
                }}
                className="w-full min-h-[48px] py-3 px-4 bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-98 text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
              >
                <ClipboardCheck className="w-5 h-5 text-white" />
                <span>Ambil Kehadiran Minggu Ini</span>
                <ChevronRight className="w-4 h-4 text-white ml-auto" />
              </button>
            </div>

            {/* Expandable Unit Picker for Mobile Touch */}
            {isDrawerOpen && (
              <div className="pt-2 space-y-2 border-t border-slate-100 animate-in fade-in duration-150">
                <div className="text-[11px] font-black text-slate-700">
                  Pilih Unit Kokurikulum Anda:
                </div>
                <div className="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto">
                  <button
                    onClick={() => handleTakeAttendance(nearestSession.id, 'ALL')}
                    className="p-2.5 rounded-xl bg-blue-50 text-blue-900 border border-blue-200 text-xs font-black text-left flex items-center justify-between active:scale-98"
                  >
                    <span>Semua Unit (Papar Keseluruhan)</span>
                    <ArrowRight className="w-4 h-4 text-blue-600" />
                  </button>
                  {units.map((uname, uidx) => (
                    <button
                      key={uidx}
                      onClick={() => handleTakeAttendance(nearestSession.id, uname)}
                      className="p-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 text-left flex items-center justify-between active:scale-98 truncate"
                    >
                      <span className="truncate pr-2">{uname}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. SWIPE-FRIENDLY SUBSEQUENT SESSIONS RAIL */}
      {subsequentSessions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">
              Sesi Akan Datang
            </h3>
            <button
              onClick={() => onNavigateTab('schedule')}
              className="text-[11px] font-bold text-blue-600 hover:underline"
            >
              Lihat Takwim →
            </button>
          </div>

          {/* Horizontal Swipe Rail */}
          <div className="flex gap-3 overflow-x-auto snap-x scrollbar-none pb-1">
            {subsequentSessions.map((sc) => {
              const dt = formatDateMobile(sc.date);
              return (
                <div
                  key={sc.id}
                  onClick={() => onNavigateTab('schedule')}
                  className="min-w-[240px] max-w-[260px] bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-2xs snap-start shrink-0 space-y-2 cursor-pointer active:scale-98 transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-black uppercase bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      #MG-{sc.weekNumber || 'Sesi'}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">{dt.weekday}, {dt.day} {dt.month}</span>
                  </div>
                  <h4 className="text-xs font-extrabold text-slate-900 line-clamp-2 leading-snug">
                    {sc.title}
                  </h4>
                  <div className="text-[10px] text-slate-500 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-rose-500 shrink-0" />
                    <span>{sc.venue || 'Makers Lab'}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. COMPACT 2X2 METRICS GRID (MOBILE HIGH CONTRAST) */}
      <div className="space-y-2">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
          Statistik Ringkas
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          {/* Murid */}
          <div 
            onClick={() => onNavigateTab('students')}
            className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs active:scale-98 transition cursor-pointer"
          >
            <div className="text-[11px] font-bold text-slate-500">Murid Berdaftar</div>
            <div className="text-xl font-black text-slate-900 mt-0.5">{students.length}</div>
            <div className="text-[10px] text-blue-600 font-bold mt-1">Sesi {academicYear}</div>
          </div>

          {/* Guru */}
          <div 
            onClick={() => onNavigateTab('teachers')}
            className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs active:scale-98 transition cursor-pointer"
          >
            <div className="text-[11px] font-bold text-slate-500">Guru Penasihat</div>
            <div className="text-xl font-black text-slate-900 mt-0.5">{teachers.length}</div>
            <div className="text-[10px] text-purple-600 font-bold mt-1">Aktif Menasihat</div>
          </div>

          {/* Sesi Aktif */}
          <div 
            onClick={() => onNavigateTab('schedule')}
            className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs active:scale-98 transition cursor-pointer"
          >
            <div className="text-[11px] font-bold text-slate-500">Sesi Aktif</div>
            <div className="text-xl font-black text-slate-900 mt-0.5">{liveUpcomingSchedules.length}</div>
            <div className="text-[10px] text-amber-600 font-bold mt-1">Penggal 3</div>
          </div>

          {/* Pencapaian */}
          <div 
            onClick={() => onNavigateTab('achievements')}
            className="p-3.5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs active:scale-98 transition cursor-pointer"
          >
            <div className="text-[11px] font-bold text-slate-500">Pencapaian</div>
            <div className="text-xl font-black text-slate-900 mt-0.5">{achievements.length}</div>
            <div className="text-[10px] text-emerald-600 font-bold mt-1">Anugerah & Sijil</div>
          </div>
        </div>
      </div>

      {/* 6. PENGGAL 3 SUMMARY CARD */}
      <div className="bg-gradient-to-br from-[#0B1528] to-[#1E3A8A] text-white p-4 rounded-2xl shadow-xs space-y-2">
        <div className="flex items-center justify-between text-[10px] font-black uppercase text-[#FACC15]">
          <span>PENGGAL 3 (AKTIF)</span>
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
        </div>
        <h4 className="text-sm font-black text-white">
          Kelab & Persatuan
        </h4>
        <p className="text-[11px] text-blue-100 leading-relaxed">
          Sesi perjumpaan mingguan dijalankan setiap hari Jumaat mengikut jadual masa sekolah rendah dan menengah.
        </p>
      </div>

    </div>
  );
};
