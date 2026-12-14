import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  updateProfile,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  getDocs,
  getDocFromServer,
  query,
  orderBy,
  runTransaction,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Certificate, SchoolSettings, Student, User, SerialSuggestionInfo, Department } from '../types';
import { DEFAULT_SCHOOL_SETTINGS, INITIAL_STUDENTS } from './initialData';
import { PRELOADED_DEPARTMENTS, MASTER_ADMIN_PIN } from '../constants/departments';
import { DEFAULT_LOGO_DATA_URL } from './defaultLogo';
import { compressAndResizeImage } from './imageUtils';
import { normalizeCaste } from './religionUtils';

// Initialize Firebase App
export const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  {
    experimentalAutoDetectLongPolling: true,
  },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Error Handling helper as required by Firebase skill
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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test Connection on load
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

// Helper to normalize and merge departments safely
function normalizeSettings(data: Partial<SchoolSettings>): SchoolSettings {
  const existingDepts = Array.isArray(data.departments) && data.departments.length > 0
    ? data.departments
    : PRELOADED_DEPARTMENTS;

  // Ensure default departments are present if missing
  const deptsMap = new Map<string, Department>();
  PRELOADED_DEPARTMENTS.forEach((d) => deptsMap.set(d.id, d));
  existingDepts.forEach((d) => deptsMap.set(d.id, { ...deptsMap.get(d.id), ...d }));
  const mergedDepartments = Array.from(deptsMap.values());

  const mergedCustomizer = {
    ...DEFAULT_SCHOOL_SETTINGS.certificate_settings,
    ...(data.certificate_settings || data.customizer || {}),
  };

  return {
    ...DEFAULT_SCHOOL_SETTINGS,
    ...data,
    id: 'default',
    master_pin: data.master_pin || MASTER_ADMIN_PIN,
    departments: mergedDepartments,
    certificate_settings: mergedCustomizer,
    customizer: mergedCustomizer,
  };
}

// Firestore Data Service
export const firebaseDbService = {
  // Get School Settings with automatic migration
  async getSettings(): Promise<SchoolSettings> {
    const docPath = 'school_settings/default';
    try {
      const docRef = doc(db, 'school_settings', 'default');
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const rawData = snapshot.data() as SchoolSettings;
        const normalized = normalizeSettings(rawData);
        if (!normalized.logo_url || normalized.logo_url.includes('unsplash.com')) {
          normalized.logo_url = DEFAULT_LOGO_DATA_URL;
        }
        localStorage.setItem('jijamata_school_settings_cache', JSON.stringify(normalized));
        return normalized;
      } else {
        // Initialize default settings in Firestore
        const initial = { ...DEFAULT_SCHOOL_SETTINGS, id: 'default' };
        if (auth.currentUser) {
          try {
            await setDoc(docRef, initial);
          } catch (initErr) {
            console.warn('Initial settings save skipped:', initErr);
          }
        }
        return initial;
      }
    } catch (error) {
      console.warn('Firestore getSettings error, checking local cache:', error);
      const cached = localStorage.getItem('jijamata_school_settings_cache');
      if (cached) {
        try {
          const parsed = JSON.parse(cached) as SchoolSettings;
          const normalized = normalizeSettings(parsed);
          if (!normalized.logo_url || normalized.logo_url.includes('unsplash.com')) {
            normalized.logo_url = DEFAULT_LOGO_DATA_URL;
          }
          return normalized;
        } catch {
          // ignore
        }
      }
      return DEFAULT_SCHOOL_SETTINGS;
    }
  },

  // Save School Settings
  async saveSettings(settings: SchoolSettings): Promise<SchoolSettings> {
    let logo = settings.logo_url;
    let sig = settings.signature_url;

    // Safety guard: Compress large data URLs so document stays well within 1MB Firestore limit
    if (logo && logo.startsWith('data:image') && logo.length > 200000) {
      try {
        logo = await compressAndResizeImage(logo, 400, 400, 0.85);
      } catch (err) {
        console.warn('Logo compression fallback:', err);
      }
    }

    if (sig && sig.startsWith('data:image') && sig.length > 150000) {
      try {
        sig = await compressAndResizeImage(sig, 500, 200, 0.85);
      } catch (err) {
        console.warn('Signature compression fallback:', err);
      }
    }

    const updated: SchoolSettings = {
      ...normalizeSettings(settings),
      logo_url: logo,
      signature_url: sig,
      id: 'default',
      updated_at: new Date().toISOString(),
    };

    // Always cache locally so settings are immediately available
    localStorage.setItem('jijamata_school_settings_cache', JSON.stringify(updated));

    const docPath = 'school_settings/default';
    try {
      if (!auth.currentUser) {
        try {
          await signInAnonymously(auth);
        } catch (anonErr) {
          console.warn('Silent auth before saveSettings:', anonErr);
        }
      }
      const docRef = doc(db, 'school_settings', 'default');
      await setDoc(docRef, updated, { merge: true });
      return updated;
    } catch (error) {
      console.error('saveSettings Firestore error (saved to cache):', error);
      handleFirestoreError(error, OperationType.WRITE, docPath);
      return updated;
    }
  },

  // Get All Students (with non-destructive departmentId migration)
  async getStudents(): Promise<Student[]> {
    // Immediate localStorage migration for any legacy student caches
    try {
      const studentStorageKeys = ['school_students_cache', 'students', 'jijamata_students_cache'];
      for (const key of studentStorageKeys) {
        const stored = localStorage.getItem(key);
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
              let changed = false;
              const migrated = parsed.map((s: Student) => {
                if (!s.departmentId) {
                  changed = true;
                  return { ...s, departmentId: 'sec_jr' };
                }
                return s;
              });
              if (changed) {
                localStorage.setItem(key, JSON.stringify(migrated));
              }
            }
          } catch {
            // ignore
          }
        }
      }
    } catch {
      // ignore
    }

    try {
      const q = query(collection(db, 'students'), orderBy('created_at', 'desc'));
      const querySnapshot = await getDocs(q);
      let list: Student[] = [];
      if (!querySnapshot.empty) {
        list = querySnapshot.docs.map((docSnap) => {
          const student = docSnap.data() as Student;
          // Non-destructive migration guard: default to 'sec_jr' if departmentId is missing
          if (!student.departmentId) {
            student.departmentId = 'sec_jr';
          }
          return student;
        });
      }

      // Update local storage backup cache
      try {
        localStorage.setItem('school_students_cache', JSON.stringify(list));
      } catch {
        // ignore
      }

      return list;
    } catch (error) {
      console.warn('Firestore getStudents error, checking local cache:', error);
      const cached = localStorage.getItem('school_students_cache') || localStorage.getItem('students');
      if (cached) {
        try {
          const list = JSON.parse(cached) as Student[];
          return list.map((s) => ({
            ...s,
            departmentId: s.departmentId || 'sec_jr',
          }));
        } catch {
          return [];
        }
      }
      return [];
    }
  },

  // Create Student
  async createStudent(studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>): Promise<Student> {
    const existing = await this.getStudents();
    const targetDept = studentData.departmentId || 'sec_jr';
    
    // Duplicate check scoped to department or system
    const duplicate = existing.find(
      (s) =>
        s.gr_number.trim().toLowerCase() === studentData.gr_number.trim().toLowerCase() &&
        (s.departmentId || 'sec_jr') === targetDept
    );
    if (duplicate) {
      throw new Error(`A student with GR Number "${studentData.gr_number}" already exists in this department!`);
    }

    const studentId = 'std-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const newStudent: Student = {
      ...studentData,
      caste: normalizeCaste(studentData.caste),
      departmentId: targetDept,
      id: studentId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const docPath = `students/${studentId}`;
    try {
      const docRef = doc(db, 'students', studentId);
      await setDoc(docRef, newStudent);
      return newStudent;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
      return newStudent;
    }
  },

  // Batch Create Students for CSV/Excel Bulk Import
  async createStudentsBatch(
    studentsData: Array<Omit<Student, 'id' | 'created_at' | 'updated_at'>>
  ): Promise<{ inserted: Student[]; duplicates: string[] }> {
    const existing = await this.getStudents();
    const existingGrSet = new Set(
      existing.map((s) => `${s.departmentId || 'sec_jr'}::${s.gr_number.trim().toLowerCase()}`)
    );

    const inserted: Student[] = [];
    const duplicates: string[] = [];

    for (const data of studentsData) {
      const targetDept = data.departmentId || 'sec_jr';
      const key = `${targetDept}::${data.gr_number.trim().toLowerCase()}`;

      if (existingGrSet.has(key)) {
        duplicates.push(data.gr_number);
        continue;
      }

      existingGrSet.add(key);
      const studentId = 'std-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
      const studentRecord: Student = {
        ...data,
        caste: normalizeCaste(data.caste),
        departmentId: targetDept,
        id: studentId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      try {
        const docRef = doc(db, 'students', studentId);
        await setDoc(docRef, studentRecord);
        inserted.push(studentRecord);
      } catch (err) {
        console.error('Batch student write error for GR:', data.gr_number, err);
      }
    }

    return { inserted, duplicates };
  },

  // Update Student
  async updateStudent(id: string, studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>): Promise<Student> {
    const existing = await this.getStudents();
    const targetDept = studentData.departmentId || 'sec_jr';

    const duplicate = existing.find(
      (s) =>
        s.id !== id &&
        s.gr_number.trim().toLowerCase() === studentData.gr_number.trim().toLowerCase() &&
        (s.departmentId || 'sec_jr') === targetDept
    );
    if (duplicate) {
      throw new Error(`A student with GR Number "${studentData.gr_number}" already exists in this department!`);
    }

    const current = existing.find((s) => s.id === id);
    const updatedStudent: Student = {
      ...studentData,
      caste: normalizeCaste(studentData.caste),
      departmentId: targetDept,
      id,
      created_at: current?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const docPath = `students/${id}`;
    try {
      const docRef = doc(db, 'students', id);
      await setDoc(docRef, updatedStudent, { merge: true });
      return updatedStudent;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
      return updatedStudent;
    }
  },

  // Delete Student
  async deleteStudent(id: string): Promise<boolean> {
    const docPath = `students/${id}`;
    try {
      const docRef = doc(db, 'students', id);
      await deleteDoc(docRef);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
      return false;
    }
  },

  // Get All Certificates (with non-destructive departmentId migration)
  async getCertificates(): Promise<Certificate[]> {
    try {
      const q = query(collection(db, 'certificates'), orderBy('created_at', 'desc'));
      const querySnapshot = await getDocs(q);
      const list = querySnapshot.docs.map((docSnap) => {
        const cert = docSnap.data() as Certificate;
        // Non-destructive migration guard: default to 'sec_jr' if departmentId is missing
        if (!cert.departmentId) {
          cert.departmentId = 'sec_jr';
        }
        return cert;
      });

      // Update local storage backup cache
      try {
        localStorage.setItem('school_bonafide_certificates_cache', JSON.stringify(list));
      } catch {
        // ignore
      }

      return list;
    } catch (error) {
      console.warn('Firestore getCertificates error, returning local cache if any:', error);
      const cached = localStorage.getItem('school_bonafide_certificates_cache');
      if (cached) {
        try {
          const list = JSON.parse(cached) as Certificate[];
          return list.map((cert) => ({
            ...cert,
            departmentId: cert.departmentId || 'sec_jr',
          }));
        } catch {
          return [];
        }
      }
      return [];
    }
  },

  // Format certificate serial cleanly without double slashes
  formatCertNumber(prefix: string, academicYear: string, seq: number): string {
    let cleanPrefix = (prefix || 'BON').trim();
    const formattedSeq = String(seq).padStart(3, '0');
    // If prefix contains a year pattern like 2026-27, update it to match current academicYear if different
    if (academicYear && /\d{4}-\d{2}/.test(cleanPrefix)) {
      cleanPrefix = cleanPrefix.replace(/\d{4}-\d{2}/, academicYear);
    }
    if (cleanPrefix.endsWith('/')) {
      // e.g. prefix is "BON/JM/2026-27/" or "BON/JMV/2026-27/"
      return `${cleanPrefix}${formattedSeq}`;
    }
    return `${cleanPrefix}/${academicYear}/${formattedSeq}`;
  },

  // Get comprehensive serial number suggestion information for an academic year & department
  async getSerialSuggestionInfo(
    academicYear: string,
    prefix = 'BON',
    departmentId = 'sec_jr',
    inMemoryCerts?: Certificate[]
  ): Promise<SerialSuggestionInfo> {
    const cleanPrefix = (prefix || 'BON').trim();
    const targetDept = departmentId || 'sec_jr';
    const cleanDept = targetDept.replace(/[^a-zA-Z0-9]/g, '_');
    try {
      const safeYearId = `yr_${academicYear.replace(/[^a-zA-Z0-9]/g, '_')}_dept_${cleanDept}`;
      const counterRef = doc(db, 'academic_year_counters', safeYearId);
      const counterSnap = await getDoc(counterRef);
      
      let counterLastNumber = 0;
      if (counterSnap.exists()) {
        counterLastNumber = (counterSnap.data()?.last_number as number) || 0;
      }

      // Fetch existing certificates for this academic year & department
      const allCerts = inMemoryCerts && inMemoryCerts.length > 0 ? inMemoryCerts : await this.getCertificates();
      const yearCerts = allCerts.filter(
        (c) => {
          const cDept = c.departmentId || (c as any).department_id || 'sec_jr';
          const cYear = c.academic_year || (c as any).academicYear;
          return cYear === academicYear && cDept === targetDept;
        }
      );
      
      // Calculate highest existing numerical sequence for this department & academic year
      const activeYearCerts = yearCerts.filter((c) => c.status !== 'Cancelled');
      const maxCertSeq = yearCerts.reduce((max, c) => Math.max(max, c.sequence_number || (c as any).sequenceNumber || 0), 0);
      
      const lastIssuedSerial = Math.max(counterLastNumber, maxCertSeq);
      const nextSerial = lastIssuedSerial > 0 ? lastIssuedSerial + 1 : 1;
      const formattedCertNumber = this.formatCertNumber(cleanPrefix, academicYear, nextSerial);

      // Build map of used serials and find gaps
      const serialToCertMap: Record<number, { certNumber: string; studentName: string; date: string; status: any }> = {};
      const usedSerials: number[] = [];

      yearCerts.forEach((c) => {
        const seq = c.sequence_number || (c as any).sequenceNumber;
        if (seq && typeof seq === 'number') {
          usedSerials.push(seq);
          serialToCertMap[seq] = {
            certNumber: c.certificate_number,
            studentName: c.student_name_snapshot || (c as any).studentName || 'Student',
            date: c.certificate_date || c.created_at,
            status: c.status,
          };
        }
      });

      // Find any vacant gap numbers up to lastIssuedSerial (e.g. if #2 was cancelled or never issued)
      const availableGaps: number[] = [];
      for (let i = 1; i < lastIssuedSerial; i++) {
        const certInfo = serialToCertMap[i];
        if (!certInfo || certInfo.status === 'Cancelled') {
          availableGaps.push(i);
        }
      }

      // Find the most recently issued certificate details FOR THIS DEPARTMENT ONLY
      let lastIssuedCertNumber: string | null = null;
      let lastIssuedStudentName: string | null = null;
      let lastIssuedDate: string | null = null;

      if (yearCerts.length > 0) {
        // Sort by sequence_number descending, or created_at descending
        const sortedBySeq = [...yearCerts].sort((a, b) => {
          const seqA = a.sequence_number || 0;
          const seqB = b.sequence_number || 0;
          if (seqB !== seqA) return seqB - seqA;
          return new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime();
        });
        const latest = sortedBySeq[0];
        lastIssuedCertNumber = latest.certificate_number;
        lastIssuedStudentName = latest.student_name_snapshot;
        lastIssuedDate = latest.certificate_date;
      }

      return {
        nextSerial,
        formattedCertNumber,
        prefix: cleanPrefix,
        academicYear,
        lastIssuedSerial,
        lastIssuedCertNumber,
        lastIssuedStudentName,
        lastIssuedDate,
        totalIssued: activeYearCerts.length,
        availableGaps,
        usedSerials,
        serialToCertMap,
      };
    } catch (err) {
      console.warn('Error computing serial suggestions:', err);
      return {
        nextSerial: 1,
        formattedCertNumber: this.formatCertNumber(cleanPrefix, academicYear, 1),
        prefix: cleanPrefix,
        academicYear,
        lastIssuedSerial: 0,
        lastIssuedCertNumber: null,
        lastIssuedStudentName: null,
        lastIssuedDate: null,
        totalIssued: 0,
        availableGaps: [],
        usedSerials: [],
        serialToCertMap: {},
      };
    }
  },

  // Preview next certificate number for an academic year & department
  async getNextCertificateNumberPreview(
    academicYear: string,
    prefix = 'BON',
    departmentId = 'sec_jr'
  ): Promise<string> {
    try {
      const suggestion = await this.getSerialSuggestionInfo(academicYear, prefix, departmentId);
      return suggestion.formattedCertNumber;
    } catch (err) {
      console.warn('Error fetching certificate number preview:', err);
      return this.formatCertNumber(prefix, academicYear, 1);
    }
  },

  // Create Certificate with atomic sequential counter per department & academic year
  async createCertificate(
    student: Student,
    certificateDate: string,
    academicYear: string,
    createdBy: string,
    prefix = 'BON',
    customSequenceNumber?: number | null,
    extraDeptInfo?: {
      departmentId?: string;
      department_name?: string;
      department_address?: string;
      designation?: string;
      purpose?: string;
      language?: 'en' | 'mr';
    }
  ): Promise<Certificate> {
    const targetDeptId = extraDeptInfo?.departmentId || student.departmentId || 'sec_jr';
    const cleanDept = targetDeptId.replace(/[^a-zA-Z0-9]/g, '_');
    const safeYearId = `yr_${academicYear.replace(/[^a-zA-Z0-9]/g, '_')}_dept_${cleanDept}`;
    const counterRef = doc(db, 'academic_year_counters', safeYearId);
    const certId = 'cert_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const certRef = doc(db, 'certificates', certId);
    const cleanPrefix = (prefix || 'BON').trim();

    try {
      // Pre-check existing certificates in local cache or firestore to ensure no duplicate serials for active certificates
      const allExisting = await this.getCertificates();
      const existingYearDeptCerts = allExisting.filter(
        (c) =>
          ((c.departmentId || (c as any).department_id || 'sec_jr') === targetDeptId) &&
          ((c.academic_year || (c as any).academicYear) === academicYear) &&
          c.status !== 'Cancelled'
      );
      const usedActiveSeqs = new Set(existingYearDeptCerts.map((c) => c.sequence_number || (c as any).sequenceNumber));

      const createdCertificate = await runTransaction(db, async (transaction) => {
        const counterSnap = await transaction.get(counterRef);
        let currentSeq = 0;

        if (counterSnap.exists()) {
          const data = counterSnap.data();
          currentSeq = typeof data?.last_number === 'number' ? data.last_number : 0;
        }

        // Determine sequence number: use custom specified or atomic increment
        let nextSeq: number;
        if (typeof customSequenceNumber === 'number' && customSequenceNumber > 0) {
          // If custom sequence is already taken by an active certificate in this department & year, auto-bump to next available
          if (usedActiveSeqs.has(customSequenceNumber)) {
            let candidate = Math.max(currentSeq, customSequenceNumber) + 1;
            while (usedActiveSeqs.has(candidate)) {
              candidate++;
            }
            nextSeq = candidate;
          } else {
            nextSeq = customSequenceNumber;
          }
        } else {
          let candidate = currentSeq + 1;
          while (usedActiveSeqs.has(candidate)) {
            candidate++;
          }
          nextSeq = candidate;
        }

        const certNumber = firebaseDbService.formatCertNumber(cleanPrefix, academicYear, nextSeq);

        const certRecord: Certificate = {
          id: certId,
          certificate_number: certNumber,
          sequence_number: nextSeq,
          student_id: student.id,
          departmentId: targetDeptId,
          department_name_snapshot: extraDeptInfo?.department_name || '',
          department_address_snapshot: extraDeptInfo?.department_address || '',
          department_designation_snapshot: extraDeptInfo?.designation || '',
          department_prefix_snapshot: cleanPrefix,
          purpose: extraDeptInfo?.purpose || 'General Official Purpose',
          language: extraDeptInfo?.language || 'en',
          student_name_snapshot: student.student_name || '',
          parent_name_snapshot: student.parent_name || student.father_name || (student as any).fatherName || '',
          father_name_snapshot: student.father_name || student.parent_name || (student as any).fatherName || '',
          religion_snapshot: student.religion || '',
          caste_snapshot: normalizeCaste(student.caste),
          gr_number_snapshot: student.gr_number || '',
          date_of_birth_snapshot: student.date_of_birth || '',
          birth_place_snapshot: student.birth_place || '',
          gender_snapshot: student.gender || 'Male',
          class_snapshot: student.class || '',
          division_snapshot: student.division || '',
          admission_number_snapshot: student.admission_number || '',
          admission_date_snapshot: student.admission_date || '',
          academic_year: academicYear,
          certificate_date: certificateDate,
          created_at: new Date().toISOString(),
          created_by: createdBy || 'School Staff',
          status: 'Issued',
        };

        // Update counter document with highest sequence reached
        const newHighestSeq = Math.max(currentSeq, nextSeq);
        transaction.set(
          counterRef,
          {
            academic_year: academicYear,
            department_id: targetDeptId,
            last_number: newHighestSeq,
            updated_at: new Date().toISOString(),
          },
          { merge: true }
        );

        // Save Certificate document
        transaction.set(certRef, certRecord);

        return certRecord;
      });

      // Update local storage backup cache
      try {
        const existing = await this.getCertificates();
        const updated = [createdCertificate, ...existing.filter((c) => c.id !== createdCertificate.id)];
        localStorage.setItem('school_bonafide_certificates_cache', JSON.stringify(updated));
      } catch {
        // ignore cache write error
      }

      return createdCertificate;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `certificates/${certId}`);
      throw error;
    }
  },

  // Cancel Certificate
  async cancelCertificate(id: string, reason: string, cancelledBy: string): Promise<Certificate> {
    const docPath = `certificates/${id}`;
    try {
      const docRef = doc(db, 'certificates', id);
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        throw new Error('Certificate record not found in database.');
      }
      const current = snap.data() as Certificate;
      const updated: Certificate = {
        ...current,
        status: 'Cancelled',
        cancellation_reason: reason || 'Cancelled by administrator',
        cancelled_at: new Date().toISOString(),
        cancelled_by: cancelledBy || 'School Staff',
      };

      await setDoc(docRef, updated, { merge: true });

      // Update cache
      try {
        const cached = localStorage.getItem('school_bonafide_certificates_cache');
        if (cached) {
          const certs = JSON.parse(cached) as Certificate[];
          const updatedCerts = certs.map((c) => (c.id === id ? updated : c));
          localStorage.setItem('school_bonafide_certificates_cache', JSON.stringify(updatedCerts));
        }
      } catch {
        // ignore
      }

      return updated;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
      throw error;
    }
  },

  // User Management & RBAC Services
  async getUsers(): Promise<User[]> {
    const defaultUsers: User[] = [
      {
        id: 'admin_bootstrap',
        email: 'admin@jijamata.edu.in',
        username: 'admin',
        password: 'Admin123',
        pin: '5577',
        name: 'School Administrator',
        role: 'admin',
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      {
        id: 'staff_bootstrap',
        email: 'staff@jijamata.edu.in',
        username: 'staff',
        password: 'Staff123',
        pin: '5577',
        name: 'School Staff Member',
        role: 'staff',
        departmentId: 'sec_jr',
        departmentName: 'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati',
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ];

    try {
      const q = query(collection(db, 'users'), orderBy('created_at', 'asc'));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        // Seed bootstrap users
        for (const u of defaultUsers) {
          const docRef = doc(db, 'users', u.id);
          await setDoc(docRef, u);
        }
        return defaultUsers;
      }
      return querySnapshot.docs.map((docSnap) => docSnap.data() as User);
    } catch (error) {
      console.warn('Firestore getUsers error (fallback to local list):', error);
      const saved = localStorage.getItem('jijamata_authorized_users');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // ignore
        }
      }
      return defaultUsers;
    }
  },

  async getUser(userId: string): Promise<User | null> {
    try {
      const docRef = doc(db, 'users', userId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        return snap.data() as User;
      }
      return null;
    } catch (error) {
      console.warn(`Firestore getUser(${userId}) error:`, error);
      return null;
    }
  },

  async findUserByLogin(loginInput: string): Promise<User | null> {
    const clean = loginInput.trim().toLowerCase();
    if (!clean) return null;

    try {
      const users = await this.getUsers();
      const match = users.find((u) => {
        const emailMatch = u.email && u.email.toLowerCase().trim() === clean;
        const userMatch = u.username && u.username.toLowerCase().trim() === clean;
        const emailPrefixMatch = u.email && u.email.toLowerCase().split('@')[0] === clean;
        return emailMatch || userMatch || emailPrefixMatch;
      });
      return match || null;
    } catch (err) {
      console.warn('findUserByLogin error:', err);
      return null;
    }
  },

  async syncUserProfile(uid: string, email: string, name?: string): Promise<User> {
    const cleanEmail = email.toLowerCase().trim();
    const isAdminEmail = cleanEmail === 'admin@jijamata.edu.in' || cleanEmail === 'siddhivinayak.saba@gmail.com';
    const docPath = `users/${uid}`;

    try {
      const docRef = doc(db, 'users', uid);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const existing = snap.data() as User;
        return existing;
      }

      // Create new profile record
      const newUser: User = {
        id: uid,
        email: cleanEmail,
        name: name || (isAdminEmail ? 'School Administrator' : 'Staff Member'),
        role: isAdminEmail ? 'admin' : 'staff',
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      await setDoc(docRef, newUser);
      return newUser;
    } catch (error) {
      console.warn('syncUserProfile fallback:', error);
      return {
        id: uid,
        email: cleanEmail,
        name: name || (isAdminEmail ? 'School Administrator' : 'Staff Member'),
        role: isAdminEmail ? 'admin' : 'staff',
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
    }
  },

  async createUser(userData: {
    email: string;
    username?: string;
    password?: string;
    pin?: string;
    name: string;
    role: 'admin' | 'staff';
    departmentId?: string;
    departmentName?: string;
  }): Promise<User> {
    const cleanEmail = userData.email.toLowerCase().trim();
    const cleanUsername = (userData.username || cleanEmail.split('@')[0]).toLowerCase().trim();
    const userId = 'usr_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const docPath = `users/${userId}`;

    const newUser: User = {
      id: userId,
      email: cleanEmail,
      username: cleanUsername,
      password: userData.password?.trim() || (userData.role === 'admin' ? 'Admin123' : 'Staff123'),
      pin: userData.pin?.trim() || '5577',
      name: userData.name.trim(),
      role: userData.role,
      departmentId: userData.departmentId,
      departmentName: userData.departmentName,
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      const docRef = doc(db, 'users', userId);
      await setDoc(docRef, newUser);
      return newUser;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
      return newUser;
    }
  },

  async updateUserPassword(userId: string, password: string): Promise<void> {
    const docPath = `users/${userId}`;
    try {
      const docRef = doc(db, 'users', userId);
      await updateDoc(docRef, {
        password: password.trim(),
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  },

  async updateUserRole(userId: string, role: 'admin' | 'staff'): Promise<void> {
    const docPath = `users/${userId}`;
    try {
      const docRef = doc(db, 'users', userId);
      await updateDoc(docRef, {
        role,
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  },

  async toggleUserStatus(userId: string, status: 'active' | 'deactivated'): Promise<void> {
    const docPath = `users/${userId}`;
    try {
      const docRef = doc(db, 'users', userId);
      await updateDoc(docRef, {
        status,
        updated_at: new Date().toISOString(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  },

  async deleteUser(userId: string): Promise<boolean> {
    const docPath = `users/${userId}`;
    try {
      const docRef = doc(db, 'users', userId);
      await deleteDoc(docRef);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
      return false;
    }
  },

  // Wipe Department Data & Reset Starting Academic Year Counter (strictly preserves other departments, settings & users)
  async wipeDepartmentData(
    departmentId: string,
    startingAcademicYear: string = '2026-27'
  ): Promise<{ deletedStudents: number; deletedCertificates: number }> {
    let deletedStudents = 0;
    let deletedCertificates = 0;
    const cleanDept = (departmentId || 'sec_jr').replace(/[^a-zA-Z0-9]/g, '_');

    // 1. Delete student documents strictly belonging to this department
    try {
      const stdSnap = await getDocs(collection(db, 'students'));
      for (const docSnap of stdSnap.docs) {
        const data = docSnap.data();
        const dept = data.departmentId || (data as any).department_id || 'sec_jr';
        if (dept === departmentId) {
          await deleteDoc(docSnap.ref);
          deletedStudents++;
        }
      }
    } catch (e) {
      console.warn('Error deleting students for department:', departmentId, e);
    }

    // 2. Delete certificate documents strictly belonging to this department
    try {
      const certSnap = await getDocs(collection(db, 'certificates'));
      for (const docSnap of certSnap.docs) {
        const data = docSnap.data();
        const dept = data.departmentId || (data as any).department_id || 'sec_jr';
        if (dept === departmentId) {
          await deleteDoc(docSnap.ref);
          deletedCertificates++;
        }
      }
    } catch (e) {
      console.warn('Error deleting certificates for department:', departmentId, e);
    }

    // 3. Reset academic year sequence counters for this department
    try {
      const counterSnap = await getDocs(collection(db, 'academic_year_counters'));
      for (const docSnap of counterSnap.docs) {
        const data = docSnap.data();
        const isTargetDept =
          docSnap.id.includes(`_dept_${cleanDept}`) ||
          docSnap.id.endsWith(`_${cleanDept}`) ||
          (data && ((data as any).departmentId === departmentId || (data as any).department_id === departmentId)) ||
          (departmentId === 'sec_jr' && !docSnap.id.includes('_dept_')); // Legacy counter belonged to sec_jr

        if (isTargetDept) {
          await deleteDoc(docSnap.ref);
        }
      }
    } catch (e) {
      console.warn('Error resetting sequence counters for department:', departmentId, e);
    }

    // 4. Update local browser cache for certificates
    try {
      const cachedStr = localStorage.getItem('school_bonafide_certificates_cache');
      if (cachedStr) {
        const parsed: Certificate[] = JSON.parse(cachedStr);
        const filtered = parsed.filter(
          (c) => (c.departmentId || (c as any).department_id || 'sec_jr') !== departmentId
        );
        localStorage.setItem('school_bonafide_certificates_cache', JSON.stringify(filtered));
      }
    } catch (e) {
      console.warn('Error updating local certificate cache:', e);
    }

    return { deletedStudents, deletedCertificates };
  },

  // Wipe All Test Data & Reset Starting Academic Year (strictly preserves settings & users)
  async wipeAllData(startingAcademicYear: string = '2026-27'): Promise<{ deletedStudents: number; deletedCertificates: number }> {
    let deletedStudents = 0;
    let deletedCertificates = 0;

    // 1. Delete student documents
    try {
      const stdSnap = await getDocs(collection(db, 'students'));
      for (const docSnap of stdSnap.docs) {
        await deleteDoc(docSnap.ref);
        deletedStudents++;
      }
    } catch (e) {
      console.warn('Error deleting students collection:', e);
    }

    // 2. Delete certificate documents
    try {
      const certSnap = await getDocs(collection(db, 'certificates'));
      for (const docSnap of certSnap.docs) {
        await deleteDoc(docSnap.ref);
        deletedCertificates++;
      }
    } catch (e) {
      console.warn('Error deleting certificates collection:', e);
    }

    // 3. Reset academic year sequence counters
    try {
      const counterSnap = await getDocs(collection(db, 'academic_year_counters'));
      for (const docSnap of counterSnap.docs) {
        await deleteDoc(docSnap.ref);
      }
    } catch (e) {
      console.warn('Error resetting sequence counters:', e);
    }

    // 4. Clear certificate local browser caches
    try {
      localStorage.removeItem('school_bonafide_certificates_cache');
    } catch (e) {
      console.warn('Error clearing local cache:', e);
    }

    return { deletedStudents, deletedCertificates };
  },
};

