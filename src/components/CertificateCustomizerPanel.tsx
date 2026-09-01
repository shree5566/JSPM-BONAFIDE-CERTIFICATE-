import React, { useState, useMemo } from 'react';
import { Certificate, CertificateSettings, DEFAULT_CERTIFICATE_SETTINGS, SchoolSettings } from '../types';
import { CertificatePreview } from './CertificatePreview';
import { downloadCertificatePdf, resolveCertificateSettings } from '../lib/pdfUtils';
import {
  Sliders,
  RotateCcw,
  Save,
  Download,
  CheckCircle2,
  MapPin,
  Image as ImageIcon,
  Type,
  MoveVertical,
  AlignLeft,
  QrCode,
  Sparkles,
  Eye,
  RefreshCw,
} from 'lucide-react';

interface CertificateCustomizerPanelProps {
  settings: SchoolSettings;
  onSaveSettings: (updatedSettings: SchoolSettings) => Promise<void>;
  sampleCertificate?: Certificate | null;
}

export const CertificateCustomizerPanel: React.FC<CertificateCustomizerPanelProps> = ({
  settings,
  onSaveSettings,
  sampleCertificate,
}) => {
  // Initialize customizer state from current settings or defaults
  const initialValues = useMemo(() => resolveCertificateSettings(settings), [settings]);
  const [customizer, setCustomizer] = useState<CertificateSettings>(initialValues);
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);

  const [previewLang, setPreviewLang] = useState<'en' | 'mr'>('en');

  // Generate a realistic sample certificate for live preview if not provided
  const dummyCertificate: Certificate = useMemo(() => {
    if (sampleCertificate) return sampleCertificate;
    return {
      id: 'sample-preview-cert',
      certificate_number: `${settings.certificate_prefix || 'BON'}/${settings.academic_year || '2026-27'}/001`,
      sequence_number: 1,
      student_id: 'sample-student-1',
      student_name_snapshot: 'PATIL ROHAN SANJAY',
      parent_name_snapshot: 'SANJAY PATIL',
      father_name_snapshot: 'SANJAY PATIL',
      gr_number_snapshot: 'GR-4589',
      date_of_birth_snapshot: '2010-06-15',
      gender_snapshot: 'Male',
      class_snapshot: '10th',
      division_snapshot: 'A',
      admission_number_snapshot: 'ADM-2022-045',
      admission_date_snapshot: '2022-06-15',
      religion_snapshot: 'Hindu',
      caste_snapshot: 'Maratha',
      birth_place_snapshot: 'Sarati, Tal - Indapur, Dist - Pune',
      academic_year: settings.academic_year || '2026-27',
      certificate_date: new Date().toISOString().split('T')[0],
      status: 'Issued',
      created_at: new Date().toISOString(),
      created_by: 'Headmaster',
    };
  }, [sampleCertificate, settings]);

  const handleSliderChange = <K extends keyof CertificateSettings>(
    field: K,
    value: CertificateSettings[K]
  ) => {
    setCustomizer((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleResetToDefaults = () => {
    setCustomizer({ ...DEFAULT_CERTIFICATE_SETTINGS });
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const updated: SchoolSettings = {
        ...settings,
        address: customizer.address,
        principal_name: customizer.principalName || '',
        principalName: customizer.principalName || '',
        designation: customizer.designation || 'PRINCIPAL / HEAD MASTER',
        certificate_settings: customizer,
        customizer: customizer,
        updated_at: new Date().toISOString(),
      };
      await onSaveSettings(updated);
      setShowSavedToast(true);
      setTimeout(() => setShowSavedToast(false), 3500);
    } catch (err) {
      console.error('Failed to save customizer settings:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDownloadTestPdf = async () => {
    setIsDownloadingPdf(true);
    try {
      const el = document.getElementById('customizer-live-certificate-preview');
      if (el) {
        await downloadCertificatePdf(el, dummyCertificate, customizer);
      }
    } catch (err) {
      console.error('Test PDF error:', err);
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {showSavedToast && (
        <div className="fixed top-6 right-6 z-50 bg-emerald-950 text-emerald-100 border border-emerald-500/40 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <div>
            <p className="text-xs font-bold text-white">Layout Settings Saved</p>
            <p className="text-[11px] text-emerald-200">
              Certificate dimensions and typography applied across the portal.
            </p>
          </div>
        </div>
      )}

      {/* Top Header Card */}
      <div className="bg-white p-6 border border-slate-200 rounded-2xl shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-amber-500/10 text-amber-600 rounded-xl">
              <Sliders className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Certificate Customizer</h2>
            <span className="text-[10px] font-bold tracking-wider uppercase bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
              Live Real-Time Controls
            </span>
          </div>
          <p className="text-xs text-slate-500 max-w-2xl">
            Fine-tune exact emblem dimensions, typography point sizes, banner vertical breathing room, line spacing, and department address in real time.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetToDefaults}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl shadow-2xs transition flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
            <span>Reset to Defaults</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTestPdf}
            disabled={isDownloadingPdf}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold rounded-xl shadow-2xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span>{isDownloadingPdf ? 'Generating...' : 'Test PDF'}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isSaving ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        </div>
      </div>

      {/* Main Two-Column Layout: Sliders on Left, Sticky Live Preview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Sliders & Form (5 Cols on Desktop) */}
        <div className="lg:col-span-5 space-y-4">
          {/* 1. School Department Address & Font Size Control */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-600" />
                <span>Department / School Address</span>
              </label>
              <button
                type="button"
                onClick={() => {
                  handleSliderChange('address', DEFAULT_CERTIFICATE_SETTINGS.address);
                  handleSliderChange('addressFontSize', DEFAULT_CERTIFICATE_SETTINGS.addressFontSize);
                }}
                className="text-[10px] text-amber-700 hover:underline font-semibold cursor-pointer"
              >
                Use Default
              </button>
            </div>
            <input
              type="text"
              value={customizer.address}
              onChange={(e) => handleSliderChange('address', e.target.value)}
              placeholder="e.g., Tal - Indapur, Dist - Pune 413103"
              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition"
            />
            <p className="text-[11px] text-slate-500">
              Appears directly underneath the school header title and in default birth certificate clauses.
            </p>

            {/* Address Text Size Slider */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-xs font-bold text-slate-800">Address Font Size</span>
                </div>
                <span className="text-xs font-mono font-bold px-2 py-0.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg">
                  {customizer.addressFontSize ?? 10} pt
                </span>
              </div>
              <input
                type="range"
                min={8}
                max={14}
                step={0.5}
                value={customizer.addressFontSize ?? 10}
                onChange={(e) => handleSliderChange('addressFontSize', Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
              <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                <span>8 pt (Compact)</span>
                <span className="font-bold text-slate-600">10 pt (Default)</span>
                <span>14 pt (Large)</span>
              </div>
            </div>
          </div>

          {/* 2. Logo Emblem Dimensions Slider */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span className="text-xs font-bold text-slate-900">Emblem Logo Size</span>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg">
                {customizer.logoSize} mm
              </span>
            </div>
            <input
              type="range"
              min={16}
              max={32}
              step={1}
              value={customizer.logoSize}
              onChange={(e) => handleSliderChange('logoSize', Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>16 mm (Compact)</span>
              <span className="font-bold text-slate-600">24 mm (Standard)</span>
              <span>32 mm (Large)</span>
            </div>
          </div>

          {/* 3. Header School Name Font Size Slider */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-xs font-bold text-slate-900">School Header Font Size</span>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-lg">
                {customizer.headerFontSize} pt
              </span>
            </div>
            <input
              type="range"
              min={12}
              max={18}
              step={0.5}
              value={customizer.headerFontSize}
              onChange={(e) => handleSliderChange('headerFontSize', Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>12 pt</span>
              <span className="font-bold text-slate-600">15 pt (Default)</span>
              <span>18 pt</span>
            </div>
          </div>

          {/* 4. Banner Spacing (Margin Top / Bottom) Slider */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MoveVertical className="w-3.5 h-3.5 text-amber-600" />
                <span className="text-xs font-bold text-slate-900">Banner Title Vertical Spacing</span>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 rounded-lg">
                {customizer.bannerSpacing} mm
              </span>
            </div>
            <input
              type="range"
              min={4}
              max={16}
              step={1}
              value={customizer.bannerSpacing}
              onChange={(e) => handleSliderChange('bannerSpacing', Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>4 mm (Tight)</span>
              <span className="font-bold text-slate-600">10 mm (Standard)</span>
              <span>16 mm (Spacious)</span>
            </div>
          </div>

          {/* 5. Body Text Font Size Slider */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <AlignLeft className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-xs font-bold text-slate-900">Body Paragraphs Font Size</span>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg">
                {customizer.bodyFontSize} pt
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={14}
              step={0.5}
              value={customizer.bodyFontSize}
              onChange={(e) => handleSliderChange('bodyFontSize', Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>10 pt</span>
              <span className="font-bold text-slate-600">12 pt (Standard Legal)</span>
              <span>14 pt</span>
            </div>
          </div>

          {/* 6. Body Text Line Height (Leading) Slider */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <MoveVertical className="w-3.5 h-3.5 text-teal-600" />
                <span className="text-xs font-bold text-slate-900">Body Line Height</span>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-teal-50 text-teal-700 border border-teal-200 rounded-lg">
                {customizer.bodyLineHeight.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={1.3}
              max={2.2}
              step={0.05}
              value={customizer.bodyLineHeight}
              onChange={(e) => handleSliderChange('bodyLineHeight', Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-teal-600"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>1.30 (Compact)</span>
              <span className="font-bold text-slate-600">1.70 (Standard)</span>
              <span>2.20 (Spacious)</span>
            </div>
          </div>

          {/* 7. Verification QR Code Size Slider */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-purple-600" />
                <span className="text-xs font-bold text-slate-900">QR Code Size</span>
              </div>
              <span className="text-xs font-mono font-bold px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 rounded-lg">
                {customizer.qrCodeSize} mm
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={30}
              step={1}
              value={customizer.qrCodeSize}
              onChange={(e) => handleSliderChange('qrCodeSize', Number(e.target.value))}
              className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
            />
            <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
              <span>20 mm</span>
              <span className="font-bold text-slate-600">25 mm (Standard)</span>
              <span>30 mm</span>
            </div>
          </div>

          {/* 8. Signature Footer & Designation Controls */}
          <div className="bg-white p-5 border border-slate-200 rounded-2xl shadow-xs space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Signatory & Designation Layout</span>
              </span>
              <span className="text-[10px] bg-slate-100 text-slate-600 font-medium px-2 py-0.5 rounded-md">
                Bottom-Right Footer
              </span>
            </div>

            {/* Principal Name (Optional) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-slate-700">
                  Principal / Signatory Name (Optional)
                </label>
                {customizer.principalName && (
                  <button
                    type="button"
                    onClick={() => handleSliderChange('principalName', '')}
                    className="text-[10px] text-red-600 hover:underline font-semibold cursor-pointer"
                  >
                    Clear Name (Standard Format)
                  </button>
                )}
              </div>
              <input
                type="text"
                value={customizer.principalName || ''}
                onChange={(e) => handleSliderChange('principalName', e.target.value)}
                placeholder="Leave blank for Designation + Department default"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
              />
              <p className="text-[10px] text-slate-500">
                {customizer.principalName?.trim()
                  ? 'Signatory name will be printed above the designation.'
                  : 'Blank: Standard Designation + Department layout will be rendered.'}
              </p>
            </div>

            {/* Designation */}
            <div className="space-y-1 pt-1 border-t border-slate-100">
              <label className="text-[11px] font-bold text-slate-700 block">
                Signatory Designation (10pt Bold Uppercase)
              </label>
              <input
                type="text"
                value={customizer.designation || 'PRINCIPAL / HEAD MASTER'}
                onChange={(e) => handleSliderChange('designation', e.target.value)}
                placeholder="PRINCIPAL / HEAD MASTER"
                className="w-full px-3.5 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold uppercase text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Interactive Real-Time Live Preview (7 Cols on Desktop) */}
        <div className="lg:col-span-7 sticky top-4 space-y-3">
          <div className="bg-slate-900 text-white px-4 py-2.5 rounded-xl flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold">
              <Eye className="w-4 h-4 text-amber-400" />
              <span>Real-Time Live Sheet Preview</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700">
                <button
                  type="button"
                  onClick={() => setPreviewLang('en')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold transition cursor-pointer ${
                    previewLang === 'en'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewLang('mr')}
                  className={`px-2 py-0.5 rounded text-[11px] font-bold transition cursor-pointer ${
                    previewLang === 'mr'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  मराठी
                </button>
              </div>
            </div>
          </div>

          {/* Certificate Container */}
          <div className="bg-slate-200/80 p-3 sm:p-4 rounded-2xl border border-slate-300 flex justify-center overflow-x-auto shadow-inner">
            <div className="w-full max-w-[640px] min-w-[480px]">
              <CertificatePreview
                id="customizer-live-certificate-preview"
                certificate={dummyCertificate}
                settings={settings}
                customizer={customizer}
                languageOverride={previewLang}
                className="shadow-xl bg-white"
              />
            </div>
          </div>

          <div className="bg-white p-3.5 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>
                These exact settings are used when generating official A4 PDF downloads.
              </span>
            </div>
            <button
              type="button"
              onClick={handleDownloadTestPdf}
              disabled={isDownloadingPdf}
              className="text-slate-900 font-bold hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloadingPdf ? 'Generating...' : 'Download Sample'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
