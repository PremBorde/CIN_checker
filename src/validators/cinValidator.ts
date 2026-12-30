import { lookupCompanyType } from '../constants/companyTypes';
import { lookupStateCode, MIN_PLAUSIBLE_YEAR } from '../constants/stateCodes';
import type {
  CinFields,
  CinResult,
  ValidationIssue,
  ValidationOptions,
} from '../types/validation';
import { formatIssueMessage } from '../types/validation';

export function normalizeIdentifier(raw: string): string {
  return raw.trim().replace(/[a-z]/g, (ch) => ch.toUpperCase());
}

export function validateCIN(
  input: string,
  lineNumber: number,
  options: ValidationOptions = {},
): CinResult {
  const originalInput = input ?? '';
  const normalizedInput = normalizeIdentifier(originalInput);
  const currentYear =
    typeof options.currentYear === 'number'
      ? options.currentYear
      : new Date().getFullYear();

  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  // 1. Exact 21-character length check
  if (normalizedInput.length !== 21) {
    const lengthIssue: ValidationIssue = {
      field: 'length',
      position: 'Whole identifier',
      start: null,
      end: null,
      severity: 'error',
      code: 'CIN_INVALID_LENGTH',
      found: `${normalizedInput.length} characters`,
      expected: 'exactly 21 characters',
      message: `Length is ${normalizedInput.length} characters — a CIN must be exactly 21 characters.`,
    };
    errors.push(lengthIssue);
    return {
      originalInput,
      normalizedInput,
      lineNumber,
      kind: 'CIN',
      status: 'invalid',
      isValid: false,
      primaryReason: formatIssueMessage(lengthIssue),
      errors,
      warnings,
      issues: [...errors, ...warnings],
      isDuplicate: false,
      duplicateOfLine: null,
      occurrenceCount: 1,
      registryVerified: false,
    };
  }

  const fields: CinFields = {};

  // 2. Listing indicator (position 1)
  const listingChar = normalizedInput.slice(0, 1);
  if (listingChar === 'L') {
    fields.listingCode = 'L';
    fields.listingStatus = 'Listed';
  } else if (listingChar === 'U') {
    fields.listingCode = 'U';
    fields.listingStatus = 'Unlisted';
  } else {
    errors.push({
      field: 'listing',
      position: 'Position 1',
      start: 0,
      end: 1,
      severity: 'error',
      code: 'CIN_INVALID_LISTING',
      found: listingChar,
      expected: 'L (Listed) or U (Unlisted)',
      message: `Position 1 (listing indicator): found "${listingChar}", expected L (Listed) or U (Unlisted).`,
    });
  }

  // 3. 5-digit industry/NIC segment (positions 2-6)
  const industryCode = normalizedInput.slice(1, 6);
  if (/^[0-9]{5}$/.test(industryCode)) {
    fields.industryCode = industryCode;
  } else {
    errors.push({
      field: 'industry',
      position: 'Positions 2–6',
      start: 1,
      end: 6,
      severity: 'error',
      code: 'CIN_INVALID_INDUSTRY',
      found: industryCode,
      expected: '5 digits',
      message: `Positions 2–6 (industry/NIC segment): found "${industryCode}", expected 5 digits.`,
    });
  }

  // 4. 2-letter state segment syntax (positions 7-8)
  const stateCode = normalizedInput.slice(6, 8);
  const stateSyntaxValid = /^[A-Z]{2}$/.test(stateCode);
  let stateInfo = null;
  if (!stateSyntaxValid) {
    errors.push({
      field: 'state',
      position: 'Positions 7–8',
      start: 6,
      end: 8,
      severity: 'error',
      code: 'CIN_INVALID_STATE_SYNTAX',
      found: stateCode,
      expected: '2 ASCII letters',
      message: `Positions 7–8 (state code): found "${stateCode}", expected 2 letters.`,
    });
  } else {
    fields.stateCode = stateCode;
    stateInfo = lookupStateCode(stateCode);
  }

  // 5. 4-digit incorporation year syntax (positions 9-12)
  const yearStr = normalizedInput.slice(8, 12);
  let parsedYear: number | null = null;
  if (!/^[0-9]{4}$/.test(yearStr)) {
    errors.push({
      field: 'year',
      position: 'Positions 9–12',
      start: 8,
      end: 12,
      severity: 'error',
      code: 'CIN_INVALID_YEAR_SYNTAX',
      found: yearStr,
      expected: '4 digits',
      message: `Positions 9–12 (incorporation year): found "${yearStr}", expected a 4-digit year.`,
    });
  } else {
    parsedYear = Number(yearStr);
    fields.incorporationYear = parsedYear;
  }

  // 6. 3-letter company type segment syntax (positions 13-15)
  const companyTypeCode = normalizedInput.slice(12, 15);
  const typeSyntaxValid = /^[A-Z]{3}$/.test(companyTypeCode);
  let companyTypeName: string | null = null;
  if (!typeSyntaxValid) {
    errors.push({
      field: 'companyType',
      position: 'Positions 13–15',
      start: 12,
      end: 15,
      severity: 'error',
      code: 'CIN_INVALID_COMPANY_TYPE_SYNTAX',
      found: companyTypeCode,
      expected: '3 ASCII letters',
      message: `Positions 13–15 (company type code): found "${companyTypeCode}", expected 3 letters.`,
    });
  } else {
    fields.companyTypeCode = companyTypeCode;
    companyTypeName = lookupCompanyType(companyTypeCode);
  }

  // 7. 6-digit ROC registration number (positions 16-21)
  const rocNumber = normalizedInput.slice(15, 21);
  if (/^[0-9]{6}$/.test(rocNumber)) {
    fields.rocRegistrationNumber = rocNumber;
  } else {
    errors.push({
      field: 'roc',
      position: 'Positions 16–21',
      start: 15,
      end: 21,
      severity: 'error',
      code: 'CIN_INVALID_ROC_SYNTAX',
      found: rocNumber,
      expected: '6 digits',
      message: `Positions 16–21 (ROC registration number): found "${rocNumber}", expected 6 digits.`,
    });
  }

  // 8. State code lookup (semantic recognition)
  if (stateSyntaxValid) {
    if (stateInfo) {
      fields.stateName = stateInfo.name;
      if (stateInfo.introducedYear) {
        fields.stateIntroducedYear = stateInfo.introducedYear;
      }
    } else {
      errors.push({
        field: 'state',
        position: 'Positions 7–8',
        start: 6,
        end: 8,
        severity: 'error',
        code: 'UNKNOWN_STATE_CODE',
        found: stateCode,
        expected: 'a recognized state/UT or registrar code',
        message: `Positions 7–8 (state code): unrecognized state/registrar code "${stateCode}".`,
      });
    }
  }

  // 9. Company type classification (unrecognized 3-letter code is a warning, NOT rejected)
  if (typeSyntaxValid) {
    if (companyTypeName) {
      fields.companyTypeName = companyTypeName;
    } else {
      warnings.push({
        field: 'companyType',
        position: 'Positions 13–15',
        start: 12,
        end: 15,
        severity: 'warning',
        code: 'UNKNOWN_COMPANY_TYPE',
        found: companyTypeCode,
        message: `Positions 13–15 (company type): structure valid; classification "${companyTypeCode}" is unrecognized / not verified.`,
      });
    }
  }

  // 10. Application-level plausibility checks (never official MCA rejection rules)
  if (parsedYear !== null) {
    if (parsedYear > currentYear) {
      warnings.push({
        field: 'year',
        position: 'Positions 9–12',
        start: 8,
        end: 12,
        severity: 'warning',
        code: 'FUTURE_YEAR_PLAUSIBILITY',
        found: yearStr,
        expected: `a year up to ${currentYear}`,
        isPlausibilityCheck: true,
        message: `Positions 9–12 (year): "${yearStr}" is in the future (current year is ${currentYear}). This is an application-level plausibility warning, not an official MCA rejection rule.`,
      });
    } else if (parsedYear < MIN_PLAUSIBLE_YEAR) {
      warnings.push({
        field: 'year',
        position: 'Positions 9–12',
        start: 8,
        end: 12,
        severity: 'warning',
        code: 'EARLIER_THAN_MIN_YEAR_PLAUSIBILITY',
        found: yearStr,
        expected: `a year from ${MIN_PLAUSIBLE_YEAR} to ${currentYear}`,
        isPlausibilityCheck: true,
        message: `Positions 9–12 (year): "${yearStr}" is earlier than ${MIN_PLAUSIBLE_YEAR}. This is an application-level plausibility warning, not an official MCA rejection rule.`,
      });
    }
  }

  if (
    stateInfo?.introducedYear &&
    parsedYear !== null &&
    parsedYear < stateInfo.introducedYear
  ) {
    warnings.push({
      field: 'state',
      position: 'Positions 7–8',
      start: 6,
      end: 8,
      severity: 'warning',
      code: 'STATE_CODE_PRE_INTRODUCTION_YEAR',
      found: stateCode,
      isPlausibilityCheck: true,
      message: `State code "${stateCode}" (${stateInfo.name}) was reported from ${stateInfo.introducedYear}, but the year is ${parsedYear}. Please verify.`,
    });
  }

  if (
    listingChar === 'L' &&
    (companyTypeCode === 'PTC' || companyTypeCode === 'OPC') &&
    companyTypeName
  ) {
    warnings.push({
      field: 'companyType',
      position: 'Positions 13–15',
      start: 12,
      end: 15,
      severity: 'warning',
      code: 'LISTED_PRIVATE_OR_OPC_UNUSUAL',
      found: companyTypeCode,
      isPlausibilityCheck: true,
      message: `Listed (L) with company type ${companyTypeCode} (${companyTypeName}) is unusual. Please verify.`,
    });
  }

  if (rocNumber === '000000') {
    warnings.push({
      field: 'roc',
      position: 'Positions 16–21',
      start: 15,
      end: 21,
      severity: 'warning',
      code: 'ALL_ZERO_ROC_NOTICE',
      found: rocNumber,
      isPlausibilityCheck: true,
      message: `Positions 16–21 (ROC number): all 6 digits are zero (000000). Retained as structurally valid; not rejected by an official MCA rule.`,
    });
  }

  const isValid = errors.length === 0;
  const status =
    errors.length > 0
      ? 'invalid'
      : warnings.length > 0
        ? 'structurally-valid'
        : 'valid';

  const issues = [...errors, ...warnings];
  const primaryReason =
    errors.length > 0
      ? formatIssueMessage(errors[0])
      : warnings.length > 0
        ? formatIssueMessage(warnings[0])
        : 'Structurally valid — MCA registration not verified.';

  return {
    originalInput,
    normalizedInput,
    lineNumber,
    kind: 'CIN',
    status,
    isValid,
    primaryReason,
    errors,
    warnings,
    issues,
    fields,
    isDuplicate: false,
    duplicateOfLine: null,
    occurrenceCount: 1,
    registryVerified: false,
  };
}
