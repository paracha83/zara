import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { resolveEffectiveVoice } from '../../features/characters/voiceCatalog';
import {
  getNextRoundTableSpeaker,
  getSpeakerColorClass,
} from '../../features/roundtable/orchestrator';
import {
  extractHeuristicMemories,
  formatBrainMemoryContext,
} from '../../features/memory/brain';
import { playVoiceClip, stopActiveTtsAudio } from '../../features/voice/audioClient';
import { callAiRoundTable } from '../../lib/apiClient';
import { useVoxaStore } from '../../store/voxaStore';

interface RoundTableLine {
  id: string;
  speakerId: string;
  speakerName: string;
  text: string;
  colorIndex: number;
}

export function RoundTablePage() {
  const navigate = useNavigate();
  const characters = useVoxaStore((s) => s.characters);
  const profile = useVoxaStore((s) => s.profile);
  const memories = useVoxaStore((s) => s.memories);
  const brainThought = useVoxaStore((s) => s.brainThought);
  const thinkingMode = useVoxaStore((s) => s.thinkingMode);
  const ingestBrainMemories = useVoxaStore((s) => s.ingestBrainMemories);
  const setBrainThought = useVoxaStore((s) => s.setBrainThought);
  const showToast = useVoxaStore((s) => s.showToast);

  const [participantIds, setParticipantIds] = useState<string[]>(() =>
    characters.slice(0, 3).map((c) => c.id)
  );
  const participants = characters.filter((c) => participantIds.includes(c.id));
  const activeSpeakerDefault = participants[0]?.id ?? characters[0]?.id;

  const [speakingId, setSpeakingId] = useState<string | null>(activeSpeakerDefault);
  const [turnMode, setTurnMode] = useState<'auto' | 'manual'>('auto');
  const [promptInput, setPromptInput] = useState('');
  const [loadingTurn, setLoadingTurn] = useState(false);

  const [transcript, setTranscript] = useState<RoundTableLine[]>([
    {
      id: 'rt-seed-1',
      speakerId: participants[1]?.id || 'sys-sufi-baba',
      speakerName: participants[1]?.name || 'Sufi Baba',
      text: `Patience gives clarity when a project grows big, ${profile.calls_user_by || 'Dost'}.`,
      colorIndex: 1,
    },
    {
      id: 'rt-seed-2',
      speakerId: participants[0]?.id || 'char-zara-default',
      speakerName: participants[0]?.name || 'Zara',
      text: "Agreed—let's break the final launch checklist into three calm steps.",
      colorIndex: 0,
    },
  ]);

  const toggleParticipant = (id: string) => {
    setParticipantIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 2) {
          showToast('Round-Table requires at least 2 participants', 'info');
          return prev;
        }
        return prev.filter((x) => x !== id);
      }
      if (prev.length >= 4) {
        showToast('Maximum 4 participants in Round-Table', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  const runTurn = async (userTopic?: string, manualTargetId?: string) => {
    if (participants.length < 2 || loadingTurn) return;
    setLoadingTurn(true);
    try {
      const nextFallback = getNextRoundTableSpeaker(
        participants,
        speakingId,
        turnMode === 'manual' ? manualTargetId : undefined
      );
      const historyText = transcript
        .slice(-6)
        .map((l) => `${l.speakerName}: ${l.text}`)
        .join('\n');

      const combinedPrompt = [
        historyText,
        userTopic ? `User says: ${userTopic}` : 'Continue the round-table naturally.',
        turnMode === 'manual' && nextFallback
          ? `Required next speaker_character_id: ${nextFallback.id}`
          : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      if (userTopic) {
        const heuristic = extractHeuristicMemories(userTopic);
        if (heuristic.length > 0) {
          ingestBrainMemories(heuristic);
        }
      }

      const brainContext = formatBrainMemoryContext({ memories, brainThought });
      const res = await callAiRoundTable({
        prompt: combinedPrompt,
        systemInstruction: `You orchestrate a multi-character round-table voice conversation with shared autonomous memory for ${profile.calls_user_by || profile.display_name || 'the user'}.\n\nKnown User Memories:\n${brainContext}`,
        thinkingMode,
        participants: participants.map((p) => ({
          id: p.id,
          name: p.name,
          vibe: p.vibe,
          personality: p.personality,
          language_style: p.language_style,
        })),
      });

      const chosen =
        participants.find((p) => p.id === res.speaker_character_id) ||
        nextFallback ||
        participants[0];

      if (res.internalThought?.trim()) {
        setBrainThought(res.internalThought);
      }
      if (res.memoriesToSave && res.memoriesToSave.length > 0) {
        ingestBrainMemories(
          res.memoriesToSave.map((m) => ({
            ...m,
            source: 'assistant' as const,
            characterId: chosen.id,
          }))
        );
      }
      const colorIdx = Math.max(
        0,
        participants.findIndex((p) => p.id === chosen.id)
      );

      setSpeakingId(chosen.id);
      setTranscript((prev) => [
        ...prev,
        {
          id: `rt-${Date.now()}`,
          speakerId: chosen.id,
          speakerName: chosen.name,
          text: res.text,
          colorIndex: colorIdx,
        },
      ]);

      const voice = resolveEffectiveVoice(chosen, profile.global_gender);
      const ttsRes = await playVoiceClip({
        text: res.spokenText || res.text,
        voiceName: voice.voiceName,
        style: `${chosen.vibe}, ${chosen.personality}`.trim(),
        languageStyle: chosen.language_style,
        speakingSpeed: (chosen.speaking_speed || 1) * (profile.voice_speed || 1),
        volume: profile.volume,
      });
      if (!ttsRes.usedServerTts && ttsRes.error) {
        showToast(ttsRes.error, 'error');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Round-table turn failed', 'error');
    } finally {
      setLoadingTurn(false);
    }
  };

  const handleSubmitTopic = async (e: FormEvent) => {
    e.preventDefault();
    const clean = promptInput.trim();
    if (!clean) return;
    setPromptInput('');
    setTranscript((prev) => [
      ...prev,
      {
        id: `rt-user-${Date.now()}`,
        speakerId: 'user',
        speakerName: profile.calls_user_by || profile.display_name || 'You',
        text: clean,
        colorIndex: 3,
      },
    ]);
    await runTurn(clean);
  };

  return (
    <VoxaBackground showGrid={false}>
      {/* Top Bar */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
          <span className="font-label text-label-lg text-primary uppercase">
            ROUND TABLE
          </span>
        </div>

        {/* Participant Selector Pills */}
        <div className="flex flex-wrap items-center gap-gutter-xs" aria-label="Select 2 to 4 characters">
          {characters.map((c) => {
            const active = participantIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleParticipant(c.id)}
                className={`px-gutter-sm py-0.5 border font-label text-label-sm uppercase transition-colors ${
                  active
                    ? 'bg-primary-container/60 border-outline text-primary'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            stopActiveTtsAudio();
            navigate('/app');
          }}
          className="px-gutter-lg py-gutter-xs border border-outline-variant bg-surface-container text-on-surface-variant hover:border-outline hover:text-on-surface font-label text-label-md uppercase"
        >
          Exit
        </button>
      </header>

      {/* Semicircle Hologram Characters around Center Table Ring */}
      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg flex flex-col items-center justify-center gap-gutter-lg">
        <div
          className={`w-full grid grid-cols-2 ${
            participants.length >= 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
          } ${participants.length === 4 ? 'lg:grid-cols-4' : ''} items-center gap-gutter-md md:gap-gutter-xl`}
        >
          {participants.map((p, idx) => {
            const isSpeaking = p.id === speakingId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (turnMode === 'manual') {
                    void runTurn(undefined, p.id);
                  } else {
                    setSpeakingId(p.id);
                  }
                }}
                className="flex flex-col items-center gap-gutter-sm group focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <div
                  className={`rounded-full overflow-hidden flex items-center justify-center transition-all ${
                    isSpeaking
                      ? 'w-40 h-40 md:w-64 md:h-64 border-2 border-primary shadow-[0_0_36px_rgba(63,208,224,0.35)]'
                      : 'w-28 h-32 md:w-40 md:h-48 border border-outline-variant opacity-55 group-hover:opacity-85'
                  }`}
                >
                  <img
                    src={getCharacterImage(p.look_id, p.name)}
                    alt={`${p.name} hologram`}
                    className="w-full h-full object-cover object-top mix-blend-lighten"
                  />
                </div>
                <div
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded-full border ${
                    isSpeaking
                      ? 'bg-primary-container/60 border-outline'
                      : 'bg-surface-container border-outline-variant'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      idx === 0
                        ? 'bg-primary'
                        : idx === 1
                          ? 'bg-accent-skills'
                          : 'bg-accent-character'
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={`font-title ${
                      isSpeaking ? 'text-title-lg text-on-surface' : 'text-title-md text-on-surface-variant'
                    }`}
                  >
                    {p.name}
                  </span>
                  {isSpeaking && (
                    <span className="font-label text-label-sm text-primary uppercase">
                      {loadingTurn ? 'Thinking' : 'Speaking'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Center Table Ring */}
        <div
          className="w-full max-w-2xl h-3 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(63,208,224,0.45)_0%,transparent_75%)]"
          aria-hidden="true"
        />

        {/* Shared Live Transcript + Controls */}
        <section className="w-full max-w-3xl bg-surface-container-low/90 border border-outline-variant p-gutter-md md:p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-sm max-h-48 overflow-y-auto" aria-live="polite">
            {transcript.slice(-8).map((line) => (
              <p key={line.id} className="font-body text-body-md text-on-surface">
                <span
                  className={`font-label text-label-sm uppercase mr-2 ${getSpeakerColorClass(
                    line.colorIndex
                  )}`}
                >
                  {line.speakerName}:
                </span>
                {line.text}
              </p>
            ))}
          </div>

          <form
            onSubmit={handleSubmitTopic}
            className="flex items-center gap-gutter-sm border border-outline-variant focus-within:border-outline bg-surface-container px-gutter-md py-gutter-xs"
          >
            <label htmlFor="roundtable-input" className="sr-only">
              Speak or type a topic for the round-table
            </label>
            <input
              id="roundtable-input"
              type="text"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              placeholder="Ask the group a question..."
              className="flex-1 bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
            />
            <button
              type="submit"
              disabled={loadingTurn}
              aria-label="Send round-table prompt"
              className="text-primary hover:text-on-surface disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                send
              </span>
            </button>
          </form>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-gutter-md pt-gutter-sm border-t border-outline-variant">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Who speaks next:
              </span>
              <div className="inline-flex border border-outline-variant bg-surface-container p-0.5">
                <button
                  type="button"
                  onClick={() => setTurnMode('auto')}
                  className={`px-gutter-md py-0.5 font-label text-label-sm uppercase ${
                    turnMode === 'auto'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant'
                  }`}
                >
                  Auto
                </button>
                <button
                  type="button"
                  onClick={() => setTurnMode('manual')}
                  className={`px-gutter-md py-0.5 font-label text-label-sm uppercase ${
                    turnMode === 'manual'
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant'
                  }`}
                >
                  Manual
                </button>
              </div>
              {turnMode === 'manual' && (
                <span className="font-label text-label-sm text-primary">
                  Tap a character above
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={loadingTurn}
              onClick={() => void runTurn()}
              aria-label="Trigger next round-table turn"
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-xs rounded-full bg-surface-container border border-outline text-primary hover:bg-primary hover:text-on-primary disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                mic
              </span>
              <span className="font-label text-label-sm uppercase">
                {loadingTurn ? 'Speaking…' : 'Next Turn'}
              </span>
            </button>
          </div>
        </section>
      </main>
    </VoxaBackground>
  );
}
