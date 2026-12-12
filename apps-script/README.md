# Backend Apps Script (Google Sheet + Drive)

App ini tidak lagi menggunakan Firebase. Semua data disimpan dalam Google Sheet
**PANGKALAN DATA KOKURIKULUM 2027** dan semua fail bukti (sijil, surat) disimpan
dalam folder Drive **BUKTI KOKURIKULUM 2027**. Skrip dalam folder ini ialah
penghubung antara app web dan Sheet.

## 1. Pasang skrip (sekali sahaja)

1. Buka Sheet **PANGKALAN DATA KOKURIKULUM 2027**.
2. Menu **Extensions > Apps Script**.
3. Padam kod contoh, salin semua isi `Code.gs` dan tampal.
4. Klik ikon gear (**Project Settings**), tandakan *Show "appsscript.json" manifest file*.
   Kembali ke editor, buka `appsscript.json` dan tampal isi fail `appsscript.json` dari folder ini.
5. Klik **Deploy > New deployment**, pilih jenis **Web app**:
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
6. Benarkan akses (Authorize) bila diminta. Salin **Web app URL** (berakhir dengan `/exec`).
7. Uji: buka `URL?action=ping` dalam pelayar. Ia patut memaparkan `{"ok":true,...}`.

Bila kod `Code.gs` diubah, gunakan **Deploy > Manage deployments > Edit > Version: New version**
supaya URL kekal sama.

## 2. Sambungkan app kepada skrip

Pilih salah satu:

- **Netlify / Vercel / hosting**: tambah pemboleh ubah persekitaran
  `VITE_APPS_SCRIPT_URL=<Web app URL>` dan bina semula app.
- **Cepat (setiap pelayar)**: buka app sekali dengan
  `https://<alamat-app>/?apps_script=<Web app URL>`. URL disimpan dalam pelayar itu.

## 3. Keselamatan (penting)

- Selagi **TETAPAN > GOOGLE CLIENT ID** kosong, skrip berjalan dalam **mod terbuka**:
  sesiapa yang tahu URL Web App boleh membaca dan menulis data (sama seperti Firebase lama).
  Jangan kongsi URL ini di luar guru.
- Untuk mengunci, cipta OAuth Client ID (jenis *Web application*) di Google Cloud Console,
  masukkan alamat app sebagai *Authorized JavaScript origin*, dan tampal Client ID itu ke
  TETAPAN. Selepas itu setiap pengguna mesti log masuk dengan Google:
  - **admin**: emel dalam TETAPAN *EMEL PENYELARAS*, atau GURU dengan PERANAN DALAM APP
    = MASTER ADMIN / ADMIN / PENYELARAS
  - **guru**: emel lain dalam tab GURU
  - **ibubapa**: emel dalam tab IBU BAPA dengan STATUS AKAUN = AKTIF
  (Butang Log Masuk Google dalam app belum dibina; ia langkah seterusnya.)
- Kata laluan admin dalam kod app (AdminLoginModal.tsx, App.tsx) masih tertulis dalam kod.

## 4. Peraturan Sheet

- Skrip membaca dan menulis mengikut **tajuk lajur di baris 1**. Jangan tukar nama tajuk.
- Lajur yang tajuknya mengandungi `(AUTO)` (contoh KEHADIRAN lajur N) ialah formula dan tidak ditulis.
- Murid yang dipadam dalam app tidak dipadam dari Sheet; STATUS ditukar ke `BERPINDAH`.
- Setiap tulisan dicatat dalam tab **LOG**.
- Fail bukti murid disimpan di `BUKTI KOKURIKULUM 2027/<KELAS>/<ID - NAMA>/`,
  nama fail `tarikh_kategori_program_SIJIL.pdf`. Surat acara di folder SURAT ACARA.

## 5. API (untuk pembangun)

Semua panggilan: `POST <URL>` dengan `Content-Type: text/plain` dan badan JSON
`{ "action": "...", "idToken": "<pilihan>", ... }`. Jawapan sentiasa `{ ok: true|false, error?, ... }`.

| action | siapa | parameter | jawapan |
|---|---|---|---|
| `ping` (GET) | semua | | `{ok,time}` |
| `whoami` | semua | | `{role,email}` |
| `getAll` | guru, admin | | `{data:{MURID:[...],GURU,...,TETAPAN:{},UNIT:[{name,category}]}}` |
| `searchStudents` | log masuk | `q` (min 3 huruf) | `{results:[{id,name,kelas}]}` (tiada No. KP) |
| `getParentData` | ibubapa (admin: `studentIds` "TS1,TS2") | | `{links:[{studentId,studentName,kelas,relation,status,registeredAt}] (semua status, emel sendiri sahaja), children:[{id,name,kelas,tahap}], achievements:[baris PENCAPAIAN]}` |
| `registerParent` | log masuk | `studentId, parentName, relation, phone` | baris IBU BAPA, STATUS = MENUNGGU PENGESAHAN |
| `submitParentAchievement` | ibubapa anak itu | `row` (lajur PENCAPAIAN), `certificate`, `letter` = `{base64,fileName,mimeType}` | `{id,certificateUrl,letterUrl}`; STATUS SEMAKAN = MENUNGGU, SUMBER = IBU BAPA |
| `reviewAchievement` | admin | `id, status (LULUS/DITOLAK/MENUNGGU), score?, category?, note?` | |
| `upsertRows` | guru, admin | `tab, rows[], keys?` | `{count}` |
| `deleteRows` | guru, admin | `tab, match:[{LAJUR:nilai}]` | `{count}` |
| `replaceGroup` | guru, admin | `tab, column, value, rows[]` | |
| `saveAttendance` | guru, admin | `upserts:[{ID MURID,ID SESI,STATUS,...}], deletes:[{ID MURID,ID SESI}]` | |
| `saveSettings` / `saveUnits` | admin | `settings:{LABEL:nilai}` / `units:[{name,category}]` | |
| `uploadFile` | guru, admin | `target ('murid'/'acara'), studentId, base64, fileName, mimeType, date, category, programName, kind` | `{url}` |

Kunci setiap tab untuk `upsertRows`: MURID = ID MURID; GURU = ID GURU + NAMA PENUH GURU;
IBU BAPA = EMEL IBU BAPA + ID MURID; TAKWIM = ID SESI + NAMA UNIT KOKURIKULUM;
KEHADIRAN = ID MURID + ID SESI; DUTY LIVING SKILLS = ID SESI + KELAS;
lain-lain = lajur ID tab itu.

PENCAPAIAN: `MARKAH DILULUSKAN` (S) ialah **markah pencapaian dalam nombor sahaja**, kerana RUMUSAN PAJSK menggunakan MAXIFS pada lajur ini. Markah penglibatan ditulis dalam `MARKAH PENGLIBATAN DILULUSKAN` (Y). Lajur `PENGANJUR` (Z) dan `KETERANGAN` (AA) juga ada. Anugerah/pingat ditulis dalam lajur `PENCAPAIAN` (TEMPAT PERTAMA ... PENYERTAAN SAHAJA). Guru tidak boleh mengubah baris PENCAPAIAN yang SUMBER = IBU BAPA.

Klien TypeScript: `src/sheetsBackend.ts` (fungsi sama seperti `firebase.ts` lama, ditambah
`uploadEvidence`, `searchStudentsByName`, `setIdToken`).
