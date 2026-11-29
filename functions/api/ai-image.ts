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
  await incrementUsageCounter(env, request.headers.get('Authorization'), 'images', 1);

  const body = await request.json();
  const baseUrl =
    env.CF_AI_GATEWAY_BASE_URL ||
    'https://generativelanguage.googleapis.com/v1beta';

  const upstream = await fetch(
    `${baseUrl}/models/gemini-3.1-flash-lite-image:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: String(body?.prompt ?? '') }] }],
      }),
    }
  );
  const data = await upstream.json();
  return Response.json(data, { status: upstream.status, headers });
};
