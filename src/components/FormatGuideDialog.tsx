import { useEffect, useRef } from 'react';

interface FormatGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

export function FormatGuideDialog({ open, onClose }: FormatGuideDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id="guide-dialog"
      aria-labelledby="guide-title"
      onCancel={onClose}
      onClose={onClose}
      onClick={handleBackdropClick}
    >
      <button
        type="button"
        id="guide-close"
        aria-label="Close"
        onClick={onClose}
      >
        ✕
      </button>
      <h2 id="guide-title">Format guide</h2>

      <h3>Company · CIN (21 characters)</h3>
      <code className="guide-code">L 17110 MH 1973 PLC 019786</code>
      <p>
        Read left to right. <strong>L</strong> means listed and{' '}
        <strong>U</strong> means unlisted. The next 5 digits are the industry
        (NIC) code. <strong>MH</strong> is Maharashtra and <strong>1973</strong>{' '}
        is the incorporation year. <strong>PLC</strong> means public limited.
        The last 6 digits are the ROC registration serial number.
      </p>

      <h3>Limited liability partnership · LLPIN</h3>
      <code className="guide-code">AAA-1234</code>
      <p>
        Three letters, a hyphen, and four digits. State, incorporation year,
        listing status, and company type are not encoded in an LLPIN.
      </p>

      <h3>Checking a list</h3>
      <p>
        Enter one identifier per line. Blank lines are skipped while preserving
        original line numbers, lowercase and surrounding whitespace are cleaned,
        and duplicates are flagged. Select any identifier in the results table
        to inspect its line number, full 6-part breakdown, and copy button.
      </p>
      <p>
        Years from 1850 to the current year are accepted as plausible. Newer
        2026 state/registrar codes (<code>DC</code>, <code>UW</code>,{' '}
        <code>MR</code>, <code>ME</code>, <code>WR</code>) show a warning if
        used with a year before 2026. This tool checks format only and does not
        verify MCA registration. Confirm official records at{' '}
        <a
          href="https://www.mca.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
        >
          MCA
        </a>
        .
      </p>
    </dialog>
  );
}
