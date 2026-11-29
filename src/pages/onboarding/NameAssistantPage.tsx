import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { BracketButton } from '../../components/ui/BracketButton';
import { BracketInput } from '../../components/ui/BracketInput';
import { HologramBust } from '../../components/ui/HologramBust';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { StepProgress } from '../../components/ui/StepProgress';
import { TopBar } from '../../components/ui/TopBar';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { useVoxaStore } from '../../store/voxaStore';

export function NameAssistantPage() {
  const navigate = useNavigate();
  const draft = useVoxaStore((s) => s.draft);
  const updateDraft = useVoxaStore((s) => s.updateDraft);
  const [name, setName] = useState(draft.assistantName || 'ZARA');
  const [error, setError] = useState('');

  const formattedLabel =
    (name.trim() || 'Zara').charAt(0).toUpperCase() +
    (name.trim() || 'Zara').slice(1).toLowerCase();

  const pronounObj = draft.gender === 'male' ? 'him' : 'her';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || name.trim().length < 2) {
      setError('Please enter a name (at least 2 characters).');
      return;
    }
    setError('');
    updateDraft({ assistantName: name.trim() });
    navigate('/onboarding/persona');
  };

  return (
    <VoxaBackground radialPosition="30%_50%" showGrid={false}>
      <TopBar stepLabel="STEP 5 OF 9" />

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-section grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        <section className="lg:col-span-6 flex flex-col items-center justify-center">
          <HologramBust
            src={getCharacterImage(draft.lookId, formattedLabel)}
            alt={`${formattedLabel} holographic AI bust`}
            size="lg"
          />
        </section>

        <section className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
          <span className="font-label text-label-md text-primary uppercase">
            STEP 5 OF 9
          </span>

          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            Ek baat... abhi mera koi naam nahi hai.{' '}
            <span className="text-on-surface-variant">Tum rakh do na?</span>
          </h1>

          <form onSubmit={handleSubmit} className="w-full max-w-md flex flex-col gap-gutter-md">
            <BracketInput
              id="assistant-name"
              label="Assistant name"
              srOnlyLabel
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ZARA"
              error={error}
              className="font-headline text-headline-md tracking-widest uppercase"
            />
            <p className="font-body text-body-md text-on-surface-variant">
              Any name you like. You will call {pronounObj} by this name.
            </p>

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm w-full sm:w-auto">
              <BracketButton
                variant="secondary"
                onClick={() => navigate('/onboarding/look')}
              >
                Back
              </BracketButton>
              <BracketButton type="submit">
                <span>Continue with {formattedLabel}</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </BracketButton>
            </div>
          </form>
        </section>
      </main>

      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
        <StepProgress currentStep={5} />
        <MusicToggle />
      </footer>
    </VoxaBackground>
  );
}
