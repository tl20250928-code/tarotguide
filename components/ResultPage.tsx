"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { getCardImageSrc } from "@/lib/cards/images";
import { useRouter, useSearchParams } from "next/navigation";

type SelectedCard = { name: string; index: number; imageUrl?: string };

export interface ResultPageProps {
  userQuestion: string;
  selectedCards: SelectedCard[];
}

interface ReadingModule {
  title: string;
  content: string;
}

type ApiNew = {
  overall: string;
  pastPresentFuture: string;
  energy: string;
  advice: string;
};

type ApiLegacy = {
  summary: string;
  past: string;
  present: string;
  future: string;
  energy: string;
  advice: string;
};

export default function ResultPage({ userQuestion, selectedCards }: ResultPageProps) {
  const [loading, setLoading] = useState<boolean>(true);
  const [modulesState, setModulesState] = useState<ReadingModule[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);

  const orderedCards = useMemo(() => {
    // Ensure order by index (draw order)
    return [...selectedCards].sort((a, b) => a.index - b.index).slice(0, 3);
  }, [selectedCards]);

  // Build a stable reading id from question + ordered card names
  const readingId = useMemo(() => {
    const key = `${(userQuestion || "").trim()}|${orderedCards.map((c) => c.name).join(",")}`;
    // djb2 hash
    let hash = 5381;
    for (let i = 0; i < key.length; i++) {
      hash = ((hash << 5) + hash) + key.charCodeAt(i);
      hash = hash & 0xffffffff;
    }
    return `reading_${hash >>> 0}`;
  }, [userQuestion, orderedCards]);

  useEffect(() => {
    let cancelled = false;
    async function fetchReading() {
      try {
        setLoading(true);
        setError(null);
        // Use cached full reading if available to avoid re-calling AI
        const cacheKey = `tarot_result_${readingId}`;
        try {
          if (typeof window !== 'undefined') {
            const cached = window.localStorage.getItem(cacheKey);
            if (cached) {
              const parsed = JSON.parse(cached) as ReadingModule[];
              if (Array.isArray(parsed) && parsed.length > 0) {
                if (!cancelled) {
                  setModulesState(parsed);
                  setLoading(false);
                }
                return;
              }
            }
          }
        } catch {
          // ignore parse/cache errors
        }
        const res = await fetch("/api/generate-reading", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: userQuestion,
            cards: orderedCards.map((c) => c.name),
            rid: readingId,
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: ApiNew | ApiLegacy = await res.json();
        if (!cancelled) {
          const built: ReadingModule[] =
            ("overall" in data && "pastPresentFuture" in data)
              ? [
                  { title: "Past - Present - Future", content: data.pastPresentFuture },
                  { title: "Overall Reading", content: data.overall },
                  { title: "Spread Energy", content: data.energy },
                  { title: "Advice", content: data.advice },
                ]
              : [
                  {
                    title: "Past - Present - Future",
                    content: [
                      `Past (${orderedCards[0]?.name ?? "?"}): ${(data as ApiLegacy).past}`,
                      `Present (${orderedCards[1]?.name ?? "?"}): ${(data as ApiLegacy).present}`,
                      `Future (${orderedCards[2]?.name ?? "?"}): ${(data as ApiLegacy).future}`,
                    ].join("\n\n"),
                  },
                  { title: "Overall Reading", content: (data as ApiLegacy).summary },
                  { title: "Spread Energy", content: (data as ApiLegacy).energy },
                  { title: "Advice", content: (data as ApiLegacy).advice },
                ];
          setModulesState(built);
          // Persist for post-payment return so we don't re-generate
          try {
            if (typeof window !== 'undefined') {
              window.localStorage.setItem(cacheKey, JSON.stringify(built));
            }
          } catch {
            // ignore cache write failure
          }
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        if (!cancelled) setError(message || "Failed to parse response");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchReading();
    return () => {
      cancelled = true;
    };
  }, [userQuestion, orderedCards, readingId]);

  const modules: ReadingModule[] = useMemo(() => modulesState ?? [], [modulesState]);

  // Load unlock state from localStorage
  useEffect(() => {
    try {
      const v = typeof window !== 'undefined' ? window.localStorage.getItem(`tarot_purchase_${readingId}`) : null;
      setIsUnlocked(!!v);
    } catch {
      // ignore
    }
  }, [readingId]);

  // On mount or when readingId changes, verify entitlement with server
  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const res = await fetch(`/api/entitlements?rid=${encodeURIComponent(readingId)}`, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data?.ok) setIsUnlocked(true);
      } catch {
        // ignore
      }
    }
    check();
    return () => {
      cancelled = true;
    };
  }, [readingId]);

  const router = useRouter();
  const params = useSearchParams();

  // Handle return from checkout (?paid=1[&rid=<readingId>])
  useEffect(() => {
    const paid = params.get("paid");
    if (paid === "1") {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.setItem(`tarot_purchase_${readingId}`, String(Date.now()));
        }
      } catch {
        // ignore
      }
      setIsUnlocked(true);
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete("paid");
        url.searchParams.delete("rid");
        router.replace(url.pathname + (url.search || ""));
      } catch {
        // ignore
      }
    }
  }, [params, readingId, router]);

  // If module content starts with a heading that duplicates the title, remove it
  const stripDuplicateHeading = (title: string, content: string) => {
    if (!content) return content;
    const cleaned = content.replace(/^\s+/, "");
    const lines = cleaned.split(/\n+/);
    if (lines.length === 0) return cleaned;
    const normalize = (s: string) => s.replace(/[【】\s#:：\-*]/g, "").toLowerCase();
    const first = normalize(lines[0]);
    const tnorm = normalize(title);
    if (first.includes(tnorm) || tnorm.includes(first)) {
      lines.shift();
    }
    return lines.join("\n").trim();
  };

  const iconForTitle = (title: string): string => {
    if (title.includes("Overall")) return "✨";
    if (title.includes("Past") || title.includes("Present") || title.includes("Future")) return "🕰️";
    if (title.includes("Energy")) return "🔮";
    if (title.includes("Advice")) return "🧭";
    return "✦";
  };

  const previewText = (content: string, maxChars: number = 220) => {
    const s = content.trim();
    if (s.length <= maxChars) return s;
    // try cut at paragraph or sentence boundary
    const slice = s.slice(0, maxChars);
    const paraIdx = slice.lastIndexOf("\n\n");
    const dotIdx = slice.lastIndexOf(".") !== -1 ? slice.lastIndexOf(".") + 1 : -1;
    const cut = Math.max(paraIdx, dotIdx, slice.lastIndexOf(". "));
    return (cut > 80 ? slice.slice(0, cut) : slice) + "\n\n…";
  };

  const PRICE_USD = 2.99;

  const openPaddleCheckout = () => {
    try {
      const base = process.env.NEXT_PUBLIC_PADDLE_CHECKOUT_URL || "";
      if (!base) {
        // eslint-disable-next-line no-alert
        alert("Payment is temporarily unavailable. Please try again later.");
        return;
      }
      const returnUrl = new URL(window.location.href);
      returnUrl.searchParams.set("paid", "1");
      returnUrl.searchParams.set("rid", readingId);
      const checkout = new URL(base);
      // Common params many hosted links support; adjust in dashboard if needed
      checkout.searchParams.set("return_url", returnUrl.toString());
      // Pass readingId metadata if the provider supports it
      checkout.searchParams.set("readingId", readingId);
      window.location.href = checkout.toString();
    } catch {
      // eslint-disable-next-line no-alert
      alert("Failed to start checkout. Please try again.");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 text-white">
      {/* Header: question & selected cards */}
      <header className="mb-8 surface-card p-6 shadow-lg">
        <h1 className="mb-3 text-2xl font-semibold tracking-wide">Reading Result</h1>
        <p className="text-sm text-white/80">
          Question: <span className="text-white">{userQuestion || ""}</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {orderedCards.map((c, idx) => {
            const src = getCardImageSrc(c.name);
            return (
              <div
                key={`${c.name}-${idx}`}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur"
              >
                <div className="relative h-20 w-12 overflow-hidden rounded-md">
                  {src ? (
                    <Image src={src} alt={c.name} fill sizes="48px" className="object-cover" />
                  ) : (
                    <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.96),rgba(245,245,255,0.85))]" />
                  )}
                  <div className="pointer-events-none absolute left-1 top-1 flex h-5 w-5 items-center justify-center rounded-md bg-black/60 text-[10px] text-white">
                    {c.index + 1}
                  </div>
                </div>
                <div className="text-sm">
                  <div className="font-medium">{c.name}</div>
                  <div className="text-white/60">Order: {c.index + 1}</div>
                </div>
              </div>
            );
          })}
        </div>
      </header>

      {/* Body */}
      {loading && (
        <section className="flex min-h-[40vh] items-center justify-center surface-card p-10 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-yellow-300/30 border-t-[var(--mystic-gold)]" />
            <div className="text-white/80">Crafting your reading...</div>
          </div>
        </section>
      )}

      {!loading && error && (
        <section className="rounded-2xl border border-red-500/30 bg-red-950/20 p-6">
          <div className="text-red-300">Failed to get reading: {error}</div>
        </section>
      )}

      {!loading && modules.length > 0 && (
        <>
          {!isUnlocked && (
            <section className="mb-6 overflow-hidden rounded-2xl border border-yellow-300/10 bg-gradient-to-br from-amber-950/20 to-indigo-950/10 p-6">
              <h3 className="mb-2 text-base font-semibold text-[var(--mystic-gold)]">Preview Excerpt</h3>
              <p className="mb-3 text-xs text-white/60">Below is a short excerpt of your full report. Unlock to view all modules, timeline, and actionable guidance.</p>
              <div className="whitespace-pre-wrap text-sm leading-7 text-white/90">
                {previewText(stripDuplicateHeading(modules[0].title, modules[0].content))}
              </div>
            </section>
          )}

          <main className="grid grid-cols-1 gap-6">
            {modules.map((m, i) => (
              <article
                key={`${m.title}-${i}`}
                className="relative surface-card p-6 shadow-lg"
              >
                <h2 className="mb-3 text-lg font-semibold tracking-wide text-[var(--mystic-gold)]">
                  <span aria-hidden className="mr-2">{iconForTitle(m.title)}</span>
                  {m.title}
                </h2>
                <div className="gold-divider mb-4" />
                <div className="whitespace-pre-wrap text-sm leading-7 text-white/90">
                  {isUnlocked
                    ? stripDuplicateHeading(m.title, m.content)
                    : i === 0
                      ? previewText(stripDuplicateHeading(m.title, m.content))
                      : "🔒 This module is generated. Unlock to view the full content."}
                </div>

                {!isUnlocked && i !== 0 && (
                  <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-transparent via-[#0a0d18]/30 to-[#0a0720]/70" />
                )}
              </article>
            ))}
          </main>

          {!isUnlocked && (
            <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">Unlock Full Report</div>
                  <div className="text-xs text-white/70">Includes full reading, energy analysis, guidance, and an actionable checklist</div>
                  <div className="mt-1 text-[11px] text-white/50">For entertainment and self‑reflection only.</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-[var(--mystic-gold)]">${PRICE_USD}</div>
                  <button
                    type="button"
                    onClick={openPaddleCheckout}
                    className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-sm font-medium shadow-lg shadow-indigo-900/30 transition hover:from-indigo-500 hover:to-violet-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    Unlock now
                  </button>
                </div>
              </div>
              <div className="mt-2 text-[11px] text-white/50">72-hour satisfaction guarantee · Secure payment</div>
            </div>
          )}
        </>
      )}
    </div>
  );
}


