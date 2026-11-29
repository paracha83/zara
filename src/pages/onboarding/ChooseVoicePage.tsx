import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BracketButton } from '../../components/ui/BracketButton';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { StepProgress } from '../../components/ui/StepProgress';
import { TopBar } from '../../components/ui/TopBar';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { Waveform } from '../../components/ui/Waveform';
import { getVoicesForGender } from '../../features/characters/voiceCatalog';
import { playVoiceClip, stopActiveTtsAudio } from '../../features/voice/audioClient';
import { useVoxaStore } from '../../store/voxaStore';
import type { CharacterGender } from '../../types/database';

export function ChooseVoicePage() {
  const navigate = useNavigate();
  const draft = useVoxaStore((s) => s.draft);
  const updateDraft = useVoxaStore((s) => s.updateDraft);
  const setOnboardingStep = useVoxaStore((s) => s.setOnboardingStep);
  const showToast = useVoxaStore((s) => s.showToast);

  const [previewingVoice, setPreviewingVoice] = useState<string | null>(null);
  const availableVoices = getVoicesForGender(draft.gender);

  const selectGender = (gender: CharacterGender) => {
    const valid = getVoicesForGender(gender);
    updateDraft({
      gender,
      voiceName: valid.includes(draft.voiceName) ? draft.voiceName : valid[0],
    });
  };

  const handlePreview = async (voiceName: string) => {
    setPreviewingVoice(voiceName);
    const res = await playVoiceClip({
      text: `السلام علیکم! میں ${voiceName} ہوں، ووکسا میں آپ کی ساتھی۔ جب بھی دل چاہے، ہم آرام سے بات کر سکتے ہیں یا ساتھ مل کر کچھ نیا بنا سکتے ہیں۔`,
      voiceName,
      style: 'Warm, natural conversational Pakistani Urdu tone',
      languageStyle: 'urdu',
    });
    setPreviewingVoice(null);
    if (!res.usedServerTts && res.error) {
      showToast(res.error, 'error');
    }
  };

  const handleContinue = () => {
    stopActiveTtsAudio();
    setOnboardingStep(4);
    navigate('/onboarding/look');
  };

  return (
    <VoxaBackground radialPosition="50%_40%" showGrid={false}>
      <TopBar stepLabel="STEP 3 OF 9" />

      <main className="relative z-10 flex-1 w-full max-w-[960px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col items-center justify-center gap-gutter-lg">
        <div className="text-center flex flex-col items-center gap-gutter-xs">
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface">
            Choose how <span className="text-on-surface-variant">I sound.</span>
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Same personality, only the voice changes.
          </p>
        </div>

        {/* Two Large Selectable Holographic Cards: FEMALE & MALE */}
        <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          {(['female', 'male'] as const).map((g) => {
            const isSelected = draft.gender === g;
            const label = g === 'female' ? 'Female' : 'Male';
            const defaultVoice = getVoicesForGender(g)[0];
            const previewTarget = isSelected ? draft.voiceName : defaultVoice;
            return (
              <div
                key={g}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => selectGender(g)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectGender(g);
                  }
                }}
                className={`relative p-gutter-lg md:p-gutter-xl rounded-sm flex flex-col items-center gap-gutter-md cursor-pointer transition-all duration-state-change border ${
                  isSelected
                    ? 'bg-primary-container/35 border-outline shadow-[0_0_24px_rgba(63,208,224,0.16)]'
                    : 'bg-surface-container/70 border-outline-variant hover:border-outline'
                }`}
              >
                {isSelected && (
                  <span
                    className="material-symbols-outlined text-primary text-title-lg absolute top-gutter-md right-gutter-md"
                    aria-hidden="true"
                  >
                    check_circle
                  </span>
                )}
                <div
                  className={`w-20 h-20 md:w-24 md:h-24 rounded-full border flex items-center justify-center ${
                    isSelected
                      ? 'border-outline/70 bg-surface-container'
                      : 'border-outline-variant bg-surface-container-low'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-display-lg-mobile md:text-display-lg ${
                      isSelected ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {g === 'female' ? 'face_3' : 'face_6'}
                  </span>
                </div>
                <span
                  className={`font-headline text-headline-md tracking-wider uppercase ${
                    isSelected ? 'text-on-surface' : 'text-on-surface-variant'
                  }`}
                >
                  {label}
                </span>
                <Waveform
                  active={previewingVoice === previewTarget || isSelected}
                  level={previewingVoice === previewTarget ? 0.9 : 0.4}
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    selectGender(g);
                    void handlePreview(previewTarget);
                  }}
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs border font-label text-label-md uppercase transition-colors ${
                    isSelected
                      ? 'border-outline bg-surface-container text-primary hover:bg-primary hover:text-on-primary'
                      : 'border-outline-variant bg-surface-container-low text-on-surface-variant hover:border-outline hover:text-primary'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {previewingVoice === previewTarget ? 'graphic_eq' : 'play_arrow'}
                  </span>
                  {previewingVoice === previewTarget ? 'Playing…' : 'Preview voice'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Horizontal List of 4 Gender-Filtered Voice Chips */}
        <div
          className="flex flex-wrap items-center justify-center gap-gutter-sm md:gap-gutter-md"
          role="group"
          aria-label={`${draft.gender} voices`}
        >
          {availableVoices.map((voice) => {
            const active = draft.voiceName === voice;
            return (
              <button
                key={voice}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  updateDraft({ voiceName: voice });
                  void handlePreview(voice);
                }}
                className={`inline-flex items-center gap-gutter-sm px-gutter-lg py-gutter-sm font-label text-label-md uppercase border transition-colors ${
                  active
                    ? 'bg-primary-container/60 border-outline text-on-primary-container shadow-[0_0_16px_rgba(63,208,224,0.2)]'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant hover:border-outline hover:text-on-surface'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-title-md ${
                    active ? 'text-primary' : ''
                  }`}
                  aria-hidden="true"
                >
                  {previewingVoice === voice ? 'graphic_eq' : 'play_circle'}
                </span>
                {voice}
              </button>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm w-full sm:w-auto">
          <BracketButton
            variant="secondary"
            onClick={() => navigate('/onboarding/signup')}
          >
            Back
          </BracketButton>
          <BracketButton onClick={handleContinue}>
            <span>Choose This Voice</span>
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              check
            </span>
          </BracketButton>
        </div>
      </main>

      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
        <StepProgress currentStep={3} />
        <MusicToggle />
      </footer>
    </VoxaBackground>
  );
}
