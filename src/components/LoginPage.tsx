import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Department } from '../types';
import { PRELOADED_DEPARTMENTS } from '../constants/departments';
import {
  School,
  Lock,
  ArrowRight,
  ShieldCheck,
  LogIn,
  AlertCircle,
  User,
  GraduationCap,
  Building2,
  KeyRound,
  Sparkles,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';

interface LoginPageProps {
  schoolName: string;
  departments?: Department[];
}

export const LoginPage: React.FC<LoginPageProps> = ({ schoolName, departments = PRELOADED_DEPARTMENTS }) => {
  const { login, loginWithDepartmentPin, loginMasterAdmin } = useAuth();
  
  // Login mode: 'cards' | 'dept_pin' | 'custom_login'
  const [activeMode, setActiveMode] = useState<'cards' | 'dept_pin' | 'custom_login'>('cards');
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [deptPin, setDeptPin] = useState('');
  
  // Custom Login State
  const [emailOrUsername, setEmailOrUsername] = useState('');
  const [password, setPassword] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSelectDept = (dept: Department) => {
    setSelectedDept(dept);
    setDeptPin('');
    setError(null);
    setActiveMode('dept_pin');
  };

  const handleDeptPinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept) return;
    setError(null);
    setLoading(true);

    try {
      const res = await loginWithDepartmentPin(selectedDept, deptPin);
      if (!res.success) {
        setError(res.error || 'Invalid 4-digit PIN for this department.');
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await login(emailOrUsername, password);
      if (!res.success) {
        setError(res.error || 'Invalid credentials.');
      }
    } catch {
      setError('An unexpected authentication error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const activeDepartmentsList = departments.length > 0 ? departments : PRELOADED_DEPARTMENTS;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-10 sm:px-6 lg:px-8 text-slate-800 relative">
      <div className="sm:mx-auto sm:w-full sm:max-w-xl relative z-10">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-gradient-to-tr from-amber-600 to-amber-500 text-white rounded-2xl flex items-center justify-center shadow-md border border-amber-400/40">
            <School className="w-9 h-9" />
          </div>
        </div>
        <p className="mt-3 text-center text-xs font-bold tracking-[0.2em] uppercase text-amber-700">
          Jijamata Shikshan Prasarak Mandal
        </p>
        <h2 className="mt-1 text-center text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 font-serif">
          Bonafide Certificate Portal
        </h2>
        <p className="mt-1 text-center text-xs sm:text-sm text-slate-600">
          Official Multi-Department Issuance & Record Management System
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-xl px-4 sm:px-0 relative z-10">
        <div className="bg-white border border-slate-200 shadow-md rounded-3xl p-6 sm:p-8">
          
          {error && (
            <div className="mb-5 bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-2xl text-xs sm:text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold uppercase tracking-wider text-rose-900 text-xs">Access Denied</p>
                <p className="mt-0.5 text-xs text-rose-700">{error}</p>
              </div>
            </div>
          )}

          {/* MODE 1: Quick-Access Department Selection Cards */}
          {activeMode === 'cards' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Select Department to Sign In
                </span>
                <span className="text-[11px] bg-slate-100 text-slate-700 font-semibold px-2.5 py-0.5 rounded-full border border-slate-200">
                  Quick Access
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5">
                {activeDepartmentsList.map((dept) => {
                  const isCollege = dept.id === 'college';
                  return (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => handleSelectDept(dept)}
                      className="group relative text-left p-4 sm:p-5 rounded-2xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200 hover:border-amber-300 transition-all shadow-xs flex items-start gap-3 sm:gap-4 cursor-pointer"
                    >
                      {/* Department Emblem / Icon */}
                      <div
                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                          dept.logoUrl
                            ? 'bg-white p-1 border-slate-200 shadow-2xs'
                            : isCollege
                            ? 'bg-purple-100 text-purple-700 border-purple-200'
                            : 'bg-blue-100 text-blue-700 border-blue-200'
                        }`}
                      >
                        {dept.logoUrl ? (
                          <img
                            src={dept.logoUrl}
                            alt={dept.name}
                            className="w-full h-full object-contain"
                            referrerPolicy="no-referrer"
                          />
                        ) : isCollege ? (
                          <GraduationCap className="w-6 h-6" />
                        ) : (
                          <Building2 className="w-6 h-6" />
                        )}
                      </div>

                      {/* Content Section - Unconstrained natural wrapping */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-sm sm:text-base text-slate-900 group-hover:text-amber-800 transition leading-snug break-words">
                          {dept.name}
                        </h3>
                        
                        <p className="text-xs text-slate-600 mt-1 leading-normal break-words">
                          {dept.address}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] text-slate-500">
                          <span className="bg-white px-2 py-0.5 rounded text-slate-700 border border-slate-300 font-mono shrink-0 shadow-2xs">
                            Prefix: {dept.prefix}
                          </span>
                          <span className="text-slate-400 hidden sm:inline">•</span>
                          <span className="text-amber-700 hover:text-amber-800 font-sans font-medium flex items-center gap-0.5">
                            <span>Click to enter PIN</span>
                          </span>
                        </div>
                      </div>

                      <div className="self-center pl-1 sm:pl-2 text-slate-400 group-hover:text-amber-700 group-hover:translate-x-1 transition shrink-0">
                        <ChevronRight className="w-5 h-5" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Dual Login Access Toggle */}
              <div className="mt-6 pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setActiveMode('custom_login');
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 hover:text-slate-900 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
                >
                  <KeyRound className="w-4 h-4 text-amber-600" />
                  <span>Switch to Official Username / Password Login</span>
                </button>
              </div>
            </div>
          )}

          {/* MODE 2: Department PIN Entry */}
          {activeMode === 'dept_pin' && selectedDept && (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setActiveMode('cards');
                }}
                className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition font-medium cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Departments</span>
              </button>

              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200">
                <span className="text-[10px] uppercase font-bold tracking-wider text-amber-700">
                  Selected Department
                </span>
                <h3 className="font-bold text-sm sm:text-base text-slate-900 mt-1 leading-snug break-words">
                  {selectedDept.name}
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-normal break-words">{selectedDept.address}</p>
                <div className="mt-2.5 inline-block text-[11px] font-mono bg-white px-2.5 py-1 rounded-lg text-slate-800 border border-slate-300 shadow-2xs">
                  Prefix: {selectedDept.prefix}
                </div>
              </div>

              <form onSubmit={handleDeptPinSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Enter 4-Digit Access PIN
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      autoFocus
                      required
                      value={deptPin}
                      onChange={(e) => setDeptPin(e.target.value)}
                      placeholder="Enter 4-digit PIN"
                      className="w-full pl-10 pr-3.5 py-3 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm font-mono text-slate-900 outline-none transition placeholder:text-slate-400 shadow-2xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span>Verifying PIN...</span>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Open Department Session</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* MODE 3: Administrator / Alphanumeric Staff Login */}
          {activeMode === 'custom_login' && (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setActiveMode('cards');
                }}
                className="text-xs text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition font-medium cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Switch to Quick Department PIN Login</span>
              </button>

              <div className="border-b border-slate-200 pb-2">
                <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-amber-600" />
                  <span>Official Username / Password Login</span>
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Sign in with Master Administrator credentials or Staff account
                </p>
              </div>

              <form onSubmit={handleCustomSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Username / Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={emailOrUsername}
                      onChange={(e) => setEmailOrUsername(e.target.value)}
                      placeholder="e.g. admin or staff username"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    Password or Security PIN
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password or 4-digit PIN"
                      className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-slate-900 focus:border-slate-900 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 shadow-2xs"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold rounded-xl shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <span>Authenticating...</span>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      <span>Sign In</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-200 text-center">
            <p className="text-[11px] text-slate-500">
              Department clerk sessions are locked to their respective branch. Administrators have global switching access.
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Official Bonafide Certificate Portal • Jijamata Vidyalaya & Mahavidyalaya, Sarati
        </p>
      </div>
    </div>
  );
};

