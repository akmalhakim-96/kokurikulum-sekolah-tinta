import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc, getDocs, query, collection, where } from 'firebase/firestore';
import { readFileSync } from 'fs';
import { beforeAll, afterAll, beforeEach, test } from 'vitest';

let env;
const pdf = 'data:application/pdf;base64,QUJD';
beforeAll(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-tinta', firestore: { rules: readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8'), host: '127.0.0.1', port: 8085 } });
});
afterAll(() => env.cleanup());
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'config/parentPortal'), { coordinatorEmails: ['penyelaras@sekolah.my'] });
    await setDoc(doc(db, 'parentLinks/l1'), { id: 'l1', parentUid: 'p1', status: 'approved', studentId: 's1' });
    await setDoc(doc(db, 'parentLinks/l2'), { id: 'l2', parentUid: 'p1', status: 'pending' });
  });
});

const parent = (uid = 'p1') => env.authenticatedContext(uid, { email: `${uid}@x.my`, email_verified: true, firebase: { sign_in_provider: 'google.com' } }).firestore();
const coord = (verified = true) => env.authenticatedContext('c1', { email: 'Penyelaras@sekolah.my'.toLowerCase(), email_verified: verified, firebase: { sign_in_provider: 'google.com' } }).firestore();
const anon = () => env.authenticatedContext('a1', { firebase: { sign_in_provider: 'anonymous' } }).firestore();

async function makeDocs(db, id) {
  await setDoc(doc(db, `parentCertificates/${id}`), { id, parentUid: 'p1', dataUrl: pdf });
  await setDoc(doc(db, `parentCertificates/${id}_surat`), { id, parentUid: 'p1', dataUrl: pdf });
}
const sub = (over = {}) => ({ id: 'sub1', parentUid: 'p1', linkId: 'l1', studentId: 's1', status: 'pending', ...over });

test('ibu bapa boleh hantar permohonan pautan pending', async () => {
  await assertSucceeds(setDoc(doc(parent(), 'parentLinks/n1'), { parentUid: 'p1', status: 'pending' }));
});
test('ibu bapa tidak boleh cipta pautan yang sudah lulus', async () => {
  await assertFails(setDoc(doc(parent(), 'parentLinks/n1'), { parentUid: 'p1', status: 'approved', studentId: 's1' }));
});
test('sesi tanpa nama tidak boleh cipta pautan', async () => {
  await assertFails(setDoc(doc(anon(), 'parentLinks/n1'), { parentUid: 'a1', status: 'pending' }));
});
test('ibu bapa tidak boleh lulus pautan sendiri', async () => {
  await assertFails(updateDoc(doc(parent(), 'parentLinks/l2'), { status: 'approved', studentId: 's9' }));
});
test('ibu bapa hantar pencapaian dengan sijil + surat', async () => {
  const db = parent();
  await makeDocs(db, 'sub1');
  await assertSucceeds(setDoc(doc(db, 'parentSubmissions/sub1'), sub()));
});
test('tanpa surat ditolak', async () => {
  const db = parent();
  await setDoc(doc(db, 'parentCertificates/sub1'), { parentUid: 'p1', dataUrl: pdf });
  await assertFails(setDoc(doc(db, 'parentSubmissions/sub1'), sub()));
});
test('pautan belum lulus ditolak', async () => {
  const db = parent();
  await makeDocs(db, 'sub1');
  await assertFails(setDoc(doc(db, 'parentSubmissions/sub1'), sub({ linkId: 'l2' })));
});
test('murid lain daripada pautan ditolak', async () => {
  const db = parent();
  await makeDocs(db, 'sub1');
  await assertFails(setDoc(doc(db, 'parentSubmissions/sub1'), sub({ studentId: 's2' })));
});
test('ibu bapa tidak boleh hantar status approved', async () => {
  const db = parent();
  await makeDocs(db, 'sub1');
  await assertFails(setDoc(doc(db, 'parentSubmissions/sub1'), sub({ status: 'approved' })));
});
test('sijil HTML ditolak', async () => {
  await assertFails(setDoc(doc(parent(), 'parentCertificates/x'), { parentUid: 'p1', dataUrl: 'data:text/html;base64,QUJD' }));
});
test('ibu bapa lain tidak boleh baca', async () => {
  const db = parent(); await makeDocs(db, 'sub1'); await setDoc(doc(db, 'parentSubmissions/sub1'), sub());
  await assertFails(getDoc(doc(parent('p2'), 'parentSubmissions/sub1')));
  await assertFails(getDoc(doc(parent('p2'), 'parentCertificates/sub1')));
  await assertFails(getDoc(doc(anon(), 'parentSubmissions/sub1')));
});
test('ibu bapa boleh senarai penghantaran sendiri', async () => {
  await assertSucceeds(getDocs(query(collection(parent(), 'parentSubmissions'), where('parentUid', '==', 'p1'))));
  await assertFails(getDocs(collection(parent(), 'parentSubmissions')));
});
test('penyelaras boleh baca dan lulus', async () => {
  const db = parent(); await makeDocs(db, 'sub1'); await setDoc(doc(db, 'parentSubmissions/sub1'), sub());
  await assertSucceeds(getDocs(collection(coord(), 'parentSubmissions')));
  await assertSucceeds(getDoc(doc(coord(), 'parentCertificates/sub1_surat')));
  await assertSucceeds(updateDoc(doc(coord(), 'parentSubmissions/sub1'), { status: 'approved' }));
  await assertSucceeds(updateDoc(doc(coord(), 'parentLinks/l2'), { status: 'approved' }));
});
test('e-mel penyelaras belum disahkan ditolak', async () => {
  await assertFails(getDocs(collection(coord(false), 'parentSubmissions')));
});
test('guru/anon tidak boleh lulus atau ubah senarai penyelaras', async () => {
  await assertFails(updateDoc(doc(anon(), 'parentLinks/l2'), { status: 'approved' }));
  await assertFails(setDoc(doc(anon(), 'config/parentPortal'), { coordinatorEmails: ['saya@x.my'] }));
  await assertFails(getDoc(doc(anon(), 'config/parentPortal')));
  await assertSucceeds(setDoc(doc(anon(), 'config/branding'), { schoolName: 'x' }));
});
