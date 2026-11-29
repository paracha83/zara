import { useVoxaStore } from '../../store/voxaStore';

export function ToastBanner() {
  const toast = useVoxaStore((s) => s.toast);
  const clearToast = useVoxaStore((s) => s.clearToast);

  if (!toast) return null;

  const toneStyle =
    toast.tone === 'error'
      ? 'border-error text-error bg-surface-container'
      : toast.tone === 'success'
        ? 'border-accent-skills text-accent-skills bg-surface-container'
        : 'border-outline text-on-primary-container bg-primary-container/90';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 sm:w-max sm:max-w-md flex items-center justify-between gap-gutter-md px-gutter-lg py-gutter-sm border shadow-[0_0_24px_rgba(63,208,224,0.2)] ${toneStyle}`}
    >
      <span className="font-body text-body-md leading-snug">{toast.text}</span>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Dismiss notification"
        className="text-on-surface-variant hover:text-on-surface"
      >
        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
          close
        </span>
      </button>
    </div>
  );
}
