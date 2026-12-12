import React, { useRef } from 'react';
import { 
  Database, 
  Download, 
  Upload, 
  RotateCcw, 
  FileSpreadsheet, 
  FileCode, 
  ShieldCheck, 
  FileCheck,
  Lock,
  Crown,
  Cloud,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { AdminRole, CloudSyncStatus } from '../types';

interface SettingsDataViewProps {
  onExportJSON: () => void;
  onExportStudentsCSV: () => void;
  onExportAttendanceCSV: () => void;
  onImportJSON: (data: any) => void;
  onResetToSample: () => void;
  totalStudents: number;
  totalTeachers: number;
  totalSchedules: number;
  totalReports: number;
  adminRole?: AdminRole;
  onNavigateToMaster?: () => void;
  cloudStatus?: CloudSyncStatus;
  onSyncAllToCloud?: () => void;
  isSyncingToCloud?: boolean;
}

export const SettingsDataView: React.FC<SettingsDataViewProps> = ({
  onExportJSON,
  onExportStudentsCSV,
  onExportAttendanceCSV,
  onImportJSON,
  onResetToSample,
  totalStudents,
  totalTeachers,
  totalSchedules,
  totalReports,
  adminRole = 'none',
  onNavigateToMaster,
  cloudStatus = 'connected',
  onSyncAllToCloud,
  isSyncingToCloud = false
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        onImportJSON(json);
      } catch {
        alert('Fail JSON tidak sah. Sila pastikan fail sandaran yang dimuat naik dalam format yang betul.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Header - Bento Grid Style */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" />
            <span>Pengurusan Data & Salinan Sandaran (Backup)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Eksport data untuk arkib sekolah, buat salinan sandaran (backup JSON), muat naik fail data, atau set semula ke data asal.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3.5 py-2 rounded-xl border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Storan Tempatan (Local Storage) Aktif</span>
        </div>
      </div>

      {/* Database Summary Box - Bento Card */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xs border border-slate-800">
        <h3 className="font-bold text-xs uppercase tracking-wider text-indigo-400 mb-3">Statistik Rekod Semasa Sistem</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3.5 bg-slate-800/80 rounded-xl border border-slate-700/80">
            <p className="text-[10px] uppercase font-bold text-slate-400">Rekod Murid</p>
            <p className="text-xl font-black text-white mt-1">{totalStudents} <span className="text-xs font-normal text-slate-400">orang</span></p>
          </div>
          <div className="p-3.5 bg-slate-800/80 rounded-xl border border-slate-700/80">
            <p className="text-[10px] uppercase font-bold text-slate-400">Guru Penasihat</p>
            <p className="text-xl font-black text-white mt-1">{totalTeachers} <span className="text-xs font-normal text-slate-400">orang</span></p>
          </div>
          <div className="p-3.5 bg-slate-800/80 rounded-xl border border-slate-700/80">
            <p className="text-[10px] uppercase font-bold text-slate-400">Jadual Takwim</p>
            <p className="text-xl font-black text-white mt-1">{totalSchedules} <span className="text-xs font-normal text-slate-400">sesi</span></p>
          </div>
          <div className="p-3.5 bg-slate-800/80 rounded-xl border border-slate-700/80">
            <p className="text-[10px] uppercase font-bold text-slate-400">Laporan Aktiviti</p>
            <p className="text-xl font-black text-white mt-1">{totalReports} <span className="text-xs font-normal text-slate-400">laporan</span></p>
          </div>
        </div>
      </div>

      {/* Firebase Cloud Sync Card - Bento Card */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-2xl p-6 shadow-xs border border-indigo-900/60 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300">
              <Cloud className="w-4 h-4" />
            </div>
            <h3 className="font-extrabold text-sm sm:text-base text-white tracking-tight">
              Penyegerakan Awan Komuniti (Google Cloud Firestore)
            </h3>
            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              Aktif & Percuma
            </span>
          </div>
          <p className="text-xs text-indigo-200/80 leading-relaxed">
            Sistem ini dihubungkan ke pangkalan data Google Cloud Firestore. Setiap penandaan kehadiran, pelantikan AJK murid, rekod pencapaian, dan laporan yang diisi oleh mana-mana guru disegerakkan secara langsung dalam masa nyata untuk seluruh warga sekolah.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onSyncAllToCloud}
            disabled={isSyncingToCloud}
            className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-xs flex items-center space-x-2 cursor-pointer border border-indigo-400/40"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingToCloud ? 'animate-spin' : ''}`} />
            <span>{isSyncingToCloud ? 'Menyegerakkan Data...' : 'Segerakkan Semua Data ke Awan'}</span>
          </button>
        </div>
      </div>

      {/* Export & Import Action Cards - Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Eksport Format */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between hover:border-indigo-300 transition">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center font-bold">
              <Download className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900">Eksport Data Penuh (JSON & CSV)</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Muat turun keseluruhan pangkalan data sistem kokurikulum untuk simpanan arkib atau dibuka dalam perisian hamparan (Excel/Google Sheets).
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <button
              onClick={onExportJSON}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
            >
              <FileCode className="w-4 h-4" />
              <span>Muat Turun Sandaran (JSON)</span>
            </button>

            <button
              onClick={onExportStudentsCSV}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Eksport Senarai Murid (CSV)</span>
            </button>

            <button
              onClick={onExportAttendanceCSV}
              className="w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 border border-slate-200 cursor-pointer"
            >
              <FileCheck className="w-4 h-4 text-indigo-600" />
              <span>Eksport Matriks Kehadiran (CSV)</span>
            </button>
          </div>
        </div>

        {/* Card 2: Pulihkan Data / Import */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between hover:border-indigo-300 transition">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center font-bold">
              <Upload className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-sm text-slate-900">Pulihkan Data (Import JSON)</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Muat naik fail sandaran JSON yang telah dieksport sebelum ini untuk memulihkan keseluruhan rekod kokurikulum.
            </p>
          </div>

          <div className="pt-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".json"
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Pilih Fail Sandaran JSON</span>
            </button>
          </div>
        </div>

        {/* Card 3: Tetapan Semula Data Asal (Eksklusif Master Admin) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between hover:border-rose-300 transition">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 flex items-center justify-center font-bold">
                <RotateCcw className="w-5 h-5" />
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                adminRole === 'master_admin'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {adminRole === 'master_admin' ? '👑 Master Sah' : '🔒 Khas Master Admin'}
              </span>
            </div>
            <h4 className="font-bold text-sm text-slate-900">Tetapan Semula Data Asal</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Padamkan semua senarai murid dan guru yang ada dalam sistem supaya pangkalan data menjadi kosong dan bersedia untuk muat naik fail Excel sebenar Sekolah Tinta.
            </p>
            {adminRole !== 'master_admin' && (
              <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg border border-amber-200 font-medium">
                Hanya Master Admin yang dibenarkan untuk memadamkan data sistem.
              </p>
            )}
          </div>

          <div className="pt-2">
            {adminRole === 'master_admin' ? (
              <button
                onClick={onResetToSample}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Data Sekolah Tinta</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  if (onNavigateToMaster) {
                    onNavigateToMaster();
                  } else {
                    alert('Hanya Master Admin yang dibenarkan membuat Reset Data. Sila log masuk ke Master Admin.');
                  }
                }}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs py-2.5 px-3 rounded-xl transition flex items-center justify-center space-x-2 cursor-pointer border border-slate-300"
              >
                <Lock className="w-4 h-4 text-amber-600" />
                <span>Reset Data (Kebenaran Master Admin Diperlukan)</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
