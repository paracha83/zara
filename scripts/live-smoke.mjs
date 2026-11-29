import assert from 'node:assert/strict';

const baseUrl = new URL(process.env.ZARA_BASE_URL || 'https://zara-9vp.pages.dev');
const expectedCommit = process.env.EXPECTED_COMMIT || process.env.GITHUB_SHA || '';
const expectedBranch = process.env.EXPECTED_BRANCH || 'main';
const smokeToken = process.env.ZARA_SMOKE_BEARER_TOKEN || '';
const timeoutMs = 90_000;
const samplePng = "data:image/jpeg;base64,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";
const authHeaders = () => smokeToken ? { Authorization: 'Bearer ' + smokeToken } : {};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, init = {}) {
  return fetch(new URL(path, baseUrl), {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

let health = null;
let lastProblem = 'The health endpoint did not return a successful response.';

for (let attempt = 1; attempt <= 60; attempt += 1) {
  try {
    const response = await request('/api/health', {
      headers: {
        accept: 'application/json',
        'cache-control': 'no-cache',
      },
    });

    if (response.ok) {
      const candidate = await response.json();
      const commitMatches = !expectedCommit || candidate.deploymentInfo?.commit === expectedCommit;
      const branchMatches = !expectedCommit || candidate.deploymentInfo?.branch === expectedBranch;

      if (candidate.ok && candidate.ai?.configured && candidate.voice?.configured && commitMatches && branchMatches) {
        health = candidate;
        break;
      }

      lastProblem = [
        !candidate.ok ? 'Health endpoint did not report ok=true.' : '',
        !candidate.ai?.configured ? 'Cloudflare Workers AI binding is not configured.' : '',
        !candidate.voice?.configured ? 'Voice provider is not configured.' : '',
        !commitMatches ? 'Production is still serving a different commit.' : '',
        !branchMatches ? 'Production deployment branch is not main.' : '',
      ].filter(Boolean).join(' ');
    } else {
      lastProblem = 'Health endpoint returned HTTP ' + response.status + '.';
    }
  } catch (error) {
    lastProblem = error instanceof Error ? error.message : String(error);
  }

  if (attempt < 60) await sleep(5_000);
}

assert.ok(health, 'Deployment did not become healthy: ' + lastProblem);
if (health.auth?.required && !smokeToken) {
  throw new Error('AI routes require Supabase authentication. Add a dedicated ZARA_SMOKE_BEARER_TOKEN GitHub Actions secret.');
}
console.log('PASS: /api/health reports the expected deployment commit and configured AI/voice providers.');

// These paths must return the SPA shell directly on a hard refresh.
for (const path of ['/', '/app', '/onboarding/signup']) {
  const response = await request(path, { headers: { accept: 'text/html' } });
  assert.equal(response.status, 200, path + ' should return the SPA shell (got HTTP ' + response.status + ').');
  assert.match(response.headers.get('content-type') || '', /text\/html/i, path + ' should return HTML.');
  console.log('PASS: ' + path + ' returns the app shell.');
}

// Check CORS preflight and safe validation paths without generating paid AI output.
for (const path of ['/api/ai-text', '/api/ai-image', '/api/ai-vision', '/api/voice-turn', '/api/ai-tts']) {
  const response = await request(path, {
    method: 'OPTIONS',
    headers: {
      Origin: baseUrl.origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  });
  assert.equal(response.status, 204, path + ' should answer CORS preflight.');
  assert.equal(response.headers.get('access-control-allow-origin'), baseUrl.origin, path + ' should allow the same-site origin.');
  console.log('PASS: ' + path + ' CORS preflight.');
}

const invalidRequests = [
  {
    path: '/api/ai-text',
    body: { mode: '__live_smoke_invalid_mode__', prompt: 'smoke test' },
    expected: [400, 401],
  },
  { path: '/api/ai-image', body: {}, expected: [400, 401] },
  { path: '/api/ai-vision', body: {}, expected: [400, 401] },
  { path: '/api/voice-turn', body: {}, expected: [401, 415] },
  { path: '/api/ai-tts', body: {}, expected: [400, 401] },
];

for (const test of invalidRequests) {
  const response = await request(test.path, {
    method: 'POST',
    headers: {
      Origin: baseUrl.origin,
      'Content-Type': 'application/json',
      ...authHeaders(),
    },
    body: JSON.stringify(test.body),
  });
  assert.ok(
    test.expected.includes(response.status),
    test.path + ' should reject a malformed request safely (got HTTP ' + response.status + ').',
  );
  console.log('PASS: ' + test.path + ' rejects malformed input with HTTP ' + response.status + '.');
}

// Run one real, short chat completion so this deployment smoke test checks
// the Workers AI binding and final-answer parsing, not just API routing.
const aiResponse = await request('/api/ai-text', {
  method: 'POST',
  headers: {
    Origin: baseUrl.origin,
    'Content-Type': 'application/json',
    ...authHeaders(),
  },
  body: JSON.stringify({
    mode: 'chat',
    prompt: 'Reply in one brief, friendly sentence and include the words Zara live model test passed.',
    history: [],
    thinkingMode: false,
  }),
});
const aiData = await aiResponse.json().catch(() => ({}));
assert.equal(
  aiResponse.status,
  200,
  '/api/ai-text real model probe failed (HTTP ' + aiResponse.status + '): ' + (aiData.error || 'Unknown error'),
);
assert.ok(typeof aiData.text === 'string' && aiData.text.trim(), 'Workers AI must return a non-empty final text reply.');
assert.ok(typeof aiData.spokenText === 'string' && aiData.spokenText.trim(), 'Workers AI must return non-empty spoken text.');
assert.equal(aiData.modelUsed, '@cf/google/gemma-4-26b-a4b-it', 'Production chat should use the configured Workers AI model.');
console.log('PASS: live Workers AI chat returns a non-empty final and spoken response.');

const blockedOrigin = await request('/api/ai-text', {
  method: 'POST',
  headers: {
    Origin: 'https://not-allowed.invalid',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ mode: 'chat', prompt: 'This request must be blocked.' }),
});
assert.equal(blockedOrigin.status, 403, 'An untrusted browser origin must be rejected.');
console.log('PASS: untrusted Origin is rejected with HTTP 403.');

console.log('Testing Aura English TTS.');
const ttsResponse = await request('/api/ai-tts', {
  method: 'POST',
  headers: {
    Origin: baseUrl.origin,
    'Content-Type': 'application/json',
    ...authHeaders(),
  },
  body: JSON.stringify({
    text: 'Zara live voice test. Please say hello.',
    voiceName: 'Kore',
    languageStyle: 'english',
    style: 'Warm, natural, friendly female assistant',
    speakingSpeed: 0.98,
  }),
});
const ttsData = await ttsResponse.json().catch(() => ({}));
assert.equal(ttsResponse.status, 200, '/api/ai-tts failed (HTTP ' + ttsResponse.status + '): ' + (ttsData.error || 'Unknown error'));
assert.ok(typeof ttsData.audioBase64 === 'string' && ttsData.audioBase64.length > 100, 'Aura did not return audio bytes.');
assert.equal(ttsData.mimeType, 'audio/mpeg', 'Aura should return MPEG audio.');
console.log('PASS: Aura English TTS returned audio.');

console.log('Testing Whisper using the real Aura audio result.');
const audioBytes = Buffer.from(ttsData.audioBase64, 'base64');
assert.ok(audioBytes.byteLength > 100, 'Generated audio buffer is empty.');
const transcriptionResponse = await request('/api/voice-turn', {
  method: 'POST',
  headers: {
    Origin: baseUrl.origin,
    'Content-Type': 'audio/mpeg',
    ...authHeaders(),
  },
  body: audioBytes,
});
const transcription = await transcriptionResponse.json().catch(() => ({}));
assert.equal(transcriptionResponse.status, 200, '/api/voice-turn failed (HTTP ' + transcriptionResponse.status + '): ' + (transcription.error || 'Unknown error'));
assert.ok(typeof transcription.text === 'string' && transcription.text.trim().length > 2, 'Whisper returned no transcription.');
console.log('PASS: Whisper transcribed Aura audio: ' + transcription.text.trim().slice(0, 100));

console.log('Testing Moondream camera snapshot understanding (JPEG format, matching the browser camera capture).');
const visionResponse = await request('/api/ai-vision', {
  method: 'POST',
  headers: {
    Origin: baseUrl.origin,
    'Content-Type': 'application/json',
    ...authHeaders(),
  },
  body: JSON.stringify({
    imageDataUrl: samplePng,
    question: 'What is the main object visible? Answer briefly and describe only visible content.',
  }),
});
const vision = await visionResponse.json().catch(() => ({}));
assert.equal(visionResponse.status, 200, '/api/ai-vision failed (HTTP ' + visionResponse.status + '): ' + [vision.error, vision.details].filter(Boolean).join(' — '));
assert.ok(typeof vision.text === 'string' && vision.text.trim().length > 2, 'Moondream returned no visible-scene description.');
assert.ok(String(vision.modelUsed || '').includes('moondream'), 'Unexpected vision model was used.');
console.log('PASS: Moondream vision: ' + vision.text.trim().slice(0, 100));

console.log('Testing FLUX image generation.');
const imageResponse = await request('/api/ai-image', {
  method: 'POST',
  headers: {
    Origin: baseUrl.origin,
    'Content-Type': 'application/json',
    ...authHeaders(),
  },
  body: JSON.stringify({
    prompt: 'A polished friendly female AI assistant emblem, abstract violet and cyan voice orb, clean premium minimal 3D render, no words or letters.',
    style: 'premium technology product icon',
    aspectRatio: '1:1',
  }),
});
const imageResult = await imageResponse.json().catch(() => ({}));
assert.equal(imageResponse.status, 200, '/api/ai-image failed (HTTP ' + imageResponse.status + '): ' + (imageResult.error || 'Unknown error'));
assert.ok(typeof imageResult.imageDataUrl === 'string' && imageResult.imageDataUrl.startsWith('data:image/'), 'FLUX returned no image data URL.');
assert.ok(imageResult.imageDataUrl.length > 2_000, 'FLUX image payload is unexpectedly small.');
assert.ok(String(imageResult.modelUsed || '').includes('flux'), 'Unexpected image model was used.');
console.log('PASS: FLUX generated an image (' + imageResult.imageDataUrl.length + ' data-URL characters).');

console.log('Zara end-to-end live smoke test completed successfully.');
