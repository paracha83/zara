import type { ReactNode } from 'react';

interface VoxaBackgroundProps {
  children: ReactNode;
  radialPosition?: string;
  showGrid?: boolean;
  className?: string;
}

export function VoxaBackground({
  children,
  radialPosition = '50%_45%',
  showGrid = true,
  className = '',
}: VoxaBackgroundProps) {
  return (
    <div
      className={`relative min-h-screen overflow-x-hidden bg-surface text-on-surface flex flex-col justify-between selection:bg-primary selection:text-on-primary ${className}`}
    >
      {/* Subtle atmospheric background vignette, drifting specks & perspective grid floor */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at ${radialPosition.replace('_', ' ')}, rgba(63,208,224,0.11), transparent 55%)`,
          }}
        />
        {showGrid && (
          <div className="absolute inset-x-0 bottom-0 h-64 overflow-hidden opacity-60">
            <div className="perspective-grid w-full h-full" />
          </div>
        )}
        <span className="dust-particle absolute top-[22%] left-[18%] w-1 h-1 rounded-full bg-primary/40" />
        <span
          className="dust-particle absolute top-[58%] left-[78%] w-1.5 h-1.5 rounded-full bg-accent-teal/35"
          style={{ animationDelay: '2.1s' }}
        />
        <span
          className="dust-particle absolute top-[35%] left-[62%] w-1 h-1 rounded-full bg-primary/30"
          style={{ animationDelay: '4.2s' }}
        />
      </div>
      {children}
    </div>
  );
}
