import React, { useState, useEffect, useMemo } from 'react';
import { Teacher, CoCuMasterUnits, AdminRole } from '../types';
import { DEFAULT_COCU_MASTER_UNITS } from '../data/initialData';
import { 
  X, 
  UserCheck, 
  Shield, 
  Trophy, 
  Palette, 
  Mail, 
  Phone, 
  Lock, 
  Settings, 
  ChevronDown,
  Sparkles
} from 'lucide-react';

interface TeacherModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (teacherData: Partial<Teacher>) => void;
  teacherToEdit?: Teacher | null;
  masterUnits?: CoCuMasterUnits;
  isAdmin?: boolean;
  adminRole?: AdminRole;
  onOpenManageUnits?: () => void;
}

export const TeacherModal: React.FC<TeacherModalProps> = ({
  isOpen,
  onClose,
  onSave,
  teacherToEdit,
  masterUnits = DEFAULT_COCU_MASTER_UNITS,
  isAdmin = false,
  adminRole = 'none',
  onOpenManageUnits
}) => {
  const [customId, setCustomId] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [level, setLevel] = useState<'Rendah' | 'Menengah' | 'Semua'>('Semua');
  const [role, setRole] = useState('Guru Penasihat');
  const [uniform, setUniform] = useState('');
  const [sports, setSports] = useState('');
  const [club, setClub] = useState('');

  const isAuthorizedAdmin = isAdmin && (adminRole === 'admin' || adminRole === 'master_admin');

  // Compute available options, keeping current selection even if custom
  const uniformOptions = useMemo(() => {
    const list = new Set<string>(masterUnits.uniforms || []);
    if (teacherToEdit?.uniform && teacherToEdit.uniform.trim() && teacherToEdit.uniform !== '-') {
      list.add(teacherToEdit.uniform.trim());
    }
    return Array.from(list).sort();
  }, [masterUnits.uniforms, teacherToEdit]);

  const sportsOptions = useMemo(() => {
    const list = new Set<string>(masterUnits.sports || []);
    if (teacherToEdit?.sports && teacherToEdit.sports.trim() && teacherToEdit.sports !== '-') {
      list.add(teacherToEdit.sports.trim());
    }
    return Array.from(list).sort();
  }, [masterUnits.sports, teacherToEdit]);

  const clubOptions = useMemo(() => {
    const list = new Set<string>(masterUnits.clubs || []);
    if (teacherToEdit?.club && teacherToEdit.club.trim() && teacherToEdit.club !== '-') {
      list.add(teacherToEdit.club.trim());
    }
    return Array.from(list).sort();
  }, [masterUnits.clubs, teacherToEdit]);

  useEffect(() => {
    if (teacherToEdit) {
      setCustomId(teacherToEdit.id || '');
      setName(teacherToEdit.name || '');
      setEmail(teacherToEdit.email || '');
      setPhone(teacherToEdit.phone || '');
      setLevel(teacherToEdit.level || 'Semua');
      setRole(teacherToEdit.role || 'Guru Penasihat');
      setUniform(teacherToEdit.uniform || '');
      setSports(teacherToEdit.sports || '');
      setClub(teacherToEdit.club || '');
    } else {
      setCustomId('');
      setName('');
      setEmail('');
      setPhone('');
      setLevel('Semua');
      setRole('Guru Penasihat');
      setUniform('');
      setSports('');
      setClub('');
    }
  }, [teacherToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: customId.trim() || teacherToEdit?.id,
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      level,
      role: role.trim(),
      uniform: uniform.trim(),
      sports: sports.trim(),
      club: club.trim()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 no-print animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <h3 className="font-bold text-sm sm:text-base flex items-center space-x-2">
            <UserCheck className="w-4 h-4 text-indigo-400" />
            <span>{teacherToEdit ? 'Kemaskini Guru Penasihat' : 'Tambah Guru Penasihat Baru'}</span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto text-xs sm:text-sm flex-grow">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block font-bold text-slate-800 mb-1 flex items-center justify-between">
                <span>ID Guru <span className="text-rose-500">*</span></span>
                <span className="text-[10px] text-blue-600 font-bold">Utk Log Masuk</span>
              </label>
              <input
                type="text"
                value={customId}
                onChange={(e) => setCustomId(e.target.value.toUpperCase())}
                placeholder="Cth: G01, G02"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-bold uppercase bg-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-800 mb-1">
                Nama Penuh Guru <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Cikgu Ahmad Faiz bin Hashim"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Peringkat Tugas <span className="text-rose-500">*</span>
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as 'Rendah' | 'Menengah' | 'Semua')}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              >
                <option value="Semua">Semua (Rendah & Menengah)</option>
                <option value="Rendah">Sekolah Rendah Sahaja</option>
                <option value="Menengah">Sekolah Menengah Sahaja</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Jawatan Kokurikulum <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Penyelaras / Ketua Penasihat / Guru Penasihat"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-slate-400" />
                <span>Emel Rasmi</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama.guru@tinta.edu.my"
                className="w-full p-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>No. Telefon / WhatsApp</span>
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="019-XXXXXXX"
                className="w-full p-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs font-mono bg-white"
              />
            </div>
          </div>

          {/* Section: Co-curricular Unit Assignments with Scroll Down Dropdowns */}
          <div className="space-y-3.5 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Tugasan Unit Kokurikulum (Scroll Down)</span>
              </span>

              {/* Admin control notice / manage units button */}
              {isAuthorizedAdmin && onOpenManageUnits ? (
                <button
                  type="button"
                  onClick={onOpenManageUnits}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-2 py-0.5 rounded-lg transition cursor-pointer"
                  title="Urus senarai pilihan dropdown ini (Admin sahaja)"
                >
                  <Settings className="w-3 h-3" />
                  <span>Urus Pilihan Unit</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md" title="Hanya Admin/Master Admin boleh mengubah pilihan senarai">
                  <Lock className="w-3 h-3 text-slate-400" />
                  <span>Pilihan dikawal selia Admin</span>
                </span>
              )}
            </div>

            {/* 1. Unit Beruniform Dropdown */}
            <div>
              <label className="block font-bold text-slate-800 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs text-emerald-950">
                  <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Penasihat Unit Beruniform</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">Pilih daripada senarai</span>
              </label>
              <div className="relative">
                <select
                  value={uniform}
                  onChange={(e) => setUniform(e.target.value)}
                  className="w-full p-2.5 pr-8 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-xs sm:text-sm bg-white font-medium appearance-none cursor-pointer"
                >
                  <option value="">-- Sila Pilih Unit Beruniform (Scroll Down) --</option>
                  <option value="-">Tiada / Tidak Berkenaan (-)</option>
                  {uniformOptions.length === 0 && (
                    <option value="" disabled>
                      (Belum ada unit dimasukkan oleh Admin)
                    </option>
                  )}
                  {uniformOptions.map((unitName) => (
                    <option key={unitName} value={unitName}>
                      {unitName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {uniformOptions.length === 0 && (
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Belum ada unit beruniform dimasukkan oleh Admin.</span>
                  {isAuthorizedAdmin && onOpenManageUnits && (
                    <button
                      type="button"
                      onClick={onOpenManageUnits}
                      className="text-indigo-600 hover:text-indigo-800 underline font-semibold cursor-pointer"
                    >
                      + Masukkan Unit
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 2. Sukan & Permainan Dropdown */}
            <div>
              <label className="block font-bold text-slate-800 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs text-amber-950">
                  <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Penasihat Sukan & Permainan</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">Pilih daripada senarai</span>
              </label>
              <div className="relative">
                <select
                  value={sports}
                  onChange={(e) => setSports(e.target.value)}
                  className="w-full p-2.5 pr-8 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs sm:text-sm bg-white font-medium appearance-none cursor-pointer"
                >
                  <option value="">-- Sila Pilih Sukan & Permainan (Scroll Down) --</option>
                  <option value="-">Tiada / Tidak Berkenaan (-)</option>
                  {sportsOptions.length === 0 && (
                    <option value="" disabled>
                      (Belum ada sukan dimasukkan oleh Admin)
                    </option>
                  )}
                  {sportsOptions.map((unitName) => (
                    <option key={unitName} value={unitName}>
                      {unitName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {sportsOptions.length === 0 && (
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Belum ada sukan & permainan dimasukkan oleh Admin.</span>
                  {isAuthorizedAdmin && onOpenManageUnits && (
                    <button
                      type="button"
                      onClick={onOpenManageUnits}
                      className="text-indigo-600 hover:text-indigo-800 underline font-semibold cursor-pointer"
                    >
                      + Masukkan Sukan
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 3. Kelab & Persatuan Dropdown */}
            <div>
              <label className="block font-bold text-slate-800 mb-1 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs text-purple-950">
                  <Palette className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span>Penasihat Kelab & Persatuan</span>
                </span>
                <span className="text-[10px] text-slate-400 font-normal">Pilih daripada senarai</span>
              </label>
              <div className="relative">
                <select
                  value={club}
                  onChange={(e) => setClub(e.target.value)}
                  className="w-full p-2.5 pr-8 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs sm:text-sm bg-white font-medium appearance-none cursor-pointer"
                >
                  <option value="">-- Sila Pilih Kelab & Persatuan (Scroll Down) --</option>
                  <option value="-">Tiada / Tidak Berkenaan (-)</option>
                  {clubOptions.length === 0 && (
                    <option value="" disabled>
                      (Belum ada kelab dimasukkan oleh Admin)
                    </option>
                  )}
                  {clubOptions.map((unitName) => (
                    <option key={unitName} value={unitName}>
                      {unitName}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              {clubOptions.length === 0 && (
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Belum ada kelab & persatuan dimasukkan oleh Admin.</span>
                  {isAuthorizedAdmin && onOpenManageUnits && (
                    <button
                      type="button"
                      onClick={onOpenManageUnits}
                      className="text-indigo-600 hover:text-indigo-800 underline font-semibold cursor-pointer"
                    >
                      + Masukkan Kelab
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 flex justify-end space-x-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200 transition cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs transition cursor-pointer"
            >
              {teacherToEdit ? 'Simpan Guru' : 'Daftar Guru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
