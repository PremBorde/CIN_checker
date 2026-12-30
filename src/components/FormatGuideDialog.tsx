import { useEffect, useRef } from 'react';

interface FormatGuideDialogProps {
  open: boolean;
  onClose: () => void;
}

interface CinSegment {
  position: string;
  sample: string;
  label: string;
  rule: string;
}

const CIN_SEGMENTS: CinSegment[] = [
  { position: 'Pos 1', sample: 'L', label: 'Listing', rule: 'L or U' },
  { position: 'Pos 2–6', sample: '17110', label: 'Industry (NIC)', rule: '5 digits' },
  { position: 'Pos 7–8', sample: 'MH', label: 'State code', rule: '2 letters' },
  { position: 'Pos 9–12', sample: '1973', label: 'Inc. year', rule: '4 digits' },
  { position: 'Pos 13–15', sample: 'PLC', label: 'Company type', rule: '3 letters' },
  { position: 'Pos 16–21', sample: '019786', label: 'ROC serial', rule: '6 digits' },
];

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
      style={{ maxHeight: '88vh' }}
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
      <div
        className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2"
        role="list"
        aria-label="Six CIN segments"
      >
        {CIN_SEGMENTS.map((seg) => (
          <div
            key={seg.position}
            role="listitem"
            className="rounded-[8px] border border-[#d7e1de] bg-[#fafcfb] px-2.5 py-2"
          >
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#54666a]">
              {seg.position}
            </span>
            <span className="block font-mono text-[14px] font-bold text-[#006751] leading-snug">
              {seg.sample}
            </span>
            <span className="block text-[12px] font-semibold text-[#142f30] leading-tight">
              {seg.label}
            </span>
            <span className="block text-[11px] text-[#607372] leading-tight">
              {seg.rule}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-2 mt-3">
        <div className="rounded-[8px] border border-[#bfe6d2] bg-[#e2f6eb] px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#067450]">
              Valid format
            </span>
            <code className="font-mono text-[13px] font-semibold text-[#067450]">
              U72900KA2020PTC134567
            </code>
          </div>
          <p className="text-[12px] text-[#142f30] leading-snug" style={{ marginTop: 4 }}>
            21 characters with valid segment patterns, recognized state (<code>KA</code>)
            and company type (<code>PTC</code>). Format only—not MCA verified.
          </p>
        </div>

        <div className="rounded-[8px] border border-[#f5c7c3] bg-[#ffedeb] px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[11px] font-bold uppercase tracking-wide text-[#b02f27]">
              Invalid format
            </span>
            <code className="font-mono text-[13px] font-semibold text-[#b02f27]">
              X72900KA2020PTC13456
            </code>
          </div>
          <p className="text-[12px] text-[#142f30] leading-snug" style={{ marginTop: 4 }}>
            Length is 20 (expected 21), and position 1 is <code>X</code> (expected{' '}
            <code>L</code> or <code>U</code>).
          </p>
        </div>
      </div>

      <h3>Limited liability partnership · LLPIN</h3>
      <code className="guide-code">AAA-0000</code>
      <span className="ml-2 text-[12px] text-[#607372]">e.g. AAB-1234</span>
      <p>
        Strict conventional format: <strong>3 letters</strong>, a required{' '}
        <strong>hyphen</strong>, and <strong>4 digits</strong>.
      </p>
      <p className="text-[12px] text-[#54666a]">
        <strong>Not encoded in an LLPIN:</strong> listing status, industry (NIC)
        code, state/UT, incorporation year, and company type.
      </p>

      <h3>Structural check vs. MCA verification</h3>
      <div className="rounded-[10px] border border-[#d7e1de] bg-[#eff8f4] px-3 py-2.5 mt-2">
        <p className="text-[13px] text-[#142f30]" style={{ marginTop: 0 }}>
          This tool checks <strong>format and encoded codes only</strong>. A
          structurally valid result does <strong>not</strong> confirm that an
          entity exists, is registered, or is active. Confirm official records
          directly at{' '}
          <a
            href="https://www.mca.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
          >
            MCA
          </a>
          .
        </p>
      </div>

      <h3>Checking a list</h3>
      <p>
        One identifier per line. Blank lines are skipped while preserving line
        numbers, lowercase and outer whitespace are normalized, and duplicates
        are flagged. Newer 2026 state/registrar codes (<code>DC</code>,{' '}
        <code>UW</code>, <code>MR</code>, <code>ME</code>, <code>WR</code>) show
        a warning if paired with a year before 2026. Years 1850 to the current
        year are treated as plausible as an application-level check.
      </p>
    </dialog>
  );
}
