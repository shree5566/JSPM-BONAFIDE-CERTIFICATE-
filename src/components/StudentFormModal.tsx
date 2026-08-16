import React, { useState, useEffect } from 'react';
import { Student, Gender, StudentStatus } from '../types';
import { AVAILABLE_CLASSES, AVAILABLE_DIVISIONS, ACADEMIC_YEARS, COMMON_RELIGIONS, COMMON_CASTES } from '../lib/initialData';
import { X, UserPlus, Save, AlertCircle } from 'lucide-react';

interface StudentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  studentToEdit?: Student | null;
  currentAcademicYear: string;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  studentToEdit,
  currentAcademicYear,
}) => {
  const [formData, setFormData] = useState<Omit<Student, 'id' | 'created_at' | 'updated_at'>>({
    student_name: '',
    parent_name: '',
    religion: 'Hindu',
    caste: 'Maratha',
    gr_number: '',
    gender: 'Male' as Gender,
    date_of_birth: '2012-05-15',
    birth_place: 'Sarati, Tal - Indapur, Dist - Pune',
    class: '8th',
    division: 'A',
    academic_year: currentAcademicYear || '2026-27',
    status: 'Active' as StudentStatus,
    address: 'At Post Sarati, Tal - Indapur, Dist - Pune 413103',
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (studentToEdit) {
      setFormData({
        student_name: studentToEdit.student_name || '',
        parent_name: studentToEdit.parent_name || '',
        religion: studentToEdit.religion || 'Hindu',
        caste: studentToEdit.caste || 'Maratha',
        gr_number: studentToEdit.gr_number || '',
        gender: (studentToEdit.gender === 'Female' ? 'Female' : 'Male') as Gender,
        date_of_birth: studentToEdit.date_of_birth || '2012-05-15',
        birth_place: studentToEdit.birth_place || 'Sarati, Tal - Indapur, Dist - Pune',
        class: studentToEdit.class || '8th',
        division: studentToEdit.division || 'A',
        academic_year: studentToEdit.academic_year || currentAcademicYear || '2026-27',
        status: studentToEdit.status || 'Active',
        address: studentToEdit.address || '',
      });
    } else {
      setFormData({
        student_name: '',
        parent_name: '',
        religion: 'Hindu',
        caste: 'Maratha',
        gr_number: '',
        gender: 'Male',
        date_of_birth: '2012-05-15',
        birth_place: 'Sarati, Tal - Indapur, Dist - Pune',
        class: '8th',
        division: 'A',
        academic_year: currentAcademicYear || '2026-27',
        status: 'Active',
        address: 'At Post Sarati, Tal - Indapur, Dist - Pune 413103',
      });
    }
    setError(null);
  }, [studentToEdit, isOpen, currentAcademicYear]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Required Field Validations
    if (!formData.student_name.trim()) {
      setError('Student Name is required.');
      return;
    }
    if (!formData.parent_name.trim()) {
      setError("Father's / Mother's Name is required.");
      return;
    }
    if (!formData.religion.trim()) {
      setError('Religion is required.');
      return;
    }
    if (!formData.caste.trim()) {
      setError('Caste is required.');
      return;
    }
    if (!formData.gr_number.trim()) {
      setError('GR Number is required.');
      return;
    }
    if (!formData.date_of_birth) {
      setError('Date of Birth is required.');
      return;
    }
    if (!formData.birth_place.trim()) {
      setError('Place of Birth is required.');
      return;
    }
    if (!formData.class) {
      setError('Class is required.');
      return;
    }
    if (!formData.division) {
      setError('Division is required.');
      return;
    }
    if (!formData.academic_year) {
      setError('Academic Year is required.');
      return;
    }

    setLoading(true);
    try {
      await onSave({
        ...formData,
        student_name: formData.student_name.trim(),
        parent_name: formData.parent_name.trim(),
        religion: formData.religion.trim(),
        caste: formData.caste.trim(),
        gr_number: formData.gr_number.trim(),
        birth_place: formData.birth_place.trim(),
        address: formData.address?.trim() || '',
      });
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to save student record.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base">
              {studentToEdit ? 'Edit Student Record' : 'Add New Student Record'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3.5 rounded-xl text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Standard 2-Column Responsive Form Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Student Full Name */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Student Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.student_name}
                onChange={(e) => setFormData({ ...formData, student_name: e.target.value })}
                placeholder="e.g. Aarav Rahul Deshmukh"
                className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition"
              />
            </div>

            {/* Parent Name */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Father's / Mother's Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.parent_name}
                onChange={(e) => setFormData({ ...formData, parent_name: e.target.value })}
                placeholder="e.g. Rahul Vasant Deshmukh"
                className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition"
              />
            </div>

            {/* Religion */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Religion <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                list="religions-list"
                value={formData.religion}
                onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                placeholder="e.g. Hindu, Muslim, Jain, Buddhist"
                className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition"
              />
              <datalist id="religions-list">
                {COMMON_RELIGIONS.map((rel) => (
                  <option key={rel} value={rel} />
                ))}
              </datalist>
            </div>

            {/* Caste */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Caste <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                list="castes-list"
                value={formData.caste}
                onChange={(e) => setFormData({ ...formData, caste: e.target.value })}
                placeholder="e.g. Maratha, Lingayat, SC, ST, OBC, Open"
                className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition"
              />
              <datalist id="castes-list">
                {COMMON_CASTES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            {/* GR Number */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                GR Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.gr_number}
                onChange={(e) => setFormData({ ...formData, gr_number: e.target.value })}
                placeholder="e.g. 1042 or GR-1042"
                className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none font-mono transition"
              />
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                Unique General Register index
              </span>
            </div>

            {/* Gender */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Gender <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value as Gender })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition bg-white"
              >
                <option value="Male">Male (Kumar / son of)</option>
                <option value="Female">Female (Kumari / daughter of)</option>
              </select>
            </div>

            {/* Date of Birth */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Date of Birth <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                required
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition bg-white"
              />
            </div>

            {/* Place of Birth */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Place of Birth <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.birth_place}
                onChange={(e) => setFormData({ ...formData, birth_place: e.target.value })}
                placeholder="e.g. Sarati, Tal - Indapur, Dist - Pune"
                className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition"
              />
            </div>

            {/* Class */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Class <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.class}
                onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition bg-white"
              >
                {AVAILABLE_CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>
            </div>

            {/* Division */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Division <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.division}
                onChange={(e) => setFormData({ ...formData, division: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition bg-white"
              >
                {AVAILABLE_DIVISIONS.map((div) => (
                  <option key={div} value={div}>
                    Division {div}
                  </option>
                ))}
              </select>
            </div>

            {/* Academic Year */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Academic Year <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.academic_year}
                onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition bg-white"
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            {/* Student Status */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Record Status <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as StudentStatus })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition bg-white"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            {/* Address (Optional) */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Residential Address <span className="text-slate-400 font-normal text-[11px]">(Optional)</span>
              </label>
              <textarea
                rows={2}
                value={formData.address || ''}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="At Post Sarati, Tal - Indapur, Dist - Pune 413103"
                className="w-full px-3.5 py-2 bg-slate-50/50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{loading ? 'Saving Record...' : studentToEdit ? 'Update Student' : 'Save Student'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
