import assert from 'node:assert/strict';

const baseUrl = new URL(process.env.ZARA_BASE_URL || 'https://zara-9vp.pages.dev');
const expectedCommit = process.env.EXPECTED_COMMIT || process.env.GITHUB_SHA || '';
const timeoutMs = 30_000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(path, init = {}) {
  return fetch(new URL(path, baseUrl), {
    ...init,
    signal: AbortSignal.timeout(timeoutMs),
  });
}

let health = null;
let lastProblem = 'The health endpoint did not return a successful response.';

for (let attempt = 1; attempt <= 30; attempt += 1) {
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
      const branchMatches = !expectedCommit || candidate.deploymentInfo?.branch === 'main';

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

  if (attempt < 30) await sleep(5_000);
}

assert.ok(health, 'Production deployment did not become healthy: ' + lastProblem);
console.log('PASS: /api/health reports the expected production commit and configured AI/voice providers.');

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

console.log('Zara production smoke test completed successfully.');
