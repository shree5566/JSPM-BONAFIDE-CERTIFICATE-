# Firestore Security Specification - Jijamata Bonafide Certificate Portal

## 1. Zero-Trust Access Model & RBAC
- **Unauthenticated Visitors**: Zero access to any database collection. All read/write operations rejected.
- **Staff Role (`role: 'staff'`)**:
  - Read access to `students`, `certificates`, `school_settings`, `academic_year_counters`.
  - Create and update access to `students` and `certificates`.
  - Increment sequence in `academic_year_counters`.
  - CANNOT delete students.
  - CANNOT modify `school_settings` (school name, prefix, logo, signature, watermarks).
  - CANNOT read, create, update, or delete users in `/users`.
- **Admin Role (`role: 'admin'`)**:
  - Full management access across all collections including `/users`, `/students`, `/certificates`, `/school_settings`, `/academic_year_counters`.
  - Ability to add, activate, deactivate, and assign roles to staff accounts.
- **Deactivated Accounts (`status: 'deactivated'`)**:
  - Rejected from all Firestore read and write operations even if authenticated.

## 2. Collection Invariants
1. `/users/{userId}`:
   - Schema validation: `id` (<=128), `email` (<=150), `name` (<=150), `role` in ['admin', 'staff'], `status` in ['active', 'deactivated'].
   - Read: Allowed for self or Admin.
   - Write/Delete: Admin only.
2. `/students/{studentId}`:
   - Schema validation: `student_name` (<=150), `gr_number` (<=50), `class` (<=50), `academic_year` (<=30), `status` in ['Active', 'Inactive'].
   - Read: Authenticated and active users.
   - Create/Update: Authenticated and active users.
   - Delete: Admin only.
3. `/school_settings/{settingsId}`:
   - Schema validation: `school_name` (<=200), `academic_year` (<=30), `principal_name` (<=150).
   - Read: Authenticated users (for certificate generation and header display).
   - Write: Admin only.
4. `/certificates/{certificateId}`:
   - Schema validation: `certificate_number` (<=50), `student_id` (<=100), `student_name_snapshot` (<=150), `status` in ['Issued', 'Cancelled'].
   - Read: Authenticated users.
   - Create: Authenticated users (with sequential atomic numbering).
   - Update: Authenticated users (only for cancellation status change with cancellation reason).
   - Delete: Admin only.
5. `/academic_year_counters/{counterId}`:
   - Schema validation: `academic_year` (<=30), `last_number` (number).
   - Read/Write: Authenticated users.

## 3. The Dirty Dozen Payloads & Attack Scenarios
1. Unauthenticated write to `/students/std-1` -> Expected: PERMISSION_DENIED
2. Unauthenticated read of `/students` -> Expected: PERMISSION_DENIED
3. Staff user attempting to update `/school_settings/default` -> Expected: PERMISSION_DENIED
4. Staff user attempting to delete `/students/std-1` -> Expected: PERMISSION_DENIED
5. Staff user attempting to list or modify `/users` -> Expected: PERMISSION_DENIED
6. Deactivated staff user attempting to read certificates -> Expected: PERMISSION_DENIED
7. Oversized `student_name` (>150 chars) on student create -> Expected: PERMISSION_DENIED
8. Invalid `status` ("Pending" instead of "Active"/"Inactive") -> Expected: PERMISSION_DENIED
9. Malformed document ID with unsafe characters (`/students/bad!!id`) -> Expected: PERMISSION_DENIED
10. Unauthenticated write to `/certificates/cert-1` -> Expected: PERMISSION_DENIED
11. Unauthenticated read to `/academic_year_counters/yr_2026_27` -> Expected: PERMISSION_DENIED
12. Attempt to create user with non-admin auth -> Expected: PERMISSION_DENIED

