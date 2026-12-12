import React, { useState, useMemo, useEffect } from 'react';
import { 
  DutyLivingSkillSession, 
  SchoolBranding 
} from '../types';
import { 
  Calendar, 
  Clock, 
  UserCheck, 
  Search, 
  Printer, 
  ExternalLink, 
  RefreshCw, 
  Sparkles,
  Plus,
  Edit,
  Trash2,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight,
  Target,
  ClipboardPaste,
  CheckCircle2,
  Info
} from 'lucide-react';
import { 
  parseGoogleDriveOrSheetUrl, 
  findCurrentOrClosestSession, 
  parseDateString,
  parseDutyLivingSkillsCsv 
} from '../utils/googleSheetsSync';

interface DutyLivingSkillsViewProps {
  sessions: DutyLivingSkillSession[];
  onUpdateSessions: (sessions: DutyLivingSkillSession[]) => void;
  googleSheetUrl?: string;
  onSyncGoogleSheets?: () => Promise<void>;
  isSyncing?: boolean;
  isAdmin?: boolean;
  branding?: SchoolBranding;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  lastSyncedAt?: string;
  autoSyncEvery24Hours?: boolean;
}

export const DutyLivingSkillsView: React.FC<DutyLivingSkillsViewProps> = ({
  sessions,
  onUpdateSessions,
  googleSheetUrl,
  onSyncGoogleSheets,
  isSyncing = false,
  isAdmin = false,
  branding,
  onShowToast,
  lastSyncedAt,
  autoSyncEvery24Hours = true
}) => {
  // Sort sessions chronologically (newest dates first or upcoming first)
  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => {
      const dateA = parseDateString(a.tarikh);
      const dateB = parseDateString(b.tarikh);
      if (!dateA || !dateB) return 0;
      return dateB.getTime() - dateA.getTime();
    });
  }, [sessions]);

  // Determine current or closest session
  const currentOrClosest = useMemo(() => {
    return findCurrentOrClosestSession(sortedSessions);
  }, [sortedSessions]);

  // Selected session state defaults to the CURRENT or closest active session!
  const [selectedSessionId, setSelectedSessionId] = useState<string>(() => {
    return currentOrClosest?.id || (sortedSessions.length > 0 ? sortedSessions[0].id : '');
  });

  // Whenever sessions are updated, ensure selected session defaults to current/closest
  useEffect(() => {
    if (currentOrClosest && (!selectedSessionId || !sortedSessions.some(s => s.id === selectedSessionId))) {
      setSelectedSessionId(currentOrClosest.id);
    }
  }, [currentOrClosest, sortedSessions, selectedSessionId]);

  const [searchQuery, setSearchQuery] = useState('');

  // Manual Add/Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sessionToEdit, setSessionToEdit] = useState<DutyLivingSkillSession | null>(null);

  // Direct Paste / Clipboard Import Modal
  const [isPasteModalOpen, setIsPasteModalOpen] = useState(false);
  const [pastedContent, setPastedContent] = useState('');

  // Form states
  const [tarikh, setTarikh] = useState('');
  const [masa, setMasa] = useState('2.20 - 3.30 pm');
  const [aktiviti, setAktiviti] = useState('');
  const [objektifInput, setObjektifInput] = useState('');
  const [bahan, setBahan] = useState('');
  const [guruPenggantiInput, setGuruPenggantiInput] = useState('');
  const [classAssignments, setClassAssignments] = useState<
    { kelas: string; gurus: string }[]
  >([
    { kelas: '1 Explorer', gurus: '' },
    { kelas: '1 Reader', gurus: '' },
    { kelas: '2 Maker', gurus: '' },
    { kelas: '2 Discoverer', gurus: '' }
  ]);

  // Current selected session object
  const currentSession = useMemo(() => {
    if (!sortedSessions || sortedSessions.length === 0) return null;
    return sortedSessions.find(s => s.id === selectedSessionId) || sortedSessions[0];
  }, [sortedSessions, selectedSessionId]);

  // Session index for previous/next navigation
  const currentSessionIndex = useMemo(() => {
    if (!currentSession) return -1;
    return sortedSessions.findIndex(s => s.id === currentSession.id);
  }, [sortedSessions, currentSession]);

  // Filtered sessions for search
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sortedSessions;
    const q = searchQuery.toLowerCase();
    return sortedSessions.filter(s => {
      const matchTarikh = s.tarikh.toLowerCase().includes(q);
      const matchAktiviti = s.aktiviti.toLowerCase().includes(q);
      const matchGurus = s.classAssignments.some(c => 
        c.gurus.some(g => g.toLowerCase().includes(q))
      );
      const matchSubs = s.guruPengganti?.some(g => g.toLowerCase().includes(q));
      return matchTarikh || matchAktiviti || matchGurus || matchSubs;
    });
  }, [sortedSessions, searchQuery]);

  // Helper to determine status of a session date (Hari Ini, Akan Datang, Lepas)
  const getSessionDateStatus = (dateStr: string) => {
    const d = parseDateString(dateStr);
    if (!d) return { label: 'Jadual', color: 'bg-slate-100 text-slate-700 border-slate-200' };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);

    const diff = d.getTime() - today.getTime();
    if (diff === 0) {
      return { 
        label: 'Hari Ini (Semasa)', 
        color: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold',
        isToday: true 
      };
    } else if (diff > 0) {
      return { 
        label: 'Akan Datang', 
        color: 'bg-blue-100 text-blue-800 border-blue-300 font-bold',
        isUpcoming: true 
      };
    } else {
      return { 
        label: 'Selesai / Lepas', 
        color: 'bg-slate-100 text-slate-600 border-slate-200 font-medium',
        isPast: true 
      };
    }
  };

  const handleJumpToCurrent = () => {
    if (currentOrClosest) {
      setSelectedSessionId(currentOrClosest.id);
      onShowToast(`Paparan ditukar ke tarikh semasa: ${currentOrClosest.tarikh}`, 'info');
    }
  };

  const handlePrevSession = () => {
    if (currentSessionIndex < sortedSessions.length - 1) {
      setSelectedSessionId(sortedSessions[currentSessionIndex + 1].id);
    }
  };

  const handleNextSession = () => {
    if (currentSessionIndex > 0) {
      setSelectedSessionId(sortedSessions[currentSessionIndex - 1].id);
    }
  };

  const handleOpenAddModal = () => {
    setSessionToEdit(null);
    setTarikh('');
    setMasa('2.20 - 3.30 pm');
    setAktiviti('');
    setObjektifInput('');
    setBahan('');
    setGuruPenggantiInput('');
    setClassAssignments([
      { kelas: '1 Explorer', gurus: '' },
      { kelas: '1 Reader', gurus: '' },
      { kelas: '2 Maker', gurus: '' },
      { kelas: '2 Discoverer', gurus: '' }
    ]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (session: DutyLivingSkillSession) => {
    setSessionToEdit(session);
    setTarikh(session.tarikh);
    setMasa(session.masa);
    setAktiviti(session.aktiviti);
    setObjektifInput(session.objektif.join('\n'));
    setBahan(session.bahan || '');
    setGuruPenggantiInput(session.guruPengganti?.join(', ') || '');
    setClassAssignments(
      session.classAssignments.map(c => ({
        kelas: c.kelas,
        gurus: c.gurus.join(', ')
      }))
    );
    setIsModalOpen(true);
  };

  const handleDeleteSession = (id: string) => {
    if (confirm('Adakah anda pasti untuk memadam rekod tarikh bertugas ini?')) {
      const updated = sessions.filter(s => s.id !== id);
      onUpdateSessions(updated);
      onShowToast('Rekod duty living skills berjaya dipadam.', 'info');
      if (selectedSessionId === id && updated.length > 0) {
        setSelectedSessionId(updated[0].id);
      }
    }
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tarikh.trim()) {
      onShowToast('Sila masukkan tarikh.', 'error');
      return;
    }

    const parsedObjektif = objektifInput
      .split('\n')
      .map(o => o.trim())
      .filter(Boolean);

    const parsedPengganti = guruPenggantiInput
      .split(/[,;\n]/)
      .map(g => g.trim())
      .filter(Boolean);

    const parsedAssignments = classAssignments
      .filter(c => c.kelas.trim())
      .map(c => ({
        kelas: c.kelas.trim(),
        gurus: c.gurus
          .split(/[,;\n]/)
          .map(g => g.trim())
          .filter(Boolean)
      }));

    if (sessionToEdit) {
      const updated = sessions.map(s => {
        if (s.id === sessionToEdit.id) {
          return {
            ...s,
            tarikh: tarikh.trim(),
            masa: masa.trim(),
            aktiviti: aktiviti.trim(),
            objektif: parsedObjektif,
            bahan: bahan.trim(),
            guruPengganti: parsedPengganti,
            classAssignments: parsedAssignments
          };
        }
        return s;
      });
      onUpdateSessions(updated);
      onShowToast('Sesi bertugas berjaya dikemaskini.', 'success');
    } else {
      const newSession: DutyLivingSkillSession = {
        id: `dls-${Date.now()}`,
        tarikh: tarikh.trim(),
        masa: masa.trim(),
        aktiviti: aktiviti.trim(),
        objektif: parsedObjektif,
        bahan: bahan.trim(),
        guruPengganti: parsedPengganti,
        classAssignments: parsedAssignments
      };
      onUpdateSessions([newSession, ...sessions]);
      setSelectedSessionId(newSession.id);
      onShowToast('Sesi bertugas baru berjaya ditambah.', 'success');
    }
    setIsModalOpen(false);
  };

  // Direct paste import handler
  const handleProcessPastedData = () => {
    if (!pastedContent.trim()) {
      onShowToast('Sila tampal teks atau jadual dari Google Sheets terlebih dahulu.', 'error');
      return;
    }

    try {
      const parsedSessions = parseDutyLivingSkillsCsv(pastedContent);
      if (parsedSessions.length === 0) {
        onShowToast('Tiada jadual Duty Living Skills dikesan dalam teks yang ditampal.', 'error');
        return;
      }

      // Merge with existing sessions (replace sessions matching same tarikh, or add new)
      const merged = [...sessions];
      parsedSessions.forEach(ps => {
        const existIdx = merged.findIndex(
          m => m.tarikh.trim().toLowerCase() === ps.tarikh.trim().toLowerCase()
        );
        if (existIdx !== -1) {
          merged[existIdx] = { ...merged[existIdx], ...ps };
        } else {
          merged.unshift(ps);
        }
      });

      onUpdateSessions(merged);
      if (parsedSessions.length > 0) {
        setSelectedSessionId(parsedSessions[0].id);
      }
      setIsPasteModalOpen(false);
      setPastedContent('');
      onShowToast(`Berjaya mengimport ${parsedSessions.length} sesi bertugas terus dari Google Sheets!`, 'success');
    } catch (err: any) {
      onShowToast(`Ralat memproses jadual: ${err?.message || 'Format tidak sah'}`, 'error');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const sheetInfo = googleSheetUrl ? parseGoogleDriveOrSheetUrl(googleSheetUrl) : null;
  const currentStatus = currentSession ? getSessionDateStatus(currentSession.tarikh) : null;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-teal-800 via-emerald-800 to-indigo-950 rounded-3xl p-6 sm:p-7 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-white/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                Jadual & Tugasan Rasmi
              </span>
              <span className="text-emerald-200 text-xs font-semibold">
                {branding?.schoolName || 'Sekolah Tinta'}
              </span>
              {autoSyncEvery24Hours && (
                <span className="bg-emerald-950/80 text-emerald-300 border border-emerald-700/80 text-[10px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1">
                  <RefreshCw className="w-2.5 h-2.5" />
                  <span>Auto-Sync 24 Jam: Aktif</span>
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2.5">
              <span>Duty Living Skills</span>
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 max-w-2xl leading-relaxed">
              Jadual guru bertugas mingguan, aktiviti Living Skills, objektif pembelajaran dan senarai bahan bagi murid Sekolah Tinta. Diselaraskan terus dari Google Sheets.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
            {googleSheetUrl && (
              <>
                <button
                  onClick={onSyncGoogleSheets}
                  disabled={isSyncing}
                  className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 text-xs font-black px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
                  title="Segerak kemas kini terkini terus dari fail Google Sheets"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Menyegerak...' : 'Segerak Google Sheets'}</span>
                </button>

                {sheetInfo?.isValid && (
                  <a
                    href={sheetInfo.editUrl || googleSheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3 py-2.5 rounded-xl transition flex items-center space-x-1.5 border border-white/20"
                    title="Buka fail Google Sheets di tab baru"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-amber-300" />
                    <span>Buka Sheet</span>
                    <ExternalLink className="w-3 h-3 text-slate-300" />
                  </a>
                )}
              </>
            )}

            {/* Direct Paste / Copy-Paste Modal Button */}
            <button
              onClick={() => setIsPasteModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 border border-indigo-400/40 shadow-xs cursor-pointer"
              title="Tampal jadual terus dari Google Sheets"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Tampal dari Sheet</span>
            </button>

            <button
              onClick={handlePrint}
              className="bg-white/15 hover:bg-white/25 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center space-x-1.5 border border-white/20 cursor-pointer"
              title="Cetak jadual bertugas"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Cetak Jadual</span>
            </button>

            {isAdmin && (
              <button
                onClick={handleOpenAddModal}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Tarikh</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* TARIKH SEMASA & NAVIGATOR JADUAL (Penyelesaian isu slide tarikh) */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-slate-100">
          {/* Main Date Selector Dropdown & Previous/Next buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>Pilih Tarikh:</span>
            </span>

            {/* Dropdown with all dates */}
            <div className="relative min-w-[240px] sm:min-w-[280px]">
              <select
                value={selectedSessionId}
                onChange={(e) => setSelectedSessionId(e.target.value)}
                className="w-full bg-slate-50 hover:bg-white focus:bg-white text-slate-900 font-black text-xs sm:text-sm px-3.5 py-2.5 rounded-2xl border-2 border-slate-300 focus:border-emerald-500 focus:outline-none transition shadow-2xs cursor-pointer"
              >
                {sortedSessions.map((session) => {
                  const stat = getSessionDateStatus(session.tarikh);
                  const isCurrent = currentOrClosest?.id === session.id;
                  return (
                    <option key={session.id} value={session.id}>
                      {session.tarikh} {isCurrent ? '🟢 [SESI SEMASA / TERKINI]' : `(${stat.label})`} - {session.masa}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Prev / Next controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrevSession}
                disabled={currentSessionIndex >= sortedSessions.length - 1}
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-slate-700 transition cursor-pointer"
                title="Tarikh Sebelumnya"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleNextSession}
                disabled={currentSessionIndex <= 0}
                className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-40 text-slate-700 transition cursor-pointer"
                title="Tarikh Seterusnya"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Jump to Current Date Button */}
            {currentOrClosest && (
              <button
                type="button"
                onClick={handleJumpToCurrent}
                className={`text-xs font-black px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5 cursor-pointer shadow-2xs ${
                  currentSession?.id === currentOrClosest.id
                    ? 'bg-emerald-600 text-white ring-2 ring-emerald-400'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300'
                }`}
                title="Papar terus sesi tarikh semasa"
              >
                <Target className="w-3.5 h-3.5" />
                <span>🎯 Tarikh Semasa ({currentOrClosest.tarikh})</span>
              </button>
            )}
          </div>

          {/* Search box & Current Date Status Pill */}
          <div className="flex items-center gap-3 w-full lg:w-auto">
            {currentStatus && (
              <span className={`text-[11px] px-3 py-1.5 rounded-xl border flex items-center gap-1.5 shrink-0 ${currentStatus.color}`}>
                <span className={`w-2 h-2 rounded-full ${currentStatus.isToday ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
                <span>{currentStatus.label}</span>
              </span>
            )}

            <div className="relative flex-1 lg:w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari guru, kelas, aktiviti..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-slate-50 focus:bg-white"
              />
            </div>
          </div>
        </div>

        {/* Quick Date Pills: Show all available dates with active highlight */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 uppercase tracking-wide">
            Pilihan Pantas:
          </span>
          {filteredSessions.map((session) => {
            const isSelected = session.id === (currentSession?.id || selectedSessionId);
            const isCurrent = currentOrClosest?.id === session.id;
            return (
              <button
                key={session.id}
                onClick={() => setSelectedSessionId(session.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-xs'
                    : isCurrent
                    ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                {isCurrent && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>}
                <span>{session.tarikh}</span>
                {isCurrent && (
                  <span className="text-[9px] bg-emerald-600 text-white px-1.5 py-0.2 rounded-md font-black">
                    Semasa
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Display */}
      {currentSession ? (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden print:border-none print:shadow-none">
          {/* Header of the Session */}
          <div className="bg-slate-900 text-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="bg-emerald-500 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-md uppercase">
                  Sesi Terpilih
                </span>
                <span className="text-emerald-400 text-xs font-mono font-bold">
                  {currentSession.tarikh}
                </span>
                {currentSession.id === currentOrClosest?.id && (
                  <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-md">
                    SESI MINGGU INI
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-white flex items-center gap-2">
                <span>Duty Living Skills</span>
                <span className="text-emerald-400 font-normal">({currentSession.tarikh})</span>
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <div className="bg-slate-800/90 border border-slate-700 px-3.5 py-2 rounded-xl flex items-center space-x-2 text-xs text-slate-200">
                <Clock className="w-4 h-4 text-amber-400" />
                <span className="font-mono font-bold">Masa: {currentSession.masa}</span>
              </div>

              {isAdmin && (
                <div className="flex items-center gap-1.5 print:hidden">
                  <button
                    onClick={() => handleOpenEditModal(currentSession)}
                    className="p-2 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition cursor-pointer"
                    title="Sunting Sesi Ini"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteSession(currentSession.id)}
                    className="p-2 hover:bg-rose-950/60 rounded-lg text-rose-400 hover:text-rose-300 transition cursor-pointer"
                    title="Padam Sesi Ini"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-6">
            {/* Table: KELAS | GURU | AKTIVITI | OBJEKTIF | BAHAN */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-2xs">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-extrabold uppercase text-[11px] border-b border-slate-200">
                    <th className="p-3.5 w-36 sm:w-44 border-r border-slate-200 bg-slate-200/70">
                      KELAS
                    </th>
                    <th className="p-3.5 w-64 sm:w-72 border-r border-slate-200 bg-slate-200/70">
                      GURU BERTUGAS
                    </th>
                    <th className="p-3.5 w-60 sm:w-72 border-r border-slate-200 bg-amber-100 text-amber-950 font-black">
                      AKTIVITI
                    </th>
                    <th className="p-3.5 border-r border-slate-200 bg-slate-200/70">
                      OBJEKTIF
                    </th>
                    <th className="p-3.5 w-56 sm:w-64 bg-slate-200/70">
                      BAHAN / CATATAN
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {currentSession.classAssignments.map((assignment, idx) => {
                    const isFirstRow = idx === 0;
                    const totalRows = currentSession.classAssignments.length;

                    return (
                      <tr key={idx} className="hover:bg-slate-50 transition">
                        {/* KELAS */}
                        <td className="p-3.5 font-black text-slate-900 border-r border-slate-200 bg-slate-50/60 text-sm">
                          {assignment.kelas}
                        </td>

                        {/* GURU */}
                        <td className="p-3.5 border-r border-slate-200 font-bold text-slate-800">
                          <div className="space-y-1.5">
                            {assignment.gurus.map((guru, gIdx) => (
                              <div 
                                key={gIdx}
                                className="bg-white text-slate-900 border border-slate-200 px-2.5 py-1.5 rounded-lg text-xs font-black flex items-center gap-1.5 shadow-2xs"
                              >
                                <UserCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                <span>{guru}</span>
                              </div>
                            ))}
                          </div>
                        </td>

                        {/* AKTIVITI (Spans across all rows) */}
                        {isFirstRow && (
                          <td 
                            rowSpan={totalRows}
                            className={`p-4 border-r border-slate-200 align-top ${
                              currentSession.aktiviti ? 'bg-amber-500/10' : 'bg-slate-50/40'
                            }`}
                          >
                            {currentSession.aktiviti ? (
                              <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-300 text-amber-950 space-y-1">
                                <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 block">
                                  Tajuk Aktiviti
                                </span>
                                <p className="font-black text-sm text-amber-950 leading-snug">
                                  {currentSession.aktiviti}
                                </p>
                              </div>
                            ) : (
                              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-400 space-y-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                  Tajuk Aktiviti
                                </span>
                                <p className="font-medium text-xs text-slate-400 italic">
                                  (Kosong / Tiada aktiviti)
                                </p>
                              </div>
                            )}
                          </td>
                        )}

                        {/* OBJEKTIF */}
                        {isFirstRow && (
                          <td 
                            rowSpan={totalRows}
                            className="p-4 border-r border-slate-200 align-top space-y-2 bg-white"
                          >
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                              Sasaran Pembelajaran Murid
                            </span>
                            <ul className="space-y-2 text-slate-700 text-xs leading-relaxed">
                              {currentSession.objektif && currentSession.objektif.length > 0 ? (
                                currentSession.objektif.map((obj, oIdx) => (
                                  <li key={oIdx} className="flex items-start gap-2">
                                    <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                                      {oIdx + 1}
                                    </span>
                                    <span>{obj}</span>
                                  </li>
                                ))
                              ) : (
                                <li className="text-slate-400 italic text-xs">(Kosong / Tiada objektif)</li>
                              )}
                            </ul>
                          </td>
                        )}

                        {/* BAHAN */}
                        {isFirstRow && (
                          <td 
                            rowSpan={totalRows}
                            className="p-4 align-top space-y-2 bg-white"
                          >
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                              Keperluan & Demonstrasi
                            </span>
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs leading-relaxed whitespace-pre-line">
                              {currentSession.bahan ? currentSession.bahan : (
                                <span className="text-slate-400 italic">(Kosong / Tiada bahan)</span>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}

                  {/* Guru Pengganti Row */}
                  <tr className="bg-slate-100/90 font-bold border-t-2 border-slate-300">
                    <td className="p-3.5 font-black text-slate-900 border-r border-slate-200 bg-slate-200/80">
                      Guru Pengganti
                    </td>
                    <td colSpan={4} className="p-3.5">
                      {currentSession.guruPengganti && currentSession.guruPengganti.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[10px] text-slate-500 font-semibold uppercase">
                            Pengganti Bertugas:
                          </span>
                          {currentSession.guruPengganti.map((guru, gIdx) => (
                            <span 
                              key={gIdx}
                              className="bg-indigo-50 text-indigo-900 border border-indigo-200 px-2.5 py-1 rounded-md text-xs font-bold inline-flex items-center gap-1 shadow-2xs"
                            >
                              <UserCheck className="w-3 h-3 text-indigo-600" />
                              {guru}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 italic text-xs">
                          Tiada guru pengganti didaftarkan bagi sesi ini.
                        </span>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Quick Cards Grid Summary for Mobile / Easy Scanning */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5 print:hidden">
              {currentSession.classAssignments.map((assignment, idx) => (
                <div 
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 shadow-2xs hover:border-emerald-300 transition"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-black text-sm text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg border border-slate-200">
                      {assignment.kelas}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {assignment.gurus.length} Guru
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {assignment.gurus.map((g, gIdx) => (
                      <div key={gIdx} className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                        <span className="truncate">{g}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Calendar className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-800">Tiada Data Duty Living Skills</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Masukkan pautan Google Sheets dalam Master Admin atau tekan butang &quot;Tampal dari Sheet&quot; di atas untuk mendaftar jadual bertugas.
          </p>
        </div>
      )}

      {/* DIRECT PASTE MODAL (Salin & Tampal Terus dari Google Sheets) */}
      {isPasteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ClipboardPaste className="w-5 h-5 text-indigo-600" />
                <h3 className="font-black text-base text-slate-900">
                  Salin & Tampal Terus Jadual Google Sheets
                </h3>
              </div>
              <button
                onClick={() => setIsPasteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-950 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <Info className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Penyelesaian 100% Berjaya Tanpa Masalah Capaian Google Drive:</span>
              </p>
              <p className="text-indigo-800 leading-relaxed">
                Di Google Sheets anda, pilih sel jadual (cth: dari &quot;Duty Living Skills&quot; hingga baris &quot;Guru Pengganti&quot;), tekan <kbd className="bg-white px-1.5 py-0.5 rounded border border-indigo-200 font-mono font-bold">Ctrl + C</kbd>, kemudian tampal (<kbd className="bg-white px-1.5 py-0.5 rounded border border-indigo-200 font-mono font-bold">Ctrl + V</kbd>) ke dalam ruangan di bawah.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block font-bold text-slate-700 text-xs">
                Tampal Teks / Jadual Google Sheets Di Sini:
              </label>
              <textarea
                rows={9}
                value={pastedContent}
                onChange={(e) => setPastedContent(e.target.value)}
                placeholder={`Duty Living Skills\nTarikh\t: 2/10/2026\nMasa\t: 2.20 - 3.30 pm\n\nKELAS\tGURU\tAKTIVITI\tOBJEKTIF\tBAHAN\n1 Explorer\tNama Guru 1, Nama Guru 2\n1 Reader\tNama Guru 3\n2 Maker\tNama Guru 4\n2 Discoverer\tNama Guru 5\nGuru Pengganti\tGuru Gantian 1, Guru Gantian 2`}
                className="w-full p-3.5 rounded-2xl border border-slate-300 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-slate-50 focus:bg-white leading-relaxed"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsPasteModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100 text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleProcessPastedData}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Proses & Kemaskini Web</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-base text-slate-900">
                {sessionToEdit ? 'Sunting Sesi Duty Living Skills' : 'Tambah Sesi Duty Living Skills Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSession} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tarikh (Cth: 2/10/2026) *
                  </label>
                  <input
                    type="text"
                    required
                    value={tarikh}
                    onChange={(e) => setTarikh(e.target.value)}
                    placeholder="2/10/2026"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Masa (Cth: 2.20 - 3.30 pm)
                  </label>
                  <input
                    type="text"
                    value={masa}
                    onChange={(e) => setMasa(e.target.value)}
                    placeholder="2.20 - 3.30 pm"
                    className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Aktiviti (Tajuk Program) *
                </label>
                <input
                  type="text"
                  required
                  value={aktiviti}
                  onChange={(e) => setAktiviti(e.target.value)}
                  placeholder="Cth: &quot;I CAN TAKE CARE OF MYSELF&quot; / Pengenalan Living Skills"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Objektif (Satu baris setiap objektif)
                </label>
                <textarea
                  rows={3}
                  value={objektifInput}
                  onChange={(e) => setObjektifInput(e.target.value)}
                  placeholder="Murid memahami maksud Living Skills...&#10;Murid dapat mengenal perkara asas penjagaan diri..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 leading-relaxed"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Bahan / Catatan Keperluan
                </label>
                <textarea
                  rows={2}
                  value={bahan}
                  onChange={(e) => setBahan(e.target.value)}
                  placeholder="Cth: - worksheet (disediakan oleh guru) / Lagu Negaraku..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Guru Pengganti (Pisahkan dengan koma atau baris baru)
                </label>
                <input
                  type="text"
                  value={guruPenggantiInput}
                  onChange={(e) => setGuruPenggantiInput(e.target.value)}
                  placeholder="Cth: Cikgu A, Cikgu B (pisahkan dengan koma)"
                  className="w-full p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                />
              </div>

              {/* Class & Teacher assignments */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="block font-bold text-slate-700">
                  Agihan Guru Mengikut Kelas:
                </label>
                <div className="space-y-2">
                  {classAssignments.map((ca, idx) => (
                    <div key={idx} className="grid grid-cols-3 gap-2 items-center">
                      <input
                        type="text"
                        value={ca.kelas}
                        onChange={(e) => {
                          const updated = [...classAssignments];
                          updated[idx].kelas = e.target.value;
                          setClassAssignments(updated);
                        }}
                        placeholder="Nama Kelas"
                        className="p-2 rounded-xl border border-slate-300 font-bold bg-slate-50"
                      />
                      <input
                        type="text"
                        value={ca.gurus}
                        onChange={(e) => {
                          const updated = [...classAssignments];
                          updated[idx].gurus = e.target.value;
                          setClassAssignments(updated);
                        }}
                        placeholder="Nama guru (cth: Cikgu A, Cikgu B)"
                        className="col-span-2 p-2 rounded-xl border border-slate-300 font-bold"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black shadow-sm"
                >
                  Simpan Sesi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
