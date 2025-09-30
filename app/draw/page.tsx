"use client";

import {Suspense, useMemo} from "react";
import {useRouter, useSearchParams} from "next/navigation";
import dynamic from "next/dynamic";

const TarotDraw = dynamic(() => import("@/components/TarotDraw"), { ssr: false });

function DrawContent() {
  const router = useRouter();
  const params = useSearchParams();
  const userQuestion = useMemo(() => decodeURIComponent(params.get("q") || ""), [params]);

  return (
    <div className="min-h-dvh bg-gradient-to-b from-[#05060a] via-[#0a0d18] to-[#0a0720] p-4">
      <div className="mx-auto max-w-5xl py-4 text-white/80">
        <button className="rounded-lg border border-white/10 px-3 py-1.5 text-xs hover:bg-white/5" onClick={() => router.push(`/`)}>
          ←
        </button>
      </div>
      <TarotDraw userQuestion={userQuestion} onStartInterpret={(cards) => {
        const names = cards.sort((a, b) => a.order - b.order).map((c) => c.name).map(encodeURIComponent).join(",");
        const q = encodeURIComponent(userQuestion);
        router.push(`/result?q=${q}&cards=${names}`);
      }} />
    </div>
  );
}

export default function DrawPage() {
  return (
    <Suspense fallback={null}>
      <DrawContent />
    </Suspense>
  );
}


