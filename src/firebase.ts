import { initializeApp } from 'firebase/app';
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  writeBatch,
  getDocFromServer,
  getDocs
} from 'firebase/firestore';
import { getAuth, signInAnonymously } from 'firebase/auth';
import config from '../firebase-applet-config.json';
import { 
  Student, 
  Teacher, 
  ScheduleItem, 
  ActivityReport, 
  StudentAchievementRecord, 
  SchoolBranding,
  CoCuMasterUnits,
  DutyLivingSkillSession
} from './types';

// Inisialisasi Firebase App
const firebaseConfig = {
  apiKey: config.apiKey,
  authDomain: config.authDomain,
  projectId: config.projectId,
  storageBucket: config.storageBucket,
  messagingSenderId: config.messagingSenderId,
  appId: config.appId
};

const app = initializeApp(firebaseConfig);

// Inisialisasi Firestore dengan database ID khusus projek
export const db = getFirestore(app, (config as any).firestoreDatabaseId || '(default)');
export const auth = getAuth(app);

// ==========================================
// ERROR HANDLING (Mengikut Spesifikasi Skill)
// ==========================================
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): Error {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  const structuredError = new Error(JSON.stringify(errInfo));
  console.warn('Firestore Operation Info:', JSON.stringify(errInfo));
  return structuredError;
}

// Log masuk tanpa nama (Anonymous) untuk membolehkan akses komuniti guru dengan selamat
export async function ensureAnonymousAuth() {
  try {
    if (!auth.currentUser) {
      await signInAnonymously(auth);
    }
  } catch (error) {
    console.warn('Firebase anonymous auth notice:', error);
  }
}

// Uji sambungan ke Firestore (mengikut garis panduan Google Cloud / Firebase)
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firestore is currently offline, using local fallback.');
      return false;
    }
    // Jika dokumen tidak wujud (Not found) atau sambungan berjaya, teruskan
    return true;
  }
}

// ==========================================
// REAL-TIME SYNC LISTENERS (onSnapshot)
// ==========================================

export function subscribeToStudents(
  onUpdate: (students: Student[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'students';
  const colRef = collection(db, path);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: Student[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as Student);
      });
      onUpdate(list);
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

export function subscribeToTeachers(
  onUpdate: (teachers: Teacher[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'teachers';
  const colRef = collection(db, path);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: Teacher[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as Teacher);
      });
      onUpdate(list);
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

export function subscribeToSchedules(
  onUpdate: (schedules: ScheduleItem[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'schedules';
  const colRef = collection(db, path);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: ScheduleItem[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as ScheduleItem);
      });
      onUpdate(list);
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

export function subscribeToReports(
  onUpdate: (reports: ActivityReport[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'reports';
  const colRef = collection(db, path);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: ActivityReport[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as ActivityReport);
      });
      onUpdate(list);
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

export function subscribeToAchievements(
  onUpdate: (achievements: StudentAchievementRecord[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'achievements';
  const colRef = collection(db, path);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: StudentAchievementRecord[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as StudentAchievementRecord);
      });
      onUpdate(list);
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

export function subscribeToBranding(
  onUpdate: (branding: SchoolBranding) => void,
  onError?: (err: Error) => void
) {
  const path = 'config/branding';
  const docRef = doc(db, 'config', 'branding');
  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        onUpdate(snapshot.data() as SchoolBranding);
      }
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

export function subscribeToMasterUnits(
  onUpdate: (units: CoCuMasterUnits) => void,
  onError?: (err: Error) => void
) {
  const path = 'config/masterUnits';
  const docRef = doc(db, 'config', 'masterUnits');
  return onSnapshot(
    docRef,
    (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data && Array.isArray(data.uniforms) && Array.isArray(data.sports) && Array.isArray(data.clubs)) {
          onUpdate({
            uniforms: data.uniforms,
            sports: data.sports,
            clubs: data.clubs
          });
        }
      }
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

export function subscribeToDutyLivingSkills(
  onUpdate: (sessions: DutyLivingSkillSession[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'duty_living_skills';
  const colRef = collection(db, path);
  return onSnapshot(
    colRef,
    (snapshot) => {
      const list: DutyLivingSkillSession[] = [];
      snapshot.forEach((d) => {
        list.push(d.data() as DutyLivingSkillSession);
      });
      onUpdate(list);
    },
    (err) => {
      const structuredErr = handleFirestoreError(err, OperationType.GET, path);
      if (onError) onError(structuredErr);
    }
  );
}

// ==========================================
// MUTATION OPERATIONS (CREATE / UPDATE / DELETE)
// ==========================================

export async function syncStudentToCloud(student: Student): Promise<void> {
  const path = `students/${student.id}`;
  try {
    const docRef = doc(db, 'students', student.id);
    await setDoc(docRef, {
      ...student,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncBatchStudentsToCloud(studentsList: Student[]): Promise<void> {
  const path = 'students';
  try {
    const batch = writeBatch(db);
    studentsList.forEach((s) => {
      const docRef = doc(db, 'students', s.id);
      batch.set(docRef, {
        ...s,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    });
    await batch.commit();
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteStudentFromCloud(studentId: string): Promise<void> {
  const path = `students/${studentId}`;
  try {
    const docRef = doc(db, 'students', studentId);
    await deleteDoc(docRef);
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncTeacherToCloud(teacher: Teacher): Promise<void> {
  const path = `teachers/${teacher.id}`;
  try {
    const docRef = doc(db, 'teachers', teacher.id);
    await setDoc(docRef, {
      ...teacher,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncBatchTeachersToCloud(teachersList: Teacher[]): Promise<void> {
  const path = 'teachers';
  try {
    const batch = writeBatch(db);
    teachersList.forEach((t) => {
      const docRef = doc(db, 'teachers', t.id);
      batch.set(docRef, {
        ...t,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    });
    await batch.commit();
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteTeacherFromCloud(teacherId: string): Promise<void> {
  const path = `teachers/${teacherId}`;
  try {
    const docRef = doc(db, 'teachers', teacherId);
    await deleteDoc(docRef);
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncScheduleToCloud(schedule: ScheduleItem): Promise<void> {
  const path = `schedules/${schedule.id}`;
  try {
    const docRef = doc(db, 'schedules', schedule.id);
    await setDoc(docRef, {
      ...schedule,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncBatchSchedulesToCloud(schedulesList: ScheduleItem[]): Promise<void> {
  const path = 'schedules';
  try {
    const batch = writeBatch(db);
    schedulesList.forEach((sc) => {
      const docRef = doc(db, 'schedules', sc.id);
      batch.set(docRef, {
        ...sc,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    });
    await batch.commit();
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteScheduleFromCloud(scheduleId: string): Promise<void> {
  const path = `schedules/${scheduleId}`;
  try {
    const docRef = doc(db, 'schedules', scheduleId);
    await deleteDoc(docRef);
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncReportToCloud(report: ActivityReport): Promise<void> {
  const path = `reports/${report.id}`;
  try {
    const docRef = doc(db, 'reports', report.id);
    await setDoc(docRef, {
      ...report,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncAchievementToCloud(achievement: StudentAchievementRecord): Promise<void> {
  const path = `achievements/${achievement.id}`;
  try {
    const docRef = doc(db, 'achievements', achievement.id);
    await setDoc(docRef, {
      ...achievement,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteAchievementFromCloud(achievementId: string): Promise<void> {
  const path = `achievements/${achievementId}`;
  try {
    const docRef = doc(db, 'achievements', achievementId);
    await deleteDoc(docRef);
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncBrandingToCloud(branding: SchoolBranding): Promise<void> {
  const path = 'config/branding';
  try {
    const docRef = doc(db, 'config', 'branding');
    await setDoc(docRef, {
      ...branding,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncMasterUnitsToCloud(units: CoCuMasterUnits): Promise<void> {
  const path = 'config/masterUnits';
  try {
    const docRef = doc(db, 'config', 'masterUnits');
    await setDoc(docRef, {
      ...units,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncDutyLivingSkillToCloud(session: DutyLivingSkillSession): Promise<void> {
  const path = `duty_living_skills/${session.id}`;
  try {
    const docRef = doc(db, 'duty_living_skills', session.id);
    await setDoc(docRef, {
      ...session,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function syncBatchDutyLivingSkillsToCloud(sessionsList: DutyLivingSkillSession[]): Promise<void> {
  const path = 'duty_living_skills';
  try {
    const batch = writeBatch(db);
    sessionsList.forEach((s) => {
      const docRef = doc(db, 'duty_living_skills', s.id);
      batch.set(docRef, {
        ...s,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    });
    await batch.commit();
  } catch (err) {
    throw handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteDutyLivingSkillFromCloud(sessionId: string): Promise<void> {
  const path = `duty_living_skills/${sessionId}`;
  try {
    const docRef = doc(db, 'duty_living_skills', sessionId);
    await deleteDoc(docRef);
  } catch (err) {
    throw handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Semak sama ada Cloud Firestore sudah mempunyai data atau masih kosong
export async function isCloudDatabaseEmpty(): Promise<boolean> {
  try {
    const studentsSnap = await getDocs(collection(db, 'students'));
    return studentsSnap.empty;
  } catch {
    return true;
  }
}
