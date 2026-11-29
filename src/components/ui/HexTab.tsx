interface HexTabProps {
  label: string;
  accent: 'memory' | 'skills' | 'character' | 'settings';
  align?: 'left' | 'right';
  badgeDot?: boolean;
  onClick?: () => void;
}

const ACCENT_STYLES: Record<
  HexTabProps['accent'],
  { border: string; text: string; dot: string }
> = {
  memory: {
    border: 'border-outline/70 hover:bg-primary-container/50',
    text: 'text-primary',
    dot: 'bg-primary',
  },
  skills: {
    border: 'border-accent-skills/70 hover:bg-surface-container-high',
    text: 'text-accent-skills',
    dot: 'bg-accent-skills',
  },
  character: {
    border: 'border-accent-character/70 hover:bg-surface-container-high',
    text: 'text-accent-character',
    dot: 'bg-accent-character',
  },
  settings: {
    border: 'border-accent-settings/60 hover:bg-surface-container-high',
    text: 'text-accent-settings',
    dot: 'bg-accent-settings',
  },
};

export function HexTab({
  label,
  accent,
  align = 'left',
  badgeDot = false,
  onClick,
}: HexTabProps) {
  const styles = ACCENT_STYLES[accent];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`hex-tab relative bg-surface-container border px-gutter-md py-gutter-sm flex items-center gap-gutter-sm transition-colors duration-state-change ${
        align === 'right' ? 'lg:justify-end justify-center' : 'lg:justify-start justify-center'
      } ${styles.border}`}
    >
      {align === 'left' && (
        <span className={`w-2 h-2 rounded-full shrink-0 ${styles.dot}`} aria-hidden="true" />
      )}
      <span className={`font-label text-label-md uppercase ${styles.text}`}>
        {label}
      </span>
      {align === 'right' && (
        <span className={`w-2 h-2 rounded-full shrink-0 ${styles.dot}`} aria-hidden="true" />
      )}
      {badgeDot && (
        <span
          className="ml-1 w-2 h-2 rounded-full bg-accent-skills animate-pulse"
          aria-label="Update available"
        />
      )}
    </button>
  );
}
