// Normalization used for duplicate detection and phone search (ARCHITECTURE 9.4)

// Quotes are dropped so that `בע"מ` and `O'Reilly` stay one word; other punctuation splits words
const QUOTES = /['"׳״`’‘”“]/g;
const PUNCTUATION = /[.,;:!?()[\]{}_/\\&+*#@|~^<>=%$-]/g;
// Legal-form words at the end of a name (ADR-48). The leading space keeps the first word, so a
// name that is only "Ltd" is not emptied.
export const COMPANY_SUFFIXES = [
  'ltd',
  'limited',
  'co',
  'company',
  'inc',
  'incorporated',
  'llc',
  'corp',
  'corporation',
  'plc',
  'gmbh',
  'bv',
  'sa',
  'srl',
  'spa',
  'pvt',
  'pte',
  'בעמ',
];
const TRAILING_SUFFIXES = new RegExp(`( (${COMPANY_SUFFIXES.join('|')}))+$`, 'u');

// Used to compare company names for duplicates (ARCHITECTURE 9.4). Migration 006 does the same
// in SQL; a test checks that both agree.
export function normalizeCompanyName(value: string | null | undefined): string | null {
  const normalized = (value ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(QUOTES, '')
    .replace(PUNCTUATION, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(TRAILING_SUFFIXES, '')
    .trim();
  return normalized || null;
}

export function normalizeEmail(value: string | null | undefined): string | null {
  const normalized = (value ?? '').trim().toLowerCase();
  return normalized || null;
}

export function phoneToDigits(value: string | null | undefined): string | null {
  const digits = (value ?? '').replace(/\D/g, '');
  return digits || null;
}
