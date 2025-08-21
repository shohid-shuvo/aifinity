// // app/page.tsx
// "use client";

// import { useMemo, useState } from "react";

// type ProviderId = "openai" | "deepseek" | "gemini" | "grok";

// type ProviderState = { id: ProviderId; name: string; enabled: boolean };
// type AskResult = {
//   id: ProviderId;
//   name: string;
//   ok: boolean;
//   status: number;
//   output: string;
//   error?: string;
//   meta?: Record<string, any>;
// };

// const INITIAL_PROVIDERS: ProviderState[] = [
//   { id: "openai", name: "ChatGPT", enabled: false },
//   { id: "deepseek", name: "DeepSeek", enabled: false },
//   { id: "gemini", name: "Gemini Pro", enabled: true }, // you have this key
//   { id: "grok", name: "Grok (xAI)", enabled: false },
// ];

// export default function HomePage() {
//   const [prompt, setPrompt] = useState("");
//   const [providers, setProviders] = useState<ProviderState[]>(INITIAL_PROVIDERS);
//   const [results, setResults] = useState<AskResult[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [bestId, setBestId] = useState<ProviderId | null>(null);
//   const [showBestOnly, setShowBestOnly] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const activeCount = useMemo(
//     () => providers.filter((p) => p.enabled).length,
//     [providers]
//   );

//   const filteredResults = useMemo(() => {
//     if (!showBestOnly || !bestId) return results;
//     return results.filter((r) => r.id === bestId);
//   }, [results, showBestOnly, bestId]);

//   async function handleAsk() {
//     if (!prompt.trim()) return;
//     setError(null);
//     setResults([]);
//     setLoading(true);
//     setBestId(null);
//     try {
//       const res = await fetch("/api/ask", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           prompt,
//           providers: providers.map((p) => ({ id: p.id, enabled: p.enabled })),
//         }),
//       });
//       const data = await res.json();
//       if (!res.ok) throw new Error(data?.error || `Request failed: ${res.status}`);
//       setResults(data.results || []);
//     } catch (e: any) {
//       setError(e?.message || "Something went wrong");
//     } finally {
//       setLoading(false);
//     }
//   }

//   function toggleProvider(id: ProviderId) {
//     setProviders((prev) =>
//       prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
//     );
//   }

//   function selectBest(id: ProviderId) {
//     setBestId(id);
//     setShowBestOnly(true);
//   }

//   function resetAll() {
//     setPrompt("");
//     setResults([]);
//     setBestId(null);
//     setShowBestOnly(false);
//     setError(null);
//   }

//   return (
//     <main className="min-h-dvh bg-neutral-50 text-neutral-900">
//       <div className="mx-auto max-w-5xl px-4 py-6">
//         <h1 className="text-2xl font-semibold">AIfinity — Multi‑AI Compare</h1>
//         <p className="text-sm text-neutral-600">
//           {/* Ek prompt diye একসাথে multiple AI theke উত্তর দেখুন, best টা select করুন. */}
//           put one prompt and get answere from multiple AI , select the best 
//         </p>

//         {/* Prompt input */}
//         <div className="mt-6 rounded-xl border bg-white p-4 shadow-sm">
//           <label className="block text-sm font-medium mb-2">Your Prompt</label>
//           <textarea
//             className="w-full rounded-md border p-3 focus:outline-none focus:ring-2 focus:ring-indigo-500"
//             rows={4}
//             placeholder="Write your prompt..."
//             value={prompt}
//             onChange={(e) => setPrompt(e.target.value)}
//           />
//           <div className="mt-3 flex items-center gap-2">
//             <button
//               onClick={handleAsk}
//               disabled={!prompt.trim() || loading || activeCount === 0}
//               className="rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
//             >
//               {loading ? "Asking..." : `Ask (${activeCount})`}
//             </button>
//             <button
//               onClick={resetAll}
//               className="rounded-md border px-3 py-2 text-sm"
//             >
//               Clear
//             </button>
//             <div className="ml-auto flex items-center gap-2">
//               <label className="text-sm">Show Best Only</label>
//               <input
//                 type="checkbox"
//                 checked={showBestOnly}
//                 onChange={(e) => setShowBestOnly(e.target.checked)}
//               />
//             </div>
//           </div>
//         </div>

//         {/* Provider toggles */}
//         <div className="mt-4 rounded-xl border bg-white p-4 shadow-sm">
//           <h2 className="text-sm font-medium mb-2">Providers</h2>
//           <div className="flex flex-wrap gap-3">
//             {providers.map((p) => (
//               <label
//                 key={p.id}
//                 className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm cursor-pointer ${
//                   p.enabled ? "bg-indigo-50 border-indigo-200" : ""
//                 }`}
//               >
//                 <input
//                   type="checkbox"
//                   checked={p.enabled}
//                   onChange={() => toggleProvider(p.id)}
//                 />
//                 {p.name}
//               </label>
//             ))}
//           </div>
//           <p className="mt-2 text-xs text-neutral-500">
//             Tip: Gemini direct uses your Google key; others use OpenRouter.
//           </p>
//         </div>

//         {/* Errors */}
//         {error && (
//           <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
//             {error}
//           </div>
//         )}

//         {/* Results */}
//         <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
//           {loading && results.length === 0 &&
//             providers
//               .filter((p) => p.enabled)
//               .map((p) => <SkeletonCard key={p.id} name={p.name} />)}

//           {!loading && filteredResults.length === 0 && (
//             <div className="text-sm text-neutral-600">
//               {activeCount === 0
//                 ? "Enable at least one provider to ask."
//                 : results.length === 0
//                 ? "No results yet. Ask something!"
//                 : "No results to show."}
//             </div>
//           )}

//           {filteredResults.map((r) => (
//             <div
//               key={r.id}
//               className="rounded-xl border bg-white p-4 shadow-sm flex flex-col"
//             >
//               <div className="mb-2 flex items-center gap-2">
//                 <span className="text-sm font-semibold">{r.name}</span>
//                 {r.meta?.latencyMs != null && (
//                   <span className="text-xs text-neutral-500">
//                     {r.meta.latencyMs} ms
//                   </span>
//                 )}
//                 {r.meta?.model && (
//                   <span className="text-xs text-neutral-400">
//                     {String(r.meta.model)}
//                   </span>
//                 )}
//                 <div className="ml-auto flex items-center gap-2">
//                   <button
//                     className="rounded-md border px-2 py-1 text-xs"
//                     onClick={() => setBestId(r.id)}
//                     title="Mark as Best"
//                   >
//                     {bestId === r.id ? "★ Best" : "☆ Mark Best"}
//                   </button>
//                   <button
//                     className="rounded-md bg-emerald-600 px-2 py-1 text-xs text-white"
//                     onClick={() => selectBest(r.id)}
//                     title="Keep only this answer"
//                   >
//                     Keep only this
//                   </button>
//                 </div>
//               </div>

//               <div className="whitespace-pre-wrap text-sm leading-relaxed">
//                 {r.ok ? r.output || "(Empty response)" : `Error: ${r.error}`}
//               </div>
//             </div>
//           ))}
//         </div>
//       </div>
//     </main>
//   );
// }

// function SkeletonCard({ name }: { name: string }) {
//   return (
//     <div className="rounded-xl border bg-white p-4 shadow-sm animate-pulse">
//       <div className="mb-2 flex items-center gap-2">
//         <span className="text-sm font-semibold">{name}</span>
//         <span className="text-xs text-neutral-400">Loading…</span>
//       </div>
//       <div className="h-24 w-full rounded-md bg-neutral-100" />
//     </div>
//   );
// }

// app/page.tsx
// "use client";

// import { useEffect, useMemo, useRef, useState } from "react";

// type ProviderId = "openai" | "deepseek" | "gemini" | "grok";

// type ProviderState = { id: ProviderId; name: string; enabled: boolean };
// type AskResult = {
//   id: ProviderId;
//   name: string;
//   ok: boolean;
//   status: number;
//   output: string;
//   error?: string;
//   meta?: Record<string, any>;
// };

// type Role = "system" | "user" | "assistant";
// type ChatMessage = { role: Role; content: string };

// type ChatTurn = {
//   id: string;
//   prompt: string;
//   results: AskResult[];
//   bestId: ProviderId | null;
//   showBestOnly: boolean;
// };

// const INITIAL_PROVIDERS: ProviderState[] = [
//   { id: "openai", name: "ChatGPT 5", enabled: false },
//   { id: "deepseek", name: "DeepSeek 3.1", enabled: true },
//   { id: "gemini", name: "Gemini 2.5 Pro", enabled: true },
//   { id: "grok", name: "Grok 4", enabled: true },
// ];

// export default function HomePage() {
//   const [providers, setProviders] = useState<ProviderState[]>(INITIAL_PROVIDERS);
//   const [turns, setTurns] = useState<ChatTurn[]>([]);
//   const [prompt, setPrompt] = useState("");
//   const [sending, setSending] = useState(false);
//   const [error, setError] = useState<string | null>(null);

//   const activeProviders = useMemo(
//     () => providers.filter((p) => p.enabled),
//     [providers]
//   );
//   const activeCount = activeProviders.length;

//   const bottomRef = useRef<HTMLDivElement | null>(null);
//   useEffect(() => {
//     bottomRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [turns.length, sending]);

//   function toggleProvider(id: ProviderId) {
//     setProviders((prev) =>
//       prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
//     );
//   }

//   function buildMessagesByProvider(nextPrompt: string): Record<
//     ProviderId,
//     ChatMessage[]
//   > {
//     // Per provider: [user, assistant, user, assistant, ...] from previous turns + current user
//     const map: Record<ProviderId, ChatMessage[]> = {
//       openai: [],
//       deepseek: [],
//       gemini: [],
//       grok: [],
//     };

//     for (const p of providers) {
//       const msgs: ChatMessage[] = [];
//       for (const t of turns) {
//         msgs.push({ role: "user", content: t.prompt });
//         const r = t.results.find((x) => x.id === p.id && x.ok);
//         if (r && r.output) {
//           msgs.push({ role: "assistant", content: r.output });
//         }
//       }
//       // Current user message
//       msgs.push({ role: "user", content: nextPrompt });
//       map[p.id] = msgs;
//     }
//     return map;
//   }

//   async function handleSend() {
//     if (!prompt.trim() || sending || activeCount === 0) return;
//     setSending(true);
//     setError(null);

//     const messagesByProvider = buildMessagesByProvider(prompt);

//     try {
//       const res = await fetch("/api/ask", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           prompt,
//           providers: providers.map((p) => ({ id: p.id, enabled: p.enabled })),
//           messagesByProvider,
//         }),
//       });
//       const data = await res.json();
//       if (!res.ok) throw new Error(data?.error || `Request failed: ${res.status}`);

//       const newTurn: ChatTurn = {
//         id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
//         prompt,
//         results: (data.results || []) as AskResult[],
//         bestId: null,
//         showBestOnly: false,
//       };
//       setTurns((prev) => [...prev, newTurn]);
//       setPrompt("");
//     } catch (e: any) {
//       setError(e?.message || "Something went wrong");
//     } finally {
//       setSending(false);
//     }
//   }

//   function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
//     if (e.key === "Enter" && !e.shiftKey) {
//       e.preventDefault();
//       handleSend();
//     }
//   }

//   function setTurnBest(turnId: string, id: ProviderId) {
//     setTurns((prev) =>
//       prev.map((t) =>
//         t.id === turnId ? { ...t, bestId: id } : t
//       )
//     );
//   }

//   function keepOnlyThis(turnId: string, id: ProviderId) {
//     setTurns((prev) =>
//       prev.map((t) =>
//         t.id === turnId ? { ...t, bestId: id, showBestOnly: true } : t
//       )
//     );
//   }

//   function toggleShowBest(turnId: string, checked: boolean) {
//     setTurns((prev) =>
//       prev.map((t) =>
//         t.id === turnId ? { ...t, showBestOnly: checked } : t
//       )
//     );
//   }

//   function clearChat() {
//     if (confirm("Clear entire chat?")) {
//       setTurns([]);
//       setError(null);
//     }
//   }

//   return (
//     <main className="min-h-dvh bg-neutral-50 text-neutral-900">
//       <div className="mx-auto max-w-5xl px-4 pt-6 pb-28">
//         <h1 className="text-2xl font-semibold">AIfinity — Multi‑AI Chat Compare</h1>
//         <p className="text-sm text-neutral-600">
//           {/* ChatGPT, DeepSeek, Gemini, Grok — একসাথে compare করুন, best answer নির্বাচন করুন. */}
//         </p>

//         {/* Chat turns */}
//         <div className="mt-4 space-y-4">
//           {/* {turns.length === 0 && (
//             <div className="text-sm text-neutral-600">
//               Type a message below to start the chat.
//             </div>
//           )} */}

//           {turns.map((t) => {
//             const resultsToShow = t.showBestOnly && t.bestId
//               ? t.results.filter((r) => r.id === t.bestId)
//               : t.results;

//             return (
//               <section key={t.id} className="rounded-xl border bg-white p-4 shadow-sm">
//                 {/* User bubble */}
//                 <div className="mb-3">
//                   <div className="inline-block max-w-[90%] rounded-lg bg-indigo-50 px-3 py-2 text-sm">
//                     <span className="text-neutral-800 whitespace-pre-wrap">{t.prompt}</span>
//                   </div>
//                 </div>

//                 {/* Controls */}
//                 <div className="mb-3 flex items-center gap-3">
//                   <div className="flex items-center gap-2">
//                     <label className="text-xs text-neutral-600">Show Best Only</label>
//                     <input
//                       type="checkbox"
//                       checked={t.showBestOnly}
//                       onChange={(e) => toggleShowBest(t.id, e.target.checked)}
//                     />
//                   </div>
//                   <div className="ml-auto">
//                     <button
//                       onClick={clearChat}
//                       className="rounded-md border px-3 py-1.5 text-xs"
//                       title="Clear chat"
//                     >
//                       Clear chat
//                     </button>
//                   </div>
//                 </div>

//                 {/* Results grid */}
//                 <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
//                   {resultsToShow.length === 0 && (
//                     <div className="text-sm text-neutral-600">No results.</div>
//                   )}

//                   {resultsToShow.map((r) => (
//                     <div key={r.id} className="rounded-lg border p-3">
//                       <div className="mb-2 flex items-center gap-2">
//                         <span className="text-sm font-semibold">{r.name}</span>
//                         {r.meta?.latencyMs != null && (
//                           <span className="text-xs text-neutral-500">
//                             {r.meta.latencyMs} ms
//                           </span>
//                         )}
//                         {r.meta?.model && (
//                           <span className="text-xs text-neutral-400">
//                             {String(r.meta.model)}
//                           </span>
//                         )}
//                         <div className="ml-auto flex items-center gap-2">
//                           <button
//                             className="rounded-md border px-2 py-1 text-xs"
//                             onClick={() => setTurnBest(t.id, r.id)}
//                             title="Mark as Best"
//                           >
//                             {t.bestId === r.id ? "★ Best" : "☆ Mark Best"}
//                           </button>
//                           <button
//                             className="rounded-md bg-emerald-600 px-2 py-1 text-xs text-white"
//                             onClick={() => keepOnlyThis(t.id, r.id)}
//                             title="Keep only this answer"
//                           >
//                             Keep only this
//                           </button>
//                         </div>
//                       </div>

//                       <div className="whitespace-pre-wrap text-sm leading-relaxed">
//                         {r.ok ? r.output || "(Empty response)" : `Error: ${r.error}`}
//                       </div>
//                     </div>
//                   ))}
//                 </div>
//               </section>
//             );
//           })}
//         </div>

//         <div ref={bottomRef} />
//       </div>

//       {/* Sticky compose bar at bottom */}
//       <div className="fixed inset-x-0 bottom-0 border-t bg-white">
//         <div className="mx-auto max-w-5xl px-4 py-3">
//           {/* Provider toggles */}
//           <div className="mb-2 flex flex-wrap items-center gap-2">
//             <span className="text-xs text-neutral-500">Providers:</span>
//             {providers.map((p) => (
//               <label
//                 key={p.id}
//                 className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs cursor-pointer ${
//                   p.enabled ? "bg-indigo-50 border-indigo-200" : ""
//                 }`}
//               >
//                 <input
//                   type="checkbox"
//                   checked={p.enabled}
//                   onChange={() => toggleProvider(p.id)}
//                 />
//                 {p.name}
//               </label>
//             ))}
//             <span className="ml-auto text-xs text-neutral-500">
//               Enter to send • Shift+Enter = newline
//             </span>
//           </div>

//           {/* Input row */}
//           <div className="flex gap-2">
//             <textarea
//               className="min-h-12 max-h-40 w-full flex-1 resize-y rounded-md border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
//               rows={2}
//               placeholder="Write your message..."
//               value={prompt}
//               onChange={(e) => setPrompt(e.target.value)}
//               onKeyDown={handleKeyDown}
//             />
//             <button
//               onClick={handleSend}
//               disabled={!prompt.trim() || sending || activeCount === 0}
//               className="shrink-0 rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
//             >
//               {sending ? "Sending..." : `Send (${activeCount})`}
//             </button>
//           </div>

//           {error && (
//             <div className="mt-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">
//               {error}
//             </div>
//           )}
//         </div>
//       </div>
//     </main>
//   );
// }

// app/page.tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type ProviderId = "openai" | "deepseek" | "gemini" | "grok";

type ProviderState = { id: ProviderId; name: string; enabled: boolean };
type AskResult = {
  id: ProviderId;
  name: string;
  ok: boolean;
  status: number;
  output: string;
  error?: string;
  meta?: Record<string, | number | boolean | null | undefined>;
};

type Role = "system" | "user" | "assistant";
type ChatMessage = { role: Role; content: string };

type ChatTurn = {
  id: string;
  prompt: string;
  results: AskResult[];
  bestId: ProviderId | null;
  showBestOnly: boolean;
};

const INITIAL_PROVIDERS: ProviderState[] = [
  { id: "openai", name: "ChatGPT 5", enabled: false },
  { id: "deepseek", name: "DeepSeek 3.1", enabled: true },
  { id: "gemini", name: "Gemini 2.5 Pro", enabled: true },
  { id: "grok", name: "Grok 4", enabled: true },
];

export default function HomePage() {
  const [providers, setProviders] = useState<ProviderState[]>(INITIAL_PROVIDERS);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [prompt, setPrompt] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeProviders = useMemo(
    () => providers.filter((p) => p.enabled),
    [providers]
  );
  const activeCount = activeProviders.length;

  const bottomRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns.length, sending]);

  function toggleProvider(id: ProviderId) {
    setProviders((prev) =>
      prev.map((p) => (p.id === id ? { ...p, enabled: !p.enabled } : p))
    );
  }

  function buildMessagesByProvider(nextPrompt: string): Record<
    ProviderId,
    ChatMessage[]
  > {
    const map: Record<ProviderId, ChatMessage[]> = {
      openai: [],
      deepseek: [],
      gemini: [],
      grok: [],
    };

    for (const p of providers) {
      const msgs: ChatMessage[] = [];
      for (const t of turns) {
        msgs.push({ role: "user", content: t.prompt });
        const r = t.results.find((x) => x.id === p.id && x.ok);
        if (r && r.output) {
          msgs.push({ role: "assistant", content: r.output });
        }
      }
      msgs.push({ role: "user", content: nextPrompt });
      map[p.id] = msgs;
    }
    return map;
  }

  async function handleSend() {
    if (!prompt.trim() || sending || activeCount === 0) return;
    setSending(true);
    setError(null);

    const messagesByProvider = buildMessagesByProvider(prompt);

    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          providers: providers.map((p) => ({ id: p.id, enabled: p.enabled })),
          messagesByProvider,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || `Request failed: ${res.status}`);

      const newTurn: ChatTurn = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        prompt,
        results: (data.results || []) as AskResult[],
        bestId: null,
        showBestOnly: false,
      };
      setTurns((prev) => [...prev, newTurn]);
      setPrompt("");
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError("Something went wrong");
      }
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function setTurnBest(turnId: string, id: ProviderId) {
    setTurns((prev) =>
      prev.map((t) =>
        t.id === turnId ? { ...t, bestId: id } : t
      )
    );
  }

  function keepOnlyThis(turnId: string, id: ProviderId) {
    setTurns((prev) =>
      prev.map((t) =>
        t.id === turnId ? { ...t, bestId: id, showBestOnly: true } : t
      )
    );
  }

  function toggleShowBest(turnId: string, checked: boolean) {
    setTurns((prev) =>
      prev.map((t) =>
        t.id === turnId ? { ...t, showBestOnly: checked } : t
      )
    );
  }

  function clearChat() {
    if (confirm("Clear entire chat?")) {
      setTurns([]);
      setError(null);
    }
  }

  return (
    <main className="min-h-dvh bg-neutral-50 text-neutral-900">
      <div className="mx-auto max-w-5xl px-4 pt-6 pb-28">
        <h1 className="text-2xl font-semibold">AIfinity — Multi-AI Chat Compare</h1>
        <p className="text-sm text-neutral-600">
          {/* ChatGPT, DeepSeek, Gemini, Grok — একসাথে compare করুন, best answer নির্বাচন করুন. */}
        </p>

        <div className="mt-4 space-y-4">
          {turns.map((t) => {
            const resultsToShow = t.showBestOnly && t.bestId
              ? t.results.filter((r) => r.id === t.bestId)
              : t.results;

            return (
              <section key={t.id} className="rounded-xl border bg-white p-4 shadow-sm">
                <div className="mb-3">
                  <div className="inline-block max-w-[90%] rounded-lg bg-indigo-50 px-3 py-2 text-sm">
                    <span className="text-neutral-800 whitespace-pre-wrap">{t.prompt}</span>
                  </div>
                </div>

                <div className="mb-3 flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-neutral-600">Show Best Only</label>
                    <input
                      type="checkbox"
                      checked={t.showBestOnly}
                      onChange={(e) => toggleShowBest(t.id, e.target.checked)}
                    />
                  </div>
                  <div className="ml-auto">
                    <button
                      onClick={clearChat}
                      className="rounded-md border px-3 py-1.5 text-xs"
                      title="Clear chat"
                    >
                      Clear chat
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {resultsToShow.length === 0 && (
                    <div className="text-sm text-neutral-600">No results.</div>
                  )}

                  {resultsToShow.map((r) => (
                    <div key={r.id} className="rounded-lg border p-3">
                      <div className="mb-2 flex items-center gap-2">
                        <span className="text-sm font-semibold">{r.name}</span>
                        {r.meta?.latencyMs != null && (
                          <span className="text-xs text-neutral-500">
                            {r.meta.latencyMs} ms
                          </span>
                        )}
                        {r.meta?.model && (
                          <span className="text-xs text-neutral-400">
                            {String(r.meta.model)}
                          </span>
                        )}
                        <div className="ml-auto flex items-center gap-2">
                          <button
                            className="rounded-md border px-2 py-1 text-xs"
                            onClick={() => setTurnBest(t.id, r.id)}
                            title="Mark as Best"
                          >
                            {t.bestId === r.id ? "★ Best" : "☆ Mark Best"}
                          </button>
                          <button
                            className="rounded-md bg-emerald-600 px-2 py-1 text-xs text-white"
                            onClick={() => keepOnlyThis(t.id, r.id)}
                            title="Keep only this answer"
                          >
                            Keep only this
                          </button>
                        </div>
                      </div>

                      <div className="whitespace-pre-wrap text-sm leading-relaxed">
                        {r.ok ? r.output || "(Empty response)" : `Error: ${r.error}`}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <div ref={bottomRef} />
      </div>

      <div className="fixed inset-x-0 bottom-0 border-t bg-white">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="text-xs text-neutral-500">Providers:</span>
            {providers.map((p) => (
              <label
                key={p.id}
                className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs cursor-pointer ${
                  p.enabled ? "bg-indigo-50 border-indigo-200" : ""
                }`}
              >
                <input
                  type="checkbox"
                  checked={p.enabled}
                  onChange={() => toggleProvider(p.id)}
                />
                {p.name}
              </label>
            ))}
            <span className="ml-auto text-xs text-neutral-500">
              Enter to send • Shift+Enter = newline
            </span>
          </div>

          <div className="flex gap-2">
            <textarea
              className="min-h-12 max-h-40 w-full flex-1 resize-y rounded-md border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              rows={2}
              placeholder="Write your message..."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <button
              onClick={handleSend}
              disabled={!prompt.trim() || sending || activeCount === 0}
              className="shrink-0 rounded-md bg-indigo-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {sending ? "Sending..." : `Send (${activeCount})`}
            </button>
          </div>

          {error && (
            <div className="mt-2 rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">
              {error}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
