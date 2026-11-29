import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { BracketButton } from '../../components/ui/BracketButton';
import { HologramBust } from '../../components/ui/HologramBust';
import { KaraokeText } from '../../components/ui/KaraokeText';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { StepProgress } from '../../components/ui/StepProgress';
import { TopBar } from '../../components/ui/TopBar';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { Waveform } from '../../components/ui/Waveform';
import { playVoiceClip, stopActiveTtsAudio } from '../../features/voice/audioClient';
import { useVoxaStore } from '../../store/voxaStore';

export function IntroPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const profile = useVoxaStore((s) => s.profile);
  const draft = useVoxaStore((s) => s.draft);
  const characters = useVoxaStore((s) => s.characters);
  const setOnboardingStep = useVoxaStore((s) => s.setOnboardingStep);
  const completeOnboarding = useVoxaStore((s) => s.completeOnboarding);
  const showToast = useVoxaStore((s) => s.showToast);

  const activeChar =
    characters.find((c) => c.id === profile.active_character_id) ||
    characters.find((c) => !c.is_system) ||
    characters[0];

  const assistantName = activeChar?.name || draft.assistantName || 'Zara';
  const userCallName = profile.calls_user_by || draft.callsUserBy || profile.display_name || 'Aarav';
  const voiceName = activeChar?.voice_name || draft.voiceName || 'Kore';
  const lookId = activeChar?.look_id || draft.lookId;

  const isMicStep = location.pathname === '/onboarding/mic';
  const isReadyStep = location.pathname === '/onboarding/ready';

  const [isSpeaking, setIsSpeaking] = useState(!isMicStep && !isReadyStep);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [micState, setMicState] = useState<'idle' | 'granted' | 'denied'>('idle');

  const languageStyle = activeChar?.language_style || 'mix';
  const speakingSpeed = (activeChar?.speaking_speed || 1) * (profile.voice_speed || 1);

  const introLine =
    languageStyle === 'english'
      ? `"Hey ${userCallName}, I'm ${assistantName}—your voice companion. Ready whenever you want to talk, think, or build."`
      : `"Assalam-o-Alaikum ${userCallName}, main ${assistantName} hoon—aap ki voice companion. Jab bhi baat karni ho, sochna ho, ya kuch banana ho, main hazir hoon."`;

  const spokenIntroText =
    languageStyle === 'english'
      ? `Hey ${userCallName}, I'm ${assistantName}, your voice companion. Ready whenever you want to talk, think, or build.`
      : `السلام علیکم ${userCallName}، میں ${assistantName} ہوں — آپ کی وائس ساتھی۔ جب بھی دل چاہے بات کریں، سوچیں، یا کچھ نیا بنائیں، میں یہیں ہوں۔`;

  const triggerIntroVoice = async () => {
    setAudioError(null);
    setIsSpeaking(true);
    const res = await playVoiceClip({
      text: spokenIntroText,
      voiceName,
      style: `${activeChar?.vibe || 'Calm'}, warm natural conversational greeting`,
      languageStyle,
      speakingSpeed,
      volume: profile.volume,
      onEnd: () => setIsSpeaking(false),
    });
    if (!res.usedServerTts) {
      if (res.error) {
        setAudioError(res.error);
      }
      // Allow karaoke reveal smoothly even if autoplay or network audio is unavailable
      window.setTimeout(() => setIsSpeaking(false), 3200);
    }
  };

  useEffect(() => {
    if (!isMicStep && !isReadyStep) {
      void triggerIntroVoice();
    }
    return () => {
      stopActiveTtsAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const handleRequestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicState('granted');
      showToast('Microphone access granted', 'success');
      setOnboardingStep(9);
      navigate('/onboarding/ready');
    } catch {
      setMicState('denied');
      showToast('Microphone blocked — you can still use text chat anytime', 'info');
    }
  };

  const handleEnterApp = () => {
    completeOnboarding();
    navigate('/app');
  };

  if (isMicStep) {
    return (
      <VoxaBackground radialPosition="50%_42%" showGrid={false}>
        <TopBar brandTitle={assistantName.toUpperCase()} stepLabel="STEP 8 OF 9" />

        <main className="relative z-10 flex-1 w-full max-w-[900px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col items-center justify-center gap-gutter-xl text-center">
          <HologramBust
            src={getCharacterImage(lookId, assistantName)}
            alt={`${assistantName} holographic AI bust`}
            size="lg"
          />

          <div className="flex flex-col items-center gap-gutter-md max-w-xl">
            <span className="font-label text-label-md text-primary uppercase">
              STEP 8 OF 9 · MICROPHONE ACCESS
            </span>
            <h1 className="font-display text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
              Allow voice input so <span className="text-on-surface-variant">{assistantName} can hear you.</span>
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Your microphone only listens when you tap the mic button or use Push-to-Talk.
            </p>
            {micState === 'denied' && (
              <p className="font-body text-body-md text-error">
                Microphone permission was declined. Enable it in browser site settings or continue with text input.
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm w-full sm:w-auto">
              <BracketButton
                variant="secondary"
                onClick={() => navigate('/onboarding/quiz')}
              >
                Back
              </BracketButton>
              <BracketButton onClick={handleRequestMic}>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  mic
                </span>
                <span>Allow Microphone</span>
              </BracketButton>
              <button
                type="button"
                onClick={() => {
                  setOnboardingStep(9);
                  navigate('/onboarding/ready');
                }}
                className="font-label text-label-md text-on-surface-variant hover:text-primary uppercase px-gutter-md py-gutter-sm"
              >
                Continue with text
              </button>
            </div>
          </div>
        </main>

        <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
          <StepProgress currentStep={8} />
          <MusicToggle />
        </footer>
      </VoxaBackground>
    );
  }

  if (isReadyStep) {
    return (
      <VoxaBackground radialPosition="50%_42%" showGrid>
        <TopBar brandTitle={assistantName.toUpperCase()} stepLabel="STEP 9 OF 9" />

        <main className="relative z-10 flex-1 w-full max-w-[900px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col items-center justify-center gap-gutter-xl text-center">
          <HologramBust
            src={getCharacterImage(lookId, assistantName)}
            alt={`${assistantName} ready hologram`}
            size="lg"
            speaking
          />

          <div className="flex flex-col items-center gap-gutter-md max-w-xl">
            <span className="font-label text-label-md text-accent-skills uppercase">
              STEP 9 OF 9 · NEURAL LINK READY
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
              {assistantName} is ready, <span className="text-on-surface-variant">{userCallName}.</span>
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              Voice: {voiceName} · Vibe: {activeChar?.vibe || draft.vibe} · Persistent Memory &amp; Skills active.
            </p>

            <div className="pt-gutter-sm">
              <BracketButton onClick={handleEnterApp}>
                <span>Enter VOXA</span>
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </BracketButton>
            </div>
          </div>
        </main>

        <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
          <StepProgress currentStep={9} />
          <MusicToggle />
        </footer>
      </VoxaBackground>
    );
  }

  // Step 6: Intro Speaking
  return (
    <VoxaBackground radialPosition="50%_42%" showGrid={false}>
      <TopBar brandTitle={assistantName.toUpperCase()} />

      <main className="relative z-10 flex-1 w-full max-w-[900px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col items-center justify-center gap-gutter-xl text-center">
        <HologramBust
          src={getCharacterImage(lookId, assistantName)}
          alt={`${assistantName} holographic AI bust speaking`}
          size="lg"
          speaking={isSpeaking}
        />

        <div className="flex flex-col items-center gap-gutter-md">
          <span className="font-label text-label-md text-primary uppercase">
            STEP 6 OF 9 | {assistantName.toUpperCase()} IS SPEAKING
          </span>

          <Waveform active={isSpeaking} level={0.8} bars={5} />

          <h1 className="font-display text-headline-lg-mobile md:text-headline-lg max-w-2xl text-balance">
            <KaraokeText text={introLine} isPlaying={isSpeaking} />
          </h1>

          {audioError && (
            <p className="font-body text-body-md text-error max-w-xl" role="alert">
              {audioError}
            </p>
          )}

          <div className="flex items-center gap-gutter-lg pt-gutter-xs">
            <button
              type="button"
              onClick={() => void triggerIntroVoice()}
              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-primary hover:text-on-surface uppercase"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                replay
              </span>
              Replay
            </button>
            <BracketButton
              onClick={() => {
                stopActiveTtsAudio();
                setOnboardingStep(7);
                navigate('/onboarding/quiz');
              }}
            >
              <span>Continue</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </BracketButton>
            <button
              type="button"
              onClick={() => {
                stopActiveTtsAudio();
                setOnboardingStep(7);
                navigate('/onboarding/quiz');
              }}
              className="font-body text-body-md text-on-surface-variant underline underline-offset-4 hover:text-primary"
            >
              Skip
            </button>
          </div>
        </div>
      </main>

      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
        <StepProgress currentStep={6} />
        <MusicToggle />
      </footer>
    </VoxaBackground>
  );
}
