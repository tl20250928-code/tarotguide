"use client";

import {Suspense, useEffect, useMemo} from "react";
import {useRouter, useSearchParams} from "next/navigation";
import dynamic from "next/dynamic";

const ResultPage = dynamic(() => import("@/components/ResultPage"), { ssr: false });

function ResultContent() {
  const params = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    const raw = params.get("return_url");
    if (!raw) return;
    try {
      const decoded = decodeURIComponent(raw);
      const url = new URL(decoded);
      router.replace(url.pathname + url.search);
    } catch {
      // ignore if malformed
    }
  }, [params, router]);

  const userQuestion = useMemo(() => decodeURIComponent(params.get("q") || ""), [params]);
  const selectedCards = useMemo(() => {
    const raw = params.get("cards") || "";
    const names = raw.split(",").map((s) => s.trim()).filter(Boolean).map(decodeURIComponent).slice(0, 3);
    return names.map((name, index) => ({ name, index }));
  }, [params]);

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#05060a] via-[#0a0d18] to-[#0a0720] p-4">
      <div className="mx-auto max-w-5xl py-4 text-white/80">
        <button className="rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/5" onClick={() => router.push(`/draw?q=` + encodeURIComponent(userQuestion))}>
          ←
        </button>
      </div>
      <ResultPage userQuestion={userQuestion} selectedCards={selectedCards} />
    </div>
  );
}

export default function ResultRoutePage() {
  return (
    <Suspense fallback={null}>
      <ResultContent />
    </Suspense>
  );
}


