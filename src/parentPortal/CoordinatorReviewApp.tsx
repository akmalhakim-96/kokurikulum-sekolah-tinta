import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { AlertTriangle, CheckCircle2, ExternalLink, FileText, Link2, Sparkles, Trophy, XCircle } from 'lucide-react';
import { subscribeToStudents } from '../firebase';
import type { AchievementPlace, CoCuCategory, EventLevel, Student } from '../types';
import type { DocumentAnalysis, ParentCertificate, ParentLink, ParentSubmission, PajskParticipationType, ReviewSuggestion } from './types';
import {
  ACHIEVEMENT_PLACES,
  ACHIEVEMENT_PLACE_LABELS,
  EVENT_LEVELS,
  PARTICIPATION_TYPES,
  buildAchievementRecord,
  buildReviewSuggestion,
  decisionScores,
  isSafeDocDataUrl,
  suggestStudentsForLink,
} from './logic';
import {
  analyseDocuments,
  approveLink,
  approveSubmission,
  getSubmissionDocs,
  isCoordinator,
  onRealUserChanged,
  rejectLink,
  rejectSubmission,
  subscribeAllLinks,
  subscribeAllSubmissions,
} from './firebaseParent';
import { Field, PortalShell, SignInCard, StatusBadge, inputCls } from './PortalShell';

const CATEGORIES: CoCuCategory[] = ['Sukan & Permainan', 'Kelab & Persatuan', 'Unit Beruniform', 'Umum/Munasabah'];

export const CoordinatorReviewApp: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(
    () =>
      onRealUserChanged(async (u) => {
        setUser(u);
        setAllowed(u ? await isCoordinator(u) : null);
        setReady(true);
      }),
    [],
  );

  return (
    <PortalShell title="Semakan Penyelaras Kokurikulum" subtitle="Sahkan pautan ibu bapa dan luluskan pencapaian luar sekolah" user={user}>
      {!ready ? (
        <p className="text-center text-sm text-slate-500">Memuatkan...</p>
      ) : !user ? (
        <SignInCard
          heading="Log masuk Penyelaras Kokurikulum"
          note="Hanya e-mel yang didaftarkan sebagai Penyelaras Kokurikulum boleh menyemak dan meluluskan."
          allowRegister={false}
        />
      ) : allowed === false ? (
        <div className="max-w-md mx-auto bg-white border border-rose-200 rounded-3xl p-6 text-sm space-y-2">
          <p className="font-black text-rose-700">Akses tidak dibenarkan</p>
          <p className="text-slate-600">
            Akaun <b>{user.email}</b> bukan Penyelaras Kokurikulum. Hanya penyelaras boleh menyemak dan meluluskan penghantaran ibu bapa.
          </p>
        </div>
      ) : (
        <ReviewHome user={user} />
      )}
    </PortalShell>
  );
};

const ReviewHome: React.FC<{ user: User }> = ({ user }) => {
  const [tab, setTab] = useState<'pencapaian' | 'pautan' | 'sejarah'>('pencapaian');
  const [links, setLinks] = useState<ParentLink[]>([]);
  const [subs, setSubs] = useState<ParentSubmission[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [error, setError] = useState('');
  const [openSub, setOpenSub] = useState<ParentSubmission | null>(null);
  const reviewer = user.displayName || user.email || 'Penyelaras';

  useEffect(() => {
    const onErr = () => setError('Tidak dapat memuatkan data semakan.');
    const u1 = subscribeAllLinks(setLinks, onErr);
    const u2 = subscribeAllSubmissions(setSubs, onErr);
    const u3 = subscribeToStudents(setStudents, onErr);
    return () => { u1(); u2(); u3(); };
  }, []);

  const pendingLinks = links.filter((l) => l.status === 'pending');
  const pendingSubs = subs.filter((s) => s.status === 'pending');
  const history = subs.filter((s) => s.status !== 'pending');

  if (openSub) {
    return (
      <SubmissionReview
        user={user}
        reviewer={reviewer}
        sub={openSub}
        student={students.find((s) => s.id === openSub.studentId)}
        onClose={() => setOpenSub(null)}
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
      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-xl px-3 py-2">{error}</p>}
      <div className="flex gap-2 flex-wrap">
        {tabBtn('pencapaian', 'Pencapaian menunggu', pendingSubs.length)}
        {tabBtn('pautan', 'Pautan anak menunggu', pendingLinks.length)}
        {tabBtn('sejarah', 'Sejarah')}
      </div>

      {tab === 'pencapaian' && (
        <SubmissionList subs={pendingSubs} empty="Tiada pencapaian menunggu semakan." onOpen={setOpenSub} />
      )}
      {tab === 'sejarah' && <SubmissionList subs={history} empty="Belum ada sejarah semakan." onOpen={setOpenSub} />}
      {tab === 'pautan' && (
        <div className="space-y-3">
          {pendingLinks.length === 0 && <p className="text-sm text-slate-500">Tiada permohonan pautan menunggu.</p>}
          {pendingLinks.map((l) => (
            <LinkReview key={l.id} link={l} students={students} reviewer={reviewer} />
          ))}
        </div>
      )}
    </div>
  );
};

const SubmissionList: React.FC<{ subs: ParentSubmission[]; empty: string; onOpen: (s: ParentSubmission) => void }> = ({ subs, empty, onOpen }) =>
  subs.length === 0 ? (
    <p className="text-sm text-slate-500">{empty}</p>
  ) : (
    <ul className="bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100">
      {subs.map((s) => (
        <li key={s.id}>
          <button onClick={() => onOpen(s)} className="w-full text-left px-5 py-3 hover:bg-slate-50 flex items-center gap-3">
            <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm truncate">{s.activityName}</p>
              <p className="text-xs text-slate-500 truncate">
                {s.studentName} ({s.studentClass || '-'}) · {s.participationLevel} · {ACHIEVEMENT_PLACE_LABELS[s.achievement]} · dihantar{' '}
                {new Date(s.createdAt).toLocaleDateString('ms-MY')}
              </p>
            </div>
            <StatusBadge status={s.status} />
          </button>
        </li>
      ))}
    </ul>
  );

const LinkReview: React.FC<{ link: ParentLink; students: Student[]; reviewer: string }> = ({ link, students, reviewer }) => {
  const suggestions = useMemo(() => suggestStudentsForLink(link, students), [link, students]);
  const [studentId, setStudentId] = useState(suggestions.find((s) => s.icMatch)?.student.id || '');
  const [search, setSearch] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const searchResults = useMemo(() => {
    const q = search.trim().toUpperCase();
    if (q.length < 3) return [];
    return students.filter((s) => s.name.toUpperCase().includes(q)).slice(0, 8);
  }, [search, students]);

  const options = [...suggestions.map((x) => ({ s: x.student, ic: x.icMatch })), ...searchResults.map((s) => ({ s, ic: false }))].filter(
    (o, i, arr) => arr.findIndex((x) => x.s.id === o.s.id) === i,
  );

  const act = async (approve: boolean) => {
    setErr('');
    if (approve && !studentId) return setErr('Pilih murid yang sepadan dahulu.');
    if (!approve && !note.trim()) return setErr('Nyatakan sebab penolakan untuk ibu bapa.');
    setBusy(true);
    try {
      const st = students.find((s) => s.id === studentId);
      if (approve && st) await approveLink(link, { id: st.id, name: st.name, class: st.class }, reviewer, note.trim());
      else await rejectLink(link, reviewer, note.trim());
    } catch {
      setErr('Gagal menyimpan. Sila cuba lagi.');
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
            {link.parentName} ({link.relationship}) → {link.childName}
          </p>
          <p className="text-xs text-slate-500">
            MyKid: {link.childIcNumber} · Kelas ditaip: {link.childClass || '-'} · {link.parentEmail}
            {link.parentPhone ? ` · ${link.parentPhone}` : ''}
          </p>
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-bold text-slate-600">Pilih murid dalam rekod sekolah</p>
        {options.length === 0 && <p className="text-xs text-amber-700">Tiada padanan automatik. Cari nama murid di bawah.</p>}
        {options.map(({ s, ic }) => (
          <label key={s.id} className="flex items-center gap-2 text-sm">
            <input type="radio" name={`st_${link.id}`} checked={studentId === s.id} onChange={() => setStudentId(s.id)} />
            <span>
              {s.name} · {s.class}
            </span>
            {ic && <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-1.5">MyKid sepadan</span>}
          </label>
        ))}
        <input className={inputCls} placeholder="Cari nama murid (sekurang-kurangnya 3 huruf)" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <Field label="Catatan untuk ibu bapa (wajib jika tolak)">
        <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      {err && <p className="text-xs text-rose-700">{err}</p>}
      <div className="flex gap-2 justify-end">
        <button disabled={busy} onClick={() => act(false)} className="flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl border border-rose-200 text-rose-700">
          <XCircle className="w-4 h-4" /> Tolak
        </button>
        <button disabled={busy} onClick={() => act(true)} className="flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-emerald-600 text-white">
          <CheckCircle2 className="w-4 h-4" /> Sahkan pautan
        </button>
      </div>
    </div>
  );
};

const DocView: React.FC<{ title: string; doc: ParentCertificate | null; loading: boolean }> = ({ title, doc, loading }) => {
  const safe = doc && isSafeDocDataUrl(doc.dataUrl) ? doc : null;
  const openInTab = () => {
    if (!safe) return;
    const [, mime, b64] = /^data:([^;]+);base64,(.*)$/.exec(safe.dataUrl)!;
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    window.open(URL.createObjectURL(new Blob([bytes], { type: mime })), '_blank', 'noopener');
  };
  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-bold text-slate-600">{title}</p>
        {safe && (
          <button onClick={openInTab} className="text-[11px] font-bold text-blue-600 flex items-center gap-1">
            <ExternalLink className="w-3 h-3" /> Buka penuh
          </button>
        )}
      </div>
      {loading ? (
        <p className="text-xs text-slate-400">Memuatkan...</p>
      ) : !safe ? (
        <p className="text-xs text-rose-600">Tiada dokumen yang sah.</p>
      ) : safe.dataUrl.startsWith('data:application/pdf') ? (
        <object data={safe.dataUrl} type="application/pdf" className="w-full h-80 rounded-xl">
          <p className="text-xs flex items-center gap-1"><FileText className="w-4 h-4" /> {safe.fileName}</p>
        </object>
      ) : (
        <img src={safe.dataUrl} alt={title} className="w-full max-h-96 object-contain rounded-xl" />
      )}
    </div>
  );
};

const SubmissionReview: React.FC<{
  user: User;
  reviewer: string;
  sub: ParentSubmission;
  student?: Student;
  onClose: () => void;
}> = ({ user, reviewer, sub, student, onClose }) => {
  const [docs, setDocs] = useState<{ sijil: ParentCertificate | null; surat: ParentCertificate | null }>({ sijil: null, surat: null });
  const [loadingDocs, setLoadingDocs] = useState(true);
  const [analysis, setAnalysis] = useState<DocumentAnalysis | null>(null);
  const [suggestion, setSuggestion] = useState<ReviewSuggestion | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState('');

  const readOnly = sub.status !== 'pending';
  const [category, setCategory] = useState<CoCuCategory | ''>(sub.approvedCategory || '');
  const [level, setLevel] = useState<EventLevel>(sub.approvedLevel || sub.participationLevel);
  const [ptype, setPtype] = useState<PajskParticipationType>(sub.approvedParticipationType || sub.participationType);
  const [achievement, setAchievement] = useState<AchievementPlace>(sub.approvedAchievement || sub.achievement);
  const [participationCounted, setParticipationCounted] = useState(true);
  const [note, setNote] = useState(sub.reviewNote || '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    getSubmissionDocs(sub.id)
      .then(setDocs)
      .catch(() => setErr('Gagal memuatkan dokumen.'))
      .finally(() => setLoadingDocs(false));
  }, [sub.id]);

  const runAi = async () => {
    if (!docs.sijil) return;
    setAiBusy(true);
    setAiErr('');
    try {
      const a = await analyseDocuments(user, sub, docs.sijil, docs.surat);
      const s = buildReviewSuggestion(a, sub);
      setAnalysis(a);
      setSuggestion(s);
      if (!readOnly) {
        setLevel(s.level);
        setPtype(s.participationType);
        setAchievement(s.achievement);
        setParticipationCounted(a.letter.participationCounted !== 'Tidak');
      }
    } catch (e) {
      setAiErr((e as Error).message || 'Analisis AI gagal.');
    } finally {
      setAiBusy(false);
    }
  };

  const scores = decisionScores({ level, participationType: ptype, achievement, participationCounted });

  const act = async (approve: boolean) => {
    setErr('');
    if (approve && !category) return setErr('Pilih kategori yang layak dahulu.');
    if (!approve && !note.trim()) return setErr('Nyatakan sebab penolakan untuk ibu bapa.');
    setBusy(true);
    try {
      if (approve) {
        const decision = { category: category as CoCuCategory, level, participationType: ptype, achievement, participationCounted, note: note.trim(), reviewerName: reviewer };
        await approveSubmission(sub, decision, buildAchievementRecord(sub, decision, student, new Date().toISOString()));
      } else {
        await rejectSubmission(sub, reviewer, note.trim());
      }
      onClose();
    } catch {
      setErr('Gagal menyimpan. Sila cuba lagi.');
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <button onClick={onClose} className="text-xs font-bold text-blue-600">← Kembali ke senarai</button>

      <div className="bg-white rounded-3xl border border-slate-200 p-5">
        <div className="flex items-start gap-2">
          <div className="flex-1">
            <h2 className="font-black">{sub.activityName}</h2>
            <p className="text-xs text-slate-500">
              {sub.studentName} ({student?.class || sub.studentClass || '-'}) · Penganjur: {sub.organizer} · {sub.eventDate}
            </p>
          </div>
          <StatusBadge status={sub.status} />
        </div>
        <div className="mt-3 text-xs bg-slate-50 rounded-xl p-3 grid sm:grid-cols-2 gap-1">
          <p><b>Tuntutan ibu bapa ({sub.parentName}):</b></p>
          <p>{sub.participationLevel} · {sub.participationType} · {ACHIEVEMENT_PLACE_LABELS[sub.achievement]}</p>
          {sub.awardText && <p className="sm:col-span-2">Anugerah dinyatakan: {sub.awardText}</p>}
          {sub.description && <p className="sm:col-span-2">Keterangan: {sub.description}</p>}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-3">
        <DocView title="Sijil" doc={docs.sijil} loading={loadingDocs} />
        <DocView title="Surat PAJSK" doc={docs.surat} loading={loadingDocs} />
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-black flex items-center gap-2"><Sparkles className="w-4 h-4 text-violet-600" /> Andaian sistem</h3>
          <button
            disabled={aiBusy || !docs.sijil}
            onClick={runAi}
            className="text-xs font-bold px-3 py-2 rounded-xl bg-violet-600 text-white disabled:opacity-50"
          >
            {aiBusy ? 'Membaca dokumen...' : analysis ? 'Baca semula' : 'Baca sijil & surat dengan AI'}
          </button>
        </div>
        {aiErr && <p className="text-xs text-rose-700">{aiErr}</p>}
        {!analysis && !aiErr && (
          <p className="text-xs text-slate-500">
            AI akan membaca tajuk program, peringkat, kedudukan dan kenyataan "dikira / tidak dikira" dalam surat, kemudian mencadangkan markah. Penyelaras tetap membuat keputusan akhir.
          </p>
        )}
        {analysis && suggestion && (
          <div className="text-xs space-y-2">
            <p className="text-slate-700">{analysis.summary}</p>
            <div className="grid sm:grid-cols-2 gap-2">
              <div className="bg-slate-50 rounded-xl p-3 space-y-0.5">
                <p className="font-bold">Sijil</p>
                <p>Tajuk: {analysis.certificate.programTitle || '-'}</p>
                <p>Nama: {analysis.certificate.studentName || '-'}</p>
                <p>Peringkat: {analysis.certificate.level} · Kedudukan: {analysis.certificate.placement}</p>
                {analysis.certificate.awardText && <p>Anugerah: {analysis.certificate.awardText}</p>}
              </div>
              <div className="bg-slate-50 rounded-xl p-3 space-y-0.5">
                <p className="font-bold">Surat PAJSK</p>
                {analysis.letter.found ? (
                  <>
                    <p>Tajuk: {analysis.letter.programTitle || '-'}</p>
                    <p>Peringkat: {analysis.letter.level} · Peranan: {analysis.letter.studentRole}</p>
                    <p>Penglibatan dikira: {analysis.letter.participationCounted} · Pencapaian dikira: {analysis.letter.achievementCounted}</p>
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
              {suggestion.reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
            {suggestion.warnings.length > 0 && (
              <ul className="bg-amber-50 border border-amber-200 rounded-xl p-3 space-y-1">
                {suggestion.warnings.map((w) => (
                  <li key={w} className="flex gap-1.5 text-amber-800"><AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {w}</li>
                ))}
              </ul>
            )}
            <p className="text-[11px] text-slate-400">Andaian AI mungkin silap. Sila semak dokumen sebelum meluluskan.</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h3 className="font-black">Keputusan penyelaras</h3>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Kategori yang layak">
            <select disabled={readOnly} className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as CoCuCategory)}>
              <option value="">Pilih kategori...</option>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Peringkat">
            <select disabled={readOnly} className={inputCls} value={level} onChange={(e) => setLevel(e.target.value as EventLevel)}>
              {EVENT_LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </Field>
          <Field label="Jenis penglibatan (Jadual 6)">
            <select disabled={readOnly} className={inputCls} value={ptype} onChange={(e) => setPtype(e.target.value as PajskParticipationType)}>
              {PARTICIPATION_TYPES.map((p) => <option key={p.id} value={p.id} title={p.guideline}>{p.id} · {p.parentLabel}</option>)}
            </select>
          </Field>
          <Field label="Pencapaian (Jadual 11)">
            <select disabled={readOnly} className={inputCls} value={achievement} onChange={(e) => setAchievement(e.target.value as AchievementPlace)}>
              {ACHIEVEMENT_PLACES.map((p) => <option key={p} value={p}>{ACHIEVEMENT_PLACE_LABELS[p]}</option>)}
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
            <p className="text-2xl font-black text-blue-900">{readOnly ? sub.participationScore ?? '-' : scores.participationScore}<span className="text-xs">/20</span></p>
          </div>
          <div className="flex-1 bg-amber-50 rounded-xl p-3 text-center">
            <p className="text-[11px] text-amber-700 font-bold">Markah pencapaian</p>
            <p className="text-2xl font-black text-amber-900">{readOnly ? sub.achievementScore ?? '-' : scores.achievementScore}<span className="text-xs">/20</span></p>
          </div>
        </div>
        <Field label="Catatan untuk ibu bapa (wajib jika tolak)">
          <input disabled={readOnly} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        {readOnly ? (
          <p className="text-xs text-slate-500">
            Disemak oleh {sub.reviewedBy} pada {sub.reviewedAt ? new Date(sub.reviewedAt).toLocaleString('ms-MY') : '-'}.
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
