import type { IdentifierResult } from '../types/validation';
import { formatIssueMessage } from '../types/validation';

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

export function neutralizeFormulaInjection(value: string): string {
  if (!value) return '';
  return FORMULA_PREFIX_RE.test(value) ? `'${value}` : value;
}

export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = neutralizeFormulaInjection(raw);
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export const CSV_HEADERS = [
  'Line',
  'Original Input',
  'Normalized Identifier',
  'Kind',
  'Status',
  'Registry Verified',
  'Listing',
  'Industry/NIC Code',
  'State Code',
  'State Name',
  'Incorporation Year',
  'Company Type Code',
  'Company Type Name',
  'ROC Number',
  'Duplicate',
  'Duplicate Of Line',
  'Occurrences',
  'Primary Reason',
  'Issues',
] as const;

export function resultsToCsv(items: ReadonlyArray<IdentifierResult>): string {
  const rows: string[] = [CSV_HEADERS.map(escapeCsvCell).join(',')];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const isCin = item.kind === 'CIN';
    const isLlpin = item.kind === 'LLPIN';

    const listing = isCin
      ? (item.fields?.listingStatus ?? '')
      : isLlpin
        ? 'Not applicable'
        : '';
    const industryCode = isCin ? (item.fields?.industryCode ?? '') : '';
    const stateCode = isCin ? (item.fields?.stateCode ?? '') : '';
    const stateName = isCin
      ? (item.fields?.stateName ?? '')
      : isLlpin
        ? 'Not encoded'
        : '';
    const incorporationYear = isCin
      ? (item.fields?.incorporationYear ?? '')
      : isLlpin
        ? 'Not encoded'
        : '';
    const companyTypeCode = isCin ? (item.fields?.companyTypeCode ?? '') : '';
    const companyTypeName = isCin
      ? (item.fields?.companyTypeName ?? '')
      : isLlpin
        ? 'Not applicable'
        : '';
    const rocNumber = isCin ? (item.fields?.rocRegistrationNumber ?? '') : '';

    const allIssues = item.issues.map(formatIssueMessage).join(' | ');

    const row = [
      item.lineNumber,
      item.originalInput,
      item.normalizedInput,
      item.kind,
      item.status,
      'No (format check only)',
      listing,
      industryCode,
      stateCode,
      stateName,
      incorporationYear,
      companyTypeCode,
      companyTypeName,
      rocNumber,
      item.isDuplicate ? 'Yes' : 'No',
      item.duplicateOfLine ?? '',
      item.occurrenceCount,
      item.primaryReason ?? '',
      allIssues,
    ];

    rows.push(row.map(escapeCsvCell).join(','));
  }

  return rows.join('\r\n');
}

export function formatSummaryText(items: ReadonlyArray<IdentifierResult>): string {
  let valid = 0;
  let invalid = 0;
  let warnings = 0;
  let duplicates = 0;

  for (const item of items) {
    if (item.errors.length === 0) valid += 1;
    else invalid += 1;
    if (item.warnings.length > 0) warnings += 1;
    if (item.isDuplicate) duplicates += 1;
  }

  return [
    `Checked ${items.length} identifier${items.length === 1 ? '' : 's'} (format check only — MCA registration not verified).`,
    `Valid: ${valid} · Invalid: ${invalid} · Warnings: ${warnings} · Duplicates: ${duplicates}`,
  ].join('\n');
}
