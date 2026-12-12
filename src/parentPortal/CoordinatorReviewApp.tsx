import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Link2, RefreshCw, Sparkles, Trophy, XCircle } from 'lucide-react';
import type { AchievementPlace, CoCuCategory, EventLevel } from '../types';
import type { AchievementRow, ParentLinkRow, PajskParticipationType } from './types';
import {
  ACHIEVEMENT_PLACES,
  ACHIEVEMENT_PLACE_LABELS,
  EVENT_LEVELS,
  PARTICIPATION_TYPES,
  buildReviewRow,
  decisionScores,
  fromSheetEnum,
  isDriveUrl,
  parseStoredReview,
} from './logic';
import {
  Role,
  getReviewData,
  reviewAchievement,
  setLinkStatus,
  updateAchievementRow,
  whoami,
} from './parentBackend';
import { GoogleUser, useGoogleUser } from './googleAuth';
import { Field, PortalShell, SignInCard, StatusBadge, inputCls } from './PortalShell';

const CATEGORIES: CoCuCategory[] = ['Sukan & Permainan', 'Kelab & Persatuan', 'Unit Beruniform', 'Umum/Munasabah'];
const PTYPES = PARTICIPATION_TYPES.map((p) => p.id);

export const CoordinatorReviewApp: React.FC = () => {
  const user = useGoogleUser();
  const [role, setRole] = useState<Role | null>(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    setRole(null);
    setErr('');
    if (!user) return;
    whoami()
      .then((r) => setRole(r.role))
      .catch((e) => setErr((e as Error).message));
  }, [user?.idToken]);

  return (
    <PortalShell title="Semakan Penyelaras Kokurikulum" subtitle="Sahkan pautan ibu bapa dan luluskan pencapaian luar sekolah" user={user}>
      {!user ? (
        <SignInCard heading="Log masuk Penyelaras Kokurikulum" note="Hanya e-mel Penyelaras Kokurikulum yang didaftarkan dalam Sheet boleh menyemak dan meluluskan." />
      ) : err ? (
        <p className="max-w-md mx-auto bg-rose-50 text-rose-700 text-sm rounded-xl px-3 py-2">{err}</p>
      ) : role === null ? (
        <p className="text-center text-sm text-slate-500">Menyemak akses...</p>
      ) : role !== 'admin' && role !== 'open' ? (
        <div className="max-w-md mx-auto bg-white border border-rose-200 rounded-3xl p-6 text-sm space-y-2">
          <p className="font-black text-rose-700">Akses tidak dibenarkan</p>
          <p className="text-slate-600">
            Akaun <b>{user.email}</b> bukan Penyelaras Kokurikulum. Hanya penyelaras boleh menyemak dan meluluskan penghantaran ibu bapa.
          </p>
        </div>
      ) : (
        <ReviewHome user={user} openMode={role === 'open'} />
      )}
    </PortalShell>
  );
};

const ReviewHome: React.FC<{ user: GoogleUser; openMode: boolean }> = ({ user, openMode }) => {
  const [tab, setTab] = useState<'pencapaian' | 'pautan' | 'sejarah'>('pencapaian');
  const [links, setLinks] = useState<ParentLinkRow[]>([]);
  const [subs, setSubs] = useState<AchievementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openSub, setOpenSub] = useState<AchievementRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const d = await getReviewData();
      setLinks(d.links);
      setSubs(d.submissions.sort((a, b) => String(b['MASA HANTAR'] || '').localeCompare(String(a['MASA HANTAR'] || ''))));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const status = (r: AchievementRow) => String(r['STATUS SEMAKAN'] || 'MENUNGGU').toUpperCase();
  const pendingSubs = subs.filter((s) => status(s) === 'MENUNGGU');
  const history = subs.filter((s) => status(s) !== 'MENUNGGU');
  const pendingLinks = links.filter((l) => String(l['STATUS AKAUN'] || '').toUpperCase().startsWith('MENUNGGU'));

  if (openSub) {
    return (
      <SubmissionReview
        sub={openSub}
        onClose={(changed) => {
          setOpenSub(null);
          if (changed) load();
        }}
      />
    );
  }

  const tabBtn = (id: typeof tab, label: string, count?: number) => (
    <button
      onClick={() => setTab(id)}
      className={`px-3 py-2 rounded-xl text-xs font-bold ${tab === id ? 'bg-[#FACC15] text-slate-950' : 'bg-white border border-slate-200 text-slate-600'}`}
    >
      {label}
      {count ? <span className="ml-1.5 bg-rose-600 text-white rounded-full px-1.5">{count}</span> : null}
    </button>
  );

  return (
    <div className="space-y-4">
      {openMode && (
        <p className="bg-amber-50 text-amber-800 text-xs rounded-xl px-3 py-2">
          Sheet dalam mod terbuka (TETAPAN "GOOGLE CLIENT ID" kosong): sesiapa yang tahu alamat skrip boleh mengubah data. Sila tetapkan Client ID.
        </p>
      )}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          {tabBtn('pencapaian', 'Pencapaian menunggu', pendingSubs.length)}
          {tabBtn('pautan', 'Pautan anak menunggu', pendingLinks.length)}
          {tabBtn('sejarah', 'Sejarah')}
        </div>
        <button onClick={load} className="flex items-center gap-1 text-xs font-bold text-blue-600">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat semula
        </button>
      </div>
      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-xl px-3 py-2">{error}</p>}

      {tab === 'pencapaian' && <SubmissionList subs={pendingSubs} empty="Tiada pencapaian menunggu semakan." onOpen={setOpenSub} />}
      {tab === 'sejarah' && <SubmissionList subs={history} empty="Belum ada sejarah semakan." onOpen={setOpenSub} />}
      {tab === 'pautan' && (
        <div className="space-y-3">
          {pendingLinks.length === 0 && <p className="text-sm text-slate-500">Tiada permohonan pautan menunggu.</p>}
          {pendingLinks.map((l) => (
            <LinkReview key={`${l['EMEL IBU BAPA']}_${l['ID MURID']}`} link={l} onChanged={load} />
          ))}
        </div>
      )}
      <p className="text-[11px] text-slate-400 text-center">Log masuk sebagai {user.email}</p>
    </div>
  );
};

const SubmissionList: React.FC<{ subs: AchievementRow[]; empty: string; onOpen: (s: AchievementRow) => void }> = ({ subs, empty, onOpen }) =>
  subs.length === 0 ? (
    <p className="text-sm text-slate-500">{empty}</p>
  ) : (
    <ul className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100">
      {subs.map((s) => {
        const stored = parseStoredReview(String(s['SEMAKAN AI'] || ''));
        const warn = stored?.suggestion?.warnings.length || 0;
        return (
          <li key={String(s['ID BUKTI'])}>
            <button onClick={() => onOpen(s)} className="w-full text-left px-5 py-3 hover:bg-slate-50 flex items-center gap-3">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate">{String(s['NAMA PROGRAM'] || '')}</p>
                <p className="text-xs text-slate-500 truncate">
                  {String(s['NAMA MURID'] || '')} ({String(s['KELAS'] || '-')}) · {String(s['PERINGKAT PENGLIBATAN'] || '')} ·{' '}
                  {String(s['PENCAPAIAN'] || '')}
                  {s['MARKAH CADANGAN'] ? ` · cadangan ${String(s['MARKAH CADANGAN'])}` : ''}
                </p>
              </div>
              {warn > 0 && (
                <span className="text-[11px] font-bold text-amber-700 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {warn}
                </span>
              )}
              <StatusBadge status={String(s['STATUS SEMAKAN'] || 'MENUNGGU')} />
            </button>
          </li>
        );
      })}
    </ul>
  );

const LinkReview: React.FC<{ link: ParentLinkRow; onChanged: () => void }> = ({ link, onChanged }) => {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const act = async (status: 'AKTIF' | 'DITOLAK') => {
    setBusy(true);
    setErr('');
    try {
      await setLinkStatus(link, status);
      onChanged();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
      <div className="flex items-start gap-3">
        <Link2 className="w-4 h-4 text-blue-600 mt-1" />
        <div className="flex-1 text-sm">
          <p className="font-bold">
            {link['NAMA IBU / BAPA / PENJAGA'] || link['EMEL IBU BAPA']} ({link['HUBUNGAN'] || '-'}) → {link['NAMA MURID']} · {link['KELAS']}
          </p>
          <p className="text-xs text-slate-500">
            {link['EMEL IBU BAPA']}
            {link['NO TELEFON'] ? ` · ${link['NO TELEFON']}` : ''} · ID murid {link['ID MURID']}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">Pastikan e-mel dan nama ini memang ibu bapa / penjaga murid tersebut sebelum mengesahkan.</p>
        </div>
      </div>
      {err && <p className="text-xs text-rose-700">{err}</p>}
      <div className="flex gap-2 justify-end">
        <button disabled={busy} onClick={() => act('DITOLAK')} className="flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl border border-rose-200 text-rose-700">
          <XCircle className="w-4 h-4" /> Tolak
        </button>
        <button disabled={busy} onClick={() => act('AKTIF')} className="flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-emerald-600 text-white">
          <CheckCircle2 className="w-4 h-4" /> Sahkan pautan
        </button>
      </div>
    </div>
  );
};

const DriveLink: React.FC<{ label: string; url: unknown }> = ({ label, url }) => {
  const u = String(url || '');
  return isDriveUrl(u) ? (
    <a href={u} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 bg-blue-50 hover:bg-blue-100 text-blue-800 font-bold text-sm rounded-2xl p-4">
      <ExternalLink className="w-4 h-4" /> Buka {label}
    </a>
  ) : (
    <div className="flex-1 bg-rose-50 text-rose-700 text-sm rounded-2xl p-4 text-center">{label} tiada</div>
  );
};

const SubmissionReview: React.FC<{ sub: AchievementRow; onClose: (changed: boolean) => void }> = ({ sub, onClose }) => {
  const stored = useMemo(() => parseStoredReview(String(sub['SEMAKAN AI'] || '')), [sub]);
  const analysis = stored?.analysis;
  const suggestion = stored?.suggestion;
  const readOnly = String(sub['STATUS SEMAKAN'] || 'MENUNGGU').toUpperCase() !== 'MENUNGGU';

  const sheetLevel = fromSheetEnum(sub['PERINGKAT PENGLIBATAN'], EVENT_LEVELS);
  const sheetType = fromSheetEnum(sub['JAWATAN / PENGLIBATAN'], PTYPES);
  const sheetPlace = fromSheetEnum(sub['PENCAPAIAN'], ACHIEVEMENT_PLACES);
  const sheetCategory = fromSheetEnum(sub['KATEGORI'], CATEGORIES);

  // Nilai awal: keputusan tersimpan (jika sudah disemak) > andaian AI > tuntutan ibu bapa.
  const init = <T,>(saved: T | undefined, sug: T | undefined, fallback: T) => (readOnly ? saved ?? fallback : sug ?? saved ?? fallback);
  const [category, setCategory] = useState<CoCuCategory | ''>(sheetCategory || '');
  const [level, setLevel] = useState<EventLevel>(init(sheetLevel, suggestion?.level, 'Daerah / Zon'));
  const [ptype, setPtype] = useState<PajskParticipationType>(init(sheetType, suggestion?.participationType, 'Penglibatan 1'));
  const [achievement, setAchievement] = useState<AchievementPlace>(init(sheetPlace, suggestion?.achievement, 'Penyertaan Sahaja'));
  const [participationCounted, setParticipationCounted] = useState(suggestion ? suggestion.participationCounted : true);
  const [note, setNote] = useState(String(sub['CATATAN PENYELARAS'] || ''));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const scores = decisionScores({ level, participationType: ptype, achievement, participationCounted });
  const id = String(sub['ID BUKTI']);

  const act = async (approve: boolean) => {
    setErr('');
    if (approve && !category) return setErr('Pilih kategori yang layak dahulu.');
    if (!approve && !note.trim()) return setErr('Nyatakan sebab penolakan untuk ibu bapa.');
    setBusy(true);
    try {
      if (approve) {
        const r = buildReviewRow(id, { category: category as CoCuCategory, level, participationType: ptype, achievement, participationCounted, note: note.trim() });
        await updateAchievementRow(r.row);
        await reviewAchievement({ id, status: 'LULUS', score: r.score, category: r.category, note: note.trim() });
      } else {
        await reviewAchievement({ id, status: 'DITOLAK', note: note.trim() });
      }
      onClose(true);
    } catch (e) {
      setErr((e as Error).message || 'Gagal menyimpan. Sila cuba lagi.');
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={() => onClose(false)} className="text-xs font-bold text-blue-600">
        ← Kembali ke senarai
      </button>

      <div className="bg-white rounded-3xl border border-slate-200 p-5">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <h2 className="font-black">{String(sub['NAMA PROGRAM'] || '')}</h2>
            <p className="text-xs text-slate-500">
              {String(sub['NAMA MURID'] || '')} ({String(sub['KELAS'] || '-')}) · Penganjur: {String(sub['PENGANJUR'] || stored?.claim.organizer || '-')} ·{' '}
              {String(sub['TARIKH ACARA'] || '').slice(0, 10)} · Dihantar oleh {String(sub['DIHANTAR OLEH'] || '-')}
            </p>
          </div>
          <StatusBadge status={String(sub['STATUS SEMAKAN'] || 'MENUNGGU')} />
        </div>
        {stored && (
          <div className="mt-3 text-xs bg-slate-50 rounded-xl p-3 space-y-0.5">
            <p>
              <b>Tuntutan ibu bapa:</b> {stored.claim.participationLevel} · {stored.claim.participationType} · {ACHIEVEMENT_PLACE_LABELS[stored.claim.achievement]}
            </p>
            {sub['KETERANGAN'] && <p>{String(sub['KETERANGAN'])}</p>}
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <DriveLink label="sijil" url={sub['SIJIL (PAUTAN)']} />
        <DriveLink label="surat PAJSK" url={sub['SURAT PAJSK / BSKK (PAUTAN)']} />
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="font-black flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-600" /> Andaian sistem
        </h3>
        {!analysis || !suggestion ? (
          <p className="text-xs text-slate-500">
            Tiada andaian AI untuk penghantaran ini{stored?.aiError ? ` (${stored.aiError})` : ''}. Sila semak sijil dan surat secara manual.
          </p>
        ) : (
          <div className="text-xs space-y-2">
            <p className="text-slate-700">{analysis.summary}</p>
            <div className="grid sm:grid-cols-2 gap-2">
              <div className="bg-slate-50 rounded-xl p-3 space-y-0.5">
                <p className="font-bold">Sijil</p>
                <p>Tajuk: {analysis.certificate.programTitle || '-'}</p>
                <p>Nama: {analysis.certificate.studentName || '-'}</p>
                <p>
                  Peringkat: {analysis.certificate.level} · Kedudukan: {analysis.certificate.placement}
                </p>
                {analysis.certificate.awardText && <p>Anugerah: {analysis.certificate.awardText}</p>}
              </div>
              <div className="bg-slate-50 rounded-xl p-3 space-y-0.5">
                <p className="font-bold">Surat PAJSK</p>
                {analysis.letter.found ? (
                  <>
                    <p>Tajuk: {analysis.letter.programTitle || '-'}</p>
                    <p>
                      Peringkat: {analysis.letter.level} · Peranan: {analysis.letter.studentRole}
                    </p>
                    <p>
                      Penglibatan dikira: {analysis.letter.participationCounted} · Pencapaian dikira: {analysis.letter.achievementCounted}
                    </p>
                    {analysis.letter.notes && <p className="italic">"{analysis.letter.notes}"</p>}
                  </>
                ) : (
                  <p className="text-rose-700">Surat tidak dapat dikenal pasti.</p>
                )}
              </div>
            </div>
            <p className={suggestion.titleSimilarity >= 0.5 ? 'text-emerald-700 font-bold' : 'text-rose-700 font-bold'}>
              Padanan tajuk sijil dan surat: {Math.round(suggestion.titleSimilarity * 100)}%
            </p>
            <ul className="list-disc list-inside text-slate-600">
              {suggestion.reasons.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            {suggestion.warnings.length > 0 && (
              <ul className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                {suggestion.warnings.map((w) => (
                  <li key={w} className="flex gap-1.5 text-amber-800">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {w}
                  </li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-slate-400">Andaian AI mungkin silap. Sila buka dan semak dokumen sebelum meluluskan.</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="font-black">Keputusan penyelaras</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Kategori yang layak">
            <select disabled={readOnly} className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as CoCuCategory)}>
              <option value="">Pilih kategori...</option>
              {CATEGORIES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <Field label="Peringkat">
            <select disabled={readOnly} className={inputCls} value={level} onChange={(e) => setLevel(e.target.value as EventLevel)}>
              {EVENT_LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </select>
          </Field>
          <Field label="Jenis penglibatan (Jadual 6)">
            <select disabled={readOnly} className={inputCls} value={ptype} onChange={(e) => setPtype(e.target.value as PajskParticipationType)}>
              {PARTICIPATION_TYPES.map((p) => (
                <option key={p.id} value={p.id} title={p.guideline}>
                  {p.id} · {p.parentLabel}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Pencapaian (Jadual 11)">
            <select disabled={readOnly} className={inputCls} value={achievement} onChange={(e) => setAchievement(e.target.value as AchievementPlace)}>
              {ACHIEVEMENT_PLACES.map((p) => (
                <option key={p} value={p}>
                  {ACHIEVEMENT_PLACE_LABELS[p]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {!readOnly && (
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" checked={participationCounted} onChange={(e) => setParticipationCounted(e.target.checked)} />
            Penglibatan dikira untuk PAJSK (nyahtanda jika surat menyatakan tidak dikira)
          </label>
        )}
        <div className="flex gap-3 text-sm">
          <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
            <p className="text-[11px] text-blue-700 font-bold">Markah penglibatan</p>
            <p className="text-2xl font-black text-blue-900">
              {readOnly ? String(sub['MARKAH PENGLIBATAN DILULUSKAN'] ?? '-') : scores.participationScore}
              <span className="text-xs">/20</span>
            </p>
          </div>
          <div className="flex-1 bg-amber-50 rounded-xl p-3 text-center">
            <p className="text-[11px] text-amber-700 font-bold">Markah pencapaian</p>
            <p className="text-2xl font-black text-amber-900">
              {readOnly ? String(sub['MARKAH DILULUSKAN'] ?? '-') : scores.achievementScore}
              <span className="text-xs">/20</span>
            </p>
          </div>
        </div>
        <Field label="Catatan untuk ibu bapa (wajib jika tolak)">
          <input disabled={readOnly} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {readOnly ? (
          <p className="text-xs text-slate-500">
            Disemak oleh {String(sub['DISEMAK OLEH'] || '-')} pada {String(sub['TARIKH SEMAK'] || '-').slice(0, 16).replace('T', ' ')}.
          </p>
        ) : (
          <>
            {err && <p className="text-xs text-rose-700">{err}</p>}
            <div className="flex gap-2 justify-end">
              <button disabled={busy} onClick={() => act(false)} className="flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl border border-rose-200 text-rose-700">
                <XCircle className="w-4 h-4" /> Tolak
              </button>
              <button disabled={busy} onClick={() => act(true)} className="flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-emerald-600 text-white">
                <CheckCircle2 className="w-4 h-4" /> Lulus & masukkan ke rekod pencapaian
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
