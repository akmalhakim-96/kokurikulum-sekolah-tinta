import React, { useState, useMemo, useEffect } from 'react';
import { 
  Student, 
  Teacher, 
  ScheduleItem, 
  ActivityReport, 
  SchoolLevel, 
  StudentAchievementRecord,
  SchoolBranding
} from '../types';
import { TabType } from './Navigation';
import { 
  CalendarDays, 
  Users, 
  UserCheck, 
  Clock, 
  MapPin, 
  ChevronRight, 
  ChevronLeft,
  ClipboardCheck, 
  Sparkles, 
  CheckCircle2, 
  Flame, 
  ArrowRight,
  Filter,
  Check,
  Building,
  Layers,
  Calendar,
  Search,
  School,
  Printer,
  ChevronDown,
  AlertCircle,
  Activity,
  Zap,
  Tag,
  Radio,
  Trophy,
  Download,
  BarChart3,
  Bell,
  ExternalLink,
  PlusCircle,
  ShieldCheck,
  Quote,
  Megaphone
} from 'lucide-react';
import { DEFAULT_TINTA_UNIT_VENUES } from '../data/initialData';

// Visual Assets matching reference image
import campusBannerImg from '../assets/images/tinta_campus_banner_1790132028839.jpg';
import quoteSilhouetteImg from '../assets/images/tinta_quote_silhouette_1790132062023.jpg';

interface DashboardViewProps {
  students: Student[];
  teachers: Teacher[];
  schedules: ScheduleItem[];
  reports: ActivityReport[];
  achievements?: StudentAchievementRecord[];
  levelFilter: SchoolLevel;
  onNavigateTab: (tab: TabType) => void;
  onDirectAttendance?: (scheduleId: string, unitName?: string) => void;
  onOpenAddSchedule?: () => void;
  branding?: SchoolBranding;
  academicYear?: string;
  isAdmin?: boolean;
  loggedInTeacher?: Teacher | null;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  students,
  teachers,
  schedules,
  reports,
  achievements = [],
  levelFilter,
  onNavigateTab,
  onDirectAttendance,
  onOpenAddSchedule,
  branding,
  academicYear = '2026',
  isAdmin = false,
  loggedInTeacher = null
}) => {
  // Selected teacher from quick profile in localStorage (fallback if not logged in as teacher)
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(() => {
    return localStorage.getItem('tinta_dashboard_selected_teacher') || '';
  });

  // Active open unit selector popover/modal for a specific schedule
  const [activeSchedulePicker, setActiveSchedulePicker] = useState<string | null>(null);
  const [unitSearchQuery, setUnitSearchQuery] = useState<string>('');
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState<string>('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [showPastSchedules, setShowPastSchedules] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(4);

  // Mini Calendar Month state (default September 2026 as per reference image)
  const [calendarDate, setCalendarDate] = useState<Date>(new Date(2026, 8, 23)); // 23 Sep 2026

  // Sync selected teacher to localStorage
  useEffect(() => {
    if (selectedTeacherId) {
      localStorage.setItem('tinta_dashboard_selected_teacher', selectedTeacherId);
    }
  }, [selectedTeacherId]);

  const currentSelectedTeacher = useMemo(() => {
    if (loggedInTeacher) return loggedInTeacher;
    return teachers.find(t => t.id === selectedTeacherId) || null;
  }, [loggedInTeacher, teachers, selectedTeacherId]);

  const teacherUnits = useMemo(() => {
    if (!currentSelectedTeacher) return [];
    const list: string[] = [];
    if (currentSelectedTeacher.club) list.push(currentSelectedTeacher.club.trim());
    if (currentSelectedTeacher.uniform) list.push(currentSelectedTeacher.uniform.trim());
    if (currentSelectedTeacher.sports) list.push(currentSelectedTeacher.sports.trim());
    if (Array.isArray(currentSelectedTeacher.assignedUnits)) {
      currentSelectedTeacher.assignedUnits.forEach(u => {
        if (u && u.trim() && !list.includes(u.trim())) list.push(u.trim());
      });
    }
    return list;
  }, [currentSelectedTeacher]);

  const teacherPrimaryUnit = teacherUnits[0] || '';

  // Today's date in local YYYY-MM-DD
  const todayStr = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const todayFormatted = useMemo(() => {
    const d = new Date();
    return d.toLocaleDateString('ms-MY', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }, []);

  // Filter schedules by target school level
  const levelSchedules = useMemo(() => {
    if (levelFilter === 'ALL') return schedules;
    return schedules.filter(sc => sc.target === 'ALL' || sc.target === levelFilter);
  }, [schedules, levelFilter]);

  // Chronological sort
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

  // Upcoming vs past schedules
  const liveUpcomingSchedules = useMemo(() => {
    return sortedSchedules.filter(sc => {
      if (!sc.date) return true;
      return sc.date >= todayStr;
    });
  }, [sortedSchedules, todayStr]);

  const pastSchedules = useMemo(() => {
    return sortedSchedules.filter(sc => sc.date && sc.date < todayStr);
  }, [sortedSchedules, todayStr]);

  // Base list depending on past toggle
  const baseSchedules = useMemo(() => {
    if (showPastSchedules) {
      return sortedSchedules;
    }
    if (liveUpcomingSchedules.length > 0) {
      return liveUpcomingSchedules;
    }
    return sortedSchedules;
  }, [showPastSchedules, liveUpcomingSchedules, sortedSchedules]);

  // Filter by category and search query
  const displaySchedules = useMemo(() => {
    return baseSchedules.filter(sc => {
      if (selectedCategoryFilter !== 'ALL' && sc.category !== selectedCategoryFilter) {
        return false;
      }
      if (scheduleSearchQuery.trim()) {
        const query = scheduleSearchQuery.toLowerCase().trim();
        const matchTitle = (sc.title || '').toLowerCase().includes(query);
        const matchVenue = (sc.venue || '').toLowerCase().includes(query);
        const matchUnit = (sc.unit || '').toLowerCase().includes(query);
        const matchAllocations = sc.unitAllocations?.some(ua => ua.unitName.toLowerCase().includes(query));
        return matchTitle || matchVenue || matchUnit || matchAllocations;
      }
      return true;
    });
  }, [baseSchedules, selectedCategoryFilter, scheduleSearchQuery]);

  // Parse date into clean visual badges
  const parseDateDetails = (dateStr: string) => {
    if (!dateStr) return { month: 'SEP', day: '25', year: '2026', weekday: 'Jumaat' };
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { month: 'SEP', day: '25', year: '2026', weekday: 'Jumaat' };
    const month = d.toLocaleString('ms-MY', { month: 'short' }).toUpperCase();
    const day = d.getDate().toString().padStart(2, '0');
    const year = d.getFullYear().toString();
    const weekday = d.toLocaleDateString('ms-MY', { weekday: 'long' });
    return { month, day, year, weekday };
  };

  // Helper to extract units active for a given schedule item
  const getScheduleUnits = (schedule: ScheduleItem): string[] => {
    const set = new Set<string>();

    if (schedule.unit && schedule.unit.trim() && schedule.unit !== 'ALL' && schedule.unit !== 'Semua Unit') {
      set.add(schedule.unit.trim());
    }

    if (schedule.unitAllocations && Array.isArray(schedule.unitAllocations)) {
      schedule.unitAllocations.forEach(ua => {
        if (ua.unitName && ua.unitName.trim()) {
          set.add(ua.unitName.trim());
        }
      });
    }

    // If unitAllocations empty, pull from default list by category
    if (set.size === 0) {
      DEFAULT_TINTA_UNIT_VENUES
        .filter(u => u.category === schedule.category)
        .forEach(u => set.add(u.unitName.trim()));
    }

    // Also include units from students in this level
    students.forEach(s => {
      if (schedule.category === 'Unit Beruniform' && s.uniform && s.uniform.trim() && s.uniform !== '-') {
        set.add(s.uniform.trim());
      } else if (schedule.category === 'Sukan & Permainan' && s.sports && s.sports.trim() && s.sports !== '-') {
        set.add(s.sports.trim());
      } else if (schedule.category === 'Kelab & Persatuan' && s.club && s.club.trim() && s.club !== '-') {
        set.add(s.club.trim());
      }
    });

    return Array.from(set).sort();
  };

  const handleTakeAttendance = (scheduleId: string, unitName?: string) => {
    if (onDirectAttendance) {
      onDirectAttendance(scheduleId, unitName || 'ALL');
    } else {
      onNavigateTab('attendance');
    }
  };

  const schoolNameDisplay = branding?.schoolName || 'SEKOLAH TINTA';
  const subtitleDisplay = branding?.subtitle || branding?.badgeText || 'PENGURUSAN KOKURIKULUM DIGITAL';

  // Days in current calendar month for the mini calendar
  const calendarDays = useMemo(() => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sun, 1 = Mon ...
    const totalDays = new Date(year, month + 1, 0).getDate();

    // Days array
    const days: { dayNumber: number | null; dateStr: string; isMeetingDay: boolean; isToday: boolean }[] = [];
    
    // Empty prefix cells
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({ dayNumber: null, dateStr: '', isMeetingDay: false, isToday: false });
    }

    // Actual month days
    for (let d = 1; d <= totalDays; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const hasMeeting = schedules.some(s => s.date === dStr);
      const isTodayDate = (dStr === '2026-09-23' || dStr === todayStr);
      days.push({
        dayNumber: d,
        dateStr: dStr,
        isMeetingDay: hasMeeting,
        isToday: isTodayDate
      });
    }

    return days;
  }, [calendarDate, schedules, todayStr]);

  const calendarMonthName = useMemo(() => {
    return calendarDate.toLocaleString('ms-MY', { month: 'long', year: 'numeric' });
  }, [calendarDate]);

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16">

      {/* ========================================================================= */}
      {/* 1. PRINT-ONLY OFFICIAL DOCUMENT                                           */}
      {/* ========================================================================= */}
      <div className="hidden print-only print:block text-black p-4 space-y-4">
        <div className="border-b-2 border-black pb-3 text-center space-y-1">
          <h1 className="text-xl font-black uppercase tracking-wide">
            {schoolNameDisplay}
          </h1>
          <p className="text-xs uppercase font-bold tracking-widest text-slate-700">
            {subtitleDisplay} • SESI PERSEKOLAHAN {academicYear}
          </p>
          <div className="text-sm font-black uppercase mt-2 text-slate-900 border-t border-black/30 pt-1">
            JADUAL MINGGUAN AKTIVITI KOKURIKULUM (TAKWIM LANGSUNG)
          </div>
          <div className="flex justify-between items-center text-[10px] font-semibold text-slate-600 pt-1">
            <span>Peringkat: {levelFilter === 'ALL' ? 'Semua Peringkat' : levelFilter}</span>
            <span>Tarikh Cetakan: {todayFormatted}</span>
            <span>Status Penggal: Penggal 3 (Kelab & Persatuan)</span>
          </div>
        </div>

        <table className="w-full text-left border-collapse border border-black text-[10px] mt-3">
          <thead>
            <tr className="bg-slate-200 border-b border-black text-center font-bold">
              <th className="border border-black p-2 w-8">Bil</th>
              <th className="border border-black p-2 w-28">Tarikh & Hari</th>
              <th className="border border-black p-2 w-14">Minggu</th>
              <th className="border border-black p-2 w-32">Kategori</th>
              <th className="border border-black p-2">Tajuk Aktiviti / Perjumpaan</th>
              <th className="border border-black p-2 w-32">Masa & Tempat</th>
              <th className="border border-black p-2 w-44">Unit Bertanggungjawab</th>
            </tr>
          </thead>
          <tbody>
            {displaySchedules.map((item, idx) => {
              const dt = parseDateDetails(item.date);
              const units = getScheduleUnits(item);
              return (
                <tr key={item.id} className="border-b border-black/40">
                  <td className="border border-black p-1.5 text-center font-bold">{idx + 1}</td>
                  <td className="border border-black p-1.5">
                    <span className="font-bold">{item.date}</span>
                    <div className="text-slate-600">({dt.weekday})</div>
                  </td>
                  <td className="border border-black p-1.5 text-center font-bold">
                    #{item.weekNumber || '-'}
                  </td>
                  <td className="border border-black p-1.5 font-bold">
                    {item.category}
                  </td>
                  <td className="border border-black p-1.5">
                    <div className="font-bold text-slate-900">{item.title}</div>
                  </td>
                  <td className="border border-black p-1.5">
                    <div className="font-bold">{item.venue || 'Makers Lab & Kelas'}</div>
                    <div className="text-slate-600">{item.time || '2:30 PM - 3:30 PM'}</div>
                  </td>
                  <td className="border border-black p-1.5">
                    <div className="line-clamp-2">
                      {units.slice(0, 5).join(', ')}
                      {units.length > 5 ? ` (+${units.length - 5} lagi)` : ''}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="pt-8 grid grid-cols-3 gap-8 text-center text-[10px]">
          <div>
            <p className="font-bold">Disediakan Oleh:</p>
            <div className="h-14 border-b border-black mt-2"></div>
            <p className="mt-1 font-bold">Penyelaras Kokurikulum</p>
          </div>
          <div>
            <p className="font-bold">Disemak Oleh:</p>
            <div className="h-14 border-b border-black mt-2"></div>
            <p className="mt-1 font-bold">Penolong Kanan Kokurikulum</p>
          </div>
          <div>
            <p className="font-bold">Disahkan Oleh:</p>
            <div className="h-14 border-b border-black mt-2"></div>
            <p className="mt-1 font-bold">Guru Besar / Pengetua</p>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. SCREEN VIEW: PREMIUM SAAS DASHBOARD (MATCHING REFERENCE IMAGE)        */}
      {/* ========================================================================= */}
      <div className="no-print space-y-6">

        {/* ======================================================================= */}
        {/* A. HERO PANORAMIC BANNER (SEKOLAH TINTA 2026 + DISCOVER CREATE LEAD)   */}
        {/* ======================================================================= */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#1D4ED8] shadow-[0_4px_25px_-4px_rgba(29,78,216,0.15)] border border-blue-900/30 text-white min-h-[160px] sm:min-h-[190px] flex items-stretch">
          
          {/* Background School Campus Photography on Right with Gradient Fade */}
          <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 lg:w-1/2 pointer-events-none select-none">
            <img 
              src={branding?.bannerImageUrl || campusBannerImg} 
              alt="Kampus Sekolah"
              className="w-full h-full object-cover object-center sm:object-right opacity-80 sm:opacity-95" 
            />
            {/* Smooth gradient blend into navy background */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0F172A] via-[#1E3A8A]/90 to-transparent sm:via-[#1E3A8A]/60" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/70 via-transparent to-transparent sm:hidden" />
          </div>

          {/* Left Hero Typography & Subtitle / Teacher Personalized Banner */}
          <div className="relative z-10 p-6 sm:p-8 lg:p-10 flex flex-col justify-between max-w-3xl space-y-3">
            {currentSelectedTeacher ? (
              <div className="space-y-2">
                {/* 1. ASSALAMUALAIKUM & ID GURU */}
                <div className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-emerald-300 flex items-center gap-2 flex-wrap">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>ASSALAMUALAIKUM • ID GURU:</span>
                  <span className="text-white font-mono bg-blue-950/80 px-2.5 py-0.5 rounded-lg border border-blue-400/40 text-xs font-bold tracking-normal">
                    {currentSelectedTeacher.id || '-'}
                  </span>
                </div>

                {/* 2. CIKGU [NAMA] (IKUT YG LOG IN) */}
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight uppercase">
                  CIKGU <span className="text-[#FACC15]">{currentSelectedTeacher.name.toUpperCase().replace(/^CIKGU\s+/i, '')}</span>
                </h1>

                {/* Role & Assigned Unit */}
                <div className="flex items-center gap-2 flex-wrap pt-0.5 text-xs sm:text-sm font-semibold text-blue-100">
                  <span className="text-blue-200">{currentSelectedTeacher.role || 'Guru Penasihat'}</span>
                  {teacherPrimaryUnit && (
                    <>
                      <span className="text-blue-400">•</span>
                      <span className="bg-[#1D4ED8] text-white px-2.5 py-0.5 rounded-full font-extrabold text-xs border border-blue-300/40">
                        {teacherPrimaryUnit}
                      </span>
                    </>
                  )}
                </div>

                {/* 3. BAWAHNYA ADA MESEJ DARI PENTADBIR YANG LATEST */}
                <div className="mt-3 p-3.5 sm:p-4 rounded-2xl bg-[#0B132B]/90 backdrop-blur-md border border-amber-400/50 text-white shadow-lg">
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
                    <div className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#FACC15]">
                      <Megaphone className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                      <span>MESEJ DARI PENTADBIR KOKURIKULUM (LATEST):</span>
                    </div>
                    <span className="text-[10px] font-bold text-amber-300 bg-amber-400/20 px-2 py-0.5 rounded-full border border-amber-400/30 shrink-0">
                      {branding?.adminAnnouncementDate || '24 September 2026'}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] font-medium text-blue-50 leading-relaxed pt-2">
                    "{branding?.adminAnnouncement || 'Peringatan Pentadbir: Sila pastikan kehadiran murid bagi Minggu 3 (Sesi Penggal 3) diambil dan disahkan selewat-lewatnya jam 4:30 petang hari ini. Sebarang ketidakhadiran bersebab hendaklah dicatatkan.'}"
                  </p>
                  <div className="text-[10px] text-blue-200/80 font-semibold flex items-center justify-between pt-1.5 mt-1 border-t border-white/10">
                    <span>Hebahan Rasmi Pentadbir Kokurikulum Sekolah Tinta</span>
                    <span className="text-emerald-300 font-bold">● Status: Aktif & Diwajibkan</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-blue-200/90 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#FACC15] animate-pulse"></span>
                  <span>{branding?.categoryBadge || 'SISTEM KOKURIKULUM'}</span>
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight uppercase">
                  {branding?.schoolName || 'SEKOLAH TINTA'} <span className="text-[#FACC15] font-extrabold">{academicYear}</span>
                </h1>

                <p className="text-xs sm:text-sm font-medium text-blue-100/90 tracking-wide pt-0.5">
                  {branding?.tagline || 'Aktiviti Hari Ini, Pemimpin Masa Depan —'}
                </p>

                {/* Motivational Quote in Banner */}
                <div className="pt-2">
                  <p className="text-xs sm:text-[13px] font-semibold italic text-blue-100/95 tracking-wide flex items-center gap-2">
                    <span className="text-[#FACC15] text-lg font-serif">“</span>
                    <span>{branding?.motto || 'Kokurikulum Membina Karakter, Melahirkan Generasi Hebat'}</span>
                    <span className="text-[#FACC15] text-lg font-serif">”</span>
                  </p>
                </div>
              </div>
            )}
          </div>

        </div>

        {/* ======================================================================= */}
        {/* B. KPI STAT CARDS ROW (4 CARDS: MURID, GURU, SESI, PENCAPAIAN)          */}
        {/* ======================================================================= */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          
          {/* KPI 1: Murid Berdaftar */}
          <div 
            onClick={() => onNavigateTab('students')}
            className="group relative overflow-hidden bg-white hover:bg-slate-50/90 rounded-2xl border border-slate-200/80 p-5 transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs hover:border-blue-300"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <Users className="w-12 h-12 text-blue-100/60 pointer-events-none select-none absolute right-3 top-3 opacity-40 group-hover:opacity-70 transition-opacity" />
            </div>

            <div className="mt-3">
              <div className="text-xs font-bold text-slate-500">
                Murid Berdaftar
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
                {students.length}
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-400 font-medium truncate">
              Sesi {academicYear} • {levelFilter === 'ALL' ? 'Semua Peringkat' : levelFilter}
            </div>
          </div>

          {/* KPI 2: Guru Penasihat */}
          <div 
            onClick={() => onNavigateTab('teachers')}
            className="group relative overflow-hidden bg-white hover:bg-slate-50/90 rounded-2xl border border-slate-200/80 p-5 transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs hover:border-purple-300"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <UserCheck className="w-12 h-12 text-purple-100/60 pointer-events-none select-none absolute right-3 top-3 opacity-40 group-hover:opacity-70 transition-opacity" />
            </div>

            <div className="mt-3">
              <div className="text-xs font-bold text-slate-500">
                Guru Penasihat
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
                {teachers.length}
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-400 font-medium truncate">
              Aktif Mengajar & Menasihat
            </div>
          </div>

          {/* KPI 3: Sesi Langsung Aktif */}
          <div className="group relative overflow-hidden bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5 fill-amber-500" />
              </div>
              {/* Mini Bar Chart Indicator */}
              <div className="flex items-end gap-1 h-8 opacity-30 group-hover:opacity-60 transition-opacity">
                <div className="w-1.5 h-3 bg-amber-400 rounded-xs"></div>
                <div className="w-1.5 h-5 bg-amber-400 rounded-xs"></div>
                <div className="w-1.5 h-8 bg-amber-500 rounded-xs"></div>
                <div className="w-1.5 h-6 bg-amber-400 rounded-xs"></div>
              </div>
            </div>

            <div className="mt-3">
              <div className="text-xs font-bold text-slate-500">
                Sesi Langsung Aktif
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
                {liveUpcomingSchedules.length}
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-400 font-medium truncate">
              Sesi lampau disaring automatik
            </div>
          </div>

          {/* KPI 4: Pencapaian */}
          <div 
            onClick={() => onNavigateTab('achievements')}
            className="group relative overflow-hidden bg-white hover:bg-slate-50/90 rounded-2xl border border-slate-200/80 p-5 transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs hover:border-amber-300"
          >
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="flex items-end gap-1 h-8 opacity-30 group-hover:opacity-60 transition-opacity">
                <div className="w-1.5 h-4 bg-blue-400 rounded-xs"></div>
                <div className="w-1.5 h-6 bg-blue-500 rounded-xs"></div>
                <div className="w-1.5 h-8 bg-blue-600 rounded-xs"></div>
              </div>
            </div>

            <div className="mt-3">
              <div className="text-xs font-bold text-slate-500">
                Pencapaian
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
                {achievements.length}
              </div>
            </div>

            <div className="mt-2 text-[11px] text-slate-400 font-medium truncate">
              Pingat • Penyertaan • Anugerah
            </div>
          </div>

        </div>

        {/* ======================================================================= */}
        {/* C. MAIN WORKSPACE 2-COLUMN LAYOUT (LEFT 68%, RIGHT 32%)                */}
        {/* ======================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* ===================================================================== */}
          {/* LEFT COLUMN: ACTIVITY FEED & CONTROLS (~68% / 8 COLS)                 */}
          {/* ===================================================================== */}
          <div className="lg:col-span-8 space-y-4">

            {/* Filter Pills Bar & Search Bar (Exact Style from Gambar Rujukan) */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white p-2.5 rounded-2xl border border-slate-200/80 shadow-2xs">
              
              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                {[
                  { id: 'ALL', label: 'Semua Aktiviti' },
                  { id: 'Unit Beruniform', label: 'Unit Beruniform' },
                  { id: 'Sukan & Permainan', label: 'Sukan & Permainan' },
                  { id: 'Kelab & Persatuan', label: 'Kelab & Persatuan' }
                ].map((cat) => {
                  const isActive = selectedCategoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategoryFilter(cat.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1D4ED8] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Right: Search & Past Toggle */}
              <div className="flex items-center gap-2">
                {/* Search Box */}
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={scheduleSearchQuery}
                    onChange={(e) => setScheduleSearchQuery(e.target.value)}
                    placeholder={branding?.quickSearchPlaceholder || "Cari aktiviti / unit..."}
                    className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 font-medium"
                  />
                </div>

                {/* Past Toggle */}
                {pastSchedules.length > 0 && (
                  <button
                    onClick={() => setShowPastSchedules(!showPastSchedules)}
                    className={`text-xs font-bold px-3 py-2 rounded-xl border transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
                      showPastSchedules
                        ? 'bg-purple-50 text-purple-700 border-purple-300'
                        : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                    title="Papar atau sembunyikan sesi yang telah berlalu"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Rekod Lepas ({pastSchedules.length})</span>
                  </button>
                )}
              </div>

            </div>

            {/* Quick Teacher / Unit Selection Notice (If teacher selected) */}
            {currentSelectedTeacher && (
              <div className="bg-blue-50/80 border border-blue-200 rounded-2xl p-3 px-4 flex items-center justify-between flex-wrap gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-blue-900">Profil Aktif Guru:</span>
                  <span className="font-black text-slate-900">{currentSelectedTeacher.name}</span>
                  <span className="text-blue-300">•</span>
                  <span className="font-bold text-blue-800">Unit Ditugaskan:</span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-blue-600 text-white shadow-2xs">
                    {teacherPrimaryUnit || currentSelectedTeacher.assignedUnits?.[0] || 'Kelab Media, Fotografi & Penyiaran'}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedTeacherId('')}
                  className="text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer"
                >
                  Tukar Guru
                </button>
              </div>
            )}

            {/* Empty State */}
            {displaySchedules.length === 0 && (
              <div className="bg-white border border-slate-200/80 rounded-3xl p-10 text-center space-y-3 shadow-2xs">
                <CalendarDays className="w-12 h-12 text-slate-300 mx-auto" />
                <h3 className="font-black text-slate-800 text-sm sm:text-base">Tiada Aktiviti Dijumpai</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Tiada aktiviti kokurikulum yang sepadan dengan kriteria carian atau penapis kategori semasa.
                </p>
                {pastSchedules.length > 0 && !showPastSchedules && (
                  <button
                    onClick={() => setShowPastSchedules(true)}
                    className="bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span>Papar Sesi Lepas ({pastSchedules.length})</span>
                  </button>
                )}
              </div>
            )}

            {/* Activity Cards Feed */}
            <div className="space-y-3.5">
              {displaySchedules.slice(0, visibleLimit).map((sc, index) => {
                const dateObj = parseDateDetails(sc.date);
                const isTopSession = index === 0 && !showPastSchedules;
                const isPast = sc.date && sc.date < todayStr;
                const unitsInSession = getScheduleUnits(sc);

                // Determine active teacher's assigned unit for this session
                let teacherTargetUnit = '';
                if (currentSelectedTeacher) {
                  if (sc.category === 'Kelab & Persatuan' && currentSelectedTeacher.club) {
                    teacherTargetUnit = currentSelectedTeacher.club.trim();
                  } else if (sc.category === 'Unit Beruniform' && currentSelectedTeacher.uniform) {
                    teacherTargetUnit = currentSelectedTeacher.uniform.trim();
                  } else if (sc.category === 'Sukan & Permainan' && currentSelectedTeacher.sports) {
                    teacherTargetUnit = currentSelectedTeacher.sports.trim();
                  }

                  if (!teacherTargetUnit && teacherUnits.length > 0) {
                    const match = teacherUnits.find(tu => 
                      unitsInSession.some(us => us.toLowerCase().includes(tu.toLowerCase()) || tu.toLowerCase().includes(us.toLowerCase()))
                    );
                    if (match) teacherTargetUnit = match;
                  }

                  if (!teacherTargetUnit && teacherUnits.length > 0) {
                    teacherTargetUnit = teacherUnits[0];
                  }
                }

                // Specific Venue lookup for this unit
                const unitVenueMatch = teacherTargetUnit ? DEFAULT_TINTA_UNIT_VENUES.find(v => 
                  v.unitName.toLowerCase().includes(teacherTargetUnit.toLowerCase()) || 
                  teacherTargetUnit.toLowerCase().includes(v.unitName.toLowerCase())
                ) : null;

                const displayVenue = (currentSelectedTeacher && unitVenueMatch)
                  ? `${unitVenueMatch.venue} (${unitVenueMatch.notes || ''})`
                  : (sc.venue || 'Lokasi Mengikut Unit (Makers Lab, Bilik Kelas & Dewan)');

                return (
                  <div
                    key={sc.id}
                    className={`bg-white rounded-2xl sm:rounded-3xl border transition-all duration-200 p-4 sm:p-5 shadow-2xs hover:shadow-xs flex flex-col gap-4 ${
                      isTopSession
                        ? 'border-blue-300 ring-2 ring-blue-500/10'
                        : isPast
                        ? 'border-slate-200/60 opacity-80'
                        : 'border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      
                      {/* Left Block: Date Badge & Details */}
                      <div className="flex items-start sm:items-center space-x-3.5 sm:space-x-4 min-w-0 flex-1">
                        
                        {/* Date Badge Tile */}
                        <div className={`w-18 h-20 sm:w-20 sm:h-22 rounded-2xl flex flex-col items-center justify-center text-center shrink-0 border shadow-2xs relative overflow-hidden ${
                          isTopSession 
                            ? 'bg-gradient-to-b from-[#6366F1] to-[#7C3AED] text-white border-indigo-700' 
                            : 'bg-slate-100/90 text-slate-800 border-slate-200'
                        }`}>
                          <span className={`text-[10px] font-black uppercase tracking-wider ${
                            isTopSession ? 'text-indigo-100' : 'text-slate-500'
                          }`}>
                            {dateObj.month} {dateObj.year}
                          </span>
                          <span className="text-2xl sm:text-3xl font-black leading-none my-0.5 tracking-tight font-mono">
                            {dateObj.day}
                          </span>
                          <span className={`text-[10px] font-bold ${
                            isTopSession ? 'text-[#FACC15]' : 'text-slate-600'
                          }`}>
                            {dateObj.weekday}
                          </span>
                        </div>

                        {/* Title, Badges, Time & Location */}
                        <div className="space-y-1.5 min-w-0 flex-1">
                          
                          {/* Badges Header Row */}
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isTopSession && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider bg-[#FEF08A] text-[#854D0E] px-2.5 py-0.5 rounded-full border border-yellow-300 shadow-2xs">
                                <Flame className="w-3 h-3 text-red-600 fill-red-600" />
                                <span>PERJUMPAAN TERDEKAT (SEMASA)</span>
                              </span>
                            )}

                            <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                              sc.category === 'Unit Beruniform'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : sc.category === 'Sukan & Permainan'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-purple-50 text-purple-800 border-purple-200'
                            }`}>
                              {sc.category}
                            </span>

                            {sc.weekNumber && (
                              <span className="text-[10px] font-bold bg-purple-100 text-purple-900 px-2 py-0.5 rounded-md border border-purple-300 font-mono">
                                MINGGU {sc.weekNumber}
                              </span>
                            )}

                            <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{sc.time || '2:30 PM - 3:30 PM (SR) / 4:00 PM (SM)'}</span>
                            </span>
                          </div>

                          {/* Main Activity Title */}
                          <h2 className="font-extrabold text-slate-900 text-sm sm:text-base leading-snug">
                            {sc.title}
                          </h2>

                          {/* Venue Location */}
                          <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span className="truncate">
                              {currentSelectedTeacher && teacherTargetUnit ? (
                                <span>
                                  <strong className="text-blue-900 font-bold">Lokasi Unit ({teacherTargetUnit.split(',')[0]}):</strong> {displayVenue}
                                </span>
                              ) : (
                                sc.venue || 'Lokasi Mengikut Unit (Makers Lab, Bilik Kelas & Dewan)'
                              )}
                            </span>
                          </div>

                          {/* Unit Pills Row - If teacher logged in, show ONLY their unit */}
                          {currentSelectedTeacher && teacherTargetUnit ? (
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <span className="inline-flex items-center gap-1.5 text-xs font-black bg-gradient-to-r from-blue-700 to-indigo-700 text-white px-3 py-1 rounded-xl shadow-xs border border-blue-400/30">
                                <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                                <span>Unit Anda: {teacherTargetUnit}</span>
                              </span>
                              <span className="text-[11px] text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-bold">
                                ✓ Penggal 3 • Minggu {sc.weekNumber || 3}
                              </span>
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {unitsInSession.slice(0, 4).map((uname, uidx) => (
                                <span 
                                  key={uidx} 
                                  className="text-[10px] bg-slate-100/90 text-slate-700 font-semibold px-2 py-0.5 rounded-md border border-slate-200/80 truncate max-w-[200px]"
                                >
                                  {uname}
                                </span>
                              ))}
                              {unitsInSession.length > 4 && (
                                <span className="text-[10px] text-blue-600 font-bold self-center px-1">
                                  +{unitsInSession.length - 4} unit lagi
                                </span>
                              )}
                            </div>
                          )}

                        </div>

                      </div>

                      {/* Right Action: Royal Blue "Ambil Kehadiran >" Button */}
                      <div className="shrink-0 self-stretch sm:self-center flex sm:flex-col items-stretch sm:items-end gap-2 border-t sm:border-t-0 pt-3 sm:pt-0">
                        <button
                          onClick={() => {
                            const targetUnit = teacherTargetUnit || currentSelectedTeacher?.assignedUnits?.[0] || (currentSelectedTeacher?.name.toLowerCase().includes('akmal') ? 'Kelab Media, Fotografi & Penyiaran' : '');
                            if (targetUnit) {
                              handleTakeAttendance(sc.id, targetUnit);
                            } else {
                              setActiveSchedulePicker(activeSchedulePicker === sc.id ? null : sc.id);
                              setUnitSearchQuery('');
                            }
                          }}
                          className="w-full sm:w-auto bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-black text-xs px-4 py-2.5 rounded-xl transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ClipboardCheck className="w-4 h-4 text-white" />
                          <span>Ambil Kehadiran {teacherTargetUnit ? `(${teacherTargetUnit.split(',')[0]})` : ''}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                    </div>

                    {/* Interactive Unit Drawer (Dropdown popover when taking attendance) */}
                    {activeSchedulePicker === sc.id && (
                      <div className="mt-2 p-4 bg-slate-50/90 rounded-2xl border border-blue-200 shadow-2xs space-y-3 animate-in fade-in duration-150">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                          <div>
                            <h4 className="font-black text-xs text-slate-900 flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 text-blue-600" />
                              <span>Pilih Unit Anda untuk Sesi Minggu Ini:</span>
                            </h4>
                            <p className="text-[11px] text-slate-500">
                              Borang kehadiran akan dibuka khusus mengikut unit yang dipilih.
                            </p>
                          </div>

                          {/* Filter units inside drawer */}
                          <div className="relative w-full sm:w-48">
                            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input
                              type="text"
                              value={unitSearchQuery}
                              onChange={(e) => setUnitSearchQuery(e.target.value)}
                              placeholder="Cari unit..."
                              className="w-full text-xs pl-8 pr-2.5 py-1.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>

                        {/* Units Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1">
                          <button
                            onClick={() => handleTakeAttendance(sc.id, 'ALL')}
                            className="p-2.5 text-left rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition text-xs font-bold text-slate-800 flex items-center justify-between group cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-slate-400 group-hover:bg-blue-600"></span>
                              <span>Semua Unit (Papar Keseluruhan)</span>
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 transition" />
                          </button>

                          {unitsInSession
                            .filter(u => !unitSearchQuery || u.toLowerCase().includes(unitSearchQuery.toLowerCase()))
                            .map((uname, uidx) => {
                              return (
                                <button
                                  key={uidx}
                                  onClick={() => handleTakeAttendance(sc.id, uname)}
                                  className="p-2.5 text-left rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-300 transition text-xs font-bold text-slate-800 flex items-center justify-between group cursor-pointer"
                                >
                                  <span className="truncate pr-2">{uname}</span>
                                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>

            {/* "Lihat Lebih Banyak Aktiviti ⌵" Button */}
            {displaySchedules.length > visibleLimit && (
              <div className="pt-2 text-center">
                <button
                  onClick={() => setVisibleLimit(prev => prev + 4)}
                  className="bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 hover:text-slate-900 font-extrabold text-xs px-5 py-2.5 rounded-xl shadow-2xs transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Lihat Lebih Banyak Aktiviti</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

          </div>

          {/* ===================================================================== */}
          {/* RIGHT COLUMN: SAAS WIDGETS (~32% / 4 COLS)                           */}
          {/* ===================================================================== */}
          <div className="lg:col-span-4 space-y-4">
            
            {/* Widget 1: Penggal 3 (Aktif) Card (Navy/Blue Gradient) */}
            <div className="relative overflow-hidden bg-gradient-to-br from-[#0B1528] via-[#1E3A8A] to-[#1E293B] text-white rounded-3xl p-5 sm:p-6 shadow-xs border border-blue-900/40 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-200/80">
                  {branding?.quickWidgetTitle || 'PENGGAL 3 (AKTIF)'}
                </span>
                <Layers className="w-5 h-5 text-blue-300/40" />
              </div>

              <div>
                <h2 className="text-xl font-black text-[#FACC15] tracking-tight">
                  {branding?.quickWidgetUnit || 'Kelab & Persatuan'}
                </h2>
                <div className="flex items-center gap-1.5 text-xs text-blue-100/90 mt-1 font-medium">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{branding?.quickWidgetStatus || 'Sedang Berlangsung'}</span>
                </div>
              </div>

              <div className="pt-1">
                <button
                  onClick={() => onNavigateTab('schedule')}
                  className="w-full sm:w-auto bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-xs px-4 py-2 rounded-xl transition shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Buka Takwim</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Widget 2: Takwim Ringkas (Interactive Mini Calendar) */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
              
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#1D4ED8]" />
                  <h3 className="font-extrabold text-xs sm:text-sm text-slate-900">
                    Takwim Ringkas
                  </h3>
                </div>
                <button
                  onClick={() => onNavigateTab('schedule')}
                  className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Lihat Semua
                </button>
              </div>

              {/* Month Navigation */}
              <div className="flex items-center justify-between text-xs font-black text-slate-800 border-y border-slate-100 py-2">
                <button
                  onClick={() => {
                    const prev = new Date(calendarDate);
                    prev.setMonth(prev.getMonth() - 1);
                    setCalendarDate(prev);
                  }}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="capitalize">{calendarMonthName}</span>
                <button
                  onClick={() => {
                    const next = new Date(calendarDate);
                    next.setMonth(next.getMonth() + 1);
                    setCalendarDate(next);
                  }}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Days Header */}
              <div className="grid grid-cols-7 text-center text-[10px] font-black text-slate-400">
                <span>AHA</span>
                <span>ISN</span>
                <span>SEL</span>
                <span>RAB</span>
                <span>KHA</span>
                <span>JUM</span>
                <span>SAB</span>
              </div>

              {/* Calendar Days Grid */}
              <div className="grid grid-cols-7 gap-1 text-center text-xs">
                {calendarDays.map((cd, cidx) => {
                  if (cd.dayNumber === null) {
                    return <div key={`empty-${cidx}`} className="h-7"></div>;
                  }
                  return (
                    <button
                      key={`day-${cd.dayNumber}`}
                      onClick={() => {
                        if (cd.isMeetingDay) {
                          setScheduleSearchQuery(cd.dateStr);
                        }
                      }}
                      className={`h-7 w-7 mx-auto rounded-full flex flex-col items-center justify-center relative font-semibold text-xs transition cursor-pointer ${
                        cd.isToday
                          ? 'bg-[#1D4ED8] text-white font-black shadow-xs'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{cd.dayNumber}</span>
                      {cd.isMeetingDay && !cd.isToday && (
                        <span className="w-1 h-1 rounded-full bg-[#FACC15] absolute bottom-0.5"></span>
                      )}
                    </button>
                  );
                })}
              </div>

            </div>

            {/* Widget 3: Pautan Pantas (4 Action Buttons) */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-purple-600" />
                <h3 className="font-extrabold text-xs sm:text-sm text-slate-900">
                  Pautan Pantas
                </h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-2">
                {/* 1. Tambah Aktiviti */}
                <button
                  onClick={() => {
                    if (onOpenAddSchedule) {
                      onOpenAddSchedule();
                    } else {
                      onNavigateTab('schedule');
                    }
                  }}
                  className="p-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100/80 text-emerald-800 border border-emerald-200/60 transition flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
                >
                  <CalendarDays className="w-5 h-5 text-emerald-600 mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-bold">Tambah Aktiviti</span>
                </button>

                {/* 2. Senarai Unit */}
                <button
                  onClick={() => onNavigateTab('committee')}
                  className="p-3 rounded-2xl bg-purple-50 hover:bg-purple-100/80 text-purple-800 border border-purple-200/60 transition flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
                >
                  <Users className="w-5 h-5 text-purple-600 mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-bold">Senarai Unit</span>
                </button>

                {/* 3. Laporan */}
                <button
                  onClick={() => onNavigateTab('attendance')}
                  className="p-3 rounded-2xl bg-amber-50 hover:bg-amber-100/80 text-amber-800 border border-amber-200/60 transition flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
                >
                  <BarChart3 className="w-5 h-5 text-amber-600 mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-bold">Laporan</span>
                </button>

                {/* 4. Muat Turun */}
                <button
                  onClick={() => window.print()}
                  className="p-3 rounded-2xl bg-sky-50 hover:bg-sky-100/80 text-sky-800 border border-sky-200/60 transition flex flex-col items-center justify-center text-center cursor-pointer group shadow-2xs"
                >
                  <Download className="w-5 h-5 text-sky-600 mb-1 group-hover:scale-110 transition-transform" />
                  <span className="text-[10px] font-bold">Muat Turun</span>
                </button>
              </div>
            </div>

            {/* Widget 4: Pemberitahuan Sistem (Notification Card) */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-amber-500" />
                  <h3 className="font-extrabold text-xs sm:text-sm text-slate-900">
                    Pemberitahuan Sistem
                  </h3>
                </div>
                <button
                  onClick={() => onNavigateTab('settings')}
                  className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  Lihat Semua
                </button>
              </div>

              {/* Main Notification Card with Yellow Banner Accent */}
              <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-1.5 relative">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-blue-600"></div>
                    <span className="text-[11px] font-black uppercase text-slate-900 tracking-wide">
                      {isAdmin ? 'MOD PENTADBIR DIAKTIFKAN' : 'SISTEM BEROPERASI PENUH'}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">
                    23 Sep 2026, 11:25 AM
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  {isAdmin 
                    ? 'Anda mempunyai akses penuh mengemaskini data takwim, murid, guru dan rekod pangkalan data.' 
                    : 'Pangkalan data awan Firebase aktif dan data kokurikulum diselaraskan masa nyata.'}
                </p>
              </div>
            </div>

            {/* Widget 5: Motivational Quote Card with Silhouette Graphic */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0B1528] via-[#1E3A8A] to-[#1E293B] text-white p-5 shadow-2xs border border-blue-900/30 flex items-center justify-between min-h-[95px]">
              <div className="relative z-10 space-y-1 pr-3 max-w-[70%]">
                <p className="text-xs font-extrabold italic tracking-wide text-white leading-relaxed flex items-center gap-1.5">
                  <span className="text-[#FACC15] text-lg font-serif">“</span>
                  <span>Kokurikulum hari ini, Pemimpin esok.</span>
                  <span className="text-[#FACC15] text-lg font-serif">”</span>
                </p>
              </div>

              <div className="relative w-24 h-16 shrink-0 overflow-hidden rounded-xl opacity-90">
                <img 
                  src={quoteSilhouetteImg} 
                  alt="Silhouette"
                  className="w-full h-full object-cover object-center" 
                />
              </div>
            </div>

          </div>

        </div>

      </div>

    </div>
  );
};
