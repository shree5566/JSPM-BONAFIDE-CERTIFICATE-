import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SchoolSettings, Student } from '../types';
import { DEFAULT_SCHOOL_SETTINGS, INITIAL_STUDENTS } from './initialData';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl.startsWith('https://') && 
  supabaseUrl.includes('.supabase.co')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Local Storage Persistence Layer for offline/demo operation
const STORAGE_KEYS = {
  STUDENTS: 'jijamata_bonafide_students_v1',
  SETTINGS: 'jijamata_bonafide_settings_v1',
  SESSION: 'jijamata_bonafide_session_v1',
};

// Data service helpers
export const dbService = {
  // Get School Settings
  async getSettings(): Promise<SchoolSettings> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('school_settings')
          .select('*')
          .eq('id', '1')
          .maybeSingle();

        if (error) {
          console.warn('Supabase getSettings error, falling back to local storage:', error);
        } else if (data) {
          return data as SchoolSettings;
        }
      } catch (err) {
        console.warn('Supabase fetch failed:', err);
      }
    }

    // Local Storage Fallback
    const local = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (local) {
      try {
        return JSON.parse(local);
      } catch {
        // use default
      }
    }
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SCHOOL_SETTINGS));
    return DEFAULT_SCHOOL_SETTINGS;
  },

  // Save School Settings
  async saveSettings(settings: SchoolSettings): Promise<SchoolSettings> {
    const updated = {
      ...settings,
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('school_settings')
          .upsert({ ...updated, id: '1' });

        if (error) {
          console.error('Supabase saveSettings error:', error);
        }
      } catch (err) {
        console.error('Supabase saveSettings exception:', err);
      }
    }

    // Always keep Local Storage in sync for instant responsiveness
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
    return updated;
  },

  // Get All Students
  async getStudents(): Promise<Student[]> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.warn('Supabase getStudents error, falling back to local storage:', error);
        } else if (data) {
          return data as Student[];
        }
      } catch (err) {
        console.warn('Supabase getStudents failed:', err);
      }
    }

    const local = localStorage.getItem(STORAGE_KEYS.STUDENTS);
    if (local) {
      try {
        return JSON.parse(local);
      } catch {
        // parse error
      }
    }

    // Pre-seed with initial students
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
    return INITIAL_STUDENTS;
  },

  // Create Student
  async createStudent(studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>): Promise<Student> {
    // Check duplicate GR Number
    const existing = await this.getStudents();
    const duplicate = existing.find(
      (s) => s.gr_number.trim().toLowerCase() === studentData.gr_number.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`A student with GR Number "${studentData.gr_number}" already exists!`);
    }

    const newStudent: Student = {
      ...studentData,
      id: 'std-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('students')
          .insert([newStudent])
          .select()
          .single();

        if (error) {
          console.error('Supabase createStudent error:', error);
          if (error.code === '23505') { // Unique constraint violation code
            throw new Error(`A student with GR Number "${studentData.gr_number}" already exists in Supabase!`);
          }
        } else if (data) {
          // Sync local
          const updatedList = [data as Student, ...existing];
          localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(updatedList));
          return data as Student;
        }
      } catch (err: unknown) {
        if (err instanceof Error) throw err;
      }
    }

    const updatedList = [newStudent, ...existing];
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(updatedList));
    return newStudent;
  },

  // Update Student
  async updateStudent(id: string, studentData: Omit<Student, 'id' | 'created_at' | 'updated_at'>): Promise<Student> {
    const existing = await this.getStudents();
    
    // Check duplicate GR Number (excluding current student)
    const duplicate = existing.find(
      (s) => s.id !== id && s.gr_number.trim().toLowerCase() === studentData.gr_number.trim().toLowerCase()
    );
    if (duplicate) {
      throw new Error(`A student with GR Number "${studentData.gr_number}" already exists!`);
    }

    const current = existing.find((s) => s.id === id);
    const updatedStudent: Student = {
      ...studentData,
      id,
      created_at: current?.created_at || new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('students')
          .update(updatedStudent)
          .eq('id', id);

        if (error) {
          console.error('Supabase updateStudent error:', error);
        }
      } catch (err) {
        console.error('Supabase update error:', err);
      }
    }

    const updatedList = existing.map((s) => (s.id === id ? updatedStudent : s));
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(updatedList));
    return updatedStudent;
  },

  // Delete Student
  async deleteStudent(id: string): Promise<boolean> {
    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase
          .from('students')
          .delete()
          .eq('id', id);

        if (error) {
          console.error('Supabase deleteStudent error:', error);
        }
      } catch (err) {
        console.error('Supabase delete error:', err);
      }
    }

    const existing = await this.getStudents();
    const updatedList = existing.filter((s) => s.id !== id);
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(updatedList));
    return true;
  },
};
