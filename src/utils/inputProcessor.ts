import type {
  BatchCounts,
  BatchResult,
  ChunkedProcessOptions,
  IdentifierResult,
  ValidationOptions,
} from '../types/validation';
import { normalizeIdentifier } from '../validators/cinValidator';
import { parseIdentifier } from '../validators/identifierParser';

export const DEFAULT_CHUNK_THRESHOLD = 400;
export const DEFAULT_CHUNK_SIZE = 250;

export function countNonEmptyLines(text: string): number {
  if (!text) return 0;
  const lines = text.split(/\r?\n/);
  let count = 0;
  for (let i = 0; i < lines.length; i++) {
    if (normalizeIdentifier(lines[i])) {
      count += 1;
    }
  }
  return count;
}

export function computeCounts(items: ReadonlyArray<IdentifierResult>): BatchCounts {
  let valid = 0;
  let invalid = 0;
  let warnings = 0;
  let duplicates = 0;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.errors.length === 0) {
      valid += 1;
    } else {
      invalid += 1;
    }
    if (item.warnings.length > 0) {
      warnings += 1;
    }
    if (item.isDuplicate) {
      duplicates += 1;
    }
  }

  return {
    total: items.length,
    valid,
    invalid,
    warnings,
    duplicates,
  };
}

function finalizeDuplicates(items: IdentifierResult[]): void {
  const occurrences = new Map<string, number>();
  for (let i = 0; i < items.length; i++) {
    const key = items[i].normalizedInput;
    occurrences.set(key, (occurrences.get(key) ?? 0) + 1);
  }
  for (let i = 0; i < items.length; i++) {
    items[i].occurrenceCount = occurrences.get(items[i].normalizedInput) ?? 1;
  }
}

export function processBatch(
  text: string,
  options: ValidationOptions = {},
): BatchResult {
  const input = text ?? '';
  const lines = input.split(/\r?\n/);
  const items: IdentifierResult[] = [];
  const firstSeenLine = new Map<string, number>();
  let blankLines = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const lineNumber = i + 1;
    if (!normalizeIdentifier(rawLine)) {
      blankLines += 1;
      continue;
    }

    const item = parseIdentifier(rawLine, lineNumber, options);
    const key = item.normalizedInput;
    const earlierLine = firstSeenLine.get(key);
    if (earlierLine !== undefined) {
      item.isDuplicate = true;
      item.duplicateOfLine = earlierLine;
    } else {
      firstSeenLine.set(key, lineNumber);
    }

    items.push(item);
  }

  finalizeDuplicates(items);

  return {
    items,
    counts: computeCounts(items),
    totalLines: lines.length,
    blankLines,
  };
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export async function processBatchChunked(
  text: string,
  options: ChunkedProcessOptions = {},
): Promise<BatchResult> {
  const input = text ?? '';
  const lines = input.split(/\r?\n/);
  const chunkThreshold = options.chunkThreshold ?? DEFAULT_CHUNK_THRESHOLD;
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const isCancelled = () =>
    Boolean(options.signal?.aborted) || Boolean(options.shouldStop?.());

  if (lines.length <= chunkThreshold) {
    const result = processBatch(input, options);
    options.onProgress?.(result.counts.total, result.counts.total);
    return result;
  }

  const nonEmptyEntries: Array<{ rawLine: string; lineNumber: number }> = [];
  let blankLines = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    if (!normalizeIdentifier(rawLine)) {
      blankLines += 1;
      continue;
    }
    nonEmptyEntries.push({ rawLine, lineNumber: i + 1 });
  }

  const totalToProcess = nonEmptyEntries.length;
  const items: IdentifierResult[] = [];
  const firstSeenLine = new Map<string, number>();

  for (let offset = 0; offset < totalToProcess; offset += chunkSize) {
    if (isCancelled()) {
      finalizeDuplicates(items);
      return {
        items,
        counts: computeCounts(items),
        totalLines: lines.length,
        blankLines,
        cancelled: true,
      };
    }

    const end = Math.min(offset + chunkSize, totalToProcess);
    for (let i = offset; i < end; i++) {
      const entry = nonEmptyEntries[i];
      const item = parseIdentifier(entry.rawLine, entry.lineNumber, options);
      const key = item.normalizedInput;
      const earlierLine = firstSeenLine.get(key);
      if (earlierLine !== undefined) {
        item.isDuplicate = true;
        item.duplicateOfLine = earlierLine;
      } else {
        firstSeenLine.set(key, entry.lineNumber);
      }
      items.push(item);
    }

    options.onProgress?.(end, totalToProcess);

    if (end < totalToProcess) {
      await yieldToEventLoop();
    }
  }

  finalizeDuplicates(items);

  return {
    items,
    counts: computeCounts(items),
    totalLines: lines.length,
    blankLines,
    cancelled: false,
  };
}
