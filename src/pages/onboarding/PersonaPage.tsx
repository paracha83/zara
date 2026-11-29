import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { BracketButton } from '../../components/ui/BracketButton';
import { Chip } from '../../components/ui/Chip';
import { HologramBust } from '../../components/ui/HologramBust';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { StepProgress } from '../../components/ui/StepProgress';
import { TopBar } from '../../components/ui/TopBar';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { validateAssistantAge } from '../../features/onboarding/steps';
import { useVoxaStore } from '../../store/voxaStore';

const AGE_PRESETS = [21, 24, 27, 31];
const VIBES = ['Calm', 'Playful', 'Caring', 'Professional', 'Poetic'];

export function PersonaPage() {
  const navigate = useNavigate();
  const draft = useVoxaStore((s) => s.draft);
  const updateDraft = useVoxaStore((s) => s.updateDraft);

  const isPreset = AGE_PRESETS.includes(draft.age);
  const [customAgeMode, setCustomAgeMode] = useState(!isPreset);
  const [customAgeText, setCustomAgeText] = useState(isPreset ? '' : String(draft.age));
  const [ageError, setAgeError] = useState('');

  const assistantDisplayName =
    (draft.assistantName.trim() || 'Zara').charAt(0).toUpperCase() +
    (draft.assistantName.trim() || 'Zara').slice(1).toLowerCase();

  const pronoun = draft.gender === 'male' ? 'His' : 'Her';

  const handleSelectAge = (age: number) => {
    setCustomAgeMode(false);
    setAgeError('');
    updateDraft({ age });
  };

  const handleContinue = () => {
    if (customAgeMode) {
      const parsed = Number(customAgeText);
      if (!validateAssistantAge(parsed)) {
        setAgeError('Assistant age must be between 18 and 99.');
        return;
      }
      updateDraft({ age: parsed });
    }
    setAgeError('');
    navigate('/onboarding/nickname');
  };

  return (
    <VoxaBackground radialPosition="28%_50%" showGrid={false}>
      <TopBar stepLabel={`${assistantDisplayName.toUpperCase()} PROFILE`} />

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-section grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        <section className="lg:col-span-5 flex flex-col items-center justify-center">
          <HologramBust
            src={getCharacterImage(draft.lookId, assistantDisplayName)}
            alt={`${assistantDisplayName} holographic AI bust`}
            size="lg"
          />
        </section>

        <section className="lg:col-span-7 flex flex-col items-start gap-gutter-lg">
          <span className="font-label text-label-md text-primary uppercase">
            PERSONALITY &amp; AGE
          </span>

          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            Aur meri umar?{' '}
            <span className="text-on-surface-variant">Tum hi chun lo.</span>
          </h1>

          {/* Age Chips */}
          <div className="w-full flex flex-col gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface-variant">
              {pronoun} age — choose one, or write your own
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {AGE_PRESETS.map((preset) => (
                <Chip
                  key={preset}
                  selected={!customAgeMode && draft.age === preset}
                  onClick={() => handleSelectAge(preset)}
                  className="tabular-nums"
                >
                  {preset}
                </Chip>
              ))}
              <Chip
                dashed
                selected={customAgeMode}
                onClick={() => {
                  setCustomAgeMode(true);
                  setAgeError('');
                }}
              >
                other
              </Chip>
            </div>
            {customAgeMode && (
              <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                <label htmlFor="custom-age-input" className="sr-only">
                  Custom assistant age (18 to 99)
                </label>
                <input
                  id="custom-age-input"
                  type="number"
                  min={18}
                  max={99}
                  value={customAgeText}
                  onChange={(e) => {
                    setCustomAgeText(e.target.value);
                    setAgeError('');
                  }}
                  placeholder="Enter age (18+)"
                  className="w-40 bg-surface-container border border-outline px-gutter-md py-gutter-sm font-label text-label-md text-on-surface tabular-nums focus:outline-none"
                />
                {ageError && (
                  <span className="font-body text-body-md text-error" role="alert">
                    {ageError}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Vibe Chips */}
          <div className="w-full flex flex-col gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface-variant">
              {pronoun} vibe
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {VIBES.map((vibe) => (
                <Chip
                  key={vibe}
                  selected={draft.vibe === vibe}
                  onClick={() => updateDraft({ vibe })}
                >
                  {vibe}
                </Chip>
              ))}
            </div>
          </div>

          {/* Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm w-full sm:w-auto">
            <BracketButton
              variant="secondary"
              onClick={() => navigate('/onboarding/name')}
            >
              Back
            </BracketButton>
            <BracketButton onClick={handleContinue}>
              <span>Continue</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </BracketButton>
          </div>
        </section>
      </main>

      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
        <StepProgress currentStep={5} />
        <MusicToggle />
      </footer>
    </VoxaBackground>
  );
}
