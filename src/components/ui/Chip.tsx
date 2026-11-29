import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  dashed?: boolean;
  children: ReactNode;
}

export function Chip({
  selected = false,
  dashed = false,
  children,
  className = '',
  type = 'button',
  ...rest
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm font-label text-label-md uppercase transition-colors duration-state-change ease-state-change ${
        selected
          ? 'bg-primary text-on-primary border border-outline shadow-[0_0_16px_rgba(63,208,224,0.28)]'
          : dashed
            ? 'bg-surface-container-low border border-dashed border-outline-variant text-on-surface-variant hover:border-outline hover:text-primary'
            : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:border-outline hover:text-on-surface'
      } ${className}`}
      {...rest}
    >
      {selected && (
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          check
        </span>
      )}
      {children}
    </button>
  );
}
