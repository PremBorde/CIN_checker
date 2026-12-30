import { BookIcon, BrandMark } from './Icons';

interface HeaderProps {
  onOpenGuide: () => void;
}

export function Header({ onOpenGuide }: HeaderProps) {
  return (
    <header>
      <nav aria-label="Primary">
        <div className="brand">
          <BrandMark />
          <span>CIN Checker</span>
        </div>
        <button type="button" id="guide-btn" onClick={onOpenGuide}>
          <BookIcon />
          <span>Format guide</span>
        </button>
      </nav>
    </header>
  );
}
