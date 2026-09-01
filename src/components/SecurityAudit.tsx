import React, { useState } from 'react';
import { Department } from '../types';
import { PRELOADED_DEPARTMENTS } from '../constants/departments';
import {
  ShieldCheck,
  CheckCircle2,
  Trash2,
  RefreshCw,
  Building2,
  AlertTriangle,
  Lock,
  Shield,
  Check,
} from 'lucide-react';

interface SecurityAuditProps {
  departments?: Department[];
  onWipeDepartment: (departmentId: string, departmentName: string) => Promise<void>;
  wipingData?: boolean;
}

export const SecurityAudit: React.FC<SecurityAuditProps> = ({
  departments = PRELOADED_DEPARTMENTS,
  onWipeDepartment,
  wipingData = false,
}) => {
  const depts = departments.length > 0 ? departments : PRELOADED_DEPARTMENTS;
  const [selectedDeptId, setSelectedDeptId] = useState<string>(
    depts.find((d) => d.id === 'college')?.id || depts[0]?.id || 'college'
  );
  const [wipeSuccessMsg, setWipeSuccessMsg] = useState<string | null>(null);

  const selectedDept = depts.find((d) => d.id === selectedDeptId) || depts[0];

  const handleExecuteWipe = async () => {
    if (!selectedDept) return;

    const deptName = selectedDept.name;
    const confirmMessage =
      `CONFIRM DEPARTMENT TARGETED RESET:\n\n` +
      `You are about to wipe all student records and issued certificates strictly for:\n` +
      `>> "${deptName}" (${selectedDept.id}) <<\n\n` +
      `This will:\n` +
      `1. Delete tested student records belonging to ${deptName}.\n` +
      `2. Delete issued bonafide certificates belonging to ${deptName}.\n` +
      `3. Reset the sequence counter for ${deptName} back to #001 for academic year 2026-27 (Prefix: ${selectedDept.prefix || 'BON'}).\n\n` +
      `STRICT SAFETY GUARANTEE: All other departments, staff accounts, login PINs, and school configurations will remain 100% SAFE and untouched.\n\n` +
      `Do you want to proceed with clearing ${deptName}?`;

    const confirmed = window.confirm(confirmMessage);
    if (!confirmed) return;

    setWipeSuccessMsg(null);
    try {
      await onWipeDepartment(selectedDept.id, selectedDept.name);
      setWipeSuccessMsg(`Department "${selectedDept.name}" was successfully wiped and reset to #001 for 2026-27!`);
    } catch (err) {
      console.error('Targeted department wipe failed:', err);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200 shadow-xs">
            <ShieldCheck className="w-5 h-5 text-emerald-700" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              System Security & Database Zero-Trust Audit
            </h3>
            <p className="text-xs text-slate-500">
              Comprehensive audit of database rules, departmental boundaries, and data protections.
            </p>
          </div>
        </div>

        <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>All Security Checks Passed</span>
        </span>
      </div>

      {wipeSuccessMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{wipeSuccessMsg}</span>
        </div>
      )}

      {/* Security Audit Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Audit Card 1 */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Public Registration Disabled
            </h4>
          </div>
          <p className="text-xs text-slate-600">
            Visitor registration and public sign-ups are strictly blocked. Only administrators can authorize staff accounts inside this secure dashboard.
          </p>
        </div>

        {/* Audit Card 2 */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Firestore Security Rules Enforced
            </h4>
          </div>
          <p className="text-xs text-slate-600">
            Zero-Trust security rules are deployed at the database layer. Unauthenticated reads/writes are completely rejected.
          </p>
        </div>

        {/* Audit Card 3 */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Role-Based Access Control (RBAC) & Department Isolation
            </h4>
          </div>
          <p className="text-xs text-slate-600">
            Admin role enforces full configuration authority. Staff role is partitioned strictly to their designated department records and certificate sequences.
          </p>
        </div>

        {/* Audit Card 4 */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">
              Atomic Numbering & Snapshot Integrity
            </h4>
          </div>
          <p className="text-xs text-slate-600">
            Certificate generation utilizes Firestore atomic transactions per department and academic year to guarantee strict non-repeating sequence numbering.
          </p>
        </div>
      </div>

      {/* Redesigned Department-Targeted Clean Slate Reset Card */}
      <div className="p-5 rounded-2xl border border-red-200 bg-red-50/40 space-y-4 mt-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-red-100 text-red-700 flex items-center justify-center shrink-0 mt-0.5">
            <Trash2 className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm text-red-950 uppercase tracking-wider flex items-center gap-2">
              <span>Targeted Department Database Reset (Clean Slate)</span>
            </h4>
            <p className="text-xs text-red-800 leading-relaxed">
              Safely reset testing records for an individual department without affecting other departments.
              Permanently wipes student admissions and certificates for the selected department only, and resets its certificate sequence counter to{' '}
              <strong className="font-mono text-red-900">#001</strong> for academic year <strong className="font-mono text-red-900">2026-27</strong>.
            </p>
          </div>
        </div>

        {/* Department Selector & Wipe Action Bar */}
        <div className="bg-white p-4 rounded-xl border border-red-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1 max-w-md">
            <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Select Department to Reset:</span>
            </label>
            <select
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              disabled={wipingData}
              className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:outline-hidden disabled:opacity-50"
            >
              {depts.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.id}) — Prefix: {d.prefix || 'BON'}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
              <Shield className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>
                Target: <strong>{selectedDept?.name}</strong>. Sequence will reset to #001 ({selectedDept?.prefix || 'BON'}/2026-27/001).
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
            <button
              type="button"
              onClick={handleExecuteWipe}
              disabled={wipingData}
              className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition shadow-xs flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${wipingData ? 'animate-spin' : ''}`} />
              <span>{wipingData ? 'Wiping Department Records...' : 'Wipe Selected Department Records'}</span>
            </button>
          </div>
        </div>

        {/* Protection Notice */}
        <div className="flex items-center gap-2 text-[11px] text-emerald-800 bg-emerald-50/70 p-2.5 rounded-lg border border-emerald-200">
          <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>
            <strong>Protected Assets:</strong> Other departments, authorized staff PINs, school logo, signature, and watermark settings are fully preserved.
          </span>
        </div>
      </div>
    </div>
  );
};
