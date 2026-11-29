import assert from "node:assert/strict";

let BASE_URL = process.env.ZARA_BASE_URL || "https://zara-9vp.pages.dev";
while (BASE_URL.endsWith("/")) BASE_URL = BASE_URL.slice(0, -1);
const EXPECTED_COMMIT = process.env.EXPECTED_COMMIT || "";
const TOKEN = process.env.ZARA_SMOKE_BEARER_TOKEN || "";
const TIMEOUT_MS = 90_000;
const SAMPLE_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAIAAAACACAIAAABMXPacAAACSElEQVR42u3dPU4cQRDFcVPyEXwIR8RO9hDcgMCxD0PsgBv4ECTEjvYQm5I4coCECLABsTP10b8XrbQCvXr/rprtntXOxcPDn0+UpxABAAAQAAAQAAAQAAAQAAAQAADQPvo8o4xvP6/+9db991+VnV+0Po7+T+5dSHQF8K7oK2OIpdL/4N8CcJ4ESzGI1dKvxsDHUACSlm2RJtABAABAACTsoYrsyHQAABnLts6BRDMAx8vD7c1pTPrNABwvD48vPsKg2mFcm9PQp/Sf6/rHl77RdwLwYvpvJHF7c/r6+65saQ0AvJr+W1SWQayQ/hn/j32AfUDD5V9ZRa8B20Vf7WJQDsA+q74OhkIA9h84FTCUAJA763MxxOLppxuIxdNPtxHSzzUT0s+1FNLPNRbSz7UX0s81GdLPtRrSzzXsODpZYfnn2g7p55o3gqaPoAF3tTYtQQeM7oAxN3W3K0QHzO2AYd9p2KgcHbDGRoz2BjDyO1VbFKUDjCAACAAAXIGTStMBRhAABAAABAAABAAABAAA1B1A5V8nqVaaDjCCACAAAHAdTipKBxhBAJhCieXogNEjaEwTbFeIDph+ER7QBJuWoAMW+Bjaugm2Nh8zyuhr2whaZifcrgn2MRzzSuplNaYW1sVkzC6vvr1YocjKxmKdUmtaitUKrmYm1iy7jo1YufgKBjzAIVkeYQLAvhg8xCcNQ83Nx5BnSfbdeLd5muq7YDQ69esHYJjckAEAAAIAAAIAAAIAAAIAAAIAAAIAAAIAAAJgtv4CFJvk61BubZoAAAAASUVORK5CYII=";

function log(message) {
  console.log("[Zara live smoke] " + message);
}

async function request(path, init = {}, timeoutMs = TIMEOUT_MS) {
  const response = await fetch(BASE_URL + path, {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const bodyText = await response.text();
  let data = bodyText;
  try { data = bodyText ? JSON.parse(bodyText) : null; } catch { /* Keep non-JSON response text. */ }
  return { response, data, bodyText };
}

function authHeaders() {
  return TOKEN ? { Authorization: "Bearer " + TOKEN } : {};
}

async function postJson(path, body) {
  const { response, data, bodyText } = await request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(body),
  });
  assert.equal(response.status, 200, path + " failed (" + response.status + "): " + String(data?.error || bodyText).slice(0, 500));
  assert.ok(data && typeof data === "object", path + " returned invalid JSON");
  return data;
}

async function waitForExpectedDeployment() {
  const deadline = Date.now() + 240_000;
  let last = "health endpoint not ready";
  while (Date.now() < deadline) {
    try {
      const { response, data } = await request("/api/health", {}, 12_000);
      if (response.ok && data?.ok) {
        const actual = data.release?.commitSha || "";
        if (!EXPECTED_COMMIT || actual === EXPECTED_COMMIT) return data;
        last = "waiting for Pages commit " + EXPECTED_COMMIT + "; currently " + (actual || "unknown");
      } else {
        last = "health returned HTTP " + response.status;
      }
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 5_000));
  }
  throw new Error("Production deployment did not become ready: " + last);
}

async function main() {
  log("Checking production page and matching deployment commit.");
  const home = await request("/", {}, 20_000);
  assert.equal(home.response.status, 200, "Production homepage is not healthy");
  assert.ok((home.response.headers.get("content-type") || "").toLowerCase().includes("text/html"), "Production homepage did not return HTML");
  assert.ok(home.bodyText.toLowerCase().includes("<html"), "Production homepage HTML document is missing");

  const health = await waitForExpectedDeployment();
  assert.equal(health.ai?.configured, true, "Cloudflare AI binding is not configured");
  assert.ok(health.release?.commitSha, "Health endpoint did not expose the Pages commit SHA");
  log("Health OK: " + health.release.commitSha + " (" + health.release.branch + ").");

  if (health.auth?.required && !TOKEN) {
    throw new Error("Production AI routes require Supabase authentication. Add ZARA_SMOKE_BEARER_TOKEN to GitHub Actions secrets to enable authenticated live tests.");
  }

  const allowedCors = await request("/api/ai-text", {
    method: "OPTIONS",
    headers: { Origin: BASE_URL },
  }, 15_000);
  assert.equal(allowedCors.response.status, 204, "Allowed CORS preflight failed");
  assert.equal(allowedCors.response.headers.get("access-control-allow-origin"), BASE_URL, "Allowed CORS origin was not echoed");

  const blockedOrigin = await request("/api/ai-text", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://not-allowed.invalid" },
    body: JSON.stringify({ mode: "chat", prompt: "This request must be blocked." }),
  }, 15_000);
  assert.equal(blockedOrigin.response.status, 403, "An untrusted browser origin was not blocked");
  log("Origin protection OK.");

  log("Testing real Gemma chat inference.");
  const chat = await postJson("/api/ai-text", {
    mode: "chat",
    prompt: "Roman Urdu mein ek chhota jumla bolo: Zara ka live test pass ho gaya.",
    systemInstruction: "You are Zara, a helpful Pakistani Urdu assistant. Keep replies concise.",
    thinkingMode: false,
  });
  assert.ok(typeof chat.text === "string" && chat.text.trim().length > 2, "Chat returned no readable reply");
  assert.ok(String(chat.modelUsed || "").includes("gemma"), "Chat did not use the configured Gemma model");
  assert.ok(["calm", "happy", "excited", "sad", "caring", "surprised", "serious"].includes(chat.emotion), "Chat returned an unsupported emotion");
  log("Gemma chat OK (" + String(chat.text).slice(0, 90) + ").");

  log("Testing English female TTS followed by Whisper transcription.");
  const tts = await postJson("/api/ai-tts", {
    text: "Zara live voice test. Please say hello.",
    voiceName: "Kore",
    languageStyle: "english",
    style: "Warm, natural, friendly female assistant",
    speakingSpeed: 0.98,
  });
  assert.ok(typeof tts.audioBase64 === "string" && tts.audioBase64.length > 100, "TTS returned no audio data");
  assert.equal(tts.mimeType, "audio/mpeg", "TTS did not return MPEG audio");
  const audio = Buffer.from(tts.audioBase64, "base64");
  assert.ok(audio.byteLength > 100, "TTS audio payload is empty");
  const stt = await request("/api/voice-turn", {
    method: "POST",
    headers: { "Content-Type": "audio/mpeg", ...authHeaders() },
    body: audio,
  });
  assert.equal(stt.response.status, 200, "/api/voice-turn failed (" + stt.response.status + "): " + String(stt.data?.error || stt.bodyText).slice(0, 500));
  assert.ok(typeof stt.data?.text === "string" && stt.data.text.trim().length > 2, "Whisper returned no transcription");
  log("Aura TTS + Whisper STT OK: " + stt.data.text.trim().slice(0, 100));

  log("Testing Moondream camera-image understanding.");
  const vision = await postJson("/api/ai-vision", {
    imageDataUrl: SAMPLE_PNG,
    question: "What is the main object visible? Answer briefly and describe only visible content.",
  });
  assert.ok(typeof vision.text === "string" && vision.text.trim().length > 2, "Vision model returned no description");
  assert.ok(String(vision.modelUsed || "").includes("moondream"), "Unexpected vision model");
  log("Moondream vision OK: " + vision.text.trim().slice(0, 120));

  log("Testing FLUX image generation.");
  const generated = await postJson("/api/ai-image", {
    prompt: "A polished friendly female AI assistant emblem, abstract violet and cyan voice orb, clean premium minimal 3D render, no words or letters.",
    style: "premium technology product icon",
    aspectRatio: "1:1",
  });
  assert.ok(typeof generated.imageDataUrl === "string" && generated.imageDataUrl.startsWith("data:image/"), "Image generation returned no image data URL");
  assert.ok(generated.imageDataUrl.length > 2_000, "Generated image payload is unexpectedly small");
  assert.ok(String(generated.modelUsed || "").includes("flux"), "Unexpected image model");
  log("FLUX image generation OK (" + generated.imageDataUrl.length + " data-URL characters).");

  log("PASS: production page, deployment identity, CORS, origin security, Gemma chat, Aura TTS, Whisper STT, Moondream vision and FLUX image generation.");
}

main().catch((error) => {
  console.error("[Zara live smoke] FAIL:", error instanceof Error ? error.stack || error.message : error);
  process.exitCode = 1;
});
