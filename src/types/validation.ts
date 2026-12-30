export type IdentifierKind = 'CIN' | 'LLPIN' | 'FOREIGN' | 'UNKNOWN';

export type ValidationStatus = 'valid' | 'structurally-valid' | 'invalid';

export type IssueSeverity = 'error' | 'warning';

export interface ValidationIssue {
  field:
    | 'input'
    | 'length'
    | 'format'
    | 'listing'
    | 'industry'
    | 'state'
    | 'year'
    | 'companyType'
    | 'roc'
    | 'llpin';
  position: string;
  start: number | null;
  end: number | null;
  severity: IssueSeverity;
  code: string;
  message: string;
  found?: string;
  expected?: string;
  isPlausibilityCheck?: boolean;
}

export interface CinFields {
  listingCode?: string;
  listingStatus?: 'Listed' | 'Unlisted';
  industryCode?: string;
  stateCode?: string;
  stateName?: string;
  stateIntroducedYear?: number;
  incorporationYear?: number;
  companyTypeCode?: string;
  companyTypeName?: string;
  rocRegistrationNumber?: string;
}

export interface LlpinFields {
  entityType: 'Limited Liability Partnership';
}

export interface BaseResult {
  originalInput: string;
  normalizedInput: string;
  lineNumber: number;
  kind: IdentifierKind;
  status: ValidationStatus;
  isValid: boolean;
  primaryReason?: string;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
  issues: ValidationIssue[];
  suggestion?: string;
  isDuplicate: boolean;
  duplicateOfLine: number | null;
  occurrenceCount: number;
  registryVerified: false;
}

export interface CinResult extends BaseResult {
  kind: 'CIN';
  fields?: CinFields;
}

export interface LlpinResult extends BaseResult {
  kind: 'LLPIN';
  fields?: LlpinFields;
}

export interface ForeignResult extends BaseResult {
  kind: 'FOREIGN';
}

export interface UnknownResult extends BaseResult {
  kind: 'UNKNOWN';
}

export type IdentifierResult =
  | CinResult
  | LlpinResult
  | ForeignResult
  | UnknownResult;

export interface ValidationOptions {
  currentYear?: number;
}

export interface BatchCounts {
  total: number;
  valid: number;
  invalid: number;
  warnings: number;
  duplicates: number;
}

export interface BatchResult {
  items: IdentifierResult[];
  counts: BatchCounts;
  totalLines: number;
  blankLines: number;
  cancelled?: boolean;
}

export interface ChunkedProcessOptions extends ValidationOptions {
  chunkSize?: number;
  chunkThreshold?: number;
  signal?: AbortSignal;
  shouldStop?: () => boolean;
  onProgress?: (processed: number, total: number) => void;
}

export function formatIssueMessage(issue: ValidationIssue): string {
  const prefix = issue.isPlausibilityCheck ? '[Plausibility check] ' : '';
  return `${prefix}${issue.message}`;
}
