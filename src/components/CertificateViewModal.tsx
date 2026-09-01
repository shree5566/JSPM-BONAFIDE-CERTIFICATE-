import React, { useState } from 'react';
import { Certificate, SchoolSettings } from '../types';
import { CertificatePreview } from './CertificatePreview';
import { downloadCertificatePdf, triggerCertificatePrint } from '../lib/pdfUtils';
import {
  X,
  AlertTriangle,
  FileText,
  Ban,
  Download,
  Printer,
  CheckCircle2,
} from 'lucide-react';

interface CertificateViewModalProps {
  certificate: Certificate | null;
  settings: SchoolSettings;
  onClose: () => void;
  onCancelCertificate: (id: string, reason: string) => Promise<void>;
}

export const CertificateViewModal: React.FC<CertificateViewModalProps> = ({
  certificate,
  settings,
  onClose,
  onCancelCertificate,
}) => {
  const [showCancelPrompt, setShowCancelPrompt] = useState(false);
  const [cancelReason, setCancelReason] = useState('Data correction requested / Duplicate issuance');
  const [cancelling, setCancelling] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<'en' | 'mr'>(certificate?.language || 'en');

  if (!certificate) return null;

  const handleConfirmCancel = async () => {
    setCancelling(true);
    try {
      await onCancelCertificate(certificate.id, cancelReason);
      setShowCancelPrompt(false);
    } catch (err) {
      console.error('Cancel error:', err);
    } finally {
      setCancelling(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const element = document.getElementById('modal-certificate-preview');
      if (element) {
        await downloadCertificatePdf(
          element,
          certificate,
          settings.certificate_settings || settings.customizer
        );
      }
    } catch (err) {
      console.error('PDF download error:', err);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrint = () => {
    triggerCertificatePrint();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden my-4 flex flex-col max-h-[94vh]">
        {/* Header */}
        <div className="no-print px-5 sm:px-6 py-3.5 bg-slate-950 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-slate-800 rounded-xl text-amber-400">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base leading-tight">
                  Bonafide Certificate
                </h3>
                <span className="font-mono text-xs font-bold bg-amber-400/20 text-amber-300 px-2 py-0.5 rounded border border-amber-400/30">
                  {certificate.certificate_number}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {certificate.student_name_snapshot} • Class {certificate.class_snapshot} ({certificate.academic_year})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body with Certificate On-Screen Preview */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 bg-slate-100/70">
          {/* Metadata Snapshot info badge */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                  certificate.status === 'Issued'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {certificate.status}
              </span>
              <span className="text-slate-500 font-medium">
                Issue Date: <strong className="text-slate-800">{certificate.certificate_date}</strong>
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-500 font-medium">
                Academic Year: <strong className="text-slate-800">{certificate.academic_year}</strong>
              </span>
            </div>

            {/* Language Switcher */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-500 font-medium">Template Language:</span>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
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

          {/* Render Certificate Sheet */}
          <div id="certificate-print-root" className="flex justify-center overflow-x-auto py-2">
            <div className="min-w-[620px] sm:min-w-[720px] max-w-[794px] w-full">
              <CertificatePreview
                id="modal-certificate-preview"
                certificate={certificate}
                settings={settings}
                customizer={settings.certificate_settings || settings.customizer}
                languageOverride={selectedLanguage}
                className="shadow-lg"
              />
            </div>
          </div>

          {/* Cancellation section */}
          {showCancelPrompt && certificate.status === 'Issued' && (
            <div className="no-print bg-red-50 border border-red-200 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2 text-red-700 font-bold text-xs">
                <AlertTriangle className="w-4 h-4" />
                <span>Cancel this Certificate Record?</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Cancelling marks this certificate as Cancelled with a permanent watermark. The certificate number (
                <strong className="font-mono">{certificate.certificate_number}</strong>) will be
                permanently preserved and will <strong>never be reused</strong>.
              </p>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-700 uppercase">
                  Cancellation Reason:
                </label>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Specify reason for cancelling (e.g., student transferred, typo)..."
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs outline-none focus:ring-1 focus:ring-red-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCancelPrompt(false)}
                  className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleConfirmCancel}
                  className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="no-print px-5 sm:px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div>
            {certificate.status === 'Issued' && !showCancelPrompt && (
              <button
                type="button"
                onClick={() => setShowCancelPrompt(true)}
                className="px-3.5 py-2 text-red-600 hover:bg-red-50 border border-red-200 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                <span>Cancel Certificate</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>{downloadingPdf ? 'Preparing PDF...' : 'Download PDF'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 text-xs font-bold rounded-xl shadow-xs transition flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-slate-700" />
              <span>Print Certificate</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
