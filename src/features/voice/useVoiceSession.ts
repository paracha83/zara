import { useCallback, useEffect, useRef, useState } from 'react';
import {
  callAiBrainReflect,
  callAiCodeGen,
  callAiImage,
  callAiText,
} from '../../lib/apiClient';
import { useVoxaStore } from '../../store/voxaStore';
import type { EmotionType } from '../../types/database';
import { buildSystemPrompt } from '../characters/buildSystemPrompt';
import { resolveEffectiveVoice } from '../characters/voiceCatalog';
import { EMOTION_LIST } from '../emotion/emotions';
import { extractHeuristicMemories } from '../memory/brain';
import {
  MicCapture16k,
  PcmPlayer24k,
  playVoiceClip,
  stopActiveTtsAudio,
} from './audioClient';

export type VoiceSessionStatus = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error';

const VALID_EMOTIONS = new Set(EMOTION_LIST.map((e) => e.id));

function normalizeEmotion(val: unknown): EmotionType {
  const str = String(val || '').toLowerCase();
  return VALID_EMOTIONS.has(str as EmotionType) ? (str as EmotionType) : 'calm';
}

export function useVoiceSession() {
  const profile = useVoxaStore((s) => s.profile);
  const characters = useVoxaStore((s) => s.characters);
  const memories = useVoxaStore((s) => s.memories);
  const messages = useVoxaStore((s) => s.messages);
  const reminders = useVoxaStore((s) => s.reminders);
  const userSkills = useVoxaStore((s) => s.userSkills);
  const thinkingMode = useVoxaStore((s) => s.thinkingMode);
  const brainThought = useVoxaStore((s) => s.brainThought);

  const addMessage = useVoxaStore((s) => s.addMessage);
  const addMemory = useVoxaStore((s) => s.addMemory);
  const ingestBrainMemories = useVoxaStore((s) => s.ingestBrainMemories);
  const setBrainThought = useVoxaStore((s) => s.setBrainThought);
  const addReminder = useVoxaStore((s) => s.addReminder);
  const addGeneratedItem = useVoxaStore((s) => s.addGeneratedItem);
  const setCurrentEmotion = useVoxaStore((s) => s.setCurrentEmotion);
  const showToast = useVoxaStore((s) => s.showToast);

  const activeCharacter =
    characters.find((c) => c.id === profile.active_character_id) ||
    characters.find((c) => c.is_active) ||
    characters[0];

  const effectiveVoice = resolveEffectiveVoice(
    activeCharacter,
    profile.global_gender
  );

  const [status, setStatus] = useState<VoiceSessionStatus>('idle');
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveOutputPartial, setLiveOutputPartial] = useState('');
  const [liveInputPartial, setLiveInputPartial] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const micRef = useRef<MicCapture16k | null>(null);
  const playerRef = useRef<PcmPlayer24k | null>(null);
  const activeSignatureRef = useRef<string>('');
  const outputBufferRef = useRef<string>('');
  const inputBufferRef = useRef<string>('');
  const isLiveWantedRef = useRef(false);
  const hasErrorRef = useRef(false);

  const webSearchEnabled = userSkills.some(
    (s) => s.skill_id === 'web_search' && s.enabled
  );

  const cleanupTransport = useCallback(() => {
    isLiveWantedRef.current = false;
    if (micRef.current) {
      micRef.current.stop();
      micRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
    if (playerRef.current) {
      playerRef.current.stopAll();
    }
    stopActiveTtsAudio();
    setAudioLevel(0);
    setLiveInputPartial('');
    setLiveOutputPartial('');
  }, []);

  const stopSession = useCallback(() => {
    hasErrorRef.current = false;
    cleanupTransport();
    setStatus('idle');
  }, [cleanupTransport]);

  const reflectAndLearn = useCallback(
    async (userTurnText: string, assistantTurnText: string) => {
      const heuristic = extractHeuristicMemories(userTurnText);
      if (heuristic.length > 0) {
        ingestBrainMemories(heuristic);
      }

      const recentTurns = [
        ...(userTurnText.trim() ? [{ role: 'user', content: userTurnText.trim() }] : []),
        ...(assistantTurnText.trim()
          ? [{ role: 'assistant', content: assistantTurnText.trim() }]
          : []),
      ];
      if (recentTurns.length === 0) return;

      try {
        const state = useVoxaStore.getState();
        const userName =
          state.profile.calls_user_by || state.profile.display_name || 'User';
        const reflection = await callAiBrainReflect({
          recentTurns,
          existingMemories: state.memories.slice(0, 30).map((m) => ({
            category: m.category,
            title: m.title,
            content: m.content,
          })),
          characterName: activeCharacter.name,
          userName,
          thinkingMode: state.thinkingMode,
        });
        if (reflection.internalThought) {
          setBrainThought(reflection.internalThought);
        }
        if (reflection.memoriesToSave && reflection.memoriesToSave.length > 0) {
          const saved = ingestBrainMemories(
            reflection.memoriesToSave.map((m) => ({
              ...m,
              source: 'assistant' as const,
              characterId: activeCharacter.id,
            }))
          );
          if (saved.length > 0) {
            showToast(`Brain remembered: ${saved[0].title || saved[0].category}`, 'info');
          }
        }
      } catch {
        // Non-blocking background reflection: keep voice conversation uninterrupted
      }
    },
    [activeCharacter.id, activeCharacter.name, ingestBrainMemories, setBrainThought, showToast]
  );

  const handleToolCalls = useCallback(
    async (
      calls: Array<{ id?: string; name?: string; args?: Record<string, unknown> }>,
      ws: WebSocket
    ) => {
      const responses: Array<{ id?: string; name?: string; response: Record<string, unknown> }> = [];

      for (const call of calls) {
        const name = call.name || '';
        const args = call.args || {};

        if (name === 'set_emotion') {
          const emotion = normalizeEmotion(args.emotion);
          setCurrentEmotion(emotion);
          responses.push({
            id: call.id,
            name,
            response: { ok: true, emotion },
          });
        } else if (name === 'save_memory') {
          const catRaw = String(args.category || 'note');
          const category = (['profile', 'preference', 'date', 'note'].includes(catRaw)
            ? catRaw
            : 'note') as 'profile' | 'preference' | 'date' | 'note';
          const content = String(args.content || '').trim();
          if (content) {
            addMemory({
              category,
              title: category.toUpperCase(),
              content,
              source: 'assistant',
            });
            showToast('Saved to memory', 'success');
          }
          responses.push({
            id: call.id,
            name,
            response: { ok: true, saved: content },
          });
        } else if (name === 'recall_memory') {
          const q = String(args.query || '').toLowerCase();
          const hits = useVoxaStore
            .getState()
            .memories.filter(
              (m) =>
                m.content.toLowerCase().includes(q) ||
                (m.title || '').toLowerCase().includes(q)
            )
            .slice(0, 5)
            .map((m) => m.content);
          responses.push({
            id: call.id,
            name,
            response: { memories: hits },
          });
        } else if (name === 'create_reminder') {
          const text = String(args.text || '').trim();
          const remindAt = args.remind_at ? String(args.remind_at) : undefined;
          if (text) {
            addReminder(text, remindAt);
            showToast(`Reminder saved: ${text}`, 'success');
          }
          responses.push({
            id: call.id,
            name,
            response: { ok: true, text },
          });
        } else if (name === 'generate_code') {
          try {
            const codeRes = await callAiCodeGen(String(args.prompt || 'Interactive web component'));
            addGeneratedItem({
              conversation_id: 'conv-1',
              kind: 'code',
              title: codeRes.title || String(args.title || 'Generated App'),
              content: codeRes.html,
              storage_path: null,
            });
            showToast('Web code generated — inspect in Skills > Web Dev', 'success');
            responses.push({
              id: call.id,
              name,
              response: { ok: true, summary: codeRes.summary },
            });
          } catch (err) {
            responses.push({
              id: call.id,
              name,
              response: {
                ok: false,
                error: err instanceof Error ? err.message : 'Code generation failed',
              },
            });
          }
        } else if (name === 'generate_image') {
          try {
            const imgRes = await callAiImage({
              prompt: String(args.prompt || 'Futuristic cyan hologram'),
              style: args.style ? String(args.style) : undefined,
            });
            addGeneratedItem({
              conversation_id: 'conv-1',
              kind: 'image',
              title: String(args.prompt || 'Generated Image'),
              content: imgRes.caption || null,
              storage_path: imgRes.imageDataUrl,
            });
            showToast('Image generated — view in Skills > Image Gen', 'success');
            responses.push({
              id: call.id,
              name,
              response: { ok: true, created: true },
            });
          } catch (err) {
            responses.push({
              id: call.id,
              name,
              response: {
                ok: false,
                error: err instanceof Error ? err.message : 'Image generation failed',
              },
            });
          }
        }
      }

      if (ws.readyState === WebSocket.OPEN && responses.length > 0) {
        ws.send(JSON.stringify({ type: 'tool_response', responses }));
      }
    },
    [addGeneratedItem, addMemory, addReminder, setCurrentEmotion, showToast]
  );

  const startSession = useCallback(async () => {
    setErrorMsg(null);
    hasErrorRef.current = false;
    setStatus('connecting');
    isLiveWantedRef.current = true;

    try {
      if (!playerRef.current) {
        playerRef.current = new PcmPlayer24k();
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
      wsRef.current = ws;

      const sysPrompt = buildSystemPrompt({
        character: activeCharacter,
        profile,
        memories,
        recentMessages: messages.slice(-20),
        reminders,
        brainThought,
        grammarGenderOverride: effectiveVoice.grammarGender,
      });

      const sig = `${activeCharacter.id}:${effectiveVoice.voiceName}:${effectiveVoice.grammarGender}`;
      activeSignatureRef.current = sig;

      ws.onopen = async () => {
        ws.send(
          JSON.stringify({
            type: 'init',
            voiceName: effectiveVoice.voiceName,
            systemInstruction: sysPrompt,
          })
        );
      };

      ws.onmessage = async (event) => {
        const msg = JSON.parse(String(event.data));
        if (msg.type === 'ready') {
          try {
            const mic = new MicCapture16k();
            micRef.current = mic;
            await mic.start((base64Pcm, rms) => {
              setAudioLevel(rms);
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'audio', data: base64Pcm }));
              }
            }, profile.noise_filter);
            if (!hasErrorRef.current) {
              setStatus('listening');
            }
          } catch (micErr) {
            hasErrorRef.current = true;
            cleanupTransport();
            setErrorMsg(
              micErr instanceof Error
                ? micErr.message
                : 'Microphone permission denied. You can continue typing below.'
            );
            setStatus('error');
          }
          return;
        }

        if (msg.type === 'input_transcript' && msg.text) {
          inputBufferRef.current += msg.text;
          setLiveInputPartial(inputBufferRef.current);
          return;
        }

        if (msg.type === 'output_transcript' && msg.text) {
          outputBufferRef.current += msg.text;
          setLiveOutputPartial(outputBufferRef.current);
          setStatus('speaking');
          return;
        }

        if (msg.type === 'audio' && msg.data) {
          setStatus('speaking');
          const speed = (activeCharacter.speaking_speed || 1) * (profile.voice_speed || 1);
          playerRef.current?.enqueueChunk(
            msg.data,
            profile.volume,
            (lvl) => {
              setAudioLevel(lvl);
            },
            speed
          );
          return;
        }

        if (msg.type === 'interrupted') {
          playerRef.current?.stopAll();
          const spokenPartial = outputBufferRef.current.trim();
          if (spokenPartial) {
            addMessage({
              character_id: activeCharacter.id,
              speaker_name: activeCharacter.name,
              role: 'assistant',
              content: spokenPartial,
              emotion: useVoxaStore.getState().currentEmotion,
            });
            void reflectAndLearn('', spokenPartial);
          }
          outputBufferRef.current = '';
          setLiveOutputPartial('');
          setStatus('listening');
          return;
        }

        if (msg.type === 'turn_complete') {
          const finalUserText = inputBufferRef.current.trim();
          const finalAssistantText = outputBufferRef.current.trim();
          if (finalUserText) {
            addMessage({
              character_id: activeCharacter.id,
              role: 'user',
              content: finalUserText,
              emotion: null,
            });
            inputBufferRef.current = '';
            setLiveInputPartial('');
          }
          if (finalAssistantText) {
            addMessage({
              character_id: activeCharacter.id,
              speaker_name: activeCharacter.name,
              role: 'assistant',
              content: finalAssistantText,
              emotion: useVoxaStore.getState().currentEmotion,
            });
            outputBufferRef.current = '';
            setLiveOutputPartial('');
          }
          if (finalUserText || finalAssistantText) {
            void reflectAndLearn(finalUserText, finalAssistantText);
          }
          if (isLiveWantedRef.current) {
            setStatus('listening');
          }
          return;
        }

        if (msg.type === 'tool_calls' && Array.isArray(msg.calls)) {
          await handleToolCalls(msg.calls, ws);
          return;
        }

        if (msg.type === 'closed') {
          if (msg.reason) {
            hasErrorRef.current = true;
            cleanupTransport();
            setErrorMsg(String(msg.reason));
            setStatus('error');
            showToast(String(msg.reason), 'error');
          }
          return;
        }

        if (msg.type === 'error') {
          hasErrorRef.current = true;
          cleanupTransport();
          const errStr = String(msg.error || 'Voice connection error');
          setErrorMsg(errStr);
          setStatus('error');
          showToast(errStr, 'error');
        }
      };

      ws.onerror = () => {
        hasErrorRef.current = true;
        cleanupTransport();
        setErrorMsg('Live audio connection failed. Try typing below.');
        setStatus('error');
      };

      ws.onclose = () => {
        if (micRef.current) {
          micRef.current.stop();
          micRef.current = null;
        }
        if (isLiveWantedRef.current && !hasErrorRef.current) {
          setStatus('idle');
          isLiveWantedRef.current = false;
        }
      };
    } catch (err) {
      hasErrorRef.current = true;
      cleanupTransport();
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start voice session');
      setStatus('error');
    }
  }, [
    activeCharacter,
    addMessage,
    brainThought,
    cleanupTransport,
    effectiveVoice.grammarGender,
    effectiveVoice.voiceName,
    handleToolCalls,
    memories,
    messages,
    profile,
    reflectAndLearn,
    reminders,
    showToast,
  ]);

  // Reconnect Live API cleanly whenever active character or global gender changes mid-session
  useEffect(() => {
    const nextSig = `${activeCharacter.id}:${effectiveVoice.voiceName}:${effectiveVoice.grammarGender}`;
    if (
      isLiveWantedRef.current &&
      activeSignatureRef.current &&
      activeSignatureRef.current !== nextSig
    ) {
      stopSession();
      showToast(`Voice switched to ${effectiveVoice.voiceName}`, 'info');
      const timer = window.setTimeout(() => {
        void startSession();
      }, 200);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [
    activeCharacter.id,
    effectiveVoice.grammarGender,
    effectiveVoice.voiceName,
    showToast,
    startSession,
    stopSession,
  ]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopSession();
      playerRef.current?.close();
      playerRef.current = null;
    };
  }, [stopSession]);

  const sendTextTurn = useCallback(
    async (text: string, speakResponse = false) => {
      const clean = text.trim();
      if (!clean) return;

      addMessage({
        character_id: activeCharacter.id,
        role: 'user',
        content: clean,
        emotion: null,
      });

      // If WebSocket live session is connected and not in thinking mode, send text directly into Live API
      if (
        wsRef.current &&
        wsRef.current.readyState === WebSocket.OPEN &&
        !thinkingMode
      ) {
        setStatus('thinking');
        wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
        return;
      }

      // Capture explicit user facts locally right away even before upstream reply
      const immediateHeuristic = extractHeuristicMemories(clean);
      if (immediateHeuristic.length > 0) {
        ingestBrainMemories(immediateHeuristic);
      }

      setStatus('thinking');
      setErrorMsg(null);
      try {
        const latestState = useVoxaStore.getState();
        const sysPrompt = buildSystemPrompt({
          character: activeCharacter,
          profile,
          memories: latestState.memories,
          recentMessages: messages.slice(-20),
          reminders: latestState.reminders,
          brainThought: latestState.brainThought,
          grammarGenderOverride: effectiveVoice.grammarGender,
        });

        const res = await callAiText({
          mode: 'chat',
          prompt: clean,
          systemInstruction: sysPrompt,
          history: messages.slice(-12).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          thinkingMode,
          useWebSearch: webSearchEnabled && !thinkingMode,
        });

        const emotion = normalizeEmotion(res.emotion);
        setCurrentEmotion(emotion);

        if (res.internalThought?.trim()) {
          setBrainThought(res.internalThought);
        }

        const aiMemoryCandidates =
          res.memoriesToSave && res.memoriesToSave.length > 0
            ? res.memoriesToSave
            : res.memoryToSave && res.memoryToSave.trim()
              ? [{ category: 'note' as const, title: 'Remembered', content: res.memoryToSave.trim() }]
              : [];

        if (aiMemoryCandidates.length > 0) {
          const saved = ingestBrainMemories(
            aiMemoryCandidates.map((m) => ({
              ...m,
              source: 'assistant' as const,
              characterId: activeCharacter.id,
            }))
          );
          if (saved.length > 0) {
            showToast(`Brain remembered: ${saved[0].title || saved[0].category}`, 'info');
          }
        } else if (webSearchEnabled && !thinkingMode && res.text) {
          // Web search turns don't use JSON schema, so reflect asynchronously in background
          void reflectAndLearn(clean, res.text);
        }

        addMessage({
          character_id: activeCharacter.id,
          speaker_name: activeCharacter.name,
          role: 'assistant',
          content: res.text,
          emotion,
          sources: res.sources,
        });

        if (speakResponse) {
          setStatus('speaking');
          const speed = (activeCharacter.speaking_speed || 1) * (profile.voice_speed || 1);
          const ttsRes = await playVoiceClip({
            text: res.spokenText || res.text,
            voiceName: effectiveVoice.voiceName,
            style: `${activeCharacter.vibe} tone, ${emotion} mood`,
            languageStyle: activeCharacter.language_style,
            speakingSpeed: speed,
            volume: profile.volume,
            onLevel: setAudioLevel,
          });
          if (!ttsRes.usedServerTts && ttsRes.error) {
            setErrorMsg(ttsRes.error);
            showToast(ttsRes.error, 'error');
          }
        }
        setStatus('idle');
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to reach VOXA AI';
        setErrorMsg(message);
        setStatus('idle');
        showToast(message, 'error');
      }
    },
    [
      activeCharacter,
      addMessage,
      effectiveVoice.grammarGender,
      effectiveVoice.voiceName,
      ingestBrainMemories,
      messages,
      profile,
      reflectAndLearn,
      setBrainThought,
      setCurrentEmotion,
      showToast,
      thinkingMode,
      webSearchEnabled,
    ]
  );

  return {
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
  };
}
