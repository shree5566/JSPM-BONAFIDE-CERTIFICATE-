import React, { useState, useRef } from 'react';
import { Department, Gender, Student } from '../types';
import { firebaseDbService } from '../lib/firebase';
import { SEC_JR_CLASSES, COLLEGE_CLASSES } from '../constants/departments';
import { isCasteOptionalForReligion, normalizeCaste, formatReligionCaste } from '../lib/religionUtils';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  X,
  Download,
  Loader2,
  Users,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';

interface BulkStudentImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetDepartment: Department;
  onImportComplete: (insertedCount: number) => void;
}

interface ParsedStudentRow {
  student_name: string;
  gr_number: string;
  gender: Gender;
  religion: string;
  caste: string;
  date_of_birth: string;
  birth_place: string;
  class: string;
  division: string;
  academic_year: string;
  parent_name?: string;
  isValid: boolean;
  errorReason?: string;
}

export const BulkStudentImportModal: React.FC<BulkStudentImportModalProps> = ({
  isOpen,
  onClose,
  targetDepartment,
  onImportComplete,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<ParsedStudentRow[]>([]);
  const [parsingError, setParsingError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    inserted: number;
    duplicates: string[];
  } | null>(null);

  if (!isOpen) return null;

  // Helper to normalize date string to YYYY-MM-DD
  const normalizeDate = (val: string): string => {
    const clean = val.trim();
    if (!clean) return '';
    // If YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
    // If DD/MM/YYYY or DD-MM-YYYY
    const parts = clean.split(/[/.-]/);
    if (parts.length === 3) {
      if (parts[0].length === 2 && parts[2].length === 4) {
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      }
    }
    return clean;
  };

  const handleParseCsv = (content: string) => {
    setParsingError(null);
    setImportResult(null);

    const lines = content
      .split(/\r\n|\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length < 2) {
      setParsingError('CSV file is empty or missing data rows.');
      setParsedRows([]);
      return;
    }

    // Header matching helper
    const headerLine = lines[0];
    const headers = headerLine.split(',').map((h) => h.trim().replace(/^["']|["']$/g, '').toLowerCase());

    const findIndex = (keywords: string[]) =>
      headers.findIndex((h) => keywords.some((k) => h.includes(k)));

    const nameIdx = findIndex(['name', 'student', 'विद्यार्थी']);
    const grIdx = findIndex(['gr', 'g.r', 'register', 'नोंदणी']);
    const genderIdx = findIndex(['gender', 'sex', 'लिंग']);
    const dobIdx = findIndex(['dob', 'birth', 'date of birth', 'जन्मतारीख']);
    const birthPlaceIdx = findIndex(['place', 'birth place', 'जन्मस्थळ']);
    const religionIdx = findIndex(['religion', 'धर्म']);
    const casteIdx = findIndex(['caste', 'जात']);
    const classIdx = findIndex(['class', 'std', 'इयत्ता', 'वर्ग']);
    const divIdx = findIndex(['div', 'division', 'तुकडी']);
    const yearIdx = findIndex(['year', 'academic', 'वर्ष']);
    const parentIdx = findIndex(['parent', 'father', 'पालक', 'वडील']);

    if (nameIdx === -1 || grIdx === -1) {
      setParsingError('Required columns "Student Name" and "GR Number" were not detected in the CSV header.');
      return;
    }

    const rows: ParsedStudentRow[] = [];
    const seenGrInFile = new Set<string>();

    for (let i = 1; i < lines.length; i++) {
      // Split by commas, respecting quotes
      const rowTokens = lines[i]
        .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
        .map((t) => t.trim().replace(/^["']|["']$/g, ''));

      if (rowTokens.length === 0 || rowTokens.every((t) => !t)) continue;

      const name = (rowTokens[nameIdx] || '').trim();
      const gr = (rowTokens[grIdx] || '').trim();
      const rawGender = (genderIdx !== -1 ? rowTokens[genderIdx] : 'Male').trim();
      const gender: Gender = /f|female|स्त्री|मुलगी/i.test(rawGender) ? 'Female' : 'Male';
      const religion = (religionIdx !== -1 ? (rowTokens[religionIdx] || '') : 'Hindu').trim();
      const rawCaste = casteIdx !== -1 ? (rowTokens[casteIdx] || '') : '';
      const caste = normalizeCaste(rawCaste);
      const casteOptional = isCasteOptionalForReligion(religion);
      const dobRaw = (dobIdx !== -1 ? rowTokens[dobIdx] : '').trim();
      const dob = normalizeDate(dobRaw);
      const birthPlace = (birthPlaceIdx !== -1 ? rowTokens[birthPlaceIdx] : 'Sarati, Tal - Indapur, Dist - Pune').trim() || 'Sarati, Tal - Indapur, Dist - Pune';
      const cls = (classIdx !== -1 ? rowTokens[classIdx] : '').trim();
      const div = (divIdx !== -1 ? rowTokens[divIdx] : 'A').trim().toUpperCase() || 'A';
      const year = (yearIdx !== -1 ? rowTokens[yearIdx] : '2026-27').trim() || '2026-27';
      const parent = parentIdx !== -1 ? (rowTokens[parentIdx] || '').trim() : '';

      let isValid = true;
      let errorReason = '';

      if (!name) {
        isValid = false;
        errorReason = 'Student name is required.';
      } else if (!gr) {
        isValid = false;
        errorReason = 'GR Number is required.';
      } else if (!religion) {
        isValid = false;
        errorReason = 'Religion is required.';
      } else if (!casteOptional && !caste) {
        isValid = false;
        errorReason = 'Caste is required for this religion.';
      } else if (!cls) {
        isValid = false;
        errorReason = 'Class / Standard is required.';
      } else if (seenGrInFile.has(gr.toLowerCase())) {
        isValid = false;
        errorReason = 'Duplicate GR Number in this file.';
      }

      if (isValid) {
        seenGrInFile.add(gr.toLowerCase());
      }

      rows.push({
        student_name: name,
        gr_number: gr,
        gender,
        religion,
        caste,
        date_of_birth: dob,
        birth_place: birthPlace,
        class: cls,
        division: div,
        academic_year: year,
        parent_name: parent,
        isValid,
        errorReason,
      });
    }

    setParsedRows(rows);
  };

  const handleFileUpload = (file: File) => {
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      handleParseCsv(text);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const downloadSampleTemplate = () => {
    const isCollege = targetDepartment.id === 'college';
    const sampleClass = isCollege ? 'F.Y. B.Com.' : '10th';
    const csvContent = [
      'Student Name,GR Number,Gender,Date of Birth,Place of Birth,Religion,Caste,Class,Division,Academic Year,Parent Name',
      `Rahul Prakash Patil,1001,Male,2009-06-15,"Sarati, Tal - Indapur, Dist - Pune",Hindu,Maratha,${sampleClass},A,2026-27,Prakash Patil`,
      `Snehal Vilas Jadhav,1002,Female,2009-08-22,"Indapur, Dist - Pune",Hindu,OBC,${sampleClass},A,2026-27,Vilas Jadhav`,
      `Ayaan Firoj Sayyad,1003,Male,2010-01-10,"Sarati",Muslim,,${sampleClass},B,2026-27,Firoj Sayyad`,
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Student_Import_Template_${targetDepartment.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExecuteImport = async () => {
    const validStudents = parsedRows.filter((r) => r.isValid);
    if (validStudents.length === 0) return;

    setIsImporting(true);
    try {
      const payload = validStudents.map((row) => ({
        student_name: row.student_name,
        gr_number: row.gr_number,
        gender: row.gender,
        religion: row.religion,
        caste: row.caste,
        date_of_birth: row.date_of_birth,
        birth_place: row.birth_place,
        class: row.class,
        division: row.division,
        academic_year: row.academic_year,
        parent_name: row.parent_name,
        departmentId: targetDepartment.id,
        status: 'Active' as const,
      }));

      const result = await firebaseDbService.createStudentsBatch(payload);
      setImportResult({
        inserted: result.inserted.length,
        duplicates: result.duplicates,
      });
      onImportComplete(result.inserted.length);
    } catch (err) {
      console.error('Import execution error:', err);
      setParsingError('Failed to save imported students. Please try again.');
    } finally {
      setIsImporting(false);
    }
  };

  const validCount = parsedRows.filter((r) => r.isValid).length;
  const invalidCount = parsedRows.filter((r) => !r.isValid).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                <span>Bulk Student Import (CSV / Excel)</span>
              </h3>
              <p className="text-xs text-amber-400 font-medium">
                Importing to: <strong>{targetDepartment.name}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Action Bar with Template Download */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <div className="text-xs text-slate-600">
              Upload a standard <strong className="text-slate-900">.CSV</strong> spreadsheet containing student records.
            </div>
            <button
              type="button"
              onClick={downloadSampleTemplate}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Download Sample CSV</span>
            </button>
          </div>

          {/* Upload Drop Zone */}
          {!importResult && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                dragActive
                  ? 'border-amber-500 bg-amber-50/50'
                  : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv,application/vnd.ms-excel"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileUpload(e.target.files[0]);
                  }
                }}
              />
              <Upload className="w-8 h-8 text-slate-400" />
              <div>
                <p className="text-sm font-bold text-slate-800">
                  {fileName ? fileName : 'Click to upload or drag & drop CSV file'}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Headers: Student Name, GR Number, Gender, Date of Birth, Place of Birth, Religion, Caste, Class, Division, Academic Year
                </p>
              </div>
            </div>
          )}

          {/* Parsing Errors */}
          {parsingError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{parsingError}</span>
            </div>
          )}

          {/* Import Result Summary */}
          {importResult && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span>Import Completed Successfully!</span>
              </div>
              <p className="text-xs text-emerald-800">
                Added <strong className="text-slate-900 font-bold">{importResult.inserted}</strong> new students to{' '}
                <strong>{targetDepartment.name}</strong>.
              </p>
              {importResult.duplicates.length > 0 && (
                <p className="text-xs text-amber-800 bg-amber-100/60 p-2 rounded border border-amber-300/60">
                  ⚠️ Skipped {importResult.duplicates.length} duplicate GR numbers already existing in database: (
                  {importResult.duplicates.slice(0, 5).join(', ')}
                  {importResult.duplicates.length > 5 ? '...' : ''})
                </p>
              )}
            </div>
          )}

          {/* Parsed Rows Preview Table */}
          {parsedRows.length > 0 && !importResult && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">
                  Total Parsed: <strong className="text-slate-900">{parsedRows.length}</strong> (Valid:{' '}
                  <span className="text-emerald-700">{validCount}</span>, Invalid:{' '}
                  <span className="text-rose-700">{invalidCount}</span>)
                </span>
                <span className="text-slate-500 font-normal text-[11px]">Previewing first 10 rows</span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                <div className="max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200 sticky top-0">
                      <tr>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">GR No.</th>
                        <th className="p-2.5">Student Name</th>
                        <th className="p-2.5">Class / Div</th>
                        <th className="p-2.5">Religion / Caste</th>
                        <th className="p-2.5">DOB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsedRows.slice(0, 10).map((row, idx) => (
                        <tr key={idx} className={row.isValid ? 'bg-white' : 'bg-rose-50/50'}>
                          <td className="p-2.5">
                            {row.isValid ? (
                              <span className="inline-flex items-center text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                                Ready
                              </span>
                            ) : (
                              <span className="inline-flex items-center text-[10px] font-bold text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded" title={row.errorReason}>
                                Error
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 font-mono font-bold text-slate-900">{row.gr_number || '—'}</td>
                          <td className="p-2.5 font-medium text-slate-900">{row.student_name || '—'}</td>
                          <td className="p-2.5 text-slate-600">{row.class} - {row.division}</td>
                          <td className="p-2.5 text-slate-600">{formatReligionCaste(row.religion, row.caste)}</td>
                          <td className="p-2.5 font-mono text-slate-600">{row.date_of_birth || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 transition cursor-pointer"
          >
            {importResult ? 'Close' : 'Cancel'}
          </button>

          {!importResult && (
            <button
              type="button"
              disabled={validCount === 0 || isImporting}
              onClick={handleExecuteImport}
              className="px-5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer"
            >
              {isImporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Importing Records...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Confirm & Import ({validCount} Students)</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
