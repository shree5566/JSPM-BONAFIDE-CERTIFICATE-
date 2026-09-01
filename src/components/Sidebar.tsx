import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Department } from '../types';
import {
  LayoutDashboard,
  Users,
  FileText,
  History,
  Settings as SettingsIcon,
  X,
  School,
  Lock,
} from 'lucide-react';

export type NavTab = 'dashboard' | 'students' | 'generate' | 'history' | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  setCurrentTab: (tab: NavTab) => void;
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  activeDepartment?: Department | null;
  activeDepartmentName?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  mobileOpen,
  setMobileOpen,
  activeDepartment,
  activeDepartmentName,
}) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const navItems = [
    {
      id: 'dashboard' as NavTab,
      label: 'Dashboard',
      icon: LayoutDashboard,
      badge: null,
      adminOnly: false,
    },
    {
      id: 'students' as NavTab,
      label: 'Students',
      icon: Users,
      badge: null,
      adminOnly: false,
    },
    {
      id: 'generate' as NavTab,
      label: 'Generate Bonafide',
      icon: FileText,
      badge: null,
      adminOnly: false,
    },
    {
      id: 'history' as NavTab,
      label: 'Certificate History',
      icon: History,
      badge: null,
      adminOnly: false,
    },
    {
      id: 'settings' as NavTab,
      label: 'Settings & Security',
      icon: SettingsIcon,
      badge: isAdmin ? 'Admin' : 'Restricted',
      adminOnly: true,
    },
  ];

  const handleSelect = (id: NavTab) => {
    setCurrentTab(id);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 lg:z-10 h-screen w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ease-in-out ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Top Logo Brand inside Sidebar */}
          <div className="h-16 px-6 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold">
                <School className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-sm text-slate-900 block leading-tight">
                  Bonafide Portal
                </span>
                <span className="text-[10px] text-emerald-700 block font-semibold">
                  Stage 2 • Live
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav list */}
          <nav className="p-4 space-y-1">
            <div className="px-3 py-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
              Main Menu
            </div>

            {navItems.map((item) => {
              const Icon = item.icon;
              const active = currentTab === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-500'}`} />
                    <span>{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer info box */}
        <div className="p-4 border-t border-slate-200">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-bold text-slate-800">
                School Records
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded-md font-semibold">
                Active
              </span>
            </div>
            <p className="text-[11px] text-slate-600 font-medium leading-tight line-clamp-2" title={activeDepartment?.name || activeDepartmentName || 'School Department'}>
              {activeDepartment?.name || activeDepartmentName || 'Jijamata Madhyamik Va Uchha Madhyamik Vidyalaya, Sarati'}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};
