import jsPDF from 'jspdf';
import html2canvas from 'html2canvas-pro';
import { Certificate, SchoolSettings } from '../types';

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

/**
 * Converts date string into words for official register clarity
 * Example: 2012-05-14 -> "Fourteenth May Two Thousand Twelve"
 */
export function formatDateInWords(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return '';
    const [yearStr, monthStr, dayStr] = parts;
    const day = parseInt(dayStr, 10);
    const month = parseInt(monthStr, 10);
    const year = parseInt(yearStr, 10);

    const ordinals = [
      '', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth',
      'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth',
      'Twenty-First', 'Twenty-Second', 'Twenty-Third', 'Twenty-Fourth', 'Twenty-Fifth', 'Twenty-Sixth', 'Twenty-Seventh', 'Twenty-Eighth', 'Twenty-Ninth', 'Thirtieth', 'Thirty-First'
    ];

    const months = [
      '', 'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const yearWords = convertNumberToWords(year);
    const dayWord = ordinals[day] || `${day}`;
    const monthWord = months[month] || `${month}`;

    return `${dayWord} ${monthWord} ${yearWords}`;
  } catch {
    return '';
  }
}

function convertNumberToWords(num: number): string {
  if (num === 2000) return 'Two Thousand';
  if (num > 2000 && num < 2100) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];

    const rem = num - 2000;
    if (rem < 10) return `Two Thousand ${ones[rem]}`;
    if (rem < 20) return `Two Thousand ${teens[rem - 10]}`;
    const tenDigit = Math.floor(rem / 10);
    const oneDigit = rem % 10;
    return `Two Thousand ${tens[tenDigit]}${oneDigit ? ' ' + ones[oneDigit] : ''}`;
  }
  return `${num}`;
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
