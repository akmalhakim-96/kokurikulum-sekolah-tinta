import React, { useState, useMemo } from 'react';
import { SchoolLevel, AdminRole, SchoolBranding, CloudSyncStatus, Teacher, SystemNotification } from '../../types';
import { 
  Menu, 
  Calendar, 
  Cloud, 
  RefreshCw, 
  CloudOff, 
  Shield, 
  ChevronDown, 
  User, 
  SlidersHorizontal, 
  Bell,
  UserCheck,
  CheckCircle2,
  Megaphone
} from 'lucide-react';

interface MobileHeaderProps {
  levelFilter: SchoolLevel;
  setLevelFilter: (level: SchoolLevel) => void;
  isAdmin: boolean;
  adminRole?: AdminRole;
  branding: SchoolBranding;
  onToggleAdminModal: () => void;
  onLogoutAdmin: () => void;
  academicYear?: string;
  cloudStatus?: CloudSyncStatus;
  onOpenMoreMenu: () => void;
  loggedInTeacher?: Teacher | null;
  onLogoutTeacher?: () => void;
  notifications?: SystemNotification[];
  onMarkAllNotificationsRead?: () => void;
  onClearNotifications?: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  levelFilter,
  setLevelFilter,
  isAdmin,
  adminRole = 'none',
  branding,
  onToggleAdminModal,
  onLogoutAdmin,
  academicYear = '2026',
  cloudStatus = 'connected',
  onOpenMoreMenu,
  loggedInTeacher = null,
  onLogoutTeacher,
  notifications = [],
  onMarkAllNotificationsRead,
  onClearNotifications
}) => {
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);

  const unreadCount = useMemo(() => {
    return notifications.filter(n => !n.isRead).length;
  }, [notifications]);

  const handleToggleNotifications = () => {
    const willOpen = !isNotificationOpen;
    setIsNotificationOpen(willOpen);
    if (willOpen && unreadCount > 0 && onMarkAllNotificationsRead) {
      onMarkAllNotificationsRead();
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90 no-print">
      <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
        
        {/* Left: School Emblem + Name */}
        <div className="flex items-center space-x-2.5 min-w-0 flex-1">
          {branding?.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt="Logo"
              className="w-8 h-8 rounded-full object-contain p-0.5 bg-white border border-slate-200 shadow-2xs shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-xl bg-[#0B1528] text-white flex items-center justify-center font-serif italic font-extrabold text-[12px] shadow-2xs shrink-0">
              tinta
            </div>
          )}

          <div className="min-w-0">
            <h1 className="text-xs font-black text-slate-900 tracking-tight leading-tight truncate uppercase">
              {branding?.schoolName || 'Sekolah Tinta'}
            </h1>
            <div className="flex items-center gap-1 text-[10px] text-slate-500 font-bold truncate">
              {loggedInTeacher ? (
                <span className="text-blue-600 font-extrabold truncate">Cikgu {loggedInTeacher.name}</span>
              ) : (
                <>
                  <span>Sesi {academicYear}</span>
                  <span>•</span>
                  <span className="text-blue-600 font-extrabold">{branding?.badgeText || 'KOKO'}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Right: Quick Level Pill + Cloud Dot + User Profile + Menu */}
        <div className="flex items-center space-x-1.5 shrink-0">
          
          {/* Level Switcher Touch Chip */}
          <div className="relative">
            <button
              onClick={() => setShowLevelPicker(!showLevelPicker)}
              className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-bold text-[11px] px-2.5 py-1.5 rounded-xl transition cursor-pointer"
            >
              <span>{levelFilter === 'ALL' ? 'Semua' : levelFilter === 'Rendah' ? 'SR' : 'SM'}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showLevelPicker && (
              <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-50 space-y-0.5 animate-in fade-in duration-150">
                {[
                  { id: 'ALL', label: 'Semua Peringkat' },
                  { id: 'Rendah', label: 'Sekolah Rendah (SR)' },
                  { id: 'Menengah', label: 'Sekolah Menengah (SM)' }
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setLevelFilter(item.id as SchoolLevel);
                      setShowLevelPicker(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      levelFilter === item.id
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Cloud Indicator Dot */}
          <div 
            className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0" 
            title="Awan Firebase Aktif"
          >
            {cloudStatus === 'connected' ? (
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            ) : cloudStatus === 'syncing' ? (
              <RefreshCw className="w-3 h-3 animate-spin text-sky-600" />
            ) : (
              <CloudOff className="w-3 h-3 text-amber-500" />
            )}
          </div>

          {/* Notification Bell with Badge */}
          <div className="relative">
            <button
              onClick={handleToggleNotifications}
              className="relative p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              title="Pemberitahuan Sistem"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-rose-500 text-white rounded-full text-[9px] font-black flex items-center justify-center ring-2 ring-white">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotificationOpen && (
              <div className="fixed inset-x-3 top-14 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3.5 space-y-2.5 z-50 animate-in fade-in duration-150">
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
                        ✓ Dibaca
                      </span>
                    )}
                    {notifications.length > 0 && onClearNotifications && (
                      <button
                        onClick={onClearNotifications}
                        className="text-[10px] font-bold text-slate-400 hover:text-rose-600 transition"
                      >
                        Kosongkan
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
                  {notifications.length === 0 ? (
                    <div className="p-4 text-center text-slate-400 italic space-y-1">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto opacity-70" />
                      <p className="text-[11px]">Tiada pemberitahuan baru.</p>
                    </div>
                  ) : (
                    notifications.map((notif) => {
                      const isAdminMsg = notif.category === 'admin_announcement';
                      return (
                        <div 
                          key={notif.id}
                          className={`p-2.5 rounded-xl space-y-1 ${
                            isAdminMsg
                              ? 'bg-amber-50 border border-amber-300'
                              : 'bg-slate-50 border border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-bold text-xs text-slate-900 flex items-center gap-1">
                              {isAdminMsg ? <Megaphone className="w-3 h-3 text-amber-600 shrink-0" /> : <Bell className="w-3 h-3 text-blue-600 shrink-0" />}
                              {notif.title}
                            </span>
                            {isAdminMsg && (
                              <span className="bg-amber-400 text-slate-950 font-black text-[9px] px-1.5 py-0.2 rounded uppercase">
                                Pentadbir
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-700 leading-snug whitespace-pre-line">
                            {notif.message}
                          </p>
                          <div className="text-[9px] text-slate-400 font-mono">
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

          {/* Admin / Teacher / Profile Icon */}
          <button
            onClick={onToggleAdminModal}
            className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black transition active:scale-95 cursor-pointer shadow-2xs ${
              isAdmin
                ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-300'
                : loggedInTeacher
                ? 'bg-indigo-600 text-white ring-2 ring-indigo-300'
                : 'bg-blue-600 text-white'
            }`}
            title={
              isAdmin 
                ? (adminRole === 'master_admin' ? 'ADMIN UTAMA' : 'ADMIN') 
                : loggedInTeacher 
                ? `Cikgu ${loggedInTeacher.name}` 
                : 'Log Masuk Guru / Admin'
            }
          >
            {isAdmin ? (
              adminRole === 'master_admin' ? 'SA' : 'AD'
            ) : loggedInTeacher ? (
              loggedInTeacher.name.substring(0, 2).toUpperCase()
            ) : (
              <User className="w-4 h-4" />
            )}
          </button>

          {/* More Menu (Sidebar items drawer trigger) */}
          <button
            onClick={onOpenMoreMenu}
            className="p-1.5 rounded-xl text-slate-600 hover:text-slate-950 hover:bg-slate-100 transition active:scale-95 cursor-pointer"
            title="Menu Penuh"
          >
            <Menu className="w-5 h-5" />
          </button>

        </div>

      </div>

      {/* Teacher Active Ribbon on Mobile */}
      {loggedInTeacher && !isAdmin && (
        <div className="bg-indigo-700 text-white font-bold text-[11px] py-1 px-3 flex items-center justify-between border-t border-indigo-600">
          <div className="flex items-center gap-1 truncate">
            <UserCheck className="w-3 h-3 text-indigo-200 shrink-0" />
            <span className="truncate">Cikgu {loggedInTeacher.name} (Mod Guru Penasihat)</span>
          </div>
          {onLogoutTeacher && (
            <button
              onClick={onLogoutTeacher}
              className="text-[10px] bg-indigo-900 hover:bg-indigo-950 text-white px-2 py-0.5 rounded-lg font-black shrink-0 cursor-pointer"
            >
              Log Keluar
            </button>
          )}
        </div>
      )}

      {/* Admin Ribbon on Mobile */}
      {isAdmin && (
        <div className="bg-[#FACC15] text-slate-950 font-bold text-[11px] py-1 px-3 flex items-center justify-between border-t border-yellow-400">
          <div className="flex items-center gap-1 truncate">
            <Shield className="w-3 h-3 text-slate-950 shrink-0" />
            <span className="truncate">{adminRole === 'master_admin' ? 'ADMIN UTAMA' : 'ADMIN'} DIAKTIFKAN</span>
          </div>
          <button
            onClick={onLogoutAdmin}
            className="text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded-lg font-black shrink-0 cursor-pointer"
          >
            Log Keluar
          </button>
        </div>
      )}
    </header>
  );
};
