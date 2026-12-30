import { useCallback, useRef, useState } from 'react';
import { Footer } from './components/Footer';
import { FormatGuideDialog } from './components/FormatGuideDialog';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { IdentifierInput } from './components/IdentifierInput';
import { ResultsTable, type FilterKey } from './components/ResultsTable';
import {
  EXAMPLE_BATCH,
  SAMPLE_PRESETS,
  type SamplePresetKey,
} from './constants/samples';
import type { BatchResult, IdentifierResult } from './types/validation';
import { formatSummaryText, resultsToCsv } from './utils/csvExport';
import { processBatchChunked } from './utils/inputProcessor';

const PAGE_SIZE = 100;

async function writeToClipboard(text: string): Promise<void> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fallback below
    }
  }

  const temp = document.createElement('textarea');
  temp.value = text;
  temp.setAttribute('readonly', '');
  temp.style.position = 'fixed';
  temp.style.left = '-9999px';
  document.body.appendChild(temp);
  temp.select();
  try {
    document.execCommand('copy');
  } catch {
    // Ignore restricted environments
  }
  document.body.removeChild(temp);
}

export default function App() {
  const [inputText, setInputText] = useState('');
  const [lastCheckedText, setLastCheckedText] = useState<string | null>(null);
  const [results, setResults] = useState<BatchResult | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterKey>('total');
  const [page, setPage] = useState(1);
  const [expandedLines, setExpandedLines] = useState<Set<number>>(new Set());
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [notice, setNotice] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const runIdRef = useRef(0);

  const runCheck = useCallback(async (textOverride?: string) => {
    const text = textOverride ?? inputText;
    setNotice('');

    abortControllerRef.current?.abort();
    runIdRef.current += 1;
    const currentRunId = runIdRef.current;

    if (!text.trim()) {
      setIsProcessing(false);
      setResults(null);
      setLastCheckedText(null);
      setActiveFilter('total');
      setPage(1);
      setExpandedLines(new Set());
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsProcessing(true);
    setProgress({ done: 0, total: 0 });

    const batch = await processBatchChunked(text, {
      signal: controller.signal,
      onProgress: (done, total) => {
        if (runIdRef.current === currentRunId) {
          setProgress({ done, total });
        }
      },
    });

    if (runIdRef.current !== currentRunId) {
      return;
    }

    setIsProcessing(false);
    setResults(batch);
    setLastCheckedText(text);
    setActiveFilter('total');
    setPage(1);
    setExpandedLines(new Set());

    if (batch.cancelled) {
      setNotice(
        `Stopped early after checking ${batch.counts.total.toLocaleString()} identifiers.`,
      );
    }
  }, [inputText]);

  const handleStop = () => {
    abortControllerRef.current?.abort();
  };

  const handleTryExample = () => {
    setInputText(EXAMPLE_BATCH);
    void runCheck(EXAMPLE_BATCH);
  };

  const handleSelectSample = (key: SamplePresetKey) => {
    const preset = SAMPLE_PRESETS[key];
    setInputText(preset);
    void runCheck(preset);
  };

  const handleClear = () => {
    abortControllerRef.current?.abort();
    runIdRef.current += 1;
    setIsProcessing(false);
    setInputText('');
    setLastCheckedText(null);
    setResults(null);
    setActiveFilter('total');
    setPage(1);
    setExpandedLines(new Set());
    setNotice('');
    textareaRef.current?.focus();
  };

  const handlePasteText = (text: string) => {
    setInputText(text);
    setNotice('Pasted from clipboard.');
  };

  const handleToggleExpand = (lineNumber: number) => {
    setExpandedLines((prev) => {
      const next = new Set(prev);
      if (next.has(lineNumber)) {
        next.delete(lineNumber);
      } else {
        next.add(lineNumber);
      }
      return next;
    });
  };

  const handleFilterChange = (filter: FilterKey) => {
    setActiveFilter(filter);
    setPage(1);
  };

  const handleCopySummary = async (items: ReadonlyArray<IdentifierResult>) => {
    await writeToClipboard(formatSummaryText(items));
  };

  const handleExportCsv = (items: ReadonlyArray<IdentifierResult>) => {
    if (!items.length) return;
    const csv = resultsToCsv(items);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cin-llpin-validation-results.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const progressPct =
    progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  const isStale = Boolean(
    !isProcessing &&
      results &&
      lastCheckedText !== null &&
      inputText !== lastCheckedText,
  );

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to checker
      </a>

      <Header onOpenGuide={() => setGuideOpen(true)} />

      <main id="main-content">
        <Hero />

        <IdentifierInput
          value={inputText}
          onChange={setInputText}
          onCheck={() => void runCheck()}
          onTryExample={handleTryExample}
          onClear={handleClear}
          onSelectSample={handleSelectSample}
          onPasteText={handlePasteText}
          onNotice={setNotice}
          isProcessing={isProcessing}
          notice={notice}
          isStale={isStale}
          onRecheck={() => void runCheck()}
          textareaRef={textareaRef}
        />

        {isProcessing && (
          <section
            id="progress-section"
            className="progress-card"
            aria-live="polite"
          >
            <div className="progress-header">
              <span id="progress-label">
                {progress.total > 0
                  ? `Checking ${progress.done.toLocaleString()} of ${progress.total.toLocaleString()} lines (${progressPct}%)`
                  : 'Preparing identifiers...'}
              </span>
              <button type="button" id="cancel-btn" onClick={handleStop}>
                Stop
              </button>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPct}
              id="progress-bar-track"
            >
              <div
                id="progress-fill"
                className="progress-fill"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </section>
        )}

        <ResultsTable
          results={results}
          activeFilter={activeFilter}
          onFilterChange={handleFilterChange}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          expandedLines={expandedLines}
          onToggleExpand={handleToggleExpand}
          onTryExample={handleTryExample}
          onCopySummary={handleCopySummary}
          onExportCsv={handleExportCsv}
          onCopyText={writeToClipboard}
        />

        <Footer />
      </main>

      <FormatGuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} />
    </>
  );
}
