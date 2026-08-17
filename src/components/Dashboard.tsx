import React from 'react';
import { Certificate, SchoolSettings, Student } from '../types';
import {
  Users,
  Award,
  Calendar,
  School,
  UserPlus,
  FileText,
  History,
  Settings as SettingsIcon,
  Search,
  ArrowRight,
  CheckCircle2,
  Clock,
  ChevronRight,
  Sparkles,
  Eye,
} from 'lucide-react';
import { NavTab } from './Sidebar';

interface DashboardProps {
  students: Student[];
  certificates: Certificate[];
  settings: SchoolSettings;
  setCurrentTab: (tab: NavTab) => void;
  onOpenAddModal: () => void;
  onViewStudent: (student: Student) => void;
  onViewCertificate: (cert: Certificate) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  students,
  certificates,
  settings,
  setCurrentTab,
  onOpenAddModal,
  onViewStudent,
  onViewCertificate,
}) => {
  const activeStudentsCount = students.filter((s) => s.status === 'Active').length;
  const recentStudents = students.slice(0, 5);

  // Real certificate stats
  const totalCertificatesCount = certificates.length;
  const currentYearCertificatesCount = certificates.filter(
    (c) => c.academic_year === settings.academic_year
  ).length;

  const latestCertificate = certificates.length > 0 ? certificates[0] : null;
  const recentCertificates = certificates.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Top Banner / School Name Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 shadow-xs relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-full bg-linear-to-l from-slate-50 to-transparent pointer-events-none hidden md:block" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-100 border border-slate-200/80 text-slate-700 rounded-full text-xs font-semibold">
              <School className="w-3.5 h-3.5 text-slate-600" />
              <span>Official School Administrative Portal</span>
            </div>
            <h2 className="text-xl sm:text-2xl lg:text-[26px] font-bold text-slate-950 tracking-tight leading-tight">
              {settings.school_name}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{settings.address}</span>
              <span className="text-slate-300 hidden sm:inline">•</span>
              <span>
                Academic Year: <strong className="text-slate-900 font-mono font-bold">{settings.academic_year}</strong>
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0 pt-1 md:pt-0">
            <button
              type="button"
              onClick={() => setCurrentTab('generate')}
              className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-amber-300" />
              <span>Generate Bonafide</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-200/80 rounded-xl text-xs font-bold shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-slate-700" />
              <span>Add Student</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4 Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Students */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex items-center justify-between transition hover:border-slate-300">
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Students
            </p>
            <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-950 tracking-tight">
              {students.length}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 flex items-center gap-1">
              <strong className="text-emerald-600 font-semibold">{activeStudentsCount} Active</strong>
              <span>enrolled</span>
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 bg-slate-100 border border-slate-200/80 text-slate-800 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700" />
          </div>
        </div>

        {/* Total Certificates */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex items-center justify-between transition hover:border-slate-300">
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Certificates
            </p>
            <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-950 tracking-tight">
              {totalCertificatesCount}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 flex items-center gap-1">
              <strong className="text-slate-900 font-semibold">{certificates.filter(c => c.status === 'Issued').length}</strong>
              <span>issued records</span>
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 bg-slate-100 border border-slate-200/80 text-slate-800 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
            <Award className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700" />
          </div>
        </div>

        {/* Certificates This Academic Year */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex items-center justify-between transition hover:border-slate-300">
          <div className="space-y-1">
            <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
              Issued ({settings.academic_year})
            </p>
            <p className="text-2xl sm:text-3xl font-bold font-mono text-slate-950 tracking-tight">
              {currentYearCertificatesCount}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500">
              Academic year <span className="font-mono font-medium text-slate-700">{settings.academic_year}</span>
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 bg-slate-100 border border-slate-200/80 text-slate-800 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
            <Calendar className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700" />
          </div>
        </div>

        {/* Latest Certificate Number */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs flex items-center justify-between transition hover:border-slate-300">
          <div className="space-y-1 min-w-0 pr-2">
            <p className="text-[11px] sm:text-xs font-bold text-slate-500 uppercase tracking-wider">
              Latest Certificate
            </p>
            <p className="text-base sm:text-lg font-mono font-bold text-slate-950 tracking-tight truncate">
              {latestCertificate ? latestCertificate.certificate_number : 'None issued'}
            </p>
            <p className="text-[11px] sm:text-xs text-slate-500 truncate">
              {latestCertificate ? `Status: ${latestCertificate.status}` : 'Ready to issue #001'}
            </p>
          </div>
          <div className="w-11 h-11 sm:w-12 sm:h-12 bg-slate-100 border border-slate-200/80 text-slate-800 rounded-xl flex items-center justify-center shrink-0 shadow-xs">
            <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-slate-700" />
          </div>
        </div>
      </div>

      {/* Quick Action Buttons */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-3.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs sm:text-sm font-bold text-slate-950 uppercase tracking-wider">
            Quick Administrative Actions
          </h3>
          <span className="text-[11px] text-slate-500 font-medium hidden sm:inline">
            Direct shortcuts
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
          {/* 1. Generate Bonafide */}
          <button
            type="button"
            onClick={() => setCurrentTab('generate')}
            className="p-4 bg-slate-950 text-white hover:bg-slate-850 rounded-xl text-left transition flex flex-col items-start gap-2.5 group cursor-pointer shadow-xs border border-slate-800"
          >
            <div className="w-9 h-9 bg-white/10 text-amber-300 rounded-lg flex items-center justify-center shadow-xs">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs sm:text-[13px] font-bold text-white block">
                Generate Bonafide
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-300 block mt-0.5">
                Issue certificate
              </span>
            </div>
          </button>

          {/* 2. Certificate History */}
          <button
            type="button"
            onClick={() => setCurrentTab('history')}
            className="p-4 bg-slate-50 hover:bg-slate-100/90 border border-slate-200 rounded-xl text-left transition flex flex-col items-start gap-2.5 group cursor-pointer"
          >
            <div className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center shadow-xs">
              <History className="w-4 h-4 text-slate-200" />
            </div>
            <div>
              <span className="text-xs sm:text-[13px] font-bold text-slate-950 block">
                Certificate Ledger
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-500 block mt-0.5">
                Logs & audit trail
              </span>
            </div>
          </button>

          {/* 3. Add Student */}
          <button
            type="button"
            onClick={onOpenAddModal}
            className="p-4 bg-slate-50 hover:bg-slate-100/90 border border-slate-200 rounded-xl text-left transition flex flex-col items-start gap-2.5 group cursor-pointer"
          >
            <div className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center shadow-xs">
              <UserPlus className="w-4 h-4 text-slate-200" />
            </div>
            <div>
              <span className="text-xs sm:text-[13px] font-bold text-slate-950 block">
                New Admission
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-500 block mt-0.5">
                Enroll student
              </span>
            </div>
          </button>

          {/* 4. Students List */}
          <button
            type="button"
            onClick={() => setCurrentTab('students')}
            className="p-4 bg-slate-50 hover:bg-slate-100/90 border border-slate-200 rounded-xl text-left transition flex flex-col items-start gap-2.5 group cursor-pointer"
          >
            <div className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center shadow-xs">
              <Users className="w-4 h-4 text-slate-200" />
            </div>
            <div>
              <span className="text-xs sm:text-[13px] font-bold text-slate-950 block">
                Student Directory
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-500 block mt-0.5">
                Search & manage
              </span>
            </div>
          </button>

          {/* 5. Settings */}
          <button
            type="button"
            onClick={() => setCurrentTab('settings')}
            className="p-4 bg-slate-50 hover:bg-slate-100/90 border border-slate-200 rounded-xl text-left transition flex flex-col items-start gap-2.5 group cursor-pointer col-span-2 sm:col-span-1"
          >
            <div className="w-9 h-9 bg-slate-900 text-white rounded-lg flex items-center justify-center shadow-xs">
              <SettingsIcon className="w-4 h-4 text-slate-200" />
            </div>
            <div>
              <span className="text-xs sm:text-[13px] font-bold text-slate-950 block">
                School Settings
              </span>
              <span className="text-[10px] sm:text-[11px] text-slate-500 block mt-0.5">
                Seal, staff & auth
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Certificates Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-slate-700" />
              <span>Recent Bonafide Certificates</span>
            </h3>
            <p className="text-xs text-slate-500">Latest 5 issued certificate records</p>
          </div>

          <button
            type="button"
            onClick={() => setCurrentTab('history')}
            className="text-xs font-semibold text-slate-900 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View All ({certificates.length})</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {recentCertificates.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <FileText className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">No certificates generated yet</p>
            <p className="text-[11px] text-slate-500 mb-3">
              Click below to generate an official Bonafide Certificate with automatic sequence numbering.
            </p>
            <button
              type="button"
              onClick={() => setCurrentTab('generate')}
              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
            >
              Generate Bonafide
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50">
                  <th className="py-2.5 px-3 rounded-l-lg">Certificate No.</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 rounded-r-lg text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {recentCertificates.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-3 font-mono font-bold text-slate-950">
                      {cert.certificate_number}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{cert.student_name_snapshot}</div>
                      <div className="text-[11px] text-slate-500">GR No: {cert.gr_number_snapshot}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-700">
                      {cert.class_snapshot} ({cert.division_snapshot})
                    </td>
                    <td className="py-3 px-3 text-slate-600">{cert.certificate_date}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          cert.status === 'Issued'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-red-50 text-red-700 border-red-200'
                        }`}
                      >
                        {cert.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onViewCertificate(cert)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition cursor-pointer flex items-center gap-1 ml-auto"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Students Table Preview */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Recently Enrolled Students</h3>
            <p className="text-xs text-slate-500">Quick list of registered student records</p>
          </div>

          <button
            type="button"
            onClick={() => setCurrentTab('students')}
            className="text-xs font-semibold text-slate-900 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View All ({students.length})</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {recentStudents.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <Users className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-700">No students added yet</p>
            <p className="text-[11px] text-slate-500 mb-3">Click below to add your first student record.</p>
            <button
              type="button"
              onClick={onOpenAddModal}
              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
            >
              Add Student
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50">
                  <th className="py-2.5 px-3 rounded-l-lg">GR Number</th>
                  <th className="py-2.5 px-3">Student Name</th>
                  <th className="py-2.5 px-3">Class & Div</th>
                  <th className="py-2.5 px-3">Academic Year</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 rounded-r-lg text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {recentStudents.map((std) => (
                  <tr key={std.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-3 font-mono font-bold text-slate-900">
                      {std.gr_number}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900">{std.student_name}</div>
                      <div className="text-[11px] text-slate-500">{std.gender === 'Female' ? 'Female (Kumari)' : 'Male (Kumar)'}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-700">
                      {std.class} - {std.division}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{std.academic_year}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          std.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {std.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onViewStudent(std)}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition cursor-pointer"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
