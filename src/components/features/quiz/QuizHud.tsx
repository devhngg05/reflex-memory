"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export type TimerTone = "green" | "yellow" | "orange";

const toneStyles: Record<TimerTone, { ring: string; text: string; label: string }> = {
  green: { ring: "stroke-emerald-500", text: "text-emerald-600", label: "Nhạy" },
  yellow: { ring: "stroke-amber-500", text: "text-amber-600", label: "Ổn" },
  orange: { ring: "stroke-orange-500", text: "text-orange-600", label: "Chậm" },
};

/** < 8s green, 8–12s yellow, > 12s orange — mirrors the server reflex scoring bands. */
export function toneForElapsed(elapsedMs: number): TimerTone {
  const seconds = elapsedMs / 1000;
  if (seconds < 8) return "green";
  if (seconds <= 12) return "yellow";
  return "orange";
}

interface QuestionTimerProps {
  elapsedMs: number;
}

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function QuestionTimer({ elapsedMs }: QuestionTimerProps) {
  const tone = toneForElapsed(elapsedMs);
  const seconds = elapsedMs / 1000;
  const progress = Math.min(1, seconds / 20);
  const styles = toneStyles[tone];

  return (
    <div className="flex items-center gap-3" role="timer" aria-live="off">
      <div className="relative h-16 w-16">
        <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
          <circle cx="32" cy="32" r={RADIUS} fill="none" strokeWidth="5" className="stroke-slate-200" />
          <circle
            cx="32"
            cy="32"
            r={RADIUS}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            className={styles.ring}
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
          />
        </svg>
        <span className={`absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums ${styles.text}`}>
          {seconds.toFixed(1)}
        </span>
      </div>
      <div className="hidden sm:block">
        <p className={`text-sm font-semibold ${styles.text}`}>{styles.label}</p>
        <p className="text-xs text-slate-500">{tone === "green" ? "≤ 8s → MASTERED" : tone === "yellow" ? "8–12s → GOOD" : "> 12s → SLOW"}</p>
      </div>
    </div>
  );
}

interface CountdownRingProps {
  remainingMs: number;
  totalMs: number;
}

export function CountdownRing({ remainingMs, totalMs }: CountdownRingProps) {
  const ratio = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;
  const isCritical = remainingMs <= 3000;
  const seconds = Math.ceil(remainingMs / 1000);

  return (
    <motion.div
      className={`flex items-center gap-2 rounded-xl px-3 py-2 font-mono text-lg font-bold tabular-nums ${
        isCritical ? "bg-red-50 text-red-600" : "bg-white text-slate-800"
      }`}
      animate={isCritical ? { scale: [1, 1.06, 1] } : { scale: 1 }}
      transition={isCritical ? { duration: 0.8, repeat: Infinity } : { duration: 0.2 }}
      role="timer"
      aria-live="off"
      aria-label={`Còn ${seconds} giây`}
    >
      <span className="relative h-9 w-9">
        <svg viewBox="0 0 36 36" className="h-9 w-9 -rotate-90">
          <circle cx="18" cy="18" r="15" fill="none" strokeWidth="3" className="stroke-slate-200" />
          <circle
            cx="18" cy="18" r="15" fill="none" strokeWidth="3" strokeLinecap="round"
            className={isCritical ? "stroke-red-500" : "stroke-violet-500"}
            strokeDasharray={2 * Math.PI * 15}
            strokeDashoffset={2 * Math.PI * 15 * (1 - ratio)}
          />
        </svg>
      </span>
      {seconds}s
    </motion.div>
  );
}

interface ComboBadgeProps {
  combo: number;
  show: boolean;
}

export function ComboBadge({ combo, show }: ComboBadgeProps) {
  const multiplier = combo >= 10 ? 5 : combo >= 5 ? 3 : combo >= 3 ? 2 : 1;
  const label = useMemo(() => `x${multiplier}`, [multiplier]);

  return (
    <AnimatePresence>
      {show && combo > 0 && (
        <motion.div
          key={combo}
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          className={`rounded-xl px-3 py-2 text-sm font-bold ${
            multiplier >= 5 ? "bg-fuchsia-100 text-fuchsia-700" : multiplier >= 3 ? "bg-orange-100 text-orange-700" : multiplier >= 2 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"
          }`}
        >
          {label} · {combo} đúng
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Small helper used by the player to run a one-shot timer without drift. */
export function useElapsed(startAt: number | null, active: boolean) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [active]);
  return startAt === null ? 0 : Math.max(0, now - startAt);
}
