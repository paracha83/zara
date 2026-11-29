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
  await incrementUsageCounter(env, request.headers.get('Authorization'), 'tts_calls', 1);

  const body = await request.json();
  const text = String(body?.text ?? '').trim();
  if (!text) {
    return Response.json({ error: 'Text is required for TTS.' }, { status: 400, headers });
  }

  const languageStyle = String(body?.languageStyle || 'urdu');
  const speedNum = Number(body?.speakingSpeed) || 1.0;
  const paceCue =
    speedNum < 0.92
      ? 'unhurried, calm, thoughtful pacing'
      : speedNum > 1.08
        ? 'lively, crisp conversational pacing'
        : 'natural everyday conversational pacing';

  const defaultUrduVoiceStyle =
    languageStyle === 'english'
      ? `Warm, natural, expressive human conversational voice with ${paceCue}`
      : `Natural native Pakistani Urdu speaker; warm, intimate, realistic human conversational cadence with natural breathing, authentic Urdu phonetics, subtle pauses, and ${paceCue}`;
  const style = String(body?.style || '').trim()
    ? `${String(body.style).trim()}. ${defaultUrduVoiceStyle}`
    : defaultUrduVoiceStyle;

  // TODO: Confirm exact Cloudflare AI Gateway v1alpha Google AI Studio base path for 3.8 TTS models.
  const baseUrl =
    env.CF_AI_GATEWAY_BASE_URL ||
    'https://generativelanguage.googleapis.com/v1alpha';

  const upstream = await fetch(
    `${baseUrl}/models/gemini-3.8-flash-tts:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text, speechMetadata: { style } }],
          },
        ],
        generationConfig: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: String(body?.voiceName || 'Kore') },
            },
          },
        },
      }),
    }
  );

  const data = await upstream.json();
  if (!upstream.ok) {
    return Response.json(
      { error: data?.error?.message || 'TTS generation failed' },
      { status: upstream.status, headers }
    );
  }

  const audioBase64 =
    data?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!audioBase64) {
    return Response.json(
      { error: 'TTS model returned no audio data.' },
      { status: 502, headers }
    );
  }

  return Response.json(
    { audioBase64, mimeType: 'audio/wav' },
    { status: 200, headers }
  );
};
