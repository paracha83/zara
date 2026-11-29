import { useState } from 'react';
import { HudRing } from './HudRing';

interface HologramBustProps {
  src: string;
  alt: string;
  size?: 'sm' | 'md' | 'lg';
  speaking?: boolean;
  glowColor?: string;
  showPedestal?: boolean;
  dimmed?: boolean;
}

export function HologramBust({
  src,
  alt,
  size = 'md',
  speaking = false,
  glowColor = 'rgba(63, 208, 224, 0.45)',
  showPedestal = true,
  dimmed = false,
}: HologramBustProps) {
  const [imgError, setImgError] = useState(false);

  const imgBox =
    size === 'sm'
      ? 'w-40 h-40 md:w-48 md:h-48'
      : size === 'lg'
        ? 'w-52 h-52 md:w-72 md:h-72'
        : 'w-44 h-44 md:w-56 md:h-56';

  const pedestalWidth =
    size === 'sm' ? 'w-36' : size === 'lg' ? 'w-52' : 'w-44 md:w-48';

  return (
    <div
      className={`flex flex-col items-center justify-center transition-opacity duration-state-change ${
        dimmed ? 'opacity-50 scale-90' : 'opacity-100'
      }`}
    >
      <HudRing size={size} active={speaking} glowColor={glowColor}>
        <div
          className={`relative ${imgBox} rounded-full overflow-hidden flex items-center justify-center ${
            speaking ? 'hologram-breathe' : ''
          }`}
        >
          {!imgError ? (
            <img
              key={src}
              src={src}
              alt={alt}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-top mix-blend-lighten opacity-95"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-primary-container/30 border border-outline/40 rounded-full text-primary">
              <span className="material-symbols-outlined text-display-lg" aria-hidden="true">
                graphic_eq
              </span>
            </div>
          )}
        </div>
      </HudRing>
      {showPedestal && (
        <div
          className={`${pedestalWidth} h-4 -mt-3 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(63,208,224,0.68)_0%,rgba(63,208,224,0.12)_55%,transparent_75%)]`}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
