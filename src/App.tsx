/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Student, 
  Teacher, 
  ScheduleItem, 
  ActivityReport, 
  SchoolLevel, 
  AttendanceStatus,
  AdminRole,
  SchoolBranding,
  StudentAchievementRecord,
  CloudSyncStatus,
  CoCuMasterUnits,
  DutyLivingSkillSession,
  GoogleSheetsConfig
} from './types';
import { 
  initialStudents, 
  initialTeachers, 
  initialSchedules, 
  initialReports, 
  venueGuides,
  DEFAULT_COCU_MASTER_UNITS,
  DEFAULT_DUTY_LIVING_SKILLS,
  DEFAULT_GOOGLE_SHEETS_CONFIG
} from './data/initialData';
import { 
  parseGoogleDriveOrSheetUrl,
  fetchGoogleSheetCsv,
  parseDutyLivingSkillsCsv,
  parseStudentsUnitCsv,
  parseTeachersCsv,
  isCoCuUnitName,
  parseMonthlyScheduleCsv
} from './utils/googleSheetsSync';
import { 
  ensureAnonymousAuth, 
  testFirestoreConnection, 
  subscribeToStudents, 
  subscribeToTeachers, 
  subscribeToSchedules, 
  subscribeToReports, 
  subscribeToAchievements, 
  subscribeToBranding,
  subscribeToMasterUnits,
  subscribeToDutyLivingSkills,
  syncStudentToCloud,
  syncBatchStudentsToCloud,
  deleteStudentFromCloud,
  syncTeacherToCloud,
  syncBatchTeachersToCloud,
  deleteTeacherFromCloud,
  syncScheduleToCloud,
  syncBatchSchedulesToCloud,
  deleteScheduleFromCloud,
  syncReportToCloud,
  syncAchievementToCloud,
  syncAchievementsDiff,
  syncBrandingToCloud,
  syncMasterUnitsToCloud,
  syncBatchDutyLivingSkillsToCloud,
  isCloudDatabaseEmpty,
  loginStaff,
  verifyStaffSession,
  logoutStaff,
  loadStaffSession,
  onWriteError,
  setCurrentUserLabel
} from './sheetsBackend';

import { Header } from './components/Header';
import { Navigation, TabType } from './components/Navigation';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { TeachersView } from './components/TeachersView';
import { ScheduleView } from './components/ScheduleView';
import { DutyLivingSkillsView } from './components/DutyLivingSkillsView';
import { AttendanceView } from './components/AttendanceView';
import { PajskCalculatorView } from './components/PajskCalculatorView';
import { AchievementsView } from './components/AchievementsView';
import { CommitteeView } from './components/CommitteeView';
import { SettingsDataView } from './components/SettingsDataView';
import { AdminDashboardView } from './components/AdminDashboardView';

import { useViewport } from './hooks/useViewport';
import { MobileHeader } from './components/mobile/MobileHeader';
import { MobileBottomNav } from './components/mobile/MobileBottomNav';
import { MobileMoreDrawer } from './components/mobile/MobileMoreDrawer';
import { MobileDashboardView } from './components/mobile/MobileDashboardView';

import { StudentModal } from './components/StudentModal';
import { TeacherModal } from './components/TeacherModal';
import { ScheduleModal } from './components/ScheduleModal';
import { ReportModal } from './components/ReportModal';
import { VenueModal } from './components/VenueModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { ManageMasterUnitsModal } from './components/ManageMasterUnitsModal';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Toast, ToastMessage } from './components/Toast';

// Clean slate purge: Bersihkan semua cache data dummy lama dari peranti pengguna
const CLEAN_SLATE_PURGE_KEY = 'tinta_clean_slate_zero_dummy_v1';
if (typeof window !== 'undefined' && !localStorage.getItem(CLEAN_SLATE_PURGE_KEY)) {
  localStorage.removeItem('tinta_students');
  localStorage.removeItem('tinta_teachers');
  localStorage.removeItem('tinta_schedules');
  localStorage.removeItem('tinta_duty_living_skills');
  localStorage.removeItem('tinta_reports');
  localStorage.removeItem('tinta_achievements');
  localStorage.removeItem('tinta_logged_in_teacher');
  localStorage.removeItem('tinta_2025_students');
  localStorage.removeItem('tinta_2025_teachers');
  localStorage.removeItem('tinta_2025_schedules');
  localStorage.removeItem('tinta_2026_students');
  localStorage.removeItem('tinta_2026_teachers');
  localStorage.removeItem('tinta_2026_schedules');
  localStorage.setItem(CLEAN_SLATE_PURGE_KEY, 'done');
}

export default function App() {
  // Core Application Data - Dikosongkan sehingga dimasukkan atau dipautkan oleh Admin
  const [students, setStudents] = useState<Student[]>(() => {
    const saved = localStorage.getItem('tinta_students');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return initialStudents;
  });

  const [teachers, setTeachers] = useState<Teacher[]>(() => {
    const saved = localStorage.getItem('tinta_teachers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filter out unit names (e.g. Kadet Remaja Sekolah, Pengakap) and clear auto-generated G IDs
          return parsed
            .filter((t: Teacher) => t && t.name && !isCoCuUnitName(t.name))
            .map((t: Teacher) => ({
              ...t,
              id: (/^G\d+$/i.test(t.id || '')) ? '' : (t.id || '')
            }));
        }
      } catch {}
    }
    return initialTeachers;
  });

  const [schedules, setSchedules] = useState<ScheduleItem[]>(() => {
    const saved = localStorage.getItem('tinta_schedules');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return initialSchedules;
  });

  const [reports, setReports] = useState<ActivityReport[]>(() => {
    const clearedMock = localStorage.getItem('tinta_mock_cleared_v2');
    if (!clearedMock) {
      return [];
    }
    const saved = localStorage.getItem('tinta_reports');
    return saved ? JSON.parse(saved) : [];
  });

  const [achievements, setAchievements] = useState<StudentAchievementRecord[]>(() => {
    const saved = localStorage.getItem('tinta_achievements');
    return saved ? JSON.parse(saved) : [];
  });

  const handleSaveAchievements = (records: StudentAchievementRecord[]) => {
    setAchievements(records);
    localStorage.setItem('tinta_achievements', JSON.stringify(records));
    // Hanya rekod yang berubah atau dipadam dihantar ke Sheet.
    syncAchievementsDiff(records).catch(console.error);
  };

  // UI States
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [levelFilter, setLevelFilter] = useState<SchoolLevel>('ALL');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Authentication & Roles
  // Peranan TIDAK dibaca dari localStorage. Ia hanya diberi selepas Apps Script
  // mengesahkan token sesi (lihat useEffect verifyStaffSession di bawah).
  const [adminRole, setAdminRole] = useState<AdminRole>('none');
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [hasStaffSession, setHasStaffSession] = useState<boolean>(() => !!loadStaffSession());

  // Teacher Authentication (Peranan Guru mengikut ID Guru)
  const [loggedInTeacher, setLoggedInTeacher] = useState<Teacher | null>(() => {
    const saved = localStorage.getItem('tinta_logged_in_teacher');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed || null;
      } catch {
        return null;
      }
    }
    return null;
  });

  // School Branding State (Controlled by Master Admin)
  const [branding, setBranding] = useState<SchoolBranding>(() => {
    const defaultBranding: SchoolBranding = {
      schoolName: 'Sekolah Tinta',
      badgeText: 'BDAH003',
      subtitle: 'Sistem Pengurusan Kokurikulum & Takwim Bersepadu',
      logoUrl: '',
      categoryBadge: 'SISTEM KOKURIKULUM',
      tagline: 'Aktiviti Hari Ini, Pemimpin Masa Depan —',
      motto: 'Kokurikulum Membina Karakter, Melahirkan Generasi Hebat',
      adminAnnouncement: 'Peringatan Pentadbir: Sila pastikan kehadiran murid bagi Minggu 3 (Sesi Penggal 3) diambil dan disahkan selewat-lewatnya jam 4:30 petang hari ini. Sebarang ketidakhadiran bersebab hendaklah dicatatkan.',
      adminAnnouncementDate: '24 September 2026'
    };
    const saved = localStorage.getItem('tinta_branding');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...defaultBranding,
          ...parsed,
          adminAnnouncement: parsed.adminAnnouncement || defaultBranding.adminAnnouncement,
          adminAnnouncementDate: parsed.adminAnnouncementDate || defaultBranding.adminAnnouncementDate,
          badgeText: parsed.badgeText && parsed.badgeText !== 'Glenmarie' ? parsed.badgeText : (defaultBranding.badgeText)
        };
      } catch {
        // fallback
      }
    }
    return defaultBranding;
  });

  // Senarai Master Unit Kokurikulum (Scroll Down Choices) - Dikosongkan sehingga dimasukkan oleh Admin
  const [masterUnits, setMasterUnits] = useState<CoCuMasterUnits>(() => {
    // Purge legacy mock data
    localStorage.removeItem('tinta_master_units');
    const saved = localStorage.getItem('tinta_master_units_v2');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.uniforms) && Array.isArray(parsed.sports) && Array.isArray(parsed.clubs)) {
          return parsed;
        }
      } catch {
        // fallback
      }
    }
    return DEFAULT_COCU_MASTER_UNITS;
  });

  // Sinkronkan Nama Sekolah & Logo ke Tab Browser (Title & Favicon)
  useEffect(() => {
    const schoolTitle = branding?.schoolName?.trim() || 'Sekolah Tinta';
    document.title = `${schoolTitle} - Sistem Pengurusan Kokurikulum`;

    // Kemaskini Favicon Tab Browser jika logo dimuat naik
    const faviconElement = document.getElementById('app-favicon') as HTMLLinkElement | null;
    if (faviconElement) {
      if (branding?.logoUrl && branding.logoUrl.trim()) {
        faviconElement.href = branding.logoUrl;
        faviconElement.type = branding.logoUrl.startsWith('data:image/svg') ? 'image/svg+xml' : 'image/png';
      } else {
        faviconElement.type = 'image/svg+xml';
        faviconElement.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='48' fill='%230b1528' stroke='%23facc15' stroke-width='4'/%3E%3Ctext x='50' y='60' font-family='sans-serif' font-weight='900' font-size='32' fill='%23ffffff' text-anchor='middle'%3EST%3C/text%3E%3C/svg%3E";
      }
    }
  }, [branding?.schoolName, branding?.logoUrl]);

  // Duty Living Skills State
  const [dutyLivingSkills, setDutyLivingSkills] = useState<DutyLivingSkillSession[]>(() => {
    const saved = localStorage.getItem('tinta_duty_living_skills');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return DEFAULT_DUTY_LIVING_SKILLS;
  });

  const handleUpdateDutyLivingSkills = (newSessions: DutyLivingSkillSession[]) => {
    setDutyLivingSkills(newSessions);
    localStorage.setItem('tinta_duty_living_skills', JSON.stringify(newSessions));
    syncBatchDutyLivingSkillsToCloud(newSessions).catch((err) => {
      console.warn('Gagal menyimpan Duty Living Skills ke Google Sheet:', err);
    });
  };

  // Google Sheets & Drive Config State
  const [googleSheetsConfig, setGoogleSheetsConfig] = useState<GoogleSheetsConfig>(() => {
    const saved = localStorage.getItem('tinta_google_sheets_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed) return parsed;
      } catch {}
    }
    return DEFAULT_GOOGLE_SHEETS_CONFIG;
  });

  const [isSyncingSheets, setIsSyncingSheets] = useState(false);

  const handleUpdateGoogleSheetsConfig = (newConfig: GoogleSheetsConfig) => {
    setGoogleSheetsConfig(newConfig);
    localStorage.setItem('tinta_google_sheets_config', JSON.stringify(newConfig));
  };

  // Live Sync Engine: Fetch and merge live data from Google Sheets & Drive
  const handleSyncAllGoogleSheets = async (silent: boolean = false) => {
    setIsSyncingSheets(true);
    const syncedCategories: string[] = [];
    let errorCount = 0;

    try {
      // 1. Duty Living Skills
      if (googleSheetsConfig.dutyLivingSkillUrl && googleSheetsConfig.dutyLivingSkillUrl.trim()) {
        try {
          const csv = await fetchGoogleSheetCsv(googleSheetsConfig.dutyLivingSkillUrl);
          const sessions = parseDutyLivingSkillsCsv(csv);
          if (sessions.length > 0) {
            setDutyLivingSkills(sessions);
            localStorage.setItem('tinta_duty_living_skills', JSON.stringify(sessions));
            syncedCategories.push(`Duty Living Skills (${sessions.length} sesi)`);
          }
        } catch (err) {
          console.error('Duty living skills sync failed:', err);
          errorCount++;
        }
      }

      // 2. Senarai Guru Penasihat
      if (googleSheetsConfig.teachersUrl && googleSheetsConfig.teachersUrl.trim()) {
        try {
          const csv = await fetchGoogleSheetCsv(googleSheetsConfig.teachersUrl);
          const parsedTeachers = parseTeachersCsv(csv);
          if (parsedTeachers.length > 0) {
            setTeachers((prev) => {
              const updated = [...prev];
              parsedTeachers.forEach((pt) => {
                if (!pt.name || isCoCuUnitName(pt.name)) return;
                const existingIdx = updated.findIndex(
                  (t) => (pt.id && t.id.toLowerCase() === pt.id.toLowerCase()) || 
                         t.name.toLowerCase() === pt.name?.toLowerCase()
                );
                const teacherObj: Teacher = {
                  id: pt.id ? pt.id.trim() : '',
                  name: pt.name,
                  role: pt.role || 'Guru Penasihat',
                  level: pt.level || 'Semua',
                  uniform: pt.uniform,
                  sports: pt.sports,
                  club: pt.club,
                  email: pt.email,
                  phone: pt.phone,
                  assignedUnits: pt.assignedUnits || [pt.uniform, pt.sports, pt.club].filter(Boolean) as string[]
                };
                if (existingIdx !== -1) {
                  updated[existingIdx] = { ...updated[existingIdx], ...teacherObj };
                } else {
                  updated.push(teacherObj);
                }
              });
              localStorage.setItem('tinta_teachers', JSON.stringify(updated));
              syncBatchTeachersToCloud(updated).catch(console.error);
              return updated;
            });
            syncedCategories.push(`Guru Penasihat (${parsedTeachers.length} rekod)`);
          }
        } catch (err) {
          console.error('Teachers sync failed:', err);
          errorCount++;
        }
      }

      // 3. Kelab & Persatuan (Students per club)
      if (googleSheetsConfig.clubsUrl && googleSheetsConfig.clubsUrl.trim()) {
        try {
          const csv = await fetchGoogleSheetCsv(googleSheetsConfig.clubsUrl);
          const { students: parsedStudents, unitName } = parseStudentsUnitCsv(csv, 'Kelab & Persatuan');
          if (parsedStudents.length > 0) {
            setStudents((prev) => {
              const updated = [...prev];
              parsedStudents.forEach((ps) => {
                if (!ps.name) return;
                const existingIdx = updated.findIndex((s) => s.name.toLowerCase() === ps.name?.toLowerCase());
                if (existingIdx !== -1) {
                  updated[existingIdx] = {
                    ...updated[existingIdx],
                    club: unitName || updated[existingIdx].club,
                    clubRole: updated[existingIdx].clubRole || 'Ahli Biasa'
                  };
                } else {
                  updated.push({
                    id: `st-gs-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                    name: ps.name,
                    class: ps.class || 'Umum',
                    level: ps.level || 'Rendah',
                    club: unitName || 'Kelab',
                    clubRole: 'Ahli Biasa',
                    uniform: '-',
                    uniformRole: '-',
                    sports: '-',
                    sportsRole: '-',
                    attendance: {},
                    attendanceNotes: {}
                  });
                }
              });
              localStorage.setItem('tinta_students', JSON.stringify(updated));
              syncBatchStudentsToCloud(updated).catch(console.error);
              return updated;
            });
            syncedCategories.push(`Kelab & Persatuan (${parsedStudents.length} murid)`);
          }
        } catch (err) {
          console.error('Clubs sync failed:', err);
          errorCount++;
        }
      }

      // 4. Unit Beruniform (Students)
      if (googleSheetsConfig.uniformUrl && googleSheetsConfig.uniformUrl.trim()) {
        try {
          const csv = await fetchGoogleSheetCsv(googleSheetsConfig.uniformUrl);
          const { students: parsedStudents, unitName } = parseStudentsUnitCsv(csv, 'Unit Beruniform');
          if (parsedStudents.length > 0) {
            setStudents((prev) => {
              const updated = [...prev];
              parsedStudents.forEach((ps) => {
                if (!ps.name) return;
                const existingIdx = updated.findIndex((s) => s.name.toLowerCase() === ps.name?.toLowerCase());
                if (existingIdx !== -1) {
                  updated[existingIdx] = {
                    ...updated[existingIdx],
                    uniform: unitName || updated[existingIdx].uniform,
                    uniformRole: updated[existingIdx].uniformRole || 'Ahli Biasa'
                  };
                } else {
                  updated.push({
                    id: `st-gs-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                    name: ps.name,
                    class: ps.class || 'Umum',
                    level: ps.level || 'Rendah',
                    uniform: unitName || 'Unit Beruniform',
                    uniformRole: 'Ahli Biasa',
                    club: '-',
                    clubRole: '-',
                    sports: '-',
                    sportsRole: '-',
                    attendance: {},
                    attendanceNotes: {}
                  });
                }
              });
              localStorage.setItem('tinta_students', JSON.stringify(updated));
              syncBatchStudentsToCloud(updated).catch(console.error);
              return updated;
            });
            syncedCategories.push(`Unit Beruniform (${parsedStudents.length} murid)`);
          }
        } catch (err) {
          console.error('Uniform sync failed:', err);
          errorCount++;
        }
      }

      // 5. Sukan & Permainan (Students)
      if (googleSheetsConfig.sportsUrl && googleSheetsConfig.sportsUrl.trim()) {
        try {
          const csv = await fetchGoogleSheetCsv(googleSheetsConfig.sportsUrl);
          const { students: parsedStudents, unitName } = parseStudentsUnitCsv(csv, 'Sukan & Permainan');
          if (parsedStudents.length > 0) {
            setStudents((prev) => {
              const updated = [...prev];
              parsedStudents.forEach((ps) => {
                if (!ps.name) return;
                const existingIdx = updated.findIndex((s) => s.name.toLowerCase() === ps.name?.toLowerCase());
                if (existingIdx !== -1) {
                  updated[existingIdx] = {
                    ...updated[existingIdx],
                    sports: unitName || updated[existingIdx].sports,
                    sportsRole: updated[existingIdx].sportsRole || 'Ahli Biasa'
                  };
                } else {
                  updated.push({
                    id: `st-gs-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
                    name: ps.name,
                    class: ps.class || 'Umum',
                    level: ps.level || 'Rendah',
                    sports: unitName || 'Sukan',
                    sportsRole: 'Ahli Biasa',
                    uniform: '-',
                    uniformRole: '-',
                    club: '-',
                    clubRole: '-',
                    attendance: {},
                    attendanceNotes: {}
                  });
                }
              });
              localStorage.setItem('tinta_students', JSON.stringify(updated));
              syncBatchStudentsToCloud(updated).catch(console.error);
              return updated;
            });
            syncedCategories.push(`Sukan & Permainan (${parsedStudents.length} murid)`);
          }
        } catch (err) {
          console.error('Sports sync failed:', err);
          errorCount++;
        }
      }

      // 6. Takwim & Jadual Perjumpaan Kokurikulum (Hari Jumaat & Bulanan)
      if (googleSheetsConfig.scheduleUrl && googleSheetsConfig.scheduleUrl.trim()) {
        try {
          const urlInfo = parseGoogleDriveOrSheetUrl(googleSheetsConfig.scheduleUrl);
          const allParsedSchedules: ScheduleItem[] = [];

          // Percubaan 1: Baca tab semasa / gid yang diberikan
          try {
            const primaryCsv = await fetchGoogleSheetCsv(googleSheetsConfig.scheduleUrl);
            const parsed = parseMonthlyScheduleCsv(primaryCsv);
            if (parsed.length > 0) {
              allParsedSchedules.push(...parsed);
            }
          } catch (e) {
            console.warn('Primary schedule sheet fetch error:', e);
          }

          // Percubaan 2: Jika pautan tanpa GID khusus, imbas tab bulan (OKTOBER, SEPTEMBER, dsb.)
          if (!urlInfo.gid && urlInfo.spreadsheetId && allParsedSchedules.length === 0) {
            const monthsToScan = ['OKTOBER', 'SEPTEMBER', 'NOVEMBER', 'OGOS', 'JULAI', 'JUN', 'MEI', 'APRIL', 'MAC', 'JAN', 'DISEMBER'];
            for (const monthName of monthsToScan) {
              try {
                const monthCsv = await fetchGoogleSheetCsv(googleSheetsConfig.scheduleUrl, monthName);
                const parsedMonth = parseMonthlyScheduleCsv(monthCsv);
                if (parsedMonth.length > 0) {
                  allParsedSchedules.push(...parsedMonth);
                }
              } catch {
                // Teruskan ke tab seterusnya
              }
            }
          }

          if (allParsedSchedules.length > 0) {
            setSchedules((prev) => {
              const updated = [...prev];
              allParsedSchedules.forEach((ps) => {
                const existIdx = updated.findIndex(
                  (s) => s.date === ps.date && (s.sessionNumber === ps.sessionNumber || s.title === ps.title)
                );
                if (existIdx !== -1) {
                  updated[existIdx] = { ...updated[existIdx], ...ps };
                } else {
                  updated.push(ps);
                }
              });
              updated.sort((a, b) => a.date.localeCompare(b.date));
              localStorage.setItem('tinta_schedules', JSON.stringify(updated));
              syncBatchSchedulesToCloud(updated).catch(console.error);
              return updated;
            });
            syncedCategories.push(`Takwim & Jadual (${allParsedSchedules.length} perjumpaan)`);
          }
        } catch (err) {
          console.error('Schedule sync failed:', err);
          errorCount++;
        }
      }

      const nowTimestamp = Date.now();
      const nowStr = new Date().toLocaleString('ms-MY', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const updatedCfg: GoogleSheetsConfig = {
        ...googleSheetsConfig,
        lastSyncedAt: nowStr,
        lastSyncedTimestamp: nowTimestamp
      };
      setGoogleSheetsConfig(updatedCfg);
      localStorage.setItem('tinta_google_sheets_config', JSON.stringify(updatedCfg));

      if (syncedCategories.length > 0) {
        if (!silent) {
          showToast(`Berjaya menyegerak: ${syncedCategories.join(', ')}`, 'success');
        }
      } else if (errorCount > 0) {
        if (!silent) {
          showToast('Gagal menyegerak sesetengah pautan. Pastikan tetapan Google Drive ialah "Anyone with link can view".', 'error');
        }
      } else if (!silent) {
        showToast('Sila masukkan sekurang-kurangnya satu pautan Google Sheets di Panel Master Admin.', 'info');
      }
    } finally {
      setIsSyncingSheets(false);
    }
  };

  // Auto-sync effect: runs on app load and checks 24-hour cycle
  useEffect(() => {
    const check24HourSync = () => {
      const cfg = googleSheetsConfig;
      const hasAnyUrl = Boolean(
        cfg.clubsUrl ||
        cfg.uniformUrl ||
        cfg.sportsUrl ||
        cfg.teachersUrl ||
        cfg.scheduleUrl ||
        cfg.dutyLivingSkillUrl
      );
      if (!hasAnyUrl) return;

      const now = Date.now();
      const last = cfg.lastSyncedTimestamp || 0;
      const intervalMs = (cfg.syncIntervalHours || 24) * 60 * 60 * 1000;

      // If never synced or more than 24 hours have passed, or autoSyncOnLoad is enabled
      if (cfg.autoSyncEvery24Hours && (now - last >= intervalMs)) {
        console.log('Menyegerak data Google Sheets (Kitaran 24 Jam)...');
        handleSyncAllGoogleSheets(true);
      } else if (cfg.autoSyncOnLoad && !cfg.lastSyncedTimestamp) {
        handleSyncAllGoogleSheets(true);
      }
    };

    check24HourSync();

    // Check periodically every 30 minutes
    const interval = setInterval(check24HourSync, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [googleSheetsConfig]);

  // Modals
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);

  const [isTeacherModalOpen, setIsTeacherModalOpen] = useState(false);
  const [teacherToEdit, setTeacherToEdit] = useState<Teacher | null>(null);

  const [isManageUnitsModalOpen, setIsManageUnitsModalOpen] = useState(false);

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleToEdit, setScheduleToEdit] = useState<ScheduleItem | null>(null);

  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportScheduleId, setReportScheduleId] = useState<string | undefined>(undefined);

  const [isVenueModalOpen, setIsVenueModalOpen] = useState(false);
  const [isAdminLoginModalOpen, setIsAdminLoginModalOpen] = useState(false);

  // Custom Confirm Dialog State
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Sesi Persekolahan & Arkib
  const [academicYear, setAcademicYear] = useState<string>(() => {
    return localStorage.getItem('tinta_current_academic_year') || '2026';
  });

  const [availableYears, setAvailableYears] = useState<string[]>(() => {
    const saved = localStorage.getItem('tinta_available_academic_years');
    return saved ? JSON.parse(saved) : ['2025', '2026'];
  });

  // Responsive Viewport Hook (Desktop >= 1024px, Tablet 768-1023px, Mobile < 768px)
  const { width, isMobile, isTablet, isDesktop } = useViewport();
  const [isMobileMoreOpen, setIsMobileMoreOpen] = useState<boolean>(false);

  // Sidebar Layout State (Gambar 1 style)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Direct Attendance Navigation Target from Dashboard
  const [attendanceTarget, setAttendanceTarget] = useState<{
    scheduleId?: string;
    unitFilter?: string;
  }>({});

  const handleDirectAttendance = (scheduleId: string, unitFilter?: string) => {
    setAttendanceTarget({ scheduleId, unitFilter: unitFilter || 'ALL' });
    setCurrentTab('attendance');
  };

  // Sync to Local Storage
  useEffect(() => {
    localStorage.setItem('tinta_students', JSON.stringify(students));
    localStorage.setItem(`tinta_${academicYear}_students`, JSON.stringify(students));
  }, [students, academicYear]);

  useEffect(() => {
    localStorage.setItem('tinta_teachers', JSON.stringify(teachers));
    localStorage.setItem(`tinta_${academicYear}_teachers`, JSON.stringify(teachers));
  }, [teachers, academicYear]);

  useEffect(() => {
    localStorage.setItem('tinta_schedules', JSON.stringify(schedules));
    localStorage.setItem(`tinta_${academicYear}_schedules`, JSON.stringify(schedules));
  }, [schedules, academicYear]);

  useEffect(() => {
    localStorage.setItem('tinta_reports', JSON.stringify(reports));
    localStorage.setItem(`tinta_${academicYear}_reports`, JSON.stringify(reports));
  }, [reports, academicYear]);

  useEffect(() => {
    localStorage.setItem('tinta_current_academic_year', academicYear);
  }, [academicYear]);

  useEffect(() => {
    localStorage.setItem('tinta_available_academic_years', JSON.stringify(availableYears));
  }, [availableYears]);

  // Kata laluan lama yang pernah disimpan dalam pelayar: buang terus.
  useEffect(() => {
    localStorage.removeItem('tinta_admin_password');
    localStorage.removeItem('tinta_master_password');
    localStorage.removeItem('tinta_admin_role');
    localStorage.removeItem('tinta_is_admin');
  }, []);

  // Sahkan sesi staf tersimpan dengan Apps Script sebelum memberi apa-apa peranan.
  useEffect(() => {
    let cancelled = false;
    verifyStaffSession()
      .then((level) => {
        if (cancelled) return;
        setHasStaffSession(!!level);
        if (level === 'admin' || level === 'master_admin') {
          setAdminRole(level);
          setIsAdmin(true);
        } else if (!level) {
          setLoggedInTeacher(null);
          localStorage.removeItem('tinta_logged_in_teacher');
        }
      })
      .catch(() => {
        // Tiada rangkaian: kekal tanpa peranan admin; token disemak semula bila log masuk.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setCurrentUserLabel(loggedInTeacher?.name || (adminRole === 'master_admin' ? 'MASTER ADMIN' : adminRole === 'admin' ? 'ADMIN' : 'app'));
  }, [loggedInTeacher, adminRole]);

  useEffect(() => {
    localStorage.setItem('tinta_branding', JSON.stringify(branding));
  }, [branding]);


  // Cloud Firestore Sync State
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('syncing');
  const [isSyncingToCloud, setIsSyncingToCloud] = useState<boolean>(false);

  // Initialize Firebase Real-time Sync Listeners
  useEffect(() => {
    let isMounted = true;
    const unsubscribes: (() => void)[] = [];

    async function initFirebaseSync() {
      try {
        await ensureAnonymousAuth();
        const connected = await testFirestoreConnection();
        if (!isMounted) return;
        if (!connected) {
          setCloudStatus('offline');
          return;
        }
        setCloudStatus('connected');

        // Real-time subscriptions
        const unsubStudents = subscribeToStudents(
          (cloudStudents) => {
            setStudents(cloudStudents || []);
          },
          (err) => console.warn('Student sync notice:', err.message)
        );
        unsubscribes.push(unsubStudents);

        const unsubTeachers = subscribeToTeachers(
          (cloudTeachers) => {
            setTeachers(cloudTeachers || []);
          },
          (err) => console.warn('Teacher sync notice:', err.message)
        );
        unsubscribes.push(unsubTeachers);

        const unsubSchedules = subscribeToSchedules(
          (cloudSchedules) => {
            setSchedules(cloudSchedules || []);
          },
          (err) => console.warn('Schedule sync notice:', err.message)
        );
        unsubscribes.push(unsubSchedules);

        const unsubReports = subscribeToReports(
          (cloudReports) => {
            setReports(cloudReports || []);
          },
          (err) => console.warn('Report sync notice:', err.message)
        );
        unsubscribes.push(unsubReports);

        const unsubAchievements = subscribeToAchievements(
          (cloudAchievements) => {
            setAchievements(cloudAchievements || []);
          },
          (err) => console.warn('Achievement sync notice:', err.message)
        );
        unsubscribes.push(unsubAchievements);

        const unsubBranding = subscribeToBranding(
          (cloudBranding) => {
            if (cloudBranding && cloudBranding.schoolName) {
              // Gabung dengan nilai sedia ada: medan yang kosong dalam TETAPAN tidak memadam reka bentuk asal.
              setBranding((prev) => ({ ...prev, ...cloudBranding }));
            }
          },
          (err) => console.warn('Branding sync notice:', err.message)
        );
        unsubscribes.push(unsubBranding);

        const unsubMasterUnits = subscribeToMasterUnits(
          (cloudUnits) => {
            if (cloudUnits && Array.isArray(cloudUnits.uniforms)) {
              // Jika ada sebarang saki-baki unit dummy lama, kosongkan
              if (
                cloudUnits.uniforms.includes('Pengakap Kanak-Kanak dan Pengakap Muda') ||
                cloudUnits.sports?.includes('Kelab Pickleball Tinta')
              ) {
                const emptyUnits: CoCuMasterUnits = { uniforms: [], sports: [], clubs: [] };
                setMasterUnits(emptyUnits);
                localStorage.setItem('tinta_master_units_v2', JSON.stringify(emptyUnits));
                syncMasterUnitsToCloud(emptyUnits).catch(console.error);
                return;
              }
              setMasterUnits(cloudUnits);
              localStorage.setItem('tinta_master_units_v2', JSON.stringify(cloudUnits));
            }
          },
          (err) => console.warn('Master units sync notice:', err.message)
        );
        unsubscribes.push(unsubMasterUnits);

        const unsubDutyLivingSkills = subscribeToDutyLivingSkills(
          (cloudDls) => {
            setDutyLivingSkills(cloudDls || []);
            localStorage.setItem('tinta_duty_living_skills', JSON.stringify(cloudDls || []));
          },
          (err) => console.warn('Duty Living Skills sync notice:', err.message)
        );
        unsubscribes.push(unsubDutyLivingSkills);

        // Seed initial branding only if cloud is completely empty
        const isEmpty = await isCloudDatabaseEmpty();
        if (isEmpty && isMounted) {
          if (students.length > 0) syncBatchStudentsToCloud(students).catch(console.error);
          if (teachers.length > 0) syncBatchTeachersToCloud(teachers).catch(console.error);
          if (schedules.length > 0) syncBatchSchedulesToCloud(schedules).catch(console.error);
          syncBrandingToCloud(branding).catch(console.error);
          syncMasterUnitsToCloud(masterUnits).catch(console.error);
        }
      } catch (err) {
        console.warn('Firebase sync init notice:', err);
        if (isMounted) setCloudStatus('offline');
      }
    }

    initFirebaseSync();

    return () => {
      isMounted = false;
      unsubscribes.forEach((unsub) => {
        try {
          unsub();
        } catch {
          // ignore
        }
      });
    };
  }, []);

  const handleSyncAllToCloud = async () => {
    try {
      setIsSyncingToCloud(true);
      setCloudStatus('syncing');
      await Promise.all([
        students.length > 0 ? syncBatchStudentsToCloud(students) : Promise.resolve(),
        teachers.length > 0 ? syncBatchTeachersToCloud(teachers) : Promise.resolve(),
        schedules.length > 0 ? syncBatchSchedulesToCloud(schedules) : Promise.resolve(),
        syncBrandingToCloud(branding),
        ...reports.map((r) => syncReportToCloud(r)),
        ...achievements.map((a) => syncAchievementToCloud(a))
      ]);
      setCloudStatus('connected');
      showToast('Semua data sistem berjaya disimpan ke Google Sheet sekolah!', 'success');
    } catch (err) {
      console.error('Sync all error:', err);
      setCloudStatus('error');
      showToast('Gagal menyegerakkan data ke pangkalan data awan.', 'error');
    } finally {
      setIsSyncingToCloud(false);
    }
  };

  // Naik taraf ke Master Admin: kata laluan disemak oleh Apps Script (Script Property MASTER_PASSWORD).
  const handleElevateToMaster = async (passwordAttempt: string): Promise<boolean> => {
    try {
      const s = await loginStaff(passwordAttempt);
      setHasStaffSession(true);
      if (s.level === 'master_admin') {
        setAdminRole('master_admin');
        setIsAdmin(true);
        return true;
      }
      if (s.level === 'admin') {
        setAdminRole('admin');
        setIsAdmin(true);
      }
      return false;
    } catch {
      return false;
    }
  };

  const handleLogoutAdmin = () => {
    logoutStaff();
    setHasStaffSession(false);
    setIsAdmin(false);
    setAdminRole('none');
    if (currentTab === 'admin') setCurrentTab('dashboard');
    showToast('Sesi Pentadbir telah ditamatkan.');
  };

  // Toast System
  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now().toString() + Math.random().toString();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  // Beritahu pengguna bila Apps Script menolak sesuatu tulisan (cth. belum log masuk).
  const lastWriteErrorAt = React.useRef(0);
  useEffect(() => {
    return onWriteError((err) => {
      const now = Date.now();
      if (now - lastWriteErrorAt.current < 5000) return;
      lastWriteErrorAt.current = now;
      const msg = err.message || 'Ralat';
      showToast(`Perubahan tidak disimpan ke Google Sheet: ${msg}`, 'error');
      if (/log masuk/i.test(msg)) {
        setHasStaffSession(false);
        setIsAdminLoginModalOpen(true);
      }
    });
  }, []);

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const [pendingAdminAction, setPendingAdminAction] = useState<(() => void) | null>(null);

  // Guard for admin actions
  const requireAdmin = (callback: () => void) => {
    if (isAdmin) {
      callback();
    } else {
      setPendingAdminAction(() => callback);
      setIsAdminLoginModalOpen(true);
      showToast('Akses Admin diperlukan untuk membuat perubahan.', 'info');
    }
  };

  // Excel Bulk Import Handlers
  const handleImportTeachers = (newTeachers: Teacher[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setTeachers(newTeachers);
      syncBatchTeachersToCloud(newTeachers).catch(console.error);
      showToast(`Senarai guru digantikan dengan ${newTeachers.length} rekod daripada Excel!`, 'success');
    } else {
      setTeachers((prev) => {
        const combined = [...prev, ...newTeachers];
        syncBatchTeachersToCloud(combined).catch(console.error);
        return combined;
      });
      showToast(`${newTeachers.length} guru baharu berjaya ditambah daripada Excel!`, 'success');
    }
  };

  const handleImportStudents = (newStudents: Student[], mode: 'append' | 'replace') => {
    if (mode === 'replace') {
      setStudents(newStudents);
      syncBatchStudentsToCloud(newStudents).catch(console.error);
      showToast(`Senarai murid digantikan dengan ${newStudents.length} rekod daripada Excel!`, 'success');
    } else {
      setStudents((prev) => {
        const combined = [...prev, ...newStudents];
        syncBatchStudentsToCloud(combined).catch(console.error);
        return combined;
      });
      showToast(`${newStudents.length} murid baharu berjaya ditambah daripada Excel!`, 'success');
    }
  };

  // Student Handlers
  const handleSaveStudent = (data: Partial<Student>) => {
    if (data.id) {
      // Edit
      let updatedStudent: Student | null = null;
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id === data.id) {
            updatedStudent = { ...s, ...data } as Student;
            return updatedStudent;
          }
          return s;
        })
      );
      if (updatedStudent) syncStudentToCloud(updatedStudent).catch(console.error);
      showToast('Maklumat murid berjaya dikemaskini!');
    } else {
      // Create
      const newStudent: Student = {
        id: 'std-' + Date.now(),
        name: data.name || '',
        studentId: data.studentId || '',
        gender: data.gender,
        level: data.level || 'Rendah',
        class: data.class || '',
        uniform: data.uniform || '',
        uniformRole: data.uniformRole || 'Ahli Aktif',
        sports: data.sports || '',
        sportsRole: data.sportsRole || 'Ahli Aktif',
        club: data.club || '',
        clubRole: data.clubRole || 'Ahli Aktif',
        attendance: {},
        pajsk: { uniformScore: 85, sportsScore: 80, clubScore: 85, overallGrade: 'A' }
      };
      setStudents((prev) => [newStudent, ...prev]);
      syncStudentToCloud(newStudent).catch(console.error);
      showToast('Murid baharu berjaya didaftarkan!');
    }
  };

  const handleDeleteStudent = (id: string, name: string) => {
    requireAdmin(() => {
      setConfirmDialog({
        isOpen: true,
        title: 'Padam Rekod Murid',
        message: `Adakah anda pasti mahu memadam rekod murid "${name}" daripada pangkalan data Sekolah Tinta? Tindakan ini tidak boleh diundur.`,
        onConfirm: () => {
          setStudents((prev) => prev.filter((s) => s.id !== id));
          deleteStudentFromCloud(id).catch(console.error);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          showToast(`Rekod ${name} telah dipadam.`, 'error');
        }
      });
    });
  };

  // Teacher Handlers
  const handleSaveTeacher = (data: Partial<Teacher>) => {
    const isEdit = !!teacherToEdit;
    if (isEdit && teacherToEdit) {
      let updatedTeacher: Teacher | null = null;
      setTeachers((prev) =>
        prev.map((t) => {
          if (t.id === teacherToEdit.id) {
            const nextAssigned = [data.uniform, data.sports, data.club].filter(Boolean) as string[];
            updatedTeacher = { 
              ...t, 
              ...data, 
              id: (data.id && data.id.trim()) ? data.id.trim() : t.id,
              assignedUnits: nextAssigned.length > 0 ? nextAssigned : (t.assignedUnits || [])
            } as Teacher;
            return updatedTeacher;
          }
          return t;
        })
      );
      if (updatedTeacher) syncTeacherToCloud(updatedTeacher).catch(console.error);
      showToast('Maklumat guru penasihat berjaya dikemaskini!');
    } else {
      const generatedId = (data.id && data.id.trim()) 
        ? data.id.trim() 
        : `G${String(teachers.length + 1).padStart(2, '0')}`;
      
      const assigned = [data.uniform, data.sports, data.club].filter(Boolean) as string[];

      const newTeacher: Teacher = {
        id: generatedId,
        name: data.name || '',
        email: data.email,
        phone: data.phone,
        level: data.level || 'Semua',
        role: data.role || 'Guru Penasihat',
        uniform: data.uniform,
        sports: data.sports,
        club: data.club,
        assignedUnits: assigned
      };
      setTeachers((prev) => [...prev, newTeacher]);
      syncTeacherToCloud(newTeacher).catch(console.error);
      showToast(`Guru penasihat ${newTeacher.name} (ID: ${newTeacher.id}) berjaya didaftarkan!`);
    }
  };

  const handleDeleteTeacher = (id: string, name: string) => {
    requireAdmin(() => {
      setConfirmDialog({
        isOpen: true,
        title: 'Padam Guru Penasihat',
        message: `Padam maklumat "${name}" daripada senarai guru penasihat Sekolah Tinta?`,
        onConfirm: () => {
          setTeachers((prev) => prev.filter((t) => t.id !== id));
          deleteTeacherFromCloud(id).catch(console.error);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          showToast(`Maklumat guru telah dipadam.`, 'error');
        }
      });
    });
  };

  // Co-curricular Master Units Handler
  const handleSaveMasterUnits = (newUnits: CoCuMasterUnits) => {
    setMasterUnits(newUnits);
    localStorage.setItem('tinta_master_units_v2', JSON.stringify(newUnits));
    syncMasterUnitsToCloud(newUnits).catch((err) => {
      console.error('Error syncing master units:', err);
    });
    showToast('Senarai pilihan unit kokurikulum berjaya dikemaskini!', 'success');
  };

  // Schedule Handlers
  const handleSaveSchedule = (data: Partial<ScheduleItem>) => {
    if (data.id) {
      let updatedSchedule: ScheduleItem | null = null;
      setSchedules((prev) =>
        prev.map((sc) => {
          if (sc.id === data.id) {
            updatedSchedule = { ...sc, ...data } as ScheduleItem;
            return updatedSchedule;
          }
          return sc;
        })
      );
      if (updatedSchedule) syncScheduleToCloud(updatedSchedule).catch(console.error);
      showToast('Jadual perjumpaan takwim berjaya dikemaskini!');
    } else {
      const newSchedule: ScheduleItem = {
        id: 'sch-' + Date.now(),
        title: data.title || '',
        category: data.category || 'Unit Beruniform',
        target: data.target || 'ALL',
        date: data.date || new Date().toISOString().slice(0, 10),
        time: data.time || '1:30 PM - 3:30 PM',
        venue: data.venue || 'HALL',
        notes: data.notes,
        sessionNumber: data.sessionNumber || schedules.length + 1
      };
      setSchedules((prev) => [...prev, newSchedule]);
      syncScheduleToCloud(newSchedule).catch(console.error);
      showToast('Perjumpaan takwim baharu berjaya ditambah!');
    }
  };

  const handleDeleteSchedule = (id: string, title: string) => {
    requireAdmin(() => {
      setConfirmDialog({
        isOpen: true,
        title: 'Padam Sesi Perjumpaan',
        message: `Padam sesi takwim "${title}" daripada perancangan kokurikulum?`,
        onConfirm: () => {
          setSchedules((prev) => prev.filter((sc) => sc.id !== id));
          deleteScheduleFromCloud(id).catch(console.error);
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
          showToast('Sesi takwim telah dipadam.', 'error');
        }
      });
    });
  };

  // Attendance Handlers
  const handleUpdateAttendance = (
    studentId: string,
    scheduleId: string,
    status: AttendanceStatus,
    note?: string
  ) => {
    let targetStudent: Student | null = null;
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        const newAttendance = { ...(s.attendance || {}) };
        if (status) {
          newAttendance[scheduleId] = status;
        } else {
          delete newAttendance[scheduleId];
        }
        const newNotes = { ...(s.attendanceNotes || {}) };
        if (note && status === 'BERSEBAB') {
          newNotes[scheduleId] = note;
        } else {
          delete newNotes[scheduleId];
        }
        targetStudent = { ...s, attendance: newAttendance, attendanceNotes: newNotes };
        return targetStudent;
      })
    );
    if (targetStudent) {
      syncStudentToCloud(targetStudent).catch(console.error);
    }
  };

  const handleBatchUpdateAttendance = (scheduleId: string, status: AttendanceStatus) => {
    const updated = students.map((s) => ({
      ...s,
      attendance: { ...(s.attendance || {}), [scheduleId]: status }
    }));
    setStudents(updated);
    syncBatchStudentsToCloud(updated).catch(console.error);
    showToast(`Semua murid telah ditandakan sebagai ${status === 'HADIR' ? 'Hadir' : status}!`);
  };

  const handleClearAttendance = (scheduleId: string) => {
    const updated = students.map((s) => {
      const newAttendance = { ...(s.attendance || {}) };
      delete newAttendance[scheduleId];
      const newNotes = { ...(s.attendanceNotes || {}) };
      delete newNotes[scheduleId];
      return { ...s, attendance: newAttendance, attendanceNotes: newNotes };
    });
    setStudents(updated);
    syncBatchStudentsToCloud(updated).catch(console.error);
    showToast('Kehadiran sesi ini telah dikosongkan (set semula kepada belum ditanda).', 'info');
  };

  const handleSaveReport = (report: ActivityReport) => {
    setReports((prev) => [report, ...prev]);
    syncReportToCloud(report).catch(console.error);
    showToast('Laporan aktiviti mingguan berjaya didaftarkan!');
  };

  // Exports
  const handleExportJSON = () => {
    const backupData = {
      school: branding.schoolName,
      exportedAt: new Date().toISOString(),
      students,
      teachers,
      schedules,
      reports,
      achievements,
      venues: venueGuides
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Data_Kokurikulum_Sekolah_Tinta_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Sandaran JSON berjaya dimuat turun!');
  };

  const handleExportStudentsCSV = () => {
    let csv = '\uFEFFID,Nama Penuh,ID Murid,Peringkat,Kelas,Jantina,Unit Beruniform,Jawatan Uniform,Sukan & Permainan,Jawatan Sukan,Kelab & Persatuan,Jawatan Kelab,Gred PAJSK\n';
    students.forEach((s) => {
      csv += `"${s.id}","${s.name}","${s.studentId || ''}","${s.level}","${s.class}","${s.gender || ''}","${s.uniform || ''}","${s.uniformRole || ''}","${s.sports || ''}","${s.sportsRole || ''}","${s.club || ''}","${s.clubRole || ''}","${s.pajsk?.overallGrade || 'A'}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Senarai_Murid_Kokurikulum_Tinta_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Fail CSV Senarai Murid berjaya dieksport!');
  };

  const handleExportAttendanceCSV = () => {
    let csv = '\uFEFFNama Murid,Peringkat,Kelas';
    schedules.forEach((sc) => {
      csv += `,"${sc.date} (${sc.category})"`;
    });
    csv += '\n';

    students.forEach((s) => {
      csv += `"${s.name}","${s.level}","${s.class}"`;
      schedules.forEach((sc) => {
        const st = s.attendance?.[sc.id] || 'TIADA_REKOD';
        csv += `,"${st}"`;
      });
      csv += '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Matriks_Kehadiran_Kokurikulum_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Matriks kehadiran CSV berjaya dimuat turun!');
  };

  const handleImportJSON = (imported: any) => {
    requireAdmin(() => {
      if (Array.isArray(imported.students) && Array.isArray(imported.teachers)) {
        setStudents(imported.students);
        setTeachers(imported.teachers);
        if (Array.isArray(imported.schedules)) setSchedules(imported.schedules);
        if (Array.isArray(imported.reports)) setReports(imported.reports);
        if (Array.isArray(imported.achievements)) {
          setAchievements(imported.achievements);
          localStorage.setItem('tinta_achievements', JSON.stringify(imported.achievements));
        }
        syncBatchStudentsToCloud(imported.students).catch(console.error);
        syncBatchTeachersToCloud(imported.teachers).catch(console.error);
        if (imported.schedules) syncBatchSchedulesToCloud(imported.schedules).catch(console.error);
        showToast('Data kokurikulum berjaya dipulihkan dari fail JSON dan disegerakkan ke pangkalan data awan!');
      } else {
        showToast('Struktur fail JSON tidak sepadan.', 'error');
      }
    });
  };

  const handleUpdateBranding = (newBranding: SchoolBranding) => {
    setBranding(newBranding);
    syncBrandingToCloud(newBranding).catch(console.error);
  };

  const handleResetToSample = () => {
    if (adminRole !== 'master_admin') {
      showToast('Akses Ditolak: Hanya Master Admin dibenarkan membuat Tetapan Semula Data. Sila log masuk ke Master Admin.', 'error');
      setIsAdminLoginModalOpen(true);
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title: 'Kosongkan & Reset Data Sekolah Tinta (Master Admin)',
      message: 'PERHATIAN MASTER ADMIN: Adakah anda pasti mahu memadamkan semua data murid dan guru? Semua data cikgu dan murid akan dipadamkan dan menjadi kosong supaya anda boleh memuat naik fail Excel Sekolah Tinta yang sebenar.',
      onConfirm: () => {
        localStorage.setItem('tinta_students', JSON.stringify([]));
        localStorage.setItem('tinta_teachers', JSON.stringify([]));
        localStorage.setItem('tinta_schedules', JSON.stringify([]));
        localStorage.setItem('tinta_duty_living_skills', JSON.stringify([]));
        localStorage.setItem('tinta_reports', JSON.stringify([]));
        localStorage.setItem('tinta_achievements', JSON.stringify([]));
        localStorage.removeItem('tinta_teacher_notes');

        setStudents([]);
        setTeachers([]);
        setSchedules([]);
        setDutyLivingSkills([]);
        setReports([]);
        setAchievements([]);

        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
        showToast('Semua data cikgu, murid, jadual dan tugasan telah dipadamkan dan menjadi kosong oleh Master Admin. Sistem sedia untuk data sebenar!', 'success');
      }
    });
  };

  // Switch Academic Year
  const handleSelectYear = (targetYear: string) => {
    if (targetYear === academicYear) return;

    // Snapshot current year data
    localStorage.setItem(`tinta_${academicYear}_students`, JSON.stringify(students));
    localStorage.setItem(`tinta_${academicYear}_teachers`, JSON.stringify(teachers));
    localStorage.setItem(`tinta_${academicYear}_schedules`, JSON.stringify(schedules));
    localStorage.setItem(`tinta_${academicYear}_reports`, JSON.stringify(reports));
    localStorage.setItem(`tinta_${academicYear}_achievements`, JSON.stringify(achievements));

    // Load target year data
    const savedStudents = localStorage.getItem(`tinta_${targetYear}_students`);
    const savedTeachers = localStorage.getItem(`tinta_${targetYear}_teachers`);
    const savedSchedules = localStorage.getItem(`tinta_${targetYear}_schedules`);
    const savedReports = localStorage.getItem(`tinta_${targetYear}_reports`);
    const savedAchievements = localStorage.getItem(`tinta_${targetYear}_achievements`);

    setStudents(savedStudents ? JSON.parse(savedStudents) : []);
    setTeachers(savedTeachers ? JSON.parse(savedTeachers) : []);
    setSchedules(savedSchedules ? JSON.parse(savedSchedules) : initialSchedules);
    setReports(savedReports ? JSON.parse(savedReports) : []);
    setAchievements(savedAchievements ? JSON.parse(savedAchievements) : []);

    setAcademicYear(targetYear);
    showToast(`Beralih ke Sesi Persekolahan ${targetYear}. Rekod tahun lain kekal tersimpan dalam arkib sekolah.`, 'info');
  };

  // Add New Academic Year
  const handleAddNewYear = (newYear: string, carryOver: boolean) => {
    // 1. Snapshot current year
    localStorage.setItem(`tinta_${academicYear}_students`, JSON.stringify(students));
    localStorage.setItem(`tinta_${academicYear}_teachers`, JSON.stringify(teachers));
    localStorage.setItem(`tinta_${academicYear}_schedules`, JSON.stringify(schedules));
    localStorage.setItem(`tinta_${academicYear}_reports`, JSON.stringify(reports));
    localStorage.setItem(`tinta_${academicYear}_achievements`, JSON.stringify(achievements));

    // 2. Prepare new year data
    let newStudents: Student[] = [];
    let newTeachers: Teacher[] = [];
    if (carryOver) {
      newStudents = students.map((s) => ({
        ...s,
        attendance: {},
        attendanceNotes: {}
      }));
      newTeachers = [...teachers];
    }
    const newSchedules = initialSchedules;
    const newReports: ActivityReport[] = [];
    const newAchievements: StudentAchievementRecord[] = [];

    // 3. Save new year data
    localStorage.setItem(`tinta_${newYear}_students`, JSON.stringify(newStudents));
    localStorage.setItem(`tinta_${newYear}_teachers`, JSON.stringify(newTeachers));
    localStorage.setItem(`tinta_${newYear}_schedules`, JSON.stringify(newSchedules));
    localStorage.setItem(`tinta_${newYear}_reports`, JSON.stringify(newReports));
    localStorage.setItem(`tinta_${newYear}_achievements`, JSON.stringify(newAchievements));

    // 4. Update available years list
    const updatedYears = Array.from(new Set([...availableYears, newYear])).sort();
    setAvailableYears(updatedYears);
    localStorage.setItem('tinta_available_academic_years', JSON.stringify(updatedYears));

    // 5. Switch active year
    setStudents(newStudents);
    setTeachers(newTeachers);
    setSchedules(newSchedules);
    setReports(newReports);
    setAchievements(newAchievements);
    setAcademicYear(newYear);

    showToast(`Sesi Persekolahan ${newYear} berjaya dibuka! Rekod tahun ${academicYear} disimpan dengan selamat dalam arkib.`, 'success');
  };

  // Teacher login & logout handlers
  const handleTeacherLoginSuccess = (teacher: Teacher) => {
    setLoggedInTeacher(teacher);
    setIsAdmin(false);
    setAdminRole('none');
    setHasStaffSession(true);
    localStorage.setItem('tinta_logged_in_teacher', JSON.stringify(teacher));
    if (currentTab === 'admin') {
      setCurrentTab('attendance');
    }
    showToast(`Selamat datang Cikgu ${teacher.name}! Mod Guru Penasihat aktif untuk unit seliaan anda.`, 'success');
  };

  const handleTeacherLogout = () => {
    setLoggedInTeacher(null);
    localStorage.removeItem('tinta_logged_in_teacher');
    logoutStaff();
    setHasStaffSession(false);
    showToast('Sesi Guru telah dilog keluar.', 'info');
  };

  // Import Schedules from Admin
  const handleImportSchedules = (newSchedules: ScheduleItem[], replace: boolean) => {
    setSchedules((prev) => {
      const updated = replace ? newSchedules : [...prev, ...newSchedules];
      localStorage.setItem(`tinta_${academicYear}_schedules`, JSON.stringify(updated));
      localStorage.setItem('tinta_schedules', JSON.stringify(updated));
      return updated;
    });
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#F8FAFC] text-slate-800 font-sans">
      {/* 1. DESKTOP / TABLET SIDEBAR NAVIGATION (Rendered ONLY when width >= 768px) */}
      {!isMobile && (
        <Navigation 
          currentTab={currentTab} 
          onSelectTab={setCurrentTab} 
          isAdmin={isAdmin}
          onRequireAdmin={requireAdmin}
          branding={branding}
          isCollapsed={isSidebarCollapsed || isTablet}
          onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isMobileOpen={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* 2. TOP HEADER (Separate experiences for Mobile vs Desktop/Tablet) */}
        {isMobile ? (
          <MobileHeader
            levelFilter={levelFilter}
            setLevelFilter={setLevelFilter}
            isAdmin={isAdmin}
            adminRole={adminRole}
            branding={branding}
            onToggleAdminModal={() => setIsAdminLoginModalOpen(true)}
            onLogoutAdmin={handleLogoutAdmin}
            academicYear={academicYear}
            cloudStatus={cloudStatus}
            onOpenMoreMenu={() => setIsMobileMoreOpen(true)}
            loggedInTeacher={loggedInTeacher}
            onLogoutTeacher={handleTeacherLogout}
          />
        ) : (
          <Header
            levelFilter={levelFilter}
            setLevelFilter={setLevelFilter}
            isAdmin={isAdmin}
            adminRole={adminRole}
            branding={branding}
            onToggleAdminModal={() => setIsAdminLoginModalOpen(true)}
            onLogoutAdmin={handleLogoutAdmin}
            currentTab={currentTab}
            onSelectTab={setCurrentTab}
            academicYear={academicYear}
            availableYears={availableYears}
            onSelectYear={handleSelectYear}
            onOpenNewYearModal={() => setCurrentTab('admin')}
            cloudStatus={cloudStatus}
            onOpenSyncSettings={() => setCurrentTab('settings')}
            onToggleMobileSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            loggedInTeacher={loggedInTeacher}
            onLogoutTeacher={handleTeacherLogout}
          />
        )}

        {/* 3. MAIN WORKSPACE CONTENT */}
        <main className={`flex-grow w-full ${isMobile ? 'px-3.5 pt-3.5 pb-24' : 'max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-6'}`}>
          {currentTab === 'dashboard' && (
            isMobile ? (
              <MobileDashboardView
                students={students}
                teachers={teachers}
                schedules={schedules}
                reports={reports}
                achievements={achievements}
                levelFilter={levelFilter}
                onNavigateTab={setCurrentTab}
                onDirectAttendance={handleDirectAttendance}
                branding={branding}
                academicYear={academicYear}
              />
            ) : (
              <DashboardView
                students={students}
                teachers={teachers}
                schedules={schedules}
                reports={reports}
                achievements={achievements}
                levelFilter={levelFilter}
                onNavigateTab={setCurrentTab}
                onDirectAttendance={handleDirectAttendance}
                onOpenAddSchedule={() => {
                  setScheduleToEdit(null);
                  setIsScheduleModalOpen(true);
                }}
                branding={branding}
                academicYear={academicYear}
                isAdmin={isAdmin}
                loggedInTeacher={loggedInTeacher}
              />
            )
          )}

          {currentTab === 'students' && (
            <StudentsView
              students={students}
              levelFilter={levelFilter}
              onExportCSV={handleExportStudentsCSV}
              onNavigateToAdmin={() => setCurrentTab('admin')}
              onNavigateToCommittee={() => setCurrentTab('committee')}
              loggedInTeacher={loggedInTeacher}
            />
          )}

          {currentTab === 'teachers' && (
            <TeachersView
              teachers={teachers}
              levelFilter={levelFilter}
              onNavigateToAdmin={() => setCurrentTab('admin')}
              onOpenAddTeacher={() => {
                setTeacherToEdit(null);
                setIsTeacherModalOpen(true);
              }}
              onOpenManageUnits={() => setIsManageUnitsModalOpen(true)}
              isAdmin={isAdmin}
            />
          )}

          {currentTab === 'schedule' && (
            <ScheduleView
              schedules={schedules}
              levelFilter={levelFilter}
              onOpenVenueGuide={() => setIsVenueModalOpen(true)}
              onOpenAddSchedule={() => {
                setScheduleToEdit(null);
                setIsScheduleModalOpen(true);
              }}
              onOpenEditSchedule={(schedule) => {
                setScheduleToEdit(schedule);
                setIsScheduleModalOpen(true);
              }}
              onDeleteSchedule={handleDeleteSchedule}
              adminRole={adminRole}
              onRequireAdmin={requireAdmin}
              students={students}
              teachers={teachers}
            />
          )}

          {currentTab === 'duty_living_skills' && (
            <DutyLivingSkillsView
              sessions={dutyLivingSkills}
              onUpdateSessions={handleUpdateDutyLivingSkills}
              googleSheetUrl={googleSheetsConfig.dutyLivingSkillUrl}
              onSyncGoogleSheets={() => handleSyncAllGoogleSheets(false)}
              isSyncing={isSyncingSheets}
              isAdmin={isAdmin}
              branding={branding}
              onShowToast={showToast}
              lastSyncedAt={googleSheetsConfig.lastSyncedAt}
              autoSyncEvery24Hours={googleSheetsConfig.autoSyncEvery24Hours !== false}
            />
          )}

          {currentTab === 'attendance' && (
            <AttendanceView
              students={students}
              schedules={schedules}
              reports={reports}
              levelFilter={levelFilter}
              onUpdateAttendance={handleUpdateAttendance}
              onBatchUpdateAttendance={handleBatchUpdateAttendance}
              onClearAttendance={handleClearAttendance}
              onOpenReportModal={(schedId) => {
                setReportScheduleId(schedId);
                setIsReportModalOpen(true);
              }}
              onSaveAttendanceFeedback={() => showToast('Rekod kehadiran sesi berjaya disimpan!')}
              initialScheduleId={attendanceTarget.scheduleId}
              initialUnitFilter={attendanceTarget.unitFilter}
              loggedInTeacher={loggedInTeacher}
            />
          )}

        {currentTab === 'pajsk' && (
          <PajskCalculatorView 
            students={students} 
            adminRole={adminRole}
            achievements={achievements}
            onNavigateToAchievements={() => setCurrentTab('achievements')}
          />
        )}

        {currentTab === 'achievements' && (
          <AchievementsView
            students={students}
            achievements={achievements}
            levelFilter={levelFilter}
            onSaveAchievements={handleSaveAchievements}
            onShowToast={showToast}
            schoolName={branding.schoolName}
            badgeText={branding.badgeText}
            adminRole={adminRole}
            onRequireAdmin={requireAdmin}
          />
        )}

        {currentTab === 'committee' && (
          <CommitteeView
            students={students}
            teachers={teachers}
            levelFilter={levelFilter}
            onUpdateStudents={(updated) => {
              setStudents(updated);
              syncBatchStudentsToCloud(updated).catch(console.error);
            }}
            onShowToast={showToast}
            academicYear={academicYear}
            schoolName={branding.schoolName}
            badgeText={branding.badgeText}
          />
        )}

        {currentTab === 'admin' && (
          <AdminDashboardView
            students={students}
            teachers={teachers}
            schedules={schedules}
            levelFilter={levelFilter}
            setLevelFilter={setLevelFilter}
            onOpenAddTeacher={() => {
              setTeacherToEdit(null);
              setIsTeacherModalOpen(true);
            }}
            onEditTeacher={(t) => {
              setTeacherToEdit(t);
              setIsTeacherModalOpen(true);
            }}
            onDeleteTeacher={handleDeleteTeacher}
            onImportTeachers={handleImportTeachers}
            onOpenManageUnits={() => setIsManageUnitsModalOpen(true)}
            onOpenAddStudent={() => {
              setStudentToEdit(null);
              setIsStudentModalOpen(true);
            }}
            onEditStudent={(s) => {
              setStudentToEdit(s);
              setIsStudentModalOpen(true);
            }}
            onDeleteStudent={handleDeleteStudent}
            onImportStudents={handleImportStudents}
            onExportStudentsCSV={handleExportStudentsCSV}
            onOpenAddSchedule={() => {
              setScheduleToEdit(null);
              setIsScheduleModalOpen(true);
            }}
            onEditSchedule={(sc) => {
              setScheduleToEdit(sc);
              setIsScheduleModalOpen(true);
            }}
            onDeleteSchedule={handleDeleteSchedule}
            onImportSchedules={handleImportSchedules}
            academicYear={academicYear}
            availableYears={availableYears}
            onSelectYear={handleSelectYear}
            onAddNewYear={handleAddNewYear}
            onExportJSON={handleExportJSON}
            onExportAttendanceCSV={handleExportAttendanceCSV}
            onImportJSON={handleImportJSON}
            onResetToSample={handleResetToSample}
            onExitAdminView={() => setCurrentTab('dashboard')}
            onShowToast={showToast}
            adminRole={adminRole}
            branding={branding}
            onUpdateBranding={handleUpdateBranding}
            onElevateToMaster={handleElevateToMaster}
            googleSheetsConfig={googleSheetsConfig}
            onUpdateGoogleSheetsConfig={handleUpdateGoogleSheetsConfig}
            onSyncAllGoogleSheets={handleSyncAllGoogleSheets}
            isSyncingSheets={isSyncingSheets}
          />
        )}

        {currentTab === 'settings' && (
          <SettingsDataView
            onExportJSON={handleExportJSON}
            onExportStudentsCSV={handleExportStudentsCSV}
            onExportAttendanceCSV={handleExportAttendanceCSV}
            onImportJSON={handleImportJSON}
            onResetToSample={handleResetToSample}
            totalStudents={students.length}
            totalTeachers={teachers.length}
            totalSchedules={schedules.length}
            totalReports={reports.length}
            adminRole={adminRole}
            onNavigateToMaster={() => {
              setCurrentTab('admin');
            }}
            cloudStatus={cloudStatus}
            onSyncAllToCloud={handleSyncAllToCloud}
            isSyncingToCloud={isSyncingToCloud}
          />
        )}
      </main>

      {/* Footer - Bento Grid Style (Desktop / Tablet only) */}
      {!isMobile && (
        <footer className="bg-white border-t border-slate-200 py-3.5 text-xs text-slate-500 no-print mt-auto shadow-2xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center space-x-2">
              <div className="w-5 h-5 bg-indigo-600 rounded-md flex items-center justify-center text-white font-black text-[10px]">
                K
              </div>
              <span className="font-semibold text-slate-700">
                Sekolah Tinta Glenmarie &copy; 2026 Hak Cipta Terpelihara
              </span>
            </div>
            <div className="flex items-center gap-4 text-slate-400">
              <span>Sesi Akademik 2026</span>
              <span>•</span>
              <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Standard PAJSK KPM
              </span>
            </div>
          </div>
        </footer>
      )}
      </div>

      {/* 4. MOBILE BOTTOM NAVIGATION (Rendered ONLY on mobile < 768px) */}
      {isMobile && (
        <MobileBottomNav
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          onOpenMoreMenu={() => setIsMobileMoreOpen(true)}
        />
      )}

      {/* 5. MOBILE MORE DRAWER */}
      {isMobile && (
        <MobileMoreDrawer
          isOpen={isMobileMoreOpen}
          onClose={() => setIsMobileMoreOpen(false)}
          currentTab={currentTab}
          onSelectTab={setCurrentTab}
          isAdmin={isAdmin}
          onRequireAdmin={requireAdmin}
          branding={branding}
        />
      )}

      {/* Modals */}
      <StudentModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
        onSave={handleSaveStudent}
        studentToEdit={studentToEdit}
        masterUnits={masterUnits}
      />

      <TeacherModal
        isOpen={isTeacherModalOpen}
        onClose={() => setIsTeacherModalOpen(false)}
        onSave={handleSaveTeacher}
        teacherToEdit={teacherToEdit}
        masterUnits={masterUnits}
        isAdmin={isAdmin}
        adminRole={adminRole}
        onOpenManageUnits={() => setIsManageUnitsModalOpen(true)}
      />

      <ManageMasterUnitsModal
        isOpen={isManageUnitsModalOpen}
        onClose={() => setIsManageUnitsModalOpen(false)}
        masterUnits={masterUnits}
        onSaveMasterUnits={handleSaveMasterUnits}
        isAdmin={isAdmin}
        adminRole={adminRole}
        onRequestAdminLogin={() => setIsAdminLoginModalOpen(true)}
      />

      <ScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSave={handleSaveSchedule}
        scheduleToEdit={scheduleToEdit}
      />

      <ReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        onSave={handleSaveReport}
        defaultScheduleId={reportScheduleId}
      />

      <VenueModal
        isOpen={isVenueModalOpen}
        onClose={() => setIsVenueModalOpen(false)}
        venues={venueGuides}
      />

      <AdminLoginModal
        isOpen={isAdminLoginModalOpen}
        onClose={() => setIsAdminLoginModalOpen(false)}
        teachers={teachers}
        hasStaffSession={hasStaffSession}
        onLoginStaff={async (password) => {
          const s = await loginStaff(password);
          setHasStaffSession(true);
          return s.level;
        }}
        onSuccessTeacherLogin={(teacher) => {
          handleTeacherLoginSuccess(teacher);
        }}
        onSuccessAdminLogin={(role) => {
          setLoggedInTeacher(null);
          localStorage.removeItem('tinta_logged_in_teacher');
          setIsAdmin(true);
          setAdminRole(role);
          if (role === 'master_admin') {
            showToast('Kata laluan disahkan: Hak pentadbiran tertinggi diaktifkan.', 'success');
          } else {
            showToast('Log masuk ADMIN berjaya! Membuka Dashboard Admin.', 'success');
          }
          if (pendingAdminAction) {
            pendingAdminAction();
            setPendingAdminAction(null);
          } else {
            setCurrentTab('admin');
          }
        }}
        onErrorLogin={(msg) => showToast(msg, 'error')}
      />

      {/* Custom Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
      />

      {/* Notifications Toast */}
      <Toast toasts={toasts} onDismiss={handleDismissToast} />
    </div>
  );
}
