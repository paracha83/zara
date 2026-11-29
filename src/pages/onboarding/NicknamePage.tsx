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
import { useVoxaStore } from '../../store/voxaStore';

export function NicknamePage() {
  const navigate = useNavigate();
  const draft = useVoxaStore((s) => s.draft);
  const profile = useVoxaStore((s) => s.profile);
  const updateDraft = useVoxaStore((s) => s.updateDraft);
  const confirmAssistantCharacterFromDraft = useVoxaStore(
    (s) => s.confirmAssistantCharacterFromDraft
  );
  const setOnboardingStep = useVoxaStore((s) => s.setOnboardingStep);

  const userName = draft.displayName.trim() || profile.display_name || 'Aarav';
  const presets = Array.from(
    [userName, 'Boss', 'Dost', 'Yaar']
      .reduce<Map<string, string>>((acc, label) => {
        const clean = label.trim();
        const key = clean.toLowerCase();
        if (clean && !acc.has(key)) acc.set(key, clean);
        return acc;
      }, new Map())
      .values()
  ).slice(0, 3);
  const currentVal = draft.callsUserBy || userName;
  const isCustom = !presets.some((p) => p.toLowerCase() === currentVal.toLowerCase());
  const [customInput, setCustomInput] = useState(isCustom ? currentVal : '');

  const assistantDisplayName =
    (draft.assistantName.trim() || 'Zara').charAt(0).toUpperCase() +
    (draft.assistantName.trim() || 'Zara').slice(1).toLowerCase();

  const pronoun = draft.gender === 'male' ? 'he' : 'she';

  const handleDone = () => {
    const finalNickname =
      (customInput.trim() ? customInput.trim() : draft.callsUserBy) || userName;
    updateDraft({ callsUserBy: finalNickname });
    confirmAssistantCharacterFromDraft();
    setOnboardingStep(6);
    navigate('/onboarding/intro');
  };

  return (
    <VoxaBackground radialPosition="30%_50%" showGrid={false}>
      <TopBar stepLabel="NICKNAME" />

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
            {assistantDisplayName.toUpperCase()} PERSONALIZATION
          </span>

          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            Aur main tumhein kya bulaun?{' '}
            <span className="text-on-surface-variant block">
              Pick something that feels natural.
            </span>
          </h1>

          <div className="w-full flex flex-col gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface-variant">
              What {pronoun} calls you — choose one, or write your own
            </span>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              {presets.map((preset) => (
                <Chip
                  key={preset}
                  selected={!customInput.trim() && currentVal === preset}
                  onClick={() => {
                    setCustomInput('');
                    updateDraft({ callsUserBy: preset });
                  }}
                >
                  {preset}
                </Chip>
              ))}
              <div className="inline-flex items-center bg-surface-container-low border border-dashed border-outline-variant focus-within:border-outline px-gutter-md py-gutter-xs">
                <label htmlFor="custom-nickname" className="sr-only">
                  Custom nickname
                </label>
                <input
                  id="custom-nickname"
                  type="text"
                  value={customInput}
                  onChange={(e) => {
                    setCustomInput(e.target.value);
                    if (e.target.value.trim()) {
                      updateDraft({ callsUserBy: e.target.value.trim() });
                    }
                  }}
                  placeholder="Custom nickname..."
                  className="w-40 bg-transparent border-0 p-0 font-label text-label-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm w-full sm:w-auto">
            <BracketButton
              variant="secondary"
              onClick={() => navigate('/onboarding/persona')}
            >
              Back
            </BracketButton>
            <BracketButton onClick={handleDone}>
              <span>Done</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                check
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
