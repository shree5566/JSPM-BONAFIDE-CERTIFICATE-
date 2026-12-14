import React from 'react';
import { Student, SchoolSettings } from '../types';
import { X, User, Calendar, MapPin, Hash, GraduationCap, School, FileText, CheckCircle2 } from 'lucide-react';
import { formatDateDisplay } from '../lib/pdfUtils';
import { formatReligionCaste } from '../lib/religionUtils';

interface StudentViewModalProps {
  student: Student | null;
  onClose: () => void;
  onEdit: (student: Student) => void;
  onGenerateBonafide?: (student: Student) => void;
  settings: SchoolSettings;
}

export const StudentViewModal: React.FC<StudentViewModalProps> = ({
  student,
  onClose,
  onEdit,
  onGenerateBonafide,
  settings,
}) => {
  if (!student) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base">Student Profile Record</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Top Profile Summary Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1 font-mono font-bold text-xs bg-slate-900 text-white px-2.5 py-0.5 rounded-md mb-1.5">
                <Hash className="w-3 h-3" />
                GR: {student.gr_number}
              </span>
              <h4 className="text-lg font-bold text-slate-900">{student.student_name}</h4>
              <p className="text-xs text-slate-600 font-medium">
                Class <strong className="text-slate-900">{student.class} ({student.division})</strong> • Academic Year: <strong className="text-slate-900 font-mono">{student.academic_year}</strong>
              </p>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold border ${
                student.status === 'Active'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {student.status}
            </span>
          </div>

          {/* School Reference */}
          <div className="text-xs text-slate-500 border-l-2 border-slate-300 pl-3 py-0.5">
            <strong>School:</strong> {settings.school_name}
          </div>

          {/* Grid of Student Details */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            {(student.father_name || student.parent_name || (student as any).fatherName) && (
              <div className="col-span-2 p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
                <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">
                  Father / Guardian Full Name
                </span>
                <span className="font-bold text-slate-900 text-sm block">
                  {student.father_name || student.parent_name || (student as any).fatherName}
                </span>
              </div>
            )}

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">
                Class & Division
              </span>
              <span className="font-bold text-slate-900 text-sm block">
                Class {student.class}, Division {student.division}
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">
                Academic Year
              </span>
              <span className="font-bold text-slate-900 text-sm block font-mono">
                {student.academic_year}
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">
                Religion & Caste
              </span>
              <span className="font-bold text-slate-900 block">
                {formatReligionCaste(student.religion, student.caste, ' — ')}
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">
                Gender
              </span>
              <span className="font-bold text-slate-900 block">
                {student.gender} {student.gender === 'Female' ? '(Kumari)' : '(Kumar)'}
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">
                Date of Birth
              </span>
              <span className="font-bold text-slate-900 block font-mono">
                {student.date_of_birth} ({formatDateDisplay(student.date_of_birth)})
              </span>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1">
              <span className="text-slate-400 font-bold uppercase tracking-wider block text-[10px]">
                Place of Birth
              </span>
              <span className="font-bold text-slate-900 block">
                {student.birth_place || 'Not Recorded'}
              </span>
            </div>
          </div>
        </div>

        {/* Modal Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap">
          <div>
            {onGenerateBonafide && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGenerateBonafide(student);
                }}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                <span>Generate Bonafide</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Close
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(student);
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Edit Record
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
