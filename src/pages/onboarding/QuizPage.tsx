import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { BracketButton } from '../../components/ui/BracketButton';
import { HologramBust } from '../../components/ui/HologramBust';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { OptionCard } from '../../components/ui/OptionCard';
import { StepProgress } from '../../components/ui/StepProgress';
import { TopBar } from '../../components/ui/TopBar';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { QUIZ_QUESTIONS } from '../../features/onboarding/steps';
import { useVoxaStore } from '../../store/voxaStore';

export function QuizPage() {
  const navigate = useNavigate();
  const draft = useVoxaStore((s) => s.draft);
  const profile = useVoxaStore((s) => s.profile);
  const characters = useVoxaStore((s) => s.characters);
  const updateDraft = useVoxaStore((s) => s.updateDraft);
  const setOnboardingStep = useVoxaStore((s) => s.setOnboardingStep);

  const [qIndex, setQIndex] = useState(0);
  const currentQ = QUIZ_QUESTIONS[qIndex];
  const nextQ = QUIZ_QUESTIONS[qIndex + 1];
  const selectedAnswer = draft.quizAnswers[currentQ.id];

  const activeChar =
    characters.find((c) => c.id === profile.active_character_id) ||
    characters.find((c) => !c.is_system) ||
    characters[0];
  const assistantName = activeChar?.name || draft.assistantName || 'Zara';

  const handleSelectOption = (option: string) => {
    updateDraft({
      quizAnswers: {
        ...draft.quizAnswers,
        [currentQ.id]: option,
      },
    });
  };

  const handleNext = () => {
    if (qIndex < QUIZ_QUESTIONS.length - 1) {
      setQIndex(qIndex + 1);
      return;
    }
    setOnboardingStep(8);
    navigate('/onboarding/mic');
  };

  const handleBack = () => {
    if (qIndex > 0) {
      setQIndex(qIndex - 1);
      return;
    }
    navigate('/onboarding/intro');
  };

  return (
    <VoxaBackground radialPosition="72%_48%" showGrid={false}>
      <TopBar stepLabel={`STEP 7 OF 9 — ${currentQ.numberLabel}`} />

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        {/* Left Column: Question + Options + Switcher */}
        <section className="lg:col-span-7 flex flex-col items-start gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            {QUIZ_QUESTIONS.map((q, idx) => {
              const isActive = idx === qIndex;
              const shortTag =
                idx === 0 ? 'Q1 of 3' : idx === 1 ? 'Q2: "I\'m fine"' : 'Q3: Stress';
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setQIndex(idx)}
                  className={`px-gutter-md py-1 font-label text-label-sm uppercase border transition-colors ${
                    isActive
                      ? 'bg-primary text-on-primary border-outline'
                      : 'bg-surface-container border-outline-variant text-on-surface-variant hover:border-outline'
                  }`}
                >
                  {shortTag}
                </button>
              );
            })}
          </div>

          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
            {currentQ.headlineStart}{' '}
            <span className="text-on-surface-variant">{currentQ.headlineDim}</span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            {currentQ.subtext}
          </p>

          {/* 4 Stacked Option Cards */}
          <div className="w-full max-w-xl flex flex-col gap-gutter-sm pt-gutter-xs">
            {currentQ.options.map((option) => (
              <OptionCard
                key={option}
                label={option}
                selected={selectedAnswer === option}
                dimmed={Boolean(selectedAnswer) && selectedAnswer !== option}
                onSelect={() => handleSelectOption(option)}
              />
            ))}
          </div>

          {/* Next Question Preview Card */}
          {nextQ && (
            <div className="w-full max-w-xl bg-surface-container/60 border border-outline-variant p-gutter-md rounded-sm mt-gutter-xs flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-primary uppercase">
                NEXT — {nextQ.numberLabel}
              </span>
              <p className="font-body text-body-md text-on-surface">
                {nextQ.headlineStart} {nextQ.headlineDim}
              </p>
              <p className="font-label text-label-sm text-on-surface-variant">
                {nextQ.options.join(' · ')}
              </p>
            </div>
          )}

          <div className="flex items-center gap-gutter-md pt-gutter-sm">
            <BracketButton variant="secondary" onClick={handleBack}>
              Back
            </BracketButton>
            <BracketButton onClick={handleNext} disabled={!selectedAnswer}>
              <span>
                {qIndex < QUIZ_QUESTIONS.length - 1 ? 'Next question' : 'Continue'}
              </span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </BracketButton>
          </div>
        </section>

        {/* Right Column: Hologram in HUD Ring + Spoken Caption */}
        <section className="lg:col-span-5 flex flex-col items-center justify-center gap-gutter-md text-center">
          <HologramBust
            src={getCharacterImage(activeChar?.look_id || draft.lookId, assistantName)}
            alt={`${assistantName} holographic AI bust`}
            size="md"
          />
          <p className="font-body text-body-md text-on-surface-variant max-w-xs">
            {currentQ.caption}
          </p>
        </section>
      </main>

      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
        <StepProgress currentStep={7} />
        <MusicToggle />
      </footer>
    </VoxaBackground>
  );
}
