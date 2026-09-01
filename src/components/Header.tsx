import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Menu, Calendar, User as UserIcon, Building2, ChevronDown } from 'lucide-react';
import { Department, SchoolSettings } from '../types';
import { PRELOADED_DEPARTMENTS } from '../constants/departments';

interface HeaderProps {
  settings: SchoolSettings;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  activeDepartmentId?: string;
  onDepartmentChange?: (deptId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  mobileMenuOpen,
  setMobileMenuOpen,
  activeDepartmentId = 'sec_jr',
  onDepartmentChange,
}) => {
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'admin';
  const depts = settings.departments && settings.departments.length > 0 ? settings.departments : PRELOADED_DEPARTMENTS;
  const currentDept = depts.find((d) => d.id === activeDepartmentId) || depts[0];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Left section */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none shrink-0"
              aria-label="Toggle navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 min-w-0">
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt="School Logo"
                  className="w-10 h-10 sm:w-11 sm:h-11 object-contain shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 bg-slate-900 text-amber-400 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border border-slate-700">
                  J
                </div>
              )}

              <div className="min-w-0">
                <h1 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {currentDept?.name || settings.school_name}
                </h1>
                <div className="flex items-center gap-2 text-[10px] sm:text-xs text-slate-500 truncate">
                  <span>Tal - Indapur, Dist - Pune</span>
                  <span className="hidden md:inline font-mono font-bold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200/60">
                    {currentDept?.prefix}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right section */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Department Switcher (Admin) or Locked Department Badge (Clerk) */}
            {isAdmin && onDepartmentChange ? (
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
                <Building2 className="w-3.5 h-3.5 text-indigo-600 ml-1.5 shrink-0" />
                <select
                  value={activeDepartmentId}
                  onChange={(e) => onDepartmentChange(e.target.value)}
                  className="bg-transparent text-xs font-bold text-slate-900 py-1 pr-2 rounded-lg outline-none cursor-pointer"
                  title="Switch Active Department"
                >
                  <option value="all">🌐 All Departments (Master)</option>
                  {depts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name.split(',')[0]}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold rounded-xl">
                <Building2 className="w-3.5 h-3.5 text-amber-700" />
                <span className="truncate max-w-[150px]">
                  {currentDept?.name.split(',')[0] || 'Department'}
                </span>
              </div>
            )}

            {/* Academic Year badge */}
            <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>AY: {settings.academic_year}</span>
            </div>

            {/* Staff User */}
            {user && (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="hidden md:flex flex-col items-end text-right">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 truncate max-w-[120px]">
                      {user.name}
                    </span>
                    <span
                      className={`text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
                        user.role === 'admin'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-blue-100 text-blue-800 border border-blue-200'
                      }`}
                    >
                      {user.role}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={logout}
                  title="Sign Out"
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

