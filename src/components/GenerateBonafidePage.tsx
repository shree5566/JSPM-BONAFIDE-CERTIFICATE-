import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Student, SchoolSettings, Certificate, SerialSuggestionInfo, Department } from '../types';
import { ACADEMIC_YEARS } from '../lib/initialData';
import { PRELOADED_DEPARTMENTS } from '../constants/departments';
import { firebaseDbService } from '../lib/firebase';
import { CertificatePreview } from './CertificatePreview';
import { downloadCertificatePdf, triggerCertificatePrint, formatDateDisplay } from '../lib/pdfUtils';
import { formatReligionCaste } from '../lib/religionUtils';
import {
  FileText,
  Search,
  CheckCircle2,
  Calendar,
  User,
  Hash,
  GraduationCap,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Eye,
  AlertTriangle,
  History,
  Users,
  Download,
  Printer,
  ArrowLeft,
  Zap,
  Check,
  Info,
  Layers,
  BookOpen,
  X,
  ShieldAlert,
  Lock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Returns the real local system date as YYYY-MM-DD (timezone-safe).
 */
function getTodayISOString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses YYYY-MM-DD, DD/MM/YYYY, or ISO date strings to UTC midnight epoch ms
 * for timezone-safe day difference calculations.
 */
function parseDateToUtcMs(dateStr?: string): number | null {
  if (!dateStr) return null;
  const clean = String(dateStr).trim();
  if (!clean) return null;

  // YYYY-MM-DD (or ISO prefix)
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    return Date.UTC(y, m - 1, d);
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = clean.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
  if (dmyMatch) {
    const d = parseInt(dmyMatch[1], 10);
    const m = parseInt(dmyMatch[2], 10);
    const y = parseInt(dmyMatch[3], 10);
    return Date.UTC(y, m - 1, d);
  }

  const parsed = new Date(clean);
  if (isNaN(parsed.getTime())) return null;
  return Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate());
}

interface GenerateBonafidePageProps {
  students: Student[];
  certificates?: Certificate[];
  settings: SchoolSettings;
  activeDepartmentId?: string;
  activeDepartment?: Department;
  departments?: Department[];
  preSelectedStudentId?: string | null;
  onNavigateToHistory: () => void;
  onNavigateToStudents: () => void;
  onCertificateGenerated: (certificate: Certificate) => void;
}

export const GenerateBonafidePage: React.FC<GenerateBonafidePageProps> = ({
  students,
  certificates = [],
  settings,
  activeDepartmentId,
  activeDepartment,
  departments,
  preSelectedStudentId,
  onNavigateToHistory,
  onNavigateToStudents,
  onCertificateGenerated,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const todayISOString = getTodayISOString();

  // Search and selected student
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  // Form parameters (Staff locked to today; Admin allowed today or past dates only)
  const [certificateDate, setCertificateDate] = useState<string>(() => getTodayISOString());
  const [academicYear, setAcademicYear] = useState<string>(settings.academic_year || '2026-27');
  const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'mr'>('en');

  // Keep Staff users strictly locked to today's real date
  useEffect(() => {
    if (!isAdmin && certificateDate !== todayISOString) {
      setCertificateDate(todayISOString);
    }
  }, [isAdmin, certificateDate, todayISOString]);

  // Determine active department and prefix
  const currentDeptId = activeDepartmentId || selectedStudent?.departmentId || user?.departmentId || 'sec_jr';
  const currentDept = activeDepartment || 
    departments?.find((d) => d.id === currentDeptId) || 
    settings.departments?.find((d) => d.id === currentDeptId) || 
    PRELOADED_DEPARTMENTS.find((d) => d.id === currentDeptId);
  const currentPrefix = (currentDept?.prefix || settings.certificate_prefix || 'BON').trim();

  // Filter certificates strictly for current department and academic year
  const currentDeptCerts = useMemo(() => {
    const list = certificates || [];
    return list.filter((c) => {
      const certDept = c.departmentId || (c as any).department_id || 'sec_jr';
      const certYear = c.academic_year || (c as any).academicYear;
      return certDept === currentDeptId && certYear === academicYear;
    });
  }, [certificates, currentDeptId, academicYear]);

  // Find highest existing numerical sequence for this department & academic year
  const highestSeq = useMemo(() => {
    return currentDeptCerts.reduce((max, c) => Math.max(max, c.sequence_number || (c as any).sequenceNumber || 0), 0);
  }, [currentDeptCerts]);

  // Serial Number Suggestion State
  const [suggestionInfo, setSuggestionInfo] = useState<SerialSuggestionInfo | null>(null);
  const [selectedSerial, setSelectedSerial] = useState<number | string>('');
  const [isManualSerial, setIsManualSerial] = useState<boolean>(false);
  const [isLoadingSuggestion, setIsLoadingSuggestion] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [flashAlertKey, setFlashAlertKey] = useState<number>(0);
  const errorBannerRef = useRef<HTMLDivElement>(null);

  // Generated Certificate result state
  const [generatedCertificate, setGeneratedCertificate] = useState<Certificate | null>(null);

  // Check if selected student already has an active (non-cancelled) certificate within 7 days of ACTUAL TODAY'S DATE
  const weeklyDuplicateConflict = useMemo(() => {
    if (!selectedStudent) return null;

    const todayMs = parseDateToUtcMs(todayISOString);
    if (todayMs === null) return null;

    const targetDeptId =
      activeDepartmentId && activeDepartmentId !== 'all'
        ? activeDepartmentId
        : selectedStudent.departmentId || user?.departmentId || 'sec_jr';
    const studentGrNormalized = (selectedStudent.gr_number || '').trim().toLowerCase();

    // Filter active (Issued, non-cancelled) certificates for this exact student in the active department
    const studentActiveCerts = (certificates || []).filter((c) => {
      if (c.status === 'Cancelled') return false;
      const certDept = c.departmentId || (c as any).department_id || 'sec_jr';
      if (certDept !== targetDeptId) return false;

      const matchesId = Boolean(c.student_id && c.student_id === selectedStudent.id);
      const certGrNormalized = (c.gr_number_snapshot || '').trim().toLowerCase();
      const matchesGr = Boolean(studentGrNormalized && certGrNormalized && certGrNormalized === studentGrNormalized);

      return matchesId || matchesGr;
    });

    if (studentActiveCerts.length === 0) return null;

    // Sort by certificate_date descending (most recently issued first), then created_at descending
    const sortedCerts = [...studentActiveCerts].sort((a, b) => {
      const aDateMs = parseDateToUtcMs(a.certificate_date) ?? 0;
      const bDateMs = parseDateToUtcMs(b.certificate_date) ?? 0;
      if (bDateMs !== aDateMs) return bDateMs - aDateMs;
      return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    });

    // Compare the student's most recently issued active certificate against actual system today (cannot be bypassed by changing form date)
    const latestCert = sortedCerts[0];
    const prevDateMs = parseDateToUtcMs(latestCert.certificate_date);
    if (prevDateMs !== null) {
      const diffDays = Math.round(Math.abs(todayMs - prevDateMs) / MS_PER_DAY);
      if (diffDays <= 7) {
        const formattedPrevDate = formatDateDisplay(latestCert.certificate_date);
        const studentName = selectedStudent.student_name || latestCert.student_name_snapshot || 'this student';
        return {
          certificate: latestCert,
          diffDays,
          formattedPrevDate,
          message: `Error: A Bonafide Certificate (No. ${latestCert.certificate_number}) was already issued to ${studentName} on ${formattedPrevDate}. Cannot issue more than one certificate within 7 days.`,
        };
      }
    }

    return null;
  }, [selectedStudent, todayISOString, certificates, activeDepartmentId, user?.departmentId]);

  // Load and refresh serial number suggestions strictly for active department
  const fetchSerialSuggestions = useCallback(async (forcedYear?: string) => {
    const yr = forcedYear || academicYear;
    setIsLoadingSuggestion(true);
    try {
      const info = await firebaseDbService.getSerialSuggestionInfo(
        yr,
        currentPrefix,
        currentDeptId,
        certificates
      );
      setSuggestionInfo(info);
      // Auto-set the suggested serial if not in manual mode or if empty
      if (!isManualSerial || !selectedSerial) {
        setSelectedSerial(info.nextSerial || (highestSeq > 0 ? highestSeq + 1 : 1));
      }
    } catch (err) {
      console.error('Error fetching serial suggestions:', err);
    } finally {
      setIsLoadingSuggestion(false);
    }
  }, [academicYear, currentPrefix, currentDeptId, certificates, isManualSerial, selectedSerial, highestSeq]);

  // Handle pre-selected student if passed
  useEffect(() => {
    if (preSelectedStudentId) {
      const match = students.find((s) => s.id === preSelectedStudentId);
      if (match) {
        setSelectedStudent(match);
        if (match.academic_year) {
          setAcademicYear(match.academic_year);
          fetchSerialSuggestions(match.academic_year);
        }
      }
    }
  }, [preSelectedStudentId, students, fetchSerialSuggestions]);

  // Update suggestions whenever academic year or prefix or department changes
  useEffect(() => {
    fetchSerialSuggestions(academicYear);
  }, [academicYear, currentPrefix, currentDeptId, fetchSerialSuggestions, generatedCertificate]);

  // Compute live certificate number preview based on current prefix, academic year, and chosen serial
  const numericSerial = typeof selectedSerial === 'number' ? selectedSerial : parseInt(String(selectedSerial).trim(), 10);
  
  const livePreviewCertNumber = useMemo(() => {
    if (numericSerial && !isNaN(numericSerial) && numericSerial > 0) {
      return firebaseDbService.formatCertNumber(currentPrefix, academicYear, numericSerial);
    }
    const defaultSeq = suggestionInfo?.nextSerial || (highestSeq > 0 ? highestSeq + 1 : 1);
    return firebaseDbService.formatCertNumber(currentPrefix, academicYear, defaultSeq);
  }, [numericSerial, currentPrefix, academicYear, suggestionInfo, highestSeq]);

  // Conflict / Availability Check for chosen serial
  const serialStatus = useMemo(() => {
    if (!numericSerial || isNaN(numericSerial) || numericSerial <= 0) {
      return { status: 'invalid', message: 'Please enter a valid positive serial number.' };
    }

    if (!suggestionInfo) {
      return { status: 'unknown', message: 'Checking serial availability...' };
    }

    const existingCert = suggestionInfo.serialToCertMap[numericSerial];
    if (existingCert) {
      if (existingCert.status === 'Cancelled') {
        return {
          status: 'gap_available',
          message: `Serial #${numericSerial} was previously cancelled and is available to be re-issued.`,
        };
      }
      return {
        status: 'taken',
        message: `Serial #${numericSerial} (${existingCert.certNumber}) is already assigned to ${existingCert.studentName}.`,
        conflictCert: existingCert,
      };
    }

    if (numericSerial === suggestionInfo.nextSerial) {
      return {
        status: 'next_suggested',
        message: `Next sequential serial #${numericSerial} (Recommended)`,
      };
    }

    return {
      status: 'available',
      message: `Serial #${numericSerial} is available.`,
    };
  }, [numericSerial, suggestionInfo]);

  // Filter students for search dropdown / list
  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students.slice(0, 8);
    const query = searchQuery.trim().toLowerCase();
    return students.filter(
      (s) =>
        s.student_name.toLowerCase().includes(query) ||
        s.gr_number.toLowerCase().includes(query) ||
        (s.parent_name && s.parent_name.toLowerCase().includes(query)) ||
        (s.religion && s.religion.toLowerCase().includes(query)) ||
        (s.caste && s.caste.toLowerCase().includes(query)) ||
        (s.birth_place && s.birth_place.toLowerCase().includes(query))
    );
  }, [students, searchQuery]);

  const handleSelectStudent = (student: Student) => {
    setSelectedStudent(student);
    if (student.academic_year && student.academic_year !== academicYear) {
      setAcademicYear(student.academic_year);
      fetchSerialSuggestions(student.academic_year);
    }
    // Speed optimization: Auto-apply suggested next serial when selecting student
    if (suggestionInfo) {
      setSelectedSerial(suggestionInfo.nextSerial);
    }
    setError(null);
  };

  const handleApplySuggestedSerial = (serial: number) => {
    setSelectedSerial(serial);
    setIsManualSerial(false);
    setError(null);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      setError('Please select an enrolled student to generate the certificate.');
      return;
    }
    const liveTodayISO = getTodayISOString();
    const effectiveCertificateDate = isAdmin ? certificateDate : liveTodayISO;

    if (!effectiveCertificateDate) {
      setError('Please select a valid certificate date.');
      return;
    }

    // Strict future-date block (applies to both Staff and Admin)
    if (effectiveCertificateDate > liveTodayISO) {
      setError('Error: Future dates are not permitted for Certificate Date. Please select today or a past date.');
      setFlashAlertKey((k) => k + 1);
      setTimeout(() => {
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 30);
      return;
    }

    if (!academicYear) {
      setError('Please specify the academic year for the certificate.');
      return;
    }
    if (!numericSerial || isNaN(numericSerial) || numericSerial <= 0) {
      setError('Please specify a valid positive serial number.');
      return;
    }

    // Weekly Duplicate Issuance Restriction (strictly enforced against actual today's system date)
    if (weeklyDuplicateConflict) {
      setError(weeklyDuplicateConflict.message);
      setFlashAlertKey((k) => k + 1);
      setTimeout(() => {
        errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 30);
      return;
    }

    // Double check active non-cancelled certificates in this department to prevent duplicate issuance
    const activeUsedSeqs = new Set(
      currentDeptCerts
        .filter((c) => c.status !== 'Cancelled')
        .map((c) => c.sequence_number || (c as any).sequenceNumber)
    );

    let finalSerial = numericSerial;
    if (activeUsedSeqs.has(numericSerial)) {
      let candidate = Math.max(highestSeq, numericSerial) + 1;
      while (activeUsedSeqs.has(candidate)) {
        candidate++;
      }
      finalSerial = candidate;
      setSelectedSerial(finalSerial);
    }

    setIsGenerating(true);
    setError(null);

    try {
      const staffName = user?.name || user?.email || 'School Staff';
      const createdCert = await firebaseDbService.createCertificate(
        selectedStudent,
        effectiveCertificateDate,
        academicYear,
        staffName,
        currentPrefix,
        finalSerial,
        {
          departmentId: currentDeptId,
          department_name: currentDept?.name,
          department_address: currentDept?.address,
          designation: currentDept?.designation,
          language: selectedLanguage,
        }
      );

      setGeneratedCertificate(createdCert);
      onCertificateGenerated(createdCert);

      // Immediately prepare next serial in the sequence without requiring full reload
      const nextConsecutive = finalSerial + 1;
      setSelectedSerial(nextConsecutive);
      setIsManualSerial(false);
      fetchSerialSuggestions(academicYear);
    } catch (err: unknown) {
      console.error('Certificate generation error:', err);
      let msg = 'Failed to generate certificate.';
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed && parsed.error) {
            msg = `Database error: ${parsed.error}`;
          } else {
            msg = err.message;
          }
        } catch {
          msg = err.message;
        }
      }
      setError(msg);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!generatedCertificate) return;
    setIsDownloadingPdf(true);
    try {
      const element = document.getElementById('generated-cert-preview');
      if (element) {
        await downloadCertificatePdf(
          element,
          generatedCertificate,
          settings.certificate_settings || settings.customizer
        );
      }
    } catch (err) {
      console.error('PDF download error:', err);
      setError('Failed to create PDF. Please try using Print to PDF.');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    triggerCertificatePrint();
  };

  const resetFormForNext = () => {
    setGeneratedCertificate(null);
    setSelectedStudent(null);
    setSearchQuery('');
    setError(null);
    const nextConsecutive = (typeof selectedSerial === 'number' ? selectedSerial : parseInt(String(selectedSerial), 10)) || (suggestionInfo?.nextSerial ? suggestionInfo.nextSerial : highestSeq + 1);
    setSelectedSerial(nextConsecutive || 1);
    setIsManualSerial(false);
    fetchSerialSuggestions(academicYear);
  };

  // If a certificate was just generated, show the on-screen preview immediately!
  if (generatedCertificate) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        {/* Success Banner */}
        <div className="no-print bg-emerald-50 border border-emerald-200 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md mb-1">
                Generated & Database Saved
              </span>
              <h3 className="text-lg font-bold text-slate-900">
                Bonafide Certificate Generated Successfully!
              </h3>
              <p className="text-xs text-slate-600">
                Assigned Certificate No.:{' '}
                <strong className="font-mono text-slate-950 font-bold">
                  {generatedCertificate.certificate_number}
                </strong>{' '}
                • Student:{' '}
                <strong className="text-slate-900">{generatedCertificate.student_name_snapshot}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloadingPdf}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-amber-400" />
              <span>{isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-slate-700" />
              <span>Print Certificate</span>
            </button>

            <button
              type="button"
              onClick={resetFormForNext}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Issue Next Certificate</span>
            </button>
          </div>
        </div>

        {/* Live On-Screen Certificate Preview Component */}
        <div className="space-y-3">
          <div className="no-print flex items-center justify-between px-2 flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-slate-600" />
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Official Bonafide Certificate Preview (A4 Portrait Layout)
              </h4>
            </div>

            {/* Language toggle for generated certificate */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 font-medium">Preview Language:</span>
              <div className="flex items-center bg-white p-0.5 rounded-lg border border-slate-200 shadow-2xs">
                <button
                  type="button"
                  onClick={() => setSelectedLanguage('en')}
                  className={`px-2.5 py-0.5 rounded text-xs font-bold transition cursor-pointer ${
                    selectedLanguage === 'en'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedLanguage('mr')}
                  className={`px-2.5 py-0.5 rounded text-xs font-bold transition cursor-pointer ${
                    selectedLanguage === 'mr'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  मराठी
                </button>
              </div>
            </div>
          </div>

          <div id="certificate-print-root" className="bg-slate-100/60 p-4 sm:p-8 rounded-2xl border border-slate-200 shadow-inner">
            <CertificatePreview
              id="generated-cert-preview"
              certificate={generatedCertificate}
              settings={settings}
              customizer={settings.certificate_settings || settings.customizer}
              languageOverride={selectedLanguage}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white p-6 border border-slate-200 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-6 h-6 text-slate-800" />
            <span>Generate Bonafide Certificate</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a student, review serial number suggestions, and issue an official Bonafide Certificate with rapid sequential auto-fill.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNavigateToHistory}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5" />
            <span>Certificate History</span>
          </button>
        </div>
      </div>

      {(error || weeklyDuplicateConflict) && (
        <div
          key={flashAlertKey}
          ref={errorBannerRef}
          role="alert"
          className="p-4 sm:p-5 bg-red-600 text-white border-2 border-red-800 rounded-2xl shadow-lg flex items-start justify-between gap-3 animate-pulse-once"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 bg-red-700/80 rounded-xl shrink-0 mt-0.5">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-red-100">
                {weeklyDuplicateConflict ? 'Weekly Duplicate Issuance Blocked' : 'Certificate Issuance Error'}
              </p>
              <p className="text-xs sm:text-sm font-semibold leading-relaxed text-white">
                {error || weeklyDuplicateConflict?.message}
              </p>
              {weeklyDuplicateConflict && (
                <p className="text-[11px] text-red-100">
                  Serial number has not been incremented. You may issue a new certificate after 7 days have passed, or cancel the previous certificate in Certificate History first.
                </p>
              )}
            </div>
          </div>
          {error && !weeklyDuplicateConflict && (
            <button
              type="button"
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="p-1 text-red-100 hover:text-white hover:bg-red-700 rounded-lg transition cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Student Search & Selection (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center justify-between">
                <span>1. Select Student</span>
                <span className="text-[11px] font-normal text-slate-500">
                  {students.length} students available
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Search student by Name, GR Number, or Admission Number
              </p>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Name, GR No (e.g., GR-2024-001)..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition"
              />
            </div>

            {/* Student list picker */}
            <div className="max-h-[380px] overflow-y-auto space-y-2 pr-1">
              {filteredStudents.length === 0 ? (
                <div className="text-center py-8 px-2 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <Users className="w-6 h-6 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-slate-700">No matching students</p>
                  <button
                    type="button"
                    onClick={onNavigateToStudents}
                    className="mt-2 text-[11px] text-slate-900 font-bold hover:underline cursor-pointer"
                  >
                    Add or View Students &rarr;
                  </button>
                </div>
              ) : (
                filteredStudents.map((std) => {
                  const isSelected = selectedStudent?.id === std.id;
                  return (
                    <button
                      key={std.id}
                      type="button"
                      onClick={() => handleSelectStudent(std)}
                      className={`w-full text-left p-3 rounded-xl border transition cursor-pointer flex items-center justify-between ${
                        isSelected
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900'
                      }`}
                    >
                      <div className="space-y-0.5 min-w-0 pr-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              isSelected
                                ? 'bg-white/20 text-white'
                                : 'bg-slate-200 text-slate-800'
                            }`}
                          >
                            {std.gr_number}
                          </span>
                          <span className="font-bold text-xs truncate block">{std.student_name}</span>
                        </div>
                        <p
                          className={`text-[11px] truncate ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          Class: {std.class} ({std.division}) • {formatReligionCaste(std.religion, std.caste)}
                        </p>
                      </div>

                      {isSelected ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : (
                        <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Verification, Serial Suggestion & Issue Details (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <form
            onSubmit={handleGenerate}
            className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  2. Verify Information & Issue Certificate
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Confirm student details and assigned sequential serial number
                </p>
              </div>

              {/* Quick Sequence Refresh */}
              <button
                type="button"
                onClick={() => fetchSerialSuggestions()}
                disabled={isLoadingSuggestion}
                title="Refresh sequence numbers from database"
                className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition text-xs flex items-center gap-1 font-medium cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingSuggestion ? 'animate-spin text-slate-900' : ''}`} />
                <span className="text-[11px]">Sync Sequence</span>
              </button>
            </div>

            {selectedStudent ? (
              <div className="space-y-4">
                {/* Verified Student Details Card */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                    <div>
                      <span className="font-mono text-[10px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                        GR No: {selectedStudent.gr_number}
                      </span>
                      <h4 className="text-base font-bold text-slate-900 mt-1">
                        {selectedStudent.student_name}
                      </h4>
                      <p className="text-xs text-slate-600 font-medium">
                        Class: <strong className="text-slate-900">{selectedStudent.class} ({selectedStudent.division})</strong> • Gender: <strong className="text-slate-900">{selectedStudent.gender === 'Female' ? 'Female (Kumari)' : 'Male (Kumar)'}</strong>
                      </p>
                    </div>

                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        selectedStudent.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {selectedStudent.status}
                    </span>
                  </div>

                  {/* Stored Info Snapshot Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 bg-white border border-slate-100 rounded-lg">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Class & Div</span>
                      <span className="font-bold text-slate-800">Class {selectedStudent.class}, Div {selectedStudent.division}</span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-100 rounded-lg">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Date of Birth</span>
                      <span className="font-bold text-slate-800 font-mono">{selectedStudent.date_of_birth}</span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-100 rounded-lg">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Gender</span>
                      <span className="font-bold text-slate-800">{selectedStudent.gender}</span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-100 rounded-lg">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Religion & Caste</span>
                      <span className="font-bold text-slate-800">{formatReligionCaste(selectedStudent.religion, selectedStudent.caste)}</span>
                    </div>

                    <div className="p-2.5 bg-white border border-slate-100 rounded-lg col-span-2">
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">Place of Birth</span>
                      <span className="text-slate-700 font-medium truncate block">{selectedStudent.birth_place || 'Sarati, Tal - Indapur, Dist - Pune'}</span>
                    </div>
                  </div>
                </div>

                {/* Form inputs for Certificate Date, Academic Year & Language */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Certificate Date */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <span>Certificate Date *</span>
                      {!isAdmin && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-500">
                          <Lock className="w-3 h-3" />
                          <span>Locked</span>
                        </span>
                      )}
                    </label>
                    <input
                      type="date"
                      required
                      value={isAdmin ? certificateDate : todayISOString}
                      min={!isAdmin ? todayISOString : undefined}
                      max={todayISOString}
                      readOnly={!isAdmin}
                      disabled={!isAdmin}
                      onChange={(e) => {
                        if (!isAdmin) return;
                        const nextVal = e.target.value;
                        if (nextVal && nextVal > todayISOString) {
                          setError('Error: Future dates are not permitted for Certificate Date. Please select today or a past date.');
                          setFlashAlertKey((k) => k + 1);
                          return;
                        }
                        setCertificateDate(nextVal);
                        setError(null);
                      }}
                      className={`w-full px-3 py-2 border border-slate-200 rounded-xl text-xs outline-none transition font-medium ${
                        !isAdmin
                          ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                          : 'bg-slate-50 focus:ring-2 focus:ring-slate-900 focus:border-slate-900'
                      }`}
                    />
                    <p className="text-[10px] text-slate-500">
                      {isAdmin
                        ? 'Today or past dates only (future dates blocked)'
                        : "Locked to today's system date"}
                    </p>
                  </div>

                  {/* Academic Year */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-900 block">
                      Academic Year *
                    </label>
                    <select
                      required
                      value={academicYear}
                      onChange={(e) => {
                        setAcademicYear(e.target.value);
                        fetchSerialSuggestions(e.target.value);
                      }}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
                    >
                      {ACADEMIC_YEARS.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                    <p className="text-[10px] text-slate-500">
                      Sequential sequence per year
                    </p>
                  </div>

                  {/* Template Language */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-900 block">
                      Template Language *
                    </label>
                    <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setSelectedLanguage('en')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                          selectedLanguage === 'en'
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        English
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedLanguage('mr')}
                        className={`py-1.5 px-2 rounded-lg text-xs font-bold transition cursor-pointer text-center ${
                          selectedLanguage === 'mr'
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        मराठी
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-500">
                      English or Marathi wording
                    </p>
                  </div>
                </div>

                {/* Smart Serial Number Suggestion & Speed-Entry Card */}
                <div className="bg-slate-900 text-white rounded-2xl p-4.5 space-y-3.5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-amber-400 text-slate-950 rounded-lg">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                          Suggested Serial Number
                        </h4>
                        <p className="text-[11px] text-slate-400">
                          Auto-calculated next available sequence for {academicYear}
                        </p>
                      </div>
                    </div>

                    {/* Quick 1-Click Fast Apply Suggested Pill */}
                    {suggestionInfo && (
                      <button
                        type="button"
                        onClick={() => handleApplySuggestedSerial(suggestionInfo.nextSerial)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer self-start sm:self-auto"
                      >
                        <Zap className="w-3.5 h-3.5 fill-slate-950" />
                        <span>Use Suggested #{suggestionInfo.nextSerial}</span>
                      </button>
                    )}
                  </div>

                  {/* Serial Number Selection & Suggestion Controls */}
                  <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Assigned Serial / Sequence No.
                        </span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            value={selectedSerial}
                            onChange={(e) => {
                              setSelectedSerial(e.target.value);
                              setIsManualSerial(true);
                            }}
                            className="w-24 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-sm font-mono font-bold text-amber-300 focus:ring-2 focus:ring-amber-400 focus:border-amber-400 outline-none"
                            placeholder="e.g. 1"
                          />
                          <span className="text-xs text-slate-400 font-mono">
                            &rarr; Format: <strong className="text-white font-mono">{livePreviewCertNumber}</strong>
                          </span>
                        </div>
                      </div>

                      {/* Previous Issued Reference */}
                      {suggestionInfo?.lastIssuedCertNumber && (
                        <div className="text-right text-[11px] text-slate-300 bg-slate-950/60 px-3 py-1.5 rounded-lg border border-slate-800">
                          <span className="text-slate-400 block text-[10px]">Last Issued in {academicYear}:</span>
                          <strong className="font-mono text-amber-400">{suggestionInfo.lastIssuedCertNumber}</strong>
                          {suggestionInfo.lastIssuedStudentName && (
                            <span className="text-slate-400 block text-[10px] truncate max-w-[160px]">
                              ({suggestionInfo.lastIssuedStudentName})
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Quick Click Suggestion Chips */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-700/60">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                        Quick Suggestions:
                      </span>

                      {/* Primary Next in Sequence */}
                      {suggestionInfo && (
                        <button
                          type="button"
                          onClick={() => handleApplySuggestedSerial(suggestionInfo.nextSerial)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                            numericSerial === suggestionInfo.nextSerial
                              ? 'bg-amber-400 text-slate-950 font-bold'
                              : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                          }`}
                        >
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>Next in Sequence: #{suggestionInfo.nextSerial}</span>
                        </button>
                      )}

                      {/* Unused Gaps from previous cancellations */}
                      {suggestionInfo?.availableGaps && suggestionInfo.availableGaps.length > 0 && (
                        suggestionInfo.availableGaps.slice(0, 3).map((gapNo) => (
                          <button
                            key={gapNo}
                            type="button"
                            onClick={() => handleApplySuggestedSerial(gapNo)}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer ${
                              numericSerial === gapNo
                                ? 'bg-emerald-400 text-slate-950 font-bold'
                                : 'bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-700 text-emerald-200'
                            }`}
                          >
                            <Zap className="w-3 h-3 text-emerald-400" />
                            <span>Fill Gap: #{gapNo}</span>
                          </button>
                        ))
                      )}

                      {/* Default start if zero */}
                      {(!suggestionInfo || suggestionInfo.lastIssuedSerial === 0) && (
                        <button
                          type="button"
                          onClick={() => handleApplySuggestedSerial(1)}
                          className="px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          Start Series: #1
                        </button>
                      )}
                    </div>

                    {/* Live Availability / Conflict Status Message */}
                    <div className="text-xs pt-1">
                      {serialStatus.status === 'next_suggested' && (
                        <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Serial #{numericSerial} is the next sequential number. Ready to issue!</span>
                        </div>
                      )}

                      {serialStatus.status === 'available' && (
                        <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>Serial #{numericSerial} is available. Will issue {livePreviewCertNumber}.</span>
                        </div>
                      )}

                      {serialStatus.status === 'gap_available' && (
                        <div className="flex items-center gap-1.5 text-emerald-300 font-medium">
                          <Zap className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                          <span>{serialStatus.message}</span>
                        </div>
                      )}

                      {serialStatus.status === 'taken' && (
                        <div className="p-2.5 bg-red-950/80 border border-red-700 rounded-lg space-y-1.5 text-red-200">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                            <div className="text-[11px] leading-tight">
                              <strong>Serial Conflict:</strong> {serialStatus.message}
                            </div>
                          </div>
                          {suggestionInfo && (
                            <button
                              type="button"
                              onClick={() => handleApplySuggestedSerial(suggestionInfo.nextSerial)}
                              className="text-[11px] font-bold text-amber-300 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>Switch to next available Serial #{suggestionInfo.nextSerial} &rarr;</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Submit button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isGenerating || serialStatus.status === 'taken' || !numericSerial}
                    className="w-full py-3.5 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Generating & Storing Record...</span>
                      </>
                    ) : (
                      <>
                        <FileText className="w-4 h-4" />
                        <span>Issue Certificate ({livePreviewCertNumber})</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <User className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800">No Student Selected</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto">
                  Please search and choose a student from the list on the left to review serial number suggestions and generate their Bonafide Certificate.
                </p>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
};
