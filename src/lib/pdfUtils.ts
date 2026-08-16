import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';
import { Certificate, SchoolSettings } from '../types';

/**
 * Dynamic Grammar Helper adapting title, relations, and pronouns based on gender
 */
export interface GenderGrammar {
  title: string;
  titleAbbr: string;
  relation: string;
  possessiveLower: string;
  possessiveUpper: string;
  subjectLower: string;
  subjectUpper: string;
}

export function getGenderGrammar(gender?: string): GenderGrammar {
  const g = (gender || 'Male').trim().toLowerCase();
  if (g === 'female') {
    return {
      title: 'Kumari',
      titleAbbr: 'Kum.',
      relation: 'daughter of',
      possessiveLower: 'her',
      possessiveUpper: 'Her',
      subjectLower: 'she',
      subjectUpper: 'She',
    };
  }
  return {
    title: 'Kumar',
    titleAbbr: 'Kum.',
    relation: 'son of',
    possessiveLower: 'his',
    possessiveUpper: 'His',
    subjectLower: 'he',
    subjectUpper: 'He',
  };
}

/**
 * Sanitizes a certificate number and student name for clean filenames
 * Example output: "Bonafide_BON_2026-27_001_RahulPatil.pdf"
 */
export function getCertificatePdfFileName(certificate: Certificate): string {
  const safeCertNo = (certificate.certificate_number || 'CERT')
    .replace(/[\/\\]/g, '_')
    .replace(/[^a-zA-Z0-9_\-]/g, '');

  const safeStudentName = (certificate.student_name_snapshot || 'Student')
    .replace(/[^a-zA-Z0-9]/g, '');

  return `Bonafide_${safeCertNo}_${safeStudentName}.pdf`;
}

/**
 * Formats YYYY-MM-DD or DD/MM/YYYY into "14 May 2012"
 */
export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return 'N/A';
  try {
    // If already in DD/MM/YYYY format
    if (dateStr.includes('/')) {
      return dateStr;
    }
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const [year, month, day] = parts;
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthName = months[parseInt(month, 10) - 1] || month;
      return `${parseInt(day, 10)} ${monthName} ${year}`;
    }
    return dateStr;
  } catch {
    return dateStr;
  }
}

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const TEENS = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function convertTwoDigitNumberToWords(n: number): string {
  if (n <= 0) return '';
  if (n < 10) return ONES[n];
  if (n < 20) return TEENS[n - 10];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]}-${ONES[o]}` : TENS[t];
}

export function convertYearToWords(year: number): string {
  if (year >= 1900 && year < 2000) {
    const rem = year - 1900;
    if (rem === 0) return 'Nineteen Hundred';
    if (rem < 10) return `Nineteen Hundred ${ONES[rem]}`;
    return `Nineteen ${convertTwoDigitNumberToWords(rem)}`;
  }
  if (year === 2000) return 'Two Thousand';
  if (year > 2000 && year < 2100) {
    const rem = year - 2000;
    if (rem < 10) return `Two Thousand ${ONES[rem]}`;
    if (rem < 20) return `Two Thousand ${TEENS[rem - 10]}`;
    return `Two Thousand ${convertTwoDigitNumberToWords(rem)}`;
  }
  if (year >= 1000 && year < 10000) {
    const thousands = Math.floor(year / 1000);
    const hundreds = Math.floor((year % 1000) / 100);
    const rem = year % 100;
    let res = `${ONES[thousands]} Thousand`;
    if (hundreds > 0) res += ` ${ONES[hundreds]} Hundred`;
    if (rem > 0) res += ` ${convertTwoDigitNumberToWords(rem)}`;
    return res;
  }
  return `${year}`;
}

/**
 * Converts date string into words for official register clarity
 * Examples:
 * - "1984-06-23" or "23/06/1984" -> "Twenty-Third June Nineteen Eighty-Four"
 * - "2012-05-15" -> "Fifteenth May Two Thousand Twelve"
 */
export function formatDateInWords(dateStr: string): string {
  if (!dateStr) return '';
  try {
    let day = 0;
    let month = 0;
    let year = 0;

    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        day = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10);
        year = parseInt(parts[2], 10);
      }
    } else if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts.length === 3) {
        if (parts[0].length === 4) {
          year = parseInt(parts[0], 10);
          month = parseInt(parts[1], 10);
          day = parseInt(parts[2], 10);
        } else {
          day = parseInt(parts[0], 10);
          month = parseInt(parts[1], 10);
          year = parseInt(parts[2], 10);
        }
      }
    }

    if (!day || !month || !year || isNaN(day) || isNaN(month) || isNaN(year)) {
      return '';
    }

    const ordinals = [
      '', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth',
      'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth',
      'Twenty-First', 'Twenty-Second', 'Twenty-Third', 'Twenty-Fourth', 'Twenty-Fifth', 'Twenty-Sixth', 'Twenty-Seventh', 'Twenty-Eighth', 'Twenty-Ninth', 'Thirtieth', 'Thirty-First'
    ];

    const months = [
      '', 'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const dayWord = ordinals[day] || `${day}`;
    const monthWord = months[month] || `${month}`;
    const yearWords = convertYearToWords(year);

    return `${dayWord} ${monthWord} ${yearWords}`;
  } catch {
    return '';
  }
}

/**
 * Downloads a high-resolution A4 portrait PDF for the given certificate element
 */
export async function downloadCertificatePdf(
  element: HTMLElement,
  certificate: Certificate
): Promise<void> {
  const fileName = getCertificatePdfFileName(certificate);

  // Create a clean off-screen staging container with exact standard A4 pixel dimensions (794px x 1123px)
  const stagingContainer = document.createElement('div');
  stagingContainer.style.position = 'fixed';
  stagingContainer.style.left = '-9999px';
  stagingContainer.style.top = '0';
  stagingContainer.style.width = '794px';
  stagingContainer.style.minWidth = '794px';
  stagingContainer.style.maxWidth = '794px';
  stagingContainer.style.height = '1123px';
  stagingContainer.style.minHeight = '1123px';
  stagingContainer.style.maxHeight = '1123px';
  stagingContainer.style.boxSizing = 'border-box';
  stagingContainer.style.backgroundColor = '#ffffff';
  stagingContainer.style.zIndex = '-9999';
  stagingContainer.style.margin = '0';
  stagingContainer.style.padding = '0';
  stagingContainer.style.overflow = 'hidden';

  // Deep clone the certificate element into the staging container
  const clone = element.cloneNode(true) as HTMLElement;
  clone.id = 'pdf-export-cloned-cert';
  clone.style.width = '794px';
  clone.style.minWidth = '794px';
  clone.style.maxWidth = '794px';
  clone.style.height = '1123px';
  clone.style.minHeight = '1123px';
  clone.style.maxHeight = '1123px';
  clone.style.boxSizing = 'border-box';
  clone.style.boxShadow = 'none';
  clone.style.border = 'none';
  clone.style.borderRadius = '0';
  clone.style.margin = '0';
  clone.style.padding = '28px 36px';
  clone.style.transform = 'none';

  // Check if watermark should be hidden in PDF
  const watermarkEl = clone.querySelector('#certificate-watermark-container');
  if (watermarkEl && watermarkEl.getAttribute('data-show-in-pdf') === 'false') {
    (watermarkEl as HTMLElement).style.display = 'none';
  }

  // Ensure ample vertical Y-offset gap before and after the BONAFIDE CERTIFICATE title banner in the PDF output
  const titleSpan = Array.from(clone.querySelectorAll('span')).find(
    (el) => el.textContent?.trim() === 'BONAFIDE CERTIFICATE'
  );
  if (titleSpan) {
    const bannerWrapper = titleSpan.closest('div.text-center') as HTMLElement | null;
    if (bannerWrapper) {
      bannerWrapper.style.marginTop = '24px';
      bannerWrapper.style.marginBottom = '24px';
    }
  }

  stagingContainer.appendChild(clone);
  document.body.appendChild(stagingContainer);

  try {
    // Wait for images to load in the cloned node if any
    const images = Array.from(clone.querySelectorAll('img'));
    await Promise.all(
      images.map((img) => {
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          img.onload = resolve;
          img.onerror = resolve;
        });
      })
    );

    // Render high DPI canvas from the standard 794x1123 A4 element
    const canvas = await html2canvas(clone, {
      scale: 2.5,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: 794,
      height: 1123,
      windowWidth: 794,
      windowHeight: 1123,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.98);

    // Standard A4 dimensions in mm: 210 x 297
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pdfWidth = 210;
    const pdfHeight = 297;

    // Insert image covering full A4 page perfectly with zero distortion
    pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
    pdf.save(fileName);
  } finally {
    // Clean up staging container
    if (document.body.contains(stagingContainer)) {
      document.body.removeChild(stagingContainer);
    }
  }
}

/**
 * Triggers clean native browser print for the certificate
 */
export function triggerCertificatePrint(): void {
  window.print();
}
