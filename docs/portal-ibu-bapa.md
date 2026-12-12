# Portal Ibu Bapa & Semakan Penyelaras Kokurikulum

Ibu bapa menghantar pencapaian luar sekolah anak (sijil + surat PAJSK). Hanya
Penyelaras Kokurikulum boleh menyemak, menetapkan kategori dan meluluskan. Rekod
yang diluluskan masuk terus ke koleksi `achievements` (halaman Pencapaian).

## Halaman

| Alamat | Untuk |
| --- | --- |
| `/#/ibubapa` | Ibu bapa: log masuk, pautkan anak (No. MyKid), hantar pencapaian |
| `/#/semakan` | Penyelaras Kokurikulum: sahkan pautan anak, semak & lulus pencapaian |

Pautan kedua-dua halaman ada di menu sisi app guru (bahagian "Portal Ibu Bapa").

## Aliran

1. Ibu bapa log masuk (Google atau e-mel) dan mohon pautan kepada anak.
2. Penyelaras sahkan pautan dengan memilih murid sebenar dalam rekod sekolah
   (sistem cadangkan padanan MyKid / nama).
3. Ibu bapa hantar pencapaian: maklumat program + **sijil** + **surat PAJSK**.
4. Penyelaras buka penghantaran, tekan "Baca sijil & surat dengan AI". Sistem
   membaca tajuk program, peringkat, kedudukan dan kenyataan dikira/tidak
   dikira, menyemak tajuk sijil sama dengan surat, dan mencadangkan Penglibatan
   I/II/III, peringkat, kedudukan dan markah.
5. Penyelaras pilih kategori, betulkan andaian jika perlu, lulus atau tolak
   (dengan sebab). Ibu bapa nampak status dan catatan.

## Markah (Garis Panduan PAJSK SR & SM)

- Penglibatan: Jadual 7 (Antarabangsa 20/15/10, Kebangsaan 17/12/8, Negeri
  14/10/6, Daerah/Zon 11/8/4, Sekolah 0).
- Pencapaian: Jadual 11 (Johan hingga Kelima). Penyertaan sahaja = 0.
- Emas/Perak/Gangsa program STEM/Seni = tahap penguasaan, tidak dikira.
- Tempat 4 & 5 hanya untuk acara individu sukan (amaran dipaparkan).

Logik ada dalam `src/parentPortal/logic.ts` (diuji: `npm test`).

## Persediaan (sekali sahaja)

1. **Firebase Authentication**: aktifkan penyedia *Google* dan *Email/Password*.
   Tambah domain hosting app dalam *Authorized domains*.
2. **Senarai penyelaras**: dalam Firestore Console, cipta dokumen
   `config/parentPortal` dengan medan `coordinatorEmails` (array) berisi e-mel
   penyelaras **dalam huruf kecil**. Dokumen ini sengaja tidak boleh diubah
   dari app.
3. **Peraturan Firestore**: deploy `firestore.rules` yang baharu.
4. **AI (Gemini)**: endpoint `/api/semak-dokumen` berjalan dalam `server.ts`.
   Tetapkan `GEMINI_API_KEY` (dan pilihan `GEMINI_MODEL`, lalai
   `gemini-3.8-flash`) pada pelayan, kemudian `npm run build && npm start`.
   Semasa pembangunan: `npm run dev:server` + `npm run dev` (Vite proxy `/api`).
   Tanpa pelayan ini, semakan manual masih berfungsi; hanya butang AI gagal.

## Had versi pertama

- Fail disimpan dalam Firestore (tiada Firebase Storage): gambar dimampatkan,
  PDF mesti di bawah 700 KB setiap satu.
- Ujian peraturan Firestore: `tests/firestore-rules.emulator.mjs` (perlu
  Firebase Emulator: `firebase emulators:exec --only firestore "npx vitest run tests/firestore-rules.emulator.mjs"`).
