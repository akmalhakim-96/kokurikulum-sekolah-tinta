import React, { useState, useMemo } from 'react';
import { ActivityReport } from '../types';
import { Printer, X, School, ArrowUpDown, FileText } from 'lucide-react';

interface PrintReportsModalProps {
  isOpen: boolean;
  onClose: () => void;
  reports: ActivityReport[];
}

export const PrintReportsModal: React.FC<PrintReportsModalProps> = ({
  isOpen,
  onClose,
  reports
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'date-desc' | 'date-asc' | 'category' | 'unit'>('date-desc');

  const reportsToPrint = useMemo(() => {
    let list = [...reports];

    if (categoryFilter !== 'ALL') {
      list = list.filter(r => r.category === categoryFilter);
    }

    switch (sortBy) {
      case 'date-desc':
        return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      case 'date-asc':
        return list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      case 'category':
        return list.sort((a, b) => (a.category || '').localeCompare(b.category || '') || (b.date || '').localeCompare(a.date || ''));
      case 'unit':
        return list.sort((a, b) => (a.unitName || '').localeCompare(b.unitName || ''));
      default:
        return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }
  }, [reports, categoryFilter, sortBy]);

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
            <FileText className="w-5 h-5 text-indigo-400" />
            <h3 className="font-black text-sm sm:text-base">Pratonton Cetakan Laporan Aktiviti Kokurikulum</h3>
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
              <span className="text-xs font-semibold text-slate-600">Kategori:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="Kelab & Persatuan">Kelab & Persatuan</option>
                <option value="Sukan & Permainan">Sukan & Permainan</option>
                <option value="Unit Beruniform">Unit Beruniform</option>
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
                <option value="date-desc">Tarikh Terkini (Z to A)</option>
                <option value="date-asc">Tarikh Terawal (A to Z)</option>
                <option value="category">Kategori Kokurikulum</option>
                <option value="unit">Nama Unit Kokurikulum</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">
                Jumlah: <strong className="text-indigo-700">{reportsToPrint.length}</strong> laporan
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
                KOMPILASI LAPORAN AKTIVITI MINGGUAN KOKURIKULUM TAHUN 2026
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
                  REKOD LAPORAN AKTIVITI KOKURIKULUM
                </strong>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Kategori: <strong className="text-slate-700">{categoryFilter === 'ALL' ? 'Semua Kategori' : categoryFilter}</strong>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-slate-500">Tarikh Cetakan: </span>
                <span className="font-semibold text-slate-800">{todayStr}</span>
              </div>
            </div>

            {/* Reports List */}
            {reportsToPrint.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-300 rounded-xl">
                Tiada laporan aktiviti kokurikulum dijumpai.
              </div>
            ) : (
              <div className="space-y-4">
                {reportsToPrint.map((rep, idx) => (
                  <div key={rep.id} className="border border-slate-300 rounded-lg p-4 bg-white space-y-2.5 break-inside-avoid">
                    <div className="flex justify-between items-start border-b border-slate-200 pb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-500">#{idx + 1}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                            {rep.category}
                          </span>
                          <h4 className="font-bold text-sm text-slate-900">{rep.unitName}</h4>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Tarikh: <strong>{rep.date}</strong> {rep.venue && <>| Tempat: <strong>{rep.venue}</strong></>}
                        </p>
                      </div>
                      <div className="text-right text-[11px]">
                        <span className="text-slate-500">Kehadiran Murid: </span>
                        <strong className="text-indigo-700 font-bold">{rep.attendeeCount || 0} / {rep.totalStudents || 0} orang</strong>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded border border-slate-100 whitespace-pre-wrap">
                      {rep.summary}
                    </div>

                    {rep.highlights && (
                      <div className="text-xs text-emerald-800 bg-emerald-50/70 p-2.5 rounded border border-emerald-100">
                        <strong>Sorotan Aktiviti:</strong> {rep.highlights}
                      </div>
                    )}

                    <div className="text-[11px] text-slate-500 flex justify-between pt-1">
                      <span>Disediakan Oleh Guru Bertugas: <strong>{rep.teacherInCharge}</strong></span>
                      <span className="italic">Status: Disahkan</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Official Signatures Section */}
            <div className="grid grid-cols-2 gap-8 pt-12 mt-8 text-xs text-slate-800 border-t border-slate-300">
              <div className="space-y-12">
                <p className="font-semibold">Disediakan Oleh:</p>
                <div>
                  <div className="border-b border-slate-800 w-48 mb-1"></div>
                  <p className="font-bold text-slate-900">Setiausaha Kokurikulum</p>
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

