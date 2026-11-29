import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { HexTab } from '../../components/ui/HexTab';
import { HologramBust } from '../../components/ui/HologramBust';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { Waveform } from '../../components/ui/Waveform';
import { getEmotionMeta } from '../../features/emotion/emotions';
import { getPendingSkillUpdates } from '../../features/skills/catalog';
import { useVoiceSession } from '../../features/voice/useVoiceSession';
import { useVoxaStore } from '../../store/voxaStore';
import type { GlobalGender } from '../../types/database';

export function MainVoiceHomePage() {
  const navigate = useNavigate();

  const profile = useVoxaStore((s) => s.profile);
  const messages = useVoxaStore((s) => s.messages);
  const skillsCatalog = useVoxaStore((s) => s.skillsCatalog);
  const userSkills = useVoxaStore((s) => s.userSkills);
  const currentEmotion = useVoxaStore((s) => s.currentEmotion);
  const thinkingMode = useVoxaStore((s) => s.thinkingMode);

  const setGlobalGender = useVoxaStore((s) => s.setGlobalGender);
  const setThinkingMode = useVoxaStore((s) => s.setThinkingMode);

  const {
    activeCharacter,
    effectiveVoice,
    status,
    audioLevel,
    errorMsg,
    liveInputPartial,
    liveOutputPartial,
    startSession,
    stopSession,
    sendTextTurn,
    cameraEnabled,
    cameraError,
    cameraVideoRef,
    startCameraAwareness,
    stopCameraAwareness,
  } = useVoiceSession();

  const [transcriptOpen, setTranscriptOpen] = useState(true);
  const [textInput, setTextInput] = useState('');
  const [speakTextReplies, setSpeakTextReplies] = useState(true);

  const emotionMeta = getEmotionMeta(currentEmotion);
  const hasUpdates = getPendingSkillUpdates(skillsCatalog, userSkills).length > 0;
  const isListeningOrSpeaking =
    status === 'listening' || status === 'speaking' || status === 'connecting';

  const handleMicClick = () => {
    if (profile.listening_mode === 'push_to_talk') return;
    if (isListeningOrSpeaking) {
      stopSession();
    } else {
      void startSession();
    }
  };

  const handleCameraClick = () => {
    if (cameraEnabled) {
      stopCameraAwareness();
    } else {
      void startCameraAwareness();
    }
  };

  const handleSendText = async (e: FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    const msg = textInput;
    setTextInput('');
    await sendTextTurn(msg, speakTextReplies);
  };

  const statusLabel =
    status === 'listening'
      ? 'Listening…'
      : status === 'thinking'
        ? thinkingMode
          ? 'Deep Thinking…'
          : 'Thinking…'
        : status === 'speaking'
          ? `${activeCharacter.name} is speaking…`
          : status === 'connecting'
            ? 'Connecting…'
            : profile.listening_mode === 'push_to_talk'
              ? 'Hold mic to talk'
              : 'Tap mic to talk';

  const charImg = getCharacterImage(activeCharacter.look_id, activeCharacter.name);

  return (
    <VoxaBackground radialPosition="42%_48%">
      {/* Top App Bar */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-md md:pt-gutter-lg flex flex-wrap items-center justify-between gap-gutter-sm md:gap-gutter-md">
        <div className="flex items-center gap-gutter-sm md:gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-7 h-7 md:w-8 md:h-8 border border-outline bg-primary-container/50 text-primary">
              <span className="material-symbols-outlined text-title-md md:text-title-lg" aria-hidden="true">
                graphic_eq
              </span>
            </span>
            <span className="hidden sm:inline font-headline text-headline-md tracking-wider text-on-surface">
              VOXA
            </span>
          </div>
          <span className="hidden sm:inline text-outline-variant">|</span>
          <span className="font-headline sm:font-title text-title-lg sm:text-title-md text-on-surface">
            {activeCharacter.name}
          </span>
          {/* Emotion Indicator Chip (all 7 states supported) */}
          <span
            className={`inline-flex items-center gap-1.5 px-gutter-sm md:px-gutter-md py-0.5 md:py-1 bg-surface-container border rounded-full font-label text-label-sm uppercase ${emotionMeta.chipClass}`}
          >
            <span
              className={`w-1.5 h-1.5 md:w-2 md:h-2 rounded-full ${emotionMeta.dotClass}`}
              aria-hidden="true"
            />
            {emotionMeta.label}
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm md:gap-gutter-md">
          <button
            type="button"
            onClick={() => navigate('/app/roundtable')}
            className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-1 bg-surface-container border border-outline-variant hover:border-outline font-label text-label-sm text-primary uppercase"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              groups
            </span>
            Round-Table
          </button>

          {/* Male | Female | Auto Segmented Toggle (Desktop & Mobile) */}
          <div
            className="inline-flex items-center bg-surface-container border border-outline-variant p-0.5 md:p-1"
            role="group"
            aria-label="Global voice gender mode"
          >
            {(['male', 'female', 'auto'] as GlobalGender[]).map((g) => {
              const active = profile.global_gender === g;
              const short = g === 'male' ? 'M' : g === 'female' ? 'F' : 'A';
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setGlobalGender(g)}
                  className={`px-2 md:px-gutter-md py-0.5 md:py-1 font-label text-label-sm uppercase transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="md:hidden">{short}</span>
                  <span className="hidden md:inline">{g}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-lg grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-md md:gap-gutter-xl">
        {/* Center/Left Hologram Stage + Hex Tabs + Mic */}
        <section
          className={`${
            transcriptOpen ? 'lg:col-span-8' : 'lg:col-span-12'
          } flex flex-col items-center justify-center gap-gutter-sm md:gap-gutter-lg`}
        >
          <div className="relative w-full grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-md">
            {/* Left Hex Tabs (Desktop) */}
            <div className="hidden lg:flex lg:col-span-3 flex-col justify-between h-64 gap-gutter-md z-10">
              <HexTab
                label="Memory"
                accent="memory"
                align="left"
                onClick={() => navigate('/app/memory')}
              />
              <HexTab
                label="Skills"
                accent="skills"
                align="left"
                badgeDot={hasUpdates}
                onClick={() => navigate('/app/skills')}
              />
            </div>

            {/* Center Hologram + HUD Ring */}
            <div className="lg:col-span-6 flex flex-col items-center justify-center z-10">
              <HologramBust
                src={charImg}
                alt={`${activeCharacter.name} holographic AI bust`}
                size="md"
                speaking={status === 'speaking' || status === 'listening'}
                glowColor={emotionMeta.glowColor}
              />
              <span className="mt-1 font-label text-label-sm text-on-surface-variant uppercase">
                Voice: {effectiveVoice.voiceName}
              </span>
            </div>

            {/* Right Hex Tabs (Desktop) */}
            <div className="hidden lg:flex lg:col-span-3 flex-col justify-between h-64 gap-gutter-md z-10">
              <HexTab
                label="Character"
                accent="character"
                align="right"
                onClick={() => navigate('/app/characters')}
              />
              <HexTab
                label="Settings"
                accent="settings"
                align="right"
                onClick={() => navigate('/app/settings')}
              />
            </div>

            {/* Mobile 2x2 Hex Tabs Grid */}
            <div className="lg:hidden w-full grid grid-cols-2 gap-gutter-sm">
              <HexTab
                label="Memory"
                accent="memory"
                align="left"
                onClick={() => navigate('/app/memory')}
              />
              <HexTab
                label="Skills"
                accent="skills"
                align="left"
                badgeDot={hasUpdates}
                onClick={() => navigate('/app/skills')}
              />
              <HexTab
                label="Character"
                accent="character"
                align="left"
                onClick={() => navigate('/app/characters')}
              />
              <HexTab
                label="Settings"
                accent="settings"
                align="left"
                onClick={() => navigate('/app/settings')}
              />
            </div>
          </div>

          {/* Big Circular Mic Button + Listening Pill */}
          <div className="flex flex-col items-center gap-gutter-sm">
            <button
              type="button"
              onClick={handleMicClick}
              onPointerDown={() => {
                if (profile.listening_mode === 'push_to_talk') {
                  void startSession();
                }
              }}
              onPointerUp={() => {
                if (profile.listening_mode === 'push_to_talk') {
                  stopSession();
                }
              }}
              aria-label={isListeningOrSpeaking ? 'Stop microphone' : 'Start microphone'}
              aria-pressed={isListeningOrSpeaking}
              className={`inline-flex items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-full border-2 transition-all ${
                isListeningOrSpeaking
                  ? 'bg-primary text-on-primary border-primary shadow-[0_0_32px_rgba(63,208,224,0.65)]'
                  : 'bg-surface-container border-primary text-primary shadow-[0_0_24px_rgba(63,208,224,0.35)] hover:bg-primary hover:text-on-primary'
              }`}
            >
              <span className="material-symbols-outlined text-headline-md md:text-headline-lg" aria-hidden="true">
                {isListeningOrSpeaking ? 'stop' : 'mic'}
              </span>
            </button>

            <div className="flex flex-col items-center gap-1">
              <button
                type="button"
                onClick={handleCameraClick}
                aria-pressed={cameraEnabled}
                className={`inline-flex items-center gap-2 px-gutter-md py-1.5 border font-label text-label-sm uppercase transition-colors ${
                  cameraEnabled
                    ? 'border-error text-error bg-error/10'
                    : 'border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  {cameraEnabled ? 'videocam_off' : 'videocam'}
                </span>
                {cameraEnabled ? 'Turn Camera Off' : 'Enable Camera Awareness'}
              </button>
              <p className="font-body text-label-sm text-on-surface-variant text-center">
                {cameraEnabled
                  ? 'Camera is on. Zara shares a still frame when you speak.'
                  : 'Camera stays off until you turn it on.'}
              </p>
            </div>

            <div className={cameraEnabled ? 'relative w-full max-w-xs overflow-hidden border border-error/70 bg-surface-container' : 'hidden'}>
              <video
                ref={cameraVideoRef}
                autoPlay
                muted
                playsInline
                aria-label="Camera preview"
                className="aspect-video w-full object-cover"
              />
              <span className="absolute bottom-2 left-2 px-2 py-1 bg-surface/90 text-error font-label text-label-sm uppercase">
                Camera active · snapshots only
              </span>
            </div>
            {cameraError && (
              <p className="font-body text-body-sm text-error text-center max-w-md" role="alert">
                {cameraError}
              </p>
            )}

            <div className="flex items-center gap-gutter-sm">
              <span
                aria-live="polite"
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-1 bg-surface-container border border-outline/50 rounded-full font-label text-label-sm text-primary uppercase"
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    isListeningOrSpeaking ? 'bg-accent-skills animate-pulse' : 'bg-primary'
                  }`}
                  aria-hidden="true"
                />
                {statusLabel}
              </span>
              {!transcriptOpen && (
                <button
                  type="button"
                  onClick={() => setTranscriptOpen(true)}
                  className="px-gutter-md py-1 bg-surface-container border border-outline-variant text-on-surface-variant hover:border-outline hover:text-primary font-label text-label-sm uppercase"
                >
                  Open Transcript
                </button>
              )}
            </div>

            {isListeningOrSpeaking && <Waveform active level={audioLevel} />}
            {errorMsg && (
              <p className="font-body text-body-md text-error text-center max-w-md" role="alert">
                {errorMsg}
              </p>
            )}
          </div>
        </section>

        {/* Right: Collapsible Transcript Panel */}
        {transcriptOpen && (
          <aside className="lg:col-span-4 w-full bg-surface-container-low/85 border border-outline-variant p-gutter-md md:p-gutter-lg rounded-sm flex flex-col justify-between gap-gutter-sm md:gap-gutter-md min-h-[200px] max-h-[280px] lg:min-h-[460px] lg:max-h-[540px]">
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm gap-gutter-xs">
              <span className="font-label text-label-md text-primary uppercase">
                Live Transcript
              </span>
              <div className="flex items-center gap-gutter-sm">
                <button
                  type="button"
                  aria-pressed={thinkingMode}
                  onClick={() => setThinkingMode(!thinkingMode)}
                  title="Deep Thinking Mode (Gemini 4 Carbon)"
                  className={`px-2 py-0.5 border font-label text-label-sm uppercase transition-colors ${
                    thinkingMode
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-container border-outline-variant text-on-surface-variant hover:border-outline'
                  }`}
                >
                  Think
                </button>
                <button
                  type="button"
                  aria-pressed={speakTextReplies}
                  onClick={() => setSpeakTextReplies((v) => !v)}
                  title="Speak text replies aloud"
                  aria-label="Toggle spoken text replies"
                  className={`p-1 border ${
                    speakTextReplies
                      ? 'border-primary text-primary'
                      : 'border-outline-variant text-on-surface-variant'
                  }`}
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {speakTextReplies ? 'volume_up' : 'volume_off'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setTranscriptOpen(false)}
                  aria-label="Collapse transcript"
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    chevron_right
                  </span>
                </button>
              </div>
            </div>

            <div
              className="flex-1 flex flex-col gap-gutter-md overflow-y-auto pr-1"
              aria-live="polite"
            >
              {messages.slice(-20).map((m) => (
                <div
                  key={m.id}
                  className={
                    m.role === 'user'
                      ? 'self-end max-w-[85%] bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm rounded-sm'
                      : 'self-start max-w-[85%] bg-primary-container/40 border border-outline/60 px-gutter-md py-gutter-sm rounded-sm'
                  }
                >
                  <p
                    className={`font-body text-body-md ${
                      m.role === 'user' ? 'text-on-surface' : 'text-on-primary-container'
                    }`}
                  >
                    {m.content}
                  </p>
                  {m.sources && m.sources.length > 0 && (
                    <div className="mt-2 pt-1 border-t border-outline-variant/50 flex flex-wrap gap-2">
                      {m.sources.slice(0, 3).map((s, idx) => (
                        <a
                          key={`${s.uri}-${idx}`}
                          href={s.uri}
                          target="_blank"
                          rel="noreferrer"
                          className="font-label text-label-sm text-primary underline truncate max-w-[180px]"
                        >
                          {s.title}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {liveInputPartial && (
                <div className="self-end max-w-[85%] bg-surface-container/70 border border-outline-variant px-gutter-md py-gutter-sm rounded-sm opacity-80">
                  <p className="font-body text-body-md text-on-surface">{liveInputPartial}</p>
                </div>
              )}

              {liveOutputPartial && (
                <div className="self-start max-w-[85%] bg-primary-container/30 border border-outline/50 px-gutter-md py-gutter-sm rounded-sm opacity-90">
                  <p className="font-body text-body-md text-on-primary-container">
                    {liveOutputPartial}
                  </p>
                </div>
              )}
            </div>

            {/* Text Input */}
            <form
              onSubmit={handleSendText}
              className="flex items-center gap-gutter-sm border border-outline-variant focus-within:border-outline bg-surface-container px-gutter-md py-gutter-xs"
            >
              <label htmlFor="voice-text-input" className="sr-only">
                Type a message
              </label>
              <input
                id="voice-text-input"
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={`Type a message to ${activeCharacter.name}...`}
                className="flex-1 bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="text-primary hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  send
                </span>
              </button>
            </form>
          </aside>
        )}
      </main>

      {/* Footer */}
      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-md flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/app/roundtable')}
          className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-primary hover:text-on-surface uppercase"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            groups
          </span>
          ROUND-TABLE READY
        </button>
        <MusicToggle />
      </footer>
    </VoxaBackground>
  );
}
