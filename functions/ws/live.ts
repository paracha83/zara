// Live voice now connects directly to Google's constrained WebSocket endpoint
// using a short-lived token returned by /api/live-token. Cloudflare Workers
// does not support outbound WebSocket proxy connections, so this route is retired.
export const onRequestGet = () =>
  new Response("Use the secure Gemini Live token flow at /api/live-token.", {
    status: 410,
    headers: { "Cache-Control": "no-store" },
  });
