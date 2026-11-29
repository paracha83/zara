import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface BracketButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  children: ReactNode;
}

export function BracketButton({
  variant = 'primary',
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}: BracketButtonProps) {
  const variantClasses =
    variant === 'danger'
      ? 'bg-surface-container border border-error text-error hover:bg-error hover:text-on-error'
      : variant === 'secondary'
        ? 'bg-surface-container/60 border border-outline-variant text-on-surface-variant hover:border-outline hover:text-on-surface'
        : 'bg-primary-container/60 border border-outline text-on-primary-container hover:bg-primary hover:text-on-primary';

  return (
    <button
      type={type}
      disabled={disabled}
      className={`relative inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-none font-label text-label-lg uppercase tracking-widest transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-45 disabled:pointer-events-none ${variantClasses} ${className}`}
      {...rest}
    >
      {variant === 'primary' && (
        <>
          <span
            className="pointer-events-none absolute -top-px -left-px w-2.5 h-2.5 border-t-2 border-l-2 border-primary"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute -top-px -right-px w-2.5 h-2.5 border-t-2 border-r-2 border-primary"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute -bottom-px -left-px w-2.5 h-2.5 border-b-2 border-l-2 border-primary"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute -bottom-px -right-px w-2.5 h-2.5 border-b-2 border-r-2 border-primary"
            aria-hidden="true"
          />
        </>
      )}
      {children}
    </button>
  );
}
