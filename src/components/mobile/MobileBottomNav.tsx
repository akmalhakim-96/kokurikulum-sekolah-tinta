import React from 'react';
import { 
  LayoutDashboard, 
  CalendarDays, 
  ClipboardCheck, 
  Trophy, 
  Users, 
  MoreHorizontal 
} from 'lucide-react';
import { TabType } from '../Navigation';

interface MobileBottomNavProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  onOpenMoreMenu: () => void;
  unreadAttendanceCount?: number;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentTab,
  onSelectTab,
  onOpenMoreMenu,
  unreadAttendanceCount
}) => {
  const navItems = [
    { id: 'dashboard' as TabType, label: 'Utama', icon: LayoutDashboard },
    { id: 'schedule' as TabType, label: 'Jadual', icon: CalendarDays },
    { id: 'attendance' as TabType, label: 'Kehadiran', icon: ClipboardCheck, badge: unreadAttendanceCount },
    { id: 'achievements' as TabType, label: 'Pencapaian', icon: Trophy },
    { id: 'students' as TabType, label: 'Ahli', icon: Users },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)] no-print">
      <div className="flex items-center justify-around px-2 py-1.5 max-w-lg mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex-1 py-1 px-1 flex flex-col items-center justify-center relative transition-all duration-150 active:scale-90 cursor-pointer ${
                isActive ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {/* Active Pill Indicator */}
              <div className={`p-1.5 rounded-xl transition-all ${
                isActive ? 'bg-blue-50 text-blue-600 shadow-2xs' : ''
              }`}>
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
              </div>

              {/* Label */}
              <span className={`text-[10px] mt-0.5 tracking-tight truncate max-w-[55px] ${
                isActive ? 'font-black text-blue-900' : 'font-semibold text-slate-500'
              }`}>
                {item.label}
              </span>

              {/* Optional Notification Dot */}
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
              ) : null}
            </button>
          );
        })}

        {/* More Menu Item for accessing Admin, Settings, Teachers, Committee, PAJSK */}
        <button
          onClick={onOpenMoreMenu}
          className={`flex-1 py-1 px-1 flex flex-col items-center justify-center transition-all duration-150 active:scale-90 cursor-pointer ${
            ['pajsk', 'teachers', 'committee', 'admin', 'settings'].includes(currentTab)
              ? 'text-purple-600'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div className={`p-1.5 rounded-xl transition-all ${
            ['pajsk', 'teachers', 'committee', 'admin', 'settings'].includes(currentTab)
              ? 'bg-purple-50 text-purple-600 shadow-2xs'
              : ''
          }`}>
            <MoreHorizontal className="w-5 h-5 stroke-[2]" />
          </div>
          <span className={`text-[10px] mt-0.5 tracking-tight ${
            ['pajsk', 'teachers', 'committee', 'admin', 'settings'].includes(currentTab)
              ? 'font-black text-purple-900'
              : 'font-semibold text-slate-500'
          }`}>
            Lagi
          </span>
        </button>
      </div>
    </nav>
  );
};
