import React, { useState, useMemo } from 'react';
import { ScheduleItem, SchoolLevel } from '../types';
import { Printer, X, School, ArrowUpDown, CalendarDays } from 'lucide-react';
import { sortSchedulesList } from '../utils/sortingUtils';

interface PrintScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedules: ScheduleItem[];
  currentLevelFilter?: SchoolLevel;
}

export const PrintScheduleModal: React.FC<PrintScheduleModalProps> = ({
  isOpen,
  onClose,
  schedules,
  currentLevelFilter = 'ALL'
}) => {
  const [levelFilter, setLevelFilter] = useState<SchoolLevel>(currentLevelFilter);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'date-asc' | 'date-desc' | 'category' | 'session' | 'venue'>('date-asc');

  const schedulesToPrint = useMemo(() => {
    let list = [...schedules];

    if (levelFilter !== 'ALL') {
      list = list.filter(s => s.target === 'ALL' || s.target === levelFilter);
    }

    if (categoryFilter !== 'ALL') {
      list = list.filter(s => s.category === categoryFilter);
    }

    return sortSchedulesList(list, sortBy);
  }, [schedules, levelFilter, categoryFilter, sortBy]);

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  const todayStr = new Date().toLocaleDateString('ms-MY', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:bg-white print:static">
      
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] print:max-h-none print:shadow-none print:border-none print:w-full">
        
        {/* Modal Header (Hidden on Print) */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center space-x-2">
            <CalendarDays className="w-5 h-5 text-amber-400" />
            <h3 className="font-black text-sm sm:text-base">Pratonton Cetakan Takwim & Jadual Perjumpaan Kokurikulum</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Controls Bar (Hidden on Print) */}
        <div className="p-4 bg-white border-b border-slate-200 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Peringkat:</span>
              <select
                value={levelFilter}
                onChange={(e) => setLevelFilter(e.target.value as SchoolLevel)}
                className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Peringkat</option>
                <option value="Rendah">Sekolah Rendah</option>
                <option value="Menengah">Sekolah Menengah</option>
              </select>

              <span className="text-xs font-semibold text-slate-600 ml-2">Kategori:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="Kelab & Persatuan">Kelab & Persatuan (Penggal 3)</option>
                <option value="Sukan & Permainan">Sukan & Permainan (Penggal 2)</option>
                <option value="Unit Beruniform">Unit Beruniform (Penggal 1)</option>
                <option value="Umum">Umum / Hari Kokurikulum</option>
              </select>
            </div>

            {/* Susunan / Sorting */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                <span>Susunan:</span>
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs p-2 rounded-xl border border-indigo-300 focus:ring-2 focus:ring-indigo-500 bg-indigo-50/50 font-bold text-indigo-950"
              >
                <option value="date-asc">Tarikh Terkini (Kronologi Minggu)</option>
                <option value="date-desc">Tarikh Mundur (Akhir Tahun Dahulu)</option>
                <option value="category">Kategori Kokurikulum</option>
                <option value="session">Nombor Sesi (Sesi 1, 2...)</option>
                <option value="venue">Tempat / Lokasi</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">
                Jumlah: <strong className="text-indigo-700">{schedulesToPrint.length}</strong> sesi
              </span>
              <button
                onClick={handlePrint}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak Dokumen</span>
              </button>
            </div>
          </div>
        </div>

        {/* Printable Paper Area */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-100 print:bg-white print:p-0 print:overflow-visible">
          <div className="max-w-4xl mx-auto bg-white p-8 rounded-xl shadow-xs border border-slate-200 print:shadow-none print:border-none print:p-0 print:max-w-none">
            
            {/* School Letterhead */}
            <div className="text-center pb-4 border-b-2 border-slate-900 mb-5">
              <div className="flex items-center justify-center gap-2 mb-1">
                <School className="w-6 h-6 text-slate-900" />
                <h1 className="text-xl sm:text-2xl font-black tracking-wider text-slate-900 uppercase">
                  SEKOLAH TINTA GLENMARIE
                </h1>
              </div>
              <p className="text-xs text-slate-600 tracking-wide uppercase">
                TAKWIM & JADUAL PERJUMPAAN AKTIVITI KOKURIKULUM SESI 2026
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                No. 1, Jalan Jurutera U1/23, Seksyen U1, Kawasan Perindustrian Hicom Glenmarie, 40150 Shah Alam, Selangor
              </p>
            </div>

            {/* Document Meta Information */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 p-3 rounded-lg border border-slate-200 text-xs mb-5 gap-2">
              <div>
                <span className="text-slate-500">DOKUMEN RASMI: </span>
                <strong className="text-slate-900 uppercase">
                  TAKWIM MINGGUAN KOKURIKULUM (HARI JUMAAT)
                </strong>
                <div className="text-[11px] text-slate-600 mt-1 flex flex-wrap items-center gap-3">
                  <span>Waktu Rendah: <strong className="text-indigo-700">2:30 PM - 3:30 PM</strong></span>
                  <span>&bull;</span>
                  <span>Waktu Menengah: <strong className="text-indigo-700">2:30 PM - 4:00 PM</strong></span>
                  <span>&bull;</span>
                  <span>Peringkat: <strong className="text-slate-700">{levelFilter === 'ALL' ? 'Semua' : levelFilter}</strong></span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-slate-500">Tarikh Cetakan: </span>
                <span className="font-semibold text-slate-800">{todayStr}</span>
              </div>
            </div>

            {/* Schedules Table */}
            <table className="w-full text-xs border-collapse mb-6">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold">
                  <th className="border border-slate-300 p-2 text-center w-10">Bil</th>
                  <th className="border border-slate-300 p-2 text-center w-24">Minggu / Tarikh</th>
                  <th className="border border-slate-300 p-2 text-center w-36">Waktu Perjumpaan</th>
                  <th className="border border-slate-300 p-2 text-left">Fokus Mingguan & Lokasi Unit-unit</th>
                  <th className="border border-slate-300 p-2 text-center w-24">Kategori</th>
                  <th className="border border-slate-300 p-2 text-left w-36">Catatan / Objektif</th>
                </tr>
              </thead>
              <tbody>
                {schedulesToPrint.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border border-slate-300 p-6 text-center text-slate-400">
                      Tiada jadual takwim ditemui untuk kriteria ini.
                    </td>
                  </tr>
                ) : (
                  schedulesToPrint.map((s, idx) => (
                    <tr key={s.id} className="text-slate-800 align-top">
                      <td className="border border-slate-300 p-2 text-center font-bold bg-slate-50/50">{idx + 1}</td>
                      <td className="border border-slate-300 p-2 text-center bg-slate-50/50">
                        <div className="font-black text-indigo-950 text-xs">
                          {s.weekNumber ? `Minggu ${s.weekNumber}` : (s.sessionNumber ? `Sesi ${s.sessionNumber}` : `Sesi ${idx + 1}`)}
                        </div>
                        <div className="font-mono text-[11px] text-slate-600 font-bold mt-0.5 whitespace-nowrap">
                          {s.date}
                        </div>
                        <div className="text-[10px] text-slate-500 font-medium">Hari Jumaat</div>
                      </td>
                      <td className="border border-slate-300 p-2 text-xs">
                        <div className="text-[11px] font-semibold text-slate-800">
                          🎒 Rendah: <strong className="text-indigo-900">{s.timeRendah || '2:30 PM - 3:30 PM'}</strong>
                        </div>
                        <div className="text-[11px] font-semibold text-slate-800 mt-1">
                          🎓 Menengah: <strong className="text-indigo-900">{s.timeMenengah || '2:30 PM - 4:00 PM'}</strong>
                        </div>
                      </td>
                      <td className="border border-slate-300 p-2">
                        <div className="font-black text-slate-900 text-xs">{s.title}</div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Tempat Utama: <span className="font-medium text-slate-800">{s.venue}</span>
                        </div>
                        
                        {/* Consolidated Units Venue List under this week */}
                        {s.unitAllocations && s.unitAllocations.length > 0 && (
                          <div className="mt-2 pt-2 border-t border-slate-200">
                            <div className="text-[10px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                              Lokasi Perjumpaan Unit-unit (Sekaligus):
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[10px]">
                              {s.unitAllocations.map((u, uIdx) => (
                                <div key={uIdx} className="bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                                  <span className="font-bold text-slate-900">{u.unitName}:</span>{' '}
                                  <span className="text-indigo-700 font-medium">{u.venue}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="border border-slate-300 p-2 text-center">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 border border-slate-200">
                          {s.category}
                        </span>
                      </td>
                      <td className="border border-slate-300 p-2 text-[11px] text-slate-600">{s.notes || '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>

            {/* Official Signatures Section */}
            <div className="grid grid-cols-2 gap-8 pt-12 mt-8 text-xs text-slate-800 border-t border-slate-300">
              <div className="space-y-12">
                <p className="font-semibold">Disediakan Oleh:</p>
                <div>
                  <div className="border-b border-slate-800 w-48 mb-1"></div>
                  <p className="font-bold text-slate-900">Penyelaras Takwim Kokurikulum</p>
                  <p className="text-[11px] text-slate-500">Sekolah Tinta Glenmarie</p>
                </div>
              </div>

              <div className="space-y-12 text-right flex flex-col items-end">
                <p className="font-semibold">Disahkan Oleh:</p>
                <div className="text-right">
                  <div className="border-b border-slate-800 w-48 mb-1 ml-auto"></div>
                  <p className="font-bold text-slate-900">Penolong Kanan Kokurikulum</p>
                  <p className="text-[11px] text-slate-500">Sekolah Tinta Glenmarie</p>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Modal Footer (Hidden on Print) */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2 print:hidden">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            Tutup
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Sekarang</span>
          </button>
        </div>

      </div>
    </div>
  );
};
