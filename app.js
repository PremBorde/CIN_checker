(function () {
  'use strict';

  var PAGE_SIZE = 100;
  var CHUNK_THRESHOLD = 400;
  var CHUNK_SIZE = 250;

  var SAMPLES = {
    valid: [
      'L17110MH1973PLC019786',
      'L85110KA1981PLC013115',
      'U72900MH2016PTC281055',
      'U62011UW2026PTC200001',
      'AAA-1234'
    ].join('\n'),
    codes2026: [
      'U62011UW2026PTC200001',
      'U62011DC2026PTC100001',
      'U62011MR2026PTC100002',
      'U62011ME2026PTC100003',
      'U62011WR2026PTC100004',
      'U62011UW2024PTC200001'
    ].join('\n'),
    edge: [
      '  l17110mh1973plc019786,  ',
      'L17110XX1973PLC019786',
      'L17110MH2091PLC019786',
      'L17110MH1973ABC019786',
      'L17110MH1973PLC01978',
      'L17110MH2020PTC019786',
      'U17110MH2020PLC000000',
      'AAA1234',
      'F01234',
      'L17110MH1973PLC019786'
    ].join('\n'),
    llpin: [
      'AAA-1234',
      'AAZ-9876',
      '  abc-0042, ',
      'AAA1234',
      'AA-1234',
      'AAA-1234'
    ].join('\n')
  };

  var EXAMPLE_LIST = [
    'L17110MH1973PLC019786',
    'L85110KA1981PLC013115',
    'U72900MH2016PTC281055',
    'U62011UW2026PTC200001',
    'AAA-1234',
    '  l17110mh1973plc019786,  ',
    'L17110XX1973PLC019786',
    'L17110MH2091PLC019786',
    'L17110MH1973ABC019786',
    'L17110MH1973PLC01978',
    'AAA1234',
    'F01234'
  ].join('\n');

  var parser = window.CIN_PARSER;

  // DOM references
  var guideBtn = document.getElementById('guide-btn');
  var guideDialog = document.getElementById('guide-dialog');
  var guideClose = document.getElementById('guide-close');

  var inputEl = document.getElementById('cin-input');
  var linesGutter = document.getElementById('lines-gutter');
  var lineCountEl = document.getElementById('line-count');
  var exampleBtn = document.getElementById('example-btn');
  var emptyExampleBtn = document.getElementById('empty-example-btn');
  var clearBtn = document.getElementById('clear-btn');
  var pasteBtn = document.getElementById('paste-btn');
  var checkBtn = document.getElementById('check-btn');
  var sampleLinks = Array.prototype.slice.call(document.querySelectorAll('.sample-link'));
  var noticeEl = document.getElementById('notice');
  var staleNotice = document.getElementById('stale-notice');
  var recheckBtn = document.getElementById('recheck-btn');

  var progressSection = document.getElementById('progress-section');
  var progressLabel = document.getElementById('progress-label');
  var progressFill = document.getElementById('progress-fill');
  var progressTrack = document.getElementById('progress-bar-track');
  var cancelBtn = document.getElementById('cancel-btn');

  var filterTabs = document.getElementById('filter-tabs');
  var tabButtons = Array.prototype.slice.call(document.querySelectorAll('.tab-btn'));
  var countTotalEl = document.getElementById('count-total');
  var countValidEl = document.getElementById('count-valid');
  var countInvalidEl = document.getElementById('count-invalid');
  var countWarningsEl = document.getElementById('count-warnings');
  var countDuplicatesEl = document.getElementById('count-duplicates');

  var headActions = document.getElementById('head-actions');
  var copySummaryBtn = document.getElementById('copy-summary-btn');
  var exportBtn = document.getElementById('export-btn');

  var allWrongBanner = document.getElementById('all-wrong-banner');
  var emptyStateEl = document.getElementById('empty-state');
  var resultsTable = document.getElementById('results-table');
  var resultsTbody = document.getElementById('results-tbody');
  var filterEmptyEl = document.getElementById('filter-empty');

  var pagerEl = document.getElementById('pager');
  var prevBtn = document.getElementById('prev-btn');
  var nextBtn = document.getElementById('next-btn');
  var pageInfoEl = document.getElementById('page-info');

  // Application state
  var state = {
    lastCheckedText: null,
    results: null,
    activeFilter: 'total',
    page: 1,
    runToken: 0,
    isProcessing: false,
    expandedLines: new Set()
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) {
      node.className = className;
    }
    if (text !== undefined && text !== null) {
      node.textContent = String(text);
    }
    return node;
  }

  function createStatusIcon(status) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', '14');
    svg.setAttribute('height', '14');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');

    var path = document.createElementNS(ns, 'path');
    path.setAttribute('fill', 'currentColor');

    if (status === 'valid') {
      path.setAttribute('d', 'M10 1.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5Zm3.53 6.53-4.25 4.25a.75.75 0 0 1-1.06 0l-2-2a.75.75 0 1 1 1.06-1.06l1.47 1.47 3.72-3.72a.75.75 0 1 1 1.06 1.06Z');
    } else if (status === 'warning') {
      path.setAttribute('d', 'M8.57 3.22 1.82 15.1A1.65 1.65 0 0 0 3.25 17.5h13.5a1.65 1.65 0 0 0 1.43-2.4L11.43 3.22a1.65 1.65 0 0 0-2.86 0ZM10 7.25a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0V8a.75.75 0 0 1 .75-.75Zm0 7.25a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z');
    } else {
      path.setAttribute('d', 'M10 1.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5ZM7.28 6.22a.75.75 0 0 1 1.06 0L10 7.88l1.66-1.66a.75.75 0 1 1 1.06 1.06L11.06 8.94l1.66 1.66a.75.75 0 1 1-1.06 1.06L10 10l-1.66 1.66a.75.75 0 1 1-1.06-1.06l1.66-1.66-1.66-1.66a.75.75 0 0 1 0-1.06Z');
    }

    svg.appendChild(path);
    return svg;
  }

  function showNotice(message) {
    noticeEl.textContent = message || '';
  }

  function updateGutterAndCount() {
    var value = inputEl.value;
    var count = value ? value.split(/\r?\n/).length : 1;
    var nonEmpty = value ? count : 0;
    lineCountEl.textContent = nonEmpty === 0
      ? ''
      : nonEmpty.toLocaleString() + (nonEmpty === 1 ? ' line' : ' lines');

    var cap = Math.min(count, 2000);
    var nums = [];
    for (var i = 1; i <= cap; i += 1) {
      nums.push(i);
    }
    if (count > cap) {
      nums.push('…');
    }
    linesGutter.textContent = nums.join('\n');
    linesGutter.scrollTop = inputEl.scrollTop;
  }

  function updateStaleNotice() {
    if (state.results && state.lastCheckedText !== null && inputEl.value !== state.lastCheckedText) {
      staleNotice.hidden = false;
    } else {
      staleNotice.hidden = true;
    }
  }

  function setProcessingUI(active) {
    state.isProcessing = active;
    checkBtn.disabled = active;
    exampleBtn.disabled = active;
    progressSection.hidden = !active;
  }

  function copyToClipboard(text, btn, defaultLabel) {
    function showCopied() {
      btn.classList.add('btn-copied');
      btn.textContent = 'Copied';
      setTimeout(function () {
        btn.classList.remove('btn-copied');
        btn.textContent = defaultLabel;
      }, 1600);
    }

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(showCopied, function () {
        fallbackCopy(text);
        showCopied();
      });
    } else {
      fallbackCopy(text);
      showCopied();
    }
  }

  function fallbackCopy(text) {
    var temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.left = '-9999px';
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand('copy');
    } catch (e) {
      // Ignore copy failure in restricted environments
    }
    document.body.removeChild(temp);
  }

  function formatIssueMessage(issue) {
    var message = issue && issue.message ? String(issue.message) : '';
    var position = issue && issue.position ? String(issue.position) : '';
    if (!position || position === 'Whole line') {
      return message;
    }
    if (message.toLowerCase().indexOf(position.toLowerCase()) === 0) {
      return message;
    }
    return position + ': ' + message;
  }

  function runCheck() {
    if (!parser) {
      return;
    }

    showNotice('');
    var text = inputEl.value;
    var trimmed = text.trim();

    state.runToken += 1;
    var myToken = state.runToken;
    setProcessingUI(false);

    if (!trimmed) {
      state.results = null;
      state.lastCheckedText = null;
      state.activeFilter = 'total';
      state.page = 1;
      state.expandedLines.clear();
      staleNotice.hidden = true;
      render();
      return;
    }

    var lines = text.split(/\r?\n/);
    if (lines.length < CHUNK_THRESHOLD) {
      var batch = parser.parseBatch(text);
      finishCheck(text, batch, myToken);
      return;
    }

    setProcessingUI(true);
    staleNotice.hidden = true;
    updateProgress(0, lines.length);

    var items = [];
    var seen = new Map();
    var counts = {
      total: 0,
      valid: 0,
      invalid: 0,
      warnings: 0,
      duplicates: 0
    };
    var blankLines = 0;
    var index = 0;
    var currentYear = new Date().getFullYear();

    function processChunk() {
      if (state.runToken !== myToken) {
        return;
      }

      var end = Math.min(index + CHUNK_SIZE, lines.length);
      for (; index < end; index += 1) {
        var raw = lines[index];
        var cleaned = parser.cleanInput(raw);
        if (!cleaned) {
          blankLines += 1;
          continue;
        }

        var item = parser.parseLine(raw, index + 1, { currentYear: currentYear });
        if (seen.has(item.cleaned)) {
          item.isDuplicate = true;
          item.duplicateOfLine = seen.get(item.cleaned);
          counts.duplicates += 1;
        } else {
          seen.set(item.cleaned, item.line);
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

      updateProgress(index, lines.length);

      if (index < lines.length) {
        setTimeout(processChunk, 0);
      } else {
        finishCheck(text, {
          items: items,
          counts: counts,
          totalLines: lines.length,
          blankLines: blankLines
        }, myToken);
      }
    }

    setTimeout(processChunk, 0);
  }

  function updateProgress(done, total) {
    var pct = total > 0 ? Math.round((done / total) * 100) : 0;
    progressFill.style.width = pct + '%';
    progressTrack.setAttribute('aria-valuenow', String(pct));
    progressLabel.textContent = 'Checking ' + done.toLocaleString() + ' of ' + total.toLocaleString() + ' lines (' + pct + '%)';
  }

  function finishCheck(text, batch, token) {
    if (state.runToken !== token) {
      return;
    }
    setProcessingUI(false);
    state.results = batch;
    state.lastCheckedText = text;
    state.activeFilter = 'total';
    state.page = 1;
    state.expandedLines.clear();
    staleNotice.hidden = true;
    render();
  }

  function getFilteredItems() {
    if (!state.results) {
      return [];
    }
    var items = state.results.items;
    switch (state.activeFilter) {
      case 'valid':
        return items.filter(function (item) { return item.errors.length === 0; });
      case 'invalid':
        return items.filter(function (item) { return item.errors.length > 0; });
      case 'warnings':
        return items.filter(function (item) { return item.warnings.length > 0; });
      case 'duplicates':
        return items.filter(function (item) { return item.isDuplicate; });
      default:
        return items;
    }
  }

  function canInspectCin(item) {
    return item && item.kind === 'CIN' && typeof item.cleaned === 'string' && item.cleaned.length === 21;
  }

  function getSegmentIssueState(item, start, end) {
    var i;
    if (item.errors) {
      for (i = 0; i < item.errors.length; i += 1) {
        var err = item.errors[i];
        if (typeof err.start === 'number' && typeof err.end === 'number' && err.start < end && err.end > start) {
          return 'error';
        }
      }
    }
    if (item.warnings) {
      for (i = 0; i < item.warnings.length; i += 1) {
        var w = item.warnings[i];
        if (typeof w.start === 'number' && typeof w.end === 'number' && w.start < end && w.end > start) {
          return 'warning';
        }
      }
    }
    return 'ok';
  }

  function appendHighlightedText(parent, item) {
    var text = item.cleaned || '';
    if (!text.length) {
      parent.textContent = '—';
      return;
    }

    var marks = new Array(text.length);
    var i;

    if (item.warnings && item.warnings.length > 0) {
      item.warnings.forEach(function (w) {
        if (typeof w.start === 'number' && typeof w.end === 'number' && w.end > w.start) {
          var s = Math.max(0, w.start);
          var e = Math.min(text.length, w.end);
          for (i = s; i < e; i += 1) {
            marks[i] = 'warning';
          }
        }
      });
    }

    if (item.errors && item.errors.length > 0) {
      item.errors.forEach(function (err) {
        if (typeof err.start === 'number' && typeof err.end === 'number' && err.end > err.start) {
          var s = Math.max(0, err.start);
          var e = Math.min(text.length, err.end);
          for (i = s; i < e; i += 1) {
            marks[i] = 'error';
          }
        }
      });
    }

    var runStart = 0;
    var runType = marks[0] || null;
    for (i = 1; i <= text.length; i += 1) {
      var nextType = i < text.length ? (marks[i] || null) : undefined;
      if (nextType !== runType) {
        var segment = text.slice(runStart, i);
        if (runType === 'error') {
          parent.appendChild(el('mark', 'hl-error', segment));
        } else if (runType === 'warning') {
          parent.appendChild(el('mark', 'hl-warning', segment));
        } else {
          parent.appendChild(document.createTextNode(segment));
        }
        runStart = i;
        runType = nextType;
      }
    }
  }

  function renderDetailBox(item) {
    var box = el('div', 'detail-box');

    var top = el('div', 'detail-top');
    var metaText = 'Line ' + item.line;
    if (item.isDuplicate && item.duplicateOfLine) {
      metaText += ' · Duplicate of line ' + item.duplicateOfLine;
    }
    if (item.raw && item.raw.trim() !== item.cleaned) {
      metaText += ' · Raw: ' + item.raw.trim();
    }
    top.appendChild(el('span', 'detail-meta', metaText));

    if (item.cleaned) {
      var copyBtn = el('button', 'detail-copy-btn', 'Copy');
      copyBtn.type = 'button';
      copyBtn.setAttribute('aria-label', 'Copy ' + item.cleaned);
      copyBtn.addEventListener('click', function () {
        copyToClipboard(item.cleaned, copyBtn, 'Copy');
      });
      top.appendChild(copyBtn);
    }

    box.appendChild(top);

    if ((item.errors && item.errors.length > 0) || (item.warnings && item.warnings.length > 0)) {
      var list = el('ul', 'issues-list');
      if (item.errors) {
        item.errors.forEach(function (err) {
          list.appendChild(el('li', 'issue-error', formatIssueMessage(err)));
        });
      }
      if (item.warnings) {
        item.warnings.forEach(function (warn) {
          list.appendChild(el('li', 'issue-warning', formatIssueMessage(warn)));
        });
      }
      box.appendChild(list);
    }

    if (item.suggestion) {
      var sug = el('p', 'suggestion-line', 'Did you mean ');
      sug.appendChild(el('code', null, item.suggestion));
      sug.appendChild(document.createTextNode('?'));
      box.appendChild(sug);
    }

    if (canInspectCin(item)) {
      var grid = el('div', 'anatomy-grid');
      var c = item.cleaned;
      var parts = [
        { start: 0, end: 1, label: 'Pos 1 · Listing', val: item.listing || 'Invalid' },
        { start: 1, end: 6, label: 'Pos 2–6 · Industry', val: item.industryCode ? 'NIC code' : 'Invalid' },
        { start: 6, end: 8, label: 'Pos 7–8 · State', val: item.stateName || 'Unknown' },
        { start: 8, end: 12, label: 'Pos 9–12 · Year', val: item.year ? String(item.year) : 'Invalid' },
        { start: 12, end: 15, label: 'Pos 13–15 · Type', val: item.companyTypeLabel || 'Unknown' },
        { start: 15, end: 21, label: 'Pos 16–21 · Serial', val: item.serial === '000000' ? 'All zeros' : (item.serial ? 'Sequence no.' : 'Invalid') }
      ];

      parts.forEach(function (part) {
        var issueState = getSegmentIssueState(item, part.start, part.end);
        var cls = 'anatomy-item';
        if (issueState === 'error') {
          cls += ' is-error';
        } else if (issueState === 'warning') {
          cls += ' is-warning';
        }
        var tile = el('div', cls);
        tile.appendChild(el('span', 'anatomy-code', c.slice(part.start, part.end)));
        tile.appendChild(el('span', 'anatomy-label', part.label));
        tile.appendChild(el('span', 'anatomy-val', part.val));
        grid.appendChild(tile);
      });

      box.appendChild(grid);
    }

    return box;
  }

  function displayValue(val) {
    if (val === null || val === undefined || val === '') {
      return el('span', 'muted-na', '—');
    }
    var str = String(val);
    if (str === 'Not part of an LLPIN') {
      return el('span', 'muted-na', str);
    }
    return document.createTextNode(str);
  }

  function renderStateText(item) {
    if (item.stateName) {
      return document.createTextNode(item.stateCode ? item.stateName + ' (' + item.stateCode + ')' : item.stateName);
    }
    if (item.stateCode) {
      return document.createTextNode(item.stateCode);
    }
    return displayValue(null);
  }

  function renderCompanyTypeText(item) {
    if (item.companyTypeLabel) {
      if (item.companyTypeLabel === 'Not part of an LLPIN') {
        return displayValue(item.companyTypeLabel);
      }
      return document.createTextNode(item.companyTypeCode ? item.companyTypeLabel + ' (' + item.companyTypeCode + ')' : item.companyTypeLabel);
    }
    if (item.companyTypeCode) {
      return document.createTextNode(item.companyTypeCode);
    }
    return displayValue(null);
  }

  function renderTableRows(pageItems) {
    resultsTbody.replaceChildren();
    var frag = document.createDocumentFragment();

    pageItems.forEach(function (item) {
      var isExpanded = state.expandedLines.has(item.line);
      var tr = el('tr', 'row-main');

      // Identifier cell (clickable to expand details)
      var idTd = el('td', 'col-id');
      var idBtn = el('button', 'id-btn');
      idBtn.type = 'button';
      idBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
      idBtn.setAttribute('aria-label', 'Toggle details for line ' + item.line + ' ' + (item.cleaned || ''));
      var idSpan = el('span');
      appendHighlightedText(idSpan, item);
      idBtn.appendChild(idSpan);
      idBtn.addEventListener('click', function () {
        if (state.expandedLines.has(item.line)) {
          state.expandedLines.delete(item.line);
        } else {
          state.expandedLines.add(item.line);
        }
        render();
      });
      idTd.appendChild(idBtn);

      if (item.raw && item.raw.trim() !== item.cleaned) {
        idTd.appendChild(el('span', 'cleaned-note', 'Cleaned from: ' + item.raw.trim()));
      }

      if (!isExpanded && item.errors && item.errors.length > 0) {
        idTd.appendChild(el('span', 'id-error-preview', formatIssueMessage(item.errors[0])));
      } else if (!isExpanded && item.warnings && item.warnings.length > 0) {
        idTd.appendChild(el('span', 'id-warning-preview', formatIssueMessage(item.warnings[0])));
      }

      tr.appendChild(idTd);

      // Status cell
      var statusTd = el('td', 'col-status');
      var badgeWrap = el('div', 'badge-wrap');
      var badgeClass = 'badge';
      var badgeText = 'Valid';
      if (item.status === 'invalid') {
        badgeClass += ' bad';
        badgeText = 'Invalid';
      } else if (item.status === 'warning') {
        badgeClass += ' warn';
        badgeText = 'Warning';
      }
      var badge = el('span', badgeClass);
      badge.appendChild(createStatusIcon(item.status));
      badge.appendChild(el('span', null, badgeText));
      badgeWrap.appendChild(badge);
      if (item.isDuplicate) {
        badgeWrap.appendChild(el('span', 'dup-tag', 'Duplicate of line ' + item.duplicateOfLine));
      }
      statusTd.appendChild(badgeWrap);
      tr.appendChild(statusTd);

      // Entity
      var entityTd = el('td');
      entityTd.setAttribute('data-label', 'Entity');
      entityTd.appendChild(displayValue(item.typeLabel));
      tr.appendChild(entityTd);

      // Listing
      var listingTd = el('td');
      listingTd.setAttribute('data-label', 'Listing');
      listingTd.appendChild(displayValue(item.listing));
      tr.appendChild(listingTd);

      // State
      var stateTd = el('td');
      stateTd.setAttribute('data-label', 'State');
      stateTd.appendChild(renderStateText(item));
      tr.appendChild(stateTd);

      // Year
      var yearTd = el('td');
      yearTd.setAttribute('data-label', 'Year');
      yearTd.appendChild(displayValue(item.year));
      tr.appendChild(yearTd);

      // Company type
      var typeTd = el('td', 'col-company-type');
      typeTd.setAttribute('data-label', 'Company type');
      typeTd.appendChild(renderCompanyTypeText(item));
      tr.appendChild(typeTd);

      frag.appendChild(tr);

      if (isExpanded) {
        var dtr = el('tr', 'row-detail');
        var dtd = el('td');
        dtd.setAttribute('colspan', '7');
        dtd.appendChild(renderDetailBox(item));
        dtr.appendChild(dtd);
        frag.appendChild(dtr);
      }
    });

    resultsTbody.appendChild(frag);
  }

  function render() {
    if (!state.results) {
      filterTabs.hidden = true;
      headActions.hidden = true;
      allWrongBanner.hidden = true;
      resultsTable.hidden = true;
      filterEmptyEl.hidden = true;
      pagerEl.hidden = true;
      emptyStateEl.hidden = false;
      return;
    }

    var counts = state.results.counts;
    countTotalEl.textContent = counts.total.toLocaleString();
    countValidEl.textContent = counts.valid.toLocaleString();
    countInvalidEl.textContent = counts.invalid.toLocaleString();
    countWarningsEl.textContent = counts.warnings.toLocaleString();
    countDuplicatesEl.textContent = counts.duplicates.toLocaleString();

    tabButtons.forEach(function (btn) {
      var active = btn.getAttribute('data-filter') === state.activeFilter;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    filterTabs.hidden = false;
    headActions.hidden = false;
    emptyStateEl.hidden = true;

    if (counts.total === 0) {
      resultsTable.hidden = true;
      allWrongBanner.hidden = true;
      filterEmptyEl.hidden = true;
      pagerEl.hidden = true;
      emptyStateEl.hidden = false;
      return;
    }

    allWrongBanner.hidden = !(counts.total > 0 && counts.invalid === counts.total);

    var filtered = getFilteredItems();
    var totalFiltered = filtered.length;
    var totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    if (state.page > totalPages) {
      state.page = totalPages;
    }
    if (state.page < 1) {
      state.page = 1;
    }

    if (totalFiltered === 0) {
      resultsTable.hidden = true;
      filterEmptyEl.hidden = false;
      pagerEl.hidden = true;
      exportBtn.disabled = true;
      return;
    }

    exportBtn.disabled = false;
    filterEmptyEl.hidden = true;
    resultsTable.hidden = false;

    var startIdx = (state.page - 1) * PAGE_SIZE;
    var endIdx = Math.min(startIdx + PAGE_SIZE, totalFiltered);
    renderTableRows(filtered.slice(startIdx, endIdx));

    if (totalPages > 1) {
      pagerEl.hidden = false;
      pageInfoEl.textContent =
        'Page ' + state.page.toLocaleString() + ' of ' + totalPages.toLocaleString() +
        ' (' + (startIdx + 1).toLocaleString() + '–' + endIdx.toLocaleString() +
        ' of ' + totalFiltered.toLocaleString() + ')';
      prevBtn.disabled = state.page <= 1;
      nextBtn.disabled = state.page >= totalPages;
    } else {
      pagerEl.hidden = true;
    }
  }

  function csvEscape(value) {
    var str = value === null || value === undefined ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function exportCsv() {
    var items = getFilteredItems();
    if (!items.length) {
      return;
    }

    var headers = [
      'Line',
      'Cleaned Number',
      'Raw Input',
      'Status',
      'Entity',
      'Listing',
      'Industry Code',
      'State Code',
      'State Name',
      'Year',
      'Company Type Code',
      'Company Type',
      'Serial',
      'Duplicate Of Line',
      'Errors',
      'Warnings',
      'Suggestion'
    ];

    var rows = [headers.map(csvEscape).join(',')];

    items.forEach(function (item) {
      var errText = (item.errors || []).map(formatIssueMessage).join(' | ');
      var warnText = (item.warnings || []).map(formatIssueMessage).join(' | ');

      rows.push([
        item.line,
        item.cleaned,
        item.raw,
        item.status,
        item.typeLabel,
        item.listing,
        item.industryCode,
        item.stateCode,
        item.stateName,
        item.year,
        item.companyTypeCode,
        item.companyTypeLabel,
        item.serial,
        item.isDuplicate ? item.duplicateOfLine : '',
        errText,
        warnText,
        item.suggestion || ''
      ].map(csvEscape).join(','));
    });

    var blob = new Blob([rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'cin-llpin-results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function copySummary() {
    if (!state.results) {
      return;
    }
    var c = state.results.counts;
    var lines = [
      'CIN & LLPIN Checker Summary',
      'Total checked: ' + c.total,
      'Valid (no errors): ' + c.valid,
      'Invalid: ' + c.invalid,
      'With warnings: ' + c.warnings,
      'Duplicates: ' + c.duplicates
    ];
    if (state.results.blankLines > 0) {
      lines.push('Blank lines skipped: ' + state.results.blankLines);
    }
    copyToClipboard(lines.join('\n'), copySummaryBtn, 'Copy summary');
  }

  function loadTextAndCheck(sampleText) {
    inputEl.value = sampleText;
    updateGutterAndCount();
    runCheck();
  }

  function clearAll() {
    state.runToken += 1;
    setProcessingUI(false);
    inputEl.value = '';
    state.results = null;
    state.lastCheckedText = null;
    state.activeFilter = 'total';
    state.page = 1;
    state.expandedLines.clear();
    staleNotice.hidden = true;
    showNotice('');
    updateGutterAndCount();
    render();
    inputEl.focus();
  }

  function handlePaste() {
    if (navigator.clipboard && typeof navigator.clipboard.readText === 'function') {
      navigator.clipboard.readText().then(function (clipText) {
        if (clipText) {
          inputEl.value = inputEl.value ? inputEl.value + '\n' + clipText : clipText;
          updateGutterAndCount();
          updateStaleNotice();
          showNotice('Pasted from clipboard.');
        } else {
          showNotice('Clipboard is empty.');
        }
      }, function () {
        inputEl.focus();
        showNotice('Press Ctrl+V (or Cmd+V) to paste into the box.');
      });
    } else {
      inputEl.focus();
      showNotice('Press Ctrl+V (or Cmd+V) to paste into the box.');
    }
  }

  // Event listeners
  guideBtn.addEventListener('click', function () {
    if (typeof guideDialog.showModal === 'function') {
      guideDialog.showModal();
    } else {
      guideDialog.setAttribute('open', '');
    }
  });

  guideClose.addEventListener('click', function () {
    if (typeof guideDialog.close === 'function') {
      guideDialog.close();
    } else {
      guideDialog.removeAttribute('open');
    }
  });

  guideDialog.addEventListener('click', function (event) {
    if (event.target === guideDialog && typeof guideDialog.close === 'function') {
      guideDialog.close();
    }
  });

  inputEl.addEventListener('input', function () {
    updateGutterAndCount();
    updateStaleNotice();
  });

  inputEl.addEventListener('scroll', function () {
    linesGutter.scrollTop = inputEl.scrollTop;
  });

  inputEl.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runCheck();
    }
  });

  pasteBtn.addEventListener('click', handlePaste);
  checkBtn.addEventListener('click', runCheck);
  recheckBtn.addEventListener('click', runCheck);
  exampleBtn.addEventListener('click', function () { loadTextAndCheck(EXAMPLE_LIST); });
  emptyExampleBtn.addEventListener('click', function () { loadTextAndCheck(EXAMPLE_LIST); });
  clearBtn.addEventListener('click', clearAll);

  sampleLinks.forEach(function (link) {
    link.addEventListener('click', function () {
      var key = link.getAttribute('data-sample');
      if (SAMPLES[key]) {
        loadTextAndCheck(SAMPLES[key]);
      }
    });
  });

  cancelBtn.addEventListener('click', function () {
    state.runToken += 1;
    setProcessingUI(false);
  });

  tabButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.activeFilter = btn.getAttribute('data-filter') || 'total';
      state.page = 1;
      render();
    });
  });

  prevBtn.addEventListener('click', function () {
    if (state.page > 1) {
      state.page -= 1;
      render();
      resultsTable.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  nextBtn.addEventListener('click', function () {
    state.page += 1;
    render();
    resultsTable.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  copySummaryBtn.addEventListener('click', copySummary);
  exportBtn.addEventListener('click', exportCsv);

  // Initial render
  updateGutterAndCount();
  render();
})();
