import { useState } from 'react';
import {
  formatIssueMessage,
  type IdentifierResult,
} from '../types/validation';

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
    </div>
  );
}
