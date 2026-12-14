import React, { useState, useMemo, useRef } from 'react';
import { Certificate, SchoolSettings } from '../types';
import { AVAILABLE_CLASSES, ACADEMIC_YEARS } from '../lib/initialData';
import { CertificatePreview } from './CertificatePreview';
import { downloadCertificatePdf, triggerCertificatePrint } from '../lib/pdfUtils';
import { normalizeCaste, formatReligionCaste } from '../lib/religionUtils';
import {
  History,
  Search,
  Eye,
  Ban,
  FileText,
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Printer,
  X,
} from 'lucide-react';

interface CertificateHistoryPageProps {
  certificates: Certificate[];
  settings: SchoolSettings;
  onViewCertificate: (cert: Certificate) => void;
  onCancelCertificate: (id: string, reason: string) => Promise<void>;
  onNavigateToGenerate: () => void;
}

export const CertificateHistoryPage: React.FC<CertificateHistoryPageProps> = ({
  certificates,
  settings,
  onViewCertificate,
  onCancelCertificate,
  onNavigateToGenerate,
}) => {
  // Filters & Search
  const [search, setSearch] = useState('');
  const [academicYearFilter, setAcademicYearFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Dynamic classes list combining standard classes + any classes present in certificates
  const availableFilterClasses = useMemo(() => {
    return Array.from(
      new Set([
        ...AVAILABLE_CLASSES,
        ...certificates.map((c) => c.class_snapshot).filter(Boolean),
      ])
    );
  }, [certificates]);

  // Helper to normalize certificate_date into YYYY-MM-DD for accurate inclusive range filtering
  const normalizeCertDateYmd = (dateStr?: string): string => {
    if (!dateStr) return '';
    const clean = String(dateStr).trim();
    const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
    const dmyMatch = clean.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    if (dmyMatch) {
      return `${dmyMatch[3]}-${dmyMatch[2].padStart(2, '0')}-${dmyMatch[1].padStart(2, '0')}`;
    }
    const parsed = new Date(clean);
    if (isNaN(parsed.getTime())) return '';
    return parsed.toISOString().slice(0, 10);
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Cancel target state
  const [cancelTarget, setCancelTarget] = useState<Certificate | null>(null);
  const [cancelReason, setCancelReason] = useState('Data correction requested / Duplicate issuance');
  const [isCancelling, setIsCancelling] = useState(false);

  // Hidden active certificate for direct PDF downloading
  const [pdfGeneratingCertId, setPdfGeneratingCertId] = useState<string | null>(null);
  const [directDownloadCert, setDirectDownloadCert] = useState<Certificate | null>(null);

  // Filter certificates
  const filteredCertificates = useMemo(() => {
    return certificates.filter((cert) => {
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        cert.certificate_number.toLowerCase().includes(query) ||
        cert.student_name_snapshot.toLowerCase().includes(query) ||
        cert.gr_number_snapshot.toLowerCase().includes(query) ||
        (cert.parent_name_snapshot && cert.parent_name_snapshot.toLowerCase().includes(query)) ||
        (cert.religion_snapshot && cert.religion_snapshot.toLowerCase().includes(query)) ||
        (cert.caste_snapshot && cert.caste_snapshot.toLowerCase().includes(query));

      const matchesYear = !academicYearFilter || cert.academic_year === academicYearFilter;
      const matchesClass = !classFilter || cert.class_snapshot === classFilter;
      const matchesStatus = !statusFilter || cert.status === statusFilter;

      // Inclusive From Date – To Date range filter on certificate_date
      let matchesDateRange = true;
      if (startDate || endDate) {
        const certYmd = normalizeCertDateYmd(cert.certificate_date);
        if (!certYmd) {
          matchesDateRange = false;
        } else {
          if (startDate && certYmd < startDate) {
            matchesDateRange = false;
          }
          if (endDate && certYmd > endDate) {
            matchesDateRange = false;
          }
        }
      }

      return matchesSearch && matchesYear && matchesClass && matchesStatus && matchesDateRange;
    });
  }, [certificates, search, academicYearFilter, classFilter, statusFilter, startDate, endDate]);

  // Pagination calculations
  const totalPages = Math.max(1, Math.ceil(filteredCertificates.length / pageSize));
  const paginatedCertificates = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredCertificates.slice(start, start + pageSize);
  }, [filteredCertificates, currentPage, pageSize]);

  const clearDates = () => {
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setAcademicYearFilter('');
    setClassFilter('');
    setStatusFilter('');
    setStartDate('');
    setEndDate('');
    setCurrentPage(1);
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setIsCancelling(true);
    try {
      await onCancelCertificate(cancelTarget.id, cancelReason);
      setCancelTarget(null);
    } catch (err) {
      console.error('Cancel error:', err);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleDirectPdfDownload = async (cert: Certificate) => {
    setPdfGeneratingCertId(cert.id);
    setDirectDownloadCert(cert);
    // Allow state render then capture DOM
    setTimeout(async () => {
      try {
        const el = document.getElementById(`history-cert-render-${cert.id}`);
        if (el) {
          await downloadCertificatePdf(
            el,
            cert,
            settings.certificate_settings || settings.customizer
          );
        }
      } catch (err) {
        console.error('Error generating PDF:', err);
      } finally {
        setPdfGeneratingCertId(null);
        setDirectDownloadCert(null);
      }
    }, 150);
  };

  return (
    <div className="space-y-6">
      {/* Hidden off-screen render container for single-click PDF downloads */}
      {directDownloadCert && (
        <div className="fixed -left-[9999px] top-0 pointer-events-none">
          <CertificatePreview
            id={`history-cert-render-${directDownloadCert.id}`}
            certificate={directDownloadCert}
            settings={settings}
            customizer={settings.certificate_settings || settings.customizer}
            className="w-[780px]"
          />
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-6 border border-slate-200 rounded-2xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <History className="w-6 h-6 text-slate-800" />
            <span>Certificate History & Issue Logs</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit history of all issued and cancelled Bonafide Certificates for {settings.school_name}.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              // Export Outward Register as CSV
              const exportRows = filteredCertificates.map((c) => ({
                'Certificate Number': c.certificate_number,
                'Issue Date': c.certificate_date,
                'Department': c.department_name_snapshot || (c as any).departmentName || (c.departmentId === 'college' ? 'Senior College' : 'Secondary & Jr. College'),
                'Student Name': c.student_name_snapshot,
                'GR Number': c.gr_number_snapshot,
                'Class': c.class_snapshot,
                'Division': c.division_snapshot || 'A',
                'Academic Year': c.academic_year,
                'Date of Birth': c.date_of_birth_snapshot || (c as any).dob_snapshot || '',
                'Place of Birth': c.birth_place_snapshot || '',
                'Religion': c.religion_snapshot || '',
                'Caste': normalizeCaste(c.caste_snapshot),
                'Issued By': c.created_by || 'Staff',
                'Status': c.status,
                'Cancellation Reason': c.cancellation_reason || '',
              }));

              if (exportRows.length === 0) return;

              const headers = Object.keys(exportRows[0]);
              const csvString = [
                headers.join(','),
                ...exportRows.map((row) =>
                  headers
                    .map((h) => `"${String(row[h as keyof typeof row] || '').replace(/"/g, '""')}"`)
                    .join(',')
                ),
              ].join('\n');

              const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              const dateRangeSuffix =
                startDate || endDate
                  ? `${startDate || 'start'}_to_${endDate || 'end'}`
                  : new Date().toISOString().slice(0, 10);
              a.download = `Bonafide_Register_${dateRangeSuffix}.csv`;
              a.click();
              URL.revokeObjectURL(url);
            }}
            disabled={filteredCertificates.length === 0}
            className="px-3.5 py-2.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center gap-2 cursor-pointer disabled:opacity-40"
            title="Download complete Dispatch Outward Register as CSV"
          >
            <Download className="w-4 h-4 text-slate-600" />
            <span>Download Register (CSV)</span>
          </button>

          <button
            type="button"
            onClick={onNavigateToGenerate}
            className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>Generate Bonafide</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white p-4 border border-slate-200 rounded-2xl shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search Cert No, Student, GR No..."
              className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition"
            />
          </div>

          {/* Academic Year Filter */}
          <div>
            <select
              value={academicYearFilter}
              onChange={(e) => {
                setAcademicYearFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
            >
              <option value="">All Academic Years</option>
              {ACADEMIC_YEARS.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          {/* Class Filter */}
          <div>
            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
            >
              <option value="">All Classes</option>
              {availableFilterClasses.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
            >
              <option value="">All Statuses</option>
              <option value="Issued">Issued Only</option>
              <option value="Cancelled">Cancelled Only</option>
            </select>
          </div>
        </div>

        {/* Date Range Filter Row (From Date – To Date + Clear Dates) */}
        <div className="pt-2.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
            <div className="space-y-1">
              <label
                htmlFor="history-start-date"
                className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>From Date</span>
              </label>
              <input
                id="history-start-date"
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="history-end-date"
                className="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>To Date</span>
              </label>
              <input
                id="history-end-date"
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-slate-900 focus:border-slate-900 outline-none transition font-medium"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={clearDates}
            disabled={!startDate && !endDate}
            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Clear Dates</span>
          </button>
        </div>

        {(search || academicYearFilter || classFilter || statusFilter || startDate || endDate) && (
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs flex-wrap gap-2">
            <span className="text-slate-500">
              Showing <strong className="text-slate-800">{filteredCertificates.length}</strong> of{' '}
              <strong className="text-slate-800">{certificates.length}</strong> certificates
              {(startDate || endDate) && (
                <span className="ml-1.5 text-slate-600 font-medium">
                  ({startDate || 'Beginning'} to {endDate || 'Present'})
                </span>
              )}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-slate-900 font-semibold hover:underline cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
        {filteredCertificates.length === 0 ? (
          <div className="text-center py-16 px-4">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-900">No certificate records found</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {certificates.length === 0
                ? 'No certificates have been issued yet. Click "Generate Bonafide" to create your first certificate.'
                : 'No certificates match the selected filters. Try clearing your search parameters.'}
            </p>
            {certificates.length === 0 && (
              <button
                type="button"
                onClick={onNavigateToGenerate}
                className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold hover:bg-slate-800 transition cursor-pointer"
              >
                Generate First Certificate
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50">
                  <th className="py-3 px-4">Certificate No.</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">GR Number</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Academic Year</th>
                  <th className="py-3 px-4">Cert Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedCertificates.map((cert) => {
                  const isCancelled = cert.status === 'Cancelled';
                  const isGeneratingThisPdf = pdfGeneratingCertId === cert.id;

                  return (
                    <tr
                      key={cert.id}
                      className={`hover:bg-slate-50/80 transition ${
                        isCancelled ? 'bg-red-50/20' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-950">
                        {cert.certificate_number}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{cert.student_name_snapshot}</div>
                        <div className="text-[11px] text-slate-500">
                          {formatReligionCaste(cert.religion_snapshot, cert.caste_snapshot)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">
                        {cert.gr_number_snapshot}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {cert.class_snapshot} {cert.division_snapshot ? `(${cert.division_snapshot})` : ''}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-mono">
                        {cert.academic_year}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {cert.certificate_date}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            cert.status === 'Issued'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {cert.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* View */}
                          <button
                            type="button"
                            onClick={() => onViewCertificate(cert)}
                            title="View Certificate"
                            className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg transition cursor-pointer flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View</span>
                          </button>

                          {/* Download PDF */}
                          <button
                            type="button"
                            onClick={() => handleDirectPdfDownload(cert)}
                            disabled={isGeneratingThisPdf}
                            title="Download PDF"
                            className="px-2.5 py-1 text-[11px] font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition cursor-pointer flex items-center gap-1 disabled:opacity-50"
                          >
                            <Download className="w-3 h-3 text-amber-400" />
                            <span>{isGeneratingThisPdf ? '...' : 'PDF'}</span>
                          </button>

                          {/* Print */}
                          <button
                            type="button"
                            onClick={() => onViewCertificate(cert)}
                            title="Print Certificate"
                            className="px-2.5 py-1 text-[11px] font-semibold border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg transition cursor-pointer flex items-center gap-1"
                          >
                            <Printer className="w-3 h-3 text-slate-600" />
                            <span>Print</span>
                          </button>

                          {/* Cancel */}
                          {cert.status === 'Issued' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(cert)}
                              title="Cancel Certificate"
                              className="px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {filteredCertificates.length > 0 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-500">
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, filteredCertificates.length)} of{' '}
              {filteredCertificates.length} records
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-slate-200 rounded-lg bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-2 font-bold text-slate-800">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 border border-slate-200 rounded-lg bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition cursor-pointer disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Card List View */}
      <div className="md:hidden space-y-3">
        {paginatedCertificates.length === 0 ? (
          <div className="bg-white p-8 border border-slate-200 rounded-2xl text-center">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-xs font-bold text-slate-800">No certificates found</p>
          </div>
        ) : (
          paginatedCertificates.map((cert) => {
            const isGeneratingThisPdf = pdfGeneratingCertId === cert.id;
            return (
              <div
                key={cert.id}
                className={`bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3 ${
                  cert.status === 'Cancelled' ? 'opacity-85 border-red-200 bg-red-50/10' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-black bg-slate-900 text-white px-2 py-0.5 rounded">
                      {cert.certificate_number}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm mt-1">
                      {cert.student_name_snapshot}
                    </h4>
                    <p className="text-xs text-slate-500">GR No: {cert.gr_number_snapshot}</p>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      cert.status === 'Issued'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}
                  >
                    {cert.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <div>
                    <span className="text-slate-400 font-semibold block text-[10px]">Class</span>
                    <span className="font-bold text-slate-800">
                      {cert.class_snapshot} ({cert.division_snapshot})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block text-[10px]">Academic Year</span>
                    <span className="font-bold text-slate-800">{cert.academic_year}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block text-[10px]">Cert Date</span>
                    <span className="font-medium text-slate-700">{cert.certificate_date}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block text-[10px]">Parent</span>
                    <span className="font-medium text-slate-700 truncate block">
                      {cert.parent_name_snapshot}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => onViewCertificate(cert)}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDirectPdfDownload(cert)}
                    disabled={isGeneratingThisPdf}
                    className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Download className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isGeneratingThisPdf ? '...' : 'PDF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onViewCertificate(cert)}
                    className="px-2.5 py-1.5 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-slate-600" />
                    <span>Print</span>
                  </button>

                  {cert.status === 'Issued' && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(cert)}
                      className="px-2.5 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-lg text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Mobile pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl text-xs">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 font-semibold"
            >
              Previous
            </button>
            <span className="font-bold text-slate-800">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 font-semibold"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Cancel Confirmation Dialog */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-600">
              <div className="p-2 bg-red-100 rounded-xl">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Cancel Certificate</h3>
                <p className="font-mono text-xs text-red-700 font-bold">
                  {cancelTarget.certificate_number}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to cancel the Bonafide Certificate issued to{' '}
              <strong className="text-slate-900">{cancelTarget.student_name_snapshot}</strong>?
              The certificate number will remain permanently recorded as <strong>Cancelled</strong> and will{' '}
              <strong>never be reused</strong>.
            </p>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-800 uppercase">
                Reason for cancellation *
              </label>
              <input
                type="text"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Reason (e.g. data correction, duplicate)..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition cursor-pointer"
              >
                Keep Active
              </button>
              <button
                type="button"
                disabled={isCancelling}
                onClick={handleConfirmCancel}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
