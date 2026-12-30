(function (root) {
  'use strict';

  var codes = (typeof module !== 'undefined' && module.exports)
    ? require('./codes.js')
    : root.CIN_CODES;

  var STATE_CODES = codes.STATE_CODES;
  var COMPANY_TYPES = codes.COMPANY_TYPES;
  var MIN_YEAR = codes.MIN_YEAR;

  var INVISIBLE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00A0]/g;
  var LLPIN_RE = /^[A-Z]{3}-\d{4}$/;
  var LLPIN_NO_HYPHEN_RE = /^[A-Z]{3}\d{4}$/;
  var FOREIGN_RE = /^F\d{5}$/;
  var CIN_LIKE_RE = /^[A-Z0-9]+$/;

  var NOT_LLPIN = 'Not part of an LLPIN';

  function cleanInput(raw) {
    if (raw === null || raw === undefined) {
      return '';
    }
    return String(raw)
      .replace(INVISIBLE_RE, '')
      .replace(/[ \t]+/g, '')
      .replace(/,+$/, '')
      .trim()
      .toUpperCase();
  }

  function makeResult(line, raw, cleaned) {
    return {
      line: line,
      raw: raw === null || raw === undefined ? '' : String(raw),
      cleaned: cleaned,
      kind: 'UNKNOWN',
      status: 'invalid',
      typeLabel: null,
      listing: null,
      industryCode: null,
      stateCode: null,
      stateName: null,
      year: null,
      companyTypeCode: null,
      companyTypeLabel: null,
      serial: null,
      errors: [],
      warnings: [],
      suggestion: null,
      isDuplicate: false,
      duplicateOfLine: null
    };
  }

  function setStatus(result) {
    if (result.errors.length > 0) {
      result.status = 'invalid';
    } else if (result.warnings.length > 0) {
      result.status = 'warning';
    } else {
      result.status = 'valid';
    }
    return result;
  }

  function parseCIN(result, currentYear) {
    var s = result.cleaned;
    result.kind = 'CIN';
    result.typeLabel = 'Company';

    // Position 1: listing (L or U)
    var listingChar = s.slice(0, 1);
    if (listingChar === 'L') {
      result.listing = 'Listed';
    } else if (listingChar === 'U') {
      result.listing = 'Unlisted';
    } else {
      result.errors.push({
        field: 'listing',
        position: 'Position 1',
        start: 0,
        end: 1,
        found: listingChar,
        expected: 'L (listed) or U (unlisted)',
        message: 'Position 1: found "' + listingChar + '", expected L (listed) or U (unlisted).'
      });
    }

    // Positions 2-6: 5-digit industry code
    var industry = s.slice(1, 6);
    if (/^\d{5}$/.test(industry)) {
      result.industryCode = industry;
    } else {
      result.errors.push({
        field: 'industry',
        position: 'Positions 2–6',
        start: 1,
        end: 6,
        found: industry,
        expected: '5 digits',
        message: 'Positions 2–6 (industry code): found "' + industry + '", expected 5 digits.'
      });
    }

    // Positions 7-8: state or registrar code
    var stateCode = s.slice(6, 8);
    var stateInfo = Object.prototype.hasOwnProperty.call(STATE_CODES, stateCode)
      ? STATE_CODES[stateCode]
      : null;
    if (stateInfo) {
      result.stateCode = stateCode;
      result.stateName = stateInfo.name;
    } else {
      result.stateCode = stateCode;
      result.errors.push({
        field: 'state',
        position: 'Positions 7–8',
        start: 6,
        end: 8,
        found: stateCode,
        expected: 'a valid state or registrar code',
        message: 'Positions 7–8 (state code): unknown state code "' + stateCode + '".'
      });
    }

    // Positions 9-12: year of incorporation (1850..currentYear)
    var yearStr = s.slice(8, 12);
    var parsedYear = null;
    if (!/^\d{4}$/.test(yearStr)) {
      result.errors.push({
        field: 'year',
        position: 'Positions 9–12',
        start: 8,
        end: 12,
        found: yearStr,
        expected: '4-digit year from ' + MIN_YEAR + ' to ' + currentYear,
        message: 'Positions 9–12 (year): found "' + yearStr + '", expected a 4-digit year from ' + MIN_YEAR + ' to ' + currentYear + '.'
      });
    } else {
      parsedYear = Number(yearStr);
      result.year = parsedYear;
      if (parsedYear < MIN_YEAR) {
        result.errors.push({
          field: 'year',
          position: 'Positions 9–12',
          start: 8,
          end: 12,
          found: yearStr,
          expected: 'a year from ' + MIN_YEAR + ' to ' + currentYear,
          message: 'Positions 9–12 (year): "' + yearStr + '" is earlier than ' + MIN_YEAR + '.'
        });
      } else if (parsedYear > currentYear) {
        result.errors.push({
          field: 'year',
          position: 'Positions 9–12',
          start: 8,
          end: 12,
          found: yearStr,
          expected: 'a year up to ' + currentYear,
          message: 'Positions 9–12 (year): "' + yearStr + '" is in the future (current year is ' + currentYear + ').'
        });
      }
    }

    // Warning for 2026 codes used with a year before 2026
    if (stateInfo && stateInfo.introducedYear && parsedYear !== null && parsedYear < stateInfo.introducedYear) {
      result.warnings.push({
        field: 'state',
        position: 'Positions 7–8',
        start: 6,
        end: 8,
        message: 'State code "' + stateCode + '" (' + stateInfo.name + ') was reported from ' + stateInfo.introducedYear + ', but the year is ' + parsedYear + '. Please verify.'
      });
    }

    // Positions 13-15: company type code
    var typeCode = s.slice(12, 15);
    var typeLabel = Object.prototype.hasOwnProperty.call(COMPANY_TYPES, typeCode)
      ? COMPANY_TYPES[typeCode]
      : null;
    if (typeLabel) {
      result.companyTypeCode = typeCode;
      result.companyTypeLabel = typeLabel;
      if (listingChar === 'L' && (typeCode === 'PTC' || typeCode === 'OPC')) {
        result.warnings.push({
          field: 'companyType',
          position: 'Positions 13–15',
          start: 12,
          end: 15,
          message: 'Listed (L) with company type ' + typeCode + ' (' + typeLabel + ') is unusual. Please verify it.'
        });
      }
    } else {
      result.companyTypeCode = typeCode;
      result.errors.push({
        field: 'companyType',
        position: 'Positions 13–15',
        start: 12,
        end: 15,
        found: typeCode,
        expected: 'a valid company type code',
        message: 'Positions 13–15 (company type): unknown company type "' + typeCode + '".'
      });
    }

    // Positions 16-21: 6-digit serial number
    var serial = s.slice(15, 21);
    if (/^\d{6}$/.test(serial)) {
      result.serial = serial;
      if (serial === '000000') {
        result.warnings.push({
          field: 'serial',
          position: 'Positions 16–21',
          start: 15,
          end: 21,
          message: 'Positions 16–21 (serial number): all 6 digits are zero (000000). Please verify it.'
        });
      }
    } else {
      result.errors.push({
        field: 'serial',
        position: 'Positions 16–21',
        start: 15,
        end: 21,
        found: serial,
        expected: '6 digits',
        message: 'Positions 16–21 (serial number): found "' + serial + '", expected 6 digits.'
      });
    }

    return setStatus(result);
  }

  function parseLine(raw, lineNumber, options) {
    var opts = options || {};
    var currentYear = (typeof opts.currentYear === 'number')
      ? opts.currentYear
      : new Date().getFullYear();

    var cleaned = cleanInput(raw);
    var result = makeResult(lineNumber, raw, cleaned);

    if (!cleaned) {
      result.errors.push({
        field: 'input',
        position: 'Line ' + lineNumber,
        start: null,
        end: null,
        found: '',
        expected: 'a 21-character CIN or an LLPIN (AAA-1234)',
        message: 'Line is blank.'
      });
      return setStatus(result);
    }

    if (LLPIN_RE.test(cleaned)) {
      result.kind = 'LLPIN';
      result.typeLabel = 'LLP';
      result.listing = NOT_LLPIN;
      result.stateName = NOT_LLPIN;
      result.year = NOT_LLPIN;
      result.companyTypeLabel = NOT_LLPIN;
      return setStatus(result);
    }

    if (LLPIN_NO_HYPHEN_RE.test(cleaned)) {
      var suggested = cleaned.slice(0, 3) + '-' + cleaned.slice(3);
      result.kind = 'LLPIN';
      result.typeLabel = 'LLP';
      result.suggestion = suggested;
      result.errors.push({
        field: 'llpin',
        position: 'Positions 4–7',
        start: 3,
        end: 7,
        found: cleaned,
        expected: suggested + ' (3 letters, a hyphen, 4 digits)',
        message: 'Missing hyphen in LLPIN. Did you mean ' + suggested + '?'
      });
      return setStatus(result);
    }

    if (FOREIGN_RE.test(cleaned)) {
      result.kind = 'FOREIGN';
      result.typeLabel = 'Foreign company';
      result.errors.push({
        field: 'format',
        position: 'Whole line',
        start: null,
        end: null,
        found: cleaned,
        expected: 'a 21-character CIN or an LLPIN (AAA-1234)',
        message: 'This looks like a foreign company registration number. This checker does not cover foreign company registration numbers.'
      });
      return setStatus(result);
    }

    if (cleaned.length === 21) {
      return parseCIN(result, currentYear);
    }

    if (CIN_LIKE_RE.test(cleaned)) {
      result.kind = 'UNKNOWN';
      result.errors.push({
        field: 'length',
        position: 'Whole line',
        start: null,
        end: null,
        found: cleaned.length + ' characters',
        expected: '21 characters for a CIN or 8 characters (AAA-1234) for an LLPIN',
        message: 'Only ' + cleaned.length + ' characters — a CIN must be exactly 21 characters (and an LLPIN is 3 letters, a hyphen, and 4 digits).'
      });
      return setStatus(result);
    }

    result.kind = 'UNKNOWN';
    result.errors.push({
      field: 'format',
      position: 'Whole line',
      start: null,
      end: null,
      found: cleaned,
      expected: 'a 21-character CIN or an LLPIN (AAA-1234)',
      message: 'Length is ' + cleaned.length + ' characters. Unrecognised format — expected a 21-character CIN or an LLPIN (AAA-1234).'
    });
    return setStatus(result);
  }

  function parseBatch(text, options) {
    var input = (text === null || text === undefined) ? '' : String(text);
    var lines = input.split(/\r?\n/);
    var items = [];
    var seen = new Map();
    var blankLines = 0;

    var counts = {
      total: 0,
      valid: 0,
      invalid: 0,
      warnings: 0,
      duplicates: 0
    };

    for (var i = 0; i < lines.length; i++) {
      var rawLine = lines[i];
      var lineNumber = i + 1;
      if (!cleanInput(rawLine)) {
        blankLines += 1;
        continue;
      }

      var item = parseLine(rawLine, lineNumber, options);
      if (seen.has(item.cleaned)) {
        item.isDuplicate = true;
        item.duplicateOfLine = seen.get(item.cleaned);
        counts.duplicates += 1;
      } else {
        seen.set(item.cleaned, lineNumber);
      }

      counts.total += 1;
      if (item.errors.length === 0) {
        counts.valid += 1;
      } else {
        counts.invalid += 1;
      }
      if (item.warnings.length > 0) {
        counts.warnings += 1;
      }

      items.push(item);
    }

    return {
      items: items,
      counts: counts,
      totalLines: lines.length,
      blankLines: blankLines
    };
  }

  var exportsObj = {
    cleanInput: cleanInput,
    parseLine: parseLine,
    parseBatch: parseBatch
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = exportsObj;
  } else {
    root.CIN_PARSER = exportsObj;
  }
})(typeof window !== 'undefined' ? window : globalThis);
