import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Certificate, CertificateSettings, SchoolSettings } from '../types';
import { School, AlertCircle } from 'lucide-react';
import { formatDateDisplay, formatDateInWords, getGenderGrammar, resolveCertificateSettings } from '../lib/pdfUtils';
import { normalizeCaste, formatReligionCaste } from '../lib/religionUtils';
import { PRELOADED_DEPARTMENTS } from '../constants/departments';
import { DEFAULT_LOGO_DATA_URL } from '../lib/defaultLogo';

interface CertificatePreviewProps {
  certificate: Certificate;
  settings: SchoolSettings;
  customizer?: CertificateSettings;
  className?: string;
  id?: string;
  isPrintVersion?: boolean;
  languageOverride?: 'en' | 'mr';
  showLanguageToggle?: boolean;
  onLanguageChange?: (lang: 'en' | 'mr') => void;
}

export const CertificatePreview: React.FC<CertificatePreviewProps> = ({
  certificate,
  settings,
  customizer,
  className = '',
  id = 'certificate-sheet',
  isPrintVersion = false,
  languageOverride,
  showLanguageToggle = false,
  onLanguageChange,
}) => {
  // Resolve active customizer settings
  const activeCustomizer = resolveCertificateSettings(settings, customizer);

  // Dynamic Grammar Helper
  const grammar = getGenderGrammar(certificate.gender_snapshot);
  const isFemale = (certificate.gender_snapshot || '').trim().toLowerCase() === 'female';

  // Language resolution
  const [internalLanguage, setInternalLanguage] = useState<'en' | 'mr'>(certificate.language || 'en');
  const activeLang = languageOverride || internalLanguage;
  const isMarathi = activeLang === 'mr';

  const handleToggleLang = (lang: 'en' | 'mr') => {
    setInternalLanguage(lang);
    if (onLanguageChange) {
      onLanguageChange(lang);
    }
  };

  // Formatted date and words
  const rawDob = certificate.date_of_birth_snapshot || '';
  const dobFormatted = formatDateDisplay(rawDob);
  const dobInWords = formatDateInWords(rawDob) || 'Not Recorded';

  const isCancelled = certificate.status === 'Cancelled';

  // Father / Parent Name resolution
  const fatherName = (
    certificate.father_name_snapshot ||
    certificate.parent_name_snapshot ||
    (certificate as any).fatherName_snapshot ||
    (certificate as any).father_name ||
    (certificate as any).parent_name ||
    (certificate as any).fatherName ||
    ''
  ).trim();

  // Religion and caste text (omit caste cleanly when empty, null, or "-")
  const religion = (certificate.religion_snapshot || '').trim() || 'Hindu';
  const caste = normalizeCaste(certificate.caste_snapshot);
  const religionCasteDisplay = formatReligionCaste(religion, caste);

  // Resolve Department Object for this certificate
  const deptId = certificate.departmentId || 'sec_jr';
  const allDepts = settings.departments && settings.departments.length > 0 ? settings.departments : PRELOADED_DEPARTMENTS;
  const targetDepartment = allDepts.find((d) => d.id === deptId) || PRELOADED_DEPARTMENTS.find((d) => d.id === deptId);

  // Department Logo resolution: targetDepartment.logoUrl -> settings.logo_url -> DEFAULT_LOGO_DATA_URL
  const resolvedLogoUrl = targetDepartment?.logoUrl || settings.logo_url || DEFAULT_LOGO_DATA_URL;

  // Department Name resolution
  const resolvedDepartmentName =
    certificate.department_name_snapshot ||
    targetDepartment?.name ||
    settings.department_name ||
    settings.school_name ||
    'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati';

  // Student Birth Place & Department Address resolution
  const birthPlace =
    certificate.birth_place_snapshot?.trim() ||
    'Sarati, Tal - Indapur, Dist - Pune';

  const resolvedAddress =
    certificate.department_address_snapshot ||
    targetDepartment?.address ||
    activeCustomizer.address ||
    settings.address ||
    'Tal - Indapur, Dist - Pune 413103';

  // Division text helper: ensure clean display
  const divisionClean = certificate.division_snapshot ? certificate.division_snapshot.replace(/^Division\s+/i, '') : 'A';

  // Signatory logic: Designation + Department (Principal's name is optional)
  const principalName = (
    activeCustomizer?.principalName ??
    settings.principal_name ??
    settings.principalName ??
    ''
  ).trim();

  const designation = (
    certificate.department_designation_snapshot ||
    targetDepartment?.designation ||
    activeCustomizer?.designation ||
    settings.designation ||
    'PRINCIPAL / HEAD MASTER'
  ).toUpperCase();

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

  // Generate Offline Verification QR Code Data URL (No external URL dependency)
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    const qrPayload = [
      resolvedDepartmentName.toUpperCase(),
      `Cert No: ${certificate.certificate_number || 'N/A'}`,
      `GR No: ${certificate.gr_number_snapshot || 'N/A'}`,
      `Name: ${certificate.student_name_snapshot || 'N/A'}`,
      fatherName ? `Father: ${fatherName}` : '',
      `DOB: ${dobFormatted}`,
      `Class: ${certificate.class_snapshot || 'N/A'} (${divisionClean})`,
      `Year: ${certificate.academic_year || 'N/A'}`,
      `Lang: ${isMarathi ? 'MR' : 'EN'}`,
    ]
      .filter(Boolean)
      .join('\n');

    QRCode.toDataURL(qrPayload, {
      width: 180,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#020617',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (isMounted) {
          setQrCodeDataUrl(url);
        }
      })
      .catch((err) => {
        console.error('Failed to generate offline QR code', err);
      });

    return () => {
      isMounted = false;
    };
  }, [
    resolvedDepartmentName,
    certificate.certificate_number,
    certificate.gr_number_snapshot,
    certificate.student_name_snapshot,
    fatherName,
    dobFormatted,
    certificate.class_snapshot,
    divisionClean,
    certificate.academic_year,
    isMarathi,
  ]);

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
      {/* School / Department Emblem Background Watermark */}
      {isWatermarkEnabled && resolvedLogoUrl && (
        <div
          id="certificate-watermark-container"
          data-show-in-pdf={showWatermarkInPdf ? 'true' : 'false'}
          className={`absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden ${
            !showWatermarkInPrint ? 'print:hidden watermark-no-print' : ''
          }`}
        >
          <img
            src={resolvedLogoUrl}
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

      {/* Cancelled Watermark Banner */}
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
            {/* School / Department Header Section */}
            <div className="text-center space-y-1 pt-0.5">
              {/* Department Emblem / Logo */}
              <div className="flex justify-center mb-1.5">
                {resolvedLogoUrl ? (
                  <img
                    src={resolvedLogoUrl}
                    alt="School Logo"
                    className="object-contain"
                    style={{
                      width: `${activeCustomizer.logoSize}mm`,
                      height: `${activeCustomizer.logoSize}mm`,
                      maxWidth: `${activeCustomizer.logoSize}mm`,
                      maxHeight: `${activeCustomizer.logoSize}mm`,
                    }}
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div
                    className="rounded-full bg-slate-950 text-amber-400 flex items-center justify-center border-2 border-amber-500 shadow-xs"
                    style={{
                      width: `${activeCustomizer.logoSize}mm`,
                      height: `${activeCustomizer.logoSize}mm`,
                    }}
                  >
                    <School className="w-8 h-8 sm:w-10 sm:h-10" />
                  </div>
                )}
              </div>

              <p className="text-[10px] sm:text-xs tracking-[0.16em] sm:tracking-[0.2em] font-sans font-bold uppercase text-slate-700">
                {isMarathi ? "जिजामाता शिक्षण प्रसारक मंडळाचे" : "Jijamata Shikshan Prasarak Mandal's"}
              </p>

              <h1
                className="font-bold uppercase tracking-tight text-slate-950 font-serif-cert leading-snug max-w-[95%] mx-auto font-cinzel"
                style={{
                  fontSize: `${activeCustomizer.headerFontSize}pt`,
                }}
              >
                {resolvedDepartmentName}
              </h1>

              <p
                data-cert-address="true"
                className="text-slate-600 font-sans font-medium tracking-wide"
                style={{
                  fontSize: `${activeCustomizer.addressFontSize ?? 10}pt`,
                }}
              >
                {resolvedAddress}
              </p>
            </div>

            {/* Clean Thin Divider */}
            <div className="border-t border-slate-900 my-2 sm:my-3" />

            {/* Certificate Title Banner */}
            <div
              className="text-center"
              style={{
                marginTop: `${activeCustomizer.bannerSpacing}mm`,
                marginBottom: `${activeCustomizer.bannerSpacing}mm`,
              }}
            >
              <div className="inline-block relative">
                <span className="bg-slate-950 text-white font-sans font-black text-xs sm:text-sm tracking-[0.18em] sm:tracking-[0.22em] uppercase px-6 sm:px-10 py-1 sm:py-1.5 rounded-none shadow-xs border-b-2 border-amber-500 whitespace-nowrap">
                  {isMarathi ? 'बोनाफाईड प्रमाणपत्र' : 'BONAFIDE CERTIFICATE'}
                </span>
              </div>
            </div>

            {/* Meta Info Bar (Certificate No. left & Date right) */}
            <div className="flex items-center justify-between text-xs sm:text-[13px] font-sans text-slate-800 pt-1.5 pb-2 sm:pt-2 sm:pb-2.5 px-1 border-b border-slate-200/80 gap-3">
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-slate-600 font-medium">
                  {isMarathi ? 'प्रमाणपत्र क्र.:' : 'Certificate No.:'}
                </span>
                <span className="font-mono font-bold text-slate-950 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  {certificate.certificate_number}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-slate-600 font-medium">
                  {isMarathi ? 'दिनांक:' : 'Date:'}
                </span>
                <span className="font-bold text-slate-950">
                  {formatDateDisplay(certificate.certificate_date)}
                </span>
              </div>
            </div>

            {/* Certificate Body Paragraphs - Standard 3-Paragraph Layout */}
            <div
              data-cert-body="true"
              className="text-justify text-slate-900 font-serif-cert space-y-4 sm:space-y-5 px-0.5 pt-3 sm:pt-5"
              style={{
                fontSize: `${activeCustomizer.bodyFontSize}pt`,
                lineHeight: activeCustomizer.bodyLineHeight,
              }}
            >
              {isMarathi ? (
                <>
                  {/* Marathi Paragraph 1 */}
                  <p className="indent-6 sm:indent-10">
                    दाखला देण्यात येतो की,{' '}
                    <strong className="font-bold text-slate-950">
                      {certificate.student_name_snapshot}
                    </strong>
                    {fatherName ? (
                      <>
                        , <strong className="font-bold text-slate-950">{fatherName}</strong>{' '}
                        {grammar.marathiRelation}
                      </>
                    ) : null}
                    , जनरल रजिस्टर (G.R.) क्र.{' '}
                    <strong className="font-mono font-bold text-slate-950">
                      {certificate.gr_number_snapshot}
                    </strong>
                    , हे या संस्थेचे {grammar.marathiStudentType} असून शैक्षणिक वर्ष{' '}
                    <strong className="font-bold text-slate-950 font-mono">
                      {certificate.academic_year}
                    </strong>{' '}
                    मध्ये{' '}
                    <strong className="font-bold text-slate-950">
                      {certificate.class_snapshot}
                    </strong>
                    , तुकडी{' '}
                    <strong className="font-bold text-slate-950">
                      {divisionClean}
                    </strong>{' '}
                    मध्ये शिकत आहेत. संस्थेच्या जनरल रजिस्टरमधील नोंदीनुसार {grammar.marathiPronounPossessive}{' '}
                    {caste ? 'धर्म व जात' : 'धर्म'}{' '}
                    <strong className="font-bold text-slate-950">
                      {religionCasteDisplay}
                    </strong>{' '}
                    आहे.
                  </p>

                  {/* Marathi Paragraph 2 */}
                  <p className="indent-6 sm:indent-10">
                    {grammar.marathiPronounPossessiveRespectful} जन्मस्थळ{' '}
                    <strong className="font-bold text-slate-950">
                      {birthPlace}
                    </strong>{' '}
                    असून, संस्थेच्या जनरल रजिस्टरमधील नोंदीनुसार {grammar.marathiPronounSubject} जन्मतारीख{' '}
                    <strong className="font-bold text-slate-950 font-mono">
                      {dobFormatted}
                    </strong>{' '}
                    (अक्षरी:{' '}
                    <strong className="font-bold text-slate-950">
                      {dobInWords}
                    </strong>
                    ) अशी नोंदविलेली आहे.
                  </p>

                  {/* Marathi Paragraph 3 */}
                  <p className="indent-6 sm:indent-10 text-slate-900">
                    आमच्या माहितीनुसार {grammar.marathiPronounSubject} वर्तणूक व चारित्र्य उत्तम आहे.
                  </p>
                </>
              ) : (
                <>
                  {/* English Paragraph 1 */}
                  <p className="indent-6 sm:indent-10">
                    This is to certify that{' '}
                    <strong className="font-bold text-slate-950">
                      {certificate.student_name_snapshot}
                    </strong>
                    {fatherName ? (
                      <>
                        , {grammar.relation}{' '}
                        <strong className="font-bold text-slate-950">{fatherName}</strong>
                      </>
                    ) : null}
                    , bearing General Register (G.R.) No.{' '}
                    <strong className="font-mono font-bold text-slate-950">
                      {certificate.gr_number_snapshot}
                    </strong>
                    , is a bona fide student of this institution studying in{' '}
                    <strong className="font-bold text-slate-950">
                      {certificate.class_snapshot}
                    </strong>
                    , Division{' '}
                    <strong className="font-bold text-slate-950">
                      {divisionClean}
                    </strong>{' '}
                    during the academic year{' '}
                    <strong className="font-bold text-slate-950 font-mono">
                      {certificate.academic_year}
                    </strong>
                    . According to the General Register of the College/Institution, {grammar.possessiveLower}{' '}
                    {caste ? 'religion and caste are' : 'religion is'}{' '}
                    <strong className="font-bold text-slate-950">
                      {religionCasteDisplay}
                    </strong>
                    .
                  </p>

                  {/* English Paragraph 2 */}
                  <p className="indent-6 sm:indent-10">
                    {grammar.possessiveUpper} place of birth is{' '}
                    <strong className="font-bold text-slate-950">
                      {birthPlace}
                    </strong>
                    , and {grammar.possessiveLower} date of birth as recorded in the General Register of the College/Institution is{' '}
                    <strong className="font-bold text-slate-950 font-mono">
                      {dobFormatted}
                    </strong>{' '}
                    (in words:{' '}
                    <strong className="font-bold text-slate-950">
                      {dobInWords}
                    </strong>
                    ).
                  </p>

                  {/* English Paragraph 3 */}
                  <p className="indent-6 sm:indent-10 text-slate-900">
                    To the best of our knowledge and belief, {grammar.subjectLower} bears good moral character and conduct.
                  </p>
                </>
              )}
            </div>
          </div>

          {/* Footer Section: Offline Verification QR Code on Left & Signature Block on Right */}
          <div className="pt-6 sm:pt-8 flex items-end justify-between text-xs sm:text-sm font-sans relative z-10">
            {/* Left Offline Verification QR Code Block */}
            <div className="text-center space-y-1 min-w-[100px] sm:min-w-[120px]">
              <div
                className="p-1 bg-white border border-slate-300 rounded-md shadow-2xs mx-auto flex items-center justify-center"
                style={{
                  width: `${activeCustomizer.qrCodeSize}mm`,
                  height: `${activeCustomizer.qrCodeSize}mm`,
                }}
              >
                {qrCodeDataUrl ? (
                  <img
                    src={qrCodeDataUrl}
                    alt="Official Verification QR Code"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-100 animate-pulse rounded" />
                )}
              </div>
              <div className="space-y-0.5">
                <p className="text-[9px] sm:text-[10px] font-bold text-slate-800 tracking-wide">
                  {isMarathi ? 'अधिकृत डिजिटल नोंद' : 'Official Digital Record'}
                </p>
                <p className="text-[8px] sm:text-[9.5px] text-slate-500 font-medium">
                  {isMarathi ? 'ठिकाण: सरटी (इंदापूर)' : 'Place: Sarati (Indapur)'}
                </p>
              </div>
            </div>

            {/* Right Signature Block */}
            <div className="text-center min-w-[200px] sm:min-w-[240px] max-w-[280px] ml-auto flex flex-col items-center">
              {/* Centered Signature / Line with ample vertical room */}
              <div className="h-14 sm:h-16 flex items-end justify-center mb-2 w-full">
                {settings.signature_url ? (
                  <img
                    src={settings.signature_url}
                    alt="Authorized Signature"
                    className="max-h-12 sm:max-h-14 object-contain"
                    referrerPolicy="no-referrer"
                    crossOrigin="anonymous"
                  />
                ) : (
                  <div className="w-44 border-b border-slate-700 pb-1 text-[10px] text-slate-400 italic text-center">
                    [Authorized Signature]
                  </div>
                )}
              </div>

              {/* Text Block */}
              <div className="space-y-0.5 text-center w-full">
                {/* 1. Principal / Signatory Name (rendered only if provided) */}
                {principalName ? (
                  <p className="font-bold text-slate-950 text-xs sm:text-[13px] leading-tight mb-0.5">
                    {principalName}
                  </p>
                ) : null}

                {/* 2. Designation: 10pt bold, uppercase */}
                <p
                  data-cert-designation="true"
                  className="font-bold text-slate-900 uppercase tracking-wider leading-tight"
                  style={{ fontSize: '10pt' }}
                >
                  {designation}
                </p>

                {/* 3. Department Full Name: 9pt regular text */}
                <p
                  data-cert-department="true"
                  className="text-slate-600 font-normal leading-snug mt-0.5 max-w-[240px] mx-auto"
                  style={{ fontSize: '9pt' }}
                >
                  {resolvedDepartmentName}
                </p>
              </div>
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


