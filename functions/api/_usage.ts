import type { Env } from "./_auth";

type UsageKind = "voice_seconds" | "text_calls" | "images" | "tts_calls" | "code_gen" | "vision_calls" | "voice_turns";
interface UsageWindow { startedAt: number; amount: number }

const windows = new Map<string, UsageWindow>();
const LIMITS: Record<UsageKind, number> = {
  voice_seconds: 900,
  text_calls: 30,
  images: 5,
  tts_calls: 20,
  code_gen: 3,
  vision_calls: 20,
  voice_turns: 30,
};

export async function incrementUsageCounter(
  _env: Env,
  request: Request,
  kind: UsageKind,
  amount = 1,
): Promise<{ allowed: boolean; retryAfter: number }> {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = ip + ":" + kind;
  const now = Date.now();
  const duration = 60_000;
  const entry = windows.get(key);

  if (!entry || now - entry.startedAt >= duration) {
    windows.set(key, { startedAt: now, amount });
    return { allowed: true, retryAfter: 0 };
  }
  if (entry.amount + amount > LIMITS[kind]) {
    return { allowed: false, retryAfter: Math.max(1, Math.ceil((duration - (now - entry.startedAt)) / 1000)) };
  }
  entry.amount += amount;

  if (windows.size > 2_000) {
    for (const [entryKey, value] of windows) {
      if (now - value.startedAt >= duration) windows.delete(entryKey);
    }
  }
  return { allowed: true, retryAfter: 0 };
}
