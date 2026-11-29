import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface TopBarProps {
  brandTitle?: string;
  stepLabel?: string;
  rightSlot?: ReactNode;
}

export function TopBar({
  brandTitle = 'VOXA',
  stepLabel,
  rightSlot,
}: TopBarProps) {
  return (
    <header className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg flex items-center justify-between gap-gutter-md">
      <Link to="/" className="flex items-center gap-gutter-sm group">
        <span className="inline-flex items-center justify-center w-8 h-8 border border-outline bg-primary-container/50 text-primary">
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            graphic_eq
          </span>
        </span>
        <span className="font-headline text-headline-md tracking-wider text-on-surface group-hover:text-primary transition-colors">
          {brandTitle}
        </span>
      </Link>

      {rightSlot ?? (
        stepLabel ? (
          <span className="font-label text-label-md text-primary uppercase">
            {stepLabel}
          </span>
        ) : null
      )}
    </header>
  );
}
