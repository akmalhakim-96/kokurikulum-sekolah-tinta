import { describe, expect, it } from 'vitest';
import type { Student } from '../types';
import type { ParentSubmission } from './types';
import type { DocumentAnalysis } from './types';
import {
  buildAchievementRecord,
  buildReviewSuggestion,
  isSafeDocDataUrl,
  titleSimilarity,
  normalizeIc,
  scoreAchievement,
  scoreParticipation,
  suggestStudentsForLink,
  validateCertificateFile,
  validateLinkInput,
  validateSubmissionInput,
} from './logic';

const student = (over: Partial<Student>): Student => ({
  id: 's1',
  name: 'AHMAD BIN ALI',
  level: 'Rendah',
  class: '4 Explorer',
  uniform: '',
  uniformRole: '',
  sports: '',
  sportsRole: '',
  club: '',
  clubRole: '',
  attendance: {},
  ...over,
});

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

describe('normalizeIc', () => {
  it('membuang sengkang dan ruang', () => {
    expect(normalizeIc(' 150101-10-1234 ')).toBe('150101101234');
  });
});

describe('validateLinkInput', () => {
  it('menerima input lengkap', () => {
    expect(
      validateLinkInput({ childName: 'Ahmad', childIcNumber: '150101-10-1234', relationship: 'Bapa' }),
    ).toEqual([]);
  });

  it('menolak No. MyKid yang bukan 12 digit', () => {
    const errs = validateLinkInput({ childName: 'Ahmad', childIcNumber: '1234', relationship: 'Bapa' });
    expect(errs.join(' ')).toMatch(/12 digit/);
  });

  it('memerlukan nama anak', () => {
    const errs = validateLinkInput({ childName: ' ', childIcNumber: '150101101234', relationship: 'Ibu' });
    expect(errs.length).toBe(1);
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
    expect(validateCertificateFile({ type: 'application/pdf', size: 500_000 })).toBeNull();
  });

  it('menolak PDF melebihi had', () => {
    expect(validateCertificateFile({ type: 'application/pdf', size: 900_000 })).toMatch(/PDF/);
  });

  it('menolak jenis fail lain', () => {
    expect(validateCertificateFile({ type: 'application/msword', size: 1000 })).toMatch(/jenis/i);
  });
});

describe('suggestStudentsForLink', () => {
  const students = [
    student({ id: 'a', name: 'AHMAD BIN ALI', icNumber: '150101-10-1234' }),
    student({ id: 'b', name: 'AHMAD FAIZ BIN OMAR', icNumber: '160202101111' }),
    student({ id: 'c', name: 'SITI AMINAH', icNumber: '' }),
  ];

  it('meletakkan padanan No. MyKid di atas', () => {
    const r = suggestStudentsForLink({ childName: 'ahmad', childIcNumber: '150101101234' }, students);
    expect(r[0].student.id).toBe('a');
    expect(r[0].icMatch).toBe(true);
  });

  it('mencadangkan padanan nama jika MyKid tiada', () => {
    const r = suggestStudentsForLink({ childName: 'siti aminah', childIcNumber: '170303101234' }, students);
    expect(r.map((x) => x.student.id)).toEqual(['c']);
    expect(r[0].icMatch).toBe(false);
  });
});

describe('buildAchievementRecord', () => {
  const sub: ParentSubmission = {
    id: 'sub1',
    parentUid: 'u1',
    parentName: 'Ali bin Abu',
    linkId: 'l1',
    studentId: 'a',
    studentName: 'AHMAD BIN ALI',
    activityName: 'Kejohanan Catur Terbuka',
    organizer: 'Persatuan Catur Selangor',
    eventDate: '2026-11-02',
    participationLevel: 'Kebangsaan',
    participationType: 'Penglibatan 1',
    achievement: 'Tempat Pertama',
    hasCertificate: true,
    hasLetter: true,
    status: 'pending',
    createdAt: '2026-11-05T00:00:00.000Z',
  };

  it('menggunakan keputusan penyelaras, bukan tuntutan ibu bapa', () => {
    const rec = buildAchievementRecord(
      sub,
      {
        category: 'Kelab & Persatuan',
        level: 'Negeri',
        participationType: 'Penglibatan 1',
        achievement: 'Tempat Kedua',
        reviewerName: 'Cikgu Penyelaras',
      },
      student({ id: 'a', class: '5 Maker', level: 'Rendah' }),
      '2026-12-12T10:00:00.000Z',
    );
    expect(rec.id).toBe('ibubapa_sub1');
    expect(rec.studentId).toBe('a');
    expect(rec.studentClass).toBe('5 Maker');
    expect(rec.category).toBe('Kelab & Persatuan');
    expect(rec.participationLevel).toBe('Negeri');
    expect(rec.achievementLevel).toBe('Negeri');
    expect(rec.achievement).toBe('Tempat Kedua');
    expect(rec.participationType).toBe('Penglibatan 1');
    expect(rec.year).toBe('2026');
    expect(rec.recordedBy).toMatch(/Cikgu Penyelaras/);
    expect(rec.notes).toMatch(/Persatuan Catur Selangor/);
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

describe('isSafeDocDataUrl', () => {
  it('menerima gambar dan PDF base64', () => {
    expect(isSafeDocDataUrl('data:image/jpeg;base64,QUJD')).toBe(true);
    expect(isSafeDocDataUrl('data:application/pdf;base64,QUJDRA==')).toBe(true);
  });
  it('menolak HTML atau teks berbahaya', () => {
    expect(isSafeDocDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isSafeDocDataUrl('data:image/png;base64,QUJD"><script>')).toBe(false);
    expect(isSafeDocDataUrl('javascript:alert(1)')).toBe(false);
  });
});
