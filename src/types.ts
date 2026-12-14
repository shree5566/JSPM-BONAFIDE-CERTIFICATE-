export type Gender = 'Male' | 'Female';
export type StudentStatus = 'Active' | 'Inactive';

export interface Department {
  id: string;
  name: string;
  address: string;
  prefix: string;
  designation: string; // e.g. "PRINCIPAL / HEAD MASTER" or "PRINCIPAL"
  pin: string; // Default: "5577"
  logoUrl?: string; // custom logo or fallback
  academic_year?: string;
  classes?: string[];
  is_default?: boolean;
  isDefault?: boolean;
  created_at?: string;
}

export interface Student {
  id: string;
  departmentId?: string; // e.g. 'sec_jr' | 'college' | custom
  student_name: string;
  parent_name?: string;
  father_name?: string;
  fatherName?: string;
  religion: string;
  caste?: string | null;
  gr_number: string;
  gender: Gender;
  date_of_birth: string; // YYYY-MM-DD
  birth_place: string; // e.g. Sarati, Tal - Indapur, Dist - Pune
  class: string; // e.g., '5th', '6th', '10th', '12th Science', 'F.Y. B.Com.'
  division: string; // e.g., 'A', 'B'
  academic_year: string; // e.g., '2026-27'
  address?: string;
  status: StudentStatus;
  admission_number?: string;
  admission_date?: string;
  created_at: string;
  updated_at: string;
}

export interface CertificateSettings {
  address: string;
  addressFontSize?: number; // Range: 8pt to 14pt, Default: 10pt
  logoSize: number; // Range: 16mm to 32mm, Default: 24mm
  headerFontSize: number; // Range: 12pt to 18pt, Default: 15pt
  bannerSpacing: number; // Range: 4mm to 16mm, Default: 10mm
  bodyFontSize: number; // Range: 10pt to 14pt, Default: 12pt
  bodyLineHeight: number; // Range: 1.3 to 2.2, Default: 1.7
  qrCodeSize: number; // Range: 20mm to 30mm, Default: 25mm
  principalName?: string; // Optional Signatory / Principal Name
  designation?: string; // e.g. "PRINCIPAL", "HEAD MASTER / HEAD MISTRESS"
  department_name?: string; // e.g. Department / School full name
}

export const DEFAULT_CERTIFICATE_SETTINGS: CertificateSettings = {
  address: 'Tal - Indapur, Dist - Pune 413103',
  addressFontSize: 10,
  logoSize: 24,
  headerFontSize: 15,
  bannerSpacing: 10,
  bodyFontSize: 12,
  bodyLineHeight: 1.7,
  qrCodeSize: 25,
  principalName: '',
  designation: 'PRINCIPAL / HEAD MASTER',
};

export interface SchoolSettings {
  id: string;
  school_name: string;
  address: string;
  certificate_prefix: string;
  academic_year: string;
  principal_name?: string; // Optional
  principalName?: string; // Optional alias
  designation?: string;
  department_name?: string;
  logo_url: string;
  signature_url: string;
  // Dynamic Multi-Department Registry
  departments?: Department[];
  master_pin?: string;
  // Watermark Settings
  watermark_enabled?: boolean;
  watermark_opacity?: number; // percentage, e.g. 10 for 10%
  watermark_size?: 'small' | 'medium' | 'large';
  watermark_position?: 'center';
  watermark_rotation?: number; // degrees, default 0
  watermark_show_in_pdf?: boolean;
  watermark_show_in_print?: boolean;
  // Certificate Customizer Layout & Typography Settings
  certificate_settings?: CertificateSettings;
  customizer?: CertificateSettings;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  username?: string;
  password?: string;
  pin?: string;
  name: string;
  role: 'admin' | 'staff';
  departmentId?: string; // locked department for clerk, 'all' or undefined for admin
  departmentName?: string;
  status?: 'active' | 'deactivated';
  created_at?: string;
  updated_at?: string;
}

export interface StudentFilterOptions {
  search: string;
  departmentFilter?: string;
  classFilter: string;
  academicYearFilter: string;
  statusFilter: string;
}

export type CertificateStatus = 'Issued' | 'Cancelled';

export interface Certificate {
  id: string;
  certificate_number: string;
  sequence_number: number;
  student_id: string;
  departmentId?: string; // 'sec_jr' | 'college' | custom
  department_name_snapshot?: string;
  department_address_snapshot?: string;
  department_designation_snapshot?: string;
  department_prefix_snapshot?: string;
  purpose?: string; // Scholarship, Bus Pass, Admission, Bank Account, Other
  language?: 'en' | 'mr'; // English or Marathi
  student_name_snapshot: string;
  parent_name_snapshot?: string;
  father_name_snapshot?: string;
  religion_snapshot: string;
  caste_snapshot?: string | null;
  gr_number_snapshot: string;
  gender_snapshot: Gender;
  date_of_birth_snapshot: string;
  birth_place_snapshot: string;
  class_snapshot: string;
  division_snapshot: string;
  academic_year: string;
  certificate_date: string;
  admission_number_snapshot?: string;
  admission_date_snapshot?: string;
  created_at: string;
  created_by: string;
  status: CertificateStatus;
  cancellation_reason?: string;
  cancelled_at?: string;
  cancelled_by?: string;
}

export interface CertificateFilterOptions {
  search: string;
  classFilter: string;
  academicYearFilter: string;
  statusFilter: string;
}

export interface AcademicYearCounter {
  id: string;
  academic_year: string;
  last_number: number;
  updated_at: string;
}

export interface SerialSuggestionInfo {
  nextSerial: number;
  formattedCertNumber: string;
  prefix: string;
  academicYear: string;
  lastIssuedSerial: number;
  lastIssuedCertNumber: string | null;
  lastIssuedStudentName?: string | null;
  lastIssuedDate?: string | null;
  totalIssued: number;
  availableGaps: number[];
  usedSerials: number[];
  serialToCertMap: Record<number, { certNumber: string; studentName: string; date: string; status: CertificateStatus }>;
}
