import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  GoogleGenAI,
  Modality,
  ThinkingLevel,
  Type,
  type FunctionDeclaration,
  type LiveServerMessage,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function createGenAIClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function createGenAIAudioClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1alpha',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractReadableError(raw: string): string {
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return String(parsed.error.message);
    if (parsed?.message) return String(parsed.message);
  } catch {
    // not raw JSON
  }
  return raw;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const readable = extractReadableError(raw);
  if (raw.includes('API_KEY_INVALID') || raw.includes('400')) {
    return { status: 400, message: readable };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        readable || 'API key permission denied. Check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Rate limit or paid-tier quota reached for this model. Check Settings > Secrets for a billing-enabled API key.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return { status: 404, message: readable };
  }
  return { status: 500, message: readable || 'Upstream AI service error' };
}

const VOXA_TOOLS: FunctionDeclaration[] = [
  {
    name: 'set_emotion',
    description:
      'Set the assistant current emotional state for the UI indicator chip. Call once per turn.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        emotion: {
          type: Type.STRING,
          description:
            'One of: calm, happy, excited, sad, caring, surprised, serious',
        },
      },
      required: ['emotion'],
    },
  },
  {
    name: 'save_memory',
    description:
      'Save an important user fact, preference, or date to persistent memory.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: 'One of: profile, preference, date, note',
        },
        content: {
          type: Type.STRING,
          description: 'Concise memory note to remember.',
        },
      },
      required: ['category', 'content'],
    },
  },
  {
    name: 'recall_memory',
    description: 'Search saved memories by keyword.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        query: {
          type: Type.STRING,
          description: 'Keyword or topic to search in memory.',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'create_reminder',
    description: 'Create an in-app reminder for the user.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        text: { type: Type.STRING, description: 'Reminder message' },
        remind_at: {
          type: Type.STRING,
          description: 'ISO timestamp or human-readable time for the reminder',
        },
      },
      required: ['text'],
    },
  },
  {
    name: 'generate_code',
    description: 'Generate an interactive HTML/CSS/JS web preview for the user.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: 'Short project title' },
        prompt: { type: Type.STRING, description: 'What to build' },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'generate_image',
    description: 'Generate an image or graphic design asset.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prompt: { type: Type.STRING, description: 'Visual prompt' },
        style: { type: Type.STRING, description: 'Optional design style' },
      },
      required: ['prompt'],
    },
  },
];

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'voxa-server' });
  });

  app.post('/api/live-token', (_req, res) => {
    // Voice sessions connect through our authenticated server WebSocket bridge (/ws/live)
    // so GEMINI_API_KEY never leaves the server.
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured in server secrets.',
      });
      return;
    }
    res.json({
      mode: 'ws_relay',
      wsPath: '/ws/live',
      model: 'gemini-3.8-live',
    });
  });

  app.post('/api/ai-text', async (req, res) => {
    try {
      const ai = createGenAIClient();
      const {
        mode = 'chat',
        prompt = '',
        systemInstruction = '',
        history = [],
        thinkingMode = false,
        useWebSearch = false,
        participants = [],
      } = req.body ?? {};

      if (mode === 'brain_reflect') {
        const {
          recentTurns = [],
          existingMemories = [],
          characterName = 'VOXA',
          userName = 'User',
        } = req.body ?? {};

        const turnsText = Array.isArray(recentTurns)
          ? recentTurns
              .slice(-10)
              .map((t: { role: string; content: string }) => `${t.role === 'assistant' ? characterName : userName}: ${t.content}`)
              .join('\n')
          : String(prompt || '');

        const existingText = Array.isArray(existingMemories)
          ? existingMemories
              .slice(0, 30)
              .map((m: { category?: string; title?: string; content?: string }) =>
                `- [${m.category || 'note'}] ${m.title ? `${m.title}: ` : ''}${m.content || ''}`
              )
              .join('\n')
          : '';

        const response = await ai.models.generateContent({
          model: thinkingMode ? 'gemini-4-carbon' : 'gemini-4-hydrogen',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Existing Known Memories:\n${existingText || '(none yet)'}\n\nRecent Conversation Exchange:\n${turnsText}\n\nReflect independently on what just happened. Extract any NEW or UPDATED facts, preferences, habits, relationships, goals, dates, emotional cues, or commitments made by ${characterName} or shared by ${userName}. Avoid duplicating identical existing memories.`,
                },
              ],
            },
          ],
          config: {
            systemInstruction: `You are the autonomous cognitive brain of ${characterName}. Think deeply and independently about the conversation and continuously curate long-term personal memory so ${characterName} grows smarter and more personal over time.`,
            ...(thinkingMode
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                internalThought: {
                  type: Type.STRING,
                  description:
                    'Concise 1-2 sentence independent reflection on what the user cares about, feels, or is working on right now.',
                },
                memoriesToSave: {
                  type: Type.ARRAY,
                  description:
                    'New or updated memories learned from this exchange. Return empty array if nothing meaningful to store.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      category: {
                        type: Type.STRING,
                        description: 'One of: profile, preference, date, note',
                      },
                      title: {
                        type: Type.STRING,
                        description: 'Short 1-3 word label like City, Favorite Drink, Current Goal, Birthday',
                      },
                      content: {
                        type: Type.STRING,
                        description: 'Clear concise memory statement',
                      },
                    },
                    required: ['category', 'title', 'content'],
                  },
                },
              },
              required: ['internalThought', 'memoriesToSave'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim());
        res.json({
          internalThought: String(parsed.internalThought || '').trim(),
          memoriesToSave: Array.isArray(parsed.memoriesToSave) ? parsed.memoriesToSave : [],
        });
        return;
      }

      if (mode === 'roundtable') {
        const participantDesc = Array.isArray(participants)
          ? participants
              .map(
                (p: { id: string; name: string; vibe: string; personality: string; language_style: string }) =>
                  `- id="${p.id}", name="${p.name}", vibe="${p.vibe}", style="${p.language_style}", personality="${p.personality}"`
              )
              .join('\n')
          : '';

        const response = await ai.models.generateContent({
          model: thinkingMode ? 'gemini-4-carbon' : 'gemini-4-hydrogen',
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Active Round-Table Participants:\n${participantDesc}\n\nRecent transcript & user prompt:\n${prompt}\n\nPick the next best speaker (or the specified speaker if requested), reflect briefly, generate a natural 1-2 sentence response in character, and extract any worthwhile new memories about the user or group discussion.`,
                },
              ],
            },
          ],
          config: {
            systemInstruction:
              systemInstruction ||
              'You orchestrate a multi-character round-table voice conversation with shared autonomous memory. Always respond with valid JSON.',
            ...(thinkingMode
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
              : {}),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                speaker_character_id: { type: Type.STRING },
                internalThought: { type: Type.STRING },
                text: { type: Type.STRING },
                spokenText: {
                  type: Type.STRING,
                  description:
                    'Natural spoken version for realistic TTS: write Urdu/Hindi portions in native Urdu script (اردو) with natural pauses.',
                },
                emotion: { type: Type.STRING },
                memoriesToSave: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      category: { type: Type.STRING },
                      title: { type: Type.STRING },
                      content: { type: Type.STRING },
                    },
                    required: ['category', 'title', 'content'],
                  },
                },
              },
              required: ['speaker_character_id', 'text', 'emotion'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim());
        res.json({
          ...parsed,
          memoriesToSave: Array.isArray(parsed.memoriesToSave) ? parsed.memoriesToSave : [],
        });
        return;
      }

      if (mode === 'code_gen') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-carbon',
          contents: `Build a complete, self-contained single-file HTML/CSS/JS web app for:\n${prompt}`,
          config: {
            systemInstruction:
              'You are VOXA Web Development skill. Return clean, self-contained HTML5 with inline CSS and JS inside a JSON response.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                html: { type: 'STRING' as unknown as Type.STRING },
                summary: { type: Type.STRING },
              },
              required: ['title', 'html', 'summary'],
            },
          },
        });
        const parsed = JSON.parse((response.text ?? '{}').trim());
        res.json(parsed);
        return;
      }

      // Standard chat or High-Thinking chat
      const modelName = thinkingMode ? 'gemini-4-carbon' : 'gemini-4-hydrogen';
      const contents = [
        ...(Array.isArray(history)
          ? history.map((m: { role: string; content: string }) => ({
              role: m.role === 'assistant' ? 'model' : 'user',
              parts: [{ text: m.content }],
            }))
          : []),
        { role: 'user', parts: [{ text: String(prompt) }] },
      ];

      if (useWebSearch) {
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction: systemInstruction || undefined,
            tools: [{ googleSearch: {} }],
            ...(thinkingMode
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
              : {}),
          },
        });
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const sources = chunks
          .map((c) => c.web)
          .filter((w): w is { uri: string; title: string } => Boolean(w?.uri))
          .map((w) => ({ uri: w.uri, title: w.title || w.uri }));

        res.json({
          text: response.text ?? '',
          emotion: 'calm',
          sources,
          modelUsed: modelName,
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction: systemInstruction || undefined,
          ...(thinkingMode
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH } }
            : {}),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              internalThought: {
                type: Type.STRING,
                description:
                  'Your private autonomous brain reasoning before speaking: connect past memories, reflect on what the user feels or wants, and note what you learned.',
              },
              reply: {
                type: Type.STRING,
                description: 'Natural conversational response in character.',
              },
              spokenText: {
                type: Type.STRING,
                description:
                  'Natural spoken version of the reply optimized for realistic TTS audio: write all Urdu/Hindi words in clean native Urdu script (اردو) with conversational commas and natural breath pauses, never stiff translation.',
              },
              emotion: {
                type: Type.STRING,
                description:
                  'One of: calm, happy, excited, sad, caring, surprised, serious',
              },
              memoriesToSave: {
                type: Type.ARRAY,
                description:
                  'Automatically extract ANY meaningful fact, preference, habit, goal, date, relationship, or assistant commitment from this turn so your brain keeps learning continuously. Return [] only if trivial greeting.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: {
                      type: Type.STRING,
                      description: 'One of: profile, preference, date, note',
                    },
                    title: {
                      type: Type.STRING,
                      description: 'Short 1-3 word topic label',
                    },
                    content: {
                      type: Type.STRING,
                      description: 'Concise memory to retain long-term',
                    },
                  },
                  required: ['category', 'title', 'content'],
                },
              },
            },
            required: ['internalThought', 'reply', 'spokenText', 'emotion', 'memoriesToSave'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const replyText = parsed.reply ?? response.text ?? '';
      const memoriesToSave = Array.isArray(parsed.memoriesToSave)
        ? parsed.memoriesToSave
        : parsed.memoryToSave
          ? [{ category: 'note', title: 'Remembered', content: String(parsed.memoryToSave) }]
          : [];
      res.json({
        text: replyText,
        spokenText: parsed.spokenText || replyText,
        internalThought: parsed.internalThought || '',
        emotion: parsed.emotion ?? 'calm',
        memoriesToSave,
        memoryToSave: memoriesToSave[0]?.content || null,
        sources: [],
        modelUsed: modelName,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai-tts', async (req, res) => {
    try {
      const ai = createGenAIAudioClient();
      const {
        text = '',
        voiceName = 'Kore',
        style = '',
        languageStyle = 'urdu',
        speakingSpeed = 1.0,
      } = req.body ?? {};
      if (!String(text).trim()) {
        res.status(400).json({ error: 'Text is required for TTS.' });
        return;
      }

      const speedNum = Number(speakingSpeed) || 1.0;
      const paceCue =
        speedNum < 0.92
          ? 'unhurried, calm, thoughtful pacing'
          : speedNum > 1.08
            ? 'lively, crisp conversational pacing'
            : 'natural everyday conversational pacing';

      const defaultUrduVoiceStyle =
        languageStyle === 'english'
          ? `Warm, natural, expressive human conversational voice with ${paceCue}`
          : `Natural native Pakistani Urdu speaker; warm, intimate, realistic human conversational cadence with natural breathing, authentic Urdu phonetics, subtle pauses, and ${paceCue}; never robotic or overly formal`;
      const voiceStyle = String(style || '').trim()
        ? `${String(style).trim()}. ${defaultUrduVoiceStyle}`
        : defaultUrduVoiceStyle;

      const synthesizeWithModel = (model: string) =>
        ai.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: String(text),
                  speechMetadata: { style: voiceStyle },
                },
              ],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: String(voiceName) },
              },
            },
          },
        });

      let response;
      try {
        response = await synthesizeWithModel('gemini-3.8-flash-tts');
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (msg.includes('404') || msg.includes('NOT_FOUND')) {
          response = await synthesizeWithModel('gemini-3.8-flash-lite-tts');
        } else {
          throw primaryErr;
        }
      }

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({ error: 'TTS model returned no audio data.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/ai-image', async (req, res) => {
    try {
      const ai = createGenAIClient();
      const { prompt = '', style = '', aspectRatio = '1:1' } = req.body ?? {};
      if (!String(prompt).trim()) {
        res.status(400).json({ error: 'Prompt is required for image generation.' });
        return;
      }

      const fullPrompt = style ? `${prompt}. Style: ${style}` : String(prompt);

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: { parts: [{ text: fullPrompt }] },
        config: {
          imageConfig: {
            aspectRatio: String(aspectRatio) as '1:1' | '3:4' | '4:3' | '9:16' | '16:9',
          },
        },
      });

      let imageDataUrl = '';
      let caption = '';
      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? 'image/png';
          imageDataUrl = `data:${mime};base64,${part.inlineData.data}`;
        } else if (part.text) {
          caption += part.text;
        }
      }

      if (!imageDataUrl) {
        res.status(502).json({ error: 'Image model did not return an image.' });
        return;
      }

      res.json({ imageDataUrl, caption });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  const server = http.createServer(app);

  // WebSocket relay for Gemini Live API (/ws/live)
  const wss = new WebSocketServer({ server, path: '/ws/live' });
  wss.on('connection', (clientWs) => {
    let liveSession: Awaited<ReturnType<GoogleGenAI['live']['connect']>> | null = null;
    let isClosing = false;

    const sendSafe = (payload: unknown) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on('message', async (raw) => {
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.type === 'init') {
          const ai = createGenAIAudioClient();
          const voiceName = String(msg.voiceName || 'Kore');
          const systemInstruction = String(
            msg.systemInstruction ||
              'You are VOXA, a warm conversational voice companion speaking realistic Pakistani Urdu.'
          );

          liveSession = await ai.live.connect({
            model: 'gemini-3.8-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              systemInstruction,
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              tools: [{ functionDeclarations: VOXA_TOOLS }],
            },
            callbacks: {
              onopen: () => {
                sendSafe({ type: 'ready', voiceName });
              },
              onmessage: (liveMsg: LiveServerMessage) => {
                const sc = liveMsg.serverContent;
                if (sc?.inputTranscription?.text) {
                  sendSafe({
                    type: 'input_transcript',
                    text: sc.inputTranscription.text,
                  });
                }
                if (sc?.outputTranscription?.text) {
                  sendSafe({
                    type: 'output_transcript',
                    text: sc.outputTranscription.text,
                  });
                }
                for (const part of sc?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    sendSafe({ type: 'audio', data: part.inlineData.data });
                  }
                }
                if (sc?.interrupted) {
                  sendSafe({ type: 'interrupted' });
                }
                if (sc?.turnComplete) {
                  sendSafe({ type: 'turn_complete' });
                }
                if (liveMsg.toolCall?.functionCalls?.length) {
                  sendSafe({
                    type: 'tool_calls',
                    calls: liveMsg.toolCall.functionCalls,
                  });
                }
              },
              onerror: (err) => {
                sendSafe({
                  type: 'error',
                  error: formatGeminiError(err).message,
                });
              },
              onclose: (ev) => {
                if (!isClosing) {
                  sendSafe({
                    type: 'closed',
                    code: ev?.code,
                    reason: ev?.reason ? extractReadableError(String(ev.reason)) : undefined,
                  });
                }
              },
            },
          });
          return;
        }

        if (msg.type === 'audio' && liveSession && msg.data) {
          liveSession.sendRealtimeInput({
            audio: {
              data: String(msg.data),
              mimeType: 'audio/pcm;rate=16000',
            },
          });
          return;
        }

        if (msg.type === 'text' && liveSession && msg.text) {
          liveSession.sendRealtimeInput({
            text: String(msg.text),
          });
          return;
        }

        if (msg.type === 'tool_response' && liveSession && Array.isArray(msg.responses)) {
          liveSession.sendToolResponse({
            functionResponses: msg.responses,
          });
        }
      } catch (err) {
        const formatted = formatGeminiError(err);
        sendSafe({ type: 'error', error: formatted.message });
      }
    });

    clientWs.on('close', () => {
      isClosing = true;
      try {
        liveSession?.close();
      } catch {
        // ignore close errors
      }
      liveSession = null;
    });
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`VOXA server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VOXA server:', err);
  process.exit(1);
});
