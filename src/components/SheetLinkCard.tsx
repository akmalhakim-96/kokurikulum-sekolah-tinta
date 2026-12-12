import React, { useState } from 'react';
import { ExternalLink, FileSpreadsheet, RefreshCw } from 'lucide-react';
import { refreshFromSheet, sheetTabUrl } from '../sheetsBackend';

interface Props {
  tab: string;
  title: string;
  description: React.ReactNode;
  extraLinks?: { label: string; href: string }[];
}

/** Kad yang menggantikan muat naik Excel: data diurus terus dalam Google Sheet. */
export default function SheetLinkCard({ tab, title, description, extraLinks = [] }: Props) {
  const [busy, setBusy] = useState(false);
  const reload = async () => {
    setBusy(true);
    try {
      await refreshFromSheet();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="bg-gradient-to-r from-emerald-900 to-slate-900 text-white p-5 sm:p-6 rounded-2xl border border-slate-800 shadow-xs">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md">
              Google Sheet
            </span>
            <h3 className="text-base font-bold text-white">{title}</h3>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {extraLinks.map((l) => (
            <a
              key={l.href}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5"
            >
              <ExternalLink className="w-4 h-4 text-emerald-300" />
              <span>{l.label}</span>
            </a>
          ))}
          <button
            onClick={reload}
            disabled={busy}
            className="bg-white/10 hover:bg-white/20 disabled:opacity-60 text-white border border-white/25 text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 cursor-pointer"
            title="Ambil data terkini daripada Google Sheet"
          >
            <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
            <span>{busy ? 'Memuat...' : 'Muat Semula'}</span>
          </button>
          <a
            href={sheetTabUrl(tab)}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-md"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Buka Tab {tab} dalam Google Sheet</span>
          </a>
        </div>
      </div>
    </div>
  );
}
