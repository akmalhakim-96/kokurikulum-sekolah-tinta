import React from 'react';
import { LogOut } from 'lucide-react';
import { SessionKind, signOut } from './session';

export const PortalShell: React.FC<{
  title: string;
  subtitle: string;
  signedIn: SessionKind | null;
  children: React.ReactNode;
}> = ({ title, subtitle, signedIn, children }) => (
  <div className="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans">
    <header className="bg-[#0B1528] text-white">
      <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white text-blue-950 flex items-center justify-center font-serif italic font-extrabold text-[13px] shrink-0">
          tinta
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] text-blue-300 font-bold uppercase tracking-widest truncate">Sekolah Tinta</p>
          <h1 className="font-black text-base sm:text-lg leading-tight">{title}</h1>
          <p className="text-[11px] text-slate-300">{subtitle}</p>
        </div>
        {signedIn && (
          <button
            onClick={() => signOut(signedIn)}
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

export const inputCls =
  'w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white disabled:bg-slate-50';

export const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({ label, hint, children }) => (
  <label className="block">
    <span className="text-xs font-bold text-slate-600">{label}</span>
    <div className="mt-1">{children}</div>
    {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
  </label>
);

/** Status Sheet: MENUNGGU / MENUNGGU PENGESAHAN / LULUS / AKTIF / DITOLAK. */
export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const s = (status || '').toUpperCase();
  const [label, cls] =
    s === 'LULUS' || s === 'AKTIF'
      ? [s === 'AKTIF' ? 'Disahkan' : 'Diluluskan', 'bg-emerald-50 text-emerald-700 border-emerald-200']
      : s === 'DITOLAK'
        ? ['Ditolak', 'bg-rose-50 text-rose-700 border-rose-200']
        : ['Menunggu semakan', 'bg-amber-50 text-amber-700 border-amber-200'];
  return <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${cls}`}>{label}</span>;
};
