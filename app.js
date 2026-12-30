(function () {
  'use strict';

  var PAGE_SIZE = 100;
  var CHUNK_THRESHOLD = 400;
  var CHUNK_SIZE = 250;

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
  var inputEl = document.getElementById('cin-input');
  var lineCountEl = document.getElementById('line-count');
  var checkBtn = document.getElementById('check-btn');
  var exampleBtn = document.getElementById('example-btn');
  var emptyExampleBtn = document.getElementById('empty-example-btn');
  var clearBtn = document.getElementById('clear-btn');
  var recheckBtn = document.getElementById('recheck-btn');
  var staleNotice = document.getElementById('stale-notice');

  var progressSection = document.getElementById('progress-section');
  var progressLabel = document.getElementById('progress-label');
  var progressFill = document.getElementById('progress-fill');
  var progressTrack = document.getElementById('progress-bar-track');
  var cancelBtn = document.getElementById('cancel-btn');

  var summarySection = document.getElementById('summary-section');
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var countTotalEl = document.getElementById('count-total');
  var countValidEl = document.getElementById('count-valid');
  var countInvalidEl = document.getElementById('count-invalid');
  var countWarningsEl = document.getElementById('count-warnings');
  var countDuplicatesEl = document.getElementById('count-duplicates');

  var emptyStateEl = document.getElementById('empty-state');
  var allWrongBanner = document.getElementById('all-wrong-banner');
  var resultsContent = document.getElementById('results-content');
  var resultsMeta = document.getElementById('results-meta');
  var downloadCsvBtn = document.getElementById('download-csv-btn');
  var filterEmptyState = document.getElementById('filter-empty-state');
  var tableWrap = document.getElementById('table-wrap');
  var resultsTbody = document.getElementById('results-tbody');
  var resultsCards = document.getElementById('results-cards');

  var paginationEl = document.getElementById('pagination');
  var prevPageBtn = document.getElementById('prev-page-btn');
  var nextPageBtn = document.getElementById('next-page-btn');
  var pageInfoEl = document.getElementById('page-info');

  // Application state
  var state = {
    lastCheckedText: null,
    results: null,
    activeFilter: 'total',
    page: 1,
    runToken: 0,
    isProcessing: false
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

  function createSvgIcon(status) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 20 20');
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

  function updateLineCount() {
    var value = inputEl.value;
    if (!value || value.length === 0) {
      lineCountEl.textContent = '0 lines';
      return;
    }
    var lines = value.split(/\r?\n/);
    var count = lines.length;
    lineCountEl.textContent = count.toLocaleString() + (count === 1 ? ' line' : ' lines');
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
    if (active) {
      progressSection.hidden = false;
    } else {
      progressSection.hidden = true;
    }
  }

  function runCheck() {
    if (!parser) {
      return;
    }

    var text = inputEl.value;
    var trimmed = text.trim();

    // Cancel any running chunked job
    state.runToken += 1;
    var myToken = state.runToken;
    setProcessingUI(false);

    if (!trimmed) {
      state.results = null;
      state.lastCheckedText = null;
      state.activeFilter = 'total';
      state.page = 1;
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

    // Chunked non-blocking processing for large inputs (5,000+ lines)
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

  function renderHighlightedNumber(item) {
    var wrapper = el('div', 'number-cell');
    var code = el('span', 'number-value');
    var text = item.cleaned || '';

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

    if (text.length === 0) {
      code.textContent = '—';
    } else {
      var runStart = 0;
      var runType = marks[0] || null;
      for (i = 1; i <= text.length; i += 1) {
        var nextType = i < text.length ? (marks[i] || null) : undefined;
        if (nextType !== runType) {
          var segment = text.slice(runStart, i);
          if (runType === 'error') {
            code.appendChild(el('mark', 'hl-error', segment));
          } else if (runType === 'warning') {
            code.appendChild(el('mark', 'hl-warning', segment));
          } else {
            code.appendChild(document.createTextNode(segment));
          }
          runStart = i;
          runType = nextType;
        }
      }
    }

    wrapper.appendChild(code);

    if (item.raw && item.raw.trim() !== item.cleaned) {
      wrapper.appendChild(el('span', 'cleaned-from', 'Cleaned from: ' + item.raw.trim()));
    }

    return wrapper;
  }

  function renderStatusBadges(item) {
    var group = el('div', 'badge-group');
    var label;
    var badgeClass;

    if (item.status === 'valid') {
      label = 'Valid';
      badgeClass = 'status-badge status-valid';
    } else if (item.status === 'warning') {
      label = 'Warning';
      badgeClass = 'status-badge status-warning';
    } else {
      label = 'Invalid';
      badgeClass = 'status-badge status-invalid';
    }

    var badge = el('span', badgeClass);
    badge.appendChild(createSvgIcon(item.status));
    badge.appendChild(el('span', null, label));
    group.appendChild(badge);

    if (item.isDuplicate) {
      group.appendChild(el('span', 'dup-badge', 'Duplicate'));
    }

    return group;
  }

  function hasDetails(item) {
    return (
      (item.errors && item.errors.length > 0) ||
      (item.warnings && item.warnings.length > 0) ||
      Boolean(item.suggestion) ||
      item.isDuplicate
    );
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

  function renderDetailsBlock(item) {
    var container = el('div', 'details-block');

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

      container.appendChild(list);
    }

    if (item.suggestion) {
      var p = el('p', 'suggestion-line', 'Did you mean ');
      p.appendChild(el('span', 'suggestion-code', item.suggestion));
      p.appendChild(document.createTextNode('?'));
      container.appendChild(p);
    }

    if (item.isDuplicate && item.duplicateOfLine) {
      container.appendChild(
        el('p', 'duplicate-note', 'Duplicate of line ' + item.duplicateOfLine + '.')
      );
    }

    return container;
  }

  function displayValue(val) {
    if (val === null || val === undefined || val === '') {
      return el('span', 'muted-na', '—');
    }
    var text = String(val);
    if (text === 'Not part of an LLPIN') {
      return el('span', 'muted-na', text);
    }
    return document.createTextNode(text);
  }

  function renderStateCell(item) {
    if (item.stateName) {
      var label = item.stateCode ? item.stateName + ' (' + item.stateCode + ')' : item.stateName;
      return document.createTextNode(label);
    }
    if (item.stateCode) {
      return document.createTextNode(item.stateCode);
    }
    return displayValue(null);
  }

  function renderCompanyTypeCell(item) {
    if (item.companyTypeLabel) {
      if (item.companyTypeLabel === 'Not part of an LLPIN') {
        return displayValue(item.companyTypeLabel);
      }
      var label = item.companyTypeCode
        ? item.companyTypeLabel + ' (' + item.companyTypeCode + ')'
        : item.companyTypeLabel;
      return document.createTextNode(label);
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
      var showDetails = hasDetails(item);
      var rowClass = 'row-main';
      if (item.status === 'invalid') {
        rowClass += ' row-invalid';
      } else if (item.status === 'warning') {
        rowClass += ' row-warning';
      }
      if (showDetails) {
        rowClass += ' has-details';
      }

      var tr = el('tr', rowClass);

      tr.appendChild(el('td', 'col-line', item.line));

      var numTd = el('td', 'col-number');
      numTd.appendChild(renderHighlightedNumber(item));
      tr.appendChild(numTd);

      var statusTd = el('td', 'col-status');
      statusTd.appendChild(renderStatusBadges(item));
      tr.appendChild(statusTd);

      var typeTd = el('td', 'col-type');
      typeTd.appendChild(displayValue(item.typeLabel));
      tr.appendChild(typeTd);

      var listingTd = el('td', 'col-listing');
      listingTd.appendChild(displayValue(item.listing));
      tr.appendChild(listingTd);

      var stateTd = el('td', 'col-state');
      stateTd.appendChild(renderStateCell(item));
      tr.appendChild(stateTd);

      var yearTd = el('td', 'col-year');
      yearTd.appendChild(displayValue(item.year));
      tr.appendChild(yearTd);

      var companyTypeTd = el('td', 'col-company-type');
      companyTypeTd.appendChild(renderCompanyTypeCell(item));
      tr.appendChild(companyTypeTd);

      frag.appendChild(tr);

      if (showDetails) {
        var detailRowClass = 'row-details';
        if (item.status === 'invalid') {
          detailRowClass += ' row-invalid';
        } else if (item.status === 'warning') {
          detailRowClass += ' row-warning';
        }
        var dtr = el('tr', detailRowClass);
        var dtd = el('td');
        dtd.setAttribute('colspan', '8');
        dtd.appendChild(renderDetailsBlock(item));
        dtr.appendChild(dtd);
        frag.appendChild(dtr);
      }
    });

    resultsTbody.appendChild(frag);
  }

  function appendCardField(dl, label, contentNode, spanTwo) {
    var wrap = el('div', spanTwo ? 'result-card-field span-2' : 'result-card-field');
    wrap.appendChild(el('dt', null, label));
    var dd = el('dd');
    dd.appendChild(contentNode);
    wrap.appendChild(dd);
    dl.appendChild(wrap);
  }

  function renderMobileCards(pageItems) {
    resultsCards.replaceChildren();
    var frag = document.createDocumentFragment();

    pageItems.forEach(function (item) {
      var cardClass = 'result-card';
      if (item.status === 'invalid') {
        cardClass += ' row-invalid';
      } else if (item.status === 'warning') {
        cardClass += ' row-warning';
      }

      var card = el('article', cardClass);

      var top = el('div', 'result-card-top');
      top.appendChild(el('span', 'result-card-line', 'Line ' + item.line));
      top.appendChild(renderStatusBadges(item));
      card.appendChild(top);

      var numWrap = el('div', 'result-card-number');
      numWrap.appendChild(renderHighlightedNumber(item));
      card.appendChild(numWrap);

      var dl = el('dl', 'result-card-grid');
      appendCardField(dl, 'Type', displayValue(item.typeLabel), false);
      appendCardField(dl, 'Listing', displayValue(item.listing), false);
      appendCardField(dl, 'State', renderStateCell(item), false);
      appendCardField(dl, 'Year', displayValue(item.year), false);
      appendCardField(dl, 'Company type', renderCompanyTypeCell(item), true);
      card.appendChild(dl);

      if (hasDetails(item)) {
        var detailsWrap = el('div', 'result-card-details');
        detailsWrap.appendChild(renderDetailsBlock(item));
        card.appendChild(detailsWrap);
      }

      frag.appendChild(card);
    });

    resultsCards.appendChild(frag);
  }

  function render() {
    if (!state.results) {
      summarySection.hidden = true;
      allWrongBanner.hidden = true;
      resultsContent.hidden = true;
      emptyStateEl.hidden = false;
      return;
    }

    var counts = state.results.counts;
    countTotalEl.textContent = counts.total.toLocaleString();
    countValidEl.textContent = counts.valid.toLocaleString();
    countInvalidEl.textContent = counts.invalid.toLocaleString();
    countWarningsEl.textContent = counts.warnings.toLocaleString();
    countDuplicatesEl.textContent = counts.duplicates.toLocaleString();

    filterButtons.forEach(function (btn) {
      var isActive = btn.getAttribute('data-filter') === state.activeFilter;
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    summarySection.hidden = false;
    emptyStateEl.hidden = true;

    if (counts.total === 0) {
      resultsContent.hidden = true;
      allWrongBanner.hidden = true;
      emptyStateEl.hidden = false;
      return;
    }

    allWrongBanner.hidden = !(counts.total > 0 && counts.invalid === counts.total);
    resultsContent.hidden = false;

    var filtered = getFilteredItems();
    var totalFiltered = filtered.length;
    var totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
    if (state.page > totalPages) {
      state.page = totalPages;
    }
    if (state.page < 1) {
      state.page = 1;
    }

    var startIdx = (state.page - 1) * PAGE_SIZE;
    var endIdx = Math.min(startIdx + PAGE_SIZE, totalFiltered);
    var pageItems = filtered.slice(startIdx, endIdx);

    if (totalFiltered === 0) {
      resultsMeta.textContent = 'Showing 0 results for this filter.';
      filterEmptyState.hidden = false;
      tableWrap.hidden = true;
      resultsCards.hidden = true;
      paginationEl.hidden = true;
      downloadCsvBtn.disabled = true;
      return;
    }

    downloadCsvBtn.disabled = false;
    filterEmptyState.hidden = true;
    tableWrap.hidden = false;
    resultsCards.hidden = false;

    var blankNote = state.results.blankLines > 0
      ? ' (' + state.results.blankLines.toLocaleString() + ' blank ' + (state.results.blankLines === 1 ? 'line' : 'lines') + ' skipped)'
      : '';
    resultsMeta.textContent =
      'Showing ' + (startIdx + 1).toLocaleString() + '–' + endIdx.toLocaleString() +
      ' of ' + totalFiltered.toLocaleString() + ' results' +
      (state.activeFilter === 'total' ? blankNote : ' (filtered)');

    renderTableRows(pageItems);
    renderMobileCards(pageItems);

    if (totalPages > 1) {
      paginationEl.hidden = false;
      pageInfoEl.textContent = 'Page ' + state.page.toLocaleString() + ' of ' + totalPages.toLocaleString();
      prevPageBtn.disabled = state.page <= 1;
      nextPageBtn.disabled = state.page >= totalPages;
    } else {
      paginationEl.hidden = true;
    }
  }

  function csvEscape(value) {
    var str = value === null || value === undefined ? '' : String(value);
    // Neutralize potential spreadsheet formula injection
    if (/^[=+\-@\t\r]/.test(str)) {
      str = "'" + str;
    }
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function downloadCsv() {
    var items = getFilteredItems();
    if (!items.length) {
      return;
    }

    var headers = [
      'Line',
      'Cleaned Number',
      'Raw Input',
      'Status',
      'Type',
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

  function loadExample() {
    inputEl.value = EXAMPLE_LIST;
    updateLineCount();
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
    staleNotice.hidden = true;
    updateLineCount();
    render();
    inputEl.focus();
  }

  // Event listeners
  inputEl.addEventListener('input', function () {
    updateLineCount();
    updateStaleNotice();
  });

  inputEl.addEventListener('keydown', function (event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      runCheck();
    }
  });

  checkBtn.addEventListener('click', runCheck);
  recheckBtn.addEventListener('click', runCheck);
  exampleBtn.addEventListener('click', loadExample);
  emptyExampleBtn.addEventListener('click', loadExample);
  clearBtn.addEventListener('click', clearAll);

  cancelBtn.addEventListener('click', function () {
    state.runToken += 1;
    setProcessingUI(false);
  });

  filterButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.activeFilter = btn.getAttribute('data-filter') || 'total';
      state.page = 1;
      render();
    });
  });

  prevPageBtn.addEventListener('click', function () {
    if (state.page > 1) {
      state.page -= 1;
      render();
      resultsContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  nextPageBtn.addEventListener('click', function () {
    state.page += 1;
    render();
    resultsContent.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  downloadCsvBtn.addEventListener('click', downloadCsv);

  // Initial render
  updateLineCount();
  render();
})();
