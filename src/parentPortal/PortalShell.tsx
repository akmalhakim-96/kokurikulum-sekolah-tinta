import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut } from 'lucide-react';
import { subscribeToBranding } from '../firebase';
import type { SchoolBranding } from '../types';
import {
  friendlyAuthError,
  logOut,
  registerWithEmail,
  resetPassword,
  signInWithEmail,
  signInWithGoogle,
} from './firebaseParent';

export function useBranding() {
  const [branding, setBranding] = useState<Partial<SchoolBranding>>({});
  useEffect(() => {
    try {
      return subscribeToBranding(setBranding, () => undefined);
    } catch {
      return undefined;
    }
  }, []);
  return branding;
}

export const PortalShell: React.FC<{
  title: string;
  subtitle: string;
  user: User | null;
  children: React.ReactNode;
}> = ({ title, subtitle, user, children }) => {
  const branding = useBranding();
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans">
      <header className="bg-[#0B1528] text-white">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          {branding.logoUrl ? (
            <img src={branding.logoUrl} alt="" className="w-10 h-10 rounded-full bg-white object-contain p-0.5" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-white text-blue-950 flex items-center justify-center font-serif italic font-extrabold text-[13px]">
              tinta
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-[11px] text-blue-300 font-bold uppercase tracking-widest truncate">
              {branding.schoolName || 'Sekolah Tinta'}
            </p>
            <h1 className="font-black text-base sm:text-lg leading-tight">{title}</h1>
            <p className="text-[11px] text-slate-300">{subtitle}</p>
          </div>
          {user && (
            <button
              onClick={() => logOut()}
              className="flex items-center gap-1.5 text-xs font-bold bg-white/10 hover:bg-white/20 px-3 py-2 rounded-xl"
            >
              <LogOut className="w-4 h-4" /> Log keluar
            </button>
          )}
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-4 py-6">{children}</main>
    </div>
  );
};

export const SignInCard: React.FC<{ heading: string; note: string; allowRegister?: boolean }> = ({
  heading,
  note,
  allowRegister = true,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ type: 'error', text: friendlyAuthError(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
      <div>
        <h2 className="font-black text-lg">{heading}</h2>
        <p className="text-sm text-slate-500 mt-1">{note}</p>
      </div>

      <button
        disabled={busy}
        onClick={() => run(signInWithGoogle)}
        className="w-full flex items-center justify-center gap-2 border border-slate-300 rounded-xl py-2.5 font-bold text-sm hover:bg-slate-50 disabled:opacity-50"
      >
        <span className="font-black text-blue-600">G</span> Log masuk dengan Google
      </button>

      <div className="flex items-center gap-3 text-[11px] text-slate-400 font-bold uppercase">
        <div className="flex-1 h-px bg-slate-200" /> atau e-mel <div className="flex-1 h-px bg-slate-200" />
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (mode === 'register') {
            if (!name.trim()) return setMsg({ type: 'error', text: 'Sila isi nama penuh anda.' });
            run(() => registerWithEmail(name, email, password));
          } else {
            run(() => signInWithEmail(email, password));
          }
        }}
      >
        {mode === 'register' && (
          <Field label="Nama penuh">
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </Field>
        )}
        <Field label="E-mel">
          <input className={inputCls} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Kata laluan">
          <input
            className={inputCls}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            required
            minLength={6}
          />
        </Field>
        <button disabled={busy} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl py-2.5 text-sm disabled:opacity-50">
          {mode === 'register' ? 'Daftar akaun' : 'Log masuk'}
        </button>
      </form>

      {msg && (
        <p className={`text-sm rounded-xl px-3 py-2 ${msg.type === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'}`}>
          {msg.text}
        </p>
      )}

      <div className="flex justify-between text-xs font-semibold">
        {allowRegister ? (
          <button className="text-blue-600" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Belum ada akaun? Daftar' : 'Sudah ada akaun? Log masuk'}
          </button>
        ) : (
          <span />
        )}
        {mode === 'login' && (
          <button
            className="text-slate-500"
            onClick={() => {
              if (!email.trim()) return setMsg({ type: 'error', text: 'Isi e-mel dahulu untuk set semula kata laluan.' });
              run(async () => {
                await resetPassword(email);
                setMsg({ type: 'info', text: 'Pautan set semula kata laluan telah dihantar ke e-mel anda.' });
              });
            }}
          >
            Lupa kata laluan?
          </button>
        )}
      </div>
    </div>
  );
};

export const inputCls =
  'w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white';

export const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="block">
    <span className="text-xs font-bold text-slate-600">{label}</span>
    <div className="mt-1">{children}</div>
    {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
  </label>
);

export const StatusBadge: React.FC<{ status: 'pending' | 'approved' | 'rejected' }> = ({ status }) => {
  const map = {
    pending: ['Menunggu semakan', 'bg-amber-50 text-amber-700 border-amber-200'],
    approved: ['Diluluskan', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
    rejected: ['Ditolak', 'bg-rose-50 text-rose-700 border-rose-200'],
  } as const;
  const [label, cls] = map[status];
  return <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${cls}`}>{label}</span>;
};
