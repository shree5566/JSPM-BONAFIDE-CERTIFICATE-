import React, { useState, useEffect, useCallback } from 'react';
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
import { StudentViewModal } from './components/StudentViewModal';
import { CertificateViewModal } from './components/CertificateViewModal';
import { Certificate, SchoolSettings, Student } from './types';
import { firebaseDbService } from './lib/firebase';
import { DEFAULT_SCHOOL_SETTINGS } from './lib/initialData';

function MainLayout() {
  const { user, loading: authLoading } = useAuth();

  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [students, setStudents] = useState<Student[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [settings, setSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [dataLoading, setDataLoading] = useState(true);

  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [studentToView, setStudentToView] = useState<Student | null>(null);
  const [certificateToView, setCertificateToView] = useState<Certificate | null>(null);
  const [preSelectedStudentId, setPreSelectedStudentId] = useState<string | null>(null);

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

  // Student handlers
  const handleSaveStudent = async (studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>) => {
    if (studentToEdit) {
      const updated = await firebaseDbService.updateStudent(studentToEdit.id, studentData);
      setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    } else {
      const created = await firebaseDbService.createStudent(studentData);
      setStudents((prev) => [created, ...prev]);
    }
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
    return <LoginPage schoolName={settings.school_name} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-900 antialiased">
      {/* Top Header */}
      <Header
        settings={settings}
        mobileMenuOpen={mobileMenuOpen}
        setMobileMenuOpen={setMobileMenuOpen}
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
                  students={students}
                  certificates={certificates}
                  settings={settings}
                  setCurrentTab={setCurrentTab}
                  onOpenAddModal={handleOpenAdd}
                  onViewStudent={handleOpenView}
                  onViewCertificate={(cert) => setCertificateToView(cert)}
                />
              )}

              {currentTab === 'students' && (
                <StudentsList
                  students={students}
                  onOpenAddModal={handleOpenAdd}
                  onEditStudent={handleOpenEdit}
                  onViewStudent={handleOpenView}
                  onDeleteStudent={handleDeleteStudent}
                  onGenerateBonafide={handleGenerateBonafideFromStudent}
                />
              )}

              {currentTab === 'generate' && (
                <GenerateBonafidePage
                  students={students}
                  settings={settings}
                  preSelectedStudentId={preSelectedStudentId}
                  onNavigateToHistory={() => setCurrentTab('history')}
                  onNavigateToStudents={() => setCurrentTab('students')}
                  onCertificateGenerated={handleCertificateGenerated}
                />
              )}

              {currentTab === 'history' && (
                <CertificateHistoryPage
                  certificates={certificates}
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
