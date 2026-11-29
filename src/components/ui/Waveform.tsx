interface WaveformProps {
  active?: boolean;
  level?: number;
  bars?: number;
  className?: string;
}

export function Waveform({
  active = true,
  level = 0.5,
  bars = 6,
  className = '',
}: WaveformProps) {
  const heights = [40, 90, 60, 100, 70, 45];
  return (
    <div
      className={`flex items-center gap-1.5 h-6 ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const base = heights[idx % heights.length];
        const scale = active ? Math.max(0.3, Math.min(1, 0.4 + level * 0.7)) : 0.25;
        return (
          <span
            key={idx}
            className={`w-1 rounded-full ${
              idx % 2 === 0 ? 'bg-primary' : 'bg-accent-teal'
            } ${active ? 'wave-bar' : 'opacity-45'}`}
            style={{
              height: `${Math.round((base / 100) * 24 * scale)}px`,
            }}
          />
        );
      })}
    </div>
  );
}
