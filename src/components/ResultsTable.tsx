import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  formatIssueMessage,
  type BatchResult,
  type IdentifierResult,
} from '../types/validation';
import {
  lookupMcaSnapshot,
  type McaLookupResult,
} from '../utils/mcaSnapshotLookup';
import { DownloadIcon, StatusIcon } from './Icons';
import { ResultDetails } from './ResultDetails';

export type FilterKey =
  | 'total'
  | 'valid'
  | 'invalid'
  | 'warnings'
  | 'duplicates';

interface ResultsTableProps {
  results: BatchResult | null;
  activeFilter: FilterKey;
  onFilterChange: (filter: FilterKey) => void;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  expandedLines: ReadonlySet<number>;
  onToggleExpand: (lineNumber: number) => void;
  onTryExample: () => void;
  onCopySummary: (items: ReadonlyArray<IdentifierResult>) => Promise<void>;
  onExportCsv: (items: ReadonlyArray<IdentifierResult>) => void;
  onCopyText: (text: string) => Promise<void>;
}

function renderHighlightedIdentifier(item: IdentifierResult): ReactNode {
  const text = item.normalizedInput;
  if (!text) return '—';

  const marks: Array<'warning' | 'error' | null> = new Array(text.length).fill(
    null,
  );

  for (const warn of item.warnings) {
    if (
      typeof warn.start === 'number' &&
      typeof warn.end === 'number' &&
      warn.end > warn.start
    ) {
      const s = Math.max(0, warn.start);
      const e = Math.min(text.length, warn.end);
      for (let i = s; i < e; i += 1) {
        marks[i] = 'warning';
      }
    }
  }

  for (const err of item.errors) {
    if (
      typeof err.start === 'number' &&
      typeof err.end === 'number' &&
      err.end > err.start
    ) {
      const s = Math.max(0, err.start);
      const e = Math.min(text.length, err.end);
      for (let i = s; i < e; i += 1) {
        marks[i] = 'error';
      }
    }
  }

  const segments: ReactNode[] = [];
  let runStart = 0;
  let runType = marks[0];

  for (let i = 1; i <= text.length; i += 1) {
    const nextType = i < text.length ? marks[i] : undefined;
    if (nextType !== runType) {
      const slice = text.slice(runStart, i);
      if (runType === 'error') {
        segments.push(
          <mark key={runStart} className="hl-error">
            {slice}
          </mark>,
        );
      } else if (runType === 'warning') {
        segments.push(
          <mark key={runStart} className="hl-warning">
            {slice}
          </mark>,
        );
      } else {
        segments.push(<Fragment key={runStart}>{slice}</Fragment>);
      }
      runStart = i;
      runType = nextType ?? null;
    }
  }

  return segments;
}

function getEntityLabel(item: IdentifierResult): string {
  switch (item.kind) {
    case 'CIN':
      return 'Company (CIN)';
    case 'LLPIN':
      return 'LLP (LLPIN)';
    case 'FOREIGN':
      return 'Foreign (FCIN)';
    default:
      return 'Unknown';
  }
}

function renderMutedOrValue(value: string | number | null | undefined): ReactNode {
  if (value === null || value === undefined || value === '') {
    return <span className="muted-na">—</span>;
  }
  const str = String(value);
  if (str === 'Not applicable' || str === 'Not encoded') {
    return <span className="muted-na">{str}</span>;
  }
  return str;
}

function getListingDisplay(item: IdentifierResult): ReactNode {
  if (item.kind === 'CIN') {
    return renderMutedOrValue(item.fields?.listingStatus);
  }
  if (item.kind === 'LLPIN') {
    return renderMutedOrValue('Not applicable');
  }
  return renderMutedOrValue(null);
}

function getStateDisplay(item: IdentifierResult): ReactNode {
  if (item.kind === 'CIN') {
    const code = item.fields?.stateCode;
    const name = item.fields?.stateName;
    if (name && code) return `${name} (${code})`;
    if (name) return name;
    if (code) return code;
    return renderMutedOrValue(null);
  }
  if (item.kind === 'LLPIN') {
    return renderMutedOrValue('Not encoded');
  }
  return renderMutedOrValue(null);
}

function getYearDisplay(item: IdentifierResult): ReactNode {
  if (item.kind === 'CIN') {
    return renderMutedOrValue(item.fields?.incorporationYear);
  }
  if (item.kind === 'LLPIN') {
    return renderMutedOrValue('Not encoded');
  }
  return renderMutedOrValue(null);
}

function getCompanyTypeDisplay(item: IdentifierResult): ReactNode {
  if (item.kind === 'CIN') {
    const code = item.fields?.companyTypeCode;
    const name = item.fields?.companyTypeName;
    if (name && code) return `${name} (${code})`;
    if (name) return name;
    if (code) return code;
    return renderMutedOrValue(null);
  }
  if (item.kind === 'LLPIN') {
    return renderMutedOrValue('Not applicable');
  }
  return renderMutedOrValue(null);
}

function getStatusBadgeMeta(item: IdentifierResult): {
  className: string;
  label: string;
} {
  if (item.status === 'invalid') {
    return { className: 'badge bad', label: 'Invalid' };
  }
  if (item.status === 'structurally-valid') {
    return { className: 'badge warn', label: 'Warning' };
  }
  return { className: 'badge', label: 'Structurally valid' };
}

export function ResultsTable({
  results,
  activeFilter,
  onFilterChange,
  page,
  pageSize,
  onPageChange,
  expandedLines,
  onToggleExpand,
  onTryExample,
  onCopySummary,
  onExportCsv,
  onCopyText,
}: ResultsTableProps) {
  const [summaryCopied, setSummaryCopied] = useState(false);
  const [snapshots, setSnapshots] = useState<Record<string, McaLookupResult>>({});

  const filteredItems = useMemo(() => {
    if (!results) return [];
    switch (activeFilter) {
      case 'valid':
        return results.items.filter((item) => item.errors.length === 0);
      case 'invalid':
        return results.items.filter((item) => item.errors.length > 0);
      case 'warnings':
        return results.items.filter((item) => item.warnings.length > 0);
      case 'duplicates':
        return results.items.filter((item) => item.isDuplicate);
      default:
        return results.items;
    }
  }, [results, activeFilter]);

  const counts = results?.counts;
  const hasResults = Boolean(results && counts && counts.total > 0);
  const allWrong = Boolean(
    hasResults && counts && counts.invalid === counts.total,
  );

  const totalFiltered = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, totalFiltered);
  const pageItems = filteredItems.slice(startIdx, endIdx);

  useEffect(() => {
    let active = true;
    const eligible = pageItems.filter(
      (item) =>
        (item.kind === 'CIN' && item.normalizedInput.length === 21) ||
        (item.kind === 'LLPIN' && /^[A-Z]{3}-\d{4}$/.test(item.normalizedInput)),
    );
    if (eligible.length === 0) return;

    const toFetch = eligible.filter((item) => !(item.normalizedInput in snapshots));
    if (toFetch.length === 0) return;

    void Promise.all(
      toFetch.map(async (item) => {
        const res = await lookupMcaSnapshot(item);
        return [item.normalizedInput, res] as const;
      }),
    ).then((entries) => {
      if (!active) return;
      const updates: Record<string, McaLookupResult> = {};
      for (const [id, res] of entries) {
        if (res) updates[id] = res;
      }
      if (Object.keys(updates).length > 0) {
        setSnapshots((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      active = false;
    };
  }, [pageItems, snapshots]);

  const handleCopySummaryClick = async () => {
    if (!filteredItems.length) return;
    await onCopySummary(filteredItems);
    setSummaryCopied(true);
    window.setTimeout(() => setSummaryCopied(false), 1600);
  };

  const tabs: ReadonlyArray<{
    key: FilterKey;
    id: string;
    label: string;
    count: number;
  }> = [
    { key: 'total', id: 'tab-all', label: 'All', count: counts?.total ?? 0 },
    { key: 'valid', id: 'tab-valid', label: 'Valid', count: counts?.valid ?? 0 },
    {
      key: 'invalid',
      id: 'tab-invalid',
      label: 'Invalid',
      count: counts?.invalid ?? 0,
    },
    {
      key: 'warnings',
      id: 'tab-warnings',
      label: 'Warnings',
      count: counts?.warnings ?? 0,
    },
    {
      key: 'duplicates',
      id: 'tab-duplicates',
      label: 'Duplicates',
      count: counts?.duplicates ?? 0,
    },
  ];

  return (
    <section id="results" aria-label="Results">
      <div className="bar head">
        <h2>Results</h2>

        {hasResults && (
          <>
            <div
              className="tabs"
              id="filter-tabs"
              role="group"
              aria-label="Filter results"
            >
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className="tab-btn"
                  id={tab.id}
                  aria-pressed={activeFilter === tab.key}
                  onClick={() => onFilterChange(tab.key)}
                >
                  {tab.label} <b>{tab.count.toLocaleString()}</b>
                </button>
              ))}
            </div>
            <div className="push" />
            <div className="head-actions" id="head-actions">
              <button
                type="button"
                id="copy-summary-btn"
                className={summaryCopied ? 'btn-copied' : undefined}
                onClick={handleCopySummaryClick}
                disabled={totalFiltered === 0}
              >
                {summaryCopied ? 'Copied' : 'Copy summary'}
              </button>
              <button
                type="button"
                id="export-btn"
                onClick={() => onExportCsv(filteredItems)}
                disabled={totalFiltered === 0}
              >
                <DownloadIcon />
                <span>Export CSV</span>
              </button>
            </div>
          </>
        )}
      </div>

      {hasResults && (
        <p className="text-[12.5px] text-[#607372]" style={{ margin: '0 0 10px' }}>
          Real entity lookup currently covers Maharashtra (2026-12-30 snapshot).
          Other states show format checks only.
        </p>
      )}

      {allWrong && (
        <div id="all-wrong-banner" className="all-wrong" role="status">
          <strong>None of the pasted numbers matched a valid format.</strong>
          <p>
            A CIN has 21 characters: L or U, 5 digits, 2-letter state code,
            4-digit year, 3-letter company type, and 6 digits — e.g.{' '}
            <code>L17110MH1973PLC019786</code>. An LLPIN has 3 letters, a
            hyphen, and 4 digits — e.g. <code>AAA-1234</code>.
          </p>
        </div>
      )}

      <div className="table-card">
        {!hasResults ? (
          <div id="empty-state" className="empty-state">
            <p>
              Paste one or more CINs or LLPINs above and select Check
              identifiers.
            </p>
            <button
              type="button"
              id="empty-example-btn"
              onClick={onTryExample}
            >
              Try example
            </button>
          </div>
        ) : totalFiltered === 0 ? (
          <div id="filter-empty" className="filter-empty">
            No items match the selected filter.
          </div>
        ) : (
          <table id="results-table">
            <thead>
              <tr>
                <th scope="col">Identifier</th>
                <th scope="col">Status</th>
                <th scope="col">Entity</th>
                <th scope="col">Listing</th>
                <th scope="col">State</th>
                <th scope="col">Year</th>
                <th scope="col">Company type</th>
              </tr>
            </thead>
            <tbody id="results-tbody">
              {pageItems.map((item) => {
                const isExpanded = expandedLines.has(item.lineNumber);
                const badge = getStatusBadgeMeta(item);
                const rawTrimmed = item.originalInput.trim();
                const wasCleaned =
                  Boolean(rawTrimmed) && rawTrimmed !== item.normalizedInput;

                return (
                  <Fragment key={`${item.lineNumber}-${item.normalizedInput}`}>
                    <tr className="row-main">
                      <td className="col-id">
                        <button
                          type="button"
                          className="id-btn"
                          aria-expanded={isExpanded}
                          aria-label={`Toggle details for line ${item.lineNumber} ${item.normalizedInput}`}
                          onClick={() => onToggleExpand(item.lineNumber)}
                        >
                          <span>{renderHighlightedIdentifier(item)}</span>
                        </button>

                        {wasCleaned && (
                          <span className="cleaned-note">
                            Cleaned from: {rawTrimmed}
                          </span>
                        )}

                        {(() => {
                          const snap = snapshots[item.normalizedInput];
                          if (!snap || snap.state !== 'matched') return null;
                          return (
                            <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] leading-snug text-[#54666a]">
                              <span className="font-medium text-[#142f30]">
                                {snap.record.name}
                              </span>
                              {snap.record.status && (
                                <span
                                  className={`inline-flex items-center rounded-full px-1.5 py-0 text-[10.5px] font-semibold ${
                                    snap.record.status.toLowerCase() === 'active'
                                      ? 'bg-[#e2f6eb] text-[#067450]'
                                      : 'bg-[#fef3c7] text-[#92400e]'
                                  }`}
                                >
                                  {snap.record.status}
                                </span>
                              )}
                            </span>
                          );
                        })()}

                        {!isExpanded && item.errors.length > 0 && (
                          <span className="id-error-preview">
                            {formatIssueMessage(item.errors[0])}
                          </span>
                        )}

                        {!isExpanded &&
                          item.errors.length === 0 &&
                          item.warnings.length > 0 && (
                            <span className="id-warning-preview">
                              {formatIssueMessage(item.warnings[0])}
                            </span>
                          )}
                      </td>

                      <td className="col-status">
                        <div className="badge-wrap">
                          <span className={badge.className}>
                            <StatusIcon status={item.status} />
                            <span>{badge.label}</span>
                          </span>
                          {item.isDuplicate && item.duplicateOfLine !== null && (
                            <span className="dup-tag">
                              Duplicate of line {item.duplicateOfLine}
                            </span>
                          )}
                        </div>
                      </td>

                      <td data-label="Entity">{getEntityLabel(item)}</td>
                      <td data-label="Listing">{getListingDisplay(item)}</td>
                      <td data-label="State">{getStateDisplay(item)}</td>
                      <td data-label="Year">{getYearDisplay(item)}</td>
                      <td className="col-company-type" data-label="Company type">
                        {getCompanyTypeDisplay(item)}
                      </td>
                    </tr>

                    {isExpanded && (
                      <tr className="row-detail">
                        <td colSpan={7}>
                          <ResultDetails item={item} onCopy={onCopyText} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {hasResults && totalPages > 1 && (
        <div id="pager">
          <button
            type="button"
            id="prev-btn"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            Previous
          </button>
          <span id="page-info">
            Page {safePage.toLocaleString()} of {totalPages.toLocaleString()} (
            {(startIdx + 1).toLocaleString()}–{endIdx.toLocaleString()} of{' '}
            {totalFiltered.toLocaleString()})
          </span>
          <button
            type="button"
            id="next-btn"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
