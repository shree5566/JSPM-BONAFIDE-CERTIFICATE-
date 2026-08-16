import React from 'react';
import { Certificate, SchoolSettings } from '../types';
import { School, AlertCircle } from 'lucide-react';
import { formatDateDisplay, formatDateInWords } from '../lib/pdfUtils';

interface CertificatePreviewProps {
  certificate: Certificate;
  settings: SchoolSettings;
  className?: string;
  id?: string;
  isPrintVersion?: boolean;
}

export const CertificatePreview: React.FC<CertificatePreviewProps> = ({
  certificate,
  settings,
  className = '',
  id = 'certificate-sheet',
  isPrintVersion = false,
}) => {
  // Gender-based grammar
  const gender = (certificate.gender_snapshot || 'Male').toLowerCase();
  const isMale = gender === 'male';
  const isFemale = gender === 'female';

  const relationText = isMale ? 'son of' : isFemale ? 'daughter of' : 'ward of';
  const pronounPossessive = isMale ? 'His' : isFemale ? 'Her' : 'Their';
  const pronounSubject = isMale ? 'he' : isFemale ? 'she' : 'they';

  const isCancelled = certificate.status === 'Cancelled';
  const dobInWords = formatDateInWords(certificate.date_of_birth_snapshot);

  // Watermark configurations
  const isWatermarkEnabled = settings.watermark_enabled !== false;
  const watermarkOpacity = typeof settings.watermark_opacity === 'number' ? settings.watermark_opacity : 10;
  const watermarkSize = settings.watermark_size || 'medium';
  const watermarkRotation = typeof settings.watermark_rotation === 'number' ? settings.watermark_rotation : 0;
  const showWatermarkInPdf = settings.watermark_show_in_pdf !== false;
  const showWatermarkInPrint = settings.watermark_show_in_print !== false;

  const watermarkSizeClass =
    watermarkSize === 'small'
      ? 'w-[240px] sm:w-[280px] max-w-[42%]'
      : watermarkSize === 'large'
      ? 'w-[420px] sm:w-[520px] max-w-[78%]'
      : 'w-[320px] sm:w-[400px] max-w-[60%]';

  return (
    <div
      id={id}
      className={`certificate-printable-card relative mx-auto bg-white text-slate-900 font-serif-cert leading-normal select-none overflow-hidden box-border ${
        isPrintVersion
          ? 'w-full p-0 shadow-none border-none'
          : 'w-full max-w-[794px] shadow-xl border border-slate-300 rounded-sm p-4 sm:p-7 md:p-8'
      } ${className}`}
      style={{
        aspectRatio: isPrintVersion ? undefined : '210 / 297',
      }}
    >
      {/* School Emblem Background Watermark */}
      {isWatermarkEnabled && settings.logo_url && (
        <div
          id="certificate-watermark-container"
          data-show-in-pdf={showWatermarkInPdf ? 'true' : 'false'}
          className={`absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden ${
            !showWatermarkInPrint ? 'print:hidden watermark-no-print' : ''
          }`}
        >
          <img
            src={settings.logo_url}
            alt="School Logo Watermark"
            className={`${watermarkSizeClass} h-auto max-h-[70%] object-contain`}
            style={{
              opacity: Math.max(0.01, Math.min(1, watermarkOpacity / 100)),
              transform: `rotate(${watermarkRotation}deg)`,
            }}
            referrerPolicy="no-referrer"
            crossOrigin="anonymous"
          />
        </div>
      )}

      {/* Cancelled Watermark */}
      {isCancelled && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 overflow-hidden">
          <div className="transform -rotate-35 border-8 border-red-600/35 text-red-600/40 font-sans font-black text-4xl sm:text-6xl md:text-7xl uppercase tracking-widest px-8 sm:px-12 py-4 sm:py-6 rounded-3xl select-none">
            CANCELLED
          </div>
        </div>
      )}

      {/* Double Line Boundary Frame (Outer Line + Inner Line) */}
      <div className="border-2 border-slate-950 p-1 sm:p-1.5 rounded-none relative h-full flex flex-col justify-between bg-transparent z-10 box-border">
        <div className="border border-slate-850 p-4 sm:p-6 md:p-7 rounded-none relative h-full flex flex-col justify-between bg-transparent box-border">
          {/* L-shaped Corner Accents */}
          <div className="absolute top-2 left-2 w-3.5 h-3.5 sm:w-4 sm:h-4 border-t-2 border-l-2 border-slate-950" />
          <div className="absolute top-2 right-2 w-3.5 h-3.5 sm:w-4 sm:h-4 border-t-2 border-r-2 border-slate-950" />
          <div className="absolute bottom-2 left-2 w-3.5 h-3.5 sm:w-4 sm:h-4 border-b-2 border-l-2 border-slate-950" />
          <div className="absolute bottom-2 right-2 w-3.5 h-3.5 sm:w-4 sm:h-4 border-b-2 border-r-2 border-slate-950" />

          <div className="space-y-3.5 sm:space-y-4.5 relative z-10">
            {/* Header Section */}
            <div className="text-center space-y-1 pt-0.5">
              {/* School Logo */}
              <div className="flex justify-center mb-1.5">
                {settings.logo_url ? (
                  <img
                    src={settings.logo_url}
                    alt="School Logo"
                    className="w-16 h-16 sm:w-20 sm:h-20 md:w-22 md:h-22 max-h-22 max-w-[110px] object-contain"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-slate-950 text-amber-400 flex items-center justify-center border-2 border-amber-500 shadow-xs">
                    <School className="w-8 h-8 sm:w-10 sm:h-10" />
                  </div>
                )}
              </div>

              <p className="text-[10px] sm:text-xs tracking-[0.16em] sm:tracking-[0.2em] font-sans font-bold uppercase text-slate-700">
                Jijamata Shikshan Prasarak Mandal's
              </p>

              <h1 className="text-sm sm:text-lg md:text-xl font-bold uppercase tracking-tight text-slate-950 font-serif-cert leading-snug max-w-[95%] mx-auto font-cinzel">
                {settings.school_name || 'JIJAMATA MADHYAMIK VA UCHHA MADHYAMIK VIDYALAYA, SARATI'}
              </h1>

              <p className="text-[10px] sm:text-xs text-slate-600 font-sans font-medium tracking-wide">
                {settings.address || 'Tal - Indapur, Dist - Pune 413103'}
              </p>
            </div>

            {/* Clean Thin Divider */}
            <div className="border-t border-slate-900 my-2 sm:my-3" />

            {/* Certificate Title Banner */}
            <div className="text-center my-2 sm:my-3">
              <div className="inline-block relative">
                <span className="bg-slate-950 text-white font-sans font-black text-xs sm:text-sm tracking-[0.18em] sm:tracking-[0.22em] uppercase px-6 sm:px-10 py-1 sm:py-1.5 rounded-none shadow-xs border-b-2 border-amber-500 whitespace-nowrap">
                  BONAFIDE CERTIFICATE
                </span>
              </div>
            </div>

            {/* Meta Info Bar (Certificate No. left & Date right) */}
            <div className="flex items-center justify-between text-xs sm:text-[13px] font-sans text-slate-800 pt-1 pb-1.5 px-1 border-b border-slate-200/80 gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-slate-600 font-medium">Certificate No.:</span>
                <span className="font-mono font-bold text-slate-950 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {certificate.certificate_number}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-slate-600 font-medium">Date:</span>
                <span className="font-bold text-slate-950">
                  {formatDateDisplay(certificate.certificate_date)}
                </span>
              </div>
            </div>

            {/* Certificate Body Paragraphs - Elegant serif font with exact spacing */}
            <div className="text-justify text-xs sm:text-[14px] md:text-[15px] leading-[2.0] sm:leading-[2.2] text-slate-900 font-serif-cert space-y-3.5 sm:space-y-4.5 px-0.5 pt-3 sm:pt-5">
              <p className="indent-6 sm:indent-10">
                This is to certify that{' '}
                <strong className="font-bold text-slate-950">
                  {certificate.student_name_snapshot}
                </strong>
                , {relationText}{' '}
                <strong className="font-bold text-slate-950">
                  {certificate.parent_name_snapshot}
                </strong>
                , bearing General Register (G.R.) No.{' '}
                <strong className="font-mono font-bold text-slate-950">
                  {certificate.gr_number_snapshot}
                </strong>
                {certificate.admission_number_snapshot && (
                  <>
                    {' '}(Admission No.:{' '}
                    <span className="font-mono font-semibold">
                      {certificate.admission_number_snapshot}
                    </span>
                    )
                  </>
                )}
                , is a bona fide student of this institution studying in Class{' '}
                <strong className="font-bold text-slate-950">
                  {certificate.class_snapshot}
                </strong>
                {certificate.division_snapshot && (
                  <>
                    , Division{' '}
                    <strong className="font-bold text-slate-950">
                      {certificate.division_snapshot}
                    </strong>
                  </>
                )}{' '}
                during the academic year{' '}
                <strong className="font-bold text-slate-950 font-mono">
                  {certificate.academic_year}
                </strong>
                .
              </p>

              <p className="indent-6 sm:indent-10">
                {pronounPossessive} date of birth as recorded in the General Register of the school is{' '}
                <strong className="font-bold text-slate-950 font-mono">
                  {certificate.date_of_birth_snapshot}
                </strong>{' '}
                ({formatDateDisplay(certificate.date_of_birth_snapshot)}
                {dobInWords ? ` — in words: ${dobInWords}` : ''}).
              </p>

              <p className="indent-6 sm:indent-10 text-slate-900">
                To the best of our knowledge and belief, {pronounSubject} bears good moral character and conduct.
              </p>
            </div>
          </div>

          {/* Footer & Signature Section */}
          <div className="pt-6 sm:pt-8 flex items-end justify-between text-xs sm:text-sm font-sans relative z-10">
            {/* Left Seal Box */}
            <div className="text-center space-y-1.5">
              <div className="w-18 h-18 sm:w-22 sm:h-22 border-2 border-dashed border-slate-400 rounded-full flex flex-col items-center justify-center text-[8px] sm:text-[9.5px] text-slate-500 uppercase font-bold tracking-wider mx-auto bg-slate-50/50">
                <span>School</span>
                <span>Seal</span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-600 font-medium">Place: Sarati (Indapur)</p>
            </div>

            {/* Right Signature Area */}
            <div className="text-center space-y-0.5 min-w-[180px] sm:min-w-[220px]">
              <div className="h-12 sm:h-15 flex items-end justify-center mb-1">
                {settings.signature_url ? (
                  <img
                    src={settings.signature_url}
                    alt="Principal Signature"
                    className="max-h-12 sm:max-h-15 object-contain"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="w-36 border-b border-slate-700 pb-1 text-[10px] text-slate-400 italic">
                    [Principal Signature]
                  </div>
                )}
              </div>
              <p className="font-bold text-slate-950 text-xs sm:text-[13px]">
                {settings.principal_name || 'Shri. S. R. Patil (Headmaster)'}
              </p>
              <p className="text-[10px] sm:text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Principal / Head Master
              </p>
              <p className="text-[9px] sm:text-[10px] text-slate-500 max-w-[210px] mx-auto leading-tight">
                {settings.school_name || 'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati'}
              </p>
            </div>
          </div>

          {/* Cancellation Details Footer if Cancelled */}
          {isCancelled && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 font-sans flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <div>
                <strong>Certificate Status: CANCELLED</strong>
                {certificate.cancellation_reason && (
                  <span className="block mt-0.5">Reason: {certificate.cancellation_reason}</span>
                )}
                {certificate.cancelled_at && (
                  <span className="block text-[10px] text-red-500 mt-0.5">
                    Cancelled on: {new Date(certificate.cancelled_at).toLocaleDateString()} by {certificate.cancelled_by || 'Staff'}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
