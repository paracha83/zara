import { corsHeaders, isAllowedOrigin, verifySupabaseJwt, type Env } from "./_auth";
import { incrementUsageCounter } from "./_usage";

type AiMode = "chat" | "code_gen" | "roundtable" | "brain_reflect";

function schemaFor(mode: AiMode) {
  const memory = {
    type: "OBJECT",
    properties: {
      category: { type: "STRING" },
      title: { type: "STRING" },
      content: { type: "STRING" },
    },
    required: ["category", "title", "content"],
  };
  if (mode === "brain_reflect") {
    return {
      type: "OBJECT",
      properties: {
        internalThought: { type: "STRING" },
        memoriesToSave: { type: "ARRAY", items: memory },
      },
      required: ["internalThought", "memoriesToSave"],
    };
  }
  if (mode === "roundtable") {
    return {
      type: "OBJECT",
      properties: {
        speaker_character_id: { type: "STRING" },
        internalThought: { type: "STRING" },
        text: { type: "STRING" },
        spokenText: { type: "STRING" },
        emotion: { type: "STRING" },
        memoriesToSave: { type: "ARRAY", items: memory },
      },
      required: ["speaker_character_id", "text", "emotion"],
    };
  }
  if (mode === "code_gen") {
    return {
      type: "OBJECT",
      properties: {
        title: { type: "STRING" },
        html: { type: "STRING" },
        summary: { type: "STRING" },
      },
      required: ["title", "html", "summary"],
    };
  }
  return {
    type: "OBJECT",
    properties: {
      internalThought: { type: "STRING" },
      reply: { type: "STRING" },
      spokenText: { type: "STRING" },
      emotion: { type: "STRING" },
      memoriesToSave: { type: "ARRAY", items: memory },
    },
    required: ["internalThought", "reply", "spokenText", "emotion", "memoriesToSave"],
  };
}

export const onRequestOptions = ({ request, env }: { request: Request; env: Env }) =>
  new Response(null, { status: 204, headers: corsHeaders(env, request.headers.get("Origin"), request.url) });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const headers = corsHeaders(env, request.headers.get("Origin"), request.url);
  if (!isAllowedOrigin(request, env)) {
    return Response.json({ error: "Origin is not allowed." }, { status: 403, headers });
  }
  const user = await verifySupabaseJwt(request, env);
  if (env.SUPABASE_URL && !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401, headers });
  }
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 96_000) {
    return Response.json({ error: "Request is too large." }, { status: 413, headers });
  }

  const body = await request.json().catch(() => null) as Record<string, any> | null;
  if (!body || typeof body !== "object") {
    return Response.json({ error: "A valid JSON body is required." }, { status: 400, headers });
  }
  const mode = String(body.mode || "chat") as AiMode;
  if (!["chat", "code_gen", "roundtable", "brain_reflect"].includes(mode)) {
    return Response.json({ error: "Unsupported AI mode." }, { status: 400, headers });
  }
  const prompt = String(body.prompt || "").trim();
  if (!prompt && mode !== "brain_reflect") {
    return Response.json({ error: "Prompt is required." }, { status: 400, headers });
  }
  if (prompt.length > 24_000) {
    return Response.json({ error: "Prompt is too long." }, { status: 413, headers });
  }

  const usage = await incrementUsageCounter(env, request, mode === "code_gen" ? "code_gen" : "text_calls");
  if (!usage.allowed) {
    return Response.json({ error: "Request limit reached. Please try again shortly." }, {
      status: 429,
      headers: { ...headers, "Retry-After": String(usage.retryAfter) },
    });
  }

  const thinkingMode = Boolean(body.thinkingMode) || mode === "code_gen";
  const model = thinkingMode ? "gemini-3.8-flash" : "gemini-3.5-flash-lite";
  const baseUrl = (env.CF_AI_GATEWAY_BASE_URL || "https://generativelanguage.googleapis.com/v1beta").replace(/\/+$/, "");
  let gateway: URL;
  try {
    gateway = new URL(baseUrl);
  } catch {
    return Response.json({ error: "AI gateway URL is invalid." }, { status: 500, headers });
  }
  if (gateway.protocol !== "https:" || !["generativelanguage.googleapis.com", "gateway.ai.cloudflare.com"].includes(gateway.hostname)) {
    return Response.json({ error: "AI gateway host is not allowed." }, { status: 500, headers });
  }

  const history = Array.isArray(body.history)
    ? body.history.slice(-16).map((item: any) => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: String(item.content || "").slice(0, 8_000) }],
      })).filter((item: any) => Boolean(item.parts[0].text))
    : [];

  let promptText = prompt;
  if (mode === "brain_reflect") {
    const existing = Array.isArray(body.existingMemories)
      ? body.existingMemories.slice(0, 30).map((item: any) =>
          "- [" + String(item.category || "note") + "] " +
          (item.title ? String(item.title) + ": " : "") + String(item.content || "").slice(0, 500)
        ).join("\n")
      : "(none yet)";
    const turns = Array.isArray(body.recentTurns)
      ? body.recentTurns.slice(-10).map((item: any) =>
          String(item.role || "user") + ": " + String(item.content || "").slice(0, 2_000)
        ).join("\n")
      : prompt;
    promptText = "Existing Known Memories:\n" + existing +
      "\n\nRecent Conversation Exchange:\n" + turns +
      "\n\nReflect on useful new or updated facts. Do not invent details or duplicate existing memories.";
  } else if (mode === "roundtable") {
    const participants = Array.isArray(body.participants)
      ? body.participants.slice(0, 8).map((item: any) =>
          '- id="' + String(item.id || "") + '", name="' + String(item.name || "") +
          '", vibe="' + String(item.vibe || "") + '", style="' +
          String(item.language_style || "") + '", personality="' +
          String(item.personality || "").slice(0, 500) + '"'
        ).join("\n")
      : "";
    promptText = "Active Round-Table Participants:\n" + participants + "\n\n" + prompt;
  } else if (mode === "code_gen") {
    promptText = "Build a secure, complete, self-contained single-file HTML/CSS/JS web app for:\n" + prompt;
  }

  if (env.AI) {
    const historyMessages = Array.isArray(body.history)
      ? body.history.slice(-16).map((item: any) => ({
          role: item.role === "assistant" ? "assistant" : "user",
          content: String(item.content || "").slice(0, 8_000),
        })).filter((item: any) => Boolean(item.content))
      : [];
    const systemText = [
      String(body.systemInstruction || "You are Zara, a helpful, emotionally aware AI assistant.").slice(0, 12_000),
      "Speak naturally in Pakistani Urdu, Roman Urdu, or English according to the user.",
      "Never claim to have browsed the live internet unless a search tool actually returned sources.",
      "Never reveal chain-of-thought or private deliberation. If internalThought is requested, provide only one short high-level summary sentence, never step-by-step reasoning.",
      "The emotion field must be exactly one of: calm, happy, excited, sad, caring, surprised, serious.",
      mode === "roundtable" ? "speaker_character_id must exactly match one of the participant IDs supplied in the prompt." : "",
      mode === "chat" && !body.useWebSearch
        ? "Return a JSON object with keys internalThought, reply, spokenText, emotion, memoriesToSave. emotion must be one of calm, happy, excited, sad, caring, surprised, serious."
        : "",
      mode === "brain_reflect"
        ? "Return JSON with exactly these keys: internalThought (one concise high-level summary sentence, never chain-of-thought) and memoriesToSave (array of objects with category, title, content)."
        : "",
      mode === "roundtable"
        ? "Return JSON with exactly these keys: speaker_character_id (exact supplied participant ID), internalThought (one concise high-level summary sentence), text, spokenText, emotion (one of calm, happy, excited, sad, caring, surprised, serious), memoriesToSave (array of category, title, content objects)."
        : "",
      mode === "code_gen"
        ? "Return JSON with exactly these keys: title (short app title), html (complete runnable single-file HTML including inline CSS and JavaScript), summary (short description). Put the complete code in the html string. Do not use markdown fences."
        : "",
      body.useWebSearch ? "No live web search tool is available in this Workers AI path. Do not invent current facts or sources; clearly say when live verification is unavailable." : "",
    ].filter(Boolean).join("\n\n");
    const messages = [
      { role: "system", content: systemText },
      ...historyMessages,
      { role: "user", content: promptText },
    ];
    try {
      const result = await env.AI.run("@cf/google/gemma-4-26b-a4b-it", {
        messages,
        max_completion_tokens: mode === "code_gen" ? 8_000 : 2_048,
        temperature: mode === "code_gen" ? 0.2 : 0.65,
        // Keep ordinary replies fast and user-facing. Enable model reasoning only
        // when the user explicitly selects thinking mode.
        chat_template_kwargs: { enable_thinking: thinkingMode },
        ...(mode === "chat" && body.useWebSearch
          ? {}
          : { response_format: { type: "json_object" } }),
      });
      const rawCandidate = typeof result === "string"
        ? result
        : result?.response ?? result?.result ?? result?.choices?.[0]?.message?.content;
      const rawText = typeof rawCandidate === "string"
        ? rawCandidate
        : rawCandidate == null ? "" : JSON.stringify(rawCandidate);
      if (!rawText.trim()) {
        // Reasoning-capable models can return private reasoning without a
        // user-facing message. Never expose that internal reasoning as a reply.
        return Response.json({ error: "The AI model did not produce a user-facing reply. Please try again." }, { status: 502, headers });
      }
      if (mode === "chat" && !body.useWebSearch) {
        try {
          const parsed = JSON.parse(rawText);
          const reply = String(parsed.reply || parsed.text || "").trim();
          if (!reply) {
            return Response.json({ error: "The AI model returned an empty reply. Please try again." }, { status: 502, headers });
          }
          const allowedEmotions = new Set(["calm", "happy", "excited", "sad", "caring", "surprised", "serious"]);
          const emotion = allowedEmotions.has(String(parsed.emotion)) ? String(parsed.emotion) : "calm";
          const allowedCategories = new Set(["profile", "preference", "date", "note"]);
          const memoriesToSave = (Array.isArray(parsed.memoriesToSave) ? parsed.memoriesToSave : [])
            .slice(0, 5)
            .filter((item: any) => item && typeof item === "object")
            .map((item: any) => ({
              category: allowedCategories.has(String(item.category)) ? String(item.category) : "note",
              title: String(item.title || "").slice(0, 120),
              content: String(item.content || "").trim().slice(0, 1_000),
            }))
            .filter((item: any) => Boolean(item.content));
          return Response.json({
            text: reply.slice(0, 12_000),
            spokenText: String(parsed.spokenText || reply).trim().slice(0, 12_000),
            internalThought: String(parsed.internalThought || "").trim().slice(0, 240),
            emotion,
            memoriesToSave,
            memoryToSave: memoriesToSave[0]?.content || null,
            sources: [],
            modelUsed: "@cf/google/gemma-4-26b-a4b-it",
          }, { headers });
        } catch {
          return Response.json({
            text: rawText,
            spokenText: rawText,
            emotion: "calm",
            memoriesToSave: [],
            sources: [],
            modelUsed: "@cf/google/gemma-4-26b-a4b-it",
          }, { headers });
        }
      }
      if (mode !== "chat") {
        try {
          return Response.json(JSON.parse(rawText), { headers });
        } catch {
          return Response.json({ error: "Cloudflare Workers AI returned invalid structured data." }, { status: 502, headers });
        }
      }
      return Response.json({
        text: rawText,
        spokenText: rawText,
        emotion: "calm",
        memoriesToSave: [],
        sources: [],
        modelUsed: "@cf/google/gemma-4-26b-a4b-it",
        searchUnavailable: true,
      }, { headers });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Cloudflare Workers AI request failed.";
      return Response.json({ error: message }, { status: 502, headers });
    }
  }

  if (!env.GEMINI_API_KEY) {
    return Response.json({ error: "AI is not configured. Enable the Cloudflare AI binding or add GEMINI_API_KEY as a fallback secret." }, { status: 503, headers });
  }

  const generationConfig: Record<string, unknown> = {};
  if (thinkingMode) generationConfig.thinkingConfig = { thinkingLevel: "HIGH" };
  if (!body.useWebSearch || thinkingMode || mode !== "chat") {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = schemaFor(mode);
  }
  const payload: Record<string, unknown> = {
    contents: [...history, { role: "user", parts: [{ text: promptText }] }],
    generationConfig,
  };
  if (body.systemInstruction || mode === "brain_reflect") {
    payload.systemInstruction = {
      parts: [{
        text: String(body.systemInstruction || "") ||
          "You are Zara's memory reflection engine. Extract only facts supported by the conversation.",
      }],
    };
  }
  if (body.useWebSearch && !thinkingMode && mode === "chat") {
    payload.tools = [{ googleSearch: {} }];
  }

  try {
    const upstream = await fetch(baseUrl + "/models/" + model + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(55_000),
    });
    const data = await upstream.json().catch(() => ({})) as any;
    if (!upstream.ok) {
      return Response.json({ error: data?.error?.message || "Gemini AI request failed." }, {
        status: upstream.status,
        headers,
      });
    }
    const rawText = String(data?.candidates?.[0]?.content?.parts?.find((part: any) => part.text)?.text || "");
    if (!rawText) {
      return Response.json({ error: "Gemini returned an empty response." }, { status: 502, headers });
    }

    if (mode === "chat" && !body.useWebSearch) {
      try {
        const result = JSON.parse(rawText);
        const memoriesToSave = Array.isArray(result.memoriesToSave)
          ? result.memoriesToSave
          : result.memoryToSave
            ? [{ category: "note", title: "Remembered", content: String(result.memoryToSave) }]
            : [];
        return Response.json({
          text: result.reply || rawText,
          spokenText: result.spokenText || result.reply || rawText,
          internalThought: result.internalThought || "",
          emotion: result.emotion || "calm",
          memoriesToSave,
          memoryToSave: memoriesToSave[0]?.content || null,
          sources: [],
          modelUsed: model,
        }, { headers });
      } catch {
        return Response.json({
          text: rawText,
          spokenText: rawText,
          emotion: "calm",
          memoriesToSave: [],
          sources: [],
          modelUsed: model,
        }, { headers });
      }
    }

    if (mode !== "chat") {
      try {
        return Response.json(JSON.parse(rawText), { headers });
      } catch {
        return Response.json({ error: "Gemini returned invalid structured data." }, { status: 502, headers });
      }
    }
    const chunks = data?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const sources = chunks.map((chunk: any) => chunk.web)
      .filter((web: any) => Boolean(web?.uri))
      .map((web: any) => ({ uri: web.uri, title: web.title || web.uri }));
    return Response.json({ text: rawText, spokenText: rawText, emotion: "calm", sources, modelUsed: model }, { headers });
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI request failed.";
    const timeout = message.toLowerCase().includes("timeout");
    return Response.json({ error: timeout ? "Gemini request timed out. Please try again." : message }, {
      status: timeout ? 504 : 502,
      headers,
    });
  }
};
