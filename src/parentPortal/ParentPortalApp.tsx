import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, FileText, Plus, Trophy, Upload, UserPlus } from 'lucide-react';
import { compressAndResizeImage } from '../utils/imageCompressor';
import type { AchievementPlace, EventLevel } from '../types';
import type { ParentLink, ParentSubmission, PajskParticipationType } from './types';
import {
  ACHIEVEMENT_PLACES,
  ACHIEVEMENT_PLACE_LABELS,
  EVENT_LEVELS,
  PARTICIPATION_TYPES,
  normalizeIc,
  todayLocalIso,
  validateCertificateFile,
  validateLinkInput,
  validateSubmissionInput,
} from './logic';
import {
  createLinkRequest,
  createSubmission,
  newId,
  onRealUserChanged,
  subscribeMyLinks,
  subscribeMySubmissions,
} from './firebaseParent';
import { Field, PortalShell, SignInCard, StatusBadge, inputCls } from './PortalShell';

const MAX_DATA_URL_CHARS = 950_000; // had selamat bawah 1 MB dokumen Firestore

export const ParentPortalApp: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => onRealUserChanged((u) => { setUser(u); setReady(true); }), []);

  return (
    <PortalShell title="Portal Ibu Bapa" subtitle="Hantar pencapaian luar sekolah anak untuk rekod kokurikulum (PAJSK)" user={user}>
      {!ready ? (
        <p className="text-center text-sm text-slate-500">Memuatkan...</p>
      ) : !user ? (
        <SignInCard
          heading="Log masuk ibu bapa / penjaga"
          note="Gunakan akaun Google atau daftar dengan e-mel. Selepas log masuk, pautkan akaun anda kepada anak dengan No. MyKid."
        />
      ) : (
        <ParentHome user={user} />
      )}
    </PortalShell>
  );
};

const ParentHome: React.FC<{ user: User }> = ({ user }) => {
  const [links, setLinks] = useState<ParentLink[]>([]);
  const [subs, setSubs] = useState<ParentSubmission[]>([]);
  const [error, setError] = useState('');
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [submitFor, setSubmitFor] = useState<ParentLink | null>(null);

  useEffect(() => {
    const onErr = () => setError('Tidak dapat memuatkan data. Sila muat semula halaman.');
    const u1 = subscribeMyLinks(user.uid, setLinks, onErr);
    const u2 = subscribeMySubmissions(user.uid, setSubs, onErr);
    return () => { u1(); u2(); };
  }, [user.uid]);

  const approved = links.filter((l) => l.status === 'approved');

  if (submitFor) {
    return <SubmissionForm user={user} link={submitFor} onDone={() => setSubmitFor(null)} />;
  }

  return (
    <div className="space-y-6">
      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-xl px-3 py-2">{error}</p>}

      <section className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-black">Anak saya</h2>
          <button onClick={() => setShowLinkForm(!showLinkForm)} className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
            <UserPlus className="w-4 h-4" /> Tambah anak
          </button>
        </div>

        {showLinkForm && <LinkForm user={user} onDone={() => setShowLinkForm(false)} />}

        {links.length === 0 && !showLinkForm && (
          <p className="text-sm text-slate-500">Belum ada anak dipautkan. Tekan "Tambah anak" untuk bermula.</p>
        )}

        <ul className="divide-y divide-slate-100">
          {links.map((l) => (
            <li key={l.id} className="py-3 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[12rem]">
                <p className="font-bold text-sm">{l.studentName || l.childName}</p>
                <p className="text-xs text-slate-500">
                  {l.studentClass || l.childClass || '-'} · {l.relationship}
                </p>
                {l.status === 'pending' && (
                  <p className="text-[11px] text-amber-700 mt-0.5">Penyelaras Kokurikulum akan mengesahkan pautan ini.</p>
                )}
                {l.status === 'rejected' && l.reviewNote && (
                  <p className="text-[11px] text-rose-700 mt-0.5">Sebab: {l.reviewNote}</p>
                )}
              </div>
              <StatusBadge status={l.status} />
              {l.status === 'approved' && (
                <button
                  onClick={() => setSubmitFor(l)}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-xl"
                >
                  <Plus className="w-4 h-4" /> Hantar pencapaian
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-black flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" /> Pencapaian yang dihantar
        </h2>
        {subs.length === 0 ? (
          <p className="text-sm text-slate-500">
            {approved.length ? 'Belum ada penghantaran.' : 'Anda boleh menghantar pencapaian selepas pautan anak disahkan.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {subs.map((s) => (
              <li key={s.id} className="py-3 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-sm flex-1">{s.activityName}</p>
                  <StatusBadge status={s.status} />
                </div>
                <p className="text-xs text-slate-500">
                  {s.studentName} · {s.eventDate} · {s.participationLevel} · {ACHIEVEMENT_PLACE_LABELS[s.achievement]}
                </p>
                {s.status === 'approved' && (
                  <p className="text-xs text-emerald-700">
                    Direkodkan sebagai {s.approvedCategory} · {s.approvedLevel} · {s.approvedAchievement && ACHIEVEMENT_PLACE_LABELS[s.approvedAchievement]}
                  </p>
                )}
                {s.reviewNote && (
                  <p className={`text-xs ${s.status === 'rejected' ? 'text-rose-700' : 'text-slate-600'}`}>
                    Catatan penyelaras: {s.reviewNote}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

const LinkForm: React.FC<{ user: User; onDone: () => void }> = ({ user, onDone }) => {
  const [parentName, setParentName] = useState(user.displayName || '');
  const [parentPhone, setParentPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [childName, setChildName] = useState('');
  const [childIcNumber, setChildIcNumber] = useState('');
  const [childClass, setChildClass] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateLinkInput({ childName, childIcNumber, relationship });
    if (!parentName.trim()) errs.unshift('Sila isi nama anda.');
    setErrors(errs);
    if (errs.length) return;
    setBusy(true);
    try {
      await createLinkRequest({
        id: newId('link'),
        parentUid: user.uid,
        parentName: parentName.trim(),
        parentEmail: user.email || '',
        parentPhone: parentPhone.trim() || undefined,
        relationship,
        childName: childName.trim(),
        childIcNumber: normalizeIc(childIcNumber),
        childClass: childClass.trim() || undefined,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
      onDone();
    } catch {
      setErrors(['Gagal menghantar permohonan. Sila cuba lagi.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-slate-50 rounded-2xl p-4 grid sm:grid-cols-2 gap-3">
      <Field label="Nama anda">
        <input className={inputCls} value={parentName} onChange={(e) => setParentName(e.target.value)} />
      </Field>
      <Field label="No. telefon (pilihan)">
        <input className={inputCls} value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} inputMode="tel" />
      </Field>
      <Field label="Hubungan">
        <select className={inputCls} value={relationship} onChange={(e) => setRelationship(e.target.value)}>
          <option value="">Pilih...</option>
          <option>Bapa</option>
          <option>Ibu</option>
          <option>Penjaga</option>
        </select>
      </Field>
      <Field label="Nama penuh anak">
        <input className={inputCls} value={childName} onChange={(e) => setChildName(e.target.value)} />
      </Field>
      <Field label="No. MyKid / IC anak" hint="12 digit, contoh 150101-10-1234">
        <input className={inputCls} value={childIcNumber} onChange={(e) => setChildIcNumber(e.target.value)} inputMode="numeric" />
      </Field>
      <Field label="Kelas anak (pilihan)">
        <input className={inputCls} value={childClass} onChange={(e) => setChildClass(e.target.value)} placeholder="cth. 4 Explorer" />
      </Field>
      {errors.length > 0 && (
        <ul className="sm:col-span-2 text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2 list-disc list-inside">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
      <div className="sm:col-span-2 flex gap-2 justify-end">
        <button type="button" onClick={onDone} className="text-xs font-bold px-3 py-2 rounded-xl text-slate-600">Batal</button>
        <button disabled={busy} className="bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-xl disabled:opacity-50">
          Hantar untuk pengesahan
        </button>
      </div>
    </form>
  );
};

async function fileToCertificateDataUrl(file: File): Promise<string> {
  if (file.type === 'application/pdf') {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = () => reject(new Error('read'));
      r.readAsDataURL(file);
    });
  }
  let url = await compressAndResizeImage(file, { maxDimension: 1600, quality: 0.8, outputFormat: 'image/jpeg' });
  if (url.length > MAX_DATA_URL_CHARS) {
    url = await compressAndResizeImage(file, { maxDimension: 1200, quality: 0.65, outputFormat: 'image/jpeg' });
  }
  return url;
}

interface PickedDoc {
  name: string;
  mime: string;
  dataUrl: string;
}

const UploadBox: React.FC<{ title: string; hint: string; doc: PickedDoc | null; onPick: (f: File | null) => void }> = ({
  title,
  hint,
  doc,
  onPick,
}) => (
  <div className="border-2 border-dashed border-slate-300 rounded-2xl p-4">
    <label className="flex flex-col items-center gap-1.5 cursor-pointer text-sm text-slate-600 text-center">
      <Upload className="w-6 h-6 text-blue-600" />
      <span className="font-bold">{title}</span>
      <span className="text-[11px] text-slate-400">{hint}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => onPick(e.target.files?.[0] || null)} />
    </label>
    {doc && (
      <div className="mt-3 flex justify-center">
        {doc.mime === 'application/pdf' ? (
          <span className="flex items-center gap-2 text-sm font-bold text-slate-700"><FileText className="w-5 h-5" /> {doc.name}</span>
        ) : (
          <img src={doc.dataUrl} alt={title} className="max-h-48 rounded-xl border border-slate-200" />
        )}
      </div>
    )}
  </div>
);

const SubmissionForm: React.FC<{ user: User; link: ParentLink; onDone: () => void }> = ({ user, link, onDone }) => {
  const [activityName, setActivityName] = useState('');
  const [organizer, setOrganizer] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [participationLevel, setParticipationLevel] = useState<EventLevel>('Daerah / Zon');
  const [participationType, setParticipationType] = useState<PajskParticipationType>('Penglibatan 1');
  const [achievement, setAchievement] = useState<AchievementPlace>('Penyertaan Sahaja');
  const [awardText, setAwardText] = useState('');
  const [description, setDescription] = useState('');
  const [sijil, setSijil] = useState<PickedDoc | null>(null);
  const [surat, setSurat] = useState<PickedDoc | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const today = useMemo(() => todayLocalIso(), []);

  const onPickFile = async (f: File | null, set: (d: PickedDoc | null) => void) => {
    set(null);
    if (!f) return;
    const err = validateCertificateFile(f);
    if (err) return setErrors([err]);
    setErrors([]);
    try {
      const url = await fileToCertificateDataUrl(f);
      if (url.length > MAX_DATA_URL_CHARS) return setErrors(['Fail masih terlalu besar selepas dimampatkan. Sila ambil gambar yang lebih kecil.']);
      set({ name: f.name, mime: f.type === 'application/pdf' ? 'application/pdf' : 'image/jpeg', dataUrl: url });
    } catch {
      setErrors(['Fail tidak dapat dibaca. Sila cuba gambar JPG atau PNG.']);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateSubmissionInput(
      { activityName, organizer, eventDate, participationLevel, participationType, achievement, hasCertificate: !!sijil, hasLetter: !!surat },
      today,
    );
    setErrors(errs);
    if (errs.length || !sijil || !surat) return;
    setBusy(true);
    const id = newId('sub');
    const now = new Date().toISOString();
    try {
      await createSubmission(
        {
          id,
          parentUid: user.uid,
          parentName: link.parentName,
          linkId: link.id,
          studentId: link.studentId!,
          studentName: link.studentName || link.childName,
          studentClass: link.studentClass,
          activityName: activityName.trim(),
          organizer: organizer.trim(),
          eventDate,
          participationLevel,
          participationType,
          achievement,
          awardText: awardText.trim() || undefined,
          description: description.trim() || undefined,
          hasCertificate: true,
          certificateMime: sijil.mime,
          hasLetter: true,
          letterMime: surat.mime,
          status: 'pending',
          createdAt: now,
        },
        [
          { id, submissionId: id, kind: 'sijil', parentUid: user.uid, mime: sijil.mime, fileName: sijil.name, dataUrl: sijil.dataUrl, createdAt: now },
          { id: `${id}_surat`, submissionId: id, kind: 'surat', parentUid: user.uid, mime: surat.mime, fileName: surat.name, dataUrl: surat.dataUrl, createdAt: now },
        ],
      );
      setDone(true);
    } catch {
      setErrors(['Gagal menghantar. Sila semak sambungan internet dan cuba lagi.']);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
        <h2 className="font-black">Terima kasih, pencapaian telah dihantar</h2>
        <p className="text-sm text-slate-500">
          Penyelaras Kokurikulum akan menyemak sijil dan menetapkan kategori yang layak. Status akan dikemas kini di halaman ini.
        </p>
        <button onClick={onDone} className="bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl">Kembali</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
      <div>
        <h2 className="font-black">Hantar pencapaian luar sekolah</h2>
        <p className="text-xs text-slate-500">Untuk: {link.studentName} ({link.studentClass || '-'})</p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Nama pertandingan / aktiviti">
          <input className={inputCls} value={activityName} onChange={(e) => setActivityName(e.target.value)} placeholder="cth. Kejohanan Catur Terbuka Selangor" />
        </Field>
        <Field label="Penganjur">
          <input className={inputCls} value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="cth. Persatuan Catur Selangor" />
        </Field>
        <Field label="Tarikh">
          <input className={inputCls} type="date" max={today} value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </Field>
        <Field label="Peringkat">
          <select className={inputCls} value={participationLevel} onChange={(e) => setParticipationLevel(e.target.value as EventLevel)}>
            {EVENT_LEVELS.map((l) => <option key={l}>{l}</option>)}
          </select>
        </Field>
        <Field label="Peranan anak">
          <select className={inputCls} value={participationType} onChange={(e) => setParticipationType(e.target.value as PajskParticipationType)}>
            {PARTICIPATION_TYPES.map((p) => <option key={p.id} value={p.id}>{p.parentLabel}</option>)}
          </select>
        </Field>
        <Field label="Kedudukan / pencapaian">
          <select className={inputCls} value={achievement} onChange={(e) => setAchievement(e.target.value as AchievementPlace)}>
            {ACHIEVEMENT_PLACES.map((p) => <option key={p} value={p}>{ACHIEVEMENT_PLACE_LABELS[p]}</option>)}
          </select>
        </Field>
        <Field label="Pingat / anugerah lain (pilihan)" hint="cth. Pingat Emas, Anugerah Khas">
          <input className={inputCls} value={awardText} onChange={(e) => setAwardText(e.target.value)} />
        </Field>
        <Field label="Keterangan ringkas (pilihan)">
          <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <UploadBox
          title="1. Sijil penyertaan / pencapaian"
          hint="Gambar JPG/PNG, atau PDF bawah 700 KB"
          doc={sijil}
          onPick={(f) => onPickFile(f, setSijil)}
        />
        <UploadBox
          title="2. Surat PAJSK daripada penganjur"
          hint="Surat yang menyatakan peringkat penglibatan dan sama ada pencapaian dikira"
          doc={surat}
          onPick={(f) => onPickFile(f, setSurat)}
        />
      </div>

      {errors.length > 0 && (
        <ul className="text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2 list-disc list-inside">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onDone} className="text-xs font-bold px-3 py-2 rounded-xl text-slate-600">Batal</button>
        <button disabled={busy} className="bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl disabled:opacity-50">
          {busy ? 'Menghantar...' : 'Hantar untuk semakan'}
        </button>
      </div>
    </form>
  );
};
