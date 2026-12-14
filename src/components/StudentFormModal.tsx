import React, { useState, useEffect } from 'react';
import { Student, Gender, StudentStatus, Department } from '../types';
import { AVAILABLE_DIVISIONS, ACADEMIC_YEARS, COMMON_RELIGIONS, COMMON_CASTES } from '../lib/initialData';
import { PRELOADED_DEPARTMENTS, SEC_JR_CLASSES, COLLEGE_CLASSES } from '../constants/departments';
import { isCasteOptionalForReligion, normalizeCaste } from '../lib/religionUtils';
import { X, UserPlus, Save, AlertCircle } from 'lucide-react';

interface StudentFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>) => Promise<void>;
  studentToEdit?: Student | null;
  currentAcademicYear: string;
  departments?: Department[];
  activeDepartmentId?: string;
  isClerkSession?: boolean;
}

export const StudentFormModal: React.FC<StudentFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  studentToEdit,
  currentAcademicYear,
  departments = PRELOADED_DEPARTMENTS,
  activeDepartmentId = 'sec_jr',
  isClerkSession = false,
}) => {
  const defaultDeptId = studentToEdit?.departmentId || activeDepartmentId || 'sec_jr';

  const [formData, setFormData] = useState<Omit<Student, 'id' | 'created_at' | 'updated_at'>>({
    student_name: '',
    religion: 'Hindu',
    caste: 'Maratha',
    gr_number: '',
    gender: 'Male' as Gender,
    date_of_birth: '2012-05-15',
    birth_place: 'Sarati, Tal - Indapur, Dist - Pune',
    class: '',
    division: 'A',
    academic_year: currentAcademicYear || '2026-27',
    status: 'Active' as StudentStatus,
    departmentId: defaultDeptId,
  });

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isCasteOptional = isCasteOptionalForReligion(formData.religion);

  // Compute available classes for the selected department
  const selectedDeptObj = departments.find((d) => d.id === (formData.departmentId || defaultDeptId));
  const rawClassList =
    selectedDeptObj?.classes && selectedDeptObj.classes.length > 0
      ? selectedDeptObj.classes
      : (formData.departmentId || defaultDeptId) === 'college'
      ? COLLEGE_CLASSES
      : SEC_JR_CLASSES;

  const availableClassList = Array.from(
    new Set([...rawClassList, ...(formData.class ? [formData.class] : [])])
  );

  useEffect(() => {
    if (studentToEdit) {
      const deptId = studentToEdit.departmentId || activeDepartmentId || 'sec_jr';
      const pName =
        studentToEdit.parent_name ||
        studentToEdit.father_name ||
        studentToEdit.fatherName ||
        '';
      setFormData({
        student_name: studentToEdit.student_name || '',
        religion: studentToEdit.religion || 'Hindu',
        caste: normalizeCaste(studentToEdit.caste),
        gr_number: studentToEdit.gr_number || '',
        gender: (studentToEdit.gender === 'Female' ? 'Female' : 'Male') as Gender,
        date_of_birth: studentToEdit.date_of_birth || '2012-05-15',
        birth_place: studentToEdit.birth_place || 'Sarati, Tal - Indapur, Dist - Pune',
        class: studentToEdit.class || '',
        division: studentToEdit.division || 'A',
        academic_year: studentToEdit.academic_year || currentAcademicYear || '2026-27',
        status: studentToEdit.status || 'Active',
        parent_name: pName,
        father_name: pName,
        fatherName: pName,
        departmentId: deptId,
      });
    } else {
      const initialDept = activeDepartmentId || 'sec_jr';
      setFormData({
        student_name: '',
        religion: 'Hindu',
        caste: 'Maratha',
        gr_number: '',
        gender: 'Male',
        date_of_birth: '2012-05-15',
        birth_place: 'Sarati, Tal - Indapur, Dist - Pune',
        class: '',
        division: 'A',
        academic_year: currentAcademicYear || '2026-27',
        status: 'Active',
        parent_name: '',
        father_name: '',
        fatherName: '',
        departmentId: initialDept,
      });
    }
    setError(null);
  }, [studentToEdit, isOpen, currentAcademicYear, activeDepartmentId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Required Field Validations
    if (!formData.student_name.trim()) {
      setError('Student Name is required.');
      return;
    }
    if (!formData.religion.trim()) {
      setError('Religion is required.');
      return;
    }
    const cleanedCaste = normalizeCaste(formData.caste);
    if (!isCasteOptional && !cleanedCaste) {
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

    const targetDeptId = isClerkSession
      ? (activeDepartmentId || 'sec_jr')
      : (activeDepartmentId && activeDepartmentId !== 'all' ? activeDepartmentId : (formData.departmentId || 'sec_jr'));

    const pName =
      formData.parent_name?.trim() ||
      formData.father_name?.trim() ||
      formData.fatherName?.trim() ||
      '';

    setLoading(true);
    try {
      await onSave({
        ...formData,
        student_name: formData.student_name.trim(),
        religion: formData.religion.trim(),
        caste: cleanedCaste,
        gr_number: formData.gr_number.trim(),
        birth_place: formData.birth_place.trim(),
        class: formData.class.trim(),
        parent_name: pName,
        father_name: pName,
        fatherName: pName,
        departmentId: targetDeptId,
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
            <div>
              <h3 className="font-bold text-base">
                {studentToEdit ? 'Edit Student Record' : 'Add New Student Record'}
              </h3>
              <p className="text-xs text-amber-400/90 font-medium">
                {selectedDeptObj?.name || 'Secondary & Jr. College'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body with pt-5 scroll padding */}
        <form onSubmit={handleSubmit} className="p-6 pt-5 space-y-4 max-h-[82vh] overflow-y-auto">
          {error && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3.5 rounded-xl text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Standard 2-Column Responsive Form Grid with pt-1 */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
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

            {/* Parent / Guardian Name (Optional) */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Father / Guardian Full Name (Optional)
              </label>
              <input
                type="text"
                value={formData.parent_name || ''}
                onChange={(e) => setFormData({ ...formData, parent_name: e.target.value })}
                placeholder="e.g. Rahul Anandrao Deshmukh"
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
                onChange={(e) => {
                  const nextReligion = e.target.value;
                  const nextOptional = isCasteOptionalForReligion(nextReligion);
                  setFormData((prev) => ({
                    ...prev,
                    religion: nextReligion,
                    caste:
                      nextOptional && (prev.caste || '').trim().toLowerCase() === 'maratha'
                        ? ''
                        : prev.caste ?? '',
                  }));
                }}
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
                {isCasteOptional ? (
                  'Caste (Optional)'
                ) : (
                  <>
                    Caste <span className="text-red-500">*</span>
                  </>
                )}
              </label>
              <input
                type="text"
                required={!isCasteOptional}
                list="castes-list"
                value={formData.caste ?? ''}
                onChange={(e) => setFormData({ ...formData, caste: e.target.value })}
                placeholder={
                  isCasteOptional
                    ? 'e.g. Optional / Leave blank'
                    : 'e.g. Maratha, Lingayat, SC, ST, OBC, Open'
                }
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
                <option value="Male">Male (Kumar)</option>
                <option value="Female">Female (Kumari)</option>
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

            {/* Dynamic Class Selector */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                Class / Standard <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.class}
                onChange={(e) => setFormData({ ...formData, class: e.target.value })}
                className="w-full px-3.5 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm outline-none transition bg-white"
              >
                <option value="">-- Select Class / Standard --</option>
                {availableClassList.map((cls) => (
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

