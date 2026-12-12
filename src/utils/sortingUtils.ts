import { Student, Teacher, ScheduleItem, StudentAchievementRecord } from '../types';

/**
 * Extracts a numeric rank for school class names.
 * Prioritizes Primary School (Year 1 to 6) in numerical order (Year 3 comes before Year 4, etc.),
 * followed by Secondary School (Form 1 to 5).
 * Classes without numbers receive rank 100.
 */
export function getClassRank(className: string = ''): number {
  if (!className) return 999;
  const clean = className.trim().toLowerCase();

  // Look for leading number or year/tahun/form/tingkatan prefix
  const match = clean.match(/(?:year|tahun|tingkatan|ting|form|t)?\s*(\d+)/i);
  if (match && match[1]) {
    const num = parseInt(match[1], 10);
    // Secondary school classes come after Year 6
    if (clean.includes('tingkatan') || clean.includes('form') || clean.includes('ting')) {
      return 10 + num;
    }
    return num;
  }
  return 100;
}

/**
 * Compares two class strings so Year 3 (e.g. 3 Engineer, 3 Inspirer) comes before Year 4, 5, 6.
 */
export function compareClasses(classA: string = '', classB: string = ''): number {
  const rankA = getClassRank(classA);
  const rankB = getClassRank(classB);

  if (rankA !== rankB) {
    return rankA - rankB;
  }
  return classA.localeCompare(classB, undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * Compares students primarily by their Class in chronological Year order (Year 3 -> Year 4 -> Year 5 -> Year 6),
 * and secondarily by student Name alphabetically (A-Z).
 */
export function compareStudentsByClassThenName(a: Student, b: Student): number {
  const classComp = compareClasses(a.class, b.class);
  if (classComp !== 0) return classComp;
  return (a.name || '').localeCompare(b.name || '');
}

/**
 * Sorts students by specified mode.
 */
export function sortStudentsList(
  students: Student[],
  sortBy: 'class-asc' | 'name-asc' | 'name-desc' | 'id-asc' | 'gender'
): Student[] {
  const list = [...students];
  switch (sortBy) {
    case 'class-asc':
      return list.sort(compareStudentsByClassThenName);
    case 'name-asc':
      return list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    case 'name-desc':
      return list.sort((a, b) => (b.name || '').localeCompare(a.name || ''));
    case 'id-asc':
      return list.sort((a, b) => (a.studentId || '').localeCompare(b.studentId || ''));
    case 'gender':
      return list.sort((a, b) => (a.gender || '').localeCompare(b.gender || '') || (a.name || '').localeCompare(b.name || ''));
    default:
      return list.sort(compareStudentsByClassThenName);
  }
}

/**
 * Sorts teachers by specified criteria.
 */
export function sortTeachersList(
  teachers: Teacher[],
  sortBy: 'name-asc' | 'name-desc' | 'role' | 'unit' | 'level'
): Teacher[] {
  const list = [...teachers];
  switch (sortBy) {
    case 'name-asc':
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return list.sort((a, b) => b.name.localeCompare(a.name));
    case 'role': {
      const getRoleWeight = (r: string = '') => {
        const lower = r.toLowerCase();
        if (lower.includes('ketua') || lower.includes('penyelaras')) return 1;
        if (lower.includes('penolong')) return 2;
        if (lower.includes('setiausaha')) return 3;
        return 4;
      };
      return list.sort((a, b) => getRoleWeight(a.role) - getRoleWeight(b.role) || a.name.localeCompare(b.name));
    }
    case 'unit': {
      return list.sort((a, b) => {
        const unitA = a.uniform || a.sports || a.club || '';
        const unitB = b.uniform || b.sports || b.club || '';
        return unitA.localeCompare(unitB) || a.name.localeCompare(b.name);
      });
    }
    case 'level':
      return list.sort((a, b) => a.level.localeCompare(b.level) || a.name.localeCompare(b.name));
    default:
      return list.sort((a, b) => a.name.localeCompare(b.name));
  }
}

/**
 * Sorts schedules by specified criteria.
 */
export function sortSchedulesList(
  schedules: ScheduleItem[],
  sortBy: 'date-asc' | 'date-desc' | 'category' | 'session' | 'venue'
): ScheduleItem[] {
  const list = [...schedules];
  switch (sortBy) {
    case 'date-asc':
      return list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    case 'date-desc':
      return list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    case 'category':
      return list.sort((a, b) => (a.category || '').localeCompare(b.category || '') || (a.date || '').localeCompare(b.date || ''));
    case 'session':
      return list.sort((a, b) => (a.sessionNumber || 0) - (b.sessionNumber || 0) || (a.date || '').localeCompare(b.date || ''));
    case 'venue':
      return list.sort((a, b) => (a.venue || '').localeCompare(b.venue || '') || (a.date || '').localeCompare(b.date || ''));
    default:
      return list.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }
}

/**
 * Sorts achievements records by specified criteria.
 */
export function sortAchievementsList(
  records: StudentAchievementRecord[],
  sortBy: 'class-asc' | 'student-asc' | 'event-level' | 'achievement' | 'date-desc' | 'category'
): StudentAchievementRecord[] {
  const list = [...records];
  const levelWeights: Record<string, number> = {
    'Antarabangsa': 1,
    'Kebangsaan': 2,
    'Negeri': 3,
    'Daerah / Zon': 4,
    'Sekolah': 5
  };

  const placeWeights: Record<string, number> = {
    'Tempat Pertama': 1,
    'Tempat Kedua': 2,
    'Tempat Ketiga': 3,
    'Tempat Keempat': 4,
    'Tempat Kelima': 5,
    'Penyertaan Sahaja': 6
  };

  switch (sortBy) {
    case 'class-asc':
      return list.sort((a, b) => {
        const classComp = compareClasses(a.studentClass, b.studentClass);
        if (classComp !== 0) return classComp;
        return (a.studentName || '').localeCompare(b.studentName || '');
      });
    case 'student-asc':
      return list.sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
    case 'event-level':
      return list.sort((a, b) => {
        const wA = levelWeights[a.participationLevel] || 9;
        const wB = levelWeights[b.participationLevel] || 9;
        if (wA !== wB) return wA - wB;
        return (a.studentName || '').localeCompare(b.studentName || '');
      });
    case 'achievement':
      return list.sort((a, b) => {
        const pA = placeWeights[a.achievement] || 9;
        const pB = placeWeights[b.achievement] || 9;
        if (pA !== pB) return pA - pB;
        return (a.studentName || '').localeCompare(b.studentName || '');
      });
    case 'date-desc':
      return list.sort((a, b) => (b.year || b.date || '').localeCompare(a.year || a.date || ''));
    case 'category':
      return list.sort((a, b) => (a.category || '').localeCompare(b.category || '') || (a.studentName || '').localeCompare(b.studentName || ''));
    default:
      return list.sort((a, b) => compareClasses(a.studentClass, b.studentClass));
  }
}
