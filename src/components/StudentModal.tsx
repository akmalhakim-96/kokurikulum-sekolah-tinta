import React, { useState, useEffect, useMemo } from 'react';
import { Student, CoCuMasterUnits } from '../types';
import { DEFAULT_COCU_MASTER_UNITS } from '../data/initialData';
import { UserPlus, X, GraduationCap, Shield, Trophy, Palette, ChevronDown } from 'lucide-react';

interface StudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (studentData: Partial<Student>) => void;
  studentToEdit?: Student | null;
  masterUnits?: CoCuMasterUnits;
}

export const StudentModal: React.FC<StudentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  studentToEdit,
  masterUnits = DEFAULT_COCU_MASTER_UNITS
}) => {
  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [gender, setGender] = useState<'Lelaki' | 'Perempuan' | ''>('');
  const [level, setLevel] = useState<'Rendah' | 'Menengah'>('Rendah');
  const [studentClass, setStudentClass] = useState('');
  
  const [uniform, setUniform] = useState('');
  const [uniformRole, setUniformRole] = useState('Ahli Aktif');
  
  const [sports, setSports] = useState('');
  const [sportsRole, setSportsRole] = useState('Ahli Aktif');
  
  const [club, setClub] = useState('');
  const [clubRole, setClubRole] = useState('Ahli Aktif');

  // Compute options
  const uniformOptions = useMemo(() => {
    const list = new Set<string>(masterUnits.uniforms || []);
    if (studentToEdit?.uniform && studentToEdit.uniform.trim() && studentToEdit.uniform !== '-') {
      list.add(studentToEdit.uniform.trim());
    }
    return Array.from(list).sort();
  }, [masterUnits.uniforms, studentToEdit]);

  const sportsOptions = useMemo(() => {
    const list = new Set<string>(masterUnits.sports || []);
    if (studentToEdit?.sports && studentToEdit.sports.trim() && studentToEdit.sports !== '-') {
      list.add(studentToEdit.sports.trim());
    }
    return Array.from(list).sort();
  }, [masterUnits.sports, studentToEdit]);

  const clubOptions = useMemo(() => {
    const list = new Set<string>(masterUnits.clubs || []);
    if (studentToEdit?.club && studentToEdit.club.trim() && studentToEdit.club !== '-') {
      list.add(studentToEdit.club.trim());
    }
    return Array.from(list).sort();
  }, [masterUnits.clubs, studentToEdit]);

  useEffect(() => {
    if (studentToEdit) {
      setName(studentToEdit.name || '');
      setStudentId(studentToEdit.studentId || '');
      setGender(studentToEdit.gender || '');
      setLevel(studentToEdit.level || 'Rendah');
      setStudentClass(studentToEdit.class || '');
      setUniform(studentToEdit.uniform || '');
      setUniformRole(studentToEdit.uniformRole || 'Ahli Aktif');
      setSports(studentToEdit.sports || '');
      setSportsRole(studentToEdit.sportsRole || 'Ahli Aktif');
      setClub(studentToEdit.club || '');
      setClubRole(studentToEdit.clubRole || 'Ahli Aktif');
    } else {
      setName('');
      setStudentId('');
      setGender('');
      setLevel('Rendah');
      setStudentClass('3 Inspire');
      setUniform('');
      setUniformRole('Ahli Aktif');
      setSports('');
      setSportsRole('Ahli Aktif');
      setClub('');
      setClubRole('Ahli Aktif');
    }
  }, [studentToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      id: studentToEdit?.id,
      name: name.trim(),
      studentId: studentId.trim(),
      gender: gender as 'Lelaki' | 'Perempuan',
      level,
      class: studentClass.trim(),
      uniform: uniform.trim(),
      uniformRole,
      sports: sports.trim(),
      sportsRole,
      club: club.trim(),
      clubRole
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-4 no-print animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
          <h3 className="font-bold text-sm sm:text-base flex items-center space-x-2">
            <UserPlus className="w-4 h-4 text-indigo-400" />
            <span>{studentToEdit ? 'Kemaskini Maklumat Murid' : 'Daftar Murid Baru'}</span>
          </h3>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto text-xs sm:text-sm flex-grow">
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Nama Penuh Murid <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Muhammad Amirul bin Rosli"
              className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">Nombor ID / Matrik</label>
              <input
                type="text"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="cth: ST-2026-001"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono text-xs bg-white"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">Jantina</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Lelaki' | 'Perempuan' | '')}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
              >
                <option value="">-- Pilih Jantina --</option>
                <option value="Lelaki">Lelaki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Peringkat Persekolahan <span className="text-rose-500">*</span>
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as 'Rendah' | 'Menengah')}
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              >
                <option value="Rendah">Sekolah Rendah (SR)</option>
                <option value="Menengah">Sekolah Menengah (SM)</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-800 mb-1">
                Kelas <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={studentClass}
                onChange={(e) => setStudentClass(e.target.value)}
                placeholder="Contoh: 3 Inspire / 4 Leader"
                className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
              />
            </div>
          </div>

          {/* Unit Beruniform */}
          <div className="p-3 bg-emerald-50/60 rounded-2xl border border-emerald-100 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-emerald-950 mb-1 flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Unit Beruniform</span>
                </label>
                <div className="relative">
                  <select
                    value={uniform}
                    onChange={(e) => setUniform(e.target.value)}
                    className="w-full p-2 pr-7 rounded-xl border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-xs appearance-none cursor-pointer"
                  >
                    <option value="">-- Pilih Unit Beruniform --</option>
                    <option value="-">Tiada / Tidak Berkenaan (-)</option>
                    {uniformOptions.length === 0 && (
                      <option value="" disabled>(Belum ada unit didaftarkan oleh Admin)</option>
                    )}
                    {uniformOptions.map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-emerald-950 mb-1">Jawatan Uniform</label>
                <select
                  value={uniformRole}
                  onChange={(e) => setUniformRole(e.target.value)}
                  className="w-full p-2 rounded-xl border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-xs"
                >
                  <option value="Pengerusi">Pengerusi</option>
                  <option value="Naib Pengerusi">Naib Pengerusi</option>
                  <option value="Setiausaha">Setiausaha</option>
                  <option value="Bendahari">Bendahari</option>
                  <option value="AJK">AJK</option>
                  <option value="Ahli Aktif">Ahli Aktif</option>
                  <option value="Ahli Biasa">Ahli Biasa</option>
                </select>
              </div>
            </div>
          </div>

          {/* Sukan & Permainan */}
          <div className="p-3 bg-amber-50/60 rounded-2xl border border-amber-100 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-amber-950 mb-1 flex items-center gap-1">
                  <Trophy className="w-3.5 h-3.5 text-amber-600" />
                  <span>Sukan & Permainan</span>
                </label>
                <div className="relative">
                  <select
                    value={sports}
                    onChange={(e) => setSports(e.target.value)}
                    className="w-full p-2 pr-7 rounded-xl border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white text-xs appearance-none cursor-pointer"
                  >
                    <option value="">-- Pilih Sukan & Permainan --</option>
                    <option value="-">Tiada / Tidak Berkenaan (-)</option>
                    {sportsOptions.length === 0 && (
                      <option value="" disabled>(Belum ada sukan didaftarkan oleh Admin)</option>
                    )}
                    {sportsOptions.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-amber-950 mb-1">Jawatan Sukan</label>
                <select
                  value={sportsRole}
                  onChange={(e) => setSportsRole(e.target.value)}
                  className="w-full p-2 rounded-xl border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white text-xs"
                >
                  <option value="Kapten">Kapten / Pengerusi</option>
                  <option value="Penolong Kapten">Penolong Kapten</option>
                  <option value="Setiausaha">Setiausaha</option>
                  <option value="Bendahari">Bendahari</option>
                  <option value="AJK">AJK</option>
                  <option value="Ahli Aktif">Ahli Aktif</option>
                  <option value="Ahli Biasa">Ahli Biasa</option>
                </select>
              </div>
            </div>
          </div>

          {/* Kelab & Persatuan */}
          <div className="p-3 bg-purple-50/60 rounded-2xl border border-purple-100 space-y-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-bold text-purple-950 mb-1 flex items-center gap-1">
                  <Palette className="w-3.5 h-3.5 text-purple-600" />
                  <span>Kelab & Persatuan</span>
                </label>
                <div className="relative">
                  <select
                    value={club}
                    onChange={(e) => setClub(e.target.value)}
                    className="w-full p-2 pr-7 rounded-xl border border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-xs appearance-none cursor-pointer"
                  >
                    <option value="">-- Pilih Kelab & Persatuan --</option>
                    <option value="-">Tiada / Tidak Berkenaan (-)</option>
                    {clubOptions.length === 0 && (
                      <option value="" disabled>(Belum ada kelab didaftarkan oleh Admin)</option>
                    )}
                    {clubOptions.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block font-bold text-purple-950 mb-1">Jawatan Kelab</label>
                <select
                  value={clubRole}
                  onChange={(e) => setClubRole(e.target.value)}
                  className="w-full p-2 rounded-xl border border-purple-300 focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white text-xs"
                >
                  <option value="Pengerusi">Pengerusi</option>
                  <option value="Naib Pengerusi">Naib Pengerusi</option>
                  <option value="Setiausaha">Setiausaha</option>
                  <option value="Bendahari">Bendahari</option>
                  <option value="AJK">AJK</option>
                  <option value="Ahli Aktif">Ahli Aktif</option>
                  <option value="Ahli Biasa">Ahli Biasa</option>
                </select>
              </div>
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
              {studentToEdit ? 'Simpan Kemaskini' : 'Daftar Murid'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
