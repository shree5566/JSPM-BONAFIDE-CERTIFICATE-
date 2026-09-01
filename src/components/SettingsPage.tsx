import React, { useState, useEffect } from 'react';
import { CertificateSettings, Department, SchoolSettings, User } from '../types';
import { firebaseDbService } from '../lib/firebase';
import { compressAndResizeImage } from '../lib/imageUtils';
import { DEFAULT_LOGO_DATA_URL } from '../lib/defaultLogo';
import { PRELOADED_DEPARTMENTS } from '../constants/departments';
import { useAuth } from '../context/AuthContext';
import { CertificateCustomizerPanel } from './CertificateCustomizerPanel';
import { AddEditDepartmentModal } from './AddEditDepartmentModal';
import { SecurityAudit } from './SecurityAudit';
import {
  Settings as SettingsIcon,
  School,
  Check,
  Save,
  Image as ImageIcon,
  Upload,
  Database,
  ShieldCheck,
  AlertCircle,
  Trash2,
  Loader2,
  Layers,
  Printer,
  FileDown,
  RotateCw,
  Eye,
  EyeOff,
  Sliders,
  Users as UsersIcon,
  UserPlus,
  ShieldAlert,
  KeyRound,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Lock,
  Sparkles,
  Building2,
  Plus,
  Edit2,
  Shield,
  MapPin,
  FileSignature,
} from 'lucide-react';

interface SettingsPageProps {
  settings: SchoolSettings;
  onSettingsSaved: (updated: SchoolSettings) => void;
  onDataWiped?: () => void;
  onWipeDepartment?: (departmentId: string, departmentName: string) => Promise<void>;
  onNavigateToStudents?: () => void;
  onNavigateToGenerate?: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onSettingsSaved,
  onDataWiped,
  onWipeDepartment,
  onNavigateToStudents,
  onNavigateToGenerate,
}) => {
  const { user: currentUser } = useAuth();
  const [formData, setFormData] = useState<SchoolSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [wipingData, setWipingData] = useState(false);
  const [compressingLogo, setCompressingLogo] = useState(false);
  const [compressingSig, setCompressingSig] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<'general' | 'departments' | 'customizer' | 'users' | 'security'>('general');

  // Department Management State
  const [isAddEditDeptOpen, setIsAddEditDeptOpen] = useState(false);
  const [deptToEdit, setDeptToEdit] = useState<Department | null>(null);
  const [deletingDeptId, setDeletingDeptId] = useState<string | null>(null);
  const [showPinMap, setShowPinMap] = useState<Record<string, boolean>>({});

  // User Management State
  const [usersList, setUsersList] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserUsername, setNewUserUsername] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('Staff123');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<'admin' | 'staff'>('staff');
  const [userActionLoading, setUserActionLoading] = useState(false);

  // Password Reset Modal State
  const [resetTargetUser, setResetTargetUser] = useState<User | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');

  useEffect(() => {
    setFormData(settings);
  }, [settings]);

  const currentDepts =
    formData.departments && formData.departments.length > 0
      ? formData.departments
      : PRELOADED_DEPARTMENTS;

  const handleOpenAddDept = () => {
    setDeptToEdit(null);
    setIsAddEditDeptOpen(true);
  };

  const handleOpenEditDept = (dept: Department) => {
    setDeptToEdit(dept);
    setIsAddEditDeptOpen(true);
  };

  const handleSaveDept = async (savedDept: Department) => {
    const existingIndex = currentDepts.findIndex((d) => d.id === savedDept.id);
    let updatedDepts: Department[];
    if (existingIndex >= 0) {
      updatedDepts = currentDepts.map((d) => (d.id === savedDept.id ? savedDept : d));
    } else {
      updatedDepts = [...currentDepts, savedDept];
    }
    const updatedSettings: SchoolSettings = {
      ...formData,
      departments: updatedDepts,
    };
    try {
      await firebaseDbService.saveSettings(updatedSettings);
      setFormData(updatedSettings);
      onSettingsSaved(updatedSettings);
      setMessage({
        type: 'success',
        text: `Department "${savedDept.name}" saved successfully with custom logo and credentials!`,
      });
    } catch (err) {
      console.error('Error saving department:', err);
      setMessage({
        type: 'error',
        text: 'Failed to save department configuration.',
      });
    }
  };

  const handleDeleteDept = async (dept: Department) => {
    if (dept.isDefault) {
      alert('Default system departments cannot be deleted, but you can freely edit their name, designation, address, and logo.');
      return;
    }
    if (!window.confirm(`Are you sure you want to remove department "${dept.name}"?`)) {
      return;
    }
    setDeletingDeptId(dept.id);
    try {
      const updatedDepts = currentDepts.filter((d) => d.id !== dept.id);
      const updatedSettings: SchoolSettings = {
        ...formData,
        departments: updatedDepts,
      };
      await firebaseDbService.saveSettings(updatedSettings);
      setFormData(updatedSettings);
      onSettingsSaved(updatedSettings);
      setMessage({
        type: 'success',
        text: `Department "${dept.name}" removed successfully.`,
      });
    } catch (err) {
      console.error('Error deleting department:', err);
      setMessage({
        type: 'error',
        text: 'Failed to delete department.',
      });
    } finally {
      setDeletingDeptId(null);
    }
  };

  const toggleShowPin = (deptId: string) => {
    setShowPinMap((prev) => ({ ...prev, [deptId]: !prev[deptId] }));
  };

  // Load Users when User Management tab is selected
  const loadUsers = async () => {
    setLoadingUsers(true);
    try {
      const list = await firebaseDbService.getUsers();
      setUsersList(list);
    } catch (err) {
      console.error('Error loading users:', err);
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'users' && currentUser?.role === 'admin') {
      loadUsers();
    }
  }, [activeTab, currentUser]);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCompressingLogo(true);
      try {
        // If file is already under 600KB, read directly as data URL to preserve exact raw bytes, colors & alpha channel
        if (file.size < 600000) {
          const reader = new FileReader();
          reader.onload = (readEvt) => {
            if (typeof readEvt.target?.result === 'string') {
              setFormData((prev) => ({ ...prev, logo_url: readEvt.target!.result as string }));
            }
            setCompressingLogo(false);
          };
          reader.readAsDataURL(file);
          return;
        }
        const compressed = await compressAndResizeImage(file, 800, 800, 1.0);
        setFormData((prev) => ({ ...prev, logo_url: compressed }));
      } catch (err) {
        console.error('Logo processing error:', err);
        setMessage({ type: 'error', text: 'Could not process logo image. Please try another image.' });
      } finally {
        setCompressingLogo(false);
      }
    }
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCompressingSig(true);
      try {
        const compressed = await compressAndResizeImage(file, 500, 200, 0.85);
        setFormData((prev) => ({ ...prev, signature_url: compressed }));
      } catch (err) {
        console.error('Signature processing error:', err);
        setMessage({ type: 'error', text: 'Could not process signature image. Please try another image.' });
      } finally {
        setCompressingSig(false);
      }
    }
  };

  const handleRemoveLogo = () => {
    setFormData((prev) => ({ ...prev, logo_url: '' }));
  };

  const handleRemoveSignature = () => {
    setFormData((prev) => ({ ...prev, signature_url: '' }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const saved = await firebaseDbService.saveSettings(formData);
      onSettingsSaved(saved);
      setMessage({ type: 'success', text: 'School settings saved successfully to Firebase Firestore!' });
    } catch (err: unknown) {
      console.error('Settings save error:', err);
      let errorMsg = 'Failed to update school settings.';
      if (err instanceof Error && err.message.includes('exceeds the maximum allowed size')) {
        errorMsg = 'Images are too large. Please upload smaller image files.';
      }
      setMessage({ type: 'error', text: errorMsg });
    } finally {
      setSaving(false);
    }
  };

  // User Management Handlers
  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserEmail || !newUserName) return;
    setUserActionLoading(true);
    try {
      const created = await firebaseDbService.createUser({
        email: newUserEmail,
        username: newUserUsername || newUserEmail.split('@')[0],
        password: newUserPassword || 'Staff123',
        name: newUserName,
        role: newUserRole,
      });
      setUsersList((prev) => [...prev, created]);
      setNewUserEmail('');
      setNewUserUsername('');
      setNewUserPassword('Staff123');
      setNewUserName('');
      setNewUserRole('staff');
      setIsAddUserOpen(false);
      setMessage({ type: 'success', text: `Authorized user "${created.name}" created successfully with password.` });
    } catch (err) {
      console.error('Create user error:', err);
      setMessage({ type: 'error', text: 'Failed to add user.' });
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleSaveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTargetUser || !resetPasswordVal.trim()) return;
    setUserActionLoading(true);
    try {
      await firebaseDbService.updateUserPassword(resetTargetUser.id, resetPasswordVal.trim());
      setUsersList((prev) =>
        prev.map((u) => (u.id === resetTargetUser.id ? { ...u, password: resetPasswordVal.trim() } : u))
      );
      setMessage({
        type: 'success',
        text: `Password for ${resetTargetUser.name} updated successfully.`,
      });
      setResetTargetUser(null);
      setResetPasswordVal('');
    } catch (err) {
      console.error('Update password error:', err);
      setMessage({ type: 'error', text: 'Failed to update user password.' });
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleToggleStatus = async (user: User) => {
    const nextStatus = user.status === 'deactivated' ? 'active' : 'deactivated';
    setUserActionLoading(true);
    try {
      await firebaseDbService.toggleUserStatus(user.id, nextStatus);
      setUsersList((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
      );
      setMessage({
        type: 'success',
        text: `User ${user.name} is now ${nextStatus === 'active' ? 'Activated' : 'Deactivated'}.`,
      });
    } catch (err) {
      console.error('Toggle status error:', err);
      setMessage({ type: 'error', text: 'Failed to update user status.' });
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleToggleRole = async (user: User) => {
    const nextRole = user.role === 'admin' ? 'staff' : 'admin';
    setUserActionLoading(true);
    try {
      await firebaseDbService.updateUserRole(user.id, nextRole);
      setUsersList((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, role: nextRole } : u))
      );
      setMessage({
        type: 'success',
        text: `User ${user.name} role changed to ${nextRole.toUpperCase()}.`,
      });
    } catch (err) {
      console.error('Toggle role error:', err);
      setMessage({ type: 'error', text: 'Failed to update user role.' });
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (user.id === currentUser?.id || user.email === 'admin@jijamata.edu.in') {
      setMessage({ type: 'error', text: 'Cannot delete primary root administrator.' });
      return;
    }
    if (!window.confirm(`Are you sure you want to remove authorized user "${user.name}"?`)) return;

    setUserActionLoading(true);
    try {
      await firebaseDbService.deleteUser(user.id);
      setUsersList((prev) => prev.filter((u) => u.id !== user.id));
      setMessage({ type: 'success', text: `Authorized user ${user.name} removed.` });
    } catch (err) {
      console.error('Delete user error:', err);
      setMessage({ type: 'error', text: 'Failed to delete user.' });
    } finally {
      setUserActionLoading(false);
    }
  };

  const handleWipeDepartment = async (departmentId: string, departmentName: string) => {
    setWipingData(true);
    setMessage(null);
    try {
      if (onWipeDepartment) {
        await onWipeDepartment(departmentId, departmentName);
      } else {
        await firebaseDbService.wipeDepartmentData(departmentId, '2026-27');
      }
      setMessage({
        type: 'success',
        text: `Clean Slate reset complete for "${departmentName}"! Students and certificate records were cleared, and sequence counter was reset to #001 for 2026-27.`,
      });
    } catch (err) {
      console.error('Wipe department error:', err);
      setMessage({ type: 'error', text: `Failed to wipe records for "${departmentName}".` });
      throw err;
    } finally {
      setWipingData(false);
    }
  };

  // Role-Based Access Control (RBAC) Guard for non-admin staff
  if (currentUser?.role !== 'admin') {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-xs text-center space-y-6">
          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto border border-amber-200 shadow-xs">
            <Lock className="w-8 h-8 text-amber-700" />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-100 text-amber-900 border border-amber-200 rounded-full text-xs font-bold uppercase tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
              <span>Administrator Authority Required</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900">
              Settings & Configuration Access Restricted
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              Role-Based Access Control (RBAC) enforces that only accounts with the{' '}
              <strong className="text-slate-900 font-bold">Administrator role</strong> have full authority to modify
              school profiles, emblem logos, signatures, watermarks, user accounts, and security configurations.
            </p>
          </div>

          {/* Current User Role Identity Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-left text-xs space-y-2.5 max-w-md mx-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">Logged-in Account:</span>
              <span className="font-bold text-slate-900">{currentUser?.name || 'Staff Member'}</span>
            </div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500 font-medium">Official Email:</span>
              <span className="font-mono text-slate-700">{currentUser?.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 font-medium">Assigned Role:</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-blue-50 text-blue-800 border border-blue-200 rounded-md font-bold uppercase tracking-wider text-[11px]">
                Staff (Restricted)
              </span>
            </div>
          </div>

          {/* RBAC Authority Comparison */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left max-w-2xl mx-auto text-xs pt-2">
            <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Your Staff Authority:</span>
              </div>
              <ul className="text-[11px] text-emerald-900 space-y-1.5 list-disc list-inside font-medium">
                <li>Search, filter & view student profiles</li>
                <li>Add new admissions & edit student records</li>
                <li>Generate sequential Bonafide Certificates</li>
                <li>Download PDF & print official certificates</li>
              </ul>
            </div>

            <div className="p-4 bg-slate-100/80 border border-slate-200 rounded-2xl space-y-2 text-slate-600">
              <div className="flex items-center gap-1.5 font-bold text-slate-800">
                <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                <span>Admin Only Authority:</span>
              </div>
              <ul className="text-[11px] text-slate-600 space-y-1.5 list-disc list-inside">
                <li>School name, address & prefix configuration</li>
                <li>Emblem logo & principal signature updates</li>
                <li>User management, role assignment & revocation</li>
                <li>Security audit, collection tests & resets</li>
              </ul>
            </div>
          </div>

          {/* Quick Navigation for Staff */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            {onNavigateToStudents && (
              <button
                type="button"
                onClick={onNavigateToStudents}
                className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <span>Go to Student Records</span>
                <span>&rarr;</span>
              </button>
            )}
            {onNavigateToGenerate && (
              <button
                type="button"
                onClick={onNavigateToGenerate}
                className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded-xl text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
              >
                <span>Issue Bonafide Certificate</span>
                <span>&rarr;</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 border border-slate-200 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <SettingsIcon className="w-6 h-6 text-slate-800" />
            <span>School Settings & Security</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure school profile, signatures, watermark, authorized staff access, and database security.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'general'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <School className="w-3.5 h-3.5" />
            <span>School Profile</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('departments')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'departments'
                ? 'bg-white text-indigo-900 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Building2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Departments & Campuses</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('customizer')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'customizer'
                ? 'bg-white text-amber-700 shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sliders className="w-3.5 h-3.5 text-amber-600" />
            <span>Certificate Customizer</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'users'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UsersIcon className="w-3.5 h-3.5 text-blue-600" />
            <span>User Management</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`px-3 py-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 shrink-0 ${
              activeTab === 'security'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Security Audit</span>
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl text-xs font-medium border flex items-center gap-2.5 ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
              : 'bg-amber-50 text-amber-900 border-amber-200'
          }`}
        >
          {message.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Tab 1: General School Details */}
      {activeTab === 'general' && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* General School Info */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <School className="w-4 h-4 text-slate-600" />
              <span>School Header Configuration</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* School Name */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Official School Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.school_name}
                  onChange={(e) => setFormData({ ...formData, school_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm outline-none font-semibold transition"
                />
              </div>

              {/* Address */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  School Address & District
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm outline-none transition"
                />
              </div>

              {/* Current Academic Year */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Current Academic Year
                </label>
                <input
                  type="text"
                  required
                  value={formData.academic_year}
                  onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                  placeholder="2026-27"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm outline-none transition font-semibold"
                />
              </div>

              {/* Certificate Prefix */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Certificate Prefix
                </label>
                <input
                  type="text"
                  required
                  value={formData.certificate_prefix}
                  onChange={(e) => setFormData({ ...formData, certificate_prefix: e.target.value })}
                  placeholder="BON"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm outline-none font-mono uppercase transition"
                />
              </div>

              {/* Principal / Signatory Name (Optional) */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Principal / Signatory Name (Optional)
                </label>
                <input
                  type="text"
                  value={formData.principal_name || ''}
                  onChange={(e) => setFormData({ ...formData, principal_name: e.target.value })}
                  placeholder="e.g. Shri. S. R. Patil (Leave blank for Designation + Department format)"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm outline-none transition"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Optional. If omitted or blank, the certificate signature footer will cleanly render the standard <strong>Designation + Department</strong> layout.
                </p>
              </div>

              {/* Signatory Designation */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                  Signatory Designation
                </label>
                <input
                  type="text"
                  value={formData.designation || 'PRINCIPAL / HEAD MASTER'}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                  placeholder="PRINCIPAL / HEAD MASTER"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 text-sm outline-none uppercase font-semibold transition"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Rendered in 10pt bold uppercase text directly underneath the signature line.
                </p>
              </div>
            </div>
          </div>

          {/* School Logo & Signature Uploads */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-slate-600" />
              <span>School Emblem & Principal Signature</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* School Logo */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  School Emblem / Logo
                </label>
                
                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 flex items-center gap-4">
                  {compressingLogo ? (
                    <div className="w-20 h-20 bg-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-600 gap-1 shrink-0">
                      <Loader2 className="w-5 h-5 animate-spin text-slate-800" />
                      <span className="text-[9px] font-bold">Optimizing</span>
                    </div>
                  ) : formData.logo_url ? (
                    <div className="w-20 h-20 sm:w-22 sm:h-22 bg-white border border-slate-200 rounded-xl flex items-center justify-center p-2 shrink-0 shadow-2xs">
                      <img
                        src={formData.logo_url}
                        alt="Logo preview"
                        className="w-full h-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  ) : (
                    <div className="w-20 h-20 bg-slate-200 rounded-xl flex items-center justify-center text-slate-500 font-bold text-xs shrink-0">
                      No Logo
                    </div>
                  )}

                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{formData.logo_url ? 'Replace Logo' : 'Upload Logo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          disabled={compressingLogo}
                          className="hidden"
                        />
                      </label>

                      {formData.logo_url && (
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs font-medium transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}

                      {formData.logo_url !== DEFAULT_LOGO_DATA_URL && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, logo_url: DEFAULT_LOGO_DATA_URL }))}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 border border-amber-300 text-amber-900 hover:bg-amber-100 rounded-lg text-xs font-medium transition cursor-pointer"
                          title="Restore the official transparent school emblem"
                        >
                          <RefreshCw className="w-3 h-3 text-amber-700" />
                          <span>Default Emblem</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500">Auto-compressed for fast loading and clear A4 prints</p>
                  </div>
                </div>
              </div>

              {/* Principal Signature */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Principal Signature Image
                </label>
                
                <div className="p-4 border border-slate-200 rounded-xl bg-slate-50 flex items-center gap-4">
                  {compressingSig ? (
                    <div className="w-24 h-12 bg-slate-200 rounded-lg flex flex-col items-center justify-center text-slate-600 gap-1">
                      <Loader2 className="w-4 h-4 animate-spin text-slate-800" />
                      <span className="text-[9px] font-bold">Optimizing</span>
                    </div>
                  ) : formData.signature_url ? (
                    <img
                      src={formData.signature_url}
                      alt="Signature preview"
                      className="w-24 h-12 object-contain rounded-lg border border-slate-300 bg-white p-1"
                    />
                  ) : (
                    <div className="w-24 h-12 bg-slate-200 rounded-lg flex items-center justify-center text-slate-500 font-bold text-xs">
                      No Signature
                    </div>
                  )}

                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold cursor-pointer transition">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{formData.signature_url ? 'Replace Signature' : 'Upload Signature'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleSignatureUpload}
                          disabled={compressingSig}
                          className="hidden"
                        />
                      </label>

                      {formData.signature_url && (
                        <button
                          type="button"
                          onClick={handleRemoveSignature}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-lg text-xs font-medium transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-500">Auto-optimized for official Bonafide certificates</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Watermark Settings */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-slate-700" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Certificate Watermark Settings
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Adds a subtle school logo watermark behind certificate text on A4 sheets
                  </p>
                </div>
              </div>

              {/* Master Enable / Disable Toggle */}
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-slate-700">
                  Enable Watermark:
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      watermark_enabled: formData.watermark_enabled === false ? true : false,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    formData.watermark_enabled !== false ? 'bg-slate-900' : 'bg-slate-300'
                  }`}
                  role="switch"
                  aria-checked={formData.watermark_enabled !== false}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                      formData.watermark_enabled !== false ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded ${
                    formData.watermark_enabled !== false
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500 border border-slate-200'
                  }`}
                >
                  {formData.watermark_enabled !== false ? 'ON' : 'OFF'}
                </span>
              </div>
            </div>

            {formData.watermark_enabled !== false && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <div className="space-y-4">
                  {/* Watermark Opacity */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5" />
                        <span>Watermark Opacity:</span>
                      </label>
                      <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                        {typeof formData.watermark_opacity === 'number'
                          ? formData.watermark_opacity
                          : 10}%
                      </span>
                    </div>

                    <input
                      type="range"
                      min="1"
                      max="40"
                      step="1"
                      value={
                        typeof formData.watermark_opacity === 'number'
                          ? formData.watermark_opacity
                          : 10
                      }
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          watermark_opacity: parseInt(e.target.value, 10),
                        })
                      }
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-slate-900"
                    />

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-500">Presets:</span>
                      {[5, 10, 15, 20].map((preset) => {
                        const currentOpacity =
                          typeof formData.watermark_opacity === 'number'
                            ? formData.watermark_opacity
                            : 10;
                        const isSelected = currentOpacity === preset;
                        return (
                          <button
                            key={preset}
                            type="button"
                            onClick={() =>
                              setFormData({ ...formData, watermark_opacity: preset })
                            }
                            className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition cursor-pointer ${
                              isSelected
                                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {preset}% {preset === 10 ? '(Default)' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Watermark Size */}
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Watermark Size
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'small', label: 'Small', desc: '~35% Width' },
                        { id: 'medium', label: 'Medium', desc: '~50% Width (Default)' },
                        { id: 'large', label: 'Large', desc: '~70% Width' },
                      ].map((sizeOption) => {
                        const currentSize = formData.watermark_size || 'medium';
                        const isSelected = currentSize === sizeOption.id;
                        return (
                          <button
                            key={sizeOption.id}
                            type="button"
                            onClick={() =>
                              setFormData({
                                ...formData,
                                watermark_size: sizeOption.id as 'small' | 'medium' | 'large',
                              })
                            }
                            className={`p-2.5 rounded-xl border text-center transition cursor-pointer flex flex-col items-center justify-center ${
                              isSelected
                                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <span className="text-xs font-bold">{sizeOption.label}</span>
                            <span
                              className={`text-[9px] mt-0.5 ${
                                isSelected ? 'text-slate-300' : 'text-slate-500'
                              }`}
                            >
                              {sizeOption.desc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Output Channels: PDF & Printing Toggles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="p-3 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileDown className="w-4 h-4 text-slate-600" />
                        <div>
                          <span className="block text-xs font-bold text-slate-800">
                            Show in PDF
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            Included in PDF exports
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            watermark_show_in_pdf:
                              formData.watermark_show_in_pdf === false ? true : false,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          formData.watermark_show_in_pdf !== false
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-500 border-slate-200'
                        }`}
                      >
                        {formData.watermark_show_in_pdf !== false ? 'ON' : 'OFF'}
                      </button>
                    </div>

                    <div className="p-3 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Printer className="w-4 h-4 text-slate-600" />
                        <div>
                          <span className="block text-xs font-bold text-slate-800">
                            Show when Printing
                          </span>
                          <span className="block text-[10px] text-slate-500">
                            Visible on paper prints
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            watermark_show_in_print:
                              formData.watermark_show_in_print === false ? true : false,
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          formData.watermark_show_in_print !== false
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-500 border-slate-200'
                        }`}
                      >
                        {formData.watermark_show_in_print !== false ? 'ON' : 'OFF'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Simulated Preview */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Live Watermark Appearance Preview
                  </label>
                  <div className="relative h-64 sm:h-72 border border-slate-300 rounded-xl bg-white p-4 overflow-hidden flex flex-col justify-between select-none shadow-xs">
                    {formData.logo_url ? (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
                        <img
                          src={formData.logo_url}
                          alt="Watermark Simulation"
                          className={`object-contain ${
                            (formData.watermark_size || 'medium') === 'small'
                              ? 'w-24'
                              : (formData.watermark_size || 'medium') === 'large'
                              ? 'w-44'
                              : 'w-32'
                          }`}
                          style={{
                            opacity:
                              Math.max(
                                1,
                                typeof formData.watermark_opacity === 'number'
                                  ? formData.watermark_opacity
                                  : 10
                              ) / 100,
                            transform: `rotate(${
                              typeof formData.watermark_rotation === 'number'
                                ? formData.watermark_rotation
                                : 0
                            }deg)`,
                          }}
                        />
                      </div>
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-300 text-xs italic">
                        Upload a logo above to preview watermark
                      </div>
                    )}

                    <div className="relative z-10 space-y-2 text-center border-b border-slate-200 pb-2">
                      <div className="text-[10px] font-bold uppercase text-slate-600">
                        {formData.school_name || 'Jijamata Madhyamik Vidyalaya'}
                      </div>
                      <div className="inline-block bg-slate-900 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded">
                        BONAFIDE CERTIFICATE
                      </div>
                    </div>

                    <div className="relative z-10 text-[10px] text-justify leading-relaxed text-slate-800 space-y-1.5 px-2">
                      <p>
                        This is to certify that{' '}
                        <strong className="font-bold underline text-slate-900">
                          Aarav Rahul Deshmukh
                        </strong>
                        , bearing G.R. No. <span className="font-mono font-bold">GR-1001</span>, is a
                        bona fide student of this school.
                      </p>
                    </div>

                    <div className="relative z-10 flex items-center justify-between text-[9px] text-slate-600 pt-2 border-t border-slate-200">
                      <span>Seal: Sarati</span>
                      <span className="font-bold text-slate-900">
                        {formData.principal_name || 'Principal'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Submit Action */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Saving Changes...' : 'Save School Settings'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Departments & Campuses (Multi-Department Management) */}
      {activeTab === 'departments' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <span>Institutional Departments & Multi-Campus Registry</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure department-specific headers, campus addresses, signatory designations, unique emblems, and 4-digit clerk login PINs.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddDept}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Department</span>
              </button>
            </div>

            {/* Department Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentDepts.map((dept) => (
                <div
                  key={dept.id}
                  className="bg-slate-50/70 border border-slate-200 rounded-2xl p-5 hover:border-slate-300 transition shadow-2xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    {/* Header Row: Logo, Name & Badge */}
                    <div className="flex items-start gap-3">
                      {dept.logoUrl || formData.logo_url ? (
                        <img
                          src={dept.logoUrl || formData.logo_url}
                          alt={`${dept.name} Logo`}
                          className="w-12 h-12 object-contain bg-white rounded-xl p-1 border border-slate-200 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-base shrink-0 border border-indigo-200">
                          {dept.prefix || 'DEPT'}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-xs font-bold text-slate-900 leading-snug">
                            {dept.name}
                          </h4>
                          <span
                            className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                              dept.isDefault
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                            }`}
                          >
                            {dept.isDefault ? 'Default' : 'Custom'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-1">
                          <span className="bg-amber-100/70 text-amber-900 px-1.5 py-0.5 rounded font-bold">
                            Prefix: {dept.prefix}
                          </span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600">ID: {dept.id}</span>
                        </div>
                      </div>
                    </div>

                    {/* Metadata summary */}
                    <div className="space-y-1.5 text-xs text-slate-700 pt-1 border-t border-slate-200/60">
                      <div className="flex items-start gap-2">
                        <FileSignature className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                        <span className="text-slate-600">
                          Signatory:{' '}
                          <strong className="text-slate-900 font-medium">
                            {dept.designation || 'PRINCIPAL / HEAD MASTER'}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                        <span className="text-slate-600 truncate">
                          Address: {dept.address || 'Campus Address not set'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-2">
                          <KeyRound className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="text-slate-600">Access PIN:</span>
                          <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
                            {showPinMap[dept.id] ? dept.pin || '5577' : '••••'}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleShowPin(dept.id)}
                            className="text-slate-400 hover:text-slate-600 p-0.5"
                            title={showPinMap[dept.id] ? 'Hide PIN' : 'Show PIN'}
                          >
                            {showPinMap[dept.id] ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/60">
                    <button
                      type="button"
                      onClick={() => handleOpenEditDept(dept)}
                      className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-slate-600" />
                      <span>Edit Details & Logo</span>
                    </button>

                    {!dept.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleDeleteDept(dept)}
                        disabled={deletingDeptId === dept.id}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        title="Delete custom department"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Certificate Customizer & Live Typography Controls */}
      {activeTab === 'customizer' && (
        <CertificateCustomizerPanel
          settings={formData}
          onSaveSettings={async (updatedSettings) => {
            setSaving(true);
            try {
              await firebaseDbService.saveSettings(updatedSettings);
              setFormData(updatedSettings);
              onSettingsSaved(updatedSettings);
              setMessage({
                type: 'success',
                text: 'Certificate Customizer settings saved successfully!',
              });
            } catch (err) {
              console.error('Error saving customizer settings:', err);
              setMessage({
                type: 'error',
                text: 'Failed to save certificate layout settings.',
              });
            } finally {
              setSaving(false);
            }
          }}
        />
      )}

      {/* Tab 3: User Management (Admin Only RBAC) */}
      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <UsersIcon className="w-4 h-4 text-blue-600" />
                  <span>Authorized Staff & Administrator Accounts</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Manage school staff accounts, assign roles, and revoke/deactivate access.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={loadUsers}
                  disabled={loadingUsers}
                  className="p-2 border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-600 transition"
                  title="Refresh users"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingUsers ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(true)}
                  className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add Authorized User</span>
                </button>
              </div>
            </div>

            {/* Add User Modal / Inline Form */}
            {isAddUserOpen && (
              <form
                onSubmit={handleAddUser}
                className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <UserPlus className="w-4 h-4 text-slate-700" />
                    <span>Authorize New Staff Member</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsAddUserOpen(false)}
                    className="text-slate-400 hover:text-slate-600 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Staff Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserName}
                      onChange={(e) => {
                        setNewUserName(e.target.value);
                        if (!newUserUsername) {
                          const suggested = e.target.value.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
                          setNewUserUsername(suggested);
                        }
                      }}
                      placeholder="e.g. Ramesh Pawar"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserUsername}
                      onChange={(e) => setNewUserUsername(e.target.value.toLowerCase().trim())}
                      placeholder="e.g. ramesh"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Official Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={newUserEmail}
                      onChange={(e) => setNewUserEmail(e.target.value)}
                      placeholder="ramesh@jijamata.edu.in"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Initial Password *
                    </label>
                    <input
                      type="text"
                      required
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      placeholder="e.g. Staff123"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Role & Authority *
                    </label>
                    <select
                      value={newUserRole}
                      onChange={(e) => setNewUserRole(e.target.value as 'admin' | 'staff')}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold outline-none focus:ring-2 focus:ring-slate-900"
                    >
                      <option value="staff">Staff (Issue Bonafide)</option>
                      <option value="admin">Administrator (Full Control)</option>
                    </select>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsAddUserOpen(false)}
                    className="px-3.5 py-1.5 border border-slate-300 bg-white text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={userActionLoading}
                    className="px-4 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{userActionLoading ? 'Authorizing...' : 'Authorize User'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Password Reset Modal */}
            {resetTargetUser && (
              <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-sm w-full p-6 space-y-4">
                  <div className="flex items-center gap-2 text-slate-900">
                    <KeyRound className="w-5 h-5 text-amber-600" />
                    <h4 className="font-bold text-sm">Change Password for {resetTargetUser.name}</h4>
                  </div>
                  <p className="text-xs text-slate-600">
                    Set a new login password for user <strong className="font-mono text-slate-900">{resetTargetUser.email}</strong>.
                  </p>
                  <form onSubmit={handleSaveNewPassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        New Password
                      </label>
                      <input
                        type="text"
                        required
                        value={resetPasswordVal}
                        onChange={(e) => setResetPasswordVal(e.target.value)}
                        placeholder="Enter new password (e.g. Pawar@2026)"
                        className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-xs font-mono outline-none focus:ring-2 focus:ring-slate-900"
                        autoFocus
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setResetTargetUser(null);
                          setResetPasswordVal('');
                        }}
                        className="px-3.5 py-1.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={userActionLoading || !resetPasswordVal.trim()}
                        className="px-4 py-1.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition disabled:opacity-50"
                      >
                        {userActionLoading ? 'Saving...' : 'Update Password'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Users Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 bg-slate-50">
                    <th className="py-3 px-4 rounded-l-xl">Staff User</th>
                    <th className="py-3 px-4">Username / Login</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Account Status</th>
                    <th className="py-3 px-4 text-right rounded-r-xl">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {usersList.map((usr) => {
                    const isSelf = usr.id === currentUser?.id || usr.email === currentUser?.email;
                    const isDeactivated = usr.status === 'deactivated';
                    const displayUsername = usr.username || usr.email.split('@')[0];

                    return (
                      <tr key={usr.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 flex items-center gap-2">
                            <span>{usr.name}</span>
                            {isSelf && (
                              <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded font-normal">
                                (You)
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 font-mono text-[11px]">{usr.email}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-800 rounded-md font-mono text-xs">
                            @{displayUsername}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              usr.role === 'admin'
                                ? 'bg-amber-100 text-amber-900 border border-amber-200'
                                : 'bg-blue-100 text-blue-900 border border-blue-200'
                            }`}
                          >
                            {usr.role === 'admin' ? (
                              <KeyRound className="w-3 h-3 text-amber-700" />
                            ) : (
                              <UsersIcon className="w-3 h-3 text-blue-700" />
                            )}
                            <span>{usr.role}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              isDeactivated
                                ? 'bg-red-100 text-red-800 border border-red-200'
                                : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            }`}
                          >
                            {isDeactivated ? (
                              <>
                                <XCircle className="w-3 h-3 text-red-600" />
                                <span>Deactivated</span>
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Active</span>
                              </>
                            )}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Set Password */}
                            <button
                              type="button"
                              onClick={() => {
                                setResetTargetUser(usr);
                                setResetPasswordVal(usr.password || '');
                              }}
                              className="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold transition flex items-center gap-1"
                              title="Change user password"
                            >
                              <KeyRound className="w-3 h-3 text-amber-600" />
                              <span>Password</span>
                            </button>

                            {/* Toggle Role */}
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleToggleRole(usr)}
                                disabled={userActionLoading}
                                className="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-[11px] font-semibold transition"
                                title={`Change role to ${usr.role === 'admin' ? 'Staff' : 'Admin'}`}
                              >
                                {usr.role === 'admin' ? 'Set Staff' : 'Set Admin'}
                              </button>
                            )}

                            {/* Toggle Status */}
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(usr)}
                                disabled={userActionLoading}
                                className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                                  isDeactivated
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                    : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                }`}
                              >
                                {isDeactivated ? 'Activate' : 'Deactivate'}
                              </button>
                            )}

                            {/* Delete */}
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(usr)}
                                disabled={userActionLoading}
                                className="p-1 text-slate-400 hover:text-red-600 rounded-lg transition"
                                title="Remove User"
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
          </div>
        </div>
      )}

      {/* Tab 3: Security & Database Audit */}
      {activeTab === 'security' && (
        <SecurityAudit
          departments={currentDepts}
          onWipeDepartment={handleWipeDepartment}
          wipingData={wipingData}
        />
      )}

      {/* Add / Edit Department Modal */}
      <AddEditDepartmentModal
        isOpen={isAddEditDeptOpen}
        onClose={() => setIsAddEditDeptOpen(false)}
        onSave={handleSaveDept}
        departmentToEdit={deptToEdit}
        existingDepartments={currentDepts}
      />
    </div>
  );
};
