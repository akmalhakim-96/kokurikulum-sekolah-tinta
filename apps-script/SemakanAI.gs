/**
 * Semakan AI sijil + surat PAJSK (Gemini) untuk Portal Ibu Bapa.
 *
 * Tetapan (Project Settings > Script Properties):
 *   GEMINI_API_KEY  kunci Gemini API daripada https://aistudio.google.com/apikey (wajib)
 *   GEMINI_MODEL    pilihan, lalai gemini-3.8-flash
 *
 * Dipanggil oleh doPost (action 'analyseDocuments') SEBELUM kunci skrip diambil,
 * kerana panggilan Gemini boleh mengambil masa 10-30 saat.
 * Badan: { studentId, studentName, activityName, certificate: {base64,mimeType}, letter: {base64,mimeType} }
 * Jawapan: { analysis } (bentuk DocumentAnalysis dalam src/parentPortal/types.ts)
 */

var AI_LEVELS_ = ['Antarabangsa', 'Kebangsaan', 'Negeri', 'Daerah / Zon', 'Sekolah', 'Tidak pasti'];
var AI_PLACES_ = ['Tempat Pertama', 'Tempat Kedua', 'Tempat Ketiga', 'Tempat Keempat', 'Tempat Kelima', 'Penyertaan Sahaja', 'Tidak pasti'];
var AI_MIME_ = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

var AI_SCHEMA_ = {
  type: 'object',
  properties: {
    certificate: {
      type: 'object',
      properties: {
        programTitle: { type: 'string', description: 'Tajuk program/pertandingan tepat seperti tertulis pada sijil' },
        studentName: { type: 'string' },
        level: { type: 'string', enum: AI_LEVELS_ },
        placement: { type: 'string', enum: AI_PLACES_, description: 'Johan=Tempat Pertama, Naib Johan=Tempat Kedua. Sijil penyertaan sahaja = Penyertaan Sahaja' },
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
        level: { type: 'string', enum: AI_LEVELS_ },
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


var AI_PROMPT_ = [
  'Anda membantu Penyelaras Kokurikulum sekolah di Malaysia menyemak tuntutan markah PAJSK.',
  'Dokumen pertama ialah SIJIL. Dokumen kedua (jika ada) ialah SURAT PAJSK daripada penganjur.',
  'Baca kedua-dua dokumen dan isi skema JSON. Jangan meneka: jika maklumat tiada, guna "Tidak pasti" / "Tidak dinyatakan".',
  'Peringkat: "Zon", "Daerah" atau "Bahagian" = "Daerah / Zon".',
  'Peranan murid mengikut Garis Panduan PAJSK: Peserta/atlet yang didaftarkan = "Peserta"; jawatankuasa pelaksana, petugas teknikal, persembahan selingan = "Jawatankuasa / Teknikal / Persembahan"; penyokong/kumpulan sorak = "Penyokong".'
].join('\n');

function aiPart_(doc) {
  if (!doc || AI_MIME_.indexOf(String(doc.mimeType)) < 0 || !/^[A-Za-z0-9+/]+=*$/.test(String(doc.base64 || ''))) return null;
  return { inlineData: { mimeType: String(doc.mimeType), data: String(doc.base64) } };
}

function analyseDocuments_(who, b) {
  requireParentOf_(who, b.studentId);
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('GEMINI_API_KEY');
  if (!key) throw new Error('Semakan AI belum disediakan (GEMINI_API_KEY kosong).');
  var model = props.getProperty('GEMINI_MODEL') || 'gemini-3.8-flash';

  var sijil = aiPart_(b.certificate);
  if (!sijil) throw new Error('Sijil tidak sah.');
  var surat = aiPart_(b.letter);

  var parts = [
    { text: AI_PROMPT_ },
    { text: 'Nama murid dalam rekod sekolah: ' + String(b.studentName || '').slice(0, 200) +
      '. Nama aktiviti ditaip ibu bapa: ' + String(b.activityName || '').slice(0, 300) + '.' },
    { text: 'DOKUMEN 1: SIJIL' }, sijil
  ];
  if (surat) parts.push({ text: 'DOKUMEN 2: SURAT PAJSK' }, surat);
  else parts.push({ text: 'Tiada surat PAJSK dimuat naik.' });

  var res = UrlFetchApp.fetch(
    'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent',
    {
      method: 'post',
      contentType: 'application/json',
      headers: { 'x-goog-api-key': key },
      muteHttpExceptions: true,
      payload: JSON.stringify({
        contents: [{ role: 'user', parts: parts }],
        generationConfig: { responseMimeType: 'application/json', responseJsonSchema: AI_SCHEMA_, temperature: 0 }
      })
    }
  );
  if (res.getResponseCode() !== 200) {
    console.error('Gemini ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 500));
    throw new Error('Semakan AI gagal (' + res.getResponseCode() + '). Penyelaras akan menyemak secara manual.');
  }
  var out = JSON.parse(res.getContentText());
  var text = (((out.candidates || [])[0] || {}).content || {}).parts;
  text = text && text[0] && text[0].text;
  if (!text) throw new Error('Semakan AI tidak memulangkan jawapan.');
  return { analysis: JSON.parse(text) };
}
