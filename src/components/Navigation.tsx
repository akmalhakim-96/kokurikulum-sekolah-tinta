import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  UserCheck, 
  CalendarDays, 
  ClipboardCheck, 
  Award, 
  Trophy,
  ShieldAlert,
  Database,
  UserCog,
  ChevronLeft,
  ChevronRight,
  School,
  X,
  Sparkles,
  ShieldCheck,
  ClipboardList,
  HeartHandshake
} from 'lucide-react';
import { SchoolBranding, TabType } from '../types';

export type { TabType };

interface NavigationProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isAdmin?: boolean;
  onRequireAdmin?: (callback: () => void) => void;
  branding?: SchoolBranding;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({ 
  currentTab, 
  onSelectTab,
  isAdmin = false,
  onRequireAdmin,
  branding,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile
}) => {
  // Navigation sections matching reference image
  const menuUtama: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Utama', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'schedule', label: 'Takwim', icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'duty_living_skills', label: 'Duty Living Skills', icon: <Sparkles className="w-4 h-4 text-amber-500" /> },
    { id: 'attendance', label: 'Kehadiran', icon: <ClipboardCheck className="w-4 h-4" /> },
    { id: 'committee', label: 'Laporan / AJK KOKO', icon: <UserCog className="w-4 h-4" /> },
    { id: 'achievements', label: 'Pencapaian', icon: <Trophy className="w-4 h-4" /> },
  ];

  const menuAnalisis: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'pajsk', label: 'Kalkulator PAJSK', icon: <Award className="w-4 h-4" /> },
    { id: 'students', label: 'Senarai Murid', icon: <Users className="w-4 h-4" /> },
    { id: 'teachers', label: 'Guru Penasihat', icon: <UserCheck className="w-4 h-4" /> },
  ];

  const menuDokumen: { id: TabType; label: string; icon: React.ReactNode; isHighlight?: boolean; isAdminOnly?: boolean }[] = [
    { 
      id: 'admin', 
      label: 'Dashboard Admin', 
      icon: <ShieldAlert className="w-4 h-4" />,
      isHighlight: true
    },
    { 
      id: 'settings', 
      label: 'Tetapan & Sandaran', 
      icon: <Database className="w-4 h-4" /> 
    },
  ];

  const handleTabClick = (tabId: TabType) => {
    if (tabId === 'admin' && !isAdmin) {
      if (onRequireAdmin) {
        onRequireAdmin(() => {
          onSelectTab('admin');
          if (onCloseMobile) onCloseMobile();
        });
      } else {
        onSelectTab(tabId);
        if (onCloseMobile) onCloseMobile();
      }
      return;
    }
    onSelectTab(tabId);
    if (onCloseMobile) onCloseMobile();
  };

  const renderNavGroup = (title: string, items: typeof menuUtama | typeof menuDokumen) => (
    <div className="space-y-1">
      {!isCollapsed && (
        <div className="px-3 pt-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400/80">
          {title}
        </div>
      )}
      {items.map((tab) => {
        const isActive = currentTab === tab.id;
        const isHighlight = 'isHighlight' in tab && tab.isHighlight;
        
        return (
          <button
            key={tab.id}
            id={`sidebar-tab-${tab.id}`}
            onClick={() => handleTabClick(tab.id)}
            title={isCollapsed ? tab.label : undefined}
            className={`w-full group flex items-center transition-all duration-150 rounded-2xl cursor-pointer ${
              isCollapsed ? 'justify-center p-3' : 'px-3.5 py-2.5 space-x-3 text-left'
            } ${
              isActive
                ? 'bg-[#FACC15] text-slate-950 font-black shadow-xs'
                : isHighlight
                ? 'bg-blue-950/40 text-blue-200 hover:bg-blue-900/50 hover:text-white font-medium border border-blue-800/40'
                : 'text-slate-300 hover:bg-white/10 hover:text-white font-medium'
            }`}
          >
            <span
              className={`shrink-0 transition-transform duration-150 group-hover:scale-110 ${
                isActive
                  ? 'text-slate-950'
                  : isHighlight
                  ? 'text-yellow-400'
                  : 'text-slate-400 group-hover:text-white'
              }`}
            >
              {tab.icon}
            </span>
            
            {!isCollapsed && (
              <span className="text-xs sm:text-[13px] tracking-tight truncate flex-1">
                {tab.label}
              </span>
            )}

            {!isCollapsed && tab.id === 'admin' && !isAdmin && (
              <span className="text-[9px] bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 px-1.5 py-0.5 rounded font-bold">
                Khas
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1528] text-white select-none border-r border-[#1E293B] relative overflow-hidden">
      
      {/* Top Branding Section (Matching reference image) */}
      <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center space-x-3 min-w-0 flex-1">
          {branding?.logoUrl ? (
            <img
              src={branding.logoUrl}
              alt={branding?.schoolName || 'Logo'}
              className="w-10 h-10 rounded-full object-contain p-0.5 bg-white shadow-xs shrink-0"
            />
          ) : (
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center font-black text-xs text-[#0B1528] shadow-xs shrink-0 p-1 border-2 border-white">
              <span className="font-serif italic font-extrabold tracking-tighter text-[13px] text-blue-950">
                tinta
              </span>
            </div>
          )}

          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <h1 
                className="font-black text-sm text-white tracking-wide uppercase leading-tight line-clamp-2"
                title={branding?.schoolName || 'SEKOLAH TINTA'}
              >
                {branding?.schoolName || 'SEKOLAH TINTA'}
              </h1>
              <p className="text-[11px] text-blue-300 font-bold uppercase tracking-widest leading-none mt-0.5 truncate">
                {branding?.badgeText || 'BDAH003'}
              </p>
            </div>
          )}
        </div>

        {/* Collapse / Close Button */}
        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
            title={isCollapsed ? 'Kembangkan Sidebar' : 'Kuncupkan Sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}

        {onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links Scroll Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 relative z-10 scrollbar-none">
        {renderNavGroup('Menu Utama', menuUtama)}
        {renderNavGroup('ANALISIS & PENGURUSAN', menuAnalisis)}
        {renderNavGroup('DOKUMEN & PENTADBIR', menuDokumen)}

        {/* Portal Ibu Bapa: pautan ke halaman berasingan */}
        <div className="space-y-1">
          {!isCollapsed && (
            <div className="px-3 pt-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400/80">
              PORTAL IBU BAPA
            </div>
          )}
          {[
            { href: '#/semakan', label: 'Semakan Penyelaras', icon: <ClipboardList className="w-4 h-4" /> },
            { href: 'https://kokurikulumpajsk.sekolahtinta.my/', label: 'Portal Ibu Bapa (laman ibu bapa)', icon: <HeartHandshake className="w-4 h-4" /> },
          ].map((l) => (
            <a
              key={l.href}
              href={l.href}
              {...(l.href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              title={isCollapsed ? l.label : undefined}
              className={`w-full group flex items-center rounded-2xl text-slate-300 hover:bg-white/10 hover:text-white font-medium ${
                isCollapsed ? 'justify-center p-3' : 'px-3.5 py-2.5 space-x-3'
              }`}
            >
              <span className="shrink-0 text-slate-400 group-hover:text-white">{l.icon}</span>
              {!isCollapsed && <span className="text-xs sm:text-[13px] tracking-tight truncate flex-1">{l.label}</span>}
            </a>
          ))}
        </div>
      </div>

    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Sticky on Left) */}
      <aside
        className={`hidden lg:block shrink-0 no-print transition-all duration-200 h-screen sticky top-0 z-30 ${
          isCollapsed ? 'w-20' : 'w-72'
        }`}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer (Slide-over) */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />

          {/* Drawer Content */}
          <div className="relative w-72 max-w-[80vw] bg-[#0B1528] h-full shadow-2xl z-10 flex flex-col">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
