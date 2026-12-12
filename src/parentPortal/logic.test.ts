import { describe, expect, it } from 'vitest';
import type { DocumentAnalysis, ParentClaim } from './types';
import {
  buildReviewRow,
  buildReviewSuggestion,
  buildSubmissionRow,
  isDriveUrl,
  parseStoredReview,
  scoreAchievement,
  scoreParticipation,
  titleSimilarity,
  validateCertificateFile,
  validateRegistration,
  validateSubmissionInput,
} from './logic';

describe('skor PAJSK (Jadual 7 & Jadual 11)', () => {
  it('memberi skor penglibatan mengikut peringkat dan jenis', () => {
    expect(scoreParticipation('Antarabangsa', 'Penglibatan 1')).toBe(20);
    expect(scoreParticipation('Kebangsaan', 'Penglibatan 2')).toBe(12);
    expect(scoreParticipation('Negeri', 'Penglibatan 3')).toBe(6);
    expect(scoreParticipation('Daerah / Zon', 'Penglibatan 1')).toBe(11);
  });

  it('peringkat Sekolah tidak diberi skor penglibatan', () => {
    expect(scoreParticipation('Sekolah', 'Penglibatan 1')).toBe(0);
  });

  it('memberi skor pencapaian Johan hingga Kelima', () => {
    expect(scoreAchievement('Antarabangsa', 'Tempat Pertama')).toBe(20);
    expect(scoreAchievement('Negeri', 'Tempat Kedua')).toBe(13);
    expect(scoreAchievement('Daerah / Zon', 'Tempat Ketiga')).toBe(9);
    expect(scoreAchievement('Sekolah', 'Tempat Kelima')).toBe(4);
  });

  it('penyertaan sahaja tidak diberi skor pencapaian', () => {
    expect(scoreAchievement('Kebangsaan', 'Penyertaan Sahaja')).toBe(0);
  });
});



describe('validateSubmissionInput', () => {
  const good = {
    activityName: 'Kejohanan Catur Terbuka',
    organizer: 'Persatuan Catur Selangor',
    eventDate: '2026-11-02',
    participationLevel: 'Negeri' as const,
    participationType: 'Penglibatan 1' as const,
    achievement: 'Tempat Kedua' as const,
    hasCertificate: true,
    hasLetter: true,
  };

  it('menerima input lengkap', () => {
    expect(validateSubmissionInput(good, '2026-12-12')).toEqual([]);
  });

  it('memerlukan sijil', () => {
    expect(validateSubmissionInput({ ...good, hasCertificate: false }, '2026-12-12').join(' ')).toMatch(/sijil/i);
  });

  it('memerlukan surat PAJSK', () => {
    expect(validateSubmissionInput({ ...good, hasLetter: false }, '2026-12-12').join(' ')).toMatch(/surat/i);
  });

  it('menolak tarikh akan datang', () => {
    expect(validateSubmissionInput({ ...good, eventDate: '2027-01-05' }, '2026-12-12').join(' ')).toMatch(/tarikh/i);
  });

  it('memerlukan nama aktiviti dan penganjur', () => {
    expect(validateSubmissionInput({ ...good, activityName: '', organizer: '' }, '2026-12-12').length).toBe(2);
  });
});

describe('validateCertificateFile', () => {
  it('menerima gambar JPG/PNG dan PDF kecil', () => {
    expect(validateCertificateFile({ type: 'image/jpeg', size: 5_000_000 })).toBeNull();
    expect(validateCertificateFile({ type: 'application/pdf', size: 5_000_000 })).toBeNull();
  });

  it('menolak PDF melebihi had', () => {
    expect(validateCertificateFile({ type: 'application/pdf', size: 9_000_000 })).toMatch(/PDF/);
  });

  it('menolak jenis fail lain', () => {
    expect(validateCertificateFile({ type: 'application/msword', size: 1000 })).toMatch(/jenis/i);
  });
});



describe('titleSimilarity', () => {
  it('tajuk sama walaupun huruf besar/kecil dan tanda baca berbeza', () => {
    expect(titleSimilarity('Kejohanan Catur Terbuka Selangor 2026', 'KEJOHANAN CATUR TERBUKA, SELANGOR 2026')).toBe(1);
  });

  it('tajuk berbeza memberi skor rendah', () => {
    expect(titleSimilarity('Kejohanan Catur Terbuka Selangor', 'Pertandingan Pidato Bahasa Melayu')).toBeLessThan(0.2);
  });

  it('tajuk kosong memberi 0', () => {
    expect(titleSimilarity('', 'Kejohanan Catur')).toBe(0);
  });
});

describe('buildReviewSuggestion', () => {
  const base: DocumentAnalysis = {
    certificate: {
      programTitle: 'Kejohanan Catur Terbuka Selangor 2026',
      studentName: 'AHMAD BIN ALI',
      level: 'Negeri',
      placement: 'Tempat Kedua',
      awardText: '',
      isMasteryAward: false,
    },
    letter: {
      found: true,
      programTitle: 'Kejohanan Catur Terbuka Selangor 2026',
      level: 'Negeri',
      participationCounted: 'Ya',
      achievementCounted: 'Ya',
      studentRole: 'Peserta',
      notes: '',
    },
    summary: '',
  };
  const claim = { participationLevel: 'Kebangsaan' as const, participationType: 'Penglibatan 2' as const, achievement: 'Tempat Pertama' as const, activityName: 'Kejohanan Catur Terbuka Selangor 2026' };

  it('mengikut surat dan sijil, bukan tuntutan ibu bapa', () => {
    const s = buildReviewSuggestion(base, claim);
    expect(s.level).toBe('Negeri');
    expect(s.participationType).toBe('Penglibatan 1');
    expect(s.achievement).toBe('Tempat Kedua');
    expect(s.participationScore).toBe(14);
    expect(s.achievementScore).toBe(13);
    expect(s.warnings).toHaveLength(1);
    expect(s.warnings[0]).toMatch(/Ibu bapa menuntut peringkat "Kebangsaan"/);
  });

  it('pencapaian tidak dikira jika surat kata tidak', () => {
    const s = buildReviewSuggestion({ ...base, letter: { ...base.letter, achievementCounted: 'Tidak' } }, claim);
    expect(s.achievement).toBe('Penyertaan Sahaja');
    expect(s.achievementScore).toBe(0);
  });

  it('pingat Emas/Perak/Gangsa STEM tidak dikira sebagai pencapaian', () => {
    const s = buildReviewSuggestion({ ...base, certificate: { ...base.certificate, isMasteryAward: true, placement: 'Tidak pasti' } }, claim);
    expect(s.achievement).toBe('Penyertaan Sahaja');
    expect(s.warnings.join(' ')).toMatch(/penguasaan/i);
  });

  it('memberi amaran jika tajuk sijil dan surat tidak sepadan', () => {
    const s = buildReviewSuggestion({ ...base, letter: { ...base.letter, programTitle: 'Pertandingan Pidato Piala Menteri' } }, claim);
    expect(s.warnings.join(' ')).toMatch(/tajuk/i);
  });

  it('memberi amaran dan markah penglibatan 0 jika surat kata penglibatan tidak dikira', () => {
    const s = buildReviewSuggestion({ ...base, letter: { ...base.letter, participationCounted: 'Tidak' } }, claim);
    expect(s.participationScore).toBe(0);
    expect(s.participationCounted).toBe(false);
    expect(s.warnings.join(' ')).toMatch(/tidak dikira/i);
  });

  it('menggunakan tuntutan ibu bapa jika dokumen tidak jelas', () => {
    const s = buildReviewSuggestion(
      {
        ...base,
        certificate: { ...base.certificate, level: 'Tidak pasti', placement: 'Tidak pasti' },
        letter: { ...base.letter, found: false, level: 'Tidak pasti', studentRole: 'Tidak pasti', participationCounted: 'Tidak dinyatakan', achievementCounted: 'Tidak dinyatakan' },
      },
      claim,
    );
    expect(s.level).toBe('Kebangsaan');
    expect(s.participationType).toBe('Penglibatan 2');
    expect(s.achievement).toBe('Tempat Pertama');
    expect(s.warnings.join(' ')).toMatch(/surat/i);
  });
});


describe('validateRegistration', () => {
  it('menerima input lengkap', () => {
    expect(validateRegistration({ studentId: 'TS1', parentName: 'Ali', relation: 'Bapa' })).toEqual([]);
  });
  it('memerlukan anak dipilih daripada senarai', () => {
    expect(validateRegistration({ studentId: '', parentName: 'Ali', relation: 'Bapa' }).join(' ')).toMatch(/pilih anak/i);
  });
  it('memerlukan nama dan hubungan', () => {
    expect(validateRegistration({ studentId: 'TS1', parentName: ' ', relation: '' })).toHaveLength(2);
  });
});

const claim: ParentClaim = {
  studentId: 'TS1',
  studentName: 'AHMAD BIN ALI',
  studentClass: '5 MAKER',
  activityName: 'Kejohanan Catur Terbuka Selangor 2026',
  organizer: 'Persatuan Catur Selangor',
  eventDate: '2026-11-02',
  participationLevel: 'Daerah / Zon',
  participationType: 'Penglibatan 1',
  achievement: 'Tempat Ketiga',
  awardText: 'Pingat Gangsa',
};

describe('buildSubmissionRow', () => {
  it('memetakan tuntutan ibu bapa kepada lajur PENCAPAIAN dalam huruf besar', () => {
    const row = buildSubmissionRow(claim);
    expect(row['ID MURID']).toBe('TS1');
    expect(row['NAMA MURID']).toBe('AHMAD BIN ALI');
    expect(row['NAMA PROGRAM']).toBe('Kejohanan Catur Terbuka Selangor 2026');
    expect(row['PERINGKAT PENGLIBATAN']).toBe('DAERAH / ZON');
    expect(row['PERINGKAT PENCAPAIAN']).toBe('DAERAH / ZON');
    expect(row['JAWATAN / PENGLIBATAN']).toBe('Penglibatan 1');
    expect(row['PENCAPAIAN']).toBe('TEMPAT KETIGA');
    expect(row['TARIKH ACARA']).toBe('2026-11-02');
    expect(row['PENGANJUR']).toBe('Persatuan Catur Selangor');
    expect(row['KETERANGAN']).toBe('Anugerah: Pingat Gangsa');
    expect(row['MARKAH CADANGAN']).toBe('');
    const stored = parseStoredReview(String(row['SEMAKAN AI']));
    expect(stored?.claim.organizer).toBe('Persatuan Catur Selangor');
    expect(stored?.analysis).toBeUndefined();
  });

  it('menyimpan andaian AI dan markah cadangan', () => {
    const analysis: DocumentAnalysis = {
      certificate: { programTitle: claim.activityName, studentName: 'AHMAD BIN ALI', level: 'Negeri', placement: 'Tempat Kedua', awardText: '', isMasteryAward: false },
      letter: { found: true, programTitle: claim.activityName, level: 'Negeri', participationCounted: 'Ya', achievementCounted: 'Ya', studentRole: 'Peserta', notes: '' },
      summary: 'ok',
    };
    const suggestion = buildReviewSuggestion(analysis, claim);
    const row = buildSubmissionRow(claim, { analysis, suggestion });
    expect(row['MARKAH CADANGAN']).toBe('PENGLIBATAN 14; PENCAPAIAN 13');
    expect(parseStoredReview(String(row['SEMAKAN AI']))?.suggestion?.level).toBe('Negeri');
  });
});

describe('parseStoredReview', () => {
  it('memulangkan null untuk teks bukan JSON', () => {
    expect(parseStoredReview('')).toBeNull();
    expect(parseStoredReview('tiada')).toBeNull();
  });
});

describe('buildReviewRow', () => {
  it('menulis keputusan penyelaras', () => {
    const r = buildReviewRow('IB-1', {
      category: 'Kelab & Persatuan',
      level: 'Negeri',
      participationType: 'Penglibatan 1',
      achievement: 'Tempat Kedua',
    });
    expect(r.row).toEqual({
      'ID BUKTI': 'IB-1',
      'PERINGKAT PENGLIBATAN': 'NEGERI',
      'PERINGKAT PENCAPAIAN': 'NEGERI',
      'JAWATAN / PENGLIBATAN': 'Penglibatan 1',
      'PENCAPAIAN': 'TEMPAT KEDUA',
      'MARKAH PENGLIBATAN DILULUSKAN': 14,
    });
    expect(r.score).toBe(13);
    expect(r.row).not.toHaveProperty('MARKAH DILULUSKAN');
    expect(r.participationScore).toBe(14);
    expect(r.category).toBe('KELAB & PERSATUAN');
  });

  it('penglibatan tidak dikira memberi 0', () => {
    const r = buildReviewRow('IB-1', {
      category: 'Sukan & Permainan',
      level: 'Kebangsaan',
      participationType: 'Penglibatan 1',
      achievement: 'Penyertaan Sahaja',
      participationCounted: false,
    });
    expect(r.score).toBe(0);
    expect(r.row['MARKAH PENGLIBATAN DILULUSKAN']).toBe(0);
  });
});

describe('isDriveUrl', () => {
  it('hanya menerima pautan Google Drive https', () => {
    expect(isDriveUrl('https://drive.google.com/file/d/abc/view')).toBe(true);
    expect(isDriveUrl('javascript:alert(1)')).toBe(false);
    expect(isDriveUrl('https://evil.example/drive.google.com')).toBe(false);
  });
});
