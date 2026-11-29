import { callAiTts } from '../../lib/apiClient';

function float32ToInt16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64PcmToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(new ArrayBuffer(int16.length * 4));
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 0x8000;
  }
  return float32;
}

export class PcmPlayer24k {
  private ctx: AudioContext | null = null;
  private nextStartTime = 0;
  private sources: AudioBufferSourceNode[] = [];

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioContext({ sampleRate: 24000 });
      this.nextStartTime = this.ctx.currentTime;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  enqueueChunk(
    base64Pcm: string,
    volume = 0.9,
    onLevel?: (level: number) => void,
    playbackRate = 1.0
  ) {
    const ctx = this.ensureContext();
    const samples = base64PcmToFloat32(base64Pcm);
    if (samples.length === 0) return;

    const rate = Math.max(0.75, Math.min(1.5, playbackRate || 1.0));

    if (onLevel) {
      let sum = 0;
      for (let i = 0; i < samples.length; i += 8) {
        sum += Math.abs(samples[i]);
      }
      const avg = sum / Math.max(1, samples.length / 8);
      onLevel(Math.min(1, avg * 3.2));
    }

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.copyToChannel(samples, 0);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;

    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (this.nextStartTime < now) {
      this.nextStartTime = now + 0.02;
    }
    source.start(this.nextStartTime);
    this.nextStartTime += buffer.duration / rate;
    this.sources.push(source);
    source.onended = () => {
      this.sources = this.sources.filter((s) => s !== source);
    };
  }

  stopAll() {
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {
        // ignore
      }
    }
    this.sources = [];
    if (this.ctx) {
      this.nextStartTime = this.ctx.currentTime;
    }
  }

  close() {
    this.stopAll();
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
    }
    this.ctx = null;
  }
}

export class MicCapture16k {
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;

  async start(
    onChunk: (base64Pcm: string, rmsLevel: number) => void,
    noiseFilter = true
  ): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: noiseFilter,
        autoGainControl: true,
      },
    });
    this.ctx = new AudioContext({ sampleRate: 16000 });
    const source = this.ctx.createMediaStreamSource(this.stream);
    this.processor = this.ctx.createScriptProcessor(4096, 1, 1);

    this.processor.onaudioprocess = (event) => {
      const channel = event.inputBuffer.getChannelData(0);
      let sumSq = 0;
      for (let i = 0; i < channel.length; i += 4) {
        sumSq += channel[i] * channel[i];
      }
      const rms = Math.sqrt(sumSq / Math.max(1, channel.length / 4));
      onChunk(float32ToInt16Base64(channel), Math.min(1, rms * 6));
    };

    source.connect(this.processor);
    this.processor.connect(this.ctx.destination);
  }

  stop() {
    if (this.processor) {
      this.processor.disconnect();
      this.processor.onaudioprocess = null;
      this.processor = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioStopper: (() => void) | null = null;
let activeBrowserStopper: (() => void) | null = null;

export function stopActiveTtsAudio() {
  activeAudioStopper?.();
  activeBrowserStopper?.();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

async function playBrowserVoice(params: {
  text: string;
  languageStyle: string;
  speakingSpeed: number;
  volume: number;
  onStart?: () => void;
  onLevel?: (level: number) => void;
  onEnd?: () => void;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return false;
  }
  const language = params.languageStyle.toLowerCase();
  const utterance = new SpeechSynthesisUtterance(params.text);
  utterance.lang = language === 'english' ? 'en-PK' : language === 'hindi' ? 'hi-IN' : 'ur-PK';
  utterance.rate = Math.max(0.75, Math.min(1.5, params.speakingSpeed || 1));
  utterance.volume = Math.max(0, Math.min(1, params.volume));
  const voices = window.speechSynthesis.getVoices();
  const prefixes = language === 'english'
    ? ['en-PK', 'en-IN', 'en-GB', 'en-US']
    : language === 'hindi'
      ? ['hi-IN', 'ur-PK', 'ur']
      : ['ur-PK', 'ur', 'hi-IN', 'en-PK'];
  const preferred = voices.find((voice) => prefixes.some((prefix) => voice.lang.toLowerCase() === prefix.toLowerCase()))
    || voices.find((voice) => prefixes.some((prefix) => voice.lang.toLowerCase().startsWith(prefix.toLowerCase().slice(0, 2))));
  if (preferred) utterance.voice = preferred;

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      params.onLevel?.(0);
      params.onEnd?.();
      if (activeBrowserStopper === cancel) activeBrowserStopper = null;
      resolve(ok);
    };
    const cancel = () => {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browsers which reject cancellation during shutdown.
      }
      finish(false);
    };
    activeBrowserStopper = cancel;
    utterance.onstart = () => {
      params.onStart?.();
      params.onLevel?.(0.28);
    };
    utterance.onend = () => finish(true);
    utterance.onerror = () => finish(false);
    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utterance);
    } catch {
      finish(false);
    }
  });
}

export async function playVoiceClip(params: {
  text: string;
  voiceName: string;
  style?: string;
  languageStyle?: string;
  speakingSpeed?: number;
  volume?: number;
  onStart?: () => void;
  onLevel?: (level: number) => void;
  onEnd?: () => void;
}): Promise<{ usedServerTts: boolean; error?: string }> {
  stopActiveTtsAudio();
  const {
    text,
    voiceName,
    style,
    languageStyle = 'urdu',
    speakingSpeed = 1.0,
    volume = 0.9,
    onStart,
    onLevel,
    onEnd,
  } = params;

  try {
    const res = await callAiTts({
      text,
      voiceName,
      style,
      languageStyle,
      speakingSpeed,
    });
    if (res.browserFallback || !res.audioBase64 || !res.mimeType) {
      const browserPlayed = await playBrowserVoice({
        text, languageStyle, speakingSpeed, volume, onStart, onLevel, onEnd,
      });
      return browserPlayed
        ? { usedServerTts: false }
        : { usedServerTts: false, error: 'No Urdu/English speech voice is installed in this browser or Windows.' };
    }

    const audio = new Audio('data:' + res.mimeType + ';base64,' + res.audioBase64);
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.playbackRate = Math.max(0.75, Math.min(1.5, speakingSpeed || 1.0));
    activeAudioEl = audio;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      let meterFrame = 0;
      let meterContext: AudioContext | null = null;
      let meterSource: MediaElementAudioSourceNode | null = null;
      let analyser: AnalyserNode | null = null;
      let hasStarted = false;

      const cleanup = () => {
        if (meterFrame) window.cancelAnimationFrame(meterFrame);
        if (meterSource) {
          try { meterSource.disconnect(); } catch { /* Already disconnected. */ }
        }
        if (meterContext && meterContext.state !== 'closed') {
          void meterContext.close().catch(() => undefined);
        }
        audio.onplaying = null;
        audio.onended = null;
        audio.onerror = null;
        onLevel?.(0);
        onEnd?.();
        if (activeAudioEl === audio) activeAudioEl = null;
        if (activeAudioStopper === stopPlayback) activeAudioStopper = null;
      };

      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        if (error) reject(error);
        else resolve();
      };

      const stopPlayback = () => {
        audio.pause();
        try { audio.currentTime = 0; } catch { /* The source may not be ready yet. */ }
        finish();
      };

      activeAudioStopper = stopPlayback;

      if (onLevel && typeof window.AudioContext !== 'undefined') {
        try {
          meterContext = new window.AudioContext();
          analyser = meterContext.createAnalyser();
          analyser.fftSize = 256;
          meterSource = meterContext.createMediaElementSource(audio);
          meterSource.connect(analyser);
          analyser.connect(meterContext.destination);
          const samples = new Uint8Array(analyser.fftSize);
          const updateLevel = () => {
            if (!analyser || settled) return;
            analyser.getByteTimeDomainData(samples);
            let sumSquares = 0;
            for (let i = 0; i < samples.length; i++) {
              const sample = (samples[i] - 128) / 128;
              sumSquares += sample * sample;
            }
            const rms = Math.sqrt(sumSquares / samples.length);
            onLevel(Math.min(1, rms * 4));
            meterFrame = window.requestAnimationFrame(updateLevel);
          };
          void meterContext.resume().catch(() => undefined);
          updateLevel();
        } catch {
          // Audio playback must still work on browsers without Web Audio support.
          if (meterSource && meterContext) {
            try { meterSource.connect(meterContext.destination); } catch { /* Ignore meter setup failure. */ }
          }
        }
      }

      audio.onplaying = () => {
        if (!hasStarted) {
          hasStarted = true;
          onStart?.();
        }
      };
      audio.onended = () => finish();
      audio.onerror = () => finish(new Error('Audio playback failed'));
      audio.play().catch((error: unknown) => {
        finish(error instanceof Error ? error : new Error('Audio playback failed'));
      });
    });

    return { usedServerTts: true };
  } catch (err) {
    const browserPlayed = await playBrowserVoice({
      text, languageStyle, speakingSpeed, volume, onStart, onLevel, onEnd,
    }).catch(() => false);
    return browserPlayed
      ? { usedServerTts: false }
      : {
          usedServerTts: false,
          error: err instanceof Error ? err.message : 'TTS playback unavailable',
        };
  }
}

// Calm ambient synth pad for the Music on/off toggle
class AmbientMusicController {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private oscs: OscillatorNode[] = [];

  setEnabled(enabled: boolean) {
    if (!enabled) {
      this.stop();
      return;
    }
    if (this.ctx) return;
    try {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0.025;
      gain.connect(ctx.destination);

      const freqs = [110, 164.81, 220];
      const oscs = freqs.map((f) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        osc.connect(gain);
        osc.start();
        return osc;
      });
      this.ctx = ctx;
      this.gain = gain;
      this.oscs = oscs;
    } catch {
      // ignore autoplay blocks until user interacts
    }
  }

  stop() {
    for (const o of this.oscs) {
      try {
        o.stop();
      } catch {
        // ignore
      }
    }
    this.oscs = [];
    if (this.gain) {
      this.gain.disconnect();
      this.gain = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const ambientMusic = new AmbientMusicController();
