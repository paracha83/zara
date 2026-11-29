import { useEffect, useState } from 'react';

export function OfflineBanner() {
  const [offline, setOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="alert"
      className="relative z-50 w-full bg-surface-container border-b border-error px-gutter-md py-gutter-xs text-center font-label text-label-sm text-error uppercase"
    >
      Offline — check your connection to resume VOXA voice services
    </div>
  );
}
