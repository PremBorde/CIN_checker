import type { ValidationStatus } from '../types/validation';

interface IconProps {
  className?: string;
}

export function BrandMark() {
  return (
    <svg
      className="brand-mark"
      viewBox="0 0 36 36"
      width="32"
      height="32"
      aria-hidden="true"
      fill="none"
    >
      <rect width="36" height="36" rx="9" fill="#006751" />
      <path
        d="M23.5 11.5A9 9 0 1 0 23.5 24.5"
        stroke="#ffffff"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <path
        d="M16.5 18.2l3.2 3.2 6.8-7.1"
        stroke="#6ce0b8"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BookIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 4.5A2.5 2.5 0 0 1 5.5 2H17v15H5.5A2.5 2.5 0 0 0 3 19.5V4.5Z" />
      <path d="M3 17a2.5 2.5 0 0 1 2.5-2.5H17" />
    </svg>
  );
}

export function FileTextIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="15"
      height="15"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 3h7l3 3v11H5V3Z" />
      <path d="M8 9h4M8 12.5h4" />
    </svg>
  );
}

export function TrashIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="15"
      height="15"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 6h12M8 6V4h4v2M6 6l1 11h6l1-11" />
    </svg>
  );
}

export function ClipboardIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="15"
      height="15"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="6" y="4" width="10" height="13" rx="1.5" />
      <path d="M4 13V5.5A1.5 1.5 0 0 1 5.5 4H6" />
      <path d="M8.5 4V3a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

export function LockIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="16"
      height="16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4" y="9" width="12" height="8" rx="2" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </svg>
  );
}

export function CheckIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="18"
      height="18"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m4.5 10.5 3.5 3.5 7.5-8" />
    </svg>
  );
}

export function DownloadIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="15"
      height="15"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 3v9m0 0-3.5-3.5M10 12l3.5-3.5M4 16h12" />
    </svg>
  );
}

export function InfoIcon({ className = 'icon' }: IconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 20 20"
      width="16"
      height="16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="10" cy="10" r="8" />
      <path d="M10 9v5M10 6.5h.01" />
    </svg>
  );
}

export function StatusIcon({ status }: { status: ValidationStatus }) {
  const hasWarningStyle = status === 'structurally-valid';
  const isInvalid = status === 'invalid';

  return (
    <svg
      className="icon"
      viewBox="0 0 20 20"
      width="14"
      height="14"
      aria-hidden="true"
    >
      {hasWarningStyle ? (
        <path
          fill="currentColor"
          d="M8.57 3.22 1.82 15.1A1.65 1.65 0 0 0 3.25 17.5h13.5a1.65 1.65 0 0 0 1.43-2.4L11.43 3.22a1.65 1.65 0 0 0-2.86 0ZM10 7.25a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0V8a.75.75 0 0 1 .75-.75Zm0 7.25a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z"
        />
      ) : isInvalid ? (
        <path
          fill="currentColor"
          d="M10 1.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5ZM7.28 6.22a.75.75 0 0 1 1.06 0L10 7.88l1.66-1.66a.75.75 0 1 1 1.06 1.06L11.06 8.94l1.66 1.66a.75.75 0 1 1-1.06 1.06L10 10l-1.66 1.66a.75.75 0 1 1-1.06-1.06l1.66-1.66-1.66-1.66a.75.75 0 0 1 0-1.06Z"
        />
      ) : (
        <path
          fill="currentColor"
          d="M10 1.75a8.25 8.25 0 1 0 0 16.5 8.25 8.25 0 0 0 0-16.5Zm3.53 6.53-4.25 4.25a.75.75 0 0 1-1.06 0l-2-2a.75.75 0 1 1 1.06-1.06l1.47 1.47 3.72-3.72a.75.75 0 1 1 1.06 1.06Z"
        />
      )}
    </svg>
  );
}
