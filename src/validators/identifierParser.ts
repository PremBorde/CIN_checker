import type {
  IdentifierResult,
  ValidationIssue,
  ValidationOptions,
} from '../types/validation';
import { formatIssueMessage } from '../types/validation';
import { normalizeIdentifier, validateCIN } from './cinValidator';
import { validateLLPIN } from './llpinValidator';

const LLPIN_STRICT_RE = /^[A-Z]{3}-[0-9]{4}$/;
const LLPIN_NO_HYPHEN_RE = /^[A-Z]{3}[0-9]{4}$/;
const FOREIGN_RE = /^F[0-9]{5}$/;
const ALPHANUMERIC_RE = /^[A-Z0-9]+$/;

export function parseIdentifier(
  rawInput: string,
  lineNumber: number,
  options: ValidationOptions = {},
): IdentifierResult {
  const originalInput = rawInput ?? '';
  const normalizedInput = normalizeIdentifier(originalInput);

  if (!normalizedInput) {
    const issue: ValidationIssue = {
      field: 'input',
      position: `Line ${lineNumber}`,
      start: null,
      end: null,
      severity: 'error',
      code: 'EMPTY_INPUT',
      found: '',
      expected: 'a 21-character CIN or an LLPIN (AAA-0000)',
      message: 'Line is blank.',
    };
    return {
      originalInput,
      normalizedInput,
      lineNumber,
      kind: 'UNKNOWN',
      status: 'invalid',
      isValid: false,
      primaryReason: formatIssueMessage(issue),
      errors: [issue],
      warnings: [],
      issues: [issue],
      isDuplicate: false,
      duplicateOfLine: null,
      occurrenceCount: 1,
      registryVerified: false,
    };
  }

  if (LLPIN_STRICT_RE.test(normalizedInput) || LLPIN_NO_HYPHEN_RE.test(normalizedInput)) {
    return validateLLPIN(originalInput, lineNumber);
  }

  if (FOREIGN_RE.test(normalizedInput)) {
    const issue: ValidationIssue = {
      field: 'format',
      position: 'Whole identifier',
      start: null,
      end: null,
      severity: 'error',
      code: 'FOREIGN_COMPANY_UNSUPPORTED',
      found: normalizedInput,
      expected: 'a 21-character CIN or an LLPIN (AAA-0000)',
      message:
        'Looks like a foreign company registration number (F#####). This checker does not cover foreign company registration numbers.',
    };
    return {
      originalInput,
      normalizedInput,
      lineNumber,
      kind: 'FOREIGN',
      status: 'invalid',
      isValid: false,
      primaryReason: formatIssueMessage(issue),
      errors: [issue],
      warnings: [],
      issues: [issue],
      isDuplicate: false,
      duplicateOfLine: null,
      occurrenceCount: 1,
      registryVerified: false,
    };
  }

  if (normalizedInput.length === 21) {
    return validateCIN(originalInput, lineNumber, options);
  }

  // Common near-miss LLPIN formats (contains hyphen/slash or wrong segment lengths around hyphen)
  if (/^[A-Z0-9]+[-/]+[-/A-Z0-9]*$/.test(normalizedInput)) {
    const issue: ValidationIssue = {
      field: 'llpin',
      position: 'Whole identifier',
      start: null,
      end: null,
      severity: 'error',
      code: 'LLPIN_INVALID_FORMAT',
      found: normalizedInput,
      expected: 'AAA-0000 (3 ASCII letters, a single hyphen, and 4 digits)',
      message: `Unrecognized identifier format "${normalizedInput}". Expected a 21-character CIN or strict LLPIN (AAA-0000).`,
    };
    return {
      originalInput,
      normalizedInput,
      lineNumber,
      kind: 'UNKNOWN',
      status: 'invalid',
      isValid: false,
      primaryReason: formatIssueMessage(issue),
      errors: [issue],
      warnings: [],
      issues: [issue],
      isDuplicate: false,
      duplicateOfLine: null,
      occurrenceCount: 1,
      registryVerified: false,
    };
  }

  if (ALPHANUMERIC_RE.test(normalizedInput)) {
    const issue: ValidationIssue = {
      field: 'length',
      position: 'Whole identifier',
      start: null,
      end: null,
      severity: 'error',
      code: 'INVALID_LENGTH',
      found: `${normalizedInput.length} characters`,
      expected: '21 characters for a CIN or 8 characters (AAA-0000) for an LLPIN',
      message: `Length is ${normalizedInput.length} characters — a CIN must be exactly 21 characters and an LLPIN must be 3 letters, a hyphen, and 4 digits (AAA-0000).`,
    };
    return {
      originalInput,
      normalizedInput,
      lineNumber,
      kind: 'UNKNOWN',
      status: 'invalid',
      isValid: false,
      primaryReason: formatIssueMessage(issue),
      errors: [issue],
      warnings: [],
      issues: [issue],
      isDuplicate: false,
      duplicateOfLine: null,
      occurrenceCount: 1,
      registryVerified: false,
    };
  }

  const issue: ValidationIssue = {
    field: 'format',
    position: 'Whole identifier',
    start: null,
    end: null,
    severity: 'error',
    code: 'UNRECOGNIZED_FORMAT',
    found: normalizedInput,
    expected: 'a 21-character CIN or an LLPIN (AAA-0000)',
    message: `Length is ${normalizedInput.length} characters. Unrecognized format — expected a 21-character CIN or an LLPIN (AAA-0000).`,
  };

  return {
    originalInput,
    normalizedInput,
    lineNumber,
    kind: 'UNKNOWN',
    status: 'invalid',
    isValid: false,
    primaryReason: formatIssueMessage(issue),
    errors: [issue],
    warnings: [],
    issues: [issue],
    isDuplicate: false,
    duplicateOfLine: null,
    occurrenceCount: 1,
    registryVerified: false,
  };
}
