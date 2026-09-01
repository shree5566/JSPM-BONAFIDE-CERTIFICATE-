import { Department } from '../types';

export const PRELOADED_DEPARTMENTS: Department[] = [
  {
    id: 'sec_jr',
    name: 'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati',
    address: 'Tal - Indapur, Dist - Pune 413103',
    prefix: 'BON/JMV/2026-27/',
    designation: 'PRINCIPAL / HEAD MASTER',
    pin: '5577',
    is_default: true,
    academic_year: '2026-27',
  },
  {
    id: 'college',
    name: 'Jijamata Mahavidyalaya, Sarati',
    address: 'Tal - Indapur, Dist - Pune 413103',
    prefix: 'BON/JM/2026-27/',
    designation: 'PRINCIPAL',
    pin: '5577',
    is_default: true,
    academic_year: '2026-27',
  },
];

export const MASTER_ADMIN_PIN = '5577';

export const SEC_JR_CLASSES = [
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

export const COLLEGE_CLASSES = [
  'F.Y. B.A.',
  'S.Y. B.A.',
  'T.Y. B.A.',
  'F.Y. B.Com.',
  'S.Y. B.Com.',
  'T.Y. B.Com.',
  'F.Y. B.Sc.',
  'S.Y. B.Sc.',
  'T.Y. B.Sc.',
  'Other',
];

export const ALL_AVAILABLE_CLASSES = [
  ...SEC_JR_CLASSES,
  ...COLLEGE_CLASSES.filter((c) => c !== 'Other'),
  'Other',
];

export function getDepartmentClasses(departmentId?: string | null): string[] {
  if (!departmentId || departmentId === 'sec_jr') {
    return SEC_JR_CLASSES;
  }
  if (departmentId === 'college') {
    return COLLEGE_CLASSES;
  }
  return ALL_AVAILABLE_CLASSES;
}

export const BONAFIDE_PURPOSES = [
  'Scholarship Application',
  'ST / Bus Concession Pass',
  'Higher Education / College Admission',
  'Bank Account Opening',
  'Hostel Admission',
  'Passport / Visa Application',
  'Aadhaar Card Update / Identity Proof',
  'Government Scheme / Verification',
  'General Official Purpose',
  'Other',
];
