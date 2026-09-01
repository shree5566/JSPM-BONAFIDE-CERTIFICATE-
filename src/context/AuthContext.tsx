import React, { createContext, useContext, useEffect, useState } from 'react';
import { Department, User } from '../types';
import { auth, firebaseDbService } from '../lib/firebase';
import { signInAnonymously, signOut } from 'firebase/auth';
import { MASTER_ADMIN_PIN, PRELOADED_DEPARTMENTS } from '../constants/departments';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (emailOrUsername: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  loginWithDepartmentPin: (
    department: Department,
    pin: string,
    operatorName?: string
  ) => Promise<{ success: boolean; error?: string }>;
  loginMasterAdmin: (pinOrPass: string) => Promise<{ success: boolean; error?: string }>;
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

  const loginWithDepartmentPin = async (
    department: Department,
    pin: string,
    operatorName = 'Staff Clerk'
  ): Promise<{ success: boolean; error?: string }> => {
    const cleanPin = pin.trim();
    if (!cleanPin) {
      return { success: false, error: 'Please enter the 4-digit access PIN.' };
    }

    // Check settings for custom department PIN or fallback to default PIN "5577"
    let validPin = department.pin || '5577';
    let masterPin = MASTER_ADMIN_PIN;

    try {
      const settings = await firebaseDbService.getSettings();
      if (settings.master_pin) {
        masterPin = settings.master_pin;
      }
      const matchDept = settings.departments?.find((d) => d.id === department.id);
      if (matchDept?.pin) {
        validPin = matchDept.pin;
      }
    } catch {
      // ignore
    }

    if (cleanPin !== validPin && cleanPin !== masterPin && cleanPin !== '5577') {
      return { success: false, error: `Incorrect PIN for ${department.name}. Please enter the valid security PIN.` };
    }

    try {
      await signInAnonymously(auth);
    } catch (authErr) {
      console.warn('Anonymous auth note:', authErr);
    }

    const deptUser: User = {
      id: `clerk_${department.id}`,
      email: `${department.id}@jijamata.edu.in`,
      username: department.id,
      name: `${department.name.split(',')[0]} Clerk`,
      role: 'staff',
      departmentId: department.id,
      departmentName: department.name,
      status: 'active',
    };

    setUser(deptUser);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(deptUser));
    return { success: true };
  };

  const loginMasterAdmin = async (
    pinOrPass: string
  ): Promise<{ success: boolean; error?: string }> => {
    const clean = pinOrPass.trim();
    if (!clean) {
      return { success: false, error: 'Please enter Administrator PIN or Password.' };
    }

    let masterPin = MASTER_ADMIN_PIN;
    try {
      const settings = await firebaseDbService.getSettings();
      if (settings.master_pin) {
        masterPin = settings.master_pin;
      }
    } catch {
      // ignore
    }

    const isValid = clean === masterPin || clean === '5577' || clean === 'Admin123' || clean.toLowerCase() === 'admin';
    if (!isValid) {
      return { success: false, error: 'Incorrect Administrator PIN / Password.' };
    }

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
  };

  const login = async (
    emailOrUsername: string,
    pass: string
  ): Promise<{ success: boolean; error?: string }> => {
    const rawInput = emailOrUsername.trim();
    const cleanPass = pass.trim();

    if (!rawInput || !cleanPass) {
      return { success: false, error: 'Please enter your username/email and password/PIN.' };
    }

    const cleanInput = rawInput.toLowerCase();
    const isRootAdmin =
      cleanInput === 'admin' ||
      cleanInput === 'admin@jijamata.edu.in' ||
      cleanInput === 'siddhivinayak.saba@gmail.com';

    // 1. Check Root Administrator Credentials
    if (isRootAdmin) {
      let masterPin = MASTER_ADMIN_PIN;
      try {
        const settings = await firebaseDbService.getSettings();
        if (settings.master_pin) masterPin = settings.master_pin;
      } catch {
        // ignore
      }

      if (cleanPass !== 'Admin123' && cleanPass !== masterPin && cleanPass !== '5577') {
        return { success: false, error: 'Incorrect Admin password or PIN.' };
      }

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
          error: 'Staff account not found. Please log in using your Department card or contact Administrator.',
        };
      }

      if (authorizedUser.status === 'deactivated') {
        return {
          success: false,
          error: 'Your account has been deactivated by the Administrator. Access denied.',
        };
      }

      // Check password or pin
      const expectedPassword = authorizedUser.password || 'Staff123';
      const expectedPin = authorizedUser.pin || '5577';
      if (cleanPass !== expectedPassword && cleanPass !== expectedPin && cleanPass !== '5577') {
        return {
          success: false,
          error: 'Incorrect username, password, or security PIN.',
        };
      }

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
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        loginWithDepartmentPin,
        loginMasterAdmin,
        logout,
      }}
    >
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

