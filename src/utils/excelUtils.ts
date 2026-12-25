import * as XLSX from 'xlsx';
import { Student, Teacher, ScheduleItem, SchoolLevel, CoCuCategory, StudentAchievementRecord, EventLevel, AchievementPlace, UnitVenueAllocation, ParticipationType } from '../types';
import { isCoCuUnitName } from './googleSheetsSync';

/**
 * Downloads an Excel template (.xlsx) for Schedules / Jadual & Takwim
 */
export function downloadScheduleExcelTemplate() {
  const sampleData = [
    {
      'Jenis Kokurikulum': 'Kelab & Persatuan', // Kelab & Persatuan / Unit Beruniform / Sukan & Permainan / Umum
      'Tajuk / Unit': 'Kelab Robotik & Makers Lab',
      'Tarikh': '2026-09-18', // Format: YYYY-MM-DD
      'Masa': '1:30 PM - 3:30 PM',
      'Tempat Perjumpaan': 'Makers Lab Aras 2',
      'Peringkat': 'Semua', // Rendah / Menengah / Semua
      'Sesi': '1',
      'Catatan': 'Penggal 3 - Pengenalan Projek STEM Akhir Tahun'
    },
    {
      'Jenis Kokurikulum': 'Kelab & Persatuan',
      'Tajuk / Unit': 'Kelab Media, Fotografi & Penyiaran',
      'Tarikh': '2026-09-18',
      'Masa': '1:30 PM - 3:30 PM',
      'Tempat Perjumpaan': 'Makmal Komputer 1 (Aras 2)',
      'Peringkat': 'Semua',
      'Sesi': '1',
      'Catatan': 'Penggal 3 - Penghasilan Buletin & Video Kokurikulum'
    },
    {
      'Jenis Kokurikulum': 'Kelab & Persatuan',
      'Tajuk / Unit': 'Kelab Bahasa & Pengucapan Awam',
      'Tarikh': '2026-09-25',
      'Masa': '1:30 PM - 3:30 PM',
      'Tempat Perjumpaan': 'Bilik Kelas 3 Inspirer',
      'Peringkat': 'Menengah',
      'Sesi': '2',
      'Catatan': 'Penggal 3 - Bengkel Pidato & Pengacaraan'
    },
    {
      'Jenis Kokurikulum': 'Kelab & Persatuan',
      'Tajuk / Unit': 'Kelab Rekacipta & Inovasi (Makers)',
      'Tarikh': '2026-10-02',
      'Masa': '1:30 PM - 3:30 PM',
      'Tempat Perjumpaan': 'Makers Cafe & Lab',
      'Peringkat': 'Rendah',
      'Sesi': '3',
      'Catatan': 'Penggal 3 - Prototaip Projek Rekacipta Bahan Kitar Semula'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Jadual Takwim');
  XLSX.writeFile(wb, 'Templat_Jadual_Takwim_Sekolah_Tinta.xlsx');
}

/**
 * Helper to parse dates from various formats (Excel serial, DD/MM/YYYY, text like 11 September 2026, YYYY-MM-DD)
 */
export function parseFlexibleDate(dateRaw: any): string {
  if (dateRaw === undefined || dateRaw === null || dateRaw === '') {
    return new Date().toISOString().split('T')[0];
  }

  // If already a JS Date
  if (dateRaw instanceof Date && !isNaN(dateRaw.getTime())) {
    return dateRaw.toISOString().split('T')[0];
  }

  // If Excel serial number (e.g. 46276)
  if (typeof dateRaw === 'number' || (!isNaN(Number(dateRaw)) && Number(dateRaw) > 30000 && Number(dateRaw) < 60000)) {
    try {
      const serial = Number(dateRaw);
      const utc_days = Math.floor(serial - 25569);
      const date_info = new Date(utc_days * 86400 * 1000);
      if (!isNaN(date_info.getTime())) {
        return date_info.toISOString().split('T')[0];
      }
    } catch {
      // continue to string parsing
    }
  }

  const str = String(dateRaw).trim();

  // Format YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }

  // Format DD/MM/YYYY or DD-MM-YYYY
  if (/^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/.test(str)) {
    const parts = str.split(/[/-]/);
    const day = parts[0].padStart(2, '0');
    const month = parts[1].padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }

  // Format with Malay or English month names, e.g. "11 September 2026"
  const monthMap: Record<string, string> = {
    jan: '01', januari: '01', january: '01',
    feb: '02', februari: '02', february: '02',
    mac: '03', mar: '03', march: '03',
    apr: '04', april: '04',
    mei: '05', may: '05',
    jun: '06', june: '06',
    jul: '07', julai: '07', july: '07',
    ogo: '08', ogos: '08', aug: '08', august: '08',
    sep: '09', sept: '09', september: '09',
    okt: '10', oktober: '10', oct: '10', october: '10',
    nov: '11', november: '11',
    dis: '12', disember: '12', dec: '12', december: '12'
  };

  const textMatch = str.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
  if (textMatch) {
    const day = textMatch[1].padStart(2, '0');
    const mName = textMatch[2].toLowerCase();
    const year = textMatch[3];
    const month = monthMap[mName] || monthMap[mName.substring(0, 3)];
    if (month) {
      return `${year}-${month}-${day}`;
    }
  }

  const parsed = Date.parse(str);
  if (!isNaN(parsed)) {
    return new Date(parsed).toISOString().split('T')[0];
  }

  return new Date().toISOString().split('T')[0];
}

/**
 * Downloads a Weekly Excel template (.xlsx) specifically for Friday Co-Curriculum with Rendah & Menengah times and all unit venues
 */
export function downloadWeeklyScheduleExcelTemplate() {
  const sampleData = [
    // Kelab & Persatuan
    {
      'Minggu': 'Minggu 1',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-11',
      'Kategori Kokurikulum': 'Kelab & Persatuan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Kelab Media (Menengah)',
      'Tempat / Lokasi Perjumpaan': '3 INSPIRER',
      'Guru Penasihat': 'Pn. Aina Sofia',
      'Perincian Aktiviti / Objektif': 'Taklimat modul penerbitan dan penyediaan kamera/mikrofon',
      'Catatan Tambahan': 'Perjumpaan rasmi sesi 1'
    },
    {
      'Minggu': 'Minggu 1',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-11',
      'Kategori Kokurikulum': 'Kelab & Persatuan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Rekreasi dan Alam Sekitar',
      'Tempat / Lokasi Perjumpaan': 'MAKERS CAFE',
      'Guru Penasihat': 'En. Ahmad Faisal',
      'Perincian Aktiviti / Objektif': 'Pengenalan flora & fauna sekolah dan projek kompos',
      'Catatan Tambahan': ''
    },
    {
      'Minggu': 'Minggu 1',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-11',
      'Kategori Kokurikulum': 'Kelab & Persatuan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Usahawan Muda',
      'Tempat / Lokasi Perjumpaan': '3 DESIGNER',
      'Guru Penasihat': 'Cik Nurul Fatihah',
      'Perincian Aktiviti / Objektif': 'Pelantikan AJK dan perancangan gerai jualan',
      'Catatan Tambahan': ''
    },
    {
      'Minggu': 'Minggu 1',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-11',
      'Kategori Kokurikulum': 'Kelab & Persatuan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Bahasa dan Pengucapan Awam',
      'Tempat / Lokasi Perjumpaan': '5 LEADER',
      'Guru Penasihat': 'En. Khairul Azhar',
      'Perincian Aktiviti / Objektif': 'Bengkel intonasi pidato dan teknik pengacaraan',
      'Catatan Tambahan': ''
    },
    {
      'Minggu': 'Minggu 1',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-11',
      'Kategori Kokurikulum': 'Kelab & Persatuan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Rekacipta dan Inovasi',
      'Tempat / Lokasi Perjumpaan': 'MAKERS LAB',
      'Guru Penasihat': 'Pn. Zuraida Omar',
      'Perincian Aktiviti / Objektif': 'Ujian reka bentuk jambatan lidi dan prototaip',
      'Catatan Tambahan': ''
    },
    // Unit Beruniform
    {
      'Minggu': 'Minggu 2',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-18',
      'Kategori Kokurikulum': 'Unit Beruniform',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Pengakap Kanak-Kanak & Remaja',
      'Tempat / Lokasi Perjumpaan': 'Dewan Utama (Zon A)',
      'Guru Penasihat': 'En. Ridzwan Salleh',
      'Perincian Aktiviti / Objektif': 'Latihan kawad kaki asas, ikatan buku sila dan bunga geti',
      'Catatan Tambahan': 'Pakaian uniform lengkap'
    },
    {
      'Minggu': 'Minggu 2',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-18',
      'Kategori Kokurikulum': 'Unit Beruniform',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Bulan Sabit Merah Malaysia (BSMM)',
      'Tempat / Lokasi Perjumpaan': 'Foyer Level 3 (Blok B)',
      'Guru Penasihat': 'Pn. Salmah Bakar',
      'Perincian Aktiviti / Objektif': 'Bengkel pertolongan cemas asas & ikatan anduh kepala/tangan',
      'Catatan Tambahan': ''
    },
    {
      'Minggu': 'Minggu 2',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-18',
      'Kategori Kokurikulum': 'Unit Beruniform',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Kadet Remaja Sekolah (KRS)',
      'Tempat / Lokasi Perjumpaan': 'Dataran Perhimpunan',
      'Guru Penasihat': 'En. Mohd Fahmi',
      'Perincian Aktiviti / Objektif': 'Latihan tabik hormat dan formasi kawad skuad',
      'Catatan Tambahan': ''
    },
    // Sukan & Permainan
    {
      'Minggu': 'Minggu 3',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-25',
      'Kategori Kokurikulum': 'Sukan & Permainan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Kelab Pickleball Tinta',
      'Tempat / Lokasi Perjumpaan': 'Gelanggang Terbuka (Court 1 & 2)',
      'Guru Penasihat': 'Pn. Maryam Hanis',
      'Perincian Aktiviti / Objektif': 'Teknik pukulan dink, volley, dan peraturan servis terkini',
      'Catatan Tambahan': 'Bawa paddle sendiri jika ada'
    },
    {
      'Minggu': 'Minggu 3',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-25',
      'Kategori Kokurikulum': 'Sukan & Permainan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Kelab Badminton',
      'Tempat / Lokasi Perjumpaan': 'Dewan Utama (Gelanggang 1 & 2)',
      'Guru Penasihat': 'En. Azman Shah',
      'Perincian Aktiviti / Objektif': 'Latihan pergerakan kaki (footwork) dan smesy sudut tajam',
      'Catatan Tambahan': ''
    },
    {
      'Minggu': 'Minggu 3',
      'Hari': 'Jumaat',
      'Tarikh': '2026-09-25',
      'Kategori Kokurikulum': 'Sukan & Permainan',
      'Masa Sekolah Rendah': '2:30 petang - 3:30 petang',
      'Masa Sekolah Menengah': '2:30 petang - 4:00 petang',
      'Nama Unit Kokurikulum': 'Kelab Bola Sepak & Futsal',
      'Tempat / Lokasi Perjumpaan': 'Padang Bola Sekolah Tinta',
      'Guru Penasihat': 'En. Hafizul Hakim',
      'Perincian Aktiviti / Objektif': 'Hantaran pendek satu sentuhan dan kawalan bola padang basah',
      'Catatan Tambahan': ''
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Takwim Mingguan Jumaat');
  XLSX.writeFile(wb, 'Templat_Takwim_Mingguan_Jumaat_Sekolah_Tinta.xlsx');
}

/**
 * Downloads an Excel template (.xlsx) for Teachers / Guru Penasihat
 */
export function downloadTeacherExcelTemplate() {
  const sampleData = [
    {
      'ID Guru': 'G01',
      'Nama Guru': 'Cikgu Ahmad Faiz bin Hashim',
      'Jawatan / Peranan': 'Ketua Penasihat',
      'Peringkat': 'Rendah', // Rendah / Menengah / Semua
      'Unit Beruniform': 'Pengakap Kanak-Kanak',
      'Sukan & Permainan': 'Bola Sepak',
      'Kelab & Persatuan': 'Robotik & STEM',
      'Emel': 'ahmad.faiz@sekolahtinta.edu.my',
      'No Telefon': '012-3456789'
    },
    {
      'ID Guru': 'G02',
      'Nama Guru': 'Ustazah Nurul Hidayah binti Ismail',
      'Jawatan / Peranan': 'Guru Penasihat',
      'Peringkat': 'Menengah',
      'Unit Beruniform': 'Bulan Sabit Merah (BSMM)',
      'Sukan & Permainan': 'Badminton',
      'Kelab & Persatuan': 'Seni Kreatif & Kebudayaan',
      'Emel': 'nurul.hidayah@sekolahtinta.edu.my',
      'No Telefon': '013-9876543'
    },
    {
      'ID Guru': 'G03',
      'Nama Guru': 'Sir David Wong',
      'Jawatan / Peranan': 'Penyelaras',
      'Peringkat': 'Semua',
      'Unit Beruniform': 'Kadet Remaja Sekolah',
      'Sukan & Permainan': 'Pickleball',
      'Kelab & Persatuan': 'Bahasa & Pengucapan Awam',
      'Emel': 'david.wong@sekolahtinta.edu.my',
      'No Telefon': '017-2233445'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Guru Penasihat');
  XLSX.writeFile(wb, 'Templat_Guru_Kokurikulum_Sekolah_Tinta.xlsx');
}

/**
 * Downloads an Excel template (.xlsx) for Students / Murid
 */
export function downloadStudentExcelTemplate() {
  const sampleData = [
    {
      'Nama Murid': 'Muhammad Amirul bin Rosli',
      'No Murid': 'TNT-1001',
      'Peringkat': 'Rendah', // Rendah / Menengah
      'Kelas': '5 Ibnu Sina',
      'Jantina': 'Lelaki',
      'Unit Beruniform': 'Pengakap Kanak-Kanak',
      'Jawatan Uniform': 'Pengerusi',
      'Sukan & Permainan': 'Bola Sepak',
      'Jawatan Sukan': 'Ahli Aktif',
      'Kelab & Persatuan': 'Robotik & STEM',
      'Jawatan Kelab': 'AJK'
    },
    {
      'Nama Murid': 'Nur Aina Sofea binti Zulkifli',
      'No Murid': 'TNT-1002',
      'Peringkat': 'Menengah',
      'Kelas': '2 Al-Farabi',
      'Jantina': 'Perempuan',
      'Unit Beruniform': 'Bulan Sabit Merah (BSMM)',
      'Jawatan Uniform': 'Setiausaha',
      'Sukan & Permainan': 'Badminton',
      'Jawatan Sukan': 'Ahli Aktif',
      'Kelab & Persatuan': 'Bahasa & Pengucapan Awam',
      'Jawatan Kelab': 'Ahli Aktif'
    },
    {
      'Nama Murid': 'Adam Harith bin Shahrul',
      'No Murid': 'TNT-1003',
      'Peringkat': 'Rendah',
      'Kelas': '4 Al-Biruni',
      'Jantina': 'Lelaki',
      'Unit Beruniform': 'Tunas Kadet Remaja (TKRS)',
      'Jawatan Uniform': 'Ahli Aktif',
      'Sukan & Permainan': 'Memanah',
      'Jawatan Sukan': 'Ahli Aktif',
      'Kelab & Persatuan': 'Kelab Falak & Astronomi',
      'Jawatan Kelab': 'Bendahari'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Senarai Murid');
  XLSX.writeFile(wb, 'Templat_Senarai_Murid_Sekolah_Tinta.xlsx');
}

/**
 * Parses any uploaded Excel (.xlsx, .xls) or CSV file into raw JSON rows
 * Includes auto-detection for banner title rows and searches across sheets
 */
export function readExcelFile(file: File): Promise<any[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buffer = e.target?.result as ArrayBuffer;
        const workbook = XLSX.read(buffer, { type: 'array' });
        
        if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
          resolve([]);
          return;
        }

        let bestRows: any[] = [];

        // Check each sheet to find the one with actual structured data
        for (const sheetName of workbook.SheetNames) {
          const worksheet = workbook.Sheets[sheetName];
          if (!worksheet) continue;

          // Try standard json conversion
          let rawJson: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '', raw: false });
          if (!rawJson || rawJson.length === 0) continue;

          // Check if row 0 has mainly '__EMPTY' keys (indicating a title banner at the top of the worksheet)
          const firstRow = rawJson[0] || {};
          const keys = Object.keys(firstRow);
          const emptyKeyCount = keys.filter(k => k.startsWith('__EMPTY')).length;

          if (emptyKeyCount >= 2 || (keys.length <= 2 && rawJson.length > 1)) {
            // Check if one of the first 5 rows contains true column headers
            for (let rIdx = 0; rIdx < Math.min(5, rawJson.length); rIdx++) {
              const candidateRow = rawJson[rIdx];
              const candidateVals = Object.values(candidateRow).map(v => String(v).toLowerCase());
              const hasHeaderKeyword = candidateVals.some(v => 
                v.includes('nama') || v.includes('tarikh') || v.includes('unit') || 
                v.includes('minggu') || v.includes('kategori') || v.includes('kelas') ||
                v.includes('masa') || v.includes('tempat') || v.includes('pencapaian')
              );

              if (hasHeaderKeyword) {
                // Re-parse with this row as the header
                // We can construct headers from candidateRow
                const headers = Object.values(candidateRow).map(v => String(v).trim());
                const subRows = rawJson.slice(rIdx + 1);
                const remapped = subRows.map(rowObj => {
                  const newObj: Record<string, any> = {};
                  const rowVals = Object.values(rowObj);
                  headers.forEach((h, hIdx) => {
                    if (h && rowVals[hIdx] !== undefined) {
                      newObj[h] = rowVals[hIdx];
                    }
                  });
                  return newObj;
                });

                if (remapped.length > 0) {
                  rawJson = remapped;
                  break;
                }
              }
            }
          }

          if (rawJson.length > bestRows.length) {
            bestRows = rawJson;
          }
        }

        resolve(bestRows);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = (err) => reject(err);
    reader.readAsArrayBuffer(file);
  });
}

/**
 * Intelligent helper to find value from row object by trying multiple common key variations
 */
export function findRowValue(row: Record<string, any>, possibleKeys: string[]): string {
  if (!row || typeof row !== 'object') return '';
  const rowKeys = Object.keys(row);

  // Pass 1: exact normalized match
  for (const pKey of possibleKeys) {
    const pKeyNormalized = pKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!pKeyNormalized) continue;
    for (const rKey of rowKeys) {
      const rKeyNormalized = rKey.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (rKeyNormalized === pKeyNormalized) {
        const val = row[rKey];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }

  // Pass 2: contains/substring match (for keys longer than 2 characters)
  for (const pKey of possibleKeys) {
    const pKeyNormalized = pKey.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (pKeyNormalized.length < 3) continue;
    for (const rKey of rowKeys) {
      const rKeyNormalized = rKey.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (rKeyNormalized.includes(pKeyNormalized) || pKeyNormalized.includes(rKeyNormalized)) {
        const val = row[rKey];
        if (val !== undefined && val !== null && String(val).trim() !== '') {
          return String(val).trim();
        }
      }
    }
  }

  return '';
}

/**
 * Intelligent parser to extract unit-venue pairs from raw unformatted text
 * e.g. "Media (Menengah) - 3 INSPIRER Rekreasi dan Alam Sekitar - MAKERS CAFE Usahawan Muda - 3 DESIGNER"
 */
export function parseUnitAllocationsFromText(rawText: string, defaultCategory: CoCuCategory = 'Kelab & Persatuan'): UnitVenueAllocation[] {
  if (!rawText || !rawText.trim()) return [];
  const text = rawText.trim();
  const results: UnitVenueAllocation[] = [];

  // Check if text has multiple newline/semicolon lines
  const rawLines = text.split(/[\r\n;]+/).map(s => s.trim()).filter(Boolean);

  const processPair = (unit: string, venue: string) => {
    const cleanUnit = unit.replace(/^[-•*–\d.)\s]+/, '').trim();
    const cleanVenue = venue.trim();
    if (cleanUnit && cleanVenue) {
      results.push({
        unitName: cleanUnit,
        venue: cleanVenue,
        category: defaultCategory
      });
    }
  };

  if (rawLines.length > 1) {
    for (const line of rawLines) {
      if (line.includes(' - ') || line.includes(':') || line.includes('–')) {
        const sep = line.includes(' - ') ? ' - ' : (line.includes(':') ? ':' : '–');
        const [u, ...v] = line.split(sep);
        processPair(u, v.join(sep));
      }
    }
  } else {
    // Single block of text that might contain multiple "Unit - Venue" chains
    // e.g. "Media (Menengah) - 3 INSPIRER Rekreasi dan Alam Sekitar - MAKERS CAFE"
    const regex = /([A-Za-z0-9\s()&/,]+?)\s*[-–:]\s*([A-Za-z0-9\s/]+?)(?=(?:[A-Z][a-z]+|\s*[-–•*]|\s*$))/g;
    let match;
    let foundAny = false;
    while ((match = regex.exec(text)) !== null) {
      if (match[1] && match[2] && match[1].trim().length > 2) {
        processPair(match[1], match[2]);
        foundAny = true;
      }
    }

    // Fallback simple split if regex didn't capture properly
    if (!foundAny && (text.includes(' - ') || text.includes(':'))) {
      const sep = text.includes(' - ') ? ' - ' : ':';
      const [u, ...v] = text.split(sep);
      processPair(u, v.join(sep));
    }
  }

  return results;
}

/**
 * Maps raw parsed Excel rows to Teacher objects
 */
export function mapExcelToTeachers(rows: any[]): Teacher[] {
  const teachers: Teacher[] = [];

  rows.forEach((row, index) => {
    const name = findRowValue(row, ['Nama Guru', 'Nama', 'Guru', 'Teacher Name', 'Name']);
    if (!name || isCoCuUnitName(name)) return; // skip empty rows and co-curricular unit names

    const rawId = findRowValue(row, ['ID Guru', 'ID', 'No Guru', 'Teacher ID', 'No Kad Guru', 'Kod Guru', 'No ID']);
    // Use exact ID if provided by Master Admin, or leave empty ("")
    const teacherId = rawId ? String(rawId).trim() : '';

    const role = findRowValue(row, ['Jawatan / Peranan', 'Jawatan', 'Peranan', 'Role', 'Position']) || 'Guru Penasihat';
    let levelStr = findRowValue(row, ['Peringkat', 'Level', 'Tahap']).toLowerCase();
    let level: 'Rendah' | 'Menengah' | 'Semua' = 'Semua';
    if (levelStr.includes('rendah') || levelStr.includes('primary')) {
      level = 'Rendah';
    } else if (levelStr.includes('menengah') || levelStr.includes('secondary')) {
      level = 'Menengah';
    }

    const uniform = findRowValue(row, ['Unit Beruniform', 'Uniform', 'Unit Uniform', 'Badan Beruniform']);
    const sports = findRowValue(row, ['Sukan & Permainan', 'Sukan', 'Permainan', 'Sports', 'Sport']);
    const club = findRowValue(row, ['Kelab & Persatuan', 'Kelab', 'Persatuan', 'Club', 'Clubs']);
    const email = findRowValue(row, ['Emel', 'Email', 'E-mel']);
    const phone = findRowValue(row, ['No Telefon', 'Telefon', 'Phone', 'No Tel', 'Handphone']);

    const assigned = [uniform, sports, club].filter(Boolean) as string[];

    teachers.push({
      id: teacherId,
      name,
      role,
      level,
      uniform: uniform || undefined,
      sports: sports || undefined,
      club: club || undefined,
      email: email || undefined,
      phone: phone || undefined,
      assignedUnits: assigned
    });
  });

  return teachers;
}

/**
 * Maps raw parsed Excel rows to Student objects
 */
export function mapExcelToStudents(rows: any[]): Student[] {
  const students: Student[] = [];

  rows.forEach((row, index) => {
    const name = findRowValue(row, ['Nama Murid', 'Nama', 'Student Name', 'Name', 'Murid']);
    if (!name) return; // skip empty rows

    const studentId = findRowValue(row, ['No Murid', 'ID Murid', 'Student ID', 'ID', 'No Pendaftaran']) || '';

    let levelStr = findRowValue(row, ['Peringkat', 'Tahap', 'Level']).toLowerCase();
    let level: SchoolLevel = 'Rendah';
    if (levelStr.includes('menengah') || levelStr.includes('secondary') || levelStr.includes('form') || levelStr.includes('tingkatan')) {
      level = 'Menengah';
    }

    const studentClass = findRowValue(row, ['Kelas', 'Class', 'Tingkatan', 'Tahun']) || '';
    
    let genderStr = findRowValue(row, ['Jantina', 'Gender']).toLowerCase().trim();
    let gender: 'Lelaki' | 'Perempuan' | undefined = undefined;
    if (genderStr.includes('perempuan') || genderStr === 'p' || genderStr.includes('female') || genderStr === 'f') {
      gender = 'Perempuan';
    } else if (genderStr.includes('lelaki') || genderStr === 'l' || genderStr.includes('male') || genderStr === 'm') {
      gender = 'Lelaki';
    }

    const uniform = findRowValue(row, ['Unit Beruniform', 'Uniform', 'Badan Beruniform']);
    const uniformRole = findRowValue(row, ['Jawatan Uniform', 'Jawatan Beruniform', 'Role Uniform']) || 'Ahli Aktif';

    const sports = findRowValue(row, ['Sukan & Permainan', 'Sukan', 'Permainan', 'Sports']);
    const sportsRole = findRowValue(row, ['Jawatan Sukan', 'Role Sukan', 'Role Sports']) || 'Ahli Aktif';

    const club = findRowValue(row, ['Kelab & Persatuan', 'Kelab', 'Persatuan', 'Club']);
    const clubRole = findRowValue(row, ['Jawatan Kelab', 'Role Kelab', 'Role Club']) || 'Ahli Aktif';

    students.push({
      // Guna No Murid sebagai ID supaya import semula mengemas kini murid yang sama (bukan menduplikasi).
      id: studentId || `std-imp-${Date.now()}-${index}`,
      name,
      studentId,
      level,
      class: studentClass,
      gender,
      uniform: uniform || '',
      uniformRole,
      sports: sports || '',
      sportsRole,
      club: club || '',
      clubRole,
      attendance: {},
      pajsk: {
        uniformScore: 85,
        sportsScore: 80,
        clubScore: 82,
        overallGrade: 'A'
      }
    });
  });

  return students;
}

/**
 * Maps raw parsed Excel rows to ScheduleItem objects
 * Consolidates rows of the same date and category into unified schedule items with explicit unit venue allocations
 */
export function mapExcelRowsToSchedules(rows: any[]): ScheduleItem[] {
  // Group key: `${dateFormatted}__${category}`
  const groupMap = new Map<string, {
    date: string;
    dayName: string;
    category: CoCuCategory;
    target: SchoolLevel;
    timeRendah: string;
    timeMenengah: string;
    time: string;
    weekStr?: string;
    weekNumber?: number;
    sessionNumber?: number;
    title?: string;
    notesList: string[];
    allocations: UnitVenueAllocation[];
  }>();

  rows.forEach((row, index) => {
    // 1. Date parsing
    const dateRaw = findRowValue(row, ['Tarikh', 'Date', 'Hari / Tarikh', 'Tarikh Perjumpaan']);
    const dateFormatted = parseFlexibleDate(dateRaw);

    // 2. Category parsing
    const catStr = findRowValue(row, ['Kategori Kokurikulum', 'Jenis Kokurikulum', 'Kategori', 'Jenis', 'Category']).toLowerCase();
    let category: CoCuCategory = 'Kelab & Persatuan';
    if (catStr.includes('uniform') || catStr.includes('badan') || catStr.includes('pasukan')) {
      category = 'Unit Beruniform';
    } else if (catStr.includes('sukan') || catStr.includes('permainan') || catStr.includes('sport')) {
      category = 'Sukan & Permainan';
    } else if (catStr.includes('umum') || catStr.includes('perhimpunan') || catStr.includes('taklimat')) {
      category = 'Umum/Munasabah';
    } else if (catStr.includes('kelab') || catStr.includes('persatuan') || catStr.includes('club')) {
      category = 'Kelab & Persatuan';
    }

    // 3. Unit / Activity name
    const unitName = findRowValue(row, [
      'Nama Unit Kokurikulum',
      'Nama Unit',
      'Unit',
      'Tajuk / Unit',
      'Tajuk',
      'Aktiviti',
      'Nama Aktiviti',
      'Title',
      'Perjumpaan',
      'Nama'
    ]);

    // 4. Venue / Location
    const venue = findRowValue(row, [
      'Tempat / Lokasi Perjumpaan',
      'Tempat Perjumpaan',
      'Tempat',
      'Venue',
      'Lokasi',
      'Bilik',
      'Zon'
    ]) || 'Bilik Kelab';

    // 5. Target / Level
    const targetStr = findRowValue(row, ['Peringkat', 'Tahap', 'Sasaran', 'Target']).toLowerCase();
    let target: SchoolLevel = 'ALL';
    if (targetStr.includes('rendah') || targetStr.includes('primary')) {
      target = 'Rendah';
    } else if (targetStr.includes('menengah') || targetStr.includes('secondary')) {
      target = 'Menengah';
    }

    // 6. Time Rendah & Menengah
    const timeRendah = findRowValue(row, ['Masa Sekolah Rendah', 'Masa Rendah', 'Waktu Rendah']) || '2:30 petang - 3:30 petang';
    const timeMenengah = findRowValue(row, ['Masa Sekolah Menengah', 'Masa Menengah', 'Waktu Menengah']) || '2:30 petang - 4:00 petang';
    const time = findRowValue(row, ['Masa', 'Waktu', 'Time']) || `${timeRendah} (SR) / ${timeMenengah} (SM)`;

    // 7. Teacher in charge
    const teacherInCharge = findRowValue(row, ['Guru Penasihat', 'Guru', 'Nama Guru', 'Teacher In Charge']);

    // 8. Details / Perincian
    const details = findRowValue(row, [
      'Perincian Aktiviti / Objektif',
      'Perincian Aktiviti',
      'Perincian',
      'Catatan / Objektif Aktiviti',
      'Objektif Aktiviti',
      'Objektif'
    ]);

    // 9. Notes
    const notes = findRowValue(row, ['Catatan Tambahan', 'Catatan', 'Notes', 'Keterangan']);

    // 10. Week & Session
    const weekStr = findRowValue(row, ['Minggu', 'Week']);
    const sessionStr = findRowValue(row, ['Sesi', 'No Sesi', 'Session']);
    const weekNum = weekStr ? parseInt(weekStr.replace(/\D/g, ''), 10) || undefined : undefined;
    const sessionNum = sessionStr ? parseInt(sessionStr.replace(/\D/g, ''), 10) || weekNum || undefined : weekNum;

    // Group key by Date & Category
    const groupKey = `${dateFormatted}__${category}`;

    if (!groupMap.has(groupKey)) {
      groupMap.set(groupKey, {
        date: dateFormatted,
        dayName: findRowValue(row, ['Hari', 'Day']) || 'Jumaat',
        category,
        target,
        timeRendah,
        timeMenengah,
        time,
        weekStr: weekStr || undefined,
        weekNumber: weekNum,
        sessionNumber: sessionNum,
        notesList: notes ? [notes] : [],
        allocations: []
      });
    }

    const group = groupMap.get(groupKey)!;
    if (notes && !group.notesList.includes(notes)) {
      group.notesList.push(notes);
    }

    // Check if venue or notes contains multi-unit string (e.g. Media - 3 INSPIRER Rekreasi - MAKERS CAFE...)
    const combinedString = `${unitName} ${venue} ${notes}`;
    if (combinedString.includes(' - ') && (combinedString.match(/ - /g) || []).length >= 2) {
      const parsedAllocations = parseUnitAllocationsFromText(combinedString, category);
      if (parsedAllocations.length > 0) {
        group.allocations.push(...parsedAllocations);
        return;
      }
    }

    // Standard single unit row
    if (unitName) {
      group.allocations.push({
        unitName,
        category,
        venue,
        teacherInCharge: teacherInCharge || undefined,
        details: details || undefined
      });
    } else if (venue && venue !== 'Bilik Kelab') {
      group.allocations.push({
        unitName: `Aktiviti ${category}`,
        category,
        venue,
        teacherInCharge: teacherInCharge || undefined,
        details: details || undefined
      });
    }
  });

  const schedules: ScheduleItem[] = [];
  let sIndex = 0;

  groupMap.forEach((group) => {
    sIndex++;
    const sessNum = group.sessionNumber || sIndex;
    const weekDisplay = group.weekStr || (group.weekNumber ? `Minggu ${group.weekNumber}` : `Sesi ${sessNum}`);
    const title = `${group.category} (${weekDisplay})`;

    // Determine primary venue or summary
    let primaryVenue = 'Bilik Aktiviti';
    if (group.allocations.length === 1) {
      primaryVenue = group.allocations[0].venue;
    } else if (group.allocations.length > 1) {
      primaryVenue = `${group.allocations.length} Bilik / Zon Aktiviti`;
    }

    schedules.push({
      id: `sch-imp-${Date.now()}-${sIndex}`,
      title,
      category: group.category,
      target: group.target,
      date: group.date,
      time: group.time,
      timeRendah: group.timeRendah,
      timeMenengah: group.timeMenengah,
      venue: primaryVenue,
      notes: group.notesList.join(' | ') || undefined,
      sessionNumber: sessNum,
      weekNumber: group.weekNumber || sessNum,
      unitAllocations: group.allocations
    });
  });

  // Sort chronologically by date
  schedules.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return schedules;
}

/**
 * Downloads an Excel template (.xlsx) for Student Achievements & Participations
 */
export function downloadAchievementsExcelTemplate() {
  const sampleData = [
    {
      'Nama Murid': 'Muhammad Harith Danial bin Roslan',
      'Kelas': '3 Inspirer',
      'No Matrik / ID': 'TINTA-2026-001',
      'Nama Aktiviti': 'Kejohanan Olahraga MSSD Petaling Utama',
      'Jenis Penglibatan': 'Bersemuka', // Bersemuka / Dalam Talian
      'Peringkat Penglibatan': 'Daerah / Zon', // Antarabangsa / Kebangsaan / Negeri / Daerah / Zon / Sekolah
      'Pencapaian': 'Tempat Pertama', // Tempat Pertama / Tempat Kedua / Tempat Ketiga / Tempat Keempat / Tempat Kelima / Penyertaan Sahaja
      'Peringkat Pencapaian': 'Daerah / Zon', // Antarabangsa / Kebangsaan / Negeri / Daerah / Zon / Sekolah
      'Kategori': 'Sukan & Permainan',
      'Tahun / Tarikh': '2026',
      'Catatan': 'Pingat Emas Acara Larian 100M Bawah 15'
    },
    {
      'Nama Murid': 'Nur Aisyah Humaira binti Ahmad Fauzi',
      'Kelas': '5 Leader',
      'No Matrik / ID': 'TINTA-2026-042',
      'Nama Aktiviti': 'Pertandingan E-Sukan & Catur Online MSSD',
      'Jenis Penglibatan': 'Penglibatan 2 (Aktiviti Sokongan / Teknikal / Jawatankuasa / Program Online)',
      'Peringkat Penglibatan': 'Daerah / Zon',
      'Pencapaian': 'Tempat Kedua',
      'Peringkat Pencapaian': 'Daerah / Zon',
      'Kategori': 'Sukan & Permainan',
      'Tahun / Tarikh': '2026',
      'Catatan': 'Pusingan Akhir Secara Maya Google Meet'
    },
    {
      'Nama Murid': 'Adam Mikhail bin Zulkifli',
      'Kelas': '2 Al-Biruni',
      'No Matrik / ID': 'TINTA-2026-108',
      'Nama Aktiviti': 'Perkhemahan Perdana Pasukan Badan Beruniform',
      'Jenis Penglibatan': 'Penglibatan 1 (Atlet / Peserta Utama)',
      'Peringkat Penglibatan': 'Negeri',
      'Pencapaian': 'Tempat Pertama',
      'Peringkat Pencapaian': 'Negeri',
      'Kategori': 'Unit Beruniform',
      'Tahun / Tarikh': '2026',
      'Catatan': 'Ketua Patrol Terbaik Pandu Arah'
    },
    {
      'Nama Murid': 'Siti Sara binti Kamaruddin',
      'Kelas': '4 Creator',
      'No Matrik / ID': 'TINTA-2026-077',
      'Nama Aktiviti': 'Pertandingan Robotik & Inovasi Kebangsaan',
      'Jenis Penglibatan': 'Penglibatan 1 (Atlet / Peserta Utama)',
      'Peringkat Penglibatan': 'Kebangsaan',
      'Pencapaian': 'Tempat Ketiga',
      'Peringkat Pencapaian': 'Kebangsaan',
      'Kategori': 'Kelab & Persatuan',
      'Tahun / Tarikh': '2026',
      'Catatan': 'Pingat Gangsa Kategori Autonomous Bot'
    }
  ];

  const ws = XLSX.utils.json_to_sheet(sampleData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Penglibatan & Pencapaian');
  XLSX.writeFile(wb, 'Templat_Penglibatan_Pencapaian_Sekolah_Tinta.xlsx');
}

/**
 * Export achievements records to Excel file
 */
export function exportAchievementsToExcel(records: StudentAchievementRecord[], filename = 'Rekod_Penglibatan_Pencapaian_Sekolah_Tinta.xlsx') {
  const exportData = records.map((r, idx) => ({
    'Bil': idx + 1,
    'Nama Murid': r.studentName || '-',
    'Kelas': r.studentClass || '-',
    'Peringkat Sekolah': r.studentLevel || '-',
    'Nama Aktiviti': r.activityName,
    'Jenis Penglibatan': r.participationType || 'Penglibatan 1',
    'Peringkat Penglibatan': r.participationLevel,
    'Pencapaian': r.achievement,
    'Peringkat Pencapaian': r.achievementLevel,
    'Kategori': r.category || 'Umum',
    'Tahun / Tarikh': r.year || r.date || '2026',
    'Catatan': r.notes || '',
    'Guru Perekod': r.recordedBy || ''
  }));

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Senarai Pencapaian');
  XLSX.writeFile(wb, filename);
}

/**
 * Parses uploaded Excel rows into StudentAchievementRecord array
 */
export function mapExcelRowsToAchievements(
  rows: any[], 
  students: Student[]
): StudentAchievementRecord[] {
  const records: StudentAchievementRecord[] = [];

  rows.forEach((row, index) => {
    const studentName = findRowValue(row, ['Nama Murid', 'Nama', 'Student Name', 'Murid']);
    if (!studentName) return;

    const activityName = findRowValue(row, ['Nama Aktiviti', 'Aktiviti', 'Pertandingan', 'Acara', 'Activity Name']);
    if (!activityName) return;

    // Match student if exists
    const studentIdRaw = findRowValue(row, ['No Matrik / ID', 'No Matrik', 'ID Murid', 'Student ID', 'IC']);
    const matchedStudent = students.find(s => 
      (studentIdRaw && s.studentId && s.studentId.toLowerCase() === studentIdRaw.toLowerCase()) ||
      (s.name.toLowerCase() === studentName.toLowerCase().trim())
    );

    const sClass = findRowValue(row, ['Kelas', 'Class', 'Tingkatan / Tahun']) || matchedStudent?.class || '-';
    const sLevel = (findRowValue(row, ['Peringkat Sekolah', 'Level', 'Sekolah']) as SchoolLevel) || matchedStudent?.level || 'Menengah';

    // Parse Jenis Penglibatan: Penglibatan 1 / Penglibatan 2 / Penglibatan 3
    const pTypeRaw = findRowValue(row, ['Jenis Penglibatan', 'Jenis', 'Program', 'Mod Penglibatan', 'Mode']);
    let participationType: ParticipationType = 'Penglibatan 1';
    if (pTypeRaw) {
      const lower = pTypeRaw.toLowerCase();
      if (lower.includes('3') || lower.includes('meramaikan') || lower.includes('penyokong')) {
        participationType = 'Penglibatan 3';
      } else if (lower.includes('2') || lower.includes('sokongan') || lower.includes('teknikal') || lower.includes('jawatankuasa') || lower.includes('online') || lower.includes('talian')) {
        participationType = 'Penglibatan 2';
      } else {
        participationType = 'Penglibatan 1';
      }
    }

    // Parse Peringkat Penglibatan
    const pLevelRaw = findRowValue(row, ['Peringkat Penglibatan', 'Peringkat', 'Level Participation']);
    let participationLevel: EventLevel = 'Daerah / Zon';
    if (pLevelRaw) {
      const lower = pLevelRaw.toLowerCase();
      if (lower.includes('antarabangsa') || lower.includes('international')) participationLevel = 'Antarabangsa';
      else if (lower.includes('kebangsaan') || lower.includes('national')) participationLevel = 'Kebangsaan';
      else if (lower.includes('negeri') || lower.includes('state')) participationLevel = 'Negeri';
      else if (lower.includes('daerah') || lower.includes('zon') || lower.includes('district')) participationLevel = 'Daerah / Zon';
      else if (lower.includes('sekolah') || lower.includes('school')) participationLevel = 'Sekolah';
    }

    // Parse Pencapaian
    const achieveRaw = findRowValue(row, ['Pencapaian', 'Pencapaian / Tempat', 'Achievement', 'Tempat', 'Kedudukan']);
    let achievement: AchievementPlace = 'Penyertaan Sahaja';
    if (achieveRaw) {
      const lower = achieveRaw.toLowerCase();
      if (lower.includes('pertama') || lower.includes('johan') || lower.includes('emas') || lower.includes('1st')) achievement = 'Tempat Pertama';
      else if (lower.includes('kedua') || lower.includes('naib') || lower.includes('perak') || lower.includes('2nd')) achievement = 'Tempat Kedua';
      else if (lower.includes('ketiga') || lower.includes('gangsa') || lower.includes('3rd')) achievement = 'Tempat Ketiga';
      else if (lower.includes('keempat') || lower.includes('4th')) achievement = 'Tempat Keempat';
      else if (lower.includes('kelima') || lower.includes('5th')) achievement = 'Tempat Kelima';
      else achievement = 'Penyertaan Sahaja';
    }

    // Parse Peringkat Pencapaian
    const aLevelRaw = findRowValue(row, ['Peringkat Pencapaian', 'Peringkat Menang', 'Achievement Level']);
    let achievementLevel: EventLevel = participationLevel;
    if (aLevelRaw) {
      const lower = aLevelRaw.toLowerCase();
      if (lower.includes('antarabangsa')) achievementLevel = 'Antarabangsa';
      else if (lower.includes('kebangsaan')) achievementLevel = 'Kebangsaan';
      else if (lower.includes('negeri')) achievementLevel = 'Negeri';
      else if (lower.includes('daerah') || lower.includes('zon')) achievementLevel = 'Daerah / Zon';
      else if (lower.includes('sekolah')) achievementLevel = 'Sekolah';
    }

    const categoryRaw = findRowValue(row, ['Kategori', 'Jenis Kokurikulum', 'Category']);
    let category: CoCuCategory = 'Sukan & Permainan';
    if (categoryRaw) {
      const lower = categoryRaw.toLowerCase();
      if (lower.includes('uniform')) category = 'Unit Beruniform';
      else if (lower.includes('kelab') || lower.includes('persatuan')) category = 'Kelab & Persatuan';
      else if (lower.includes('sukan') || lower.includes('permainan')) category = 'Sukan & Permainan';
      else category = 'Umum/Munasabah';
    }

    const year = findRowValue(row, ['Tahun / Tarikh', 'Tahun', 'Tarikh', 'Date', 'Year']) || '2026';
    const notes = findRowValue(row, ['Catatan', 'Notes', 'Keterangan']);
    const recordedBy = findRowValue(row, ['Guru Perekod', 'Guru', 'Perekod']);

    records.push({
      id: `ach-imp-${Date.now()}-${index}`,
      studentId: matchedStudent ? matchedStudent.id : `stu-ref-${Date.now()}-${index}`,
      studentName,
      studentClass: sClass,
      studentLevel: sLevel,
      activityName,
      participationLevel,
      participationType,
      achievement,
      achievementLevel,
      category,
      year,
      notes,
      recordedBy,
      createdAt: new Date().toISOString()
    });
  });

  return records;
}

/**
 * Exports current schedule items into an Excel file (.xlsx)
 */
export function exportSchedulesToExcel(schedules: ScheduleItem[], filename = 'Takwim_Kokurikulum_Sekolah_Tinta.xlsx') {
  const exportRows: any[] = [];

  schedules.forEach((sc, idx) => {
    if (sc.unitAllocations && sc.unitAllocations.length > 0) {
      sc.unitAllocations.forEach((alloc) => {
        exportRows.push({
          'Minggu': sc.weekNumber ? `Minggu ${sc.weekNumber}` : `Sesi ${idx + 1}`,
          'Hari': 'Jumaat',
          'Tarikh': sc.date,
          'Kategori Kokurikulum': alloc.category || sc.category,
          'Masa Sekolah Rendah': sc.timeRendah || '2:30 petang - 3:30 petang',
          'Masa Sekolah Menengah': sc.timeMenengah || '2:30 petang - 4:00 petang',
          'Nama Aktiviti / Unit Kokurikulum': alloc.unitName,
          'Tempat / Lokasi Perjumpaan': alloc.venue,
          'Perincian Aktiviti / Objektif': alloc.details || alloc.notes || '',
          'Guru Penasihat': alloc.teacherInCharge || '',
          'Catatan Tambahan': sc.notes || ''
        });
      });
    } else {
      exportRows.push({
        'Minggu': sc.weekNumber ? `Minggu ${sc.weekNumber}` : `Sesi ${idx + 1}`,
        'Hari': 'Jumaat',
        'Tarikh': sc.date,
        'Kategori Kokurikulum': sc.category,
        'Masa Sekolah Rendah': sc.timeRendah || '2:30 petang - 3:30 petang',
        'Masa Sekolah Menengah': sc.timeMenengah || '2:30 petang - 4:00 petang',
        'Nama Aktiviti / Unit Kokurikulum': sc.title,
        'Tempat / Lokasi Perjumpaan': sc.venue,
        'Perincian Aktiviti / Objektif': sc.notes || '',
        'Guru Penasihat': '',
        'Catatan Tambahan': ''
      });
    }
  });

  const ws = XLSX.utils.json_to_sheet(exportRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Takwim Kokurikulum');
  XLSX.writeFile(wb, filename);
}

