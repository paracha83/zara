import { corsHeaders, verifySupabaseJwt, type Env } from './_auth';
import { incrementUsageCounter } from './_usage';

export const onRequestPost = async ({
  request,
  env,
}: {
  request: Request;
  env: Env;
}) => {
  const headers = corsHeaders(env, request.headers.get('Origin'));
  const user = await verifySupabaseJwt(request, env);
  if (env.SUPABASE_URL && !user) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers });
  }

  const body = await request.json();
  const mode = String(body?.mode || 'chat');
  await incrementUsageCounter(
    env,
    request.headers.get('Authorization'),
    mode === 'code_gen' ? 'code_gen' : 'text_calls',
    1
  );

  // TODO: Confirm exact Cloudflare AI Gateway Google AI Studio base path for production deployment.
  const baseUrl =
    env.CF_AI_GATEWAY_BASE_URL ||
    'https://generativelanguage.googleapis.com/v1beta';

  const thinkingMode = Boolean(body?.thinkingMode) || mode === 'code_gen';
  const model = thinkingMode ? 'gemini-4-carbon' : 'gemini-4-hydrogen';

  const historyContents = Array.isArray(body?.history)
    ? body.history.map((m: { role: string; content: string }) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: String(m.content || '') }],
      }))
    : [];

  const promptText =
    mode === 'brain_reflect'
      ? `Existing Known Memories:\n${
          Array.isArray(body?.existingMemories)
            ? body.existingMemories
                .slice(0, 30)
                .map((m: { category?: string; title?: string; content?: string }) =>
                  `- [${m.category || 'note'}] ${m.title ? `${m.title}: ` : ''}${m.content || ''}`
                )
                .join('\n')
            : '(none yet)'
        }\n\nRecent Conversation Exchange:\n${
          Array.isArray(body?.recentTurns)
            ? body.recentTurns
                .slice(-10)
                .map((t: { role: string; content: string }) => `${t.role}: ${t.content}`)
                .join('\n')
            : String(body?.prompt || '')
        }`
      : mode === 'roundtable'
        ? `Active Round-Table Participants:\n${
            Array.isArray(body?.participants)
              ? body.participants
                  .map(
                    (p: { id: string; name: string; vibe: string; personality: string; language_style: string }) =>
                      `- id="${p.id}", name="${p.name}", vibe="${p.vibe}", style="${p.language_style}", personality="${p.personality}"`
                  )
                  .join('\n')
              : ''
          }\n\n${String(body?.prompt || '')}`
        : mode === 'code_gen'
          ? `Build a complete, self-contained single-file HTML/CSS/JS web app for:\n${String(body?.prompt || '')}`
          : String(body?.prompt ?? '');

  const generationConfig: Record<string, unknown> = {};
  if (thinkingMode) {
    generationConfig.thinkingConfig = { thinkingLevel: 'HIGH' };
  }
  if (!body?.useWebSearch || thinkingMode) {
    generationConfig.responseMimeType = 'application/json';
    if (mode === 'brain_reflect') {
      generationConfig.responseSchema = {
        type: 'OBJECT',
        properties: {
          internalThought: { type: 'STRING' },
          memoriesToSave: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                category: { type: 'STRING' },
                title: { type: 'STRING' },
                content: { type: 'STRING' },
              },
              required: ['category', 'title', 'content'],
            },
          },
        },
        required: ['internalThought', 'memoriesToSave'],
      };
    } else if (mode === 'roundtable') {
      generationConfig.responseSchema = {
        type: 'OBJECT',
        properties: {
          speaker_character_id: { type: 'STRING' },
          internalThought: { type: 'STRING' },
          text: { type: 'STRING' },
          spokenText: { type: 'STRING' },
          emotion: { type: 'STRING' },
          memoriesToSave: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                category: { type: 'STRING' },
                title: { type: 'STRING' },
                content: { type: 'STRING' },
              },
              required: ['category', 'title', 'content'],
            },
          },
        },
        required: ['speaker_character_id', 'text', 'emotion'],
      };
    } else if (mode === 'code_gen') {
      generationConfig.responseSchema = {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING' },
          html: { type: 'STRING' },
          summary: { type: 'STRING' },
        },
        required: ['title', 'html', 'summary'],
      };
    } else {
      generationConfig.responseSchema = {
        type: 'OBJECT',
        properties: {
          internalThought: { type: 'STRING' },
          reply: { type: 'STRING' },
          spokenText: { type: 'STRING' },
          emotion: { type: 'STRING' },
          memoriesToSave: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                category: { type: 'STRING' },
                title: { type: 'STRING' },
                content: { type: 'STRING' },
              },
              required: ['category', 'title', 'content'],
            },
          },
        },
        required: ['internalThought', 'reply', 'spokenText', 'emotion', 'memoriesToSave'],
      };
    }
  }

  const payload: Record<string, unknown> = {
    contents: [
      ...historyContents,
      { role: 'user', parts: [{ text: promptText }] },
    ],
    generationConfig,
  };
  if (body?.systemInstruction || mode === 'brain_reflect') {
    payload.systemInstruction = {
      parts: [
        {
          text:
            String(body?.systemInstruction || '') ||
            'You are the autonomous cognitive brain of VOXA. Reflect independently and continuously curate personal memories without duplicates.',
        },
      ],
    };
  }
  if (body?.useWebSearch && !thinkingMode && mode === 'chat') {
    payload.tools = [{ googleSearch: {} }];
  }

  const upstream = await fetch(`${baseUrl}/models/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': env.GEMINI_API_KEY,
    },
    body: JSON.stringify(payload),
  });

  const data = await upstream.json();
  if (!upstream.ok) {
    return Response.json(
      { error: data?.error?.message || 'AI text request failed' },
      { status: upstream.status, headers }
    );
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  if (mode === 'chat' && !body?.useWebSearch) {
    try {
      const parsed = JSON.parse(rawText.trim());
      const memoriesToSave = Array.isArray(parsed.memoriesToSave)
        ? parsed.memoriesToSave
        : parsed.memoryToSave
          ? [{ category: 'note', title: 'Remembered', content: String(parsed.memoryToSave) }]
          : [];
      return Response.json(
        {
          text: parsed.reply ?? rawText,
          spokenText: parsed.spokenText || parsed.reply || rawText,
          internalThought: parsed.internalThought || '',
          emotion: parsed.emotion ?? 'calm',
          memoriesToSave,
          memoryToSave: memoriesToSave[0]?.content || null,
          sources: [],
          modelUsed: model,
        },
        { headers }
      );
    } catch {
      return Response.json({ text: rawText, spokenText: rawText, emotion: 'calm' }, { headers });
    }
  }

  if (mode === 'roundtable' || mode === 'code_gen' || mode === 'brain_reflect') {
    try {
      return Response.json(JSON.parse(rawText.trim()), { headers });
    } catch {
      return Response.json({ error: 'Invalid structured JSON from AI model' }, { status: 502, headers });
    }
  }

  return Response.json({ text: rawText, spokenText: rawText, emotion: 'calm', sources: [] }, { headers });
};
