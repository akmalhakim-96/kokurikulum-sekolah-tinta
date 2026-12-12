/**
 * Pelayan kecil: menyajikan app (dist/) dan endpoint AI untuk semakan dokumen PAJSK.
 *
 *   POST /api/semak-dokumen   (ibu bapa yang disahkan, atau penyelaras)
 *     Authorization: Bearer <token ID Log Masuk Google>
 *     body: { studentName, activityName, documents: [{ kind: 'sijil'|'surat', mimeType, base64 }] }
 *
 * Pemboleh ubah persekitaran:
 *   GEMINI_API_KEY    (wajib)   kunci Gemini API, JANGAN letak dalam kod klien
 *   GEMINI_MODEL      (pilihan) lalai: gemini-3.8-flash
 *   GOOGLE_CLIENT_ID  (wajib)   sama dengan VITE_GOOGLE_CLIENT_ID / TETAPAN "GOOGLE CLIENT ID"
 *   APPS_SCRIPT_URL   (wajib)   URL Web App Apps Script (untuk semak peranan pengguna)
 *   PORT              (pilihan) lalai: 8080
 */
import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
const APPS_SCRIPT_URL = process.env.APPS_SCRIPT_URL || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const PORT = Number(process.env.PORT || 8080);

const JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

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

const httpError = (status: number, message: string) => Object.assign(new Error(message), { status });

/** Sahkan token Log Masuk Google, kemudian tanya Apps Script peranan pengguna (sumber tunggal). */
async function verifyCaller(authHeader: string | undefined): Promise<{ email: string; role: string }> {
  if (!GOOGLE_CLIENT_ID || !APPS_SCRIPT_URL) throw httpError(503, 'Pelayan AI belum dikonfigurasi.');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) throw httpError(401, 'Sila log masuk dengan Google.');
  const { payload } = await jwtVerify(token, JWKS, {
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: GOOGLE_CLIENT_ID,
  });
  if (payload.email_verified !== true) throw httpError(403, 'E-mel Google belum disahkan.');

  const r = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'whoami', idToken: token }),
    redirect: 'follow',
  });
  const who = (await r.json().catch(() => ({}))) as { ok?: boolean; role?: string; email?: string };
  if (!who.ok || !['ibubapa', 'admin'].includes(String(who.role))) {
    throw httpError(403, 'Hanya ibu bapa yang disahkan atau penyelaras boleh menggunakan semakan AI.');
  }
  return { email: String(payload.email), role: String(who.role) };
}

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function toInlineData(d: { mimeType?: string; base64?: string } | undefined) {
  if (!d || !ALLOWED_MIME.includes(String(d.mimeType)) || !/^[A-Za-z0-9+/]+=*$/.test(String(d.base64 || ''))) return null;
  return { mimeType: String(d.mimeType), data: String(d.base64) };
}

const app = express();
app.use(express.json({ limit: '25mb' }));

app.post('/api/semak-dokumen', async (req, res) => {
  try {
    await verifyCaller(req.headers.authorization);
    if (!process.env.GEMINI_API_KEY) return res.status(503).json({ error: 'GEMINI_API_KEY belum ditetapkan pada pelayan.' });

    const docs: { kind: string; mimeType?: string; base64?: string }[] = Array.isArray(req.body?.documents) ? req.body.documents : [];
    const sijilPart = toInlineData(docs.find((d) => d.kind === 'sijil'));
    if (!sijilPart) return res.status(400).json({ error: 'Sijil tidak sah.' });
    const suratPart = toInlineData(docs.find((d) => d.kind === 'surat'));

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
