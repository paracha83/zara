import type { InputHTMLAttributes } from 'react';

interface BracketInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  srOnlyLabel?: boolean;
  error?: string;
}

export function BracketInput({
  id,
  label,
  srOnlyLabel = false,
  error,
  className = '',
  ...rest
}: BracketInputProps) {
  return (
    <div className="flex flex-col gap-gutter-xs w-full">
      <label
        htmlFor={id}
        className={
          srOnlyLabel
            ? 'sr-only'
            : 'font-label text-label-sm text-primary uppercase'
        }
      >
        {label}
      </label>
      <div
        className={`relative bg-surface-container/80 border p-gutter-xs transition-colors duration-state-change ${
          error ? 'border-error' : 'border-outline focus-within:border-primary'
        }`}
      >
        <span
          className="pointer-events-none absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 border-primary"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -top-px -right-px w-3 h-3 border-t-2 border-r-2 border-primary"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -bottom-px -left-px w-3 h-3 border-b-2 border-l-2 border-primary"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 border-primary"
          aria-hidden="true"
        />
        <input
          id={id}
          className={`w-full bg-transparent border-0 px-gutter-md py-gutter-sm font-title text-title-lg text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0 ${className}`}
          {...rest}
        />
      </div>
      {error && (
        <p className="font-body text-body-md text-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
