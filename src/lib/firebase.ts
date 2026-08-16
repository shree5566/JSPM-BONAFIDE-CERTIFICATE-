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
import { Certificate, SchoolSettings, Student, User, SerialSuggestionInfo } from '../types';
import { DEFAULT_SCHOOL_SETTINGS, INITIAL_STUDENTS } from './initialData';
import { DEFAULT_LOGO_DATA_URL } from './defaultLogo';
import { compressAndResizeImage } from './imageUtils';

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

// Firestore Data Service
export const firebaseDbService = {
  // Get School Settings
  async getSettings(): Promise<SchoolSettings> {
    const docPath = 'school_settings/default';
    try {
      const docRef = doc(db, 'school_settings', 'default');
      const snapshot = await getDoc(docRef);
      if (snapshot.exists()) {
        const data = snapshot.data() as SchoolSettings;
        if (!data.logo_url || data.logo_url.includes('unsplash.com')) {
          data.logo_url = DEFAULT_LOGO_DATA_URL;
        }
        localStorage.setItem('jijamata_school_settings_cache', JSON.stringify(data));
        return data;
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
          if (!parsed.logo_url || parsed.logo_url.includes('unsplash.com')) {
            parsed.logo_url = DEFAULT_LOGO_DATA_URL;
          }
          return parsed;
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
      ...settings,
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

  // Get All Students
  async getStudents(): Promise<Student[]> {
    const path = 'students';
    try {
      const q = query(collection(db, 'students'), orderBy('created_at', 'desc'));
      const querySnapshot = await getDocs(q);
      if (querySnapshot.empty) {
        return [];
      }
      return querySnapshot.docs.map((docSnap) => docSnap.data() as Student);
    } catch (error) {
      console.warn('Firestore getStudents error:', error);
      return [];
    }
  },

  // Create Student
  async createStudent(studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>): Promise<Student> {
    const existing = await this.getStudents();
    const duplicate = existing.find(
      (s) => s.gr_number.trim().toLowerCase() === studentData.gr_number.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`A student with GR Number "${studentData.gr_number}" already exists!`);
    }

    const studentId = 'std-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const newStudent: Student = {
      ...studentData,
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

  // Update Student
  async updateStudent(id: string, studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>): Promise<Student> {
    const existing = await this.getStudents();
    const duplicate = existing.find(
      (s) => s.id !== id && s.gr_number.trim().toLowerCase() === studentData.gr_number.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`A student with GR Number "${studentData.gr_number}" already exists!`);
    }

    const current = existing.find((s) => s.id === id);
    const updatedStudent: Student = {
      ...studentData,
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

  // Get All Certificates
  async getCertificates(): Promise<Certificate[]> {
    try {
      const q = query(collection(db, 'certificates'), orderBy('created_at', 'desc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map((docSnap) => docSnap.data() as Certificate);
    } catch (error) {
      console.warn('Firestore getCertificates error, returning local cache if any:', error);
      const cached = localStorage.getItem('school_bonafide_certificates_cache');
      if (cached) {
        try {
          return JSON.parse(cached) as Certificate[];
        } catch {
          return [];
        }
      }
      return [];
    }
  },

  // Get comprehensive serial number suggestion information for an academic year
  async getSerialSuggestionInfo(academicYear: string, prefix = 'BON'): Promise<SerialSuggestionInfo> {
    const cleanPrefix = (prefix || 'BON').trim().toUpperCase();
    try {
      const safeYearId = 'yr_' + academicYear.replace(/[^a-zA-Z0-9]/g, '_');
      const counterRef = doc(db, 'academic_year_counters', safeYearId);
      const counterSnap = await getDoc(counterRef);
      
      let counterLastNumber = 0;
      if (counterSnap.exists()) {
        counterLastNumber = (counterSnap.data()?.last_number as number) || 0;
      }

      // Fetch existing certificates for this academic year
      const allCerts = await this.getCertificates();
      const yearCerts = allCerts.filter((c) => c.academic_year === academicYear);
      
      // Sort year certificates by sequence_number or created_at
      const activeYearCerts = yearCerts.filter((c) => c.status !== 'Cancelled');
      const maxCertSeq = yearCerts.reduce((max, c) => Math.max(max, c.sequence_number || 0), 0);
      
      const lastIssuedSerial = Math.max(counterLastNumber, maxCertSeq);
      const nextSerial = lastIssuedSerial + 1;
      const formattedCertNumber = `${cleanPrefix}/${academicYear}/${String(nextSerial).padStart(3, '0')}`;

      // Build map of used serials and find gaps
      const serialToCertMap: Record<number, { certNumber: string; studentName: string; date: string; status: any }> = {};
      const usedSerials: number[] = [];

      yearCerts.forEach((c) => {
        if (c.sequence_number) {
          usedSerials.push(c.sequence_number);
          serialToCertMap[c.sequence_number] = {
            certNumber: c.certificate_number,
            studentName: c.student_name_snapshot || 'Student',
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

      // Find the most recently issued certificate details
      let lastIssuedCertNumber: string | null = null;
      let lastIssuedStudentName: string | null = null;
      let lastIssuedDate: string | null = null;

      if (yearCerts.length > 0) {
        const sortedByDate = [...yearCerts].sort((a, b) => (b.sequence_number || 0) - (a.sequence_number || 0));
        const latest = sortedByDate[0];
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
        formattedCertNumber: `${cleanPrefix}/${academicYear}/001`,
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

  // Preview next certificate number for an academic year (without committing)
  async getNextCertificateNumberPreview(academicYear: string, prefix = 'BON'): Promise<string> {
    try {
      const suggestion = await this.getSerialSuggestionInfo(academicYear, prefix);
      return suggestion.formattedCertNumber;
    } catch (err) {
      console.warn('Error fetching certificate number preview:', err);
      return `${prefix || 'BON'}/${academicYear}/001`;
    }
  },

  // Create Certificate with atomic sequential counter or custom validated serial number per academic year
  async createCertificate(
    student: Student,
    certificateDate: string,
    academicYear: string,
    createdBy: string,
    prefix = 'BON',
    customSequenceNumber?: number | null
  ): Promise<Certificate> {
    const safeYearId = 'yr_' + academicYear.replace(/[^a-zA-Z0-9]/g, '_');
    const counterRef = doc(db, 'academic_year_counters', safeYearId);
    const certId = 'cert_' + Date.now() + '_' + Math.floor(Math.random() * 10000);
    const certRef = doc(db, 'certificates', certId);
    const cleanPrefix = (prefix || 'BON').trim().toUpperCase();

    try {
      const createdCertificate = await runTransaction(db, async (transaction) => {
        const counterSnap = await transaction.get(counterRef);
        let currentSeq = 0;

        if (counterSnap.exists()) {
          const data = counterSnap.data();
          currentSeq = typeof data?.last_number === 'number' ? data.last_number : 0;
        }

        // Determine sequence number: use custom specified or atomic increment
        const nextSeq = (typeof customSequenceNumber === 'number' && customSequenceNumber > 0)
          ? customSequenceNumber
          : currentSeq + 1;

        const formattedSeq = String(nextSeq).padStart(3, '0');
        const certNumber = `${cleanPrefix}/${academicYear}/${formattedSeq}`;

        const certRecord: Certificate = {
          id: certId,
          certificate_number: certNumber,
          sequence_number: nextSeq,
          student_id: student.id,
          student_name_snapshot: student.student_name || '',
          parent_name_snapshot: student.parent_name || '',
          religion_snapshot: student.religion || '',
          caste_snapshot: student.caste || '',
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

  // ----------------------------------------------------
  // User Management & RBAC Services (Admin Only)
  // ----------------------------------------------------
  async getUsers(): Promise<User[]> {
    const defaultUsers: User[] = [
      {
        id: 'admin_bootstrap',
        email: 'admin@jijamata.edu.in',
        username: 'admin',
        password: 'Admin123',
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
        name: 'School Staff Member',
        role: 'staff',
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

  async createUser(userData: { email: string; username?: string; password?: string; name: string; role: 'admin' | 'staff' }): Promise<User> {
    const cleanEmail = userData.email.toLowerCase().trim();
    const cleanUsername = (userData.username || cleanEmail.split('@')[0]).toLowerCase().trim();
    const userId = 'usr_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const docPath = `users/${userId}`;

    const newUser: User = {
      id: userId,
      email: cleanEmail,
      username: cleanUsername,
      password: userData.password?.trim() || (userData.role === 'admin' ? 'Admin123' : 'Staff123'),
      name: userData.name.trim(),
      role: userData.role,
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

  // ----------------------------------------------------
  // Wipe All Test Data & Reset Starting Academic Year
  // ----------------------------------------------------
  async wipeAllData(startingAcademicYear: string = '2026-27'): Promise<{ deletedStudents: number; deletedCertificates: number }> {
    let deletedStudents = 0;
    let deletedCertificates = 0;

    // 1. Delete all student documents
    try {
      const stdSnap = await getDocs(collection(db, 'students'));
      for (const docSnap of stdSnap.docs) {
        await deleteDoc(docSnap.ref);
        deletedStudents++;
      }
    } catch (e) {
      console.warn('Error deleting students collection:', e);
    }

    // 2. Delete all certificate documents
    try {
      const certSnap = await getDocs(collection(db, 'certificates'));
      for (const docSnap of certSnap.docs) {
        await deleteDoc(docSnap.ref);
        deletedCertificates++;
      }
    } catch (e) {
      console.warn('Error deleting certificates collection:', e);
    }

    // 3. Reset all academic year sequence counters
    try {
      const counterSnap = await getDocs(collection(db, 'academic_year_counters'));
      for (const docSnap of counterSnap.docs) {
        await deleteDoc(docSnap.ref);
      }
      // Initialize counter for the designated starting academic year at 0
      const safeYearId = 'yr_' + startingAcademicYear.replace(/[^a-zA-Z0-9]/g, '_');
      await setDoc(doc(db, 'academic_year_counters', safeYearId), {
        academic_year: startingAcademicYear,
        last_number: 0,
        updated_at: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Error resetting sequence counters:', e);
    }

    // 4. Update school settings academic year to startingAcademicYear
    try {
      const settingsRef = doc(db, 'school_settings', 'default');
      const settingsSnap = await getDoc(settingsRef);
      if (settingsSnap.exists()) {
        await updateDoc(settingsRef, {
          academic_year: startingAcademicYear,
          updated_at: new Date().toISOString(),
        });
      } else {
        await setDoc(settingsRef, {
          ...DEFAULT_SCHOOL_SETTINGS,
          academic_year: startingAcademicYear,
          updated_at: new Date().toISOString(),
        });
      }
    } catch (e) {
      console.warn('Error updating academic year in school settings:', e);
    }

    // 5. Clear all local browser caches
    try {
      localStorage.removeItem('school_bonafide_certificates_cache');
      localStorage.removeItem('jijamata_school_settings_cache');
    } catch (e) {
      console.warn('Error clearing local cache:', e);
    }

    return { deletedStudents, deletedCertificates };
  },
};
