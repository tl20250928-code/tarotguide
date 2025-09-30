"use client";

import {useMemo, useState} from "react";
import {useRouter} from "next/navigation";
import {motion} from "framer-motion";

export default function HomePage() {
  const [question, setQuestion] = useState<string>("");
  const router = useRouter();
  const particles = useMemo(() => Array.from({ length: 36 }, (_, i) => i), []);
  const moonPhases = useMemo(() => [-90, -60, -30, 0, 30, 60, 90], []);

  return (
    <div className="relative min-h-dvh overflow-hidden text-white">
      <div className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(60%_50%_at_50%_30%,black,transparent)]">
        <div className="absolute -top-24 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[conic-gradient(from_180deg_at_50%_50%,#6b21a8_0deg,#3b82f6_120deg,#22d3ee_240deg,#6b21a8_360deg)] opacity-25 blur-3xl" />
      </div>

      <div className="pointer-events-none absolute inset-0">
        <motion.div aria-hidden className="absolute -left-[10%] top-6 h-[28rem] w-[72%] rounded-[999px] blur-2xl opacity-30" style={{transformOrigin: "50% 50%"}} animate={{rotate: 360}} transition={{duration: 120, ease: "linear", repeat: Infinity}}>
          <div className="h-full w-full rotate-12 rounded-[inherit] bg-[radial-gradient(60%_80%_at_50%_50%,rgba(124,108,246,0.28),transparent_70%)]" />
        </motion.div>
        <motion.div aria-hidden className="absolute -right-[12%] top-24 h-[30rem] w-[68%] rounded-[999px] blur-2xl opacity-25" style={{transformOrigin: "50% 50%"}} animate={{rotate: -360}} transition={{duration: 140, ease: "linear", repeat: Infinity}}>
          <div className="h-full w-full -rotate-12 rounded-[inherit] bg-[radial-gradient(60%_80%_at_50%_50%,rgba(160,107,247,0.24),transparent_70%)]" />
        </motion.div>
        <div aria-hidden className="absolute inset-0">
          {particles.map((p) => {
            const delay = (p % 14) * 0.35;
            const left = `${(p * 37) % 100}%`;
            const top = `${(p * 19) % 100}%`;
            const core = 2 + ((p * 7) % 5);
            const ray = core * 2 + ((p * 5) % 8);
            const baseOpacity = 0.22 + ((p * 13) % 30) / 100;
            const drift = 24 + ((p * 11) % 20);
            const duration = 5 + ((p * 9) % 5);
            const hue = 220 + ((p * 17) % 40);
            const glow = 6 + ((p * 3) % 6);
            const angle = (p * 37) % 180;
            return (
              <motion.span key={p} className="absolute pointer-events-none" style={{ left, top }} animate={{ y: [0, -drift, 0], scale: [1, 1.12, 1], opacity: [baseOpacity, baseOpacity + 0.28, baseOpacity] }} transition={{ duration, ease: "easeInOut", repeat: Infinity, delay }}>
                <span className="absolute rounded-full" style={{ width: core, height: core, background: "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.35) 45%, transparent 70%)", boxShadow: `0 0 ${glow}px ${Math.floor(glow / 2)}px hsl(${hue} 100% 70% / 0.35)` }} />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: ray, height: 1, background: `hsl(${hue} 100% 85% / 0.6)`, transform: `rotate(${angle}deg)`, opacity: 0.5 }} />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: ray, height: 1, background: `hsl(${hue} 100% 85% / 0.6)`, transform: `rotate(${angle + 90}deg)`, opacity: 0.5 }} />
              </motion.span>
            );
          })}
        </div>
      </div>

      <main className="relative mx-auto flex max-w-3xl flex-col items-center gap-8 px-6 py-16 sm:py-24">
        <h1 className="text-center text-3xl font-semibold tracking-wide text-[var(--mystic-gold)] sm:text-5xl">Tarot Life</h1>
        <div className="gold-divider w-40" />
        <div aria-hidden className="-mt-2 flex items-center justify-center gap-4">
          {moonPhases.map((offset, i) => {
            const phaseIntensity = 1 - Math.abs(offset) / 100; // 0 (new) → 1 (full)
            const baseShadow = `0 0 ${18 + 6 * phaseIntensity}px rgba(242,198,112, ${0.25 + 0.35 * phaseIntensity})`;
            const hoverShadow = `0 0 ${24 + 10 * phaseIntensity}px rgba(242,198,112, ${0.35 + 0.4 * phaseIntensity})`;
            const isFull = offset === 0;
            const noiseOpacity = 0.12 + 0.28 * phaseIntensity; // fuller → more visible
            return (
              <motion.div
                key={i}
                className="relative h-8 w-8 overflow-hidden rounded-full bg-[var(--mystic-gold)]/85 ring-1 ring-yellow-200/70 shadow-[0_0_18px_rgba(242,198,112,0.4)] lunar-noise"
                style={{ boxShadow: baseShadow }}
                whileHover={{ scale: 1.07, boxShadow: hoverShadow }}
                animate={isFull ? { scale: [1, 1.06, 1] } : undefined}
                transition={isFull ? { duration: 3.2, ease: 'easeInOut', repeat: Infinity } : undefined}
                // @ts-expect-error CSS variable for pseudo-element
                cssVars={{ '--lunar-noise-opacity': String(noiseOpacity) } as Record<string, string>}
              >
                {/* Phase occluder */}
                <div
                  className="absolute inset-0 rounded-full"
                  style={{ background: 'var(--background)', transform: `translateX(${offset}%)` }}
                />
                {/* Darkening for thin crescents (new moon darker) */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 50% 55%, rgba(0,0,0, ${0.25 + 0.55 * (1 - phaseIntensity)}), transparent 70%)`,
                  }}
                />
                {/* Brightening for full moon center */}
                <div
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 40% 35%, rgba(255,255,255, ${0.12 + 0.38 * phaseIntensity}), transparent 60%)`,
                  }}
                />
              </motion.div>
            );
          })}
        </div>
        <p className="text-balance text-center text-sm text-white/70 sm:text-base">
          Enter your question below (love, career, study, etc.), then start picking.
        </p>
        <div className="mt-2 w-full surface-card p-5">
          <label htmlFor="tarot-question" className="mb-2 block text-sm text-[var(--mystic-gold)]">Your Question</label>
          <textarea id="tarot-question" className="h-32 w-full resize-none rounded-xl border border-white/10 bg-white/5 p-4 text-base text-white outline-none backdrop-blur placeholder:text-white/40 focus:border-yellow-300/50 focus:ring-2 focus:ring-yellow-300/30" placeholder="Type the question you want to ask..." value={question} onChange={(e) => setQuestion(e.target.value)} />
          <div className="mt-2 text-right text-xs text-white/50">{question.trim().length}/200</div>
        </div>
        <button type="button" onClick={() => {
          if (question.trim().length === 0) {
            alert("Please enter your question ✨");
            return;
          }
          const q = encodeURIComponent(question.trim());
          router.push(`/draw?q=${q}`);
        }} className="group relative mt-2 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-yellow-500 to-amber-400 px-6 py-3 text-base font-medium text-white shadow-lg shadow-amber-800/20 transition focus:outline-none focus:ring-2 focus:ring-yellow-400/50 hover:from-yellow-400 hover:to-amber-300">
          <span className="mr-1">Start Picking</span>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 transition-transform group-hover:translate-x-0.5" aria-hidden>
            <path d="M13.5 4.5a.75.75 0 0 1 .75-.75h5.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-1.5 0V6.31l-7.22 7.22a.75.75 0 1 1-1.06-1.06l7.22-7.22h-3.44a.75.75 0 0 1-.75-.75Z" />
            <path d="M3 5.25A2.25 2.25 0 0 1 5.25 3H12a.75.75 0 0 1 0 1.5H5.25a.75.75 0 0 0-.75.75V18.75c0 .414.336.75.75.75H18a.75.75 0 0 0 .75-.75V12a.75.75 0 0 1 1.5 0v6.75A2.25 2.25 0 0 1 18 21H5.25A2.25 2.25 0 0 1 3 18.75V5.25Z" />
          </svg>
        </button>
      </main>
      {/* Bottom gold line + faint star grid */}
      <div className="relative mx-auto mt-6 w-full max-w-5xl px-6 pb-10">
        <div className="gold-divider" />
        <div className="star-grid-faint mt-8 h-32 w-full rounded-xl border border-white/5"></div>
      </div>
    </div>
  );
}


