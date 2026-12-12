/**
 * Pintu app guru: guru taip kod sekolah sekali di setiap peranti (Script Property GURU_KOD).
 * Ibu bapa yang terjumpa alamat app guru tidak boleh masuk tanpa kod.
 */
import React, { useEffect, useState } from 'react';
import { KeyRound } from 'lucide-react';
import { getBackendUrl, setIdToken } from '../sheetsBackend';
import { loginTeacher } from './parentBackend';
import { useSession } from './session';
import { Field, PortalShell, inputCls } from './PortalShell';

let appliedToken: string | null = null;

export const TeacherGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const session = useSession('guru');
  const [checking, setChecking] = useState(!session && !!getBackendUrl());
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  // Jika sekolah belum tetapkan kod, masuk terus.
  useEffect(() => {
    if (session || !getBackendUrl()) return;
    loginTeacher('')
      .catch(() => undefined)
      .finally(() => setChecking(false));
  }, []);

  if (session) {
    if (appliedToken !== session.token) {
      appliedToken = session.token;
      setIdToken(session.token);
    }
    return <>{children}</>;
  }
  // Belum disambung ke Apps Script: app guru sendiri memaparkan tetapan sambungan.
  if (!getBackendUrl()) return <>{children}</>;
  if (checking) return <p className="p-10 text-center text-sm text-slate-500">Memuatkan...</p>;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await loginTeacher(code);
    } catch (e2) {
      setErr((e2 as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PortalShell title="Sistem Kokurikulum (Guru)" subtitle="Untuk guru Sekolah Tinta sahaja" signedIn={null}>
      <form onSubmit={submit} className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
        <div className="text-center">
          <h2 className="font-black text-lg">Masukkan kod guru</h2>
          <p className="text-sm text-slate-500 mt-1">Kod ini diberi oleh Penyelaras Kokurikulum. Anda hanya perlu memasukkannya sekali di peranti ini.</p>
        </div>
        <Field label="Kod guru">
          <input className={inputCls} type="password" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="off" />
        </Field>
        {err && <p className="text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2">{err}</p>}
        <button
          disabled={busy || !code}
          className="w-full flex items-center justify-center gap-1.5 bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl disabled:opacity-50"
        >
          <KeyRound className="w-4 h-4" /> {busy ? 'Menyemak...' : 'Masuk'}
        </button>
        <p className="text-center text-xs">
          <a href="https://kokurikulumpajsk.sekolahtinta.my/" className="text-blue-600 font-bold">Ibu bapa? Ke Portal Ibu Bapa</a>
        </p>
      </form>
    </PortalShell>
  );
};
