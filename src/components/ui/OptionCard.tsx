interface OptionCardProps {
  label: string;
  selected: boolean;
  dimmed?: boolean;
  onSelect: () => void;
}

export function OptionCard({
  label,
  selected,
  dimmed = false,
  onSelect,
}: OptionCardProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`w-full flex items-center justify-between px-gutter-lg py-gutter-md rounded-sm border text-left transition-all duration-state-change ${
        selected
          ? 'bg-primary-container/45 border-outline shadow-[0_0_18px_rgba(63,208,224,0.18)]'
          : dimmed
            ? 'bg-surface-container-low/50 border-outline-variant/60 opacity-55 hover:opacity-100 hover:border-outline'
            : 'bg-surface-container-low/75 border-outline-variant hover:border-outline'
      }`}
    >
      <span
        className={`font-title text-title-md ${
          selected ? 'text-on-surface' : 'text-on-surface-variant'
        }`}
      >
        {label}
      </span>
      {selected ? (
        <span
          className="material-symbols-outlined text-primary text-title-lg"
          style={{ fontVariationSettings: "'FILL' 1" }}
          aria-hidden="true"
        >
          check_circle
        </span>
      ) : (
        <span
          className="w-5 h-5 rounded-full border border-outline-variant shrink-0"
          aria-hidden="true"
        />
      )}
    </button>
  );
}
