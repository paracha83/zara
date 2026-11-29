import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HOLOGRAM_LOOKS } from '../../assets/images';
import { BracketButton } from '../../components/ui/BracketButton';
import { HologramBust } from '../../components/ui/HologramBust';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { StepProgress } from '../../components/ui/StepProgress';
import { TopBar } from '../../components/ui/TopBar';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { useVoxaStore } from '../../store/voxaStore';

export function ChooseLookPage() {
  const navigate = useNavigate();
  const draft = useVoxaStore((s) => s.draft);
  const updateDraft = useVoxaStore((s) => s.updateDraft);
  const setOnboardingStep = useVoxaStore((s) => s.setOnboardingStep);

  const currentIdx = Math.max(
    0,
    HOLOGRAM_LOOKS.findIndex((l) => l.id === draft.lookId)
  );
  const prevIdx = (currentIdx - 1 + HOLOGRAM_LOOKS.length) % HOLOGRAM_LOOKS.length;
  const nextIdx = (currentIdx + 1) % HOLOGRAM_LOOKS.length;

  const centerLook = HOLOGRAM_LOOKS[currentIdx];
  const leftLook = HOLOGRAM_LOOKS[prevIdx];
  const rightLook = HOLOGRAM_LOOKS[nextIdx];

  const stepCarousel = (dir: -1 | 1) => {
    const next =
      HOLOGRAM_LOOKS[(currentIdx + dir + HOLOGRAM_LOOKS.length) % HOLOGRAM_LOOKS.length];
    updateDraft({ lookId: next.id });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') stepCarousel(-1);
      if (e.key === 'ArrowRight') stepCarousel(1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleContinue = () => {
    setOnboardingStep(5);
    navigate('/onboarding/name');
  };

  const pronoun = draft.gender === 'male' ? 'his' : 'her';

  return (
    <VoxaBackground radialPosition="50%_48%">
      <TopBar stepLabel="STEP 4 OF 9" />

      <main className="relative z-10 flex-1 w-full max-w-[1200px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col items-center justify-center gap-gutter-lg">
        <div className="text-center flex flex-col items-center gap-gutter-xs">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
            Choose {pronoun} <span className="text-on-surface-variant">look.</span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Same voice, same personality. Only the look changes.
          </p>
        </div>

        {/* 3D-Style Carousel */}
        <div className="w-full flex items-center justify-between gap-gutter-sm md:gap-gutter-lg">
          <button
            type="button"
            onClick={() => stepCarousel(-1)}
            aria-label="Previous look"
            className="inline-flex items-center justify-center w-11 h-11 md:w-12 md:h-12 rounded-full bg-surface-container border border-outline text-primary hover:bg-primary hover:text-on-primary shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              chevron_left
            </span>
          </button>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 items-center gap-gutter-lg">
            {/* Left Dimmed Look (Desktop) */}
            <button
              type="button"
              onClick={() => updateDraft({ lookId: leftLook.id })}
              className="hidden lg:flex flex-col items-center gap-gutter-sm scale-90 opacity-50 hover:opacity-80 transition-opacity"
            >
              <div className="w-40 h-56 rounded-full overflow-hidden flex items-center justify-center">
                <img
                  src={leftLook.url}
                  alt={leftLook.name}
                  className="w-full h-full object-cover object-top mix-blend-lighten"
                />
              </div>
              <div
                className="w-32 h-3 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(63,208,224,0.4)_0%,transparent_75%)]"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-on-surface-variant">
                {leftLook.name}
              </span>
            </button>

            {/* Center Active Look */}
            <div className="flex flex-col items-center gap-gutter-sm">
              <HologramBust
                src={centerLook.url}
                alt={`${centerLook.name} hologram look`}
                size="md"
                speaking
              />
              <div className="text-center flex flex-col items-center gap-1 mt-gutter-xs">
                <span className="font-title text-title-lg text-on-surface">
                  {centerLook.name}
                </span>
                <span className="font-body text-body-md text-on-surface-variant">
                  {centerLook.description}
                </span>
              </div>
            </div>

            {/* Right Dimmed Look (Desktop) */}
            <button
              type="button"
              onClick={() => updateDraft({ lookId: rightLook.id })}
              className="hidden lg:flex flex-col items-center gap-gutter-sm scale-90 opacity-50 hover:opacity-80 transition-opacity"
            >
              <div className="w-40 h-56 rounded-full overflow-hidden flex items-center justify-center">
                <img
                  src={rightLook.url}
                  alt={rightLook.name}
                  className="w-full h-full object-cover object-top mix-blend-lighten"
                />
              </div>
              <div
                className="w-32 h-3 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(63,208,224,0.4)_0%,transparent_75%)]"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-on-surface-variant">
                {rightLook.name}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => stepCarousel(1)}
            aria-label="Next look"
            className="inline-flex items-center justify-center w-11 h-11 md:w-12 md:h-12 rounded-full bg-surface-container border border-outline text-primary hover:bg-primary hover:text-on-primary shrink-0 transition-colors"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              chevron_right
            </span>
          </button>
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm w-full sm:w-auto">
          <BracketButton
            variant="secondary"
            onClick={() => navigate('/onboarding/voice')}
          >
            Back
          </BracketButton>
          <BracketButton onClick={handleContinue}>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              check
            </span>
            <span>Choose This Look</span>
          </BracketButton>
        </div>
      </main>

      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
        <StepProgress currentStep={4} />
        <MusicToggle />
      </footer>
    </VoxaBackground>
  );
}
