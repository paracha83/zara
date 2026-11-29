import { useCallback, useEffect, useRef, useState } from 'react';
import {
  callAiBrainReflect,
  callAiCodeGen,
  callAiImage,
  callAiText,
  callAiVoiceTurn,
  callAiVision,
  callAiWebSearch,
  getLiveTokenConfig,
} from '../../lib/apiClient';
import { useVoxaStore } from '../../store/voxaStore';
import type { EmotionType } from '../../types/database';
import { buildSystemPrompt } from '../characters/buildSystemPrompt';
import { resolveEffectiveVoice } from '../characters/voiceCatalog';
import { EMOTION_LIST } from '../emotion/emotions';
import { extractHeuristicMemories } from '../memory/brain';
import { playVoiceClip, stopActiveTtsAudio } from './audioClient';
import { useCameraAwareness } from '../vision/useCameraAwareness';

export type VoiceSessionStatus = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error';
const VALID_EMOTIONS = new Set(EMOTION_LIST.map((item) => item.id));

function normalizeEmotion(value: unknown): EmotionType {
  const emotion = String(value || '').toLowerCase();
  return VALID_EMOTIONS.has(emotion as EmotionType) ? emotion as EmotionType : 'calm';
}

type RealtimeToolCall = { call_id?: string; name?: string; arguments?: string };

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
  const camera = useCameraAwareness();

  const activeCharacter =
    characters.find((c) => c.id === profile.active_character_id) ||
    characters.find((c) => c.is_active) ||
    characters[0];
  const effectiveVoice = resolveEffectiveVoice(activeCharacter, profile.global_gender);

  const [status, setStatus] = useState<VoiceSessionStatus>('idle');
  const [audioLevel, setAudioLevel] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveOutputPartial, setLiveOutputPartial] = useState('');
  const [liveInputPartial, setLiveInputPartial] = useState('');

  const peerRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<RTCDataChannel | null>(null);
  const micRef = useRef<MediaStream | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const signatureRef = useRef('');
  const outputTextRef = useRef('');
  const inputTextRef = useRef('');
  const liveWantedRef = useRef(false);
  const hasErrorRef = useRef(false);
  const workersRecorderRef = useRef<MediaRecorder | null>(null);
  const workersAudioContextRef = useRef<AudioContext | null>(null);
  const workersFrameRef = useRef<number | null>(null);
  const workersFallbackActiveRef = useRef(false);
  const workersProcessingRef = useRef(false);
  const processVoiceTurnRef = useRef<((blob: Blob) => Promise<void>) | null>(null);

  const webSearchEnabled = userSkills.some((skill) => skill.skill_id === 'web_search' && skill.enabled);

  const cleanupTransport = useCallback(() => {
    liveWantedRef.current = false;
    workersFallbackActiveRef.current = false;
    if (workersFrameRef.current !== null) { window.cancelAnimationFrame(workersFrameRef.current); workersFrameRef.current = null; }
    const activeRecorder = workersRecorderRef.current;
    workersRecorderRef.current = null;
    if (activeRecorder && activeRecorder.state !== 'inactive') { try { activeRecorder.stop(); } catch { /* already stopped */ } }
    const workerAudioContext = workersAudioContextRef.current;
    workersAudioContextRef.current = null;
    if (workerAudioContext && workerAudioContext.state !== 'closed') { void workerAudioContext.close().catch(() => undefined); }
    workersProcessingRef.current = false;
    camera.stopCameraAwareness();
    if (channelRef.current) {
      try { channelRef.current.close(); } catch { /* already closed */ }
      channelRef.current = null;
    }
    if (peerRef.current) {
      try { peerRef.current.close(); } catch { /* already closed */ }
      peerRef.current = null;
    }
    if (micRef.current) {
      micRef.current.getTracks().forEach((track) => track.stop());
      micRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.srcObject = null;
      audioRef.current.remove();
      audioRef.current = null;
    }
    signatureRef.current = '';
    outputTextRef.current = '';
    inputTextRef.current = '';
    stopActiveTtsAudio();
    setAudioLevel(0);
    setLiveInputPartial('');
    setLiveOutputPartial('');
  }, [camera.stopCameraAwareness]);

  const stopSession = useCallback(() => {
    hasErrorRef.current = false;
    cleanupTransport();
    setStatus('idle');
  }, [cleanupTransport]);

  const reflectAndLearn = useCallback(async (userText: string, assistantText: string) => {
    const heuristic = extractHeuristicMemories(userText);
    if (heuristic.length) ingestBrainMemories(heuristic);
    const turns = [
      ...(userText.trim() ? [{ role: 'user', content: userText.trim() }] : []),
      ...(assistantText.trim() ? [{ role: 'assistant', content: assistantText.trim() }] : []),
    ];
    if (!turns.length) return;
    try {
      const state = useVoxaStore.getState();
      const userName = state.profile.calls_user_by || state.profile.display_name || 'User';
      const reflection = await callAiBrainReflect({
        recentTurns: turns,
        existingMemories: state.memories.slice(0, 30).map((memory) => ({
          category: memory.category,
          title: memory.title,
          content: memory.content,
        })),
        characterName: activeCharacter.name,
        userName,
        thinkingMode: state.thinkingMode,
      });
      if (reflection.internalThought) setBrainThought(reflection.internalThought);
      if (reflection.memoriesToSave?.length) {
        const saved = ingestBrainMemories(reflection.memoriesToSave.map((memory) => ({
          ...memory,
          source: 'assistant' as const,
          characterId: activeCharacter.id,
        })));
        if (saved.length) showToast('Brain remembered: ' + (saved[0].title || saved[0].category), 'info');
      }
    } catch {
      // Memory reflection is background work and must not interrupt live audio.
    }
  }, [activeCharacter.id, activeCharacter.name, ingestBrainMemories, setBrainThought, showToast]);

  const handleToolCalls = useCallback(async (calls: RealtimeToolCall[], channel: RTCDataChannel) => {
    for (const call of calls) {
      const name = String(call.name || '');
      let args: Record<string, unknown> = {};
      try { args = JSON.parse(String(call.arguments || '{}')) as Record<string, unknown>; } catch { args = {}; }
      let result: Record<string, unknown> = { ok: false, error: 'Tool is unavailable.' };

      if (name === 'set_emotion') {
        const emotion = normalizeEmotion(args.emotion);
        setCurrentEmotion(emotion);
        result = { ok: true, emotion };
      } else if (name === 'save_memory') {
        const raw = String(args.category || 'note');
        const category = (['profile', 'preference', 'date', 'note'].includes(raw) ? raw : 'note') as 'profile' | 'preference' | 'date' | 'note';
        const content = String(args.content || '').trim().slice(0, 1000);
        if (content) {
          addMemory({ category, title: category.toUpperCase(), content, source: 'assistant' });
          showToast('Saved to memory', 'success');
        }
        result = { ok: true, saved: content };
      } else if (name === 'recall_memory') {
        const query = String(args.query || '').toLowerCase();
        const hits = useVoxaStore.getState().memories
          .filter((memory) => memory.content.toLowerCase().includes(query) || (memory.title || '').toLowerCase().includes(query))
          .slice(0, 5).map((memory) => memory.content);
        result = { memories: hits };
      } else if (name === 'create_reminder') {
        const reminderText = String(args.text || '').trim().slice(0, 500);
        const remindAt = args.remind_at ? String(args.remind_at) : undefined;
        if (reminderText) {
          addReminder(reminderText, remindAt);
          showToast('Reminder saved: ' + reminderText, 'success');
        }
        result = { ok: true, text: reminderText };
      } else if (name === 'search_web') {
        try {
          const search = await callAiWebSearch(String(args.query || '').slice(0, 4000));
          result = { ok: true, text: search.text, sources: search.sources };
        } catch (error) {
          result = { ok: false, error: error instanceof Error ? error.message : 'Web search failed.' };
        }
      } else if (name === 'generate_code') {
        try {
          const generated = await callAiCodeGen(String(args.prompt || 'Interactive web component').slice(0, 8000));
          addGeneratedItem({
            conversation_id: 'conv-1',
            kind: 'code',
            title: generated.title || String(args.title || 'Generated App'),
            content: generated.html,
            storage_path: null,
          });
          showToast('Web code generated — inspect in Skills > Web Dev', 'success');
          result = { ok: true, summary: generated.summary };
        } catch (error) {
          result = { ok: false, error: error instanceof Error ? error.message : 'Code generation failed.' };
        }
      } else if (name === 'generate_image') {
        try {
          const generated = await callAiImage({
            prompt: String(args.prompt || 'Futuristic cyan hologram').slice(0, 8000),
            style: args.style ? String(args.style) : undefined,
          });
          addGeneratedItem({
            conversation_id: 'conv-1',
            kind: 'image',
            title: String(args.prompt || 'Generated Image'),
            content: generated.caption || null,
            storage_path: generated.imageDataUrl,
          });
          showToast('Image generated — view in Skills > Image Gen', 'success');
          result = { ok: true, created: true };
        } catch (error) {
          result = { ok: false, error: error instanceof Error ? error.message : 'Image generation failed.' };
        }
      }

      if (channel.readyState !== 'open') return;
      channel.send(JSON.stringify({
        type: 'conversation.item.create',
        item: {
          type: 'function_call_output',
          call_id: String(call.call_id || ''),
          output: JSON.stringify(result),
        },
      }));
    }
    if (channel.readyState === 'open') channel.send(JSON.stringify({ type: 'response.create' }));
  }, [addGeneratedItem, addMemory, addReminder, setCurrentEmotion, showToast]);

  const finishTurn = useCallback(() => {
    const userText = inputTextRef.current.trim();
    const assistantText = outputTextRef.current.trim();
    if (userText) addMessage({
      character_id: activeCharacter.id,
      role: 'user',
      content: userText,
      emotion: null,
    });
    if (assistantText) addMessage({
      character_id: activeCharacter.id,
      speaker_name: activeCharacter.name,
      role: 'assistant',
      content: assistantText,
      emotion: useVoxaStore.getState().currentEmotion,
    });
    if (userText || assistantText) void reflectAndLearn(userText, assistantText);
    inputTextRef.current = '';
    outputTextRef.current = '';
    setLiveInputPartial('');
    setLiveOutputPartial('');
    setAudioLevel(0);
    if (liveWantedRef.current) setStatus('listening');
  }, [activeCharacter.id, activeCharacter.name, addMessage, reflectAndLearn]);

  const handleRealtimeEvent = useCallback(async (event: Record<string, any>, channel: RTCDataChannel) => {
    switch (event.type) {
      case 'session.created':
      case 'session.updated':
        return;
      case 'input_audio_buffer.speech_started':
        camera.sendCameraSnapshot(channel);
        setStatus('listening');
        return;
      case 'conversation.item.input_audio_transcription.delta':
        inputTextRef.current += String(event.delta || '');
        setLiveInputPartial(inputTextRef.current);
        return;
      case 'conversation.item.input_audio_transcription.completed':
        if (event.transcript) inputTextRef.current = String(event.transcript);
        setLiveInputPartial(inputTextRef.current);
        return;
      case 'response.created':
        setStatus('thinking');
        return;
      case 'response.output_audio_transcript.delta':
        outputTextRef.current += String(event.delta || '');
        setLiveOutputPartial(outputTextRef.current);
        setStatus('speaking');
        return;
      case 'response.output_audio_transcript.done':
        if (event.transcript) outputTextRef.current = String(event.transcript);
        setLiveOutputPartial(outputTextRef.current);
        return;
      case 'response.function_call_arguments.done':
        setStatus('thinking');
        await handleToolCalls([{
          call_id: event.call_id,
          name: event.name,
          arguments: event.arguments,
        }], channel);
        return;
      case 'response.done':
        finishTurn();
        return;
      case 'error': {
        const message = String(event.error?.message || 'OpenAI Realtime reported an error.');
        hasErrorRef.current = true;
        setErrorMsg(message);
        setStatus('error');
        showToast(message, 'error');
        cleanupTransport();
        return;
      }
      default:
        return;
    }
  }, [camera.sendCameraSnapshot, cleanupTransport, finishTurn, handleToolCalls, showToast]);

  const startSession = useCallback(async () => {
    if (liveWantedRef.current) return;
    setErrorMsg(null);
    hasErrorRef.current = false;
    setStatus('connecting');
    liveWantedRef.current = true;

    try {
      // Chrome asks for microphone permission here; no Chrome API key is required.
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: profile.noise_filter,
          autoGainControl: true,
        },
      });
      if (!liveWantedRef.current) {
        micStream.getTracks().forEach((track) => track.stop());
        return;
      }
      micRef.current = micStream;

      const systemInstruction = buildSystemPrompt({
        character: activeCharacter,
        profile,
        memories,
        recentMessages: messages.slice(-20),
        reminders,
        brainThought,
        grammarGenderOverride: effectiveVoice.grammarGender,
      });
      const config = await getLiveTokenConfig({
        systemInstruction,
        voiceName: effectiveVoice.voiceName,
        enableWebSearch: webSearchEnabled,
      });
      if (!liveWantedRef.current) return;

      if (config.transport === 'workers-ai') {
        if (typeof MediaRecorder === 'undefined') {
          throw new Error('This browser does not support microphone recording required for Cloudflare voice mode. Use an updated Chrome or install the Zara desktop app.');
        }
        signatureRef.current = [activeCharacter.id, effectiveVoice.voiceName, effectiveVoice.grammarGender, 'workers-ai'].join(':');
        const audioContext = new AudioContext();
        await audioContext.resume();
        const source = audioContext.createMediaStreamSource(micStream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
        const mute = audioContext.createGain();
        mute.gain.value = 0;
        analyser.connect(mute);
        mute.connect(audioContext.destination);
        workersAudioContextRef.current = audioContext;
        workersFallbackActiveRef.current = true;
        let recorder: MediaRecorder | null = null;
        let chunks: BlobPart[] = [];
        let recordingStartedAt = 0;
        let quietSince = 0;
        const sample = new Float32Array(analyser.fftSize);
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
        const beginRecording = () => {
          if (!workersFallbackActiveRef.current || workersProcessingRef.current || recorder) return;
          const next = new MediaRecorder(micStream, mimeType ? { mimeType } : undefined);
          recorder = next;
          workersRecorderRef.current = next;
          chunks = [];
          recordingStartedAt = Date.now();
          quietSince = 0;
          next.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
          next.onerror = () => { setErrorMsg('Microphone recording failed. Check Windows microphone privacy settings.'); setStatus('error'); };
          next.onstop = () => {
            const blob = new Blob(chunks, { type: next.mimeType || 'audio/webm' });
            chunks = [];
            if (recorder === next) recorder = null;
            if (workersRecorderRef.current === next) workersRecorderRef.current = null;
            if (!workersFallbackActiveRef.current || blob.size < 1200) return;
            const process = processVoiceTurnRef.current;
            if (process) void process(blob);
          };
          next.start(250);
          setStatus('listening');
        };
        const stopRecording = () => {
          if (recorder && recorder.state !== 'inactive') { try { recorder.stop(); } catch { /* already stopped */ } }
        };
        const monitor = () => {
          if (!workersFallbackActiveRef.current) return;
          analyser.getFloatTimeDomainData(sample);
          let sum = 0;
          for (let i = 0; i < sample.length; i++) sum += sample[i] * sample[i];
          const rms = Math.sqrt(sum / sample.length);
          setAudioLevel(Math.min(1, rms * 8));
          if (!recorder && rms > 0.014 && !workersProcessingRef.current) {
            beginRecording();
          } else if (recorder) {
            if (rms < 0.008) {
              if (!quietSince) quietSince = Date.now();
              if (Date.now() - quietSince > 900 && Date.now() - recordingStartedAt > 650) stopRecording();
            } else { quietSince = 0; }
            if (Date.now() - recordingStartedAt > 12000) stopRecording();
          }
          workersFrameRef.current = window.requestAnimationFrame(monitor);
        };
        workersFrameRef.current = window.requestAnimationFrame(monitor);
        setStatus('listening');
        showToast('Zara voice is ready using Cloudflare AI. Speak naturally, then pause for a reply.', 'success');
        return;
      }

      const peer = new RTCPeerConnection();
      peerRef.current = peer;
      micStream.getTracks().forEach((track) => peer.addTrack(track, micStream));

      const remoteAudio = document.createElement('audio');
      remoteAudio.autoplay = true;
      remoteAudio.style.display = 'none';
      document.body.appendChild(remoteAudio);
      audioRef.current = remoteAudio;
      peer.ontrack = (trackEvent) => {
        remoteAudio.srcObject = trackEvent.streams[0];
        void remoteAudio.play().catch(() => {
          showToast('The browser blocked audio playback. Tap Start Voice again.', 'info');
        });
      };

      const channel = peer.createDataChannel('zara-events');
      channelRef.current = channel;
      channel.onopen = () => {
        if (liveWantedRef.current && !hasErrorRef.current) setStatus('listening');
      };
      channel.onmessage = (messageEvent) => {
        try {
          void handleRealtimeEvent(JSON.parse(String(messageEvent.data)) as Record<string, any>, channel);
        } catch {
          setErrorMsg('Received an unreadable event from OpenAI Realtime.');
        }
      };
      channel.onerror = () => {
        if (!hasErrorRef.current) {
          setErrorMsg('OpenAI Realtime data channel failed. Restart the voice session.');
          setStatus('error');
        }
      };
      peer.onconnectionstatechange = () => {
        if (peer.connectionState === 'failed') {
          if (liveWantedRef.current && !hasErrorRef.current) {
            hasErrorRef.current = true;
            setErrorMsg('OpenAI voice connection failed. Check your network and API access.');
            setStatus('error');
            cleanupTransport();
          }
        }
      };

      const offer = await peer.createOffer();
      await peer.setLocalDescription(offer);
      const response = await fetch('https://api.openai.com/v1/realtime/calls', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + config.token,
          'Content-Type': 'application/sdp',
        },
        body: offer.sdp,
      });
      if (!response.ok) throw new Error((await response.text()) || 'OpenAI could not create the WebRTC session.');
      await peer.setRemoteDescription({ type: 'answer', sdp: await response.text() });
      signatureRef.current = [activeCharacter.id, effectiveVoice.voiceName, effectiveVoice.grammarGender].join(':');
    } catch (error) {
      hasErrorRef.current = true;
      cleanupTransport();
      const message = error instanceof Error ? error.message : 'Unable to start OpenAI voice.';
      setErrorMsg(message);
      setStatus('error');
      showToast(message, 'error');
    }
  }, [
    activeCharacter,
    brainThought,
    cleanupTransport,
    effectiveVoice.grammarGender,
    effectiveVoice.voiceName,
    handleRealtimeEvent,
    memories,
    messages,
    profile,
    reminders,
    showToast,
    webSearchEnabled,
  ]);

  useEffect(() => {
    const nextSignature = [activeCharacter.id, effectiveVoice.voiceName, effectiveVoice.grammarGender, ...(workersFallbackActiveRef.current ? ['workers-ai'] : [])].join(':');
    if (liveWantedRef.current && signatureRef.current && signatureRef.current !== nextSignature) {
      stopSession();
      showToast('Voice switched to ' + effectiveVoice.voiceName, 'info');
      const timer = window.setTimeout(() => void startSession(), 250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [activeCharacter.id, effectiveVoice.grammarGender, effectiveVoice.voiceName, showToast, startSession, stopSession]);

  useEffect(() => () => stopSession(), [stopSession]);

  const sendTextTurn = useCallback(async (text: string, speakResponse = false, visualContext?: string) => {
    const clean = text.trim();
    if (!clean) return;

    const channel = channelRef.current;
    if (channel?.readyState === 'open') {
      addMessage({
        character_id: activeCharacter.id,
        role: 'user',
        content: clean,
        emotion: null,
      });
      setStatus('thinking');
      channel.send(JSON.stringify({
        type: 'conversation.item.create',
        item: {
          type: 'message',
          role: 'user',
          content: [{ type: 'input_text', text: clean }],
        },
      }));
      channel.send(JSON.stringify({ type: 'response.create' }));
      return;
    }

    addMessage({
      character_id: activeCharacter.id,
      role: 'user',
      content: clean,
      emotion: null,
    });
    const heuristic = extractHeuristicMemories(clean);
    if (heuristic.length) ingestBrainMemories(heuristic);
    setStatus('thinking');
    setErrorMsg(null);
    try {
      const state = useVoxaStore.getState();
      const systemInstruction = buildSystemPrompt({
        character: activeCharacter,
        profile,
        memories: state.memories,
        recentMessages: messages.slice(-20),
        reminders: state.reminders,
        brainThought: state.brainThought,
        grammarGenderOverride: effectiveVoice.grammarGender,
      });
      const result = await callAiText({
        mode: 'chat',
        prompt: visualContext ? clean + '\n\nCamera context (the user explicitly enabled camera awareness): ' + visualContext : clean,
        systemInstruction,
        history: messages.slice(-12).map((message) => ({ role: message.role, content: message.content })),
        thinkingMode,
        useWebSearch: webSearchEnabled && !thinkingMode,
      });
      const emotion = normalizeEmotion(result.emotion);
      setCurrentEmotion(emotion);
      if (result.internalThought?.trim()) setBrainThought(result.internalThought);
      const candidates = result.memoriesToSave?.length
        ? result.memoriesToSave
        : result.memoryToSave?.trim()
          ? [{ category: 'note' as const, title: 'Remembered', content: result.memoryToSave.trim() }]
          : [];
      if (candidates.length) {
        const saved = ingestBrainMemories(candidates.map((candidate) => ({
          ...candidate,
          source: 'assistant' as const,
          characterId: activeCharacter.id,
        })));
        if (saved.length) showToast('Brain remembered: ' + (saved[0].title || saved[0].category), 'info');
      }
      addMessage({
        character_id: activeCharacter.id,
        speaker_name: activeCharacter.name,
        role: 'assistant',
        content: result.text,
        emotion,
        sources: result.sources,
      });
      if (speakResponse) {
        setStatus('speaking');
        const speed = (activeCharacter.speaking_speed || 1) * (profile.voice_speed || 1);
        const tts = await playVoiceClip({
          text: result.spokenText || result.text,
          voiceName: effectiveVoice.voiceName,
          style: activeCharacter.vibe + ' tone, ' + emotion + ' mood',
          languageStyle: activeCharacter.language_style,
          speakingSpeed: speed,
          volume: profile.volume,
          onLevel: setAudioLevel,
        });
        if (!tts.usedServerTts && tts.error) {
          setErrorMsg(tts.error);
          showToast(tts.error, 'error');
        }
      }
      setStatus('idle');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI chat failed.';
      setErrorMsg(message);
      setStatus('idle');
      showToast(message, 'error');
    }
  }, [
    activeCharacter,
    addMessage,
    effectiveVoice.grammarGender,
    effectiveVoice.voiceName,
    ingestBrainMemories,
    messages,
    profile,
    setBrainThought,
    setCurrentEmotion,
    showToast,
    thinkingMode,
    webSearchEnabled,
  ]);

  processVoiceTurnRef.current = async (audio: Blob) => {
    if (!workersFallbackActiveRef.current || workersProcessingRef.current) return;
    workersProcessingRef.current = true;
    setStatus('thinking');
    setErrorMsg(null);
    try {
      const transcription = await callAiVoiceTurn(audio);
      const spokenText = transcription.text.trim();
      if (!spokenText || !workersFallbackActiveRef.current) return;
      setLiveInputPartial(spokenText);
      let visualContext: string | undefined;
      const snapshot = camera.captureSnapshot();
      if (snapshot && workersFallbackActiveRef.current) {
        try {
          const vision = await callAiVision(snapshot, 'The user just said: ' + spokenText.slice(0, 800) + '. Describe only visible details that help answer the utterance. Do not identify people or infer sensitive traits. Reply in Pakistani Urdu or the same language as the user.');
          visualContext = vision.text;
        } catch (visionError) {
          console.warn('Zara camera context was unavailable:', visionError);
        }
      }
      if (workersFallbackActiveRef.current) await sendTextTurn(spokenText, true, visualContext);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Cloudflare voice turn failed.';
      setErrorMsg(message);
      setStatus('listening');
      showToast(message, 'error');
    } finally {
      workersProcessingRef.current = false;
      if (workersFallbackActiveRef.current) setStatus('listening');
      setLiveInputPartial('');
    }
  };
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
    cameraEnabled: camera.isEnabled,
    cameraError: camera.error,
    cameraVideoRef: camera.videoRef,
    startCameraAwareness: camera.startCameraAwareness,
    stopCameraAwareness: camera.stopCameraAwareness,
  };
}
