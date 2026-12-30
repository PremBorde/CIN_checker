'use strict';

const assert = require('assert');
const { STATE_CODES, COMPANY_TYPES, MIN_YEAR } = require('./codes.js');
const { cleanInput, parseLine, parseBatch } = require('./parser.js');

const CURRENT_YEAR = 2026;
const OPTS = { currentYear: CURRENT_YEAR };

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
  } catch (err) {
    failed += 1;
    console.error('FAIL:', name);
    console.error('  ' + err.message);
  }
}

// --- codes.js sanity checks ---
test('MIN_YEAR is 1850', () => {
  assert.strictEqual(MIN_YEAR, 1850);
});

test('STATE_CODES includes registrar and 2026 codes with introducedYear', () => {
  assert.strictEqual(STATE_CODES.PN.name, 'Pune (Maharashtra)');
  assert.strictEqual(STATE_CODES.TZ.name, 'Coimbatore (Tamil Nadu)');
  for (const code of ['DC', 'UW', 'MR', 'ME', 'WR']) {
    assert.ok(STATE_CODES[code], `Missing 2026 code ${code}`);
    assert.strictEqual(STATE_CODES[code].introducedYear, 2026);
  }
  assert.strictEqual(STATE_CODES.OR.name, 'Odisha');
  assert.strictEqual(STATE_CODES.OD.name, 'Odisha');
  assert.strictEqual(STATE_CODES.TG.name, 'Telangana');
  assert.strictEqual(STATE_CODES.TS.name, 'Telangana');
  assert.strictEqual(STATE_CODES.UR.name, 'Uttarakhand');
  assert.strictEqual(STATE_CODES.UT.name, 'Uttarakhand');
});

test('COMPANY_TYPES has exact 12 codes from plan', () => {
  const expected = ['PTC', 'PLC', 'OPC', 'GOI', 'SGC', 'NPL', 'FTC', 'FLC', 'GAP', 'GAT', 'ULL', 'ULT'];
  assert.deepStrictEqual(Object.keys(COMPANY_TYPES).sort(), expected.sort());
});

// --- "Done when" checks ---
test('Done when: L85110KA1981PLC013115', () => {
  const r = parseLine('L85110KA1981PLC013115', 1, OPTS);
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.kind, 'CIN');
  assert.strictEqual(r.typeLabel, 'Company');
  assert.strictEqual(r.listing, 'Listed');
  assert.strictEqual(r.industryCode, '85110');
  assert.strictEqual(r.stateCode, 'KA');
  assert.strictEqual(r.stateName, 'Karnataka');
  assert.strictEqual(r.year, 1981);
  assert.strictEqual(r.companyTypeCode, 'PLC');
  assert.strictEqual(r.companyTypeLabel, 'Public limited company');
  assert.strictEqual(r.serial, '013115');
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.warnings.length, 0);
});

test('Done when: U72900MH2016PTC281055', () => {
  const r = parseLine('U72900MH2016PTC281055', 1, OPTS);
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.listing, 'Unlisted');
  assert.strictEqual(r.stateName, 'Maharashtra');
  assert.strictEqual(r.year, 2016);
  assert.strictEqual(r.companyTypeLabel, 'Private limited company');
  assert.strictEqual(r.errors.length, 0);
});

test('Done when: U62011UW2026PTC200001', () => {
  const r = parseLine('U62011UW2026PTC200001', 1, OPTS);
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.stateCode, 'UW');
  assert.strictEqual(r.stateName, 'Uttar Pradesh');
  assert.strictEqual(r.year, 2026);
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.warnings.length, 0);
});

// --- Plan test cases table ---
test('Table: L17110MH1973PLC019786', () => {
  const r = parseLine('L17110MH1973PLC019786', 1, OPTS);
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.listing, 'Listed');
  assert.strictEqual(r.stateName, 'Maharashtra');
  assert.strictEqual(r.year, 1973);
  assert.strictEqual(r.companyTypeLabel, 'Public limited company');
});

test('Table: AAA-1234 valid LLP', () => {
  const r = parseLine('AAA-1234', 1, OPTS);
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.kind, 'LLPIN');
  assert.strictEqual(r.typeLabel, 'LLP');
  assert.strictEqual(r.listing, 'Not part of an LLPIN');
  assert.strictEqual(r.stateName, 'Not part of an LLPIN');
  assert.strictEqual(r.year, 'Not part of an LLPIN');
  assert.strictEqual(r.companyTypeLabel, 'Not part of an LLPIN');
});

test('Table: lowercase with spaces cleaned then valid', () => {
  const r = parseLine('  l17110mh1973plc019786  ', 1, OPTS);
  assert.strictEqual(r.cleaned, 'L17110MH1973PLC019786');
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.stateName, 'Maharashtra');
});

test('Table: L17110XX1973PLC019786 unknown state code', () => {
  const r = parseLine('L17110XX1973PLC019786', 1, OPTS);
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.errors.length, 1);
  assert.strictEqual(r.errors[0].field, 'state');
  assert.strictEqual(r.errors[0].start, 6);
  assert.strictEqual(r.errors[0].end, 8);
  assert.strictEqual(r.errors[0].found, 'XX');
});

test('Table: L17110MH2091PLC019786 year in future', () => {
  const r = parseLine('L17110MH2091PLC019786', 1, OPTS);
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.errors.length, 1);
  assert.strictEqual(r.errors[0].field, 'year');
  assert.strictEqual(r.errors[0].start, 8);
  assert.strictEqual(r.errors[0].end, 12);
  assert.match(r.errors[0].message, /future/i);
});

test('Table: L17110MH1973ABC019786 unknown company type', () => {
  const r = parseLine('L17110MH1973ABC019786', 1, OPTS);
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.errors.length, 1);
  assert.strictEqual(r.errors[0].field, 'companyType');
  assert.strictEqual(r.errors[0].start, 12);
  assert.strictEqual(r.errors[0].end, 15);
  assert.strictEqual(r.errors[0].found, 'ABC');
});

test('Table: L17110MH1973PLC01978 wrong length (20 chars)', () => {
  const r = parseLine('L17110MH1973PLC01978', 1, OPTS);
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.errors.length, 1);
  assert.strictEqual(r.errors[0].field, 'length');
  assert.strictEqual(r.errors[0].start, null);
  assert.strictEqual(r.errors[0].end, null);
  assert.match(r.errors[0].message, /20 characters/);
  assert.strictEqual(r.stateName, null);
  assert.strictEqual(r.year, null);
  assert.strictEqual(r.listing, null);
  assert.strictEqual(r.companyTypeLabel, null);
});

test('Table: AAA1234 missing hyphen suggests AAA-1234', () => {
  const r = parseLine('AAA1234', 1, OPTS);
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.kind, 'LLPIN');
  assert.strictEqual(r.suggestion, 'AAA-1234');
  assert.match(r.errors[0].message, /hyphen/i);
});

test('Table: blank/empty input returns zero items', () => {
  const b = parseBatch('   \n\t\n', OPTS);
  assert.strictEqual(b.items.length, 0);
  assert.strictEqual(b.counts.total, 0);
  assert.strictEqual(b.blankLines, 3);
});

// --- Edge cases ---
test('2026 state code with year < 2026 produces warning, NOT error', () => {
  const r = parseLine('U62011UW2020PTC200001', 1, OPTS);
  assert.strictEqual(r.status, 'warning');
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.warnings.length, 1);
  assert.strictEqual(r.warnings[0].field, 'state');
  assert.strictEqual(r.stateName, 'Uttar Pradesh');
});

test('L + PTC produces warning to verify', () => {
  const r = parseLine('L72900MH2016PTC281055', 1, OPTS);
  assert.strictEqual(r.status, 'warning');
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.warnings.length, 1);
  assert.strictEqual(r.warnings[0].field, 'companyType');
  assert.match(r.warnings[0].message, /verify/i);
});

test('L + OPC produces warning to verify', () => {
  const r = parseLine('L72900MH2016OPC281055', 1, OPTS);
  assert.strictEqual(r.status, 'warning');
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.warnings.length, 1);
  assert.strictEqual(r.warnings[0].field, 'companyType');
});

test('All-zero serial number produces warning', () => {
  const r = parseLine('U72900MH2016PTC000000', 1, OPTS);
  assert.strictEqual(r.status, 'warning');
  assert.strictEqual(r.errors.length, 0);
  assert.strictEqual(r.warnings.length, 1);
  assert.strictEqual(r.warnings[0].field, 'serial');
});

test('Foreign company F01234', () => {
  const r = parseLine('F01234', 1, OPTS);
  assert.strictEqual(r.kind, 'FOREIGN');
  assert.strictEqual(r.status, 'invalid');
  assert.match(r.errors[0].message, /does not cover foreign company registration numbers/i);
});

test('Invisible chars, tabs, NBSP, and trailing commas cleaned', () => {
  const messy = '\uFEFF\u200B  l17110\t\u00A0mh1973\u200Cplc019786,, \u2060';
  assert.strictEqual(cleanInput(messy), 'L17110MH1973PLC019786');
  const r = parseLine(messy, 3, OPTS);
  assert.strictEqual(r.status, 'valid');
  assert.strictEqual(r.line, 3);
  assert.strictEqual(r.cleaned, 'L17110MH1973PLC019786');
});

test('Multiple errors on one CIN all reported with positions', () => {
  const r = parseLine('X12A45ZZ1800XYZ12345A', 1, OPTS);
  assert.strictEqual(r.status, 'invalid');
  assert.strictEqual(r.errors.length, 6);
  const fields = r.errors.map((e) => e.field);
  assert.deepStrictEqual(fields, ['listing', 'industry', 'state', 'year', 'companyType', 'serial']);
});

test('parseBatch skips blank lines, keeps original line numbers, flags duplicates', () => {
  const input = [
    '',
    'L17110MH1973PLC019786',
    '   ',
    'l17110mh1973plc019786,',
    'AAA-1234',
    'U62011UW2020PTC200001',
    'L17110XX1973PLC019786'
  ].join('\n');

  const b = parseBatch(input, OPTS);
  assert.strictEqual(b.totalLines, 7);
  assert.strictEqual(b.blankLines, 2);
  assert.strictEqual(b.counts.total, 5);
  assert.strictEqual(b.counts.valid, 4);
  assert.strictEqual(b.counts.invalid, 1);
  assert.strictEqual(b.counts.warnings, 1);
  assert.strictEqual(b.counts.duplicates, 1);

  assert.strictEqual(b.items[0].line, 2);
  assert.strictEqual(b.items[0].isDuplicate, false);
  assert.strictEqual(b.items[1].line, 4);
  assert.strictEqual(b.items[1].isDuplicate, true);
  assert.strictEqual(b.items[1].duplicateOfLine, 2);
  assert.strictEqual(b.items[2].line, 5);
  assert.strictEqual(b.items[3].line, 6);
  assert.strictEqual(b.items[4].line, 7);
});

test('5,000-line batch completes quickly and accurately', () => {
  const lines = [];
  for (let i = 0; i < 5000; i++) {
    const serial = String(i + 1).padStart(6, '0');
    lines.push('U72900MH2016PTC' + serial);
  }
  const start = Date.now();
  const b = parseBatch(lines.join('\n'), OPTS);
  const elapsed = Date.now() - start;

  assert.strictEqual(b.counts.total, 5000);
  assert.strictEqual(b.counts.valid, 5000);
  assert.strictEqual(b.counts.invalid, 0);
  assert.strictEqual(b.counts.duplicates, 0);
  assert.ok(elapsed < 2000, `5,000-line batch took too long: ${elapsed}ms`);
  console.log(`  [perf] 5,000 lines parsed in ${elapsed}ms`);
});

console.log(`Tests: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  process.exit(1);
}
