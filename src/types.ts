export type Gender = 'Male' | 'Female';
export type StudentStatus = 'Active' | 'Inactive';

export interface Student {
  id: string;
  student_name: string;
  parent_name?: string;
  father_name?: string;
  religion: string;
  caste: string;
  gr_number: string;
  gender: Gender;
  date_of_birth: string; // YYYY-MM-DD
  birth_place: string; // e.g. Sarati, Tal - Indapur, Dist - Pune
  class: string; // e.g., '5th', '6th', '10th', '12th Science'
  division: string; // e.g., 'A', 'B'
  academic_year: string; // e.g., '2026-27'
  address?: string;
  status: StudentStatus;
  admission_number?: string;
  admission_date?: string;
  created_at: string;
  updated_at: string;
}

export interface SchoolSettings {
  id: string;
  school_name: string;
  address: string;
  certificate_prefix: string;
  academic_year: string;
  principal_name: string;
  logo_url: string;
  signature_url: string;
  // Watermark Settings
  watermark_enabled?: boolean;
  watermark_opacity?: number; // percentage, e.g. 10 for 10%
  watermark_size?: 'small' | 'medium' | 'large';
  watermark_position?: 'center';
  watermark_rotation?: number; // degrees, default 0
  watermark_show_in_pdf?: boolean;
  watermark_show_in_print?: boolean;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  username?: string;
  password?: string;
  name: string;
  role: 'admin' | 'staff';
  status?: 'active' | 'deactivated';
  created_at?: string;
  updated_at?: string;
}

export interface StudentFilterOptions {
  search: string;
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
  student_name_snapshot: string;
  parent_name_snapshot?: string;
  religion_snapshot: string;
  caste_snapshot: string;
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
