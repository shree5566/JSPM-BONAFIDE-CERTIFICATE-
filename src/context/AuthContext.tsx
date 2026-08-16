import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from '../types';
import { auth, googleProvider, firebaseDbService } from '../lib/firebase';
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (emailOrUsername: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_STORAGE_KEY = 'jijamata_bonafide_user_session';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check local storage session for persistent login
    const savedUser = localStorage.getItem(AUTH_STORAGE_KEY);
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser) as User;
        if (parsed.status === 'deactivated') {
          localStorage.removeItem(AUTH_STORAGE_KEY);
          setUser(null);
        } else {
          setUser(parsed);
        }
      } catch {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        setUser(null);
      }
    } else {
      setUser(null);
    }
    setLoading(false);
  }, []);

  const login = async (emailOrUsername: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    const rawInput = emailOrUsername.trim();
    const cleanPass = pass.trim();

    if (!rawInput || !cleanPass) {
      return { success: false, error: 'Please enter your username/email and password.' };
    }

    const cleanInput = rawInput.toLowerCase();
    const isRootAdmin =
      cleanInput === 'admin' ||
      cleanInput === 'admin@jijamata.edu.in' ||
      cleanInput === 'siddhivinayak.saba@gmail.com';

    // 1. Check Root Administrator Credentials
    if (isRootAdmin) {
      if (cleanPass !== 'Admin123') {
        return { success: false, error: 'Incorrect Admin password.' };
      }

      // Establish Firebase Auth connection for Firestore permissions
      try {
        await signInAnonymously(auth);
      } catch (authErr) {
        console.warn('Anonymous auth note:', authErr);
      }

      const adminUser: User = {
        id: 'admin_root',
        email: 'admin@jijamata.edu.in',
        username: 'admin',
        name: 'School Administrator',
        role: 'admin',
        status: 'active',
      };

      setUser(adminUser);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(adminUser));
      return { success: true };
    }

    // 2. For all other staff accounts, verify they were created and authorized by the Admin
    try {
      const authorizedUser = await firebaseDbService.findUserByLogin(rawInput);

      if (!authorizedUser) {
        return {
          success: false,
          error: 'Staff account not found. All staff accounts must be created by the School Administrator in Settings.',
        };
      }

      if (authorizedUser.status === 'deactivated') {
        return {
          success: false,
          error: 'Your account has been deactivated by the Administrator. Access denied.',
        };
      }

      // Check password (matching custom password or default Staff123)
      const expectedPassword = authorizedUser.password || 'Staff123';
      if (cleanPass !== expectedPassword) {
        return {
          success: false,
          error: 'Incorrect password. Please verify your credentials with the School Administrator.',
        };
      }

      // Establish Firebase Auth connection for Firestore permissions
      try {
        await signInAnonymously(auth);
      } catch (authErr) {
        console.warn('Anonymous auth note:', authErr);
      }

      setUser(authorizedUser);
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(authorizedUser));
      return { success: true };
    } catch (err) {
      console.error('Login verification error:', err);
      return {
        success: false,
        error: 'Authentication failed due to network or server error. Please try again.',
      };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.warn('Firebase signOut error:', err);
    }
    setUser(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
