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
  { position: '1', sample: 'L', label: 'Listing', rule: 'L / U' },
  { position: '2–6', sample: '17110', label: 'Industry', rule: '5 digits' },
  { position: '7–8', sample: 'MH', label: 'State', rule: '2 letters' },
  { position: '9–12', sample: '1973', label: 'Year', rule: '4 digits' },
  { position: '13–15', sample: 'PLC', label: 'Type', rule: '3 letters' },
  { position: '16–21', sample: '019786', label: 'ROC no.', rule: '6 digits' },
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
      style={{
        width: 'min(92vw, 660px)',
        maxHeight: '90vh',
        padding: '26px 30px',
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4 border-b border-[#e5ebe9] pb-4">
        <div>
          <h2 id="guide-title" className="text-[20px] font-semibold tracking-tight text-[#142f30] m-0">
            Format guide
          </h2>
          <p className="text-[13px] text-[#607372]" style={{ marginTop: 2 }}>
            Structure and code checks only — not official MCA verification.
          </p>
        </div>
        <button
          type="button"
          id="guide-close"
          aria-label="Close"
          onClick={onClose}
          style={{
            float: 'none',
            padding: '6px 10px',
            borderRadius: '8px',
            lineHeight: 1,
          }}
          className="hover:bg-[#f3f7f5] transition-colors"
        >
          ✕
        </button>
      </div>

      {/* CIN 6-part segmented strip */}
      <div className="mt-5">
        <div className="flex items-baseline justify-between gap-2 mb-2.5">
          <span className="text-[13px] font-semibold text-[#142f30]">
            CIN · 21 characters
          </span>
          <span className="text-[12px] text-[#607372]">Positions 1–21</span>
        </div>

        <div
          className="grid grid-cols-3 sm:grid-cols-6 rounded-[10px] border border-[#d7e1de] bg-[#fafcfb] overflow-hidden"
          role="list"
          aria-label="Six CIN segments"
        >
          {CIN_SEGMENTS.map((seg, idx) => (
            <div
              key={seg.position}
              role="listitem"
              className={`px-2 py-2.5 text-center ${
                idx < 5 ? 'sm:border-r sm:border-[#e5ebe9]' : ''
              } ${idx < 3 ? 'border-b sm:border-b-0 border-[#e5ebe9]' : ''} ${
                idx % 3 !== 2 ? 'border-r sm:border-r border-[#e5ebe9]' : ''
              }`}
            >
              <span className="block font-mono text-[14px] font-bold text-[#006751]">
                {seg.sample}
              </span>
              <span className="block text-[11px] font-semibold text-[#142f30] mt-0.5">
                {seg.label}
              </span>
              <span className="block text-[10px] text-[#607372] mt-0.5">
                Pos {seg.position} · {seg.rule}
              </span>
            </div>
          ))}
        </div>

        {/* Side-by-side examples */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3.5">
          <div className="rounded-[10px] bg-[#e2f6eb]/65 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#067450]" aria-hidden="true" />
              <span className="text-[11px] font-semibold text-[#067450]">
                Valid format
              </span>
            </div>
            <code className="block font-mono text-[13px] font-semibold text-[#142f30]">
              U72900KA2020PTC134567
            </code>
            <span className="block text-[11.5px] text-[#54666a] mt-1">
              21 chars · known state (KA) &amp; type (PTC)
            </span>
          </div>

          <div className="rounded-[10px] bg-[#ffedeb]/75 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#b02f27]" aria-hidden="true" />
              <span className="text-[11px] font-semibold text-[#b02f27]">
                Invalid format
              </span>
            </div>
            <code className="block font-mono text-[13px] font-semibold text-[#142f30]">
              X72900KA2020PTC13456
            </code>
            <span className="block text-[11.5px] text-[#54666a] mt-1">
              20 chars (need 21) · X must be L or U
            </span>
          </div>
        </div>
      </div>

      {/* LLPIN row */}
      <div className="mt-5 pt-4 border-t border-[#e5ebe9] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div>
          <span className="text-[13px] font-semibold text-[#142f30]">
            LLPIN · 8 characters
          </span>
          <span className="block text-[12px] text-[#607372] mt-0.5">
            Listing, NIC, state, year &amp; company type are not encoded.
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <code className="guide-code">AAA-0000</code>
          <span className="text-[12px] text-[#607372]">e.g. AAB-1234</span>
        </div>
      </div>

      {/* Footer note */}
      <div className="mt-5 rounded-[10px] bg-[#eff8f4] border border-[#d7e1de] px-3.5 py-2.5 flex items-start justify-between gap-3">
        <p className="text-[12px] text-[#142f30] leading-relaxed" style={{ marginTop: 0 }}>
          A valid format does <strong>not</strong> prove an entity exists or is active.
          2026 codes (<code>DC</code>, <code>UW</code>, <code>MR</code>, <code>ME</code>,{' '}
          <code>WR</code>) with years before 2026 show a warning. Verify official records at{' '}
          <a
            href="https://www.mca.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
          >
            mca.gov.in
          </a>
          .
        </p>
      </div>
    </dialog>
  );
}
