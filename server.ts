/**
 * Pelayan kecil: menyajikan app (dist/) dan endpoint AI untuk semakan dokumen PAJSK.
 *
 *   POST /api/semak-dokumen   (hanya Penyelaras Kokurikulum)
 *     Authorization: Bearer <Firebase ID token>
 *     body: { studentName, activityName, documents: [{ kind: 'sijil'|'surat', dataUrl }] }
 *
 * Pemboleh ubah persekitaran:
 *   GEMINI_API_KEY  (wajib)  kunci Gemini API, JANGAN letak dalam kod klien
 *   GEMINI_MODEL    (pilihan) lalai: gemini-3.8-flash
 *   PORT            (pilihan) lalai: 8080
 */
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ID = firebaseConfig.projectId;
const DATABASE_ID = (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const PORT = Number(process.env.PORT || 8080);

const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'),
);

const EVENT_LEVELS = ['Antarabangsa', 'Kebangsaan', 'Negeri', 'Daerah / Zon', 'Sekolah', 'Tidak pasti'];
const PLACES = ['Tempat Pertama', 'Tempat Kedua', 'Tempat Ketiga', 'Tempat Keempat', 'Tempat Kelima', 'Penyertaan Sahaja', 'Tidak pasti'];

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    certificate: {
      type: 'object',
      properties: {
        programTitle: { type: 'string', description: 'Tajuk program/pertandingan tepat seperti tertulis pada sijil' },
        studentName: { type: 'string' },
        level: { type: 'string', enum: EVENT_LEVELS },
        placement: { type: 'string', enum: PLACES, description: 'Johan=Tempat Pertama, Naib Johan=Tempat Kedua. Sijil penyertaan sahaja = Penyertaan Sahaja' },
        awardText: { type: 'string', description: 'Teks anugerah/pingat jika ada, cth. Pingat Emas' },
        isMasteryAward: {
          type: 'boolean',
          description: 'true jika anugerah ialah Emas/Perak/Gangsa atau seumpamanya yang menunjukkan tahap penguasaan (cth. program STEM/Seni), bukan kedudukan Johan/Naib Johan/Ketiga',
        },
      },
      required: ['programTitle', 'studentName', 'level', 'placement', 'awardText', 'isMasteryAward'],
    },
    letter: {
      type: 'object',
      properties: {
        found: { type: 'boolean', description: 'true jika surat PAJSK/surat pengesahan penganjur ada dan boleh dibaca' },
        programTitle: { type: 'string' },
        level: { type: 'string', enum: EVENT_LEVELS },
        participationCounted: { type: 'string', enum: ['Ya', 'Tidak', 'Tidak dinyatakan'] },
        achievementCounted: { type: 'string', enum: ['Ya', 'Tidak', 'Tidak dinyatakan'] },
        studentRole: { type: 'string', enum: ['Peserta', 'Jawatankuasa / Teknikal / Persembahan', 'Penyokong', 'Tidak pasti'] },
        notes: { type: 'string', description: 'Petikan ringkas ayat dalam surat berkenaan pengiktirafan PAJSK' },
      },
      required: ['found', 'programTitle', 'level', 'participationCounted', 'achievementCounted', 'studentRole', 'notes'],
    },
    summary: { type: 'string', description: 'Ringkasan 1-2 ayat dalam Bahasa Melayu untuk penyelaras' },
  },
  required: ['certificate', 'letter', 'summary'],
};

const PROMPT = `Anda membantu Penyelaras Kokurikulum sekolah di Malaysia menyemak tuntutan markah PAJSK.
Dokumen pertama ialah SIJIL. Dokumen kedua (jika ada) ialah SURAT PAJSK daripada penganjur.
Baca kedua-dua dokumen dan isi skema JSON. Jangan meneka: jika maklumat tiada, guna "Tidak pasti" / "Tidak dinyatakan".
Peringkat: "Zon", "Daerah" atau "Bahagian" = "Daerah / Zon".
Peranan murid mengikut Garis Panduan PAJSK: Peserta/atlet yang didaftarkan = "Peserta"; jawatankuasa pelaksana, petugas teknikal, persembahan selingan = "Jawatankuasa / Teknikal / Persembahan"; penyokong/kumpulan sorak = "Penyokong".`;

async function verifyCoordinator(authHeader: string | undefined): Promise<string> {
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) throw Object.assign(new Error('Sila log masuk.'), { status: 401 });
  const { payload } = await jwtVerify(token, JWKS, {
    issuer: `https://securetoken.google.com/${PROJECT_ID}`,
    audience: PROJECT_ID,
  });
  const email = String(payload.email || '').toLowerCase();
  if (!email || payload.email_verified !== true) throw Object.assign(new Error('E-mel belum disahkan.'), { status: 403 });

  // Baca senarai penyelaras melalui Firestore REST dengan token pengguna sendiri (tertakluk kepada peraturan Firestore).
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${encodeURIComponent(DATABASE_ID)}/documents/config/parentPortal`;
  const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) throw Object.assign(new Error('Tidak dapat menyemak senarai penyelaras.'), { status: 403 });
  const docJson = (await r.json()) as {
    fields?: { coordinatorEmails?: { arrayValue?: { values?: { stringValue?: string }[] } } };
  };
  const emails = (docJson.fields?.coordinatorEmails?.arrayValue?.values || []).map((v) => (v.stringValue || '').toLowerCase().trim());
  if (!emails.includes(email)) throw Object.assign(new Error('Hanya Penyelaras Kokurikulum dibenarkan.'), { status: 403 });
  return email;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const m = /^data:([\w/+.-]+);base64,(.+)$/.exec(dataUrl || '');
  if (!m) return null;
  if (!['image/jpeg', 'image/png', 'image/webp', 'application/pdf'].includes(m[1])) return null;
  return { mimeType: m[1], data: m[2] };
}

const app = express();
app.use(express.json({ limit: '5mb' }));

app.post('/api/semak-dokumen', async (req, res) => {
  try {
    await verifyCoordinator(req.headers.authorization);
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'GEMINI_API_KEY belum ditetapkan pada pelayan.' });

    const docs: { kind: string; dataUrl: string }[] = Array.isArray(req.body?.documents) ? req.body.documents : [];
    const sijil = docs.find((d) => d.kind === 'sijil');
    const surat = docs.find((d) => d.kind === 'surat');
    const sijilPart = sijil && parseDataUrl(sijil.dataUrl);
    if (!sijilPart) return res.status(400).json({ error: 'Sijil tidak sah.' });
    const suratPart = surat && parseDataUrl(surat.dataUrl);

    const parts: object[] = [
      { text: PROMPT },
      { text: `Nama murid dalam rekod sekolah: ${String(req.body.studentName || '').slice(0, 200)}. Nama aktiviti ditaip ibu bapa: ${String(req.body.activityName || '').slice(0, 300)}.` },
      { text: 'DOKUMEN 1: SIJIL' },
      { inlineData: sijilPart },
    ];
    if (suratPart) parts.push({ text: 'DOKUMEN 2: SURAT PAJSK' }, { inlineData: suratPart });
    else parts.push({ text: 'Tiada surat PAJSK dimuat naik.' });

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const result = await ai.models.generateContent({
      model: MODEL,
      contents: [{ role: 'user', parts }],
      config: { responseMimeType: 'application/json', responseJsonSchema: RESPONSE_SCHEMA, temperature: 0 },
    });
    res.json(JSON.parse(result.text || '{}'));
  } catch (err) {
    const status = (err as { status?: number }).status || ((err as { code?: string }).code?.startsWith('ERR_JW') ? 401 : 500);
    console.error('semak-dokumen:', (err as Error).message);
    res.status(status).json({ error: status === 500 ? 'Analisis AI gagal. Sila semak dokumen secara manual.' : (err as Error).message });
  }
});

// Sajikan app yang telah dibina
const dist = path.join(__dirname, 'dist');
app.use(express.static(dist));
app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));

app.listen(PORT, () => console.log(`Pelayan berjalan di port ${PORT} (model ${MODEL})`));
