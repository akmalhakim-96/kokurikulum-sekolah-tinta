import React, { useState, useMemo } from 'react';
import { Lock, X, KeyRound, Shield, Eye, EyeOff, UserCheck, HelpCircle, ArrowRight, User, AlertCircle } from 'lucide-react';
import { Teacher } from '../types';

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  teachers: Teacher[];
  onSuccessTeacherLogin: (teacher: Teacher) => void;
  onSuccessAdminLogin: (role: 'admin' | 'master_admin') => void;
  onErrorLogin: (msg: string) => void;
  /** Hantar kata laluan ke Apps Script. Pulangkan peranan yang disahkan oleh skrip, atau throw. */
  onLoginStaff: (password: string) => Promise<'guru' | 'admin' | 'master_admin'>;
  /** Benar jika pelayar ini sudah ada sesi staf yang sah (tidak perlu kata laluan guru lagi). */
  hasStaffSession?: boolean;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  teachers,
  onSuccessTeacherLogin,
  onSuccessAdminLogin,
  onErrorLogin,
  onLoginStaff,
  hasStaffSession = false
}) => {
  // Mode: 'teacher' (default prominent view) or 'admin' (revealed via small button at bottom)
  const [loginMode, setLoginMode] = useState<'teacher' | 'admin'>('teacher');
  
  // Teacher login state
  const [teacherSearchQuery, setTeacherSearchQuery] = useState('');
  
  const [guruPassword, setGuruPassword] = useState('');
  const [busy, setBusy] = useState(false);

  // Admin password state
  const [adminInputPassword, setAdminInputPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  if (!isOpen) return null;

  // Filter registered teachers for auto-suggest
  const matchingTeachers = teachers.filter(t => {
    if (!teacherSearchQuery.trim()) return true;
    const q = teacherSearchQuery.toLowerCase().trim();
    return (
      t.name.toLowerCase().includes(q) ||
      t.id.toLowerCase().includes(q) ||
      (t.email && t.email.toLowerCase().includes(q)) ||
      (t.uniform && t.uniform.toLowerCase().includes(q)) ||
      (t.sports && t.sports.toLowerCase().includes(q)) ||
      (t.club && t.club.toLowerCase().includes(q))
    );
  });

  const findTeacher = (query: string): Teacher | undefined => {
    const q = query.toLowerCase();
    return (
      teachers.find(t => t.id.toLowerCase() === q) ||
      teachers.find(t => t.name.toLowerCase() === q) ||
      teachers.find(t => t.name.toLowerCase().includes(q))
    );
  };

  const finishTeacherLogin = async (found: Teacher) => {
    if (!hasStaffSession) {
      if (!guruPassword.trim()) {
        setTeacherSearchQuery(found.name);
        onErrorLogin('Sila masukkan kata laluan guru untuk log masuk.');
        return;
      }
      setBusy(true);
      try {
        await onLoginStaff(guruPassword.trim());
      } catch (err) {
        onErrorLogin((err as Error).message || 'Log masuk gagal.');
        return;
      } finally {
        setBusy(false);
      }
    }
    setGuruPassword('');
    onSuccessTeacherLogin(found);
    onClose();
  };

  // Handle Teacher Login
  const handleTeacherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = teacherSearchQuery.trim();
    if (!query) {
      onErrorLogin('Sila masukkan ID Guru atau nama anda.');
      return;
    }

    const found = findTeacher(query);
    if (found) {
      finishTeacherLogin(found);
    } else {
      if (teachers.length === 0) {
        onErrorLogin('Pangkalan data guru masih kosong. Pentadbir perlu mendaftar atau memautkan senarai guru terlebih dahulu.');
      } else {
        onErrorLogin(`Tiada rekod guru sepadan dengan "${query}". Sila semak ID atau ejaan nama guru.`);
      }
    }
  };

  // Log masuk pentadbir: kata laluan disemak oleh Apps Script, yang menentukan ADMIN atau Master Admin.
  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = adminInputPassword.trim();
    if (!trimmed) return;
    setBusy(true);
    try {
      const level = await onLoginStaff(trimmed);
      setAdminInputPassword('');
      if (level === 'guru') {
        onErrorLogin('Itu kata laluan guru. Anda log masuk sebagai guru; sila pilih nama anda.');
        setLoginMode('teacher');
        return;
      }
      onSuccessAdminLogin(level);
      onClose();
    } catch (err) {
      onErrorLogin((err as Error).message || 'Kata laluan pentadbir tidak sah! Sila semak semula.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4 no-print animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-slate-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-[#0F172A] text-white flex justify-between items-center border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white">
              {loginMode === 'teacher' ? <UserCheck className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base leading-tight">
                {loginMode === 'teacher' ? 'Log Masuk Guru Kokurikulum' : 'Log Masuk Pentadbir (Admin)'}
              </h3>
              <p className="text-[10px] text-blue-300 font-medium">
                {loginMode === 'teacher' ? 'Sistem Penyelarasan Peranan Guru & Unit' : 'Akses Operasi & Pengurusan Sistem'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* MODE 1: TEACHER ID LOGIN (Primary & Default) */}
        {loginMode === 'teacher' && (
          <div className="p-6 space-y-5">
            
            {/* Clear Teacher Guidance Note (TERANGKAN KEPADA GURU KENAPA) */}
            <div className="p-4 bg-blue-50/90 border border-blue-200/90 rounded-2xl text-xs text-blue-950 space-y-2">
              <div className="flex items-center gap-1.5 font-black text-blue-900">
                <HelpCircle className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Kenapa Masukkan ID Guru?</span>
              </div>
              <p className="text-[11px] leading-relaxed text-blue-900/90 font-medium">
                Untuk kemudahan dan keselamatan, sistem akan <strong>menapis secara automatik rekod Kehadiran dan Senarai Murid</strong> mengikut unit kokurikulum yang anda selia sahaja.
              </p>
              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                <div className="bg-white/80 p-2 rounded-xl border border-blue-100">
                  <span className="font-bold text-blue-800 block">✓ Kehadiran & Murid:</span>
                  <span className="text-slate-600 text-[10px]">Hanya unit seliaan anda dipaparkan.</span>
                </div>
                <div className="bg-white/80 p-2 rounded-xl border border-blue-100">
                  <span className="font-bold text-blue-800 block">✓ Data Menyeluruh:</span>
                  <span className="text-slate-600 text-[10px]">Takwim & pencapaian sekolah kekal terbuka.</span>
                </div>
              </div>
            </div>

            {/* Input Form */}
            <form onSubmit={handleTeacherSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1.5 uppercase tracking-wide">
                  Masukkan ID Guru / Nama Anda
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    value={teacherSearchQuery}
                    onChange={(e) => setTeacherSearchQuery(e.target.value)}
                    placeholder="Contoh ID: G01, G02, G03 atau nama guru..."
                    autoFocus
                    required
                    className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 text-sm font-bold bg-slate-50/50 focus:bg-white transition"
                  />
                </div>
              </div>

              {/* Empty Teacher Notice */}
              {teachers.length === 0 && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Pangkalan Data Guru Masih Kosong</span>
                    <span className="text-amber-800 text-[11px] leading-relaxed">
                      Belum ada guru didaftarkan dalam sistem. Pentadbir (Admin) perlu memuat naik fail Excel atau memautkan Google Sheets senarai guru terlebih dahulu.
                    </span>
                  </div>
                </div>
              )}

              {/* Suggestions / List of Registered Teachers */}
              {teachers.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                    <span>Senarai Guru Berdaftar ({teachers.length}):</span>
                    <span className="text-slate-400 font-normal">{hasStaffSession ? 'Klik nama untuk terus log masuk' : 'Klik nama, kemudian masukkan kata laluan guru'}</span>
                  </div>

                  <div className="max-h-36 overflow-y-auto space-y-1 pr-1 border border-slate-200/80 rounded-xl p-1.5 bg-slate-50">
                    {matchingTeachers.length > 0 ? (
                      matchingTeachers.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            if (hasStaffSession) finishTeacherLogin(t);
                            else setTeacherSearchQuery(t.name);
                          }}
                          className="w-full text-left p-2 rounded-lg bg-white hover:bg-blue-50 border border-slate-200/70 hover:border-blue-300 transition flex items-center justify-between group cursor-pointer"
                        >
                          <div className="min-w-0 pr-2">
                            <div className="text-xs font-black text-slate-900 group-hover:text-blue-700 truncate">
                              {t.name}
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              ID: <span className="font-bold text-slate-700">{t.id}</span>
                              {t.uniform && ` • ${t.uniform}`}
                              {t.sports && ` • ${t.sports}`}
                              {t.club && ` • ${t.club}`}
                            </div>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                        </button>
                      ))
                    ) : (
                      <div className="p-3 text-center text-xs text-slate-400 italic">
                        Tiada guru sepadan dengan carian "{teacherSearchQuery}". Tekan butang di bawah untuk teruskan.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {!hasStaffSession && (
                <div>
                  <label className="block text-xs font-black text-slate-800 mb-1.5 uppercase tracking-wide">
                    Kata Laluan Guru
                  </label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                      <KeyRound className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      value={guruPassword}
                      onChange={(e) => setGuruPassword(e.target.value)}
                      placeholder="Kata laluan yang diberi oleh penyelaras..."
                      autoComplete="current-password"
                      className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 text-sm font-bold bg-slate-50/50 focus:bg-white transition"
                    />
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-1/3 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-[#1D4ED8] disabled:opacity-60 hover:bg-[#1E40AF] text-white font-black text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>{busy ? 'Menyemak...' : 'Log Masuk Sebagai Guru'}</span>
                </button>
              </div>
            </form>

            {/* ADMIN LOG IN LETAK KECIK JER KAT TEPI BAWAH */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[10px] text-slate-400 font-medium">
                Khusus untuk pengurusan sistem
              </span>
              <button
                type="button"
                onClick={() => setLoginMode('admin')}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-900 transition flex items-center gap-1 p-1 hover:underline cursor-pointer"
              >
                <Lock className="w-3 h-3 text-slate-400" />
                <span>Log Masuk Pentadbir (Admin)</span>
              </button>
            </div>

          </div>
        )}

        {/* MODE 2: ADMIN PASSWORD LOGIN */}
        {loginMode === 'admin' && (
          <div className="p-6 space-y-4">
            
            <p className="text-xs text-slate-600 leading-relaxed">
              Sila masukkan kata laluan pentadbir untuk mengurus pangkalan data, jadual takwim, dan tetapan sistem kokurikulum.
            </p>

            <form onSubmit={handleAdminSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-black text-slate-800 mb-1.5 uppercase tracking-wide">
                  Kata Laluan Pentadbir
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    value={adminInputPassword}
                    onChange={(e) => setAdminInputPassword(e.target.value)}
                    placeholder="Masukkan kata laluan pentadbir..."
                    autoFocus
                    required
                    className="w-full pl-9 pr-10 py-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-slate-900 text-sm font-semibold bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer p-1"
                  >
                    {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5 leading-tight">
                  Sistem mengecam secara automatik: Kata laluan Admin memberikan peranan <strong>ADMIN (HOD)</strong>, manakala kata laluan kawalan sistem memberikan hak pentadbiran penuh.
                </p>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setLoginMode('teacher')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer"
                >
                  ← Kembali ke Log Masuk Guru
                </button>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="py-2.5 px-5 rounded-xl bg-slate-900 disabled:opacity-60 hover:bg-slate-800 text-white font-black text-xs transition shadow-xs flex items-center space-x-1.5 cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-white" />
                    <span>{busy ? 'Menyemak...' : 'Sahkan Pentadbir'}</span>
                  </button>
                </div>
              </div>
            </form>

          </div>
        )}

      </div>
    </div>
  );
};
