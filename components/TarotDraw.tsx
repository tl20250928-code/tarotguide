"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { getCardImageSrc } from "@/lib/cards/images";
import { motion } from "framer-motion";
import type { TargetAndTransition, Transition } from "framer-motion";

export interface TarotDrawProps {
  userQuestion: string;
  onStartInterpret?: (
    selected: { id: number; name: string; order: number }[]
  ) => void;
}

type Phase = "shuffling" | "fanned";

const MAJOR_ARCANA_NAMES: string[] = [
  "The Fool",
  "The Magician",
  "The High Priestess",
  "The Empress",
  "The Emperor",
  "The Hierophant",
  "The Lovers",
  "The Chariot",
  "Strength",
  "The Hermit",
  "Wheel of Fortune",
  "Justice",
  "The Hanged Man",
  "Death",
  "Temperance",
  "The Devil",
  "The Tower",
  "The Star",
  "The Moon",
  "The Sun",
  "Judgement",
  "The World",
];

const buildMinorArcana = (suit: string): string[] => {
  const numerals = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  const numbered = numerals.map((n) => `${n} of ${suit}`);
  const courts = ["Page", "Knight", "Queen", "King"].map((c) => `${c} of ${suit}`);
  return [...numbered, ...courts];
};

const buildFullDeck = (): { id: number; name: string }[] => {
  const minors = [
    ...buildMinorArcana("Wands"),
    ...buildMinorArcana("Cups"),
    ...buildMinorArcana("Swords"),
    ...buildMinorArcana("Pentacles"),
  ];
  const names = [...MAJOR_ARCANA_NAMES, ...minors]; // 78
  return names.map((name, idx) => ({ id: idx, name }));
};

const BASE_CARD_W = 96; // Tailwind: w-24
const BASE_CARD_H = 160; // Tailwind: h-40

interface CardSeed {
  shuffleOffsetX: number;
  shuffleRotate: number;
  z: number;
}

export default function TarotDraw({ userQuestion, onStartInterpret }: TarotDrawProps) {
  const [phase, setPhase] = useState<Phase>("shuffling");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  // container height measurement removed (unused)

  // Fixed 78-card deck
  const cards = useMemo(() => buildFullDeck(), []);
  const idToName = useMemo(() => new Map(cards.map((c) => [c.id, c.name])), [cards]);

  // Persistent shuffle seeds per card
  const seeds = useMemo<CardSeed[]>(() => {
    const rng = () => Math.random() * 2 - 1; // [-1, 1]
    return cards.map((c, i) => ({
      shuffleOffsetX: (80 + Math.random() * 80) * rng(),
      shuffleRotate: (4 + Math.random() * 6) * rng(),
      z: i,
    }));
  }, [cards]);

  // Auto transition to fanned layout
  useEffect(() => {
    const t = setTimeout(() => setPhase("fanned"), 1200);
    return () => clearTimeout(t);
  }, []);

  // Measure container for responsive layout
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      setContainerWidth(el.clientWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  // Scale factor relative to a reference width
  const scale = useMemo(() => {
    if (!containerWidth) return 1;
    const ref = 960; // reference design width
    const s = containerWidth / ref;
    return Math.min(Math.max(s, 0.7), 1.15);
  }, [containerWidth]);

  const CARD_W = Math.round(BASE_CARD_W * scale);
  const CARD_H = Math.round(BASE_CARD_H * scale);

  // U-shaped layout
  const uLayout = useMemo(() => {
    const total = cards.length; // 78
    const span = Math.PI; // 180°
    const step = span / (total - 1);
    const radiusX = 420 * scale;
    const radiusY = 320 * scale;
    const baseY = 100 * scale;
    const baseX = -40 * scale;

    return cards.map((_, index) => {
      const theta = Math.PI - index * step;
      const x = baseX + radiusX * Math.cos(theta);
      const y = baseY - radiusY * Math.sin(theta);
      const tiltDeg = -(((theta - Math.PI / 2) * 180) / Math.PI * 0.25);
      return { x, y, angle: tiltDeg };
    });
  }, [cards, scale]);

  const handleSelect = (cardId: number) => {
    if (phase !== "fanned") return;
    if (selectedIds.includes(cardId)) return;
    if (selectedIds.length >= 3) return;
    setSelectedIds((prev) => [...prev, cardId]);
  };

  const handleStartInterpret = () => {
    const selected = selectedIds.map((id, order) => ({
      id,
      name: idToName.get(id) || String(id),
      order,
    }));
    if (onStartInterpret) {
      onStartInterpret(selected);
    } else {
      // eslint-disable-next-line no-console
      console.log("interpret", { question: userQuestion, selected });
    }
  };

  const centerBase = { x: -20 * scale, y: -100 * scale };
  const gap = 160 * scale;

  const selectedSlots = useMemo(() => ([
    { x: centerBase.x - gap, y: centerBase.y, scale: 1.12, rotate: 0 },
    { x: centerBase.x,       y: centerBase.y, scale: 1.12, rotate: 0 },
    { x: centerBase.x + gap, y: centerBase.y, scale: 1.12, rotate: 0 },
  ]), [centerBase.x, centerBase.y, gap]);

  return (
    <div
      ref={containerRef}
      className="relative mx-auto h-[88svh] sm:h-[80svh] w-full max-w-5xl select-none overflow-hidden surface-card p-4 text-white shadow-xl"
    >
      {/* Question banner */}
      <div className="pointer-events-none absolute left-4 right-4 top-4 z-10 text-center text-sm text-white/70">
        {userQuestion ? `Question: ${userQuestion}` : "Think of a question, then pick three cards from the spread."}
      </div>

      {/* Center glow */}
      <div className="absolute left-1/2 top-1/2 z-0 -translate-x-1/2 -translate-y-1/2">
        <div className="absolute left-1/2 top-1/2 -z-10 h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--glow-iris)]" />
      </div>

      {/* Deck */}
      <div className="absolute left-1/2 top-1/2 h-0 w-0 -translate-x-1/2 -translate-y-1/2">
        {cards.map((card, i) => {
          const seed = seeds[i];
          const isSelected = selectedIds.includes(card.id);
          const selectedOrder = isSelected ? selectedIds.indexOf(card.id) : -1;
          const layout = uLayout[i];
          const imgSrc = getCardImageSrc(card.name);

          const baseClass =
            "absolute -left-1/2 -top-1/2 h-40 w-24 rounded-xl border border-white/15 bg-gradient-to-br from-[#20143f] to-[#2b1a5f] text-center shadow-lg shadow-black/30 backdrop-blur will-change-transform transition-colors";

          let animate: TargetAndTransition = {};
          let transition: Transition = { type: "spring", stiffness: 120, damping: 20 };
          const spreadDelay = i * 0.012;

          if (phase === "shuffling") {
            animate = {
              x: [0, seed.shuffleOffsetX, -seed.shuffleOffsetX * 0.6, 0],
              y: [0, 0, 0, 0],
              rotate: [0, seed.shuffleRotate, -seed.shuffleRotate * 0.6, 0],
              zIndex: 10 + seed.z,
            };
            transition = {
              duration: 1.15,
              repeat: Infinity,
              ease: "easeInOut",
            };
          } else if (isSelected && selectedOrder >= 0) {
            const slot = selectedSlots[selectedOrder];
            animate = {
              x: slot.x,
              y: slot.y,
              rotate: slot.rotate,
              scale: slot.scale,
              zIndex: 100 + selectedOrder * 5,
            };
          } else {
            const { x, y, angle } = layout;
            animate = {
              x,
              y,
              rotate: angle,
              scale: 1,
              zIndex: 20 + i,
            };
            transition = { type: "tween", duration: 1.05, ease: [0.22, 1, 0.36, 1], delay: spreadDelay };
          }

          return (
            <motion.button
              key={card.id}
              type="button"
              className={`${baseClass} ${
                isSelected
                  ? "ring-2 ring-[var(--mystic-gold)]"
                  : phase === "fanned"
                    ? "cursor-pointer hover:border-yellow-300/40"
                    : ""
              }`}
              style={{ width: CARD_W, height: CARD_H }}
              onClick={() => handleSelect(card.id)}
              initial={{ x: 0, y: 0, rotate: 0, scale: 1 }}
              animate={animate}
              transition={transition}
            >
              {/* Flip */}
              <div className="pointer-events-none relative h-full w-full" style={{ perspective: 1000 }}>
                <motion.div
                  className="relative h-full w-full [transform-style:preserve-3d]"
                  initial={{ rotateY: 0 }}
                  animate={{ rotateY: isSelected ? 180 : 0 }}
                  transition={{ duration: 0.55, ease: "easeInOut", delay: isSelected ? 0.05 : 0 }}
                >
                  {/* Back */}
                  <div className="absolute inset-0 rounded-[inherit] [backface-visibility:hidden]">
                    <div className="absolute inset-0 rounded-[inherit] bg-[var(--glow-violet)]" />
                    <div className="absolute inset-[6px] rounded-[14px] border border-yellow-200/30" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-yellow-200 shadow-inner">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 opacity-90" aria-hidden>
                          <path d="M12 2l2.39 4.84L20 8.27l-4 3.89.94 5.49L12 15.77l-4.94 2.88L8 12.16 4 8.27l5.61-1.43L12 2z" />
                        </svg>
                      </div>
                    </div>
                  </div>

                  {/* Front */}
                  <div className="absolute inset-0 rounded-[inherit] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <div className="absolute inset-[6px] rounded-[14px] overflow-hidden">
                      {imgSrc ? (
                        <Image src={imgSrc} alt={card.name} fill sizes="(max-width: 1024px) 96px, 120px" className="object-cover" />
                      ) : (
                        <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.96),rgba(245,245,255,0.85))] text-slate-800">
                          <div className="flex h-full w-full flex-col items-center justify-center">
                            <div className="text-[10px] uppercase tracking-[0.2em] text-yellow-700/70">Major Arcana</div>
                            <div className="mt-1 text-base font-semibold">{card.name}</div>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="absolute inset-[6px] rounded-[14px] border border-yellow-200/30 pointer-events-none" />
                  </div>
                </motion.div>
              </div>
              {/* Caption */}
              <div
                aria-hidden
                className={`pointer-events-none absolute left-1/2 top-full -translate-x-1/2 mt-2 w-full text-center text-[12px] sm:text-[13px] md:text-[14px] leading-tight text-white/95 transition-opacity ${isSelected ? "opacity-100" : "opacity-0"}`}
                style={{ textShadow: "0 1px 2px rgba(0,0,0,0.65)" }}
              >
                {card.name}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Action bar */}
      <div className="pointer-events-none absolute left-1/2 -translate-x-[45px]" style={{ bottom: Math.max(60, 100 * scale) }}>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: selectedIds.length === 3 ? 1 : 0, y: selectedIds.length === 3 ? 0 : 8 }}
          transition={{ duration: 0.3 }}
          className="pointer-events-auto"
        >
          <button
            type="button"
            onClick={handleStartInterpret}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-medium shadow-lg shadow-indigo-900/30 transition hover:from-indigo-500 hover:to-violet-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            Start Reading ({selectedIds.length}/3)
          </button>
        </motion.div>
      </div>
    </div>
  );
}


