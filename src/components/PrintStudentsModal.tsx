import React, { useState, useMemo } from 'react';
import { Student } from '../types';
import { Printer, X, Filter, Check, School, Layers, LayoutList, ArrowUpDown } from 'lucide-react';
import { sortStudentsList } from '../utils/sortingUtils';

interface PrintStudentsModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const PrintStudentsModal: React.FC<PrintStudentsModalProps> = ({
  isOpen,
  onClose,
  students
}) => {
  const [printMode, setPrintMode] = useState<'class' | 'unit'>('class');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'Uniform' | 'Sports' | 'Club'>('ALL');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'class-asc' | 'name-asc' | 'name-desc' | 'id-asc' | 'gender'>('class-asc');

  // Extract all unique classes
  const classes = useMemo(() => {
    const set = new Set<string>();
    students.forEach(s => {
      if (s.class && s.class.trim()) set.add(s.class.trim());
    });
    return Array.from(set).sort();
  }, [students]);

  // Extract all unique units by category
  const unitsByCategory = useMemo(() => {
    const uniform = new Set<string>();
    const sports = new Set<string>();
    const club = new Set<string>();

    students.forEach(s => {
      if (s.uniform && s.uniform.trim()) uniform.add(s.uniform.trim());
      if (s.sports && s.sports.trim()) sports.add(s.sports.trim());
      if (s.club && s.club.trim()) club.add(s.club.trim());
    });

    return {
      uniform: Array.from(uniform).sort(),
      sports: Array.from(sports).sort(),
      club: Array.from(club).sort()
    };
  }, [students]);

  // Available units based on selectedCategory
  const availableUnits = useMemo(() => {
    if (selectedCategory === 'Uniform') return unitsByCategory.uniform;
    if (selectedCategory === 'Sports') return unitsByCategory.sports;
    if (selectedCategory === 'Club') return unitsByCategory.club;
    return Array.from(new Set([
      ...unitsByCategory.uniform,
      ...unitsByCategory.sports,
      ...unitsByCategory.club
    ])).sort();
  }, [selectedCategory, unitsByCategory]);

  // Filter students for printing
  const studentsToPrint = useMemo(() => {
    let list = [...students];

    if (printMode === 'class') {
      if (selectedClass !== 'ALL') {
        list = list.filter(s => s.class === selectedClass);
      }
    } else {
      // Print by unit
      if (selectedUnit !== 'ALL') {
        list = list.filter(s => 
          s.uniform === selectedUnit || s.sports === selectedUnit || s.club === selectedUnit
        );
      } else if (selectedCategory !== 'ALL') {
        if (selectedCategory === 'Uniform') {
          list = list.filter(s => s.uniform && s.uniform.trim() !== '');
        } else if (selectedCategory === 'Sports') {
          list = list.filter(s => s.sports && s.sports.trim() !== '');
        } else if (selectedCategory === 'Club') {
          list = list.filter(s => s.club && s.club.trim() !== '');
        }
      }
    }

    return sortStudentsList(list, sortBy);
  }, [students, printMode, selectedClass, selectedCategory, selectedUnit, sortBy]);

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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 print:p-0 print:bg-white print:static">
      
      {/* Screen view wrapper (Hidden on print) */}
      <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden print:shadow-none print:border-none print:max-w-none print:max-h-none print:w-full">
        
        {/* Modal Header (Hidden on Print) */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50 print:hidden">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                Cetak Senarai Nama Murid Kokurikulum
              </h3>
              <p className="text-xs text-slate-500">
                Pilih susunan cetakan mengikut Kelas atau Unit Kokurikulum.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-2 rounded-xl hover:bg-slate-200/60 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Controls Bar (Hidden on Print) */}
        <div className="p-4 bg-white border-b border-slate-200 space-y-3 print:hidden">
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200">
              <button
                onClick={() => {
                  setPrintMode('class');
                  setSelectedUnit('ALL');
                }}
                className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                  printMode === 'class'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
                <span>Cetak Mengikut Kelas</span>
              </button>
              <button
                onClick={() => {
                  setPrintMode('unit');
                  setSelectedClass('ALL');
                }}
                className={`px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                  printMode === 'unit'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Cetak Mengikut Unit</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500">
                Jumlah: <strong className="text-indigo-700">{studentsToPrint.length}</strong> murid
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

          {/* Filter Selectors & Sorting */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {printMode === 'class' ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600 shrink-0">Pilih Kelas:</span>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
                >
                  <option value="ALL">Semua Kelas ({students.length} murid)</option>
                  {classes.map(cls => (
                    <option key={cls} value={cls}>
                      Kelas {cls} ({students.filter(s => s.class === cls).length} murid)
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 shrink-0">Kategori:</span>
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value as any);
                      setSelectedUnit('ALL');
                    }}
                    className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
                  >
                    <option value="ALL">Semua Kategori Unit</option>
                    <option value="Uniform">Unit Beruniform</option>
                    <option value="Sports">Sukan & Permainan</option>
                    <option value="Club">Kelab & Persatuan</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-600 shrink-0">Pilih Unit:</span>
                  <select
                    value={selectedUnit}
                    onChange={(e) => setSelectedUnit(e.target.value)}
                    className="text-xs p-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium max-w-xs truncate"
                  >
                    <option value="ALL">Semua Unit ({selectedCategory === 'ALL' ? 'Keseluruhan' : selectedCategory})</option>
                    {availableUnits.map(unit => (
                      <option key={unit} value={unit}>{unit}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Susunan / Sorting Selector */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 flex items-center gap-1 shrink-0">
                <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
                <span>Susunan:</span>
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-xs p-2 rounded-xl border border-indigo-300 focus:ring-2 focus:ring-indigo-500 bg-indigo-50/50 font-bold text-indigo-950"
              >
                <option value="class-asc">Kelas (Tahun 3 &rarr; 6) &rarr; Nama A-Z</option>
                <option value="name-asc">Nama Murid (A to Z)</option>
                <option value="name-desc">Nama Murid (Z to A)</option>
                <option value="id-asc">No Matrik / ID Murid</option>
                <option value="gender">Jantina (Lelaki / Perempuan)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Printable Paper Area */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-slate-100 print:bg-white print:p-0 print:overflow-visible">
          
          <div className="max-w-3xl mx-auto bg-white p-8 rounded-xl shadow-xs border border-slate-200 print:shadow-none print:border-none print:p-0 print:max-w-none">
            
            {/* School Letterhead */}
            <div className="text-center pb-4 border-b-2 border-slate-900 mb-5">
              <h1 className="font-extrabold text-lg sm:text-xl text-slate-900 uppercase tracking-wide">
                SEKOLAH TINTA GLENMARIE
              </h1>
              <p className="text-xs text-slate-600 font-medium">
                Pusat Kokurikulum & Pembangunan Karakter Murid
              </p>
              <h2 className="font-bold text-sm sm:text-base text-slate-900 mt-2 underline uppercase">
                {printMode === 'class'
                  ? selectedClass === 'ALL'
                    ? 'SENARAI NAMA MURID MENGIKUT KELAS (KESELURUHAN)'
                    : `SENARAI NAMA MURID KELAS ${selectedClass.toUpperCase()}`
                  : selectedUnit === 'ALL'
                    ? `SENARAI REKOD AHLI KOKURIKULUM (${selectedCategory.toUpperCase()})`
                    : `SENARAI REKOD AHLI: ${selectedUnit.toUpperCase()}`
                }
              </h2>
              <div className="flex justify-between items-center text-[11px] text-slate-500 mt-2 font-medium px-2">
                <span>Tarikh Cetakan: {todayStr}</span>
                <span>Tahun: 2026</span>
                <span>Jumlah Murid: {studentsToPrint.length} Orang</span>
              </div>
            </div>

            {/* Students Table */}
            <table className="w-full text-xs text-left border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100 text-slate-900 font-bold uppercase text-[10px]">
                  <th className="border border-slate-300 p-2 text-center w-10">Bil</th>
                  <th className="border border-slate-300 p-2">Nama Penuh Murid</th>
                  <th className="border border-slate-300 p-2 text-center w-24">No ID / Matrik</th>
                  <th className="border border-slate-300 p-2 text-center w-20">Kelas</th>
                  <th className="border border-slate-300 p-2 text-center w-16">Jantina</th>
                  {printMode === 'class' ? (
                    <>
                      <th className="border border-slate-300 p-2">Unit Beruniform</th>
                      <th className="border border-slate-300 p-2">Sukan & Permainan</th>
                      <th className="border border-slate-300 p-2">Kelab & Persatuan</th>
                    </>
                  ) : (
                    <>
                      <th className="border border-slate-300 p-2">Unit Berkenaan</th>
                      <th className="border border-slate-300 p-2 text-center w-28">Jawatan / Peranan</th>
                    </>
                  )}
                  <th className="border border-slate-300 p-2 text-center w-20">Catatan</th>
                </tr>
              </thead>
              <tbody>
                {studentsToPrint.length === 0 ? (
                  <tr>
                    <td colSpan={printMode === 'class' ? 9 : 8} className="p-6 text-center text-slate-400">
                      Tiada murid dijumpai bagi kriteria yang dipilih.
                    </td>
                  </tr>
                ) : (
                  studentsToPrint.map((s, idx) => {
                    let unitRole = 'Ahli Aktif';
                    if (selectedUnit !== 'ALL') {
                      if (s.uniform === selectedUnit) unitRole = s.uniformRole || 'Ahli Aktif';
                      else if (s.sports === selectedUnit) unitRole = s.sportsRole || 'Ahli Aktif';
                      else if (s.club === selectedUnit) unitRole = s.clubRole || 'Ahli Aktif';
                    }

                    return (
                      <tr key={s.id} className="text-slate-800">
                        <td className="border border-slate-300 p-2 text-center font-medium">{idx + 1}</td>
                        <td className="border border-slate-300 p-2 font-bold">{s.name}</td>
                        <td className="border border-slate-300 p-2 text-center font-mono text-[11px]">{s.studentId || '-'}</td>
                        <td className="border border-slate-300 p-2 text-center font-medium">{s.class}</td>
                        <td className="border border-slate-300 p-2 text-center">{s.gender || '-'}</td>
                        {printMode === 'class' ? (
                          <>
                            <td className="border border-slate-300 p-2 text-[11px]">
                              {s.uniform || '-'}
                              {s.uniformRole && s.uniformRole !== 'Ahli Aktif' && ` (${s.uniformRole})`}
                            </td>
                            <td className="border border-slate-300 p-2 text-[11px]">
                              {s.sports || '-'}
                              {s.sportsRole && s.sportsRole !== 'Ahli Aktif' && ` (${s.sportsRole})`}
                            </td>
                            <td className="border border-slate-300 p-2 text-[11px]">
                              {s.club || '-'}
                              {s.clubRole && s.clubRole !== 'Ahli Aktif' && ` (${s.clubRole})`}
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="border border-slate-300 p-2 text-[11px]">
                              {selectedUnit !== 'ALL' ? selectedUnit : `${s.uniform || ''} ${s.sports || ''} ${s.club || ''}`.trim() || '-'}
                            </td>
                            <td className="border border-slate-300 p-2 text-center text-[11px] font-semibold">
                              {unitRole}
                            </td>
                          </>
                        )}
                        <td className="border border-slate-300 p-2 text-center"></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Official Signatures Section */}
            <div className="grid grid-cols-2 gap-8 pt-12 mt-8 text-xs text-slate-800 border-t border-slate-300">
              <div className="space-y-12">
                <p className="font-semibold">Disediakan Oleh:</p>
                <div>
                  <div className="border-b border-slate-800 w-48 mb-1"></div>
                  <p className="font-bold text-slate-900">Guru Penasihat Kokurikulum</p>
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
