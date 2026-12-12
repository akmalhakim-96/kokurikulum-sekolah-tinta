/**
 * Akses Firebase untuk Portal Ibu Bapa & Semakan Penyelaras.
 *
 * Koleksi Firestore:
 *   parentLinks/{id}         - permohonan pautan ibu bapa -> anak
 *   parentSubmissions/{id}   - pencapaian luar sekolah yang dihantar ibu bapa
 *   parentCertificates/{id}  - fail sijil (data URL), id sama dengan parentSubmissions
 *   config/parentPortal      - { coordinatorEmails: string[] } (diset dalam Firebase Console sahaja)
 */
import {
  GoogleAuthProvider,
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { StudentAchievementRecord } from '../types';
import type { CoordinatorDecision, DocumentAnalysis, ParentCertificate, ParentLink, ParentSubmission } from './types';
import { decisionScores } from './logic';

// ---------- Auth ----------

/** Pengguna "sebenar" (bukan sesi tanpa nama yang digunakan oleh app guru). */
export function onRealUserChanged(cb: (user: User | null) => void) {
  return onAuthStateChanged(auth, (u) => cb(u && !u.isAnonymous ? u : null));
}

export async function signInWithGoogle() {
  await signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signInWithEmail(email: string, password: string) {
  await signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function registerWithEmail(name: string, email: string, password: string) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  await updateProfile(cred.user, { displayName: name.trim() });
}

export async function resetPassword(email: string) {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function logOut() {
  await signOut(auth);
}

export function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'E-mel atau kata laluan salah.',
    'auth/wrong-password': 'E-mel atau kata laluan salah.',
    'auth/user-not-found': 'Akaun tidak dijumpai. Sila daftar dahulu.',
    'auth/email-already-in-use': 'E-mel ini sudah didaftarkan. Sila log masuk.',
    'auth/weak-password': 'Kata laluan mesti sekurang-kurangnya 6 aksara.',
    'auth/invalid-email': 'Format e-mel tidak sah.',
    'auth/popup-closed-by-user': 'Tetingkap log masuk Google ditutup.',
    'auth/operation-not-allowed': 'Kaedah log masuk ini belum diaktifkan oleh pihak sekolah.',
    'auth/too-many-requests': 'Terlalu banyak cubaan. Sila cuba sebentar lagi.',
  };
  return map[code] || 'Ralat log masuk. Sila cuba lagi.';
}

// ---------- Ibu bapa ----------

export function subscribeMyLinks(uid: string, cb: (links: ParentLink[]) => void, onErr?: (e: Error) => void) {
  return onSnapshot(
    query(collection(db, 'parentLinks'), where('parentUid', '==', uid)),
    (snap) => cb(snap.docs.map((d) => d.data() as ParentLink).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    (e) => onErr?.(e),
  );
}

export function subscribeMySubmissions(uid: string, cb: (subs: ParentSubmission[]) => void, onErr?: (e: Error) => void) {
  return onSnapshot(
    query(collection(db, 'parentSubmissions'), where('parentUid', '==', uid)),
    (snap) => cb(snap.docs.map((d) => d.data() as ParentSubmission).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    (e) => onErr?.(e),
  );
}

export async function createLinkRequest(link: ParentLink) {
  await setDoc(doc(db, 'parentLinks', link.id), stripUndefined(link));
}

/** Simpan sijil & surat dahulu, kemudian penghantaran. */
export async function createSubmission(sub: ParentSubmission, docs: ParentCertificate[]) {
  for (const d of docs) await setDoc(doc(db, 'parentCertificates', d.id), d);
  await setDoc(doc(db, 'parentSubmissions', sub.id), stripUndefined(sub));
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- Penyelaras ----------

export async function isCoordinator(user: User): Promise<boolean> {
  if (!user.email) return false;
  try {
    const snap = await getDoc(doc(db, 'config', 'parentPortal'));
    const emails: string[] = (snap.data()?.coordinatorEmails || []).map((e: string) => e.toLowerCase().trim());
    return user.emailVerified && emails.includes(user.email.toLowerCase());
  } catch {
    return false;
  }
}

export function subscribeAllLinks(cb: (links: ParentLink[]) => void, onErr?: (e: Error) => void) {
  return onSnapshot(
    collection(db, 'parentLinks'),
    (snap) => cb(snap.docs.map((d) => d.data() as ParentLink).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    (e) => onErr?.(e),
  );
}

export function subscribeAllSubmissions(cb: (subs: ParentSubmission[]) => void, onErr?: (e: Error) => void) {
  return onSnapshot(
    collection(db, 'parentSubmissions'),
    (snap) => cb(snap.docs.map((d) => d.data() as ParentSubmission).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
    (e) => onErr?.(e),
  );
}

export async function getSubmissionDocs(submissionId: string): Promise<{ sijil: ParentCertificate | null; surat: ParentCertificate | null }> {
  const [a, b] = await Promise.all([
    getDoc(doc(db, 'parentCertificates', submissionId)),
    getDoc(doc(db, 'parentCertificates', `${submissionId}_surat`)),
  ]);
  return {
    sijil: a.exists() ? (a.data() as ParentCertificate) : null,
    surat: b.exists() ? (b.data() as ParentCertificate) : null,
  };
}

/** Minta pelayan membaca sijil + surat dengan Gemini. Kunci API hanya di pelayan. */
export async function analyseDocuments(user: User, sub: ParentSubmission, sijil: ParentCertificate, surat: ParentCertificate | null): Promise<DocumentAnalysis> {
  const token = await user.getIdToken();
  const res = await fetch('/api/semak-dokumen', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      studentName: sub.studentName,
      activityName: sub.activityName,
      documents: [sijil, surat].filter(Boolean).map((d) => ({ kind: d!.kind, dataUrl: d!.dataUrl })),
    }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Ralat pelayan (${res.status})`);
  }
  return (await res.json()) as DocumentAnalysis;
}

export async function approveLink(
  link: ParentLink,
  student: { id: string; name: string; class: string },
  reviewerName: string,
  note?: string,
) {
  await updateDoc(doc(db, 'parentLinks', link.id), stripUndefined({
    status: 'approved',
    studentId: student.id,
    studentName: student.name,
    studentClass: student.class,
    reviewNote: note || '',
    reviewedBy: reviewerName,
    reviewedAt: new Date().toISOString(),
  }));
}

export async function rejectLink(link: ParentLink, reviewerName: string, note: string) {
  await updateDoc(doc(db, 'parentLinks', link.id), {
    status: 'rejected',
    reviewNote: note,
    reviewedBy: reviewerName,
    reviewedAt: new Date().toISOString(),
  });
}

/** Lulus: kemas kini penghantaran + cipta rekod pencapaian rasmi dalam satu batch. */
export async function approveSubmission(
  sub: ParentSubmission,
  decision: CoordinatorDecision,
  record: StudentAchievementRecord,
) {
  const batch = writeBatch(db);
  batch.set(doc(db, 'achievements', record.id), stripUndefined({ ...record, updatedAt: new Date().toISOString() }));
  batch.update(doc(db, 'parentSubmissions', sub.id), stripUndefined({
    status: 'approved',
    approvedCategory: decision.category,
    approvedLevel: decision.level,
    approvedParticipationType: decision.participationType,
    approvedAchievement: decision.achievement,
    ...decisionScores(decision),
    reviewNote: decision.note || '',
    reviewedBy: decision.reviewerName,
    reviewedAt: new Date().toISOString(),
    achievementRecordId: record.id,
  }));
  await batch.commit();
}

export async function rejectSubmission(sub: ParentSubmission, reviewerName: string, note: string) {
  await updateDoc(doc(db, 'parentSubmissions', sub.id), {
    status: 'rejected',
    reviewNote: note,
    reviewedBy: reviewerName,
    reviewedAt: new Date().toISOString(),
  });
}

function stripUndefined<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}
