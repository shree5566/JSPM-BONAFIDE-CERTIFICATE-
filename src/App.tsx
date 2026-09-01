import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginPage } from './components/LoginPage';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { StudentsList } from './components/StudentsList';
import { SettingsPage } from './components/SettingsPage';
import { GenerateBonafidePage } from './components/GenerateBonafidePage';
import { CertificateHistoryPage } from './components/CertificateHistoryPage';
import { StudentFormModal } from './components/StudentFormModal';
import { BulkStudentImportModal } from './components/BulkStudentImportModal';
import { StudentViewModal } from './components/StudentViewModal';
import { CertificateViewModal } from './components/CertificateViewModal';
import { Certificate, SchoolSettings, Student } from './types';
import { firebaseDbService } from './lib/firebase';
import { DEFAULT_SCHOOL_SETTINGS } from './lib/initialData';
import { PRELOADED_DEPARTMENTS } from './constants/departments';

function MainLayout() {
  const { user, loading: authLoading } = useAuth();

  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [students, setStudents] = useState<Student[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [dataLoading, setDataLoading] = useState(true);

  // Active department selection
  const [activeDepartmentId, setActiveDepartmentId] = useState<string>('sec_jr');

  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [studentToView, setStudentToView] = useState<Student | null>(null);
  const [certificateToView, setCertificateToView] = useState<Certificate | null>(null);
  const [preSelectedStudentId, setPreSelectedStudentId] = useState<string | null>(null);

  // Sync active department with user profile if clerk
  useEffect(() => {
    if (user?.role === 'clerk' && user.departmentId) {
      setActiveDepartmentId(user.departmentId);
    }
  }, [user]);

  // Fetch initial data
  const loadData = useCallback(async () => {
    setDataLoading(true);
    try {
      const [fetchedSettings, fetchedStudents, fetchedCertificates] = await Promise.all([
        firebaseDbService.getSettings(),
        firebaseDbService.getStudents(),
        firebaseDbService.getCertificates(),
      ]);
      setSettings(fetchedSettings);
      setStudents(fetchedStudents);
      setCertificates(fetchedCertificates);
    } catch (err) {
      console.error('Error loading application data from Firebase:', err);
    } finally {
      setDataLoading(false);
    }
  }, []);

  const handleWipeDepartmentData = async (departmentId: string, departmentName: string) => {
    setDataLoading(true);
    try {
      await firebaseDbService.wipeDepartmentData(departmentId, '2026-27');
      // Optimistically update in-memory state
      setStudents((prev) => prev.filter((s) => (s.departmentId || (s as any).department_id || 'sec_jr') !== departmentId));
      setCertificates((prev) => prev.filter((c) => (c.departmentId || (c as any).department_id || 'sec_jr') !== departmentId));
      // Re-fetch all data to verify exact Firestore state
      await loadData();
    } catch (err) {
      console.error(`Wipe department error for ${departmentName}:`, err);
      throw err;
    } finally {
      setDataLoading(false);
    }
  };

  const handleWipeData = async () => {
    setDataLoading(true);
    try {
      await firebaseDbService.wipeAllData('2026-27');
      localStorage.setItem('jijamata_wiped_clean_2026_27', 'true');
      const updatedSettings = await firebaseDbService.getSettings();
      setSettings(updatedSettings);
      setStudents([]);
      setCertificates([]);
    } catch (err) {
      console.error('Wipe data error:', err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  // Department-filtered lists
  const isClerk = user?.role === 'clerk' || (user?.role !== 'admin' && !!user);
  const clerkDept = user?.departmentId || 'sec_jr';
  const effectiveDeptId = isClerk ? clerkDept : (activeDepartmentId || 'sec_jr');

  const depts = settings.departments && settings.departments.length > 0 ? settings.departments : PRELOADED_DEPARTMENTS;
  const currentDept = depts.find((d) => d.id === effectiveDeptId) || depts[0];

  const visibleStudents = useMemo(() => {
    // Only allow viewing all students together if logged in as Admin AND the filter is explicitly set to "[All Departments]" ('all').
    if (user?.role === 'admin' && activeDepartmentId === 'all') {
      return students;
    }
    const targetDeptId = isClerk ? clerkDept : (activeDepartmentId || 'sec_jr');
    return students.filter((s) => (s.departmentId || 'sec_jr') === targetDeptId);
  }, [students, activeDepartmentId, user, isClerk, clerkDept]);

  const visibleCertificates = useMemo(() => {
    // Only allow viewing all certificates together if logged in as Admin AND the filter is explicitly set to "[All Departments]" ('all').
    if (user?.role === 'admin' && activeDepartmentId === 'all') {
      return certificates;
    }
    const targetDeptId = isClerk ? clerkDept : (activeDepartmentId || 'sec_jr');
    return certificates.filter((c) => (c.departmentId || 'sec_jr') === targetDeptId);
  }, [certificates, activeDepartmentId, user, isClerk, clerkDept]);

  // Student handlers
  const handleSaveStudent = async (studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>) => {
    // Hardcode departmentId to prevent misfiling on creation
    const targetDept = isClerk
      ? clerkDept
      : (activeDepartmentId && activeDepartmentId !== 'all' ? activeDepartmentId : (studentData.departmentId || 'sec_jr'));

    const studentWithDept = {
      ...studentData,
      departmentId: targetDept,
    };

    if (studentToEdit) {
      const updated = await firebaseDbService.updateStudent(studentToEdit.id, studentWithDept);
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } else {
      const created = await firebaseDbService.createStudent(studentWithDept);
      setStudents((prev) => [created, ...prev]);
    }
  };

  const handleBulkImportComplete = async () => {
    setIsBulkImportOpen(false);
    await loadData();
  };

  const handleDeleteStudent = async (id: string) => {
    await firebaseDbService.deleteStudent(id);
    setStudents((prev) => prev.filter((s) => s.id !== id));
  };

  const handleOpenAdd = () => {
    setStudentToEdit(null);
    setIsAddEditOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setStudentToEdit(student);
    setIsAddEditOpen(true);
  };

  const handleOpenView = (student: Student) => {
    setStudentToView(student);
  };

  // Certificate handlers
  const handleGenerateBonafideFromStudent = (student: Student) => {
    setPreSelectedStudentId(student.id);
    setCurrentTab('generate');
  };

  const handleCertificateGenerated = (newCert: Certificate) => {
    setCertificates((prev) => [newCert, ...prev]);
    setPreSelectedStudentId(null);
  };

  const handleCancelCertificate = async (id: string, reason: string) => {
    const staffName = user?.name || user?.email || 'School Staff';
    const updated = await firebaseDbService.cancelCertificate(id, reason, staffName);
    setCertificates((prev) => prev.map((c) => (c.id === id ? updated : c)));
    if (certificateToView && certificateToView.id === id) {
      setCertificateToView(updated);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-3 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Verifying staff credentials...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage schoolName={settings.school_name} departments={depts} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 antialiased">
      {/* Top Header */}
      <Header
        settings={settings}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
        activeDepartmentId={effectiveDeptId}
        onDepartmentChange={(deptId) => setActiveDepartmentId(deptId)}
      />

      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Sidebar Navigation */}
        <Sidebar
          currentTab={currentTab}
          setCurrentTab={(tab) => {
            if (tab !== 'generate') {
              setPreSelectedStudentId(null);
            }
            setCurrentTab(tab);
          }}
          mobileOpen={mobileMenuOpen}
          setMobileOpen={setMobileMenuOpen}
          activeDepartment={currentDept}
          activeDepartmentName={currentDept?.name}
        />

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
          {dataLoading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-500">Loading school records...</p>
            </div>
          ) : (
            <>
              {currentTab === 'dashboard' && (
                <Dashboard
                  students={visibleStudents}
                  certificates={visibleCertificates}
                  settings={settings}
                  setCurrentTab={setCurrentTab}
                  onOpenAddModal={handleOpenAdd}
                  onViewStudent={handleOpenView}
                  onViewCertificate={(cert) => setCertificateToView(cert)}
                />
              )}

              {currentTab === 'students' && (
                <StudentsList
                  students={visibleStudents}
                  onOpenAddModal={handleOpenAdd}
                  onOpenImportModal={() => setIsBulkImportOpen(true)}
                  onEditStudent={handleOpenEdit}
                  onViewStudent={handleOpenView}
                  onDeleteStudent={handleDeleteStudent}
                  onGenerateBonafide={handleGenerateBonafideFromStudent}
                  activeDepartmentName={currentDept?.name}
                  activeDepartmentId={effectiveDeptId}
                  isClerkSession={isClerk}
                />
              )}

              {currentTab === 'generate' && (
                <GenerateBonafidePage
                  students={visibleStudents}
                  certificates={certificates}
                  settings={settings}
                  activeDepartmentId={effectiveDeptId}
                  activeDepartment={currentDept}
                  departments={depts}
                  preSelectedStudentId={preSelectedStudentId}
                  onNavigateToHistory={() => setCurrentTab('history')}
                  onNavigateToStudents={() => setCurrentTab('students')}
                  onCertificateGenerated={handleCertificateGenerated}
                />
              )}

              {currentTab === 'history' && (
                <CertificateHistoryPage
                  certificates={visibleCertificates}
                  settings={settings}
                  onViewCertificate={(cert) => setCertificateToView(cert)}
                  onCancelCertificate={handleCancelCertificate}
                  onNavigateToGenerate={() => setCurrentTab('generate')}
                />
              )}

              {currentTab === 'settings' && (
                <SettingsPage
                  settings={settings}
                  onSettingsSaved={(updated) => setSettings(updated)}
                  onDataWiped={handleWipeData}
                  onWipeDepartment={handleWipeDepartmentData}
                  onNavigateToStudents={() => setCurrentTab('students')}
                  onNavigateToGenerate={() => setCurrentTab('generate')}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Student Form Modal (Add / Edit) */}
      <StudentFormModal
        isOpen={isAddEditOpen}
        onClose={() => setIsAddEditOpen(false)}
        onSave={handleSaveStudent}
        studentToEdit={studentToEdit}
        currentAcademicYear={settings.academic_year}
        activeDepartmentId={effectiveDeptId === 'all' ? 'sec_jr' : effectiveDeptId}
        departments={depts}
        isClerkSession={isClerk}
      />

      {/* Bulk CSV Import Modal */}
      <BulkStudentImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        targetDepartment={currentDept}
        onImportComplete={handleBulkImportComplete}
      />

      {/* Student View Details Modal */}
      <StudentViewModal
        student={studentToView}
        onClose={() => setStudentToView(null)}
        onEdit={handleOpenEdit}
        onGenerateBonafide={handleGenerateBonafideFromStudent}
        settings={settings}
      />

      {/* Certificate View Modal */}
      <CertificateViewModal
        certificate={certificateToView}
        settings={settings}
        onClose={() => setCertificateToView(null)}
        onCancelCertificate={handleCancelCertificate}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainLayout />
    </AuthProvider>
  );
}
