import React, { useState, useMemo } from 'react';
import { Student } from '../types';
import { useAuth } from '../context/AuthContext';
import { ACADEMIC_YEARS } from '../lib/initialData';
import { ALL_AVAILABLE_CLASSES, getDepartmentClasses } from '../constants/departments';
import { normalizeCaste, formatReligionCaste } from '../lib/religionUtils';
import {
  Users,
  Search,
  Filter,
  UserPlus,
  Edit3,
  Eye,
  Trash2,
  AlertTriangle,
  ChevronDown,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  FileText,
} from 'lucide-react';

interface StudentsListProps {
  students: Student[];
  onOpenAddModal: () => void;
  onOpenImportModal?: () => void;
  onEditStudent: (student: Student) => void;
  onViewStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => Promise<void>;
  onGenerateBonafide?: (student: Student) => void;
  activeDepartmentName?: string;
  activeDepartmentId?: string;
  isClerkSession?: boolean;
}

export const StudentsList: React.FC<StudentsListProps> = ({
  students,
  onOpenAddModal,
  onOpenImportModal,
  onEditStudent,
  onViewStudent,
  onDeleteStudent,
  onGenerateBonafide,
  activeDepartmentName,
  activeDepartmentId,
  isClerkSession = false,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');

  const deptClasses = useMemo(() => {
    return getDepartmentClasses(activeDepartmentId);
  }, [activeDepartmentId]);

  const filterClasses = useMemo(() => {
    return Array.from(
      new Set([
        ...deptClasses,
        ...students.map((s) => s.class).filter(Boolean),
      ])
    );
  }, [deptClasses, students]);

  // Delete modal confirmation state
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Filter students
  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        student.student_name.toLowerCase().includes(query) ||
        student.gr_number.toLowerCase().includes(query) ||
        (student.parent_name && student.parent_name.toLowerCase().includes(query)) ||
        (student.religion && student.religion.toLowerCase().includes(query)) ||
        (student.caste && student.caste.toLowerCase().includes(query)) ||
        (student.birth_place && student.birth_place.toLowerCase().includes(query));

      const matchesClass = !classFilter || student.class === classFilter;
      const matchesYear = !academicYearFilter || student.academic_year === academicYearFilter;
      const matchesStatus = !statusFilter || student.status === statusFilter;
      const matchesDept = !deptFilter || (student.departmentId || 'sec_jr') === deptFilter;

      return matchesSearch && matchesClass && matchesYear && matchesStatus && matchesDept;
    });
  }, [students, search, classFilter, academicYearFilter, statusFilter, deptFilter]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await onDeleteStudent(deleteTarget.id);
      setDeleteTarget(null);
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setClassFilter('');
    setAcademicYearFilter('');
    setStatusFilter('');
    setDeptFilter('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Add/Import Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 border border-slate-200 rounded-2xl shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-6 h-6 text-slate-800" />
              <span>Student Register & Management</span>
            </h2>
            {activeDepartmentName && (
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                {activeDepartmentName}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Total records enrolled: <strong className="text-slate-800">{students.length}</strong> • Filtered: <strong className="text-slate-800">{filteredStudents.length}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
          {onOpenImportModal && (
            <button
              type="button"
              onClick={onOpenImportModal}
              className="px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Import CSV</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAddModal}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add New Student</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Name, GR No, Religion, Caste..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition"
            />
          </div>

          {/* Filter Class */}
          <div>
            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
            >
              <option value="">All Classes</option>
              {filterClasses.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Academic Year */}
          <div>
            <select
              value={academicYearFilter}
              onChange={(e) => setAcademicYearFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
            >
              <option value="">All Academic Years</option>
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Status */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
            >
              <option value="">All Statuses</option>
              <option value="Active">Active Only</option>
              <option value="Inactive">Inactive Only</option>
            </select>
          </div>
        </div>

        {(search || classFilter || academicYearFilter || statusFilter) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500">
              Active filters applied
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-slate-900 font-semibold hover:underline cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {filteredStudents.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-900">No student records found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Try adjusting your search criteria or clear filters to view enrolled students.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50">
                  <th className="py-3 px-4">GR Number</th>
                  <th className="py-3 px-4">Student & Parent Name</th>
                  <th className="py-3 px-4">Religion & Caste</th>
                  <th className="py-3 px-4">Class & Div</th>
                  <th className="py-3 px-4">DOB</th>
                  <th className="py-3 px-4">Academic Year</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredStudents.map((std) => {
                  const fatherOrParent = std.father_name || std.parent_name || std.fatherName;
                  return (
                    <tr key={std.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {std.gr_number}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{std.student_name}</div>
                        {fatherOrParent ? (
                          <div className="text-[11px] text-slate-600 font-medium">
                            Father / Parent: {fatherOrParent}
                          </div>
                        ) : null}
                        <div className="text-[11px] text-slate-500">{std.gender === 'Female' ? 'Female (Kumari)' : 'Male (Kumar)'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{std.religion || 'Hindu'}</div>
                        {normalizeCaste(std.caste) && (
                          <div className="text-[11px] text-slate-500">{normalizeCaste(std.caste)}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {std.class} ({std.division})
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono">
                        {std.date_of_birth}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium font-mono">
                        {std.academic_year}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            std.status === 'Active'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}
                        >
                          {std.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {onGenerateBonafide && (
                            <button
                              type="button"
                              onClick={() => onGenerateBonafide(std)}
                              title="Generate Bonafide Certificate"
                              className="px-2 py-1 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition cursor-pointer flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3 text-amber-300" />
                              <span>Bonafide</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onViewStudent(std)}
                            title="View Details"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditStudent(std)}
                            title="Edit Student"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(std)}
                              title="Delete Student (Admin Only)"
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Mobile Card List View */}
      <div className="md:hidden space-y-3">
        {filteredStudents.length === 0 ? (
          <div className="bg-white p-8 border border-slate-200 rounded-2xl text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-800">No matching student records</p>
          </div>
        ) : (
          filteredStudents.map((std) => {
            const fatherOrParent = std.father_name || std.parent_name || std.fatherName;
            return (
              <div key={std.id} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[10px] font-bold bg-slate-900 text-white px-2 py-0.5 rounded-md">
                      {std.gr_number}
                    </span>
                    <h3 className="font-bold text-slate-900 text-sm mt-1">{std.student_name}</h3>
                    {fatherOrParent && (
                      <p className="text-xs text-slate-600 font-medium">
                        Father / Parent: {fatherOrParent}
                      </p>
                    )}
                    <p className="text-xs text-slate-500">{std.gender === 'Female' ? 'Female' : 'Male'} • {formatReligionCaste(std.religion, std.caste)}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      std.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {std.status}
                  </span>
                </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Class & Div</span>
                  <span className="font-bold text-slate-800">{std.class} - {std.division}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold block text-[10px]">Academic Year</span>
                  <span className="font-bold text-slate-800 font-mono">{std.academic_year}</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Religion & Caste:</span>
                  <span className="font-semibold text-slate-900">
                    {normalizeCaste(std.caste)
                      ? `${std.religion || 'Hindu'} (${normalizeCaste(std.caste)})`
                      : std.religion || 'Hindu'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                {onGenerateBonafide && (
                  <button
                    type="button"
                    onClick={() => onGenerateBonafide(std)}
                    className="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-300" />
                    <span>Bonafide</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onViewStudent(std)}
                  className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  View
                </button>
                <button
                  type="button"
                  onClick={() => onEditStudent(std)}
                  className="px-3 py-1.5 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Edit
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(std)}
                    className="px-3 py-1.5 bg-red-50 text-red-600 rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="p-2 bg-amber-100 rounded-xl">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Delete Student Record</h3>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to permanently delete record for{' '}
              <strong className="text-slate-900 font-semibold">{deleteTarget.student_name}</strong> (GR No:{' '}
              <span className="font-mono">{deleteTarget.gr_number}</span>)? This operation cannot be undone.
            </p>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
