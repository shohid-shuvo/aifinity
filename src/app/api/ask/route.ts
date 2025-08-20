// // app/api/ask/route.ts
// import { NextRequest, NextResponse } from "next/server";

// export const runtime = "nodejs";
// export const maxDuration = 60;

// type ProviderId = "openai" | "deepseek" | "gemini" | "grok";

// type AskBody = {
//   prompt: string;
//   providers: { id: ProviderId; enabled: boolean }[];
// };

// type AskResult = {
//   id: ProviderId;
//   name: string;
//   ok: boolean;
//   status: number;
//   output: string;
//   error?: string;
//   meta?: Record<string, any>;
// };

// type RouteType = "openrouter" | "gemini-direct";

// const PROVIDERS: Record<ProviderId, { name: string; via: RouteType }> = {
//   openai:  { name: "ChatGPT (via OpenRouter)", via: "openrouter" },
//   deepseek:{ name: "DeepSeek (via OpenRouter)", via: "openrouter" },
//   gemini:  { name: "Gemini 2.5 Pro (Direct)", via: "gemini-direct" },
//   grok:    { name: "Grok (via OpenRouter)", via: "openrouter" },
// };

// export async function POST(req: NextRequest) {
//   try {
//     const body = (await req.json()) as AskBody;
//     const { prompt, providers } = body || {};
//     if (!prompt || typeof prompt !== "string") {
//       return NextResponse.json({ error: "Prompt required" }, { status: 400 });
//     }

//     const active = (providers || [])
//       .filter((p) => p.enabled && PROVIDERS[p.id as ProviderId])
//       .map((p) => p.id as ProviderId);

//     if (active.length === 0) {
//       return NextResponse.json({ results: [] });
//     }

//     const results = await Promise.allSettled(
//       active.map(async (id) => {
//         const def = PROVIDERS[id];
//         const t0 = Date.now();

//         try {
//           if (def.via === "gemini-direct") {
//             if (!process.env.GOOGLE_API_KEY) {
//               return missingKeyResult(id, def.name, "GOOGLE_API_KEY");
//             }
//             const models = getGeminiModels();
//             const { output, modelUsed, rawUsage } = await askGeminiDirectTry(models, prompt);
//             return okResult(id, def.name, output, {
//               route: def.via,
//               model: modelUsed,
//               latencyMs: Date.now() - t0,
//               usage: rawUsage,
//             });
//           }

//           // OpenRouter for OpenAI/DeepSeek/Grok
//           if (!process.env.OPENROUTER_API_KEY) {
//             return missingKeyResult(id, def.name, "OPENROUTER_API_KEY");
//           }
//           // Token budget + optional prompt trim (to avoid 402)
//           const maxTokens = getOrMaxTokens(id);      // e.g., 256/512
//           const charLimit = getPromptCharLimit(id);  // e.g., 6000 for grok
//           const safePrompt =
//             charLimit && prompt.length > charLimit ? prompt.slice(0, charLimit) : prompt;

//           const models = getOpenRouterModels(id);
//           const { output, modelUsed, rawUsage } = await askOpenRouterTry(
//             models,
//             safePrompt,
//             { discoverGrok: id === "grok", maxTokens }
//           );
//           return okResult(id, def.name, output, {
//             route: def.via,
//             model: modelUsed,
//             latencyMs: Date.now() - t0,
//             usage: rawUsage,
//             maxTokens,
//             ...(charLimit ? { truncated: prompt.length > safePrompt.length } : {}),
//           });
//         } catch (err: any) {
//           return errorResult(
//             id,
//             def.name,
//             500,
//             err?.message || "Provider error",
//             { route: def.via, latencyMs: Date.now() - t0 }
//           );
//         }
//       })
//     );

//     const normalized = results.map((res) =>
//       res.status === "fulfilled"
//         ? res.value
//         : ({
//             id: "openai",
//             name: "Unknown",
//             ok: false,
//             status: 500,
//             output: "",
//             error: "Unexpected promise rejection",
//           } as AskResult)
//     );

//     return NextResponse.json({ results: normalized });
//   } catch (e: any) {
//     return NextResponse.json({ error: e?.message || "Server error" }, { status: 500 });
//   }
// }

// // ---------- Model lists (fallbacks) ----------

// function getGeminiModels(): string[] {
//   const list = (process.env.GEMINI_MODELS || "")
//     .split(",").map((s) => s.trim()).filter(Boolean);
//   const single = process.env.GEMINI_MODEL?.trim();
//   const defaults = ["gemini-2.5-pro", "gemini-2.0-pro", "gemini-1.5-pro", "gemini-1.5-flash"];
//   return Array.from(new Set([...list, ...(single ? [single] : []), ...defaults]));
// }

// function getOpenRouterModels(id: ProviderId): string[] {
//   const envKey =
//     id === "openai"   ? "OR_OPENAI_MODELS"  :
//     id === "deepseek" ? "OR_DEEPSEEK_MODELS":
//     id === "grok"     ? "OR_GROK_MODELS"    : "";

//   const singleKey =
//     id === "openai"   ? "OR_OPENAI_MODEL"   :
//     id === "deepseek" ? "OR_DEEPSEEK_MODEL" :
//     id === "grok"     ? "OR_GROK_MODEL"     : "";

//   const list = envKey && process.env[envKey]
//     ? (process.env[envKey] as string).split(",").map((s) => s.trim()).filter(Boolean)
//     : [];

//   const single = singleKey && process.env[singleKey]
//     ? (process.env[singleKey] as string).trim()
//     : "";

//   const defaults =
//     id === "openai"   ? ["openai/gpt-4o-mini"] :
//     id === "deepseek" ? ["deepseek/deepseek-chat"] :
//     id === "grok"     ? [
//       "x-ai/grok-4-latest", "x-ai/grok-4",
//       "x-ai/grok-3-mini", "x-ai/grok-3",
//       "x-ai/grok-2-latest", "x-ai/grok-2"
//     ] : [];

//   return Array.from(new Set([...list, ...(single ? [single] : []), ...defaults]));
// }

// // ---------- Callers ----------

// async function askGeminiDirectTry(models: string[], prompt: string) {
//   const errors: string[] = [];
//   for (const model of models) {
//     try {
//       const key = process.env.GOOGLE_API_KEY!;
//       const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
//       const res = await fetch(url, {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: prompt }] }] }),
//       });
//       if (!res.ok) {
//         const errText = await parseError(res);
//         errors.push(`[${model}] ${errText}`);
//         if (shouldTryNext(res.status, errText)) continue;
//         throw new Error(errText);
//       }
//       const data = await res.json();
//       const parts = data?.candidates?.[0]?.content?.parts || [];
//       const text = parts.map((p: any) => p?.text ?? "").join("");
//       if (!text) { errors.push(`[${model}] empty/safety`); continue; }
//       return { output: text, modelUsed: model, rawUsage: undefined };
//     } catch (e: any) {
//       errors.push(`[${model}] ${e?.message || String(e)}`);
//       continue;
//     }
//   }
//   throw new Error(`Gemini failed. Tried: ${models.join(", ")} — ${errors.join(" | ")}`);
// }

// async function askOpenRouterTry(
//   models: string[],
//   prompt: string,
//   opts?: { discoverGrok?: boolean; maxTokens?: number }
// ) {
//   const errors: string[] = [];
//   const tried = new Set<string>();

//   for (const model of models) {
//     tried.add(model);
//     try {
//       const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
//         method: "POST",
//         headers: {
//           Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
//           "Content-Type": "application/json",
//           "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
//           "X-Title": process.env.OPENROUTER_APP_NAME || "AIfinity",
//         },
//         body: JSON.stringify({
//           model,
//           messages: [{ role: "user", content: prompt }],
//           temperature: 0.7,
//           max_tokens: typeof opts?.maxTokens === "number" ? opts.maxTokens : 512,
//           // Optional: you can also pass stop: [] or top_p, etc.
//         }),
//       });

//       if (!res.ok) {
//         const errText = await parseError(res);
//         errors.push(`[${model}] ${errText}`);
//         if (shouldTryNext(res.status, errText)) continue;
//         throw new Error(errText);
//       }

//       const data = await res.json();
//       const output = data?.choices?.[0]?.message?.content ?? "";
//       if (!output) { errors.push(`[${model}] empty`); continue; }
//       return { output, modelUsed: model, rawUsage: data?.usage };
//     } catch (e: any) {
//       errors.push(`[${model}] ${e?.message || String(e)}`);
//       continue;
//     }
//   }

//   // Auto-discover Grok slugs if all failed
//   if (opts?.discoverGrok) {
//     const discovered = await discoverOpenRouterGrokSlugs();
//     const newOnes = discovered.filter((id) => !tried.has(id));
//     if (newOnes.length) {
//       return await askOpenRouterTry(newOnes, prompt, { discoverGrok: false, maxTokens: opts?.maxTokens });
//     }
//   }

//   throw new Error(`OpenRouter failed. Tried: ${models.join(", ")} — ${errors.join(" | ")}`);
// }

// async function discoverOpenRouterGrokSlugs(): Promise<string[]> {
//   try {
//     const res = await fetch("https://openrouter.ai/api/v1/models", {
//       headers: {
//         Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
//         "Content-Type": "application/json",
//         "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
//         "X-Title": process.env.OPENROUTER_APP_NAME || "AIfinity",
//       },
//     });
//     if (!res.ok) return [];
//     const data = await res.json();
//     const ids: string[] = (data?.data || [])
//       .map((m: any) => m?.id)
//       .filter((id: any) => typeof id === "string");

//     const grokIds = ids.filter((id) =>
//       /(^|\/)x-ai\/grok/i.test(id) || /(^|\/)grok/i.test(id)
//     );

//     grokIds.sort((a, b) => {
//       const rank = (s: string) =>
//         (/grok[-/]?4/i.test(s) ? 0 :
//          /mini/i.test(s)     ? 1 :
//          /latest/i.test(s)   ? 2 :
//          /grok[-/]?3/i.test(s) ? 3 :
//          /grok[-/]?2/i.test(s) ? 4 : 5);
//       return rank(a) - rank(b);
//     });

//     return Array.from(new Set(grokIds));
//   } catch {
//     return [];
//   }
// }

// // ---------- Config helpers ----------

// function getOrMaxTokens(id: ProviderId): number {
//   const pick = (k?: string) => {
//     const v = k ? process.env[k] : undefined;
//     const n = v ? parseInt(v, 10) : NaN;
//     return Number.isFinite(n) && n > 0 ? n : undefined;
//   };
//   return (
//     (id === "grok" && pick("OR_GROK_MAX_TOKENS")) ||
//     (id === "openai" && pick("OR_OPENAI_MAX_TOKENS")) ||
//     (id === "deepseek" && pick("OR_DEEPSEEK_MAX_TOKENS")) ||
//     pick("OR_MAX_TOKENS") ||
//     512 // sane default for free tiers
//   );
// }

// function getPromptCharLimit(id: ProviderId): number | null {
//   const pick = (k?: string) => {
//     const v = k ? process.env[k] : undefined;
//     const n = v ? parseInt(v, 10) : NaN;
//     return Number.isFinite(n) && n > 0 ? n : undefined;
//   };
//   return (
//     (id === "grok" && pick("OR_GROK_PROMPT_MAX_CHARS")) ||
//     pick("OR_PROMPT_MAX_CHARS") ||
//     null
//   );
// }

// // ---------- Common helpers ----------

// function okResult(
//   id: ProviderId,
//   name: string,
//   output: string,
//   meta?: Record<string, any>
// ): AskResult {
//   return { id, name, ok: true, status: 200, output, meta };
// }

// function errorResult(
//   id: ProviderId,
//   name: string,
//   status: number,
//   message: string,
//   meta?: Record<string, any>
// ): AskResult {
//   return { id, name, ok: false, status, output: "", error: message, meta };
// }

// function missingKeyResult(
//   id: ProviderId,
//   name: string,
//   key: string
// ): AskResult {
//   return {
//     id,
//     name,
//     ok: false,
//     status: 401,
//     output: "",
//     error: `Missing API key: ${key}`,
//   };
// }

// function shouldTryNext(status: number, msg: string) {
//   return (
//     status === 404 ||
//     status === 403 ||
//     status === 402 ||
//     status === 429 ||
//     /unknown model|not found|access|permission|restricted|balance|payment/i.test(msg)
//   );
// }

// async function parseError(res: Response) {
//   const raw = await safeText(res);
//   try {
//     const j = JSON.parse(raw);
//     const msg =
//       j?.error?.message ||
//       j?.message ||
//       j?.error ||
//       (typeof j === "string" ? j : "");
//     const code = j?.error?.code || "";
//     const hint =
//       res.status === 404 || /unknown model|not found/i.test(msg)
//         ? "Model slug mismatch or not enabled."
//         : res.status === 403 || /access|permission/i.test(msg)
//         ? "Access/permission required."
//         : res.status === 402 || /balance|payment/i.test(msg)
//         ? "Insufficient balance/free route unavailable."
//         : res.status === 429
//         ? "Rate limited."
//         : "";
//     return `${res.status} ${code ? code + ": " : ""}${msg}${
//       hint ? " — " + hint : ""
//     }`;
//   } catch {
//     return `${res.status} ${raw || "<no-body>"}`;
//   }
// }

// async function safeText(res: Response) {
//   try {
//     return await res.text();
//   } catch {
//     return "<no-body>";
//   }
// }


// app/api/ask/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type ProviderId = "openai" | "deepseek" | "gemini" | "grok";
type Role = "system" | "user" | "assistant";

type ChatMessage = { role: Role; content: string };

type AskBody = {
  prompt: string; // current user prompt (for fallback)
  providers: { id: ProviderId; enabled: boolean }[];
  messagesByProvider?: Partial<Record<ProviderId, ChatMessage[]>>; // full convo per provider
};

type AskResult = {
  id: ProviderId;
  name: string;
  ok: boolean;
  status: number;
  output: string;
  error?: string;
  meta?: Record<string, any>;
};

type RouteType = "openrouter" | "gemini-direct";

const PROVIDERS: Record<ProviderId, { name: string; via: RouteType }> = {
  openai:  { name: "ChatGPT (via OpenRouter)", via: "openrouter" },
  deepseek:{ name: "DeepSeek (via OpenRouter)", via: "openrouter" },
  gemini:  { name: "Gemini 2.5 Pro (Direct)", via: "gemini-direct" },
  grok:    { name: "Grok (via OpenRouter)", via: "openrouter" },
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AskBody;
    const { prompt, providers, messagesByProvider } = body || {};
    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ error: "Prompt required" }, { status: 400 });
    }

    const active = (providers || [])
      .filter((p) => p.enabled && PROVIDERS[p.id as ProviderId])
      .map((p) => p.id as ProviderId);

    if (active.length === 0) {
      return NextResponse.json({ results: [] });
    }

    const results = await Promise.allSettled(
      active.map(async (id) => {
        const def = PROVIDERS[id];
        const t0 = Date.now();

        // Build per-provider messages (fallback to single-turn if none)
        const messages: ChatMessage[] =
          messagesByProvider?.[id]?.length
            ? messagesByProvider[id]!
            : [{ role: "user", content: prompt }];

        try {
          if (def.via === "gemini-direct") {
            if (!process.env.GOOGLE_API_KEY) {
              return missingKeyResult(id, def.name, "GOOGLE_API_KEY");
            }
            const models = getGeminiModels();
            const { output, modelUsed, rawUsage } = await askGeminiDirectTry(
              models,
              messages
            );
            return okResult(id, def.name, output, {
              route: def.via,
              model: modelUsed,
              latencyMs: Date.now() - t0,
              usage: rawUsage,
            });
          }

          // OpenRouter for OpenAI/DeepSeek/Grok
          if (!process.env.OPENROUTER_API_KEY) {
            return missingKeyResult(id, def.name, "OPENROUTER_API_KEY");
          }
          const maxTokens = getOrMaxTokens(id); // keep 402 away
          const models = getOpenRouterModels(id);
          const { output, modelUsed, rawUsage } = await askOpenRouterTry(
            models,
            messages,
            { discoverGrok: id === "grok", maxTokens }
          );
          return okResult(id, def.name, output, {
            route: def.via,
            model: modelUsed,
            latencyMs: Date.now() - t0,
            usage: rawUsage,
            maxTokens,
          });
        } catch (err: any) {
          return errorResult(
            id,
            def.name,
            500,
            err?.message || "Provider error",
            { route: def.via, latencyMs: Date.now() - t0 }
          );
        }
      })
    );

    const normalized = results.map((res) =>
      res.status === "fulfilled"
        ? res.value
        : ({
            id: "openai",
            name: "Unknown",
            ok: false,
            status: 500,
            output: "",
            error: "Unexpected promise rejection",
          } as AskResult)
    );

    return NextResponse.json({ results: normalized });
  } catch (e: any) {
    return NextResponse.json(
      { error: e?.message || "Server error" },
      { status: 500 }
    );
  }
}

// ---------- Model lists (fallbacks) ----------

function getGeminiModels(): string[] {
  const list = (process.env.GEMINI_MODELS || "")
    .split(",").map((s) => s.trim()).filter(Boolean);
  const single = process.env.GEMINI_MODEL?.trim();
  const defaults = ["gemini-2.5-pro", "gemini-2.0-pro", "gemini-1.5-pro", "gemini-1.5-flash"];
  return Array.from(new Set([...list, ...(single ? [single] : []), ...defaults]));
}

function getOpenRouterModels(id: ProviderId): string[] {
  const envKey =
    id === "openai"   ? "OR_OPENAI_MODELS"  :
    id === "deepseek" ? "OR_DEEPSEEK_MODELS":
    id === "grok"     ? "OR_GROK_MODELS"    : "";

  const singleKey =
    id === "openai"   ? "OR_OPENAI_MODEL"   :
    id === "deepseek" ? "OR_DEEPSEEK_MODEL" :
    id === "grok"     ? "OR_GROK_MODEL"     : "";

  const list = envKey && process.env[envKey]
    ? (process.env[envKey] as string).split(",").map((s) => s.trim()).filter(Boolean)
    : [];

  const single = singleKey && process.env[singleKey]
    ? (process.env[singleKey] as string).trim()
    : "";

  const defaults =
    id === "openai"   ? ["openai/gpt-4o-mini", "openai/gpt-4.1-mini", "openai/chatgpt-5-mini"] :
    id === "deepseek" ? ["deepseek/deepseek-chat", "deepseek/deepseek-r1", "deepseek/deepseek-v3.1"] :
    id === "grok"     ? ["x-ai/grok-4-latest", "x-ai/grok-4", "x-ai/grok-3", "x-ai/grok-2-latest", "x-ai/grok-2"] :
    [];

  return Array.from(new Set([...list, ...(single ? [single] : []), ...defaults]));
}

// ---------- Callers ----------

async function askGeminiDirectTry(models: string[], messages: ChatMessage[]) {
  const errors: string[] = [];
  const contents = toGeminiContents(messages);

  for (const model of models) {
    try {
      const key = process.env.GOOGLE_API_KEY!;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents,
          // Optional: generationConfig: { maxOutputTokens: 512 }
        }),
      });
      if (!res.ok) {
        const errText = await parseError(res);
        errors.push(`[${model}] ${errText}`);
        if (shouldTryNext(res.status, errText)) continue;
        throw new Error(errText);
      }
      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const text = parts.map((p: any) => p?.text ?? "").join("");
      if (!text) { errors.push(`[${model}] empty/safety`); continue; }
      return { output: text, modelUsed: model, rawUsage: undefined };
    } catch (e: any) {
      errors.push(`[${model}] ${e?.message || String(e)}`);
      continue;
    }
  }
  throw new Error(`Gemini failed. Tried: ${models.join(", ")} — ${errors.join(" | ")}`);
}

async function askOpenRouterTry(
  models: string[],
  messages: ChatMessage[],
  opts?: { discoverGrok?: boolean; maxTokens?: number }
) {
  const errors: string[] = [];
  const tried = new Set<string>();

  for (const model of models) {
    tried.add(model);
    try {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
          "X-Title": process.env.OPENROUTER_APP_NAME || "AIfinity",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.7,
          max_tokens: typeof opts?.maxTokens === "number" ? opts.maxTokens : 512,
        }),
      });

      if (!res.ok) {
        const errText = await parseError(res);
        errors.push(`[${model}] ${errText}`);
        if (shouldTryNext(res.status, errText)) continue;
        throw new Error(errText);
      }

      const data = await res.json();
      const output = data?.choices?.[0]?.message?.content ?? "";
      if (!output) { errors.push(`[${model}] empty`); continue; }
      return { output, modelUsed: model, rawUsage: data?.usage };
    } catch (e: any) {
      errors.push(`[${model}] ${e?.message || String(e)}`);
      continue;
    }
  }

  if (opts?.discoverGrok) {
    const discovered = await discoverOpenRouterGrokSlugs();
    const newOnes = discovered.filter((id) => !tried.has(id));
    if (newOnes.length) {
      return await askOpenRouterTry(newOnes, messages, { discoverGrok: false, maxTokens: opts?.maxTokens });
    }
  }

  throw new Error(`OpenRouter failed. Tried: ${models.join(", ")} — ${errors.join(" | ")}`);
}

async function discoverOpenRouterGrokSlugs(): Promise<string[]> {
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_SITE_URL || "http://localhost:3000",
        "X-Title": process.env.OPENROUTER_APP_NAME || "AIfinity",
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const ids: string[] = (data?.data || [])
      .map((m: any) => m?.id)
      .filter((id: any) => typeof id === "string");

    const grokIds = ids.filter((id) =>
      /(^|\/)x-ai\/grok/i.test(id) || /(^|\/)grok/i.test(id)
    );

    grokIds.sort((a, b) => {
      const rank = (s: string) =>
        (/grok[-/]?4/i.test(s) ? 0 :
         /latest/i.test(s)   ? 1 :
         /grok[-/]?3/i.test(s) ? 2 :
         /grok[-/]?2/i.test(s) ? 3 : 4);
      return rank(a) - rank(b);
    });

    return Array.from(new Set(grokIds));
  } catch {
    return [];
  }
}

// ---------- Convertors & config ----------

function toGeminiContents(messages: ChatMessage[]) {
  // Gemini uses roles: "user" and "model"
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

function getOrMaxTokens(id: ProviderId): number {
  const pick = (k?: string) => {
    const v = k ? process.env[k] : undefined;
    const n = v ? parseInt(v, 10) : NaN;
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  return (
    (id === "grok" && pick("OR_GROK_MAX_TOKENS")) ||
    (id === "openai" && pick("OR_OPENAI_MAX_TOKENS")) ||
    (id === "deepseek" && pick("OR_DEEPSEEK_MAX_TOKENS")) ||
    pick("OR_MAX_TOKENS") ||
    512
  );
}

// ---------- Common helpers ----------

function okResult(
  id: ProviderId,
  name: string,
  output: string,
  meta?: Record<string, any>
): AskResult {
  return { id, name, ok: true, status: 200, output, meta };
}

function errorResult(
  id: ProviderId,
  name: string,
  status: number,
  message: string,
  meta?: Record<string, any>
): AskResult {
  return { id, name, ok: false, status, output: "", error: message, meta };
}

function missingKeyResult(
  id: ProviderId,
  name: string,
  key: string
): AskResult {
  return {
    id,
    name,
    ok: false,
    status: 401,
    output: "",
    error: `Missing API key: ${key}`,
  };
}

function shouldTryNext(status: number, msg: string) {
  return (
    status === 404 ||
    status === 403 ||
    status === 402 ||
    status === 429 ||
    /unknown model|not found|access|permission|restricted|balance|payment/i.test(
      msg
    )
  );
}

async function parseError(res: Response) {
  const raw = await safeText(res);
  try {
    const j = JSON.parse(raw);
    const msg =
      j?.error?.message ||
      j?.message ||
      j?.error ||
      (typeof j === "string" ? j : "");
    const code = j?.error?.code || "";
    const hint =
      res.status === 404 || /unknown model|not found/i.test(msg)
        ? "Model slug mismatch or not enabled."
        : res.status === 403 || /access|permission/i.test(msg)
        ? "Access/permission required."
        : res.status === 402 || /balance|payment/i.test(msg)
        ? "Insufficient balance/free route unavailable."
        : res.status === 429
        ? "Rate limited."
        : "";
    return `${res.status} ${code ? code + ": " : ""}${msg}${
      hint ? " — " + hint : ""
    }`;
  } catch {
    return `${res.status} ${raw || "<no-body>"}`;
  }
}

async function safeText(res: Response) {
  try {
    return await res.text();
  } catch {
    return "<no-body>";
  }
}