import type { ReactNode } from 'react';

interface HudRingProps {
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  glowColor?: string;
  children: ReactNode;
}

const SIZE_MAP = {
  sm: { box: 'w-52 h-52 md:w-64 md:h-64', view: 256, r1: 120, r2: 108 },
  md: { box: 'w-60 h-60 md:w-72 md:h-72', view: 288, r1: 136, r2: 122 },
  lg: { box: 'w-64 h-64 md:w-[360px] md:h-[360px]', view: 360, r1: 172, r2: 154 },
};

export function HudRing({
  size = 'md',
  active = false,
  glowColor = 'rgba(63,208,224,0.35)',
  children,
}: HudRingProps) {
  const cfg = SIZE_MAP[size];
  const center = cfg.view / 2;

  return (
    <div
      className={`relative ${cfg.box} flex items-center justify-center`}
      style={
        active
          ? { filter: `drop-shadow(0 0 24px ${glowColor})` }
          : undefined
      }
    >
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full opacity-80"
        viewBox={`0 0 ${cfg.view} ${cfg.view}`}
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx={center}
          cy={center}
          r={cfg.r1}
          stroke="#3FD0E0"
          strokeWidth="1"
          strokeOpacity={active ? '0.65' : '0.35'}
          strokeDasharray="3 6"
        />
        <circle
          cx={center}
          cy={center}
          r={cfg.r2}
          stroke="#5EEAD4"
          strokeWidth="1"
          strokeOpacity={active ? '0.45' : '0.25'}
        />
        <path
          d={`M${center} 4 V18 M${center} ${cfg.view - 18} V${cfg.view - 4} M4 ${center} H18 M${cfg.view - 18} ${center} H${cfg.view - 4}`}
          stroke="#3FD0E0"
          strokeWidth="1.5"
        />
      </svg>
      {children}
    </div>
  );
}
