import React from 'react';
import { useAuth } from '../context/AuthContext';
import { LogOut, Menu, Calendar, User as UserIcon } from 'lucide-react';
import { SchoolSettings } from '../types';

interface HeaderProps {
  settings: SchoolSettings;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({
  settings,
  mobileMenuOpen,
  setMobileMenuOpen,
}) => {
  const { user, logout } = useAuth();

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left section */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition focus:outline-none"
              aria-label="Toggle navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              {settings.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt="School Logo"
                  className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center font-bold text-sm shrink-0">
                  J
                </div>
              )}

              <div>
                <h1 className="text-sm font-bold text-slate-900 truncate max-w-[220px] sm:max-w-md">
                  {settings.school_name}
                </h1>
                <p className="text-xs text-slate-500 truncate max-w-[200px] sm:max-w-sm hidden sm:block">
                  {settings.address}
                </p>
              </div>
            </div>
          </div>

          {/* Right section */}
          <div className="flex items-center gap-3">
            {/* Academic Year badge */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-full">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              <span>AY: {settings.academic_year}</span>
            </div>

            {/* Staff User */}
            {user && (
              <div className="flex items-center gap-2 pl-2 sm:pl-3 border-l border-slate-200">
                <div className="hidden md:flex flex-col items-end text-right">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-slate-900 truncate max-w-[140px]">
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
                  <span className="text-[10px] text-slate-500 truncate max-w-[140px]">
                    {user.email}
                  </span>
                </div>

                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                    user.role === 'admin' ? 'bg-amber-900 text-amber-100' : 'bg-slate-800 text-white'
                  }`}
                >
                  <UserIcon className="w-4 h-4" />
                </div>

                <button
                  type="button"
                  onClick={logout}
                  title="Sign Out"
                  className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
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
