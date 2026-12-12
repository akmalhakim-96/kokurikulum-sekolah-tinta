import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, FileText, Plus, RefreshCw, Search, Trophy, Upload, UserPlus } from 'lucide-react';
import { compressAndResizeImage } from '../utils/imageCompressor';
import type { AchievementPlace, EventLevel } from '../types';
import type { DocumentAnalysis, ParentClaim, PajskParticipationType, ReviewSuggestion } from './types';
import {
  ACHIEVEMENT_PLACES,
  ACHIEVEMENT_PLACE_LABELS,
  EVENT_LEVELS,
  PARTICIPATION_TYPES,
  buildReviewSuggestion,
  buildSubmissionRow,
  fromSheetEnum,
  todayLocalIso,
  validateCertificateFile,
  validateRegistration,
  validateSubmissionInput,
} from './logic';
import {
  ParentData,
  UploadDoc,
  analyseDocuments,
  getParentData,
  registerParent,
  searchStudents,
  submitParentAchievement,
} from './parentBackend';
import { GoogleUser, useGoogleUser } from './googleAuth';
import { Field, PortalShell, SignInCard, StatusBadge, inputCls } from './PortalShell';

type Child = ParentData['children'][number];

export const ParentPortalApp: React.FC = () => {
  const user = useGoogleUser();
  return (
    <PortalShell title="Portal Ibu Bapa" subtitle="Hantar pencapaian luar sekolah anak untuk rekod kokurikulum (PAJSK)" user={user}>
      {!user ? (
        <SignInCard
          heading="Log masuk ibu bapa / penjaga"
          note="Log masuk dengan akaun Google, kemudian cari nama anak anda untuk dipautkan. Penyelaras Kokurikulum akan mengesahkan pautan itu."
        />
      ) : (
        <ParentHome user={user} />
      )}
    </PortalShell>
  );
};

const ParentHome: React.FC<{ user: GoogleUser }> = ({ user }) => {
  const [data, setData] = useState<ParentData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [submitFor, setSubmitFor] = useState<Child | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getParentData());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, user.email]);

  if (submitFor) {
    return (
      <SubmissionForm
        child={submitFor}
        onDone={() => {
          setSubmitFor(null);
          load();
        }}
      />
    );
  }

  const children = data?.children || [];
  const links = data?.links?.length
    ? data.links
    : children.map((c) => ({ studentId: c.id, studentName: c.name, kelas: c.kelas, relation: '', status: 'AKTIF' }));
  const subs = [...(data?.achievements || [])]
    .filter((a) => String(a['SUMBER'] || '').toUpperCase() === 'IBU BAPA')
    .sort((a, b) => String(b['MASA HANTAR'] || '').localeCompare(String(a['MASA HANTAR'] || '')));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Log masuk sebagai <b>{user.email}</b>
        </span>
        <button onClick={load} className="flex items-center gap-1 font-bold text-blue-600">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat semula
        </button>
      </div>
      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-xl px-3 py-2">{error}</p>}

      <section className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-black">Anak saya</h2>
          <button onClick={() => setShowLinkForm(!showLinkForm)} className="flex items-center gap-1.5 text-xs font-bold text-blue-600">
            <UserPlus className="w-4 h-4" /> Tambah anak
          </button>
        </div>

        {showLinkForm && (
          <LinkForm
            user={user}
            onDone={() => {
              setShowLinkForm(false);
              load();
            }}
          />
        )}

        {!loading && links.length === 0 && !showLinkForm && (
          <p className="text-sm text-slate-500">Belum ada anak dipautkan. Tekan "Tambah anak" untuk bermula.</p>
        )}

        <ul className="divide-y divide-slate-100">
          {links.map((l) => {
            const child = children.find((c) => String(c.id) === String(l.studentId));
            const status = String(l.status || '').toUpperCase();
            return (
              <li key={String(l.studentId)} className="py-3 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[12rem]">
                  <p className="font-bold text-sm">{l.studentName}</p>
                  <p className="text-xs text-slate-500">{[l.kelas, l.relation].filter(Boolean).join(' · ')}</p>
                  {status.startsWith('MENUNGGU') && (
                    <p className="text-[11px] text-amber-700 mt-0.5">Penyelaras Kokurikulum akan mengesahkan pautan ini.</p>
                  )}
                </div>
                <StatusBadge status={status} />
                {status === 'AKTIF' && child && (
                  <button
                    onClick={() => setSubmitFor(child)}
                    className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-2 rounded-xl"
                  >
                    <Plus className="w-4 h-4" /> Hantar pencapaian
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
        <h2 className="font-black flex items-center gap-2">
          <Trophy className="w-4 h-4 text-amber-500" /> Pencapaian yang dihantar
        </h2>
        {subs.length === 0 ? (
          <p className="text-sm text-slate-500">
            {children.length ? 'Belum ada penghantaran.' : 'Anda boleh menghantar pencapaian selepas pautan anak disahkan.'}
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {subs.map((s) => {
              const place = fromSheetEnum(s['PENCAPAIAN'], ACHIEVEMENT_PLACES);
              const status = String(s['STATUS SEMAKAN'] || 'MENUNGGU').toUpperCase();
              return (
                <li key={String(s['ID BUKTI'])} className="py-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-sm flex-1">{String(s['NAMA PROGRAM'] || '')}</p>
                    <StatusBadge status={status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {String(s['NAMA MURID'] || '')} · {String(s['TARIKH ACARA'] || '').slice(0, 10)} · {String(s['PERINGKAT PENGLIBATAN'] || '')}
                    {place ? ` · ${ACHIEVEMENT_PLACE_LABELS[place]}` : ''}
                  </p>
                  {status === 'LULUS' && s['KATEGORI'] && (
                    <p className="text-xs text-emerald-700">Direkodkan dalam kategori {String(s['KATEGORI'])}</p>
                  )}
                  {s['CATATAN PENYELARAS'] && (
                    <p className={`text-xs ${status === 'DITOLAK' ? 'text-rose-700' : 'text-slate-600'}`}>
                      Catatan penyelaras: {String(s['CATATAN PENYELARAS'])}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
};

type StudentHit = { id: string; name: string; kelas: string };

const LinkForm: React.FC<{ user: GoogleUser; onDone: () => void }> = ({ user, onDone }) => {
  const [parentName, setParentName] = useState(user.name || '');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [q, setQ] = useState('');
  const [results, setResults] = useState<StudentHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<StudentHit | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (picked || q.trim().length < 3) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        setResults(await searchStudents(q.trim()));
      } catch (e) {
        setErrors([(e as Error).message]);
      } finally {
        setSearching(false);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [q, picked]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateRegistration({ studentId: picked?.id || '', parentName, relation });
    setErrors(errs);
    if (errs.length || !picked) return;
    setBusy(true);
    try {
      await registerParent({ studentId: picked.id, parentName: parentName.trim(), relation, phone: phone.trim() });
      onDone();
    } catch (e2) {
      setErrors([(e2 as Error).message || 'Gagal menghantar permohonan.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="bg-slate-50 rounded-2xl p-4 grid sm:grid-cols-2 gap-3">
      <div className="sm:col-span-2">
        <Field label="Cari nama anak" hint="Taip sekurang-kurangnya 3 huruf, kemudian pilih daripada senarai">
          {picked ? (
            <div className="flex items-center justify-between bg-white border border-emerald-300 rounded-xl px-3 py-2 text-sm">
              <span>
                <b>{picked.name}</b> · {picked.kelas}
              </span>
              <button
                type="button"
                className="text-xs font-bold text-blue-600"
                onClick={() => {
                  setPicked(null);
                  setQ('');
                }}
              >
                Tukar
              </button>
            </div>
          ) : (
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="cth. Ahmad Danial" />
            </div>
          )}
        </Field>
        {!picked && q.trim().length >= 3 && (
          <ul className="mt-1 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {searching && <li className="px-3 py-2 text-xs text-slate-400">Mencari...</li>}
            {!searching && results.length === 0 && (
              <li className="px-3 py-2 text-xs text-slate-500">Tiada nama sepadan. Semak ejaan atau hubungi guru kelas.</li>
            )}
            {results.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setPicked(r)} className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50">
                  {r.name} <span className="text-slate-500">· {r.kelas}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Field label="Nama anda">
        <input className={inputCls} value={parentName} onChange={(e) => setParentName(e.target.value)} />
      </Field>
      <Field label="Hubungan">
        <select className={inputCls} value={relation} onChange={(e) => setRelation(e.target.value)}>
          <option value="">Pilih...</option>
          <option>BAPA</option>
          <option>IBU</option>
          <option>PENJAGA</option>
        </select>
      </Field>
      <Field label="No. telefon (pilihan)">
        <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" />
      </Field>
      {errors.length > 0 && (
        <ul className="sm:col-span-2 text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2 list-disc list-inside">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      <div className="sm:col-span-2 flex gap-2 justify-end">
        <button type="button" onClick={onDone} className="text-xs font-bold px-3 py-2 rounded-xl text-slate-600">
          Batal
        </button>
        <button disabled={busy} className="bg-blue-600 text-white text-xs font-bold px-4 py-2 rounded-xl disabled:opacity-50">
          {busy ? 'Menghantar...' : 'Hantar untuk pengesahan'}
        </button>
      </div>
    </form>
  );
};

interface PickedDoc extends UploadDoc {
  previewUrl: string;
}

async function fileToDoc(file: File): Promise<PickedDoc> {
  if (file.type === 'application/pdf') {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = () => reject(new Error('read'));
      r.readAsDataURL(file);
    });
    return { base64: dataUrl.split(',')[1] || '', mimeType: 'application/pdf', fileName: file.name, previewUrl: '' };
  }
  const dataUrl = await compressAndResizeImage(file, { maxDimension: 2000, quality: 0.85, outputFormat: 'image/jpeg' });
  return {
    base64: dataUrl.split(',')[1] || '',
    mimeType: 'image/jpeg',
    fileName: file.name.replace(/\.[^.]+$/, '') + '.jpg',
    previewUrl: dataUrl,
  };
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
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0] || null)}
      />
    </label>
    {doc && (
      <div className="mt-3 flex justify-center">
        {doc.previewUrl ? (
          <img src={doc.previewUrl} alt={title} className="max-h-48 rounded-xl border border-slate-200" />
        ) : (
          <span className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <FileText className="w-5 h-5" /> {doc.fileName}
          </span>
        )}
      </div>
    )}
  </div>
);

const SubmissionForm: React.FC<{ child: Child; onDone: () => void }> = ({ child, onDone }) => {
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
  const [busy, setBusy] = useState<'' | 'ai' | 'save'>('');
  const [done, setDone] = useState(false);
  const today = useMemo(() => todayLocalIso(), []);

  const onPickFile = async (f: File | null, set: (d: PickedDoc | null) => void) => {
    set(null);
    if (!f) return;
    const err = validateCertificateFile(f);
    if (err) return setErrors([err]);
    setErrors([]);
    try {
      set(await fileToDoc(f));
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

    const claim: ParentClaim = {
      studentId: String(child.id),
      studentName: child.name,
      studentClass: child.kelas,
      activityName: activityName.trim(),
      organizer: organizer.trim(),
      eventDate,
      participationLevel,
      participationType,
      achievement,
      awardText: awardText.trim() || undefined,
      description: description.trim() || undefined,
    };

    // 1. Andaian AI (jika pelayan AI tersedia). Kegagalan AI tidak menghalang penghantaran.
    setBusy('ai');
    let ai: { analysis?: DocumentAnalysis; suggestion?: ReviewSuggestion; error?: string } = {};
    try {
      const analysis = await analyseDocuments({
        studentId: String(child.id),
        studentName: child.name,
        activityName: claim.activityName,
        certificate: sijil,
        letter: surat,
      });
      ai = { analysis, suggestion: buildReviewSuggestion(analysis, claim) };
    } catch (err) {
      ai = { error: (err as Error).message };
    }

    // 2. Simpan baris ke Sheet dan fail ke Drive.
    setBusy('save');
    try {
      const strip = (d: PickedDoc): UploadDoc => ({ base64: d.base64, fileName: d.fileName, mimeType: d.mimeType });
      await submitParentAchievement(buildSubmissionRow(claim, ai), strip(sijil), strip(surat));
      setDone(true);
    } catch (err) {
      setErrors([(err as Error).message || 'Gagal menghantar. Sila cuba lagi.']);
    } finally {
      setBusy('');
    }
  };

  if (done) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
        <h2 className="font-black">Terima kasih, pencapaian telah dihantar</h2>
        <p className="text-sm text-slate-500">
          Penyelaras Kokurikulum akan menyemak sijil dan surat, kemudian menetapkan kategori dan markah yang layak.
        </p>
        <button onClick={onDone} className="bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl">
          Kembali
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="bg-white rounded-3xl border border-slate-200 p-5 space-y-4">
      <div>
        <h2 className="font-black">Hantar pencapaian luar sekolah</h2>
        <p className="text-xs text-slate-500">
          Untuk: {child.name} ({child.kelas || '-'})
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Nama pertandingan / program" hint="Taip sama seperti pada sijil">
          <input className={inputCls} value={activityName} onChange={(e) => setActivityName(e.target.value)} placeholder="cth. Kejohanan Catur Terbuka Selangor 2026" />
        </Field>
        <Field label="Penganjur">
          <input className={inputCls} value={organizer} onChange={(e) => setOrganizer(e.target.value)} placeholder="cth. Persatuan Catur Selangor" />
        </Field>
        <Field label="Tarikh">
          <input className={inputCls} type="date" max={today} value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </Field>
        <Field label="Peringkat">
          <select className={inputCls} value={participationLevel} onChange={(e) => setParticipationLevel(e.target.value as EventLevel)}>
            {EVENT_LEVELS.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </Field>
        <Field label="Peranan anak">
          <select className={inputCls} value={participationType} onChange={(e) => setParticipationType(e.target.value as PajskParticipationType)}>
            {PARTICIPATION_TYPES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.parentLabel}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Kedudukan / pencapaian">
          <select className={inputCls} value={achievement} onChange={(e) => setAchievement(e.target.value as AchievementPlace)}>
            {ACHIEVEMENT_PLACES.map((p) => (
              <option key={p} value={p}>
                {ACHIEVEMENT_PLACE_LABELS[p]}
              </option>
            ))}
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
        <UploadBox title="1. Sijil penyertaan / pencapaian" hint="Gambar JPG/PNG atau PDF (had 8 MB)" doc={sijil} onPick={(f) => onPickFile(f, setSijil)} />
        <UploadBox
          title="2. Surat PAJSK daripada penganjur"
          hint="Surat yang menyatakan peringkat penglibatan dan sama ada pencapaian dikira"
          doc={surat}
          onPick={(f) => onPickFile(f, setSurat)}
        />
      </div>

      {errors.length > 0 && (
        <ul className="text-xs text-rose-700 bg-rose-50 rounded-xl px-3 py-2 list-disc list-inside">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onDone} className="text-xs font-bold px-3 py-2 rounded-xl text-slate-600">
          Batal
        </button>
        <button disabled={!!busy} className="bg-blue-600 text-white text-sm font-bold px-4 py-2 rounded-xl disabled:opacity-50">
          {busy === 'ai' ? 'Menyemak dokumen...' : busy === 'save' ? 'Menyimpan...' : 'Hantar untuk semakan'}
        </button>
      </div>
    </form>
  );
};
