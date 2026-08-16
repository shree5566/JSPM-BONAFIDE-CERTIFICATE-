-- Supabase Database Schema for Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati
-- School Bonafide Certificate Web Application (Stage 1)

-- 1. Create Students Table
CREATE TABLE IF NOT EXISTS public.students (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  student_name TEXT NOT NULL,
  parent_name TEXT NOT NULL,
  gr_number TEXT NOT NULL UNIQUE,
  date_of_birth DATE NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  class TEXT NOT NULL,
  division TEXT NOT NULL,
  academic_year TEXT NOT NULL,
  admission_number TEXT,
  admission_date DATE,
  address TEXT,
  status TEXT DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Indexes for High Performance Search
CREATE INDEX IF NOT EXISTS idx_students_gr_number ON public.students(gr_number);
CREATE INDEX IF NOT EXISTS idx_students_student_name ON public.students(student_name);
CREATE INDEX IF NOT EXISTS idx_students_academic_year ON public.students(academic_year);
CREATE INDEX IF NOT EXISTS idx_students_class ON public.students(class);

-- 3. Enable Row Level Security (RLS) on Students Table
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

-- Security Policies (Authenticated school staff only)
CREATE POLICY "Authenticated staff can select students"
  ON public.students FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated staff can insert students"
  ON public.students FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated staff can update students"
  ON public.students FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated staff can delete students"
  ON public.students FOR DELETE
  TO authenticated
  USING (true);

-- 4. Create School Settings Table
CREATE TABLE IF NOT EXISTS public.school_settings (
  id TEXT PRIMARY KEY DEFAULT '1',
  school_name TEXT NOT NULL DEFAULT 'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati',
  address TEXT NOT NULL DEFAULT 'Tal - Indapur, Dist - Pune 413103',
  certificate_prefix TEXT DEFAULT 'BON',
  academic_year TEXT DEFAULT '2026-27',
  principal_name TEXT DEFAULT 'Shri. S. R. Patil (Headmaster)',
  logo_url TEXT,
  signature_url TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on School Settings
ALTER TABLE public.school_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated staff can access school settings"
  ON public.school_settings FOR ALL
  TO authenticated
  USING (true);

-- Pre-seed default school settings row
INSERT INTO public.school_settings (id, school_name, address, certificate_prefix, academic_year, principal_name)
VALUES (
  '1',
  'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati',
  'Tal - Indapur, Dist - Pune 413103',
  'BON',
  '2026-27',
  'Shri. S. R. Patil (Headmaster)'
) ON CONFLICT (id) DO NOTHING;
