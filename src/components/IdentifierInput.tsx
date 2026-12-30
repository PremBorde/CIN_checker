import { useMemo, useRef, type KeyboardEvent, type RefObject } from 'react';
import { SAMPLE_LABELS, type SamplePresetKey } from '../constants/samples';
import {
  CheckIcon,
  ClipboardIcon,
  FileTextIcon,
  LockIcon,
  TrashIcon,
} from './Icons';

interface IdentifierInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  onCheck: () => void;
  onTryExample: () => void;
  onClear: () => void;
  onSelectSample: (key: SamplePresetKey) => void;
  onPasteText: (text: string) => void;
  onNotice: (message: string) => void;
  isProcessing: boolean;
  notice: string;
  isStale: boolean;
  onRecheck: () => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

const GUTTER_CAP = 2000;

export function IdentifierInput({
  value,
  onChange,
  onCheck,
  onTryExample,
  onClear,
  onSelectSample,
  onPasteText,
  onNotice,
  isProcessing,
  notice,
  isStale,
  onRecheck,
  textareaRef,
}: IdentifierInputProps) {
  const gutterRef = useRef<HTMLPreElement>(null);

  const { lineCountText, gutterText } = useMemo(() => {
    const count = value ? value.split(/\r?\n/).length : 1;
    const nonEmptyCount = value ? count : 0;
    const label =
      nonEmptyCount === 0
        ? ''
        : `${nonEmptyCount.toLocaleString()} ${nonEmptyCount === 1 ? 'line' : 'lines'}`;

    const cap = Math.min(count, GUTTER_CAP);
    const nums: string[] = [];
    for (let i = 1; i <= cap; i += 1) {
      nums.push(String(i));
    }
    if (count > cap) {
      nums.push('…');
    }

    return {
      lineCountText: label,
      gutterText: nums.join('\n'),
    };
  }, [value]);

  const handleScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isProcessing) {
        onCheck();
      }
    }
  };

  const handlePasteClick = async () => {
    onNotice('');
    if (
      typeof navigator !== 'undefined' &&
      navigator.clipboard &&
      typeof navigator.clipboard.readText === 'function'
    ) {
      try {
        const text = await navigator.clipboard.readText();
        if (text) {
          onPasteText(text);
          textareaRef.current?.focus();
          return;
        }
        onNotice('Clipboard is empty.');
        return;
      } catch {
        textareaRef.current?.focus();
        onNotice('Clipboard access blocked. Press Ctrl+V (or Cmd+V) to paste.');
        return;
      }
    }

    textareaRef.current?.focus();
    onNotice('Press Ctrl+V (or Cmd+V) to paste your list.');
  };

  return (
    <section className="entry" aria-labelledby="input-label">
      <div className="bar">
        <label id="input-label" htmlFor="cin-input">
          Identifiers
        </label>
        <span id="line-count" aria-live="polite">
          {lineCountText}
        </span>
        <div className="push" />
        <button
          type="button"
          id="example-btn"
          onClick={onTryExample}
          disabled={isProcessing}
        >
          <FileTextIcon />
          <span>Try example</span>
        </button>
        <button type="button" id="clear-btn" onClick={onClear}>
          <TrashIcon />
          <span>Clear</span>
        </button>
      </div>

      <div className="editor">
        <pre ref={gutterRef} aria-hidden="true" id="lines-gutter">
          {gutterText}
        </pre>
        <textarea
          ref={textareaRef}
          id="cin-input"
          wrap="off"
          spellCheck={false}
          autoComplete="off"
          autoCapitalize="characters"
          aria-describedby="privacy-note"
          placeholder="Paste one CIN or LLPIN per line"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
        />
        <button type="button" id="paste-btn" onClick={handlePasteClick}>
          <ClipboardIcon />
          <span>Paste</span>
        </button>
      </div>

      <div className="actions">
        <span id="privacy-note" className="privacy-note">
          <LockIcon />
          <span>Processed in your browser</span>
        </span>
        <button
          type="button"
          id="check-btn"
          onClick={onCheck}
          disabled={isProcessing}
        >
          <CheckIcon />
          <span>Check identifiers</span>
        </button>
      </div>

      <div
        className="sample-row"
        role="group"
        aria-label="Quick sample lists"
      >
        <span className="sample-label">Samples:</span>
        {SAMPLE_LABELS.map((sample, idx) => (
          <span key={sample.key} className="inline-flex items-center gap-2">
            {idx > 0 && (
              <span className="sample-sep" aria-hidden="true">
                ·
              </span>
            )}
            <button
              type="button"
              className="sample-link"
              onClick={() => onSelectSample(sample.key)}
              disabled={isProcessing}
            >
              {sample.label}
            </button>
          </span>
        ))}
      </div>

      <div id="notice" role="status" aria-live="polite">
        {notice}
      </div>

      {isStale && (
        <div
          id="stale-notice"
          className="stale-notice"
          role="status"
          aria-live="polite"
        >
          <span>
            Your list has changed since the last check. Results below are out of
            date.
          </span>
          <button type="button" id="recheck-btn" onClick={onRecheck}>
            Check again
          </button>
        </div>
      )}
    </section>
  );
}
