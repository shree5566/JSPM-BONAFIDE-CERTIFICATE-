/**
 * Utility helpers for Religion & conditional Caste validation and formatting.
 * Caste is dynamically optional when Religion is Muslim, Musalman, or Islam (case-insensitive).
 */

export function isCasteOptionalForReligion(religion?: string | null): boolean {
  if (!religion) return false;
  const normalized = String(religion).trim().toLowerCase();
  return (
    normalized.includes('muslim') ||
    normalized.includes('musalman') ||
    normalized.includes('islam')
  );
}

/**
 * Normalizes caste values, treating empty strings, null, undefined, "-", "—",
 * and literal "null"/"undefined" strings as blank ("").
 */
export function normalizeCaste(caste?: string | null): string {
  if (caste === null || caste === undefined) return '';
  const trimmed = String(caste).trim();
  if (
    !trimmed ||
    trimmed === '-' ||
    trimmed === '—' ||
    trimmed.toLowerCase() === 'null' ||
    trimmed.toLowerCase() === 'undefined'
  ) {
    return '';
  }
  return trimmed;
}

/**
 * Formats Religion and Caste cleanly for certificates, previews, and lists.
 * - If caste is provided: "Hindu - Maratha" or "Muslim - Shaikh"
 * - If caste is blank/null/"-": "Muslim" or "Musalman" (no trailing separator)
 */
export function formatReligionCaste(
  religion?: string | null,
  caste?: string | null,
  separator = ' - '
): string {
  const cleanReligion = (religion || '').trim() || 'Hindu';
  const cleanCaste = normalizeCaste(caste);
  return cleanCaste ? `${cleanReligion}${separator}${cleanCaste}` : cleanReligion;
}
