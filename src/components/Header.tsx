import React, { useState, useMemo } from 'react';
import { 
  SchoolLevel, 
  AdminRole, 
  SchoolBranding, 
  CloudSyncStatus, 
  TabType, 
  Teacher,
  SystemNotification 
} from '../types';
import { 
  Printer, 
  Lock, 
  Unlock, 
  ChevronDown, 
  LayoutDashboard, 
  Settings, 
  Crown, 
  Cloud, 
  RefreshCw, 
  CloudOff, 
  Shield,
  Menu,
  Home,
  ChevronRight,
  Search,
  Bell,
  CheckCircle2,
  Calendar,
  UserCheck,
  User,
  Megaphone,
  Check,
  Trash2
} from 'lucide-react';

interface HeaderProps {
  levelFilter: SchoolLevel;
  setLevelFilter: (level: SchoolLevel) => void;
  isAdmin: boolean;
  adminRole?: AdminRole;
  branding: SchoolBranding;
  onToggleAdminModal: () => void;
  onLogoutAdmin: () => void;
  currentTab?: TabType;
  onSelectTab?: (tab: TabType) => void;
  academicYear?: string;
  availableYears?: string[];
  onSelectYear?: (year: string) => void;
  onOpenNewYearModal?: () => void;
  cloudStatus?: CloudSyncStatus;
  onOpenSyncSettings?: () => void;
  onToggleMobileSidebar?: () => void;
  loggedInTeacher?: Teacher | null;
  onLogoutTeacher?: () => void;
  notifications?: SystemNotification[];
  onMarkAllNotificationsRead?: () => void;
  onClearNotifications?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  levelFilter,
  setLevelFilter,
  isAdmin,
  adminRole = 'none',
  branding,
  onToggleAdminModal,
  onLogoutAdmin,
  currentTab = 'dashboard',
  onSelectTab,
  academicYear = '2026',
  availableYears,
  onSelectYear,
  onOpenNewYearModal,
  cloudStatus = 'connected',
  onOpenSyncSettings,
  onToggleMobileSidebar,
  loggedInTeacher = null,
  onLogoutTeacher,
  notifications = [],
  onMarkAllNotificationsRead,
  onClearNotifications
}) => {
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  // Unread notifications count
  const unreadCount = useMemo(() => {
    return notifications.filter(n => !n.isRead).length;
  }, [notifications]);

  // Handle open notifications: automatically clear the red badge number!
  const handleToggleNotifications = () => {
    const willOpen = !isNotificationOpen;
    setIsNotificationOpen(willOpen);
    if (willOpen && unreadCount > 0 && onMarkAllNotificationsRead) {
      onMarkAllNotificationsRead();
    }
  };

  return (
    <header className="bg-white/95 backdrop-blur-xs border-b border-slate-200/80 sticky top-0 z-20 no-print">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-3 sm:gap-4">
          
          {/* Left: Hamburger & Search Input (Matching Reference Image) */}
          <div className="flex items-center space-x-3 min-w-0 flex-1">
            {/* Hamburger button */}
            <button
              onClick={onToggleMobileSidebar}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80 transition cursor-pointer"
              title="Buka / Tutup Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search Bar (Matching Reference Image) */}
            <div className="relative max-w-md w-full hidden sm:block">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="text"
                placeholder="Cari aktiviti, unit, guru atau laporan..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-xs rounded-2xl border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 font-medium transition shadow-2xs"
              />
            </div>
          </div>

          {/* Right: Controls, Sesi Pill, Cloud Status, Bell, User Profile (Exact Reference Image Style) */}
          <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
            
            {/* 1. Academic Year Dropdown Pill */}
            {academicYear && onSelectYear && (
              <div className="relative">
                <div className="flex items-center bg-white hover:bg-slate-50 border border-slate-200/90 rounded-2xl px-3 py-1.5 sm:py-2 text-xs font-black text-slate-800 shadow-2xs transition">
                  <Calendar className="w-3.5 h-3.5 text-blue-600 mr-1.5 shrink-0" />
                  <select
                    id="global-academic-year-selector"
                    value={academicYear}
                    onChange={(e) => {
                      if (e.target.value === '__NEW_YEAR__') {
                        if (onOpenNewYearModal) onOpenNewYearModal();
                      } else {
                        onSelectYear(e.target.value);
                      }
                    }}
                    className="bg-transparent focus:outline-none cursor-pointer pr-4 appearance-none font-bold text-slate-800"
                    title="Pilih Sesi Tahun Persekolahan"
                  >
                    {availableYears?.map((yr) => (
                      <option key={yr} value={yr}>
                        Sesi {yr}
                      </option>
                    ))}
                    {isAdmin && onOpenNewYearModal && (
                      <option value="__NEW_YEAR__" className="text-blue-600 font-bold">
                        + Tambah Tahun...
                      </option>
                    )}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none -ml-3" />
                </div>
              </div>
            )}

            {/* 2. Cloud Sync Status Pill (Matching Reference Image) */}
            <button
              id="header-cloud-sync-status-btn"
              onClick={onOpenSyncSettings}
              className={`hidden md:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer shadow-2xs ${
                cloudStatus === 'connected'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100/70'
                  : cloudStatus === 'syncing'
                  ? 'bg-sky-50 text-sky-800 border-sky-300 hover:bg-sky-100/70'
                  : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100/70'
              }`}
              title="Status Pangkalan Data Awan Google Firebase"
            >
              {cloudStatus === 'connected' && (
                <>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span>Awan Aktif</span>
                </>
              )}
              {cloudStatus === 'syncing' && (
                <>
                  <RefreshCw className="w-3 h-3 text-sky-600 animate-spin" />
                  <span>Menyegerak...</span>
                </>
              )}
              {(cloudStatus === 'offline' || cloudStatus === 'error') && (
                <>
                  <CloudOff className="w-3 h-3 text-amber-600" />
                  <span>Luar Talian</span>
                </>
              )}
            </button>

            {/* 3. Notification Bell with Dynamic Unread Badge */}
            <div className="relative">
              <button
                onClick={handleToggleNotifications}
                className="relative p-2 rounded-2xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/80 transition cursor-pointer"
                title="Pemberitahuan Sistem"
              >
                <Bell className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-rose-500 text-white rounded-full text-[10px] font-black flex items-center justify-center shadow-2xs ring-2 ring-white animate-in zoom-in-50">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown Popover */}
              {isNotificationOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 p-3.5 space-y-2.5 z-50 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-blue-600" />
                      <span className="font-extrabold text-xs text-slate-900">Pemberitahuan Sistem</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {unreadCount > 0 ? (
                        <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          {unreadCount} Baharu
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          ✓ Telah Dibaca
                        </span>
                      )}
                      {notifications.length > 0 && onClearNotifications && (
                        <button
                          onClick={onClearNotifications}
                          className="text-[10px] font-bold text-slate-400 hover:text-rose-600 transition"
                          title="Kosongkan semua pemberitahuan"
                        >
                          Kosongkan
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2 max-h-80 overflow-y-auto pr-1 text-xs">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 italic space-y-1">
                        <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto opacity-70" />
                        <p>Tiada pemberitahuan baru.</p>
                      </div>
                    ) : (
                      notifications.map((notif) => {
                        const isAdminMsg = notif.category === 'admin_announcement';
                        return (
                          <div 
                            key={notif.id}
                            className={`p-3 rounded-xl space-y-1 transition ${
                              isAdminMsg
                                ? 'bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 shadow-2xs'
                                : notif.category === 'sync'
                                ? 'bg-emerald-50/70 border border-emerald-200'
                                : 'bg-slate-50 border border-slate-200'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5 font-black text-xs text-slate-900">
                                {isAdminMsg ? (
                                  <Megaphone className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                                ) : notif.category === 'sync' ? (
                                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                                ) : (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                                )}
                                <span>{notif.title}</span>
                              </div>
                              {isAdminMsg && (
                                <span className="bg-amber-400 text-slate-950 font-black text-[9px] px-1.5 py-0.2 rounded-md uppercase shrink-0">
                                  Pentadbir
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-700 leading-relaxed pl-5 whitespace-pre-line">
                              {notif.message}
                            </p>
                            <div className="text-[10px] text-slate-400 font-mono pl-5 pt-0.5">
                              {notif.timestamp}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 4. User Profile Badge (Supporting Teacher ID, ADMIN, and Master Admin) */}
            <div className="relative">
              <button
                onClick={() => {
                  if (isAdmin || loggedInTeacher) {
                    setIsProfileMenuOpen(!isProfileMenuOpen);
                  } else {
                    onToggleAdminModal();
                  }
                }}
                className="flex items-center space-x-2.5 p-1 sm:px-2.5 sm:py-1 rounded-2xl hover:bg-slate-100 border border-transparent hover:border-slate-200/80 transition cursor-pointer"
              >
                {/* Circular Avatar */}
                <div className={`w-8 h-8 rounded-full text-white flex items-center justify-center font-black text-xs shadow-xs shrink-0 ${
                  isAdmin 
                    ? (adminRole === 'master_admin' ? 'bg-amber-500 text-slate-950 font-black' : 'bg-indigo-600')
                    : loggedInTeacher 
                    ? 'bg-blue-600'
                    : 'bg-slate-700'
                }`}>
                  {isAdmin 
                    ? (adminRole === 'master_admin' ? 'SA' : 'AD')
                    : loggedInTeacher 
                    ? (loggedInTeacher.name.substring(0, 2).toUpperCase())
                    : <User className="w-4 h-4" />
                  }
                </div>

                <div className="hidden sm:flex flex-col text-left leading-tight max-w-[140px]">
                  <span className="text-xs font-black text-slate-900 truncate">
                    {isAdmin 
                      ? (adminRole === 'master_admin' ? 'ADMIN UTAMA' : 'ADMIN')
                      : loggedInTeacher 
                      ? `Cikgu ${loggedInTeacher.name}`
                      : 'Log Masuk'
                    }
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 truncate">
                    {isAdmin
                      ? (adminRole === 'master_admin' ? 'Master Admin' : 'HOD / Pentadbir')
                      : loggedInTeacher
                      ? (loggedInTeacher.teacherId ? `ID: ${loggedInTeacher.teacherId}` : 'Guru Penasihat')
                      : 'ID Guru / Admin'
                    }
                  </span>
                </div>

                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {/* Profile / Admin / Teacher Menu Popover */}
              {isProfileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 space-y-1 z-50 animate-in fade-in duration-150">
                  {/* Teacher View Dropdown */}
                  {loggedInTeacher && (
                    <>
                      <div className="px-3 py-2 border-b border-slate-100 text-xs">
                        <div className="font-black text-slate-900 truncate">Cikgu {loggedInTeacher.name}</div>
                        <div className="text-[10px] text-blue-600 font-bold truncate">
                          ID: {loggedInTeacher.teacherId || '-'} • Guru Penasihat
                        </div>
                        {(loggedInTeacher.uniform || loggedInTeacher.sports || loggedInTeacher.club) && (
                          <div className="text-[10px] text-slate-500 mt-1 line-clamp-2">
                            Unit: {[loggedInTeacher.uniform, loggedInTeacher.sports, loggedInTeacher.club].filter(Boolean).join(', ')}
                          </div>
                        )}
                      </div>

                      {onSelectTab && (
                        <>
                          <button
                            onClick={() => {
                              onSelectTab('attendance');
                              setIsProfileMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer flex items-center gap-2"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                            <span>Kehadiran Unit Saya</span>
                          </button>
                          <button
                            onClick={() => {
                              onSelectTab('students');
                              setIsProfileMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer flex items-center gap-2"
                          >
                            <LayoutDashboard className="w-3.5 h-3.5 text-indigo-600" />
                            <span>Senarai Murid Unit Saya</span>
                          </button>
                        </>
                      )}

                      <button
                        onClick={() => {
                          if (onLogoutTeacher) onLogoutTeacher();
                          setIsProfileMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer flex items-center gap-2 border-t border-slate-100"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Log Keluar Guru</span>
                      </button>
                    </>
                  )}

                  {/* Admin Dropdown */}
                  {isAdmin && (
                    <>
                      <div className="px-3 py-2 border-b border-slate-100 text-xs">
                        <div className="font-black text-slate-900">
                          {adminRole === 'master_admin' ? 'ADMIN UTAMA' : 'ADMIN (HOD)'}
                        </div>
                        <div className="text-[10px] text-slate-500">{branding.schoolName || 'Sekolah Tinta'}</div>
                      </div>
                      {onSelectTab && (
                        <button
                          onClick={() => {
                            onSelectTab('admin');
                            setIsProfileMenuOpen(false);
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer flex items-center gap-2"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5 text-blue-600" />
                          <span>Dashboard Admin</span>
                        </button>
                      )}
                      <button
                        onClick={() => {
                          onLogoutAdmin();
                          setIsProfileMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 cursor-pointer flex items-center gap-2"
                      >
                        <Unlock className="w-3.5 h-3.5" />
                        <span>Log Keluar Admin</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* School Level Filter (Desktop compact) */}
            <div className="relative hidden xl:block">
              <select
                id="global-level-selector"
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as SchoolLevel)}
                className="bg-slate-50 hover:bg-slate-100 text-xs text-slate-700 border border-slate-200 rounded-xl px-2.5 py-2 pr-7 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer font-bold shadow-2xs transition appearance-none"
              >
                <option value="ALL">🏫 Semua Peringkat</option>
                <option value="Rendah">🎒 Sekolah Rendah</option>
                <option value="Menengah">🏢 Sekolah Menengah</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

          </div>
        </div>
      </div>

      {/* Admin Notice Ribbon */}
      {isAdmin && (
        <div className="bg-[#FACC15] text-slate-950 font-bold text-xs py-1 px-4 text-center border-t border-yellow-400 no-print flex flex-wrap items-center justify-center gap-2">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-slate-950 shrink-0" />
            <span>MOD PENTADBIR DIAKTIFKAN: Anda mempunyai akses mengemaskini data sistem.</span>
          </div>
          {onSelectTab && currentTab !== 'admin' && (
            <button
              onClick={() => onSelectTab('admin')}
              className="bg-slate-950 hover:bg-slate-900 text-yellow-300 px-2.5 py-0.5 rounded-lg text-[11px] font-black cursor-pointer transition shadow-2xs"
            >
              Buka Dashboard Admin →
            </button>
          )}
        </div>
      )}
    </header>
  );
};
