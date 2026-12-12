import React from 'react';
import { 
  X, 
  UserCheck, 
  Award, 
  UserCog, 
  ShieldAlert, 
  Database, 
  Printer, 
  School,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import { TabType } from '../Navigation';
import { SchoolBranding } from '../../types';

interface MobileMoreDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
  isAdmin: boolean;
  onRequireAdmin: (callback: () => void) => void;
  branding?: SchoolBranding;
}

export const MobileMoreDrawer: React.FC<MobileMoreDrawerProps> = ({
  isOpen,
  onClose,
  currentTab,
  onSelectTab,
  isAdmin,
  onRequireAdmin,
  branding
}) => {
  if (!isOpen) return null;

  const moreItems: { id: TabType; label: string; desc: string; icon: any; color: string; adminOnly?: boolean }[] = [
    {
      id: 'duty_living_skills',
      label: 'Duty Living Skills',
      desc: 'Jadual guru bertugas mingguan, aktiviti dan objektif Living Skills',
      icon: School,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200'
    },
    {
      id: 'committee',
      label: 'Laporan & Jawatankuasa',
      desc: 'Carta organisasi AJK KOKO dan laporan mingguan',
      icon: UserCog,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-200'
    },
    {
      id: 'teachers',
      label: 'Guru Penasihat',
      desc: 'Senarai guru penasihat dan agihan unit bertugas',
      icon: UserCheck,
      color: 'text-purple-600 bg-purple-50 border-purple-200'
    },
    {
      id: 'pajsk',
      label: 'Kalkulator PAJSK',
      desc: 'Kira markah kokurikulum KPM dan gred keseluruhan',
      icon: Award,
      color: 'text-amber-600 bg-amber-50 border-amber-200'
    },
    {
      id: 'admin',
      label: 'Dashboard Pentadbir',
      desc: 'Kawalan import data, arkib sesi, dan pengurusan kata laluan',
      icon: ShieldAlert,
      color: 'text-rose-600 bg-rose-50 border-rose-200',
      adminOnly: true
    },
    {
      id: 'settings',
      label: 'Tetapan & Sandaran',
      desc: 'Status pangkalan data Firebase dan sandaran fail',
      icon: Database,
      color: 'text-sky-600 bg-sky-50 border-sky-200'
    }
  ];

  const handleItemClick = (id: TabType, adminOnly?: boolean) => {
    if (adminOnly && !isAdmin) {
      onRequireAdmin(() => {
        onSelectTab(id);
        onClose();
      });
      return;
    }
    onSelectTab(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end no-print">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Sheet Modal */}
      <div className="relative bg-white rounded-t-3xl max-h-[85vh] overflow-y-auto z-10 p-5 pb-8 shadow-2xl space-y-4 animate-in slide-in-from-bottom duration-200">
        
        {/* Drag Handle Bar */}
        <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mb-1"></div>

        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-black text-base text-slate-900">Menu Pengurusan</h3>
            <p className="text-xs text-slate-500">Capaian modul sokongan & analisis kokurikulum</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Portal Ibu Bapa (halaman berasingan) */}
        <div className="grid grid-cols-2 gap-2.5">
          <a href="#/semakan" onClick={onClose} className="p-3 rounded-2xl border border-violet-200 bg-violet-50 text-violet-800 text-xs font-black text-center">
            Semakan Penyelaras
          </a>
          <a href="https://kokurikulumpajsk.sekolahtinta.my/" target="_blank" rel="noopener noreferrer" onClick={onClose} className="p-3 rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-black text-center">
            Portal Ibu Bapa
          </a>
        </div>

        {/* Menu Grid */}
        <div className="space-y-2.5">
          {moreItems.map((item) => {
            const Icon = item.icon;
            const isCurrent = currentTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id, item.adminOnly)}
                className={`w-full p-3.5 rounded-2xl border transition-all text-left flex items-center justify-between group active:scale-98 cursor-pointer ${
                  isCurrent 
                    ? 'bg-blue-50/70 border-blue-300' 
                    : 'bg-white hover:bg-slate-50 border-slate-200/80 shadow-2xs'
                }`}
              >
                <div className="flex items-center space-x-3.5 min-w-0 flex-1">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${item.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-black text-xs sm:text-sm text-slate-900 truncate">
                        {item.label}
                      </span>
                      {item.adminOnly && !isAdmin && (
                        <span className="text-[9px] bg-amber-100 text-amber-800 font-extrabold px-1.5 py-0.5 rounded">
                          Khas Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 shrink-0 ml-2" />
              </button>
            );
          })}
        </div>

        {/* Quick Print Trigger */}
        <div className="pt-2">
          <button
            onClick={() => {
              onClose();
              window.print();
            }}
            className="w-full py-3 bg-slate-100 hover:bg-slate-200 active:scale-98 text-slate-800 rounded-2xl text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>Cetak Halaman Semasa (Format Rasmi)</span>
          </button>
        </div>

      </div>
    </div>
  );
};
