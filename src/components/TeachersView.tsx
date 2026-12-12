import React, { useState, useMemo } from 'react';
import { Teacher, SchoolLevel } from '../types';
import { 
  UserCheck, 
  Search, 
  Mail, 
  Phone, 
  Shield, 
  Trophy, 
  Palette, 
  Award, 
  ArrowRight,
  Layers,
  LayoutGrid,
  Filter,
  Users,
  Printer,
  Plus,
  Settings
} from 'lucide-react';
import { PrintTeachersModal } from './PrintTeachersModal';

interface TeachersViewProps {
  teachers: Teacher[];
  levelFilter: SchoolLevel;
  onNavigateToAdmin?: () => void;
  onOpenAddTeacher?: () => void;
  onOpenManageUnits?: () => void;
  isAdmin?: boolean;
}

export const TeachersView: React.FC<TeachersViewProps> = ({
  teachers,
  levelFilter,
  onNavigateToAdmin,
  onOpenAddTeacher,
  onOpenManageUnits,
  isAdmin = false
}) => {
  const [viewMode, setViewMode] = useState<'by-unit' | 'all-teachers'>('by-unit');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'Uniform' | 'Sports' | 'Club'>('ALL');
  const [selectedUnit, setSelectedUnit] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // 1. Filter teachers by school level & search
  const filteredTeachers = useMemo(() => {
    let result = teachers;

    if (levelFilter !== 'ALL') {
      result = result.filter(t => t.level === 'Semua' || t.level === levelFilter);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(t =>
        t.name.toLowerCase().includes(q) ||
        t.role.toLowerCase().includes(q) ||
        (t.uniform && t.uniform.toLowerCase().includes(q)) ||
        (t.sports && t.sports.toLowerCase().includes(q)) ||
        (t.club && t.club.toLowerCase().includes(q)) ||
        (t.phone && t.phone.toLowerCase().includes(q))
      );
    }

    return result;
  }, [teachers, levelFilter, searchQuery]);

  // 2. Extract unique units across all teachers
  const allUnitsByCategory = useMemo(() => {
    const uniformUnits = new Set<string>();
    const sportsUnits = new Set<string>();
    const clubUnits = new Set<string>();

    teachers.forEach(t => {
      if (t.uniform && t.uniform.trim()) uniformUnits.add(t.uniform.trim());
      if (t.sports && t.sports.trim()) sportsUnits.add(t.sports.trim());
      if (t.club && t.club.trim()) clubUnits.add(t.club.trim());
    });

    return {
      uniform: Array.from(uniformUnits).sort(),
      sports: Array.from(sportsUnits).sort(),
      club: Array.from(clubUnits).sort()
    };
  }, [teachers]);

  // Available units for dropdown
  const dropdownUnitOptions = useMemo(() => {
    if (categoryFilter === 'Uniform') return allUnitsByCategory.uniform;
    if (categoryFilter === 'Sports') return allUnitsByCategory.sports;
    if (categoryFilter === 'Club') return allUnitsByCategory.club;
    return Array.from(new Set([
      ...allUnitsByCategory.uniform,
      ...allUnitsByCategory.sports,
      ...allUnitsByCategory.club
    ])).sort();
  }, [categoryFilter, allUnitsByCategory]);

  // 3. Group teachers by unit
  interface UnitGroup {
    unitName: string;
    category: 'Unit Beruniform' | 'Sukan & Permainan' | 'Kelab & Persatuan';
    teachers: { teacher: Teacher; specificRole: string }[];
  }

  const groupedByUnit = useMemo(() => {
    const map: Record<string, UnitGroup> = {};

    filteredTeachers.forEach(t => {
      // Check Uniform
      if ((categoryFilter === 'ALL' || categoryFilter === 'Uniform') && t.uniform && t.uniform.trim()) {
        const u = t.uniform.trim();
        if (selectedUnit === 'ALL' || selectedUnit === u) {
          const key = `[Uniform] ${u}`;
          if (!map[key]) {
            map[key] = { unitName: u, category: 'Unit Beruniform', teachers: [] };
          }
          map[key].teachers.push({ teacher: t, specificRole: t.role || 'Guru Penasihat' });
        }
      }

      // Check Sports
      if ((categoryFilter === 'ALL' || categoryFilter === 'Sports') && t.sports && t.sports.trim()) {
        const s = t.sports.trim();
        if (selectedUnit === 'ALL' || selectedUnit === s) {
          const key = `[Sports] ${s}`;
          if (!map[key]) {
            map[key] = { unitName: s, category: 'Sukan & Permainan', teachers: [] };
          }
          map[key].teachers.push({ teacher: t, specificRole: t.role || 'Guru Penasihat' });
        }
      }

      // Check Club
      if ((categoryFilter === 'ALL' || categoryFilter === 'Club') && t.club && t.club.trim()) {
        const c = t.club.trim();
        if (selectedUnit === 'ALL' || selectedUnit === c) {
          const key = `[Club] ${c}`;
          if (!map[key]) {
            map[key] = { unitName: c, category: 'Kelab & Persatuan', teachers: [] };
          }
          map[key].teachers.push({ teacher: t, specificRole: t.role || 'Guru Penasihat' });
        }
      }
    });

    return Object.values(map).sort((a, b) => a.unitName.localeCompare(b.unitName));
  }, [filteredTeachers, categoryFilter, selectedUnit]);

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Control Card - Bento Grid Style */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-indigo-600" />
            <span>Senarai Guru Penasihat Kokurikulum Sekolah Tinta</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Susun dan pantau senarai guru penasihat mengikut pecahan unit kokurikulum atau paparan individu.
          </p>
        </div>

        {/* Actions Bar: View Mode Toggle & Print Button */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {onOpenAddTeacher && (
            <button
              onClick={onOpenAddTeacher}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
              title="Daftar guru penasihat baharu"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Guru</span>
            </button>
          )}

          {isAdmin && onOpenManageUnits && (
            <button
              onClick={onOpenManageUnits}
              className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
              title="Urus senarai pilihan dropdown bagi unit kokurikulum"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Urus Unit (Admin)</span>
            </button>
          )}

          <button
            onClick={() => setIsPrintModalOpen(true)}
            className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 shadow-xs cursor-pointer"
            title="Cetak senarai guru penasihat kokurikulum"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Senarai Guru</span>
          </button>

          <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-bold border border-slate-200">
            <button
              onClick={() => setViewMode('by-unit')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'by-unit'
                  ? 'bg-white shadow-xs text-indigo-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>1. Susun Mengikut Unit</span>
            </button>
            <button
              onClick={() => setViewMode('all-teachers')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'all-teachers'
                  ? 'bg-white shadow-xs text-indigo-700 font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>2. Senarai Semua Guru</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
        {/* Category Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <span className="font-bold text-slate-400 text-xs shrink-0 uppercase tracking-wider">Kategori:</span>
          <button
            onClick={() => {
              setCategoryFilter('ALL');
              setSelectedUnit('ALL');
            }}
            className={`px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer ${
              categoryFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Semua Unit
          </button>
          <button
            onClick={() => {
              setCategoryFilter('Uniform');
              setSelectedUnit('ALL');
            }}
            className={`px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              categoryFilter === 'Uniform'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Unit Beruniform</span>
          </button>
          <button
            onClick={() => {
              setCategoryFilter('Sports');
              setSelectedUnit('ALL');
            }}
            className={`px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              categoryFilter === 'Sports'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Sukan & Permainan</span>
          </button>
          <button
            onClick={() => {
              setCategoryFilter('Club');
              setSelectedUnit('ALL');
            }}
            className={`px-3 py-1.5 rounded-xl font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
              categoryFilter === 'Club'
                ? 'bg-purple-700 text-white shadow-xs'
                : 'bg-purple-50 text-purple-800 hover:bg-purple-100'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>Kelab & Persatuan</span>
          </button>
        </div>

        {/* Search & Unit Dropdown */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
          <div className="relative sm:col-span-7">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama guru, jawatan, atau unit penasihat..."
              className="w-full text-xs sm:text-sm pl-10 pr-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white transition"
            />
          </div>

          <div className="sm:col-span-5 flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-400 shrink-0" />
            <select
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
              className="w-full text-xs p-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 font-medium"
            >
              <option value="ALL">Semua Pilihan Unit (Keseluruhan)</option>
              {dropdownUnitOptions.map(unit => (
                <option key={unit} value={unit}>Unit: {unit}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredTeachers.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-dashed border-slate-300 text-center space-y-4 max-w-lg mx-auto shadow-xs">
          <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800 text-sm">Tiada Rekod Guru Ditemui</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto leading-relaxed">
              Tiada guru penasihat yang sepadan dengan carian atau penapis anda. Sila muat naik fail Excel senarai guru di Dashboard Admin jika data belum dimasukkan.
            </p>
          </div>
          {onNavigateToAdmin && (
            <button
              onClick={onNavigateToAdmin}
              className="inline-flex items-center gap-2 bg-indigo-900 hover:bg-indigo-800 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer shadow-xs"
            >
              <span>Buka Dashboard Admin (Upload Excel Guru)</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      ) : viewMode === 'by-unit' ? (
        /* MODE 1: SUSUN MENGIKUT UNIT (GROUPED BY UNIT) */
        <div className="space-y-4">
          {groupedByUnit.length === 0 ? (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
              Tiada guru dijumpai bagi unit yang dipilih.
            </div>
          ) : (
            groupedByUnit.map((group) => {
              const isUniform = group.category === 'Unit Beruniform';
              const isSports = group.category === 'Sukan & Permainan';

              return (
                <div 
                  key={group.unitName}
                  className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden transition hover:border-slate-300"
                >
                  {/* Unit Group Header */}
                  <div className={`p-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    isUniform 
                      ? 'bg-emerald-50/70 border-emerald-100 text-emerald-950' 
                      : isSports 
                        ? 'bg-amber-50/70 border-amber-100 text-amber-950'
                        : 'bg-purple-50/70 border-purple-100 text-purple-950'
                  }`}>
                    <div className="flex items-center space-x-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-2xs ${
                        isUniform
                          ? 'bg-emerald-600 text-white'
                          : isSports
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-purple-600 text-white'
                      }`}>
                        {isUniform ? <Shield className="w-5 h-5" /> : isSports ? <Trophy className="w-5 h-5" /> : <Palette className="w-5 h-5" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-bold tracking-wider opacity-75">
                            {group.category}
                          </span>
                        </div>
                        <h3 className="font-bold text-sm sm:text-base leading-tight">
                          {group.unitName}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className="text-xs font-bold bg-white/80 border border-slate-200/80 px-3 py-1 rounded-full text-slate-800 shadow-2xs flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-500" />
                        <span>{group.teachers.length} Guru Penasihat</span>
                      </span>
                    </div>
                  </div>

                  {/* List of Teachers Under This Unit */}
                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {group.teachers.map(({ teacher, specificRole }) => {
                      const isCoordinator = teacher.role.toLowerCase().includes('penyelaras') || teacher.role.toLowerCase().includes('ketua');

                      return (
                        <div 
                          key={teacher.id}
                          className="bg-slate-50 hover:bg-indigo-50/40 p-3.5 rounded-xl border border-slate-200/90 transition flex flex-col justify-between space-y-2.5"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug">
                                {teacher.name}
                              </h4>
                              {isCoordinator && (
                                <span className="bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0">
                                  Ketua / Penyelaras
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                              <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                                ID: {teacher.id}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-indigo-800">
                                {specificRole}
                              </span>
                              <span className="text-[10px] font-medium text-slate-500 bg-slate-200/70 px-1.5 py-0.5 rounded">
                                {teacher.level === 'Semua' ? 'Rendah & Menengah' : `Sekolah ${teacher.level}`}
                              </span>
                            </div>
                          </div>

                          {/* Contact Info */}
                          {(teacher.phone || teacher.email) && (
                            <div className="pt-2 border-t border-slate-200/70 flex flex-col gap-1 text-[11px] text-slate-500">
                              {teacher.phone && (
                                <div className="flex items-center gap-1 text-slate-700 font-mono">
                                  <Phone className="w-3 h-3 text-indigo-600" />
                                  <span>{teacher.phone}</span>
                                </div>
                              )}
                              {teacher.email && (
                                <div className="flex items-center gap-1 truncate text-slate-500" title={teacher.email}>
                                  <Mail className="w-3 h-3 text-slate-400" />
                                  <span className="truncate">{teacher.email}</span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* MODE 2: SENARAI SEMUA GURU (ALL TEACHERS CARDS) */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTeachers.map((t) => {
            const isCoordinator = t.role.toLowerCase().includes('penyelaras') || t.role.toLowerCase().includes('ketua');
            return (
              <div
                key={t.id}
                className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-sm transition flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base shrink-0 ${
                        isCoordinator
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                      }`}>
                        {isCoordinator ? <Award className="w-5 h-5 text-amber-600" /> : <UserCheck className="w-5 h-5 text-indigo-600" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-xs sm:text-sm text-slate-900 leading-snug">{t.name}</h4>
                        <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                            ID: {t.id}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            t.level === 'Semua'
                              ? 'bg-purple-100 text-purple-800'
                              : t.level === 'Rendah'
                              ? 'bg-teal-100 text-teal-800'
                              : 'bg-indigo-100 text-indigo-800'
                          }`}>
                            {t.level === 'Semua' ? 'Rendah & Menengah' : `Sekolah ${t.level}`}
                          </span>
                          <span className="text-[10px] text-slate-500 font-semibold">{t.role}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Units assigned */}
                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-medium flex items-center gap-1 shrink-0">
                        <Shield className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Uniform:</span>
                      </span>
                      <span className="font-bold text-slate-800 text-right">{t.uniform || '-'}</span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-medium flex items-center gap-1 shrink-0">
                        <Trophy className="w-3.5 h-3.5 text-amber-500" />
                        <span>Sukan:</span>
                      </span>
                      <span className="font-bold text-slate-800 text-right">{t.sports || '-'}</span>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500 font-medium flex items-center gap-1 shrink-0">
                        <Palette className="w-3.5 h-3.5 text-purple-600" />
                        <span>Kelab:</span>
                      </span>
                      <span className="font-bold text-slate-800 text-right">{t.club || '-'}</span>
                    </div>
                  </div>
                </div>

                {/* Contact Footer */}
                {(t.email || t.phone) && (
                  <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 gap-2 bg-slate-50 p-2.5 rounded-xl">
                    {t.email && (
                      <span className="flex items-center gap-1 truncate" title={t.email}>
                        <Mail className="w-3 h-3 text-slate-400" />
                        <span className="truncate">{t.email}</span>
                      </span>
                    )}
                    {t.phone && (
                      <span className="flex items-center gap-1 font-mono font-medium text-slate-700">
                        <Phone className="w-3 h-3 text-indigo-600" />
                        <span>{t.phone}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Print Teachers Modal */}
      <PrintTeachersModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        teachers={teachers}
        currentLevelFilter={levelFilter}
      />
    </div>
  );
};
