import React, { useState, useEffect, useRef } from 'react';
import { Department } from '../types';
import { compressAndResizeImage } from '../lib/imageUtils';
import { SEC_JR_CLASSES, COLLEGE_CLASSES } from '../constants/departments';
import {
  Building2,
  X,
  Upload,
  Image as ImageIcon,
  KeyRound,
  ShieldCheck,
  Check,
  AlertCircle,
  Trash2,
  School,
  FileText,
  Loader2,
  Tag,
} from 'lucide-react';

interface AddEditDepartmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (department: Department) => Promise<void> | void;
  onSaveDepartment?: (department: Department) => Promise<void> | void;
  departmentToEdit?: Department | null;
  existingDepartments?: Department[];
  currentAcademicYear?: string;
  defaultLogoUrl?: string;
}

const COMMON_DESIGNATIONS = [
  'PRINCIPAL / HEAD MASTER',
  'PRINCIPAL',
  'HEAD MASTER / HEAD MISTRESS',
  'HEAD MASTER',
  'HEAD MISTRESS',
  'DIRECTOR',
  'OFFICIATING PRINCIPAL',
  'VICE PRINCIPAL',
];

export const AddEditDepartmentModal: React.FC<AddEditDepartmentModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onSaveDepartment,
  departmentToEdit,
  existingDepartments = [],
  currentAcademicYear = '2026-27',
  defaultLogoUrl = '',
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [shortCode, setShortCode] = useState('');
  const [prefix, setPrefix] = useState('');
  const [designation, setDesignation] = useState('PRINCIPAL / HEAD MASTER');
  const [address, setAddress] = useState('Tal - Indapur, Dist - Pune 413103');
  const [pin, setPin] = useState('5577');
  const [logoUrl, setLogoUrl] = useState('');
  const [classesInput, setClassesInput] = useState('');

  const [compressingLogo, setCompressingLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (departmentToEdit) {
      setName(departmentToEdit.name || '');
      // Try to deduce shortCode from prefix or id
      const p = departmentToEdit.prefix || '';
      setPrefix(p);
      const codeMatch = p.match(/^BON\/([A-Z0-9]+)\//i);
      setShortCode(codeMatch ? codeMatch[1] : departmentToEdit.id.toUpperCase());
      setDesignation(departmentToEdit.designation || 'PRINCIPAL');
      setAddress(departmentToEdit.address || 'Tal - Indapur, Dist - Pune 413103');
      setPin(departmentToEdit.pin || '5577');
      setLogoUrl(departmentToEdit.logoUrl || '');
      if (departmentToEdit.classes && departmentToEdit.classes.length > 0) {
        setClassesInput(departmentToEdit.classes.join(', '));
      } else if (departmentToEdit.id === 'college') {
        setClassesInput(COLLEGE_CLASSES.filter((c) => c !== 'Other').join(', '));
      } else if (departmentToEdit.id === 'sec_jr') {
        setClassesInput(SEC_JR_CLASSES.join(', '));
      } else {
        setClassesInput('');
      }
    } else {
      setName('');
      setShortCode('');
      setPrefix(`BON/DEPT/${currentAcademicYear}/`);
      setDesignation('HEAD MASTER / HEAD MISTRESS');
      setAddress('Tal - Indapur, Dist - Pune 413103');
      setPin('5577');
      setLogoUrl('');
      setClassesInput(SEC_JR_CLASSES.join(', '));
    }
    setError(null);
  }, [departmentToEdit, isOpen, currentAcademicYear]);

  // When short code changes, automatically update prefix suggestion if user hasn't heavily customized it
  const handleShortCodeChange = (codeVal: string) => {
    const cleanCode = codeVal.toUpperCase().replace(/[^A-Z0-9]/g, '');
    setShortCode(cleanCode);
    if (cleanCode) {
      setPrefix(`BON/${cleanCode}/${currentAcademicYear}/`);
    } else {
      setPrefix(`BON/DEPT/${currentAcademicYear}/`);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please upload a valid image file (PNG, JPG, SVG, WebP).');
      return;
    }

    setCompressingLogo(true);
    setError(null);

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const rawDataUrl = evt.target?.result as string;
      try {
        // Compress & resize to 400x400 max for crystal-clear 300DPI certificate prints without bloating storage
        const compressed = await compressAndResizeImage(rawDataUrl, 400, 400, 0.88);
        setLogoUrl(compressed);
      } catch (err) {
        console.warn('Image compression fallback:', err);
        setLogoUrl(rawDataUrl);
      } finally {
        setCompressingLogo(false);
      }
    };
    reader.onerror = () => {
      setError('Failed to read image file.');
      setCompressingLogo(false);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    if (!cleanName) {
      setError('Department name is required.');
      return;
    }

    const cleanPin = pin.trim() || '5577';
    if (cleanPin.length < 4) {
      setError('Access PIN must be at least 4 digits (e.g. 5577).');
      return;
    }

    let cleanPrefix = prefix.trim().toUpperCase();
    if (!cleanPrefix) {
      const code = shortCode.trim().toUpperCase() || 'DEPT';
      cleanPrefix = `BON/${code}/${currentAcademicYear}/`;
    }
    if (!cleanPrefix.endsWith('/')) {
      cleanPrefix += '/';
    }

    // Generate stable ID
    let deptId = departmentToEdit?.id;
    if (!deptId) {
      const baseCode = shortCode.trim().toLowerCase() || cleanName.toLowerCase().replace(/[^a-z0-9]/g, '_');
      deptId = `dept_${baseCode}_${Date.now().toString().slice(-4)}`;
    }

    // Parse classes
    const classesList = classesInput
      .split(',')
      .map((c) => c.trim())
      .filter((c) => c.length > 0);

    const newDepartment: Department = {
      id: deptId,
      name: cleanName,
      address: address.trim() || 'Tal - Indapur, Dist - Pune 413103',
      prefix: cleanPrefix,
      designation: designation.trim() || 'PRINCIPAL',
      pin: cleanPin,
      logoUrl: logoUrl.trim() || undefined,
      academic_year: currentAcademicYear,
      classes: classesList.length > 0 ? classesList : undefined,
      is_default: departmentToEdit?.is_default ?? departmentToEdit?.isDefault ?? false,
      isDefault: departmentToEdit?.is_default ?? departmentToEdit?.isDefault ?? false,
      created_at: departmentToEdit?.created_at || new Date().toISOString(),
    };

    setSaving(true);
    try {
      if (onSave) {
        await onSave(newDepartment);
      } else if (onSaveDepartment) {
        await onSaveDepartment(newDepartment);
      }
      onClose();
    } catch (err: unknown) {
      console.error('Error saving department:', err);
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Failed to save department. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4.5 bg-slate-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center border border-amber-500/40">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">
                {departmentToEdit ? 'Edit Department / Institution' : 'Add New Department / School'}
              </h3>
              <p className="text-xs text-amber-400/90 font-medium">
                Configure isolated student register, certificate prefix & custom logo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="bg-amber-50 border border-amber-200 text-amber-900 p-3.5 rounded-2xl text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Department Name */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Department / Institution Full Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!shortCode && !departmentToEdit) {
                  const words = e.target.value.split(/\s+/).filter(Boolean);
                  if (words.length >= 2) {
                    const initials = words.map((w) => w[0]).join('').toUpperCase().slice(0, 4);
                    setShortCode(initials);
                    setPrefix(`BON/${initials}/${currentAcademicYear}/`);
                  }
                }
              }}
              placeholder="e.g. Jijamata English Medium School, Sarati"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm font-semibold text-slate-900 outline-none transition"
            />
            <p className="text-[11px] text-slate-500">
              Printed on official bonafide certificates and listed in login cards.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Short Code */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Department Code / Abbreviation <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={shortCode}
                onChange={(e) => handleShortCodeChange(e.target.value)}
                placeholder="e.g. JEM or JMV or JM"
                maxLength={8}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 text-sm font-mono font-bold uppercase outline-none transition"
              />
              <p className="text-[10px] text-slate-500">Short code used for certificate sequence numbering</p>
            </div>

            {/* Certificate Prefix */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Certificate Number Format / Prefix <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={prefix}
                onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                placeholder={`BON/JEM/${currentAcademicYear}/`}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 text-sm font-mono font-bold text-amber-800 outline-none transition"
              />
              <p className="text-[10px] text-slate-500">Preview: {prefix || `BON/${shortCode || 'DEPT'}/${currentAcademicYear}/`}001</p>
            </div>

            {/* Signatory Designation */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Signatory Designation <span className="text-red-500">*</span>
              </label>
              <div className="space-y-1.5">
                <input
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="PRINCIPAL / HEAD MASTER"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 text-sm font-bold uppercase text-slate-800 outline-none transition"
                />
                <div className="flex flex-wrap gap-1">
                  {COMMON_DESIGNATIONS.slice(0, 4).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDesignation(d)}
                      className={`text-[10px] px-2 py-0.5 rounded-md border font-semibold transition cursor-pointer ${
                        designation === d
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border-slate-200'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Access PIN */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Department Access PIN <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="e.g. 5577"
                  maxLength={6}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 text-sm font-mono font-bold tracking-widest text-slate-900 outline-none transition"
                />
              </div>
              <p className="text-[10px] text-slate-500">
                Staff 4-digit security PIN for department clerk login.
              </p>
            </div>
          </div>

          {/* Campus Address */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Campus Address & Taluka / District <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="e.g. Sarati, Tal - Indapur, Dist - Pune 413103"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 text-sm text-slate-800 outline-none transition"
            />
          </div>

          {/* Department-Specific Logo Upload */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-600" />
                <label className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Department-Specific Emblem / Logo
                </label>
              </div>
              {logoUrl ? (
                <span className="text-[10px] font-bold px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full">
                  Custom Logo Active
                </span>
              ) : (
                <span className="text-[10px] font-medium text-slate-500">
                  Optional (Uses Trust Logo if empty)
                </span>
              )}
            </div>

            <div className="flex items-center gap-4">
              {compressingLogo ? (
                <div className="w-18 h-18 bg-slate-200 rounded-2xl flex flex-col items-center justify-center text-slate-600 gap-1 shrink-0">
                  <Loader2 className="w-5 h-5 animate-spin text-slate-800" />
                  <span className="text-[9px] font-bold">Compressing</span>
                </div>
              ) : logoUrl ? (
                <div className="w-18 h-18 bg-white border border-slate-300 rounded-2xl flex items-center justify-center p-2 shrink-0 shadow-xs relative group">
                  <img
                    src={logoUrl}
                    alt="Department Logo preview"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                  <button
                    type="button"
                    onClick={() => setLogoUrl('')}
                    className="absolute -top-1.5 -right-1.5 p-1 bg-red-600 text-white rounded-full opacity-90 hover:opacity-100 shadow-xs transition"
                    title="Remove custom logo"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : defaultLogoUrl ? (
                <div className="w-18 h-18 bg-white border border-slate-200 rounded-2xl flex items-center justify-center p-2 shrink-0 opacity-60">
                  <img
                    src={defaultLogoUrl}
                    alt="Default Trust Logo"
                    className="w-full h-full object-contain"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="w-18 h-18 bg-slate-200 rounded-2xl flex items-center justify-center text-slate-500 font-bold text-xs shrink-0">
                  <School className="w-7 h-7 text-slate-400" />
                </div>
              )}

              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={compressingLogo}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer transition shadow-xs disabled:opacity-50"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{logoUrl ? 'Replace Logo' : 'Upload Department Logo'}</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />

                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-medium transition cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Use Trust Default</span>
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 leading-tight">
                  Rendered at the top of certificates issued by this department. High-resolution PNG or JPEG recommended.
                </p>
              </div>
            </div>
          </div>

          {/* Classes / Grade Levels */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                Classes / Streams Offered
              </label>
              <span className="text-[10px] text-slate-500">Comma-separated list</span>
            </div>
            <input
              type="text"
              value={classesInput}
              onChange={(e) => setClassesInput(e.target.value)}
              placeholder="e.g. 1st, 2nd, 3rd, 4th, 5th, 6th, 7th, 8th, 9th, 10th"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-slate-900 text-xs text-slate-800 outline-none transition font-mono"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || compressingLogo}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Saving Department...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-emerald-400" />
                  <span>{departmentToEdit ? 'Update Department' : 'Create Department'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
