import type { LlpinResult, ValidationIssue } from '../types/validation';
import { formatIssueMessage } from '../types/validation';
import { normalizeIdentifier } from './cinValidator';

const LLPIN_STRICT_RE = /^[A-Z]{3}-[0-9]{4}$/;
const LLPIN_NO_HYPHEN_RE = /^[A-Z]{3}[0-9]{4}$/;

export function validateLLPIN(input: string, lineNumber: number): LlpinResult {
  const originalInput = input ?? '';
  const normalizedInput = normalizeIdentifier(originalInput);

  if (LLPIN_STRICT_RE.test(normalizedInput)) {
    return {
      originalInput,
      normalizedInput,
      lineNumber,
      kind: 'LLPIN',
      status: 'valid',
      isValid: true,
      primaryReason: 'Structurally valid — MCA registration not verified.',
      errors: [],
      warnings: [],
      issues: [],
      fields: {
        entityType: 'Limited Liability Partnership',
      },
      isDuplicate: false,
      duplicateOfLine: null,
      occurrenceCount: 1,
      registryVerified: false,
    };
  }

  if (LLPIN_NO_HYPHEN_RE.test(normalizedInput)) {
    const suggestion = `${normalizedInput.slice(0, 3)}-${normalizedInput.slice(3)}`;
    const issue: ValidationIssue = {
      field: 'llpin',
      position: 'Positions 4–7',
      start: 3,
      end: 7,
      severity: 'error',
      code: 'LLPIN_MISSING_HYPHEN',
      found: normalizedInput,
      expected: `${suggestion} (AAA-0000)`,
      message: `Missing hyphen in LLPIN. Expected strict format AAA-0000 (did you mean ${suggestion}?).`,
    };
    return {
      originalInput,
      normalizedInput,
      lineNumber,
      kind: 'LLPIN',
      status: 'invalid',
      isValid: false,
      primaryReason: formatIssueMessage(issue),
      errors: [issue],
      warnings: [],
      issues: [issue],
      suggestion,
      fields: {
        entityType: 'Limited Liability Partnership',
      },
      isDuplicate: false,
      duplicateOfLine: null,
      occurrenceCount: 1,
      registryVerified: false,
    };
  }

  const issue: ValidationIssue = {
    field: 'llpin',
    position: 'Whole identifier',
    start: null,
    end: null,
    severity: 'error',
    code: 'LLPIN_INVALID_FORMAT',
    found: normalizedInput,
    expected: '3 ASCII letters, a hyphen, and 4 digits (AAA-0000)',
    message: `Invalid LLPIN format "${normalizedInput}". Expected 3 letters, a hyphen, and 4 digits (AAA-0000).`,
  };

  return {
    originalInput,
    normalizedInput,
    lineNumber,
    kind: 'LLPIN',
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
