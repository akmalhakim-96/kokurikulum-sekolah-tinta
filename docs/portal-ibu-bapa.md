# Portal Ibu Bapa & Semakan Penyelaras Kokurikulum

Ibu bapa menghantar pencapaian luar sekolah anak (sijil + surat PAJSK). Hanya
Penyelaras Kokurikulum boleh menyemak, menetapkan kategori dan meluluskan.
Semua data disimpan dalam Google Sheet (tab **IBU BAPA** dan **PENCAPAIAN**) dan
fail bukti dalam Google Drive melalui Apps Script (lihat `apps-script/README.md`).

## Halaman

| Alamat | Untuk |
| --- | --- |
| `/#/ibubapa` | Ibu bapa: log masuk Google, cari nama anak, hantar pencapaian |
| `/#/semakan` | Penyelaras Kokurikulum: sahkan pautan anak, semak & lulus pencapaian |

Pautan kedua-dua halaman ada di menu sisi app guru (bahagian "Portal Ibu Bapa").

## Aliran

1. Ibu bapa log masuk dengan Google, cari nama anak (`searchStudents`) dan mohon
   pautan (`registerParent`). Baris IBU BAPA: STATUS AKAUN = MENUNGGU PENGESAHAN.
2. Penyelaras sahkan atau tolak pautan (STATUS AKAUN = AKTIF / DITOLAK).
3. Ibu bapa isi borang dan muat naik **sijil** + **surat PAJSK**. Sebelum disimpan,
   `server.ts` (Gemini) membaca kedua-dua dokumen: tajuk program, peringkat,
   kedudukan, dan kenyataan dikira / tidak dikira. Sistem menyemak tajuk sijil sama
   dengan surat dan mengira andaian markah. Hasil disimpan dalam lajur
   **SEMAKAN AI** (JSON) dan **MARKAH CADANGAN**. Jika AI gagal, penghantaran tetap
   disimpan dan penyelaras menyemak secara manual.
4. `submitParentAchievement` menyimpan fail ke folder murid di Drive dan menambah
   baris PENCAPAIAN (SUMBER = IBU BAPA, STATUS SEMAKAN = MENUNGGU).
5. Penyelaras buka penghantaran, buka sijil & surat di Drive, semak andaian,
   pilih kategori dan lulus atau tolak:
   - `upsertRows` PENCAPAIAN: PERINGKAT PENGLIBATAN / PENCAPAIAN, JAWATAN /
     PENGLIBATAN, PENCAPAIAN, **MARKAH PENGLIBATAN DILULUSKAN** (nombor)
   - `reviewAchievement`: STATUS SEMAKAN = LULUS / DITOLAK, **MARKAH DILULUSKAN**
     (markah pencapaian, nombor untuk MAXIFS RUMUSAN PAJSK), KATEGORI, CATATAN

## Markah (Garis Panduan PAJSK SR & SM)

- Penglibatan: Jadual 7 (Antarabangsa 20/15/10, Kebangsaan 17/12/8, Negeri
  14/10/6, Daerah/Zon 11/8/4, Sekolah 0).
- Pencapaian: Jadual 11 (Johan hingga Kelima). Penyertaan sahaja = 0.
- Emas/Perak/Gangsa program STEM/Seni = tahap penguasaan, tidak dikira.
- Tempat 4 & 5 hanya untuk acara individu sukan (amaran dipaparkan).

Logik ada dalam `src/parentPortal/logic.ts` (diuji: `npm test`).

## Persediaan (sekali sahaja)

1. Pasang Apps Script dan sambungkan app (`apps-script/README.md`).
2. **Log Masuk Google**: cipta OAuth Client ID (Web application) di Google Cloud
   Console, tambah alamat app sebagai *Authorized JavaScript origin*. Tampal
   Client ID ke TETAPAN **GOOGLE CLIENT ID** dan ke `VITE_GOOGLE_CLIENT_ID`.
3. **Penyelaras**: masukkan e-mel dalam TETAPAN **EMEL PENYELARAS (SEMAK HANTARAN
   IBU BAPA)**.
4. **AI (Gemini)**: `server.ts` memerlukan `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID` dan
   `APPS_SCRIPT_URL`. Jalankan `npm run build && npm start`. Semasa pembangunan:
   `npm run dev:server` + `npm run dev` (Vite proxy `/api`).

## Had versi ini

- Andaian AI hanya dibuat semasa ibu bapa menghantar (fail kemudian berada di
  Drive dan tidak dibaca semula).
- Penyelaras perlu akses ke folder BUKTI KOKURIKULUM di Drive untuk membuka fail.
