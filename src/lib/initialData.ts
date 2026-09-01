import { CertificateSettings, DEFAULT_CERTIFICATE_SETTINGS, SchoolSettings, Student } from '../types';
import { DEFAULT_LOGO_DATA_URL } from './defaultLogo';
import { PRELOADED_DEPARTMENTS, MASTER_ADMIN_PIN } from '../constants/departments';

export const DEFAULT_SCHOOL_SETTINGS: SchoolSettings = {
  id: 'default',
  school_name: 'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati',
  address: 'Tal - Indapur, Dist - Pune 413103',
  certificate_prefix: 'BON',
  academic_year: '2026-27',
  principal_name: '',
  principalName: '',
  designation: 'PRINCIPAL / HEAD MASTER',
  department_name: 'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati',
  departments: PRELOADED_DEPARTMENTS,
  master_pin: MASTER_ADMIN_PIN,
  logo_url: DEFAULT_LOGO_DATA_URL,
  signature_url: 'https://images.unsplash.com/photo-1600132806370-bf17e65e942f?w=200&auto=format&fit=crop&q=80',
  watermark_enabled: true,
  watermark_opacity: 10,
  watermark_size: 'medium',
  watermark_position: 'center',
  watermark_rotation: 0,
  watermark_show_in_pdf: true,
  watermark_show_in_print: true,
  certificate_settings: DEFAULT_CERTIFICATE_SETTINGS,
  customizer: DEFAULT_CERTIFICATE_SETTINGS,
  updated_at: new Date().toISOString(),
};

// Clean starting state with zero dummy/mock students
export const INITIAL_STUDENTS: Student[] = [];

export const AVAILABLE_CLASSES = [
  '5th',
  '6th',
  '7th',
  '8th',
  '9th',
  '10th',
  '11th Arts',
  '11th Commerce',
  '11th Science',
  '12th Arts',
  '12th Commerce',
  '12th Science',
];

export const AVAILABLE_DIVISIONS = ['A', 'B', 'C', 'D'];

export const ACADEMIC_YEARS = ['2026-27', '2027-28', '2028-29', '2029-30', '2030-31'];

export const COMMON_RELIGIONS = [
  'Hindu',
  'Muslim',
  'Jain',
  'Buddhist',
  'Christian',
  'Sikh',
  'Other',
];

export const COMMON_CASTES = [
  'Maratha',
  'Lingayat',
  'Brahmin',
  'Mali',
  'Dhangar',
  'Vanjari',
  'Koli',
  'SC',
  'ST',
  'OBC',
  'NT',
  'VJNT',
  'SBC',
  'Open',
  'Other',
];

