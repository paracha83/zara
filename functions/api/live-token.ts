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
  await incrementUsageCounter(env, request.headers.get('Authorization'), 'voice_seconds', 60);

  // TODO: Mint Gemini Live ephemeral token or route via Cloudflare Worker WebSocket relay.
  return Response.json(
    { mode: 'ws_relay', wsPath: '/ws/live', model: 'gemini-3.8-live' },
    { headers }
  );
};
