import { describe, expect, it } from 'vitest';
import { COMPANY_TYPES } from '../../constants/companyTypes';
import { EXAMPLE_BATCH, SAMPLE_PRESETS } from '../../constants/samples';
import { MIN_PLAUSIBLE_YEAR, STATE_CODES } from '../../constants/stateCodes';
import { formatIssueMessage } from '../../types/validation';
import {
  escapeCsvCell,
  formatSummaryText,
  neutralizeFormulaInjection,
  resultsToCsv,
} from '../../utils/csvExport';
import {
  countNonEmptyLines,
  processBatch,
  processBatchChunked,
} from '../../utils/inputProcessor';
import { normalizeIdentifier, validateCIN } from '../cinValidator';
import { parseIdentifier } from '../identifierParser';
import { validateLLPIN } from '../llpinValidator';

const CURRENT_YEAR = 2026;
const OPTS = { currentYear: CURRENT_YEAR };

describe('constants', () => {
  it('sets MIN_PLAUSIBLE_YEAR to 1850', () => {
    expect(MIN_PLAUSIBLE_YEAR).toBe(1850);
  });

  it('includes registrar, alias, and 2026 state codes with introducedYear', () => {
    expect(STATE_CODES.PN.name).toBe('Pune (Maharashtra)');
    expect(STATE_CODES.TZ.name).toBe('Coimbatore (Tamil Nadu)');
    for (const code of ['DC', 'UW', 'MR', 'ME', 'WR']) {
      expect(STATE_CODES[code]).toBeDefined();
      expect(STATE_CODES[code].introducedYear).toBe(2026);
    }
    expect(STATE_CODES.OR.name).toBe('Odisha');
    expect(STATE_CODES.OD.name).toBe('Odisha');
    expect(STATE_CODES.TG.name).toBe('Telangana');
    expect(STATE_CODES.TS.name).toBe('Telangana');
    expect(STATE_CODES.UR.name).toBe('Uttarakhand');
    expect(STATE_CODES.UT.name).toBe('Uttarakhand');
  });

  it('contains the 13 documented company type codes', () => {
    const expected = [
      'FLC',
      'FTC',
      'GAP',
      'GAT',
      'GOI',
      'NPL',
      'OPC',
      'PLC',
      'PLN',
      'PTC',
      'SGC',
      'ULL',
      'ULT',
    ];
    expect(Object.keys(COMPANY_TYPES).sort()).toEqual(expected);
  });
});

describe('normalizeIdentifier', () => {
  it('trims outer whitespace and uppercases ASCII letters', () => {
    expect(normalizeIdentifier('  u72900ka2020ptc134567  ')).toBe(
      'U72900KA2020PTC134567',
    );
  });

  it('does NOT silently remove internal spaces or punctuation', () => {
    expect(normalizeIdentifier('  l17110mh1973plc019786,  ')).toBe(
      'L17110MH1973PLC019786,',
    );
    expect(normalizeIdentifier('L17110 MH1973PLC019786')).toBe(
      'L17110 MH1973PLC019786',
    );
  });
});

describe('validateCIN', () => {
  it('accepts valid listed and unlisted CINs', () => {
    const r1 = validateCIN('L85110KA1981PLC013115', 1, OPTS);
    expect(r1.status).toBe('valid');
    expect(r1.isValid).toBe(true);
    expect(r1.registryVerified).toBe(false);
    expect(r1.fields).toMatchObject({
      listingStatus: 'Listed',
      industryCode: '85110',
      stateCode: 'KA',
      stateName: 'Karnataka',
      incorporationYear: 1981,
      companyTypeCode: 'PLC',
      companyTypeName: 'Public limited company',
      rocRegistrationNumber: '013115',
    });

    const r2 = validateCIN('U72900KA2020PTC134567', 1, OPTS);
    expect(r2.status).toBe('valid');
    expect(r2.isValid).toBe(true);
    expect(r2.registryVerified).toBe(false);
    expect(r2.fields?.listingStatus).toBe('Unlisted');

    const r3 = validateCIN('U62011UW2026PTC200001', 1, OPTS);
    expect(r3.status).toBe('valid');
    expect(r3.warnings).toHaveLength(0);
    expect(r3.fields?.stateName).toBe('Uttar Pradesh');
  });

  it('normalizes lowercase and outer whitespace while preserving originalInput', () => {
    const raw = '  u72900ka2020ptc134567  ';
    const r = validateCIN(raw, 4, OPTS);
    expect(r.originalInput).toBe(raw);
    expect(r.normalizedInput).toBe('U72900KA2020PTC134567');
    expect(r.lineNumber).toBe(4);
    expect(r.status).toBe('valid');
  });

  it('rejects 20-char and 22-char CINs on length first', () => {
    const short = validateCIN('U72900KA2020PTC13456', 1, OPTS);
    expect(short.status).toBe('invalid');
    expect(short.isValid).toBe(false);
    expect(short.errors[0].code).toBe('CIN_INVALID_LENGTH');
    expect(short.fields).toBeUndefined();

    const long = validateCIN('U72900KA2020PTC1345678', 1, OPTS);
    expect(long.status).toBe('invalid');
    expect(long.errors[0].code).toBe('CIN_INVALID_LENGTH');
  });

  it('reports segment-specific syntax errors with span offsets', () => {
    const r = validateCIN('X7290AKA20A0P1C13456A', 1, OPTS);
    expect(r.status).toBe('invalid');
    expect(r.errors.map((e) => e.field)).toEqual([
      'listing',
      'industry',
      'year',
      'companyType',
      'roc',
    ]);
    expect(r.errors[0]).toMatchObject({ start: 0, end: 1, severity: 'error' });
    expect(r.errors[1]).toMatchObject({ start: 1, end: 6, severity: 'error' });
    expect(r.errors[2]).toMatchObject({ start: 8, end: 12, severity: 'error' });
    expect(r.errors[3]).toMatchObject({ start: 12, end: 15, severity: 'error' });
    expect(r.errors[4]).toMatchObject({ start: 15, end: 21, severity: 'error' });
  });

  it('marks unknown state code as invalid after syntax passes', () => {
    const r = validateCIN('U72900ZZ2020PTC134567', 1, OPTS);
    expect(r.status).toBe('invalid');
    expect(r.isValid).toBe(false);
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0].code).toBe('UNKNOWN_STATE_CODE');
    expect(r.errors[0].start).toBe(6);
    expect(r.errors[0].end).toBe(8);
  });

  it('treats unrecognized 3-letter company type as structurally-valid warning', () => {
    const r = validateCIN('U72900KA2020XYZ134567', 1, OPTS);
    expect(r.status).toBe('structurally-valid');
    expect(r.isValid).toBe(true);
    expect(r.errors).toHaveLength(0);
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0].code).toBe('UNKNOWN_COMPANY_TYPE');
    expect(r.fields?.companyTypeCode).toBe('XYZ');
    expect(r.fields?.companyTypeName).toBeUndefined();
    expect(r.registryVerified).toBe(false);
  });

  it('treats future year as an application-level plausibility warning', () => {
    const r = validateCIN('U72900KA2099PTC134567', 1, OPTS);
    expect(r.status).toBe('structurally-valid');
    expect(r.isValid).toBe(true);
    expect(r.errors).toHaveLength(0);
    expect(r.warnings[0].code).toBe('FUTURE_YEAR_PLAUSIBILITY');
    expect(r.warnings[0].isPlausibilityCheck).toBe(true);
    expect(formatIssueMessage(r.warnings[0])).toMatch(/plausibility/i);
  });

  it('does NOT reject unknown/zero NIC code', () => {
    const r = validateCIN('U00000KA2020PTC134567', 1, OPTS);
    expect(r.status).toBe('valid');
    expect(r.isValid).toBe(true);
    expect(r.errors).toHaveLength(0);
    expect(r.fields?.industryCode).toBe('00000');
  });

  it('does NOT reject all-zero ROC number (emits notice warning only)', () => {
    const r = validateCIN('U72900KA2020PTC000000', 1, OPTS);
    expect(r.isValid).toBe(true);
    expect(r.status).toBe('structurally-valid');
    expect(r.errors).toHaveLength(0);
    expect(r.warnings[0].code).toBe('ALL_ZERO_ROC_NOTICE');
    expect(r.fields?.rocRegistrationNumber).toBe('000000');
  });

  it('warns on 2026 state code with pre-2026 year', () => {
    const r = validateCIN('U62011UW2020PTC200001', 1, OPTS);
    expect(r.isValid).toBe(true);
    expect(r.status).toBe('structurally-valid');
    expect(r.warnings[0].code).toBe('STATE_CODE_PRE_INTRODUCTION_YEAR');
  });

  it('warns on Listed (L) with PTC or OPC', () => {
    const ptc = validateCIN('L72900MH2016PTC281055', 1, OPTS);
    expect(ptc.isValid).toBe(true);
    expect(ptc.status).toBe('structurally-valid');
    expect(ptc.warnings[0].code).toBe('LISTED_PRIVATE_OR_OPC_UNUSUAL');

    const opc = validateCIN('L72900MH2016OPC281055', 1, OPTS);
    expect(opc.isValid).toBe(true);
    expect(opc.warnings[0].code).toBe('LISTED_PRIVATE_OR_OPC_UNUSUAL');
  });

  it('never claims MCA verified, company exists, or active', () => {
    const valid = validateCIN('U72900KA2020PTC134567', 1, OPTS);
    expect(valid.primaryReason).not.toMatch(/mca verified|company exists|\bactive\b/i);
    expect(valid.registryVerified).toBe(false);
  });
});

describe('validateLLPIN', () => {
  it('accepts strict AAA-0000 format without inventing CIN fields', () => {
    const r = validateLLPIN('  abc-1234  ', 2);
    expect(r.status).toBe('valid');
    expect(r.isValid).toBe(true);
    expect(r.kind).toBe('LLPIN');
    expect(r.normalizedInput).toBe('ABC-1234');
    expect(r.fields).toEqual({ entityType: 'Limited Liability Partnership' });
    expect(r.registryVerified).toBe(false);
  });

  it('suggests missing hyphen when matching AAA0000', () => {
    const r = validateLLPIN('AAB1234', 1);
    expect(r.status).toBe('invalid');
    expect(r.isValid).toBe(false);
    expect(r.suggestion).toBe('AAB-1234');
    expect(r.errors[0].code).toBe('LLPIN_MISSING_HYPHEN');
    expect(r.errors[0]).toMatchObject({ start: 3, end: 7 });
  });

  it('rejects malformed LLPIN values and CINs passed directly', () => {
    for (const bad of [
      'AB-1234',
      'ABCD-1234',
      'AAB-123',
      'AAB-12345',
      'AAB-12X4',
      '123-1234',
      'AAB/1234',
      'AAB--1234',
      'U72900KA2020PTC134567',
    ]) {
      const r = validateLLPIN(bad, 1);
      expect(r.status, bad).toBe('invalid');
      expect(r.isValid, bad).toBe(false);
      expect(r.registryVerified).toBe(false);
    }
  });
});

describe('parseIdentifier & guide manual QA test batch', () => {
  const GUIDE_TEST_BATCH = [
    'U72900KA2020PTC134567',
    'L17110MH1973PLC019786',
    'u72900ka2020ptc134567',
    ' U72900KA2020PTC134567',
    'U72900KA2020PTC13456',
    'U72900KA2020PTC1345678',
    'X72900KA2020PTC134567',
    'U7290AKA2020PTC134567',
    'U72900ZZ2020PTC134567',
    'U72900KA20A0PTC134567',
    'U72900KA2099PTC134567',
    'U72900KA2020XYZ134567',
    'U00000KA2020PTC134567',
    'U72900KA2020PTC000000',
    'U72900KA2020PTC13456A',
    'AAB-1234',
    'abc-1234',
    ' AAB-1234',
    'AAB1234',
    'AB-1234',
    'ABCD-1234',
    'AAB-123',
    'AAB-12345',
    'AAB-12X4',
    '123-1234',
    'AAB/1234',
    'AAB--1234',
    'L85110KA1981PLC013115',
    'INVALID123',
    '',
    'U72900KA2020PTC134567',
  ].join('\n');

  it('handles every row in the guide QA batch independently with accurate line numbers and duplicates', () => {
    const batch = processBatch(GUIDE_TEST_BATCH, OPTS);
    expect(batch.totalLines).toBe(31);
    expect(batch.blankLines).toBe(1);
    expect(batch.counts.total).toBe(30);

    // Every single result keeps registryVerified: false
    for (const item of batch.items) {
      expect(item.registryVerified).toBe(false);
    }

    const byLine = new Map(batch.items.map((item) => [item.lineNumber, item]));

    // Duplicates retained and counted accurately
    expect(byLine.get(1)?.isDuplicate).toBe(false);
    expect(byLine.get(1)?.occurrenceCount).toBe(4);
    expect(byLine.get(3)?.isDuplicate).toBe(true);
    expect(byLine.get(3)?.duplicateOfLine).toBe(1);
    expect(byLine.get(4)?.isDuplicate).toBe(true);
    expect(byLine.get(4)?.duplicateOfLine).toBe(1);
    // Line 30 is blank, so the final duplicate is on line 31
    expect(byLine.get(30)).toBeUndefined();
    expect(byLine.get(31)?.isDuplicate).toBe(true);
    expect(byLine.get(31)?.duplicateOfLine).toBe(1);

    expect(byLine.get(11)?.status).toBe('structurally-valid'); // future year 2099
    expect(byLine.get(12)?.status).toBe('structurally-valid'); // unknown company type XYZ
    expect(byLine.get(13)?.status).toBe('valid'); // NIC 00000
    expect(byLine.get(14)?.status).toBe('structurally-valid'); // ROC 000000
    expect(byLine.get(9)?.status).toBe('invalid'); // unknown state ZZ
    expect(byLine.get(19)?.suggestion).toBe('AAB-1234'); // missing hyphen
    expect(byLine.get(29)?.kind).toBe('UNKNOWN'); // INVALID123
  });

  it('flags foreign company numbers explicitly', () => {
    const r = parseIdentifier('F01234', 1, OPTS);
    expect(r.kind).toBe('FOREIGN');
    expect(r.status).toBe('invalid');
    expect(r.errors[0].code).toBe('FOREIGN_COMPANY_UNSUPPORTED');
  });

  it('keeps sample presets and example batch non-empty', () => {
    expect(countNonEmptyLines(EXAMPLE_BATCH)).toBeGreaterThanOrEqual(10);
    for (const preset of Object.values(SAMPLE_PRESETS)) {
      expect(countNonEmptyLines(preset)).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('csvExport', () => {
  it('neutralizes formula injection prefixes', () => {
    expect(neutralizeFormulaInjection('=cmd|"/C calc"!A0')).toBe(
      '\'=cmd|"/C calc"!A0',
    );
    expect(neutralizeFormulaInjection('+1234')).toBe("'+1234");
    expect(neutralizeFormulaInjection('-1234')).toBe("'-1234");
    expect(neutralizeFormulaInjection('@SUM(A1:A2)')).toBe("'@SUM(A1:A2)");
    expect(neutralizeFormulaInjection('\tfoo')).toBe("'\tfoo");
    expect(neutralizeFormulaInjection('\rfoo')).toBe("'\rfoo");
    expect(neutralizeFormulaInjection('U72900KA2020PTC134567')).toBe(
      'U72900KA2020PTC134567',
    );
  });

  it('applies RFC-4180 quoting and escaping', () => {
    expect(escapeCsvCell('hello, "world"')).toBe('"hello, ""world"""');
    expect(escapeCsvCell('=1+1')).toBe("'=1+1");
  });

  it('exports header row and neutralized data rows', () => {
    const batch = processBatch(
      'U72900KA2020PTC134567\n=HYPERLINK("http://evil")\nAAB-1234',
      OPTS,
    );
    const csv = resultsToCsv(batch.items);
    const lines = csv.split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[0]).toContain('Registry Verified');
    expect(lines[1]).toContain('No (format check only)');
    expect(lines[2]).toContain(`"'=HYPERLINK(""http://evil"")"`);
    expect(lines[3]).toContain('Not encoded');
    expect(lines[3]).toContain('Not applicable');

    const summary = formatSummaryText(batch.items);
    expect(summary).toMatch(/MCA registration not verified/i);
  });
});

describe('batch processing & chunked execution', () => {
  it('processes 1,500 lines quickly with accurate counts and supports cancellation', async () => {
    const lines = Array.from({ length: 1500 }, (_, i) => {
      const serial = String(i + 1).padStart(6, '0');
      return `U72900MH2016PTC${serial}`;
    });
    const text = lines.join('\n');

    const progressUpdates: number[] = [];
    const result = await processBatchChunked(text, {
      ...OPTS,
      chunkThreshold: 200,
      chunkSize: 250,
      onProgress: (processed) => progressUpdates.push(processed),
    });

    expect(result.cancelled).toBe(false);
    expect(result.counts.total).toBe(1500);
    expect(result.counts.valid).toBe(1500);
    expect(result.counts.invalid).toBe(0);
    expect(progressUpdates.length).toBeGreaterThan(1);
    expect(progressUpdates[progressUpdates.length - 1]).toBe(1500);

    let stop = false;
    const cancelled = await processBatchChunked(text, {
      ...OPTS,
      chunkThreshold: 200,
      chunkSize: 250,
      shouldStop: () => stop,
      onProgress: (processed) => {
        if (processed >= 250) stop = true;
      },
    });
    expect(cancelled.cancelled).toBe(true);
    expect(cancelled.items.length).toBeLessThan(1500);
  });
});
