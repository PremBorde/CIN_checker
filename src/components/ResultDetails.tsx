import { useEffect, useState } from 'react';
import {
  formatIssueMessage,
  type IdentifierResult,
} from '../types/validation';
import {
  lookupMcaSnapshot,
  type McaLookupResult,
} from '../utils/mcaSnapshotLookup';

interface ResultDetailsProps {
  item: IdentifierResult;
  onCopy: (text: string) => Promise<void>;
}

function getSegmentIssueState(
  item: IdentifierResult,
  start: number,
  end: number,
): 'ok' | 'warning' | 'error' {
  for (const err of item.errors) {
    if (
      typeof err.start === 'number' &&
      typeof err.end === 'number' &&
      err.start < end &&
      err.end > start
    ) {
      return 'error';
    }
  }
  for (const warn of item.warnings) {
    if (
      typeof warn.start === 'number' &&
      typeof warn.end === 'number' &&
      warn.start < end &&
      warn.end > start
    ) {
      return 'warning';
    }
  }
  return 'ok';
}

export function ResultDetails({ item, onCopy }: ResultDetailsProps) {
  const [copied, setCopied] = useState(false);
  const [snapshot, setSnapshot] = useState<McaLookupResult | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(false);

  useEffect(() => {
    let active = true;
    const eligible =
      (item.kind === 'CIN' && item.normalizedInput.length === 21) ||
      (item.kind === 'LLPIN' && /^[A-Z]{3}-\d{4}$/.test(item.normalizedInput));

    if (!eligible) {
      setSnapshot(null);
      setLoadingSnapshot(false);
      return;
    }

    setLoadingSnapshot(true);
    void lookupMcaSnapshot(item).then((res) => {
      if (!active) return;
      setSnapshot(res);
      setLoadingSnapshot(false);
    });

    return () => {
      active = false;
    };
  }, [item]);

  const handleCopy = async () => {
    if (!item.normalizedInput) return;
    await onCopy(item.normalizedInput);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const canInspectCin =
    item.kind === 'CIN' && item.normalizedInput.length === 21;

  const metaParts: string[] = [`Line ${item.lineNumber}`];
  if (item.isDuplicate && item.duplicateOfLine !== null) {
    metaParts.push(`Duplicate of line ${item.duplicateOfLine}`);
  }
  if (item.originalInput.trim() && item.originalInput.trim() !== item.normalizedInput) {
    metaParts.push(`Raw: ${item.originalInput.trim()}`);
  }
  metaParts.push('Format check only — MCA registration not verified');

  const cinParts =
    canInspectCin && item.kind === 'CIN'
      ? [
          {
            start: 0,
            end: 1,
            label: 'Pos 1 · Listing',
            val: item.fields?.listingStatus ?? 'Invalid',
          },
          {
            start: 1,
            end: 6,
            label: 'Pos 2–6 · Industry',
            val: item.fields?.industryCode ? 'NIC code' : 'Invalid',
          },
          {
            start: 6,
            end: 8,
            label: 'Pos 7–8 · State',
            val: item.fields?.stateName ?? 'Unknown',
          },
          {
            start: 8,
            end: 12,
            label: 'Pos 9–12 · Year',
            val:
              item.fields?.incorporationYear !== undefined
                ? String(item.fields.incorporationYear)
                : 'Invalid',
          },
          {
            start: 12,
            end: 15,
            label: 'Pos 13–15 · Type',
            val: item.fields?.companyTypeName ?? 'Unknown',
          },
          {
            start: 15,
            end: 21,
            label: 'Pos 16–21 · Serial',
            val:
              item.fields?.rocRegistrationNumber === '000000'
                ? 'All zeros'
                : item.fields?.rocRegistrationNumber
                  ? 'ROC sequence'
                  : 'Invalid',
          },
        ]
      : [];

  return (
    <div className="detail-box">
      <div className="detail-top">
        <span className="detail-meta">{metaParts.join(' · ')}</span>
        {item.normalizedInput && (
          <button
            type="button"
            className={`detail-copy-btn${copied ? ' btn-copied' : ''}`}
            aria-label={`Copy ${item.normalizedInput}`}
            onClick={handleCopy}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}
      </div>

      {item.issues.length > 0 && (
        <ul className="issues-list">
          {item.errors.map((err, idx) => (
            <li key={`err-${idx}`} className="issue-error">
              {formatIssueMessage(err)}
            </li>
          ))}
          {item.warnings.map((warn, idx) => (
            <li key={`warn-${idx}`} className="issue-warning">
              {formatIssueMessage(warn)}
            </li>
          ))}
        </ul>
      )}

      {item.suggestion && (
        <p className="suggestion-line">
          Did you mean <code>{item.suggestion}</code>?
        </p>
      )}

      {canInspectCin && (
        <div className="anatomy-grid">
          {cinParts.map((part) => {
            const issueState = getSegmentIssueState(item, part.start, part.end);
            const tileClass =
              issueState === 'error'
                ? 'anatomy-item is-error'
                : issueState === 'warning'
                  ? 'anatomy-item is-warning'
                  : 'anatomy-item';

            return (
              <div key={part.label} className={tileClass}>
                <span className="anatomy-code">
                  {item.normalizedInput.slice(part.start, part.end)}
                </span>
                <span className="anatomy-label">{part.label}</span>
                <span className="anatomy-val">{part.val}</span>
              </div>
            );
          })}
        </div>
      )}

      {(loadingSnapshot || snapshot) && (
        <div
          className="mt-3 rounded-[8px] border border-[#d7e1de] bg-white px-3.5 py-2.5 text-[13px]"
          aria-live="polite"
        >
          {loadingSnapshot && (
            <span className="text-[#607372]">
              Checking Maharashtra MCA snapshot…
            </span>
          )}

          {!loadingSnapshot && snapshot?.state === 'matched' && (
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#142f30]">
                  {snapshot.record.name}
                </span>
                <span className="inline-flex items-center rounded-full bg-[#e2f6eb] px-2.5 py-0.5 text-[11px] font-semibold text-[#067450]">
                  {snapshot.record.status || 'In snapshot'}
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#54666a]">
                {snapshot.record.regDate && (
                  <span>
                    <strong className="font-medium text-[#142f30]">Registered:</strong>{' '}
                    {snapshot.record.regDate}
                  </span>
                )}
                {snapshot.record.roc && (
                  <span>
                    <strong className="font-medium text-[#142f30]">ROC:</strong>{' '}
                    {snapshot.record.roc}
                  </span>
                )}
                {snapshot.record.kind === 'CIN' && snapshot.record.companyClass && (
                  <span>
                    <strong className="font-medium text-[#142f30]">Class:</strong>{' '}
                    {snapshot.record.companyClass}
                  </span>
                )}
                {snapshot.record.kind === 'CIN' && snapshot.record.listing && (
                  <span>
                    <strong className="font-medium text-[#142f30]">Listing:</strong>{' '}
                    {snapshot.record.listing}
                  </span>
                )}
                {snapshot.record.kind === 'LLPIN' && snapshot.record.district && (
                  <span>
                    <strong className="font-medium text-[#142f30]">District:</strong>{' '}
                    {snapshot.record.district}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#607372]" style={{ margin: 0 }}>
                Source: Maharashtra MCA CSV snapshot ({snapshot.snapshotDate}) — not a live MCA query.
              </p>
            </div>
          )}

          {!loadingSnapshot && snapshot?.state === 'not-found-mh' && (
            <span className="text-[#54666a]">
              Not found in the Maharashtra MCA snapshot ({snapshot.snapshotDate}).
              This does not prove the entity does not exist.
            </span>
          )}

          {!loadingSnapshot && snapshot?.state === 'outside-scope' && (
            <span className="text-[#54666a]">
              Outside Maharashtra snapshot scope (state code{' '}
              <code>{snapshot.stateCode}</code>). Current CSV data covers Maharashtra only.
            </span>
          )}

          {!loadingSnapshot && snapshot?.state === 'unavailable' && (
            <span className="text-[#607372]">
              Snapshot data unavailable in this environment. Format check shown above.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
