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

## 3. Keselamatan dan log masuk (tanpa Google Cloud)

Salin juga fail **LogMasuk.gs** dan **SemakanAI.gs** ke projek Apps Script.

- **Guru, Admin dan Master Admin**: kata laluan disimpan dalam Script Properties sahaja,
  bukan dalam kod app. Apps Script > Project Settings > Script Properties > tambah:
  - `GURU_PASSWORD`: satu kata laluan dikongsi oleh semua guru (baca dan tulis data biasa).
  - `ADMIN_PASSWORD`: admin (HOD), boleh tukar tetapan dan unit.
  - `MASTER_PASSWORD`: master admin, akses penuh.
  Setiap satu sekurang-kurangnya 8 aksara. App menghantar kata laluan ke Apps Script
  (`loginStaff`), dan Apps Script memulangkan token bertandatangan. Tanpa token, semua
  tulisan ditolak. Membaca data (`getAll`) masih terbuka tetapi tanpa No. KP murid.
  5 cubaan salah = dikunci 30 minit.
- **Penyelaras** (halaman `#/semakan`): satu kata laluan. Apps Script > Project Settings >
  Script Properties > tambah `PENYELARAS_PASSWORD` (sekurang-kurangnya 8 aksara).
  Hanya penyelaras yang log masuk boleh meluluskan / menolak hantaran ibu bapa.
- **Ibu bapa** (halaman `#/ibubapa`): cari nama anak dan taip **No. KP / MyKid anak**
  (lajur MURID `NO. KP / MYKID`). Tiada pendaftaran. Seorang ibu bapa boleh tambah
  beberapa anak. 5 cubaan salah = dikunci 30 minit.
- Sesi disimpan sebagai token bertandatangan (Script Property `SESSION_SECRET`, dicipta
  sendiri). Padam property itu untuk log keluar semua orang.
- **Urutan naik taraf**: (1) tambah tiga Script Properties di atas, (2) tampal Code.gs dan
  LogMasuk.gs baru, Deploy > Manage deployments > Edit > New version, (3) baru gabung
  perubahan app. App lama tidak boleh menulis ke skrip baru, dan sebaliknya.

## 4. Peraturan Sheet

- Skrip membaca dan menulis mengikut **tajuk lajur di baris 1**. Jangan tukar nama tajuk.
- Lajur yang tajuknya mengandungi `(AUTO)` (contoh KEHADIRAN lajur N) ialah formula dan tidak ditulis.
- Murid yang dipadam dalam app tidak dipadam dari Sheet; STATUS ditukar ke `BERPINDAH`.
- Setiap tulisan dicatat dalam tab **LOG**.
- Fail bukti murid disimpan di `BUKTI KOKURIKULUM 2027/<KELAS>/<ID - NAMA>/`,
  nama fail `tarikh_kategori_program_SIJIL.pdf`. Surat acara di folder SURAT ACARA.

## 5. API (untuk pembangun)

Semua panggilan: `POST <URL>` dengan `Content-Type: text/plain` dan badan JSON
`{ "action": "...", "idToken": "<token sesi, pilihan>", ... }`. Jawapan sentiasa `{ ok: true|false, error?, ... }`.

| action | siapa | parameter | jawapan |
|---|---|---|---|
| `ping` (GET) | semua | | `{ok,time}` |
| `whoami` | semua | | `{role,email,studentIds}` |
| `loginParent` | semua | `studentId, ic, token?` (token lama untuk tambah anak) | `{token,exp,students:[{id,name,kelas,tahap}]}` |
| `loginCoordinator` | semua | `password` | `{token,exp}` (role admin) |
| `loginStaff` | semua | `password` | `{token,exp,level}` (guru / admin / master_admin) |
| `getAll` | guru, admin (No. KP untuk admin sahaja) | | `{data:{MURID:[...],GURU,...,TETAPAN:{},UNIT:[{name,category}]}}` |
| `searchStudents` | semua | `q` (min 3 huruf) | `{results:[{id,name,kelas}]}` (tiada No. KP) |
| `getParentData` | ibubapa (admin: `studentIds` "TS1,TS2") | | `{children:[{id,name,kelas,tahap}], achievements:[baris PENCAPAIAN]}` |
| `submitParentAchievement` | ibubapa anak itu | `row` (lajur PENCAPAIAN), `certificate`, `letter` = `{base64,fileName,mimeType}` | `{id,certificateUrl,letterUrl}`; STATUS SEMAKAN = MENUNGGU, SUMBER = IBU BAPA |
| `reviewAchievement` | penyelaras log masuk sahaja | `id, status (LULUS/DITOLAK/MENUNGGU), score?, category?, note?` | |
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
