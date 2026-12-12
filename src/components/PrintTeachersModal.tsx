import React, { useState, useMemo } from 'react';
import { Teacher, SchoolLevel } from '../types';
import { Printer, X, School, ArrowUpDown, UserCheck, Layers, LayoutList } from 'lucide-react';
import { sortTeachersList } from '../utils/sortingUtils';

interface PrintTeachersModalProps {
  isOpen: boolean;
  onClose: () => void;
  teachers: Teacher[];
  currentLevelFilter?: SchoolLevel;
}

export const PrintTeachersModal: React.FC<PrintTeachersModalProps> = ({
  isOpen,
  onClose,
  teachers,
  currentLevelFilter = 'ALL'
}) => {
  const [levelFilter, setLevelFilter] = useState<SchoolLevel>(currentLevelFilter);
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'Uniform' | 'Sports' | 'Club'>('ALL');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'name-asc' | 'name-desc' | 'role' | 'unit' | 'level'>('name-asc');

  // Extract unique units across all teachers
  const allUnitsByCategory = useMemo(() => {
    const uniform = new Set<string>();
    const sports = new Set<string>();
    const club = new Set<string>();

    teachers.forEach(t => {
      if (t.uniform && t.uniform.trim()) uniform.add(t.uniform.trim());
      if (t.sports && t.sports.trim()) sports.add(t.sports.trim());
      if (t.club && t.club.trim()) club.add(t.club.trim());
    });

    return {
      uniform: Array.from(uniform).sort(),
      sports: Array.from(sports).sort(),
      club: Array.from(club).sort()
    };
  }, [teachers]);

  const availableUnits = useMemo(() => {
    if (categoryFilter === 'Uniform') return allUnitsByCategory.uniform;
    if (categoryFilter === 'Sports') return allUnitsByCategory.sports;
    if (categoryFilter === 'Club') return allUnitsByCategory.club;
    return Array.from(new Set([
      ...allUnitsByCategory.uniform,
      ...allUnitsByCategory.sports,
      ...allUnitsByCategory.club
    ])).sort();
  }, [categoryFilter, allUnitsByCategory]);

  const teachersToPrint = useMemo(() => {
    let list = [...teachers];

    if (levelFilter !== 'ALL') {
      list = list.filter(t => t.level === 'Semua' || t.level === levelFilter);
    }

    if (selectedUnit !== 'ALL') {
      list = list.filter(t => 
        t.uniform === selectedUnit || t.sports === selectedUnit || t.club === selectedUnit
      );
    } else if (categoryFilter !== 'ALL') {
      if (categoryFilter === 'Uniform') {
        list = list.filter(t => t.uniform && t.uniform.trim() !== '');
      } else if (categoryFilter === 'Sports') {
        list = list.filter(t => t.sports && t.sports.trim() !== '');
      } else if (categoryFilter === 'Club') {
        list = list.filter(t => t.club && t.club.trim() !== '');
      }
    }

    return sortTeachersList(list, sortBy);
  }, [teachers, levelFilter, categoryFilter, selectedUnit, sortBy]);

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
            <UserCheck className="w-5 h-5 text-indigo-400" />
            <h3 className="font-black text-sm sm:text-base">Pratonton Cetakan Senarai Guru Penasihat Kokurikulum</h3>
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
                onChange={(e) => {
                  setCategoryFilter(e.target.value as any);
                  setSelectedUnit('ALL');
                }}
                className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="Uniform">Unit Beruniform</option>
                <option value="Sports">Sukan & Permainan</option>
                <option value="Club">Kelab & Persatuan</option>
              </select>

              {availableUnits.length > 0 && (
                <>
                  <span className="text-xs font-semibold text-slate-600 ml-2">Unit:</span>
                  <select
                    value={selectedUnit}
                    onChange={(e) => setSelectedUnit(e.target.value)}
                    className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium max-w-xs truncate"
                  >
                    <option value="ALL">Semua Unit</option>
                    {availableUnits.map(unit => (
                      <option key={unit} value={unit}>{unit}</option>
                    ))}
                  </select>
                </>
              )}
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
                <option value="name-asc">Nama Guru (A to Z)</option>
                <option value="name-desc">Nama Guru (Z to A)</option>
                <option value="role">Jawatan (Ketua / Penolong Dahulu)</option>
                <option value="unit">Unit Kokurikulum (A-Z)</option>
                <option value="level">Peringkat Sekolah</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">
                Jumlah: <strong className="text-indigo-700">{teachersToPrint.length}</strong> guru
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
                PENGURUSAN KOKURIKULUM & PEMBANGUNAN SAHSIAH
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
                  SENARAI GURU PENASIHAT & PENYELARAS KOKURIKULUM TAHUN 2026
                </strong>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Peringkat: <strong className="text-slate-700">{levelFilter === 'ALL' ? 'Semua Peringkat' : `Sekolah ${levelFilter}`}</strong> | 
                  Kategori: <strong className="text-slate-700">{categoryFilter === 'ALL' ? 'Semua Kategori' : categoryFilter}</strong>
                  {selectedUnit !== 'ALL' && <> | Unit: <strong className="text-slate-700">{selectedUnit}</strong></>}
                </div>
              </div>
              <div className="text-right shrink-0">
                <span className="text-slate-500">Tarikh Cetakan: </span>
                <span className="font-semibold text-slate-800">{todayStr}</span>
              </div>
            </div>

            {/* Teachers Table */}
            <table className="w-full text-xs border-collapse mb-6">
              <thead>
                <tr className="bg-slate-100 text-slate-800 font-bold">
                  <th className="border border-slate-300 p-2 text-center w-10">Bil</th>
                  <th className="border border-slate-300 p-2 text-left">Nama Guru</th>
                  <th className="border border-slate-300 p-2 text-center w-32">Jawatan</th>
                  <th className="border border-slate-300 p-2 text-center w-20">Peringkat</th>
                  <th className="border border-slate-300 p-2 text-left">Unit Beruniform</th>
                  <th className="border border-slate-300 p-2 text-left">Sukan & Permainan</th>
                  <th className="border border-slate-300 p-2 text-left">Kelab & Persatuan</th>
                  <th className="border border-slate-300 p-2 text-center w-24">Tandatangan</th>
                </tr>
              </thead>
              <tbody>
                {teachersToPrint.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border border-slate-300 p-6 text-center text-slate-400">
                      Tiada rekod guru penasihat ditemui untuk kriteria ini.
                    </td>
                  </tr>
                ) : (
                  teachersToPrint.map((t, idx) => (
                    <tr key={t.id} className="text-slate-800">
                      <td className="border border-slate-300 p-2 text-center font-medium">{idx + 1}</td>
                      <td className="border border-slate-300 p-2 font-bold">
                        <div>{t.name}</div>
                        {t.email && <div className="text-[10px] text-slate-500 font-normal">{t.email}</div>}
                      </td>
                      <td className="border border-slate-300 p-2 text-center font-medium">
                        <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 border border-slate-200">
                          {t.role}
                        </span>
                      </td>
                      <td className="border border-slate-300 p-2 text-center">{t.level}</td>
                      <td className="border border-slate-300 p-2 text-[11px]">{t.uniform || '-'}</td>
                      <td className="border border-slate-300 p-2 text-[11px]">{t.sports || '-'}</td>
                      <td className="border border-slate-300 p-2 text-[11px]">{t.club || '-'}</td>
                      <td className="border border-slate-300 p-2 text-center"></td>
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
