import React, { useState, useMemo, useEffect } from 'react';
import { Student, Teacher, SchoolLevel, CoCuMasterUnits } from '../types';
import { 
  Users, 
  Award, 
  Search, 
  Save, 
  Printer, 
  Download, 
  UserPlus, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle,
  Filter,
  Trash2,
  Edit3,
  Check,
  Shield,
  Palette,
  Trophy,
  ArrowUpDown,
  BookOpen
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { PrintCommitteeModal, getPajskRolePoints } from './PrintCommitteeModal';

interface CommitteeViewProps {
  students: Student[];
  teachers: Teacher[];
  levelFilter: SchoolLevel;
  onUpdateStudents: (updatedStudents: Student[]) => void;
  onShowToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  academicYear?: string;
  schoolName?: string;
  badgeText?: string;
  masterUnits?: CoCuMasterUnits;
}

// Senarai jawatan standard dan markah PAJSK mengikut format rasmi (Rujuk Panduan Pentaksiran PAJSK KPM)
export const PAJSK_STANDARD_ROLES = [
  // 10 Markah
  { label: 'Pengerusi (10m)', value: 'Pengerusi', marks: 10, group: 'Jawatan (10 Markah)' },
  { label: 'Ketua Rumah (10m)', value: 'Ketua Rumah', marks: 10, group: 'Jawatan (10 Markah)' },
  { label: 'Kapten Pasukan (10m)', value: 'Kapten Pasukan', marks: 10, group: 'Jawatan (10 Markah)' },

  // 8 Markah
  { label: 'Naib Pengerusi (8m)', value: 'Naib Pengerusi', marks: 8, group: 'Jawatan (8 Markah)' },
  { label: 'Penolong Kapten (8m)', value: 'Penolong Kapten', marks: 8, group: 'Jawatan (8 Markah)' },
  { label: 'Penolong Ketua Rumah (8m)', value: 'Penolong Ketua Rumah', marks: 8, group: 'Jawatan (8 Markah)' },
  { label: 'Setiausaha (8m)', value: 'Setiausaha', marks: 8, group: 'Jawatan (8 Markah)' },
  { label: 'Bendahari (8m)', value: 'Bendahari', marks: 8, group: 'Jawatan (8 Markah)' },

  // 6 Markah
  { label: 'Penolong Setiausaha (6m)', value: 'Penolong Setiausaha', marks: 6, group: 'Jawatan (6 Markah)' },
  { label: 'Penolong Bendahari (6m)', value: 'Penolong Bendahari', marks: 6, group: 'Jawatan (6 Markah)' },
  { label: 'Ahli Jawatankuasa (6m)', value: 'Ahli Jawatankuasa', marks: 6, group: 'Jawatan (6 Markah)' },

  // 4 Markah
  { label: 'Ahli Aktif (4m)', value: 'Ahli Aktif', marks: 4, group: 'Jawatan (4 Markah)' },
  { label: 'Ahli Berdaftar (4m)', value: 'Ahli Berdaftar', marks: 4, group: 'Jawatan (4 Markah)' },

  // Pilihan Tersuai (Custom)
  { label: '✍️ Lain-lain (Taip Sendiri / Jawatan Khusus)...', value: '__CUSTOM__', marks: 0, group: 'Pilihan Tersuai' }
];

export const CommitteeView: React.FC<CommitteeViewProps> = ({
  students,
  teachers,
  levelFilter,
  onUpdateStudents,
  onShowToast,
  academicYear = '2026',
  schoolName = 'Sekolah Tinta',
  badgeText = 'BDAH003',
  masterUnits = { uniforms: [], sports: [], clubs: [] }
}) => {
  // Category selection
  const [selectedCategory, setSelectedCategory] = useState<'Unit Beruniform' | 'Kelab & Persatuan' | 'Sukan & Permainan'>('Unit Beruniform');
  
  // Selected unit within category
  const [selectedUnit, setSelectedUnit] = useState<string>('');

  // Search and filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'AJK_ONLY' | 'MEMBERS_ONLY'>('ALL');

  // Local draft mapping: studentId -> role string
  const [roleDrafts, setRoleDrafts] = useState<Record<string, string>>({});
  
  // Custom text input state for students who chose __CUSTOM__ or have non-standard roles
  // studentId -> custom text string
  const [customRoleInputs, setCustomRoleInputs] = useState<Record<string, string>>({});

  // Has unsaved changes
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Print modal state
  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);

  // Add student modal state
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState<boolean>(false);
  const [studentToAddId, setStudentToAddId] = useState<string>('');
  const [roleForNewStudent, setRoleForNewStudent] = useState<string>('Ahli Biasa');
  const [customRoleForNewStudent, setCustomRoleForNewStudent] = useState<string>('');
  const [addStudentSearch, setAddStudentSearch] = useState<string>('');

  // Collect all unique units by category (from Master Admin masterUnits + any real student/teacher data)
  const availableUnits = useMemo(() => {
    const set = new Set<string>();

    // 1. Dari masterUnits yang dimasukkan oleh Master Admin
    if (masterUnits) {
      if (selectedCategory === 'Unit Beruniform' && Array.isArray(masterUnits.uniforms)) {
        masterUnits.uniforms.forEach(u => u && u.trim() && set.add(u.trim()));
      } else if (selectedCategory === 'Kelab & Persatuan' && Array.isArray(masterUnits.clubs)) {
        masterUnits.clubs.forEach(u => u && u.trim() && set.add(u.trim()));
      } else if (selectedCategory === 'Sukan & Permainan' && Array.isArray(masterUnits.sports)) {
        masterUnits.sports.forEach(u => u && u.trim() && set.add(u.trim()));
      }
    }

    // 2. Dari data murid
    students.forEach(s => {
      if (selectedCategory === 'Unit Beruniform' && s.uniform && s.uniform.trim() && s.uniform !== '-') {
        set.add(s.uniform.trim());
      } else if (selectedCategory === 'Kelab & Persatuan' && s.club && s.club.trim() && s.club !== '-') {
        set.add(s.club.trim());
      } else if (selectedCategory === 'Sukan & Permainan' && s.sports && s.sports.trim() && s.sports !== '-') {
        set.add(s.sports.trim());
      }
    });

    return Array.from(set).sort();
  }, [students, selectedCategory, masterUnits]);

  // Set default selected unit when category changes or initial load
  useEffect(() => {
    if (availableUnits.length > 0) {
      if (!selectedUnit || !availableUnits.includes(selectedUnit)) {
        setSelectedUnit(availableUnits[0]);
      }
    } else {
      setSelectedUnit('');
    }
  }, [availableUnits, selectedUnit]);

  // Helper to extract a student's current role for the current selectedCategory
  const getStudentCurrentRole = (s: Student): string => {
    if (selectedCategory === 'Unit Beruniform') {
      return s.uniformRole || 'Ahli Biasa';
    } else if (selectedCategory === 'Kelab & Persatuan') {
      return s.clubRole || 'Ahli Biasa';
    } else {
      return s.sportsRole || 'Ahli Biasa';
    }
  };

  // Check if a student belongs to the selected unit
  const isStudentInSelectedUnit = (s: Student): boolean => {
    if (!selectedUnit) return false;
    if (selectedCategory === 'Unit Beruniform') {
      return s.uniform === selectedUnit;
    } else if (selectedCategory === 'Kelab & Persatuan') {
      return s.club === selectedUnit;
    } else {
      return s.sports === selectedUnit;
    }
  };

  // Initialize draft roles whenever selectedUnit, selectedCategory, or students change
  useEffect(() => {
    if (!selectedUnit) return;

    const initialDrafts: Record<string, string> = {};
    const initialCustoms: Record<string, string> = {};

    students.forEach(s => {
      if (isStudentInSelectedUnit(s)) {
        const currentRole = getStudentCurrentRole(s);
        initialDrafts[s.id] = currentRole;

        // If the role is not one of the standard values (excluding __CUSTOM__), record it as custom
        const isStandard = PAJSK_STANDARD_ROLES.some(opt => opt.value !== '__CUSTOM__' && opt.value.toLowerCase() === currentRole.toLowerCase());
        if (!isStandard && currentRole) {
          initialCustoms[s.id] = currentRole;
        }
      }
    });

    setRoleDrafts(initialDrafts);
    setCustomRoleInputs(initialCustoms);
    setHasUnsavedChanges(false);
  }, [selectedUnit, selectedCategory, students]);

  // Filter students belonging to this unit
  const unitStudents = useMemo(() => {
    if (!selectedUnit) return [];

    let list = students.filter(s => isStudentInSelectedUnit(s));

    // School level filter
    if (levelFilter !== 'ALL') {
      list = list.filter(s => s.level === levelFilter);
    }

    // Role filter (6 markah ke atas adalah AJK/Pemimpin)
    if (roleFilter === 'AJK_ONLY') {
      list = list.filter(s => {
        const r = roleDrafts[s.id] || getStudentCurrentRole(s);
        return getPajskRolePoints(r) >= 6;
      });
    } else if (roleFilter === 'MEMBERS_ONLY') {
      list = list.filter(s => {
        const r = roleDrafts[s.id] || getStudentCurrentRole(s);
        return getPajskRolePoints(r) < 6;
      });
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(s => {
        const r = roleDrafts[s.id] || getStudentCurrentRole(s);
        return (
          s.name.toLowerCase().includes(q) ||
          s.class.toLowerCase().includes(q) ||
          (s.studentId && s.studentId.toLowerCase().includes(q)) ||
          r.toLowerCase().includes(q)
        );
      });
    }

    // Sort by role hierarchy then name
    return list.sort((a, b) => {
      const roleA = roleDrafts[a.id] || getStudentCurrentRole(a);
      const roleB = roleDrafts[b.id] || getStudentCurrentRole(b);
      const ptsA = getPajskRolePoints(roleA);
      const ptsB = getPajskRolePoints(roleB);
      if (ptsA !== ptsB) return ptsB - ptsA;
      const classComp = a.class.localeCompare(b.class);
      if (classComp !== 0) return classComp;
      return a.name.localeCompare(b.name);
    });
  }, [students, selectedUnit, selectedCategory, levelFilter, roleFilter, searchQuery, roleDrafts]);

  // Advisor teachers for this unit
  const advisorTeachers = useMemo(() => {
    if (!selectedUnit) return [];
    return teachers.filter(t => 
      t.uniform === selectedUnit || 
      t.club === selectedUnit || 
      t.sports === selectedUnit
    );
  }, [teachers, selectedUnit]);

  // Statistics for this unit
  const stats = useMemo(() => {
    const allMembers = students.filter(s => isStudentInSelectedUnit(s));
    let leadersCount = 0;
    let normalMembersCount = 0;

    allMembers.forEach(s => {
      const r = roleDrafts[s.id] || getStudentCurrentRole(s);
      if (getPajskRolePoints(r) >= 6) {
        leadersCount++;
      } else {
        normalMembersCount++;
      }
    });

    // Key roles
    const pengerusi = allMembers.find(s => {
      const r = (roleDrafts[s.id] || getStudentCurrentRole(s)).toLowerCase();
      return (r.includes('pengerusi') || r.includes('ketua rumah') || r.includes('kapten') || r.includes('presiden')) && !r.includes('naib') && !r.includes('penolong');
    });

    const timbalan = allMembers.find(s => {
      const r = (roleDrafts[s.id] || getStudentCurrentRole(s)).toLowerCase();
      return r.includes('naib') || r.includes('timbalan') || r.includes('penolong kapten') || r.includes('penolong ketua rumah');
    });

    const setiausaha = allMembers.find(s => {
      const r = (roleDrafts[s.id] || getStudentCurrentRole(s)).toLowerCase();
      return r.includes('setiausaha') && !r.includes('penolong');
    });

    const bendahari = allMembers.find(s => {
      const r = (roleDrafts[s.id] || getStudentCurrentRole(s)).toLowerCase();
      return r.includes('bendahari') && !r.includes('penolong');
    });

    return {
      total: allMembers.length,
      leaders: leadersCount,
      members: normalMembersCount,
      pengerusi: pengerusi ? `${pengerusi.name} (${pengerusi.class})` : 'Belum Dilantik',
      timbalan: timbalan ? `${timbalan.name} (${timbalan.class})` : 'Belum Dilantik',
      setiausaha: setiausaha ? `${setiausaha.name} (${setiausaha.class})` : 'Belum Dilantik',
      bendahari: bendahari ? `${bendahari.name} (${bendahari.class})` : 'Belum Dilantik'
    };
  }, [students, selectedUnit, selectedCategory, roleDrafts]);

  // Handle changing a student's role from the dropdown
  const handleSelectRoleChange = (studentId: string, value: string) => {
    if (value === '__CUSTOM__') {
      // Teacher wants to type a custom role
      setRoleDrafts(prev => ({ ...prev, [studentId]: '__CUSTOM__' }));
      setCustomRoleInputs(prev => ({ ...prev, [studentId]: prev[studentId] || '' }));
      setHasUnsavedChanges(true);
    } else {
      // Standard dropdown role selected
      setRoleDrafts(prev => ({ ...prev, [studentId]: value }));
      setHasUnsavedChanges(true);
    }
  };

  // Handle typing a custom role in the text input
  const handleCustomRoleInputChange = (studentId: string, customValue: string) => {
    setCustomRoleInputs(prev => ({ ...prev, [studentId]: customValue }));
    setRoleDrafts(prev => ({ ...prev, [studentId]: customValue }));
    setHasUnsavedChanges(true);
  };

  // Save all changes to master students list
  const handleSaveAllRoles = () => {
    if (!selectedUnit) return;

    const updated = students.map(s => {
      if (isStudentInSelectedUnit(s)) {
        // Find assigned role
        let assignedRole = roleDrafts[s.id];
        if (assignedRole === '__CUSTOM__') {
          assignedRole = customRoleInputs[s.id]?.trim() || 'Ahli Biasa';
        } else if (!assignedRole) {
          assignedRole = getStudentCurrentRole(s);
        }

        if (selectedCategory === 'Unit Beruniform') {
          return { ...s, uniformRole: assignedRole };
        } else if (selectedCategory === 'Kelab & Persatuan') {
          return { ...s, clubRole: assignedRole };
        } else {
          return { ...s, sportsRole: assignedRole };
        }
      }
      return s;
    });

    onUpdateStudents(updated);
    setHasUnsavedChanges(false);
    onShowToast(`Semua jawatan AJK untuk ${selectedUnit} berjaya disimpan!`, 'success');
  };

  // Remove a student from this unit
  const handleRemoveFromUnit = (studentId: string) => {
    const student = students.find(s => s.id === studentId);
    if (!student) return;

    const updated = students.map(s => {
      if (s.id === studentId) {
        if (selectedCategory === 'Unit Beruniform') {
          return { ...s, uniform: '', uniformRole: '' };
        } else if (selectedCategory === 'Kelab & Persatuan') {
          return { ...s, club: '', clubRole: '' };
        } else {
          return { ...s, sports: '', sportsRole: '' };
        }
      }
      return s;
    });

    onUpdateStudents(updated);
    onShowToast(`${student.name} telah dikeluarkan dari ${selectedUnit}.`, 'info');
  };

  // Add existing student into this unit
  const handleAddStudentToUnit = () => {
    if (!studentToAddId || !selectedUnit) return;

    let roleToAssign = roleForNewStudent;
    if (roleToAssign === '__CUSTOM__') {
      roleToAssign = customRoleForNewStudent.trim() || 'Ahli Biasa';
    }

    const updated = students.map(s => {
      if (s.id === studentToAddId) {
        if (selectedCategory === 'Unit Beruniform') {
          return { ...s, uniform: selectedUnit, uniformRole: roleToAssign };
        } else if (selectedCategory === 'Kelab & Persatuan') {
          return { ...s, club: selectedUnit, clubRole: roleToAssign };
        } else {
          return { ...s, sports: selectedUnit, sportsRole: roleToAssign };
        }
      }
      return s;
    });

    onUpdateStudents(updated);
    setIsAddStudentModalOpen(false);
    setStudentToAddId('');
    setRoleForNewStudent('Ahli Biasa');
    setCustomRoleForNewStudent('');
    onShowToast(`Murid berjaya didaftarkan ke ${selectedUnit}!`, 'success');
  };

  // Export current unit committee to Excel (.xlsx)
  const handleExportExcel = () => {
    if (!selectedUnit) return;

    const allMembers = students.filter(s => isStudentInSelectedUnit(s));
    
    // Sort by hierarchy
    const sorted = [...allMembers].sort((a, b) => {
      const roleA = roleDrafts[a.id] || getStudentCurrentRole(a);
      const roleB = roleDrafts[b.id] || getStudentCurrentRole(b);
      const ptsA = getPajskRolePoints(roleA);
      const ptsB = getPajskRolePoints(roleB);
      if (ptsA !== ptsB) return ptsB - ptsA;
      return a.class.localeCompare(b.class);
    });

    const exportData = sorted.map((s, idx) => {
      const role = roleDrafts[s.id] || getStudentCurrentRole(s);
      const points = getPajskRolePoints(role);
      return {
        'Bil': idx + 1,
        'Kategori': selectedCategory,
        'Nama Unit': selectedUnit,
        'Nama Murid': s.name,
        'Kelas': s.class,
        'Peringkat Sekolah': s.level === 'Rendah' ? 'Sekolah Rendah' : 'Sekolah Menengah',
        'No Matrik / ID': s.studentId || '-',
        'Jawatan AJK': role,
        'Markah Elemen Jawatan (PAJSK)': points,
        'Sesi Persekolahan': academicYear
      };
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Senarai AJK');
    XLSX.writeFile(wb, `Senarai_AJK_${selectedUnit.replace(/[^a-zA-Z0-9]/g, '_')}_${academicYear}.xlsx`);
    onShowToast(`Fail Excel senarai AJK ${selectedUnit} berjaya dimuat turun!`, 'success');
  };

  // Students available to be added (not currently in this unit)
  const candidateStudentsToAdd = useMemo(() => {
    if (!selectedUnit) return [];
    let list = students.filter(s => !isStudentInSelectedUnit(s));
    
    if (levelFilter !== 'ALL') {
      list = list.filter(s => s.level === levelFilter);
    }

    if (addStudentSearch.trim()) {
      const q = addStudentSearch.toLowerCase().trim();
      list = list.filter(s => s.name.toLowerCase().includes(q) || s.class.toLowerCase().includes(q));
    }

    return list.slice(0, 100); // top 100
  }, [students, selectedUnit, selectedCategory, levelFilter, addStudentSearch]);

  return (
    <div className="space-y-6">
      
      {/* Top Header Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="p-3 bg-amber-500/10 text-amber-700 rounded-2xl border border-amber-200 shadow-xs">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Pengisian Ahli Jawatankuasa (AJK) Unit
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                  PAJSK KPM
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
                Tetapkan dan kemas kini jawatan murid bagi setiap unit beruniform, kelab persatuan, dan sukan permainan mengikut garis panduan skor PAJSK KPM. Jika jawatan tiada dalam senarai, pilih <strong>Lain-lain</strong> untuk taip sendiri.
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsPrintModalOpen(true)}
              disabled={!selectedUnit || unitStudents.length === 0}
              className="inline-flex items-center px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Printer className="w-4 h-4 mr-1.5 text-slate-600" />
              Cetak Carta AJK
            </button>

            <button
              onClick={handleExportExcel}
              disabled={!selectedUnit || unitStudents.length === 0}
              className="inline-flex items-center px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-300 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              <Download className="w-4 h-4 mr-1.5 text-emerald-600" />
              Eksport Excel
            </button>

            <button
              onClick={handleSaveAllRoles}
              disabled={!hasUnsavedChanges}
              className={`inline-flex items-center px-4 py-2 text-xs font-black rounded-xl transition-all shadow-sm cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950 animate-pulse ring-2 ring-amber-400'
                  : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
              }`}
            >
              <Save className="w-4 h-4 mr-1.5" />
              {hasUnsavedChanges ? 'Simpan Perubahan AJK' : 'Semua Telah Disimpan'}
            </button>
          </div>
        </div>

        {/* Category Navigation Pills */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedCategory('Unit Beruniform')}
            className={`flex items-center px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              selectedCategory === 'Unit Beruniform'
                ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-200 ring-2 ring-amber-400/50'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <Shield className="w-4 h-4 mr-2" />
            Unit Beruniform
          </button>

          <button
            onClick={() => setSelectedCategory('Kelab & Persatuan')}
            className={`flex items-center px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              selectedCategory === 'Kelab & Persatuan'
                ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-200 ring-2 ring-amber-400/50'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <Palette className="w-4 h-4 mr-2" />
            Kelab & Persatuan
          </button>

          <button
            onClick={() => setSelectedCategory('Sukan & Permainan')}
            className={`flex items-center px-4 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              selectedCategory === 'Sukan & Permainan'
                ? 'bg-amber-500 text-slate-950 shadow-sm shadow-amber-200 ring-2 ring-amber-400/50'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <Trophy className="w-4 h-4 mr-2" />
            Sukan & Permainan
          </button>
        </div>

        {/* Unit Selection Dropdown & Controls */}
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="flex-1 flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
            <label className="text-xs font-black uppercase text-slate-700 whitespace-nowrap">
              Pilih Unit:
            </label>
            <select
              value={selectedUnit}
              onChange={(e) => setSelectedUnit(e.target.value)}
              className="w-full sm:max-w-md px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-black text-slate-900 shadow-xs focus:ring-2 focus:ring-amber-500 focus:outline-hidden cursor-pointer"
            >
              {availableUnits.length === 0 ? (
                <option value="">-- Belum ada unit didaftarkan oleh Master Admin --</option>
              ) : (
                availableUnits.map(unit => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsAddStudentModalOpen(true)}
              disabled={!selectedUnit}
              className="inline-flex items-center px-3.5 py-2.5 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-xl border border-slate-300 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4 mr-1.5 text-amber-600" />
              + Tambah Murid ke Unit Ini
            </button>
          </div>
        </div>

        {availableUnits.length === 0 && (
          <div className="mt-3 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Tiada unit didaftarkan bagi kategori ini. Master Admin boleh memasukkan senarai unit rasmi melalui <strong>Panel Kawalan Master Admin &gt; Urus &amp; Masukkan Unit (Dropdown)</strong> atau menyegerakkan Google Sheets.</span>
          </div>
        )}
      </div>

      {/* Overview Cards for Selected Unit */}
      {selectedUnit && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Jumlah Murid Berdaftar
            </span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-black text-slate-900">{stats.total}</span>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                {stats.members} Ahli Biasa
              </span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-amber-200 bg-amber-50/20 shadow-xs">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
              Jawatan AJK Terisi (≥5m)
            </span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-2xl font-black text-amber-900">{stats.leaders}</span>
              <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                Elemen Jawatan
              </span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Pengerusi / Presiden
            </span>
            <div className="mt-1">
              <span className="text-xs font-black text-slate-900 block truncate" title={stats.pengerusi}>
                {stats.pengerusi}
              </span>
              <span className="text-[10px] text-slate-500 block truncate" title={stats.timbalan}>
                Timbalan: {stats.timbalan}
              </span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Guru Penasihat Unit
            </span>
            <div className="mt-1">
              {advisorTeachers.length > 0 ? (
                <span className="text-xs font-black text-slate-900 block truncate" title={advisorTeachers.map(t => t.name).join(', ')}>
                  {advisorTeachers[0].name} {advisorTeachers.length > 1 ? `(+${advisorTeachers.length - 1} guru)` : ''}
                </span>
              ) : (
                <span className="text-xs text-slate-400 italic block">Tiada guru direkodkan</span>
              )}
              <span className="text-[10px] text-slate-500 block truncate">
                Setiausaha: {stats.setiausaha}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Student List Table Card */}
      <div className="bg-white rounded-2xl shadow-xs border border-slate-200 overflow-hidden">
        
        {/* Table Filters & Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/50 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-black text-slate-900 text-sm tracking-tight">
              Senarai Murid & Jawatan: <span className="text-amber-700">{selectedUnit || 'Sila Pilih Unit'}</span>
            </span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-800">
              {unitStudents.length} murid
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative w-full sm:w-60">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari murid atau kelas..."
                className="w-full pl-8.5 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
              />
            </div>

            {/* Role Filter */}
            <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-300 text-xs">
              <button
                onClick={() => setRoleFilter('ALL')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  roleFilter === 'ALL' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setRoleFilter('AJK_ONLY')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  roleFilter === 'AJK_ONLY' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                AJK Sahaja (≥5m)
              </button>
              <button
                onClick={() => setRoleFilter('MEMBERS_ONLY')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  roleFilter === 'MEMBERS_ONLY' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Ahli Biasa
              </button>
            </div>
          </div>
        </div>

        {/* Informative Guidance Banner */}
        <div className="px-4 py-2.5 bg-amber-50/60 border-b border-amber-200/60 flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center space-x-2">
            <HelpCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Panduan Guru:</strong> Pilih jawatan mengikut senarai dropdown PAJSK. Jika jawatan yang dikehendaki tiada dalam senarai, pilih <strong>✍️ Lain-lain (Taip Sendiri)</strong> dan taip nama jawatan tersebut dalam kotak teks yang disediakan.
            </span>
          </div>
          {hasUnsavedChanges && (
            <span className="font-extrabold text-amber-800 bg-amber-200/80 px-2 py-0.5 rounded-md text-[11px] animate-pulse">
              Ada perubahan belum disimpan
            </span>
          )}
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-black uppercase tracking-wider text-[10px]">
                <th className="py-3 px-4 text-center w-12">Bil</th>
                <th className="py-3 px-4">Nama Murid</th>
                <th className="py-3 px-4 text-center w-28">Kelas</th>
                <th className="py-3 px-4 text-center w-28">Peringkat</th>
                <th className="py-3 px-4 min-w-[320px]">Jawatan AJK (Dropdown & Taip Sendiri)</th>
                <th className="py-3 px-4 text-center w-28">Skor PAJSK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {unitStudents.length > 0 ? (
                unitStudents.map((student, idx) => {
                  const currentDraft = roleDrafts[student.id] !== undefined ? roleDrafts[student.id] : getStudentCurrentRole(student);
                  
                  // Determine if the current role is in the standard preset list
                  const matchingPreset = PAJSK_STANDARD_ROLES.find(
                    opt => opt.value !== '__CUSTOM__' && opt.value.toLowerCase() === currentDraft.toLowerCase()
                  );

                  const isCustomSelected = currentDraft === '__CUSTOM__' || (!matchingPreset && currentDraft !== '');
                  const currentPoints = getPajskRolePoints(currentDraft);

                  return (
                    <tr 
                      key={student.id} 
                      className={`transition-colors hover:bg-slate-50/80 ${
                        currentPoints >= 6 ? 'bg-amber-50/20' : 'bg-white'
                      }`}
                    >
                      {/* Bil */}
                      <td className="py-3 px-4 text-center font-bold text-slate-500">
                        {idx + 1}
                      </td>

                      {/* Nama Murid */}
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900 flex items-center space-x-1.5">
                          <span>{student.name}</span>
                          {currentPoints >= 10 && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-black bg-amber-400 text-slate-950 uppercase">
                              Ketua
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center space-x-2 mt-0.5">
                          {student.studentId && <span>ID: {student.studentId}</span>}
                          {student.gender && <span>&bull; {student.gender}</span>}
                        </div>
                      </td>

                      {/* Kelas */}
                      <td className="py-3 px-4 text-center">
                        <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                          {student.class}
                        </span>
                      </td>

                      {/* Peringkat */}
                      <td className="py-3 px-4 text-center">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          student.level === 'Rendah'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          {student.level === 'Rendah' ? 'Sek. Rendah' : 'Sek. Menengah'}
                        </span>
                      </td>

                      {/* Jawatan (Dropdown + Custom Inline Text Box) */}
                      <td className="py-3 px-4">
                        <div className="space-y-1.5">
                          {/* Main Dropdown */}
                          <select
                            value={matchingPreset ? matchingPreset.value : '__CUSTOM__'}
                            onChange={(e) => handleSelectRoleChange(student.id, e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-slate-50 hover:bg-white focus:bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:ring-2 focus:ring-amber-500 focus:outline-hidden cursor-pointer shadow-2xs"
                          >
                            <optgroup label="Jawatan (10 Markah)">
                              <option value="Pengerusi">Pengerusi (10m)</option>
                              <option value="Ketua Rumah">Ketua Rumah (10m)</option>
                              <option value="Kapten Pasukan">Kapten Pasukan (10m)</option>
                            </optgroup>
                            <optgroup label="Jawatan (8 Markah)">
                              <option value="Naib Pengerusi">Naib Pengerusi (8m)</option>
                              <option value="Penolong Kapten">Penolong Kapten (8m)</option>
                              <option value="Penolong Ketua Rumah">Penolong Ketua Rumah (8m)</option>
                              <option value="Setiausaha">Setiausaha (8m)</option>
                              <option value="Bendahari">Bendahari (8m)</option>
                            </optgroup>
                            <optgroup label="Jawatan (6 Markah)">
                              <option value="Penolong Setiausaha">Penolong Setiausaha (6m)</option>
                              <option value="Penolong Bendahari">Penolong Bendahari (6m)</option>
                              <option value="Ahli Jawatankuasa">Ahli Jawatankuasa (6m)</option>
                            </optgroup>
                            <optgroup label="Jawatan (4 Markah)">
                              <option value="Ahli Aktif">Ahli Aktif (4m)</option>
                              <option value="Ahli Berdaftar">Ahli Berdaftar (4m)</option>
                            </optgroup>
                            <optgroup label="Pilihan Tersuai">
                              <option value="__CUSTOM__">✍️ Lain-lain (Taip Sendiri / Jawatan Khusus)...</option>
                            </optgroup>
                          </select>

                          {/* Inline Custom Input Box - appears if custom chosen or non-standard role */}
                          {isCustomSelected && (
                            <div className="flex items-center space-x-1.5 pt-0.5">
                              <div className="relative flex-1">
                                <Edit3 className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-amber-600" />
                                <input
                                  type="text"
                                  value={customRoleInputs[student.id] !== undefined ? customRoleInputs[student.id] : (matchingPreset ? '' : currentDraft)}
                                  onChange={(e) => handleCustomRoleInputChange(student.id, e.target.value)}
                                  placeholder="Taip jawatan khusus (cth: Ketua Pengarang, Jurulatih Muda, dll)..."
                                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-amber-50/50 border border-amber-300 rounded-lg text-slate-900 font-bold focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                                />
                              </div>
                              <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-1 rounded whitespace-nowrap">
                                Jawatan Khusus
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Skor Elemen Jawatan PAJSK */}
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center justify-center px-2.5 py-1 rounded-lg text-xs font-black border ${
                          currentPoints === 10
                            ? 'bg-amber-100 text-amber-950 border-amber-300 shadow-2xs'
                            : currentPoints === 8
                            ? 'bg-blue-100 text-blue-900 border-blue-300'
                            : currentPoints === 7
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : currentPoints === 6
                            ? 'bg-teal-100 text-teal-900 border-teal-300'
                            : currentPoints === 5
                            ? 'bg-purple-100 text-purple-900 border-purple-300'
                            : currentPoints === 4
                            ? 'bg-slate-100 text-slate-800 border-slate-300'
                            : 'bg-slate-50 text-slate-600 border-slate-200'
                        }`}>
                          {currentPoints} Markah
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Users className="w-8 h-8 text-slate-300" />
                      <p className="font-bold text-slate-700">Tiada murid berdaftar dalam unit {selectedUnit}</p>
                      <p className="text-xs text-slate-400 max-w-sm">
                        Anda boleh klik butang <strong>+ Tambah Murid ke Unit Ini</strong> di atas untuk mendaftarkan murid ke dalam unit ini.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Bar with Save Button */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Menunjukkan <strong>{unitStudents.length}</strong> murid berdaftar dalam unit <strong>{selectedUnit}</strong>
          </span>

          <div className="flex items-center space-x-3">
            {hasUnsavedChanges && (
              <span className="text-xs font-bold text-amber-700 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1 text-amber-600" />
                Sila klik simpan untuk mengemas kini rekod murid.
              </span>
            )}

            <button
              onClick={handleSaveAllRoles}
              disabled={!hasUnsavedChanges}
              className={`inline-flex items-center px-4 py-2 text-xs font-black rounded-xl transition-all shadow-sm cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-amber-500 hover:bg-amber-600 text-slate-950'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Save className="w-4 h-4 mr-1.5" />
              Simpan Semua Jawatan
            </button>
          </div>
        </div>

      </div>

      {/* Modal: Tambah Murid ke Unit Ini */}
      {isAddStudentModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 bg-amber-500/10 text-amber-700 rounded-xl">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-sm sm:text-base">
                    Tambah Murid ke Unit
                  </h3>
                  <p className="text-xs text-slate-500">{selectedUnit} ({selectedCategory})</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddStudentModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="py-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Cari Nama Murid:
                </label>
                <div className="relative mb-2">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={addStudentSearch}
                    onChange={(e) => setAddStudentSearch(e.target.value)}
                    placeholder="Taip nama atau kelas..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>

                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Pilih Murid daripada Senarai Sekolah:
                </label>
                <select
                  value={studentToAddId}
                  onChange={(e) => setStudentToAddId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden cursor-pointer"
                >
                  <option value="">-- Sila Pilih Murid --</option>
                  {candidateStudentsToAdd.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} - Kelas {s.class} ({s.level === 'Rendah' ? 'Rendah' : 'Menengah'})
                    </option>
                  ))}
                </select>
                {candidateStudentsToAdd.length === 0 && (
                  <p className="text-[11px] text-slate-400 mt-1 italic">
                    Semua murid telah berdaftar atau tiada padanan carian.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Jawatan AJK Ditetapkan:
                </label>
                <select
                  value={roleForNewStudent}
                  onChange={(e) => setRoleForNewStudent(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden cursor-pointer"
                >
                  <optgroup label="Jawatan (10 Markah)">
                    <option value="Pengerusi">Pengerusi (10m)</option>
                    <option value="Ketua Rumah">Ketua Rumah (10m)</option>
                    <option value="Kapten Pasukan">Kapten Pasukan (10m)</option>
                  </optgroup>
                  <optgroup label="Jawatan (8 Markah)">
                    <option value="Naib Pengerusi">Naib Pengerusi (8m)</option>
                    <option value="Penolong Kapten">Penolong Kapten (8m)</option>
                    <option value="Penolong Ketua Rumah">Penolong Ketua Rumah (8m)</option>
                    <option value="Setiausaha">Setiausaha (8m)</option>
                    <option value="Bendahari">Bendahari (8m)</option>
                  </optgroup>
                  <optgroup label="Jawatan (6 Markah)">
                    <option value="Penolong Setiausaha">Penolong Setiausaha (6m)</option>
                    <option value="Penolong Bendahari">Penolong Bendahari (6m)</option>
                    <option value="Ahli Jawatankuasa">Ahli Jawatankuasa (6m)</option>
                  </optgroup>
                  <optgroup label="Jawatan (4 Markah)">
                    <option value="Ahli Aktif">Ahli Aktif (4m)</option>
                    <option value="Ahli Berdaftar">Ahli Berdaftar (4m)</option>
                  </optgroup>
                  <optgroup label="Pilihan Tersuai">
                    <option value="__CUSTOM__">✍️ Lain-lain (Taip Sendiri / Jawatan Khusus)...</option>
                  </optgroup>
                </select>
              </div>

              {roleForNewStudent === '__CUSTOM__' && (
                <div>
                  <label className="block text-xs font-bold text-amber-800 mb-1">
                    Taip Nama Jawatan Khusus:
                  </label>
                  <input
                    type="text"
                    value={customRoleForNewStudent}
                    onChange={(e) => setCustomRoleForNewStudent(e.target.value)}
                    placeholder="Contoh: Ketua Disiplin / Pembantu Jurulatih"
                    className="w-full px-3 py-2 text-xs bg-amber-50/50 border border-amber-300 rounded-xl font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:outline-hidden"
                  />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end space-x-2 pt-4 border-t border-slate-200">
              <button
                onClick={() => setIsAddStudentModalOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleAddStudentToUnit}
                disabled={!studentToAddId}
                className="px-4 py-2 text-xs font-black bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl shadow-xs disabled:opacity-50 cursor-pointer"
              >
                Daftar & Tetapkan Jawatan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Print Committee Modal */}
      <PrintCommitteeModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        unitName={selectedUnit}
        category={selectedCategory}
        members={students
          .filter(s => isStudentInSelectedUnit(s))
          .map(s => ({
            student: s,
            role: roleDrafts[s.id] || getStudentCurrentRole(s)
          }))
        }
        teachers={teachers}
        academicYear={academicYear}
        schoolName={schoolName}
        badgeText={badgeText}
      />

    </div>
  );
};
