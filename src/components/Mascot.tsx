"use client";

import { academicRank } from "@/lib/rank-system";
import { useLanguage } from "@/lib/i18n";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import type { TargetAndTransition, Transition } from "framer-motion";

export type Mood = "idle" | "thinking" | "happy" | "excited" | "sad" | "shocked" | "urgent" | "missYou";

/** Ngưỡng level mở khoá phụ kiện của Cáo Công Nghệ. */
export const MASCOT_UNLOCK_LEVELS = { headphones: 6, lightningCape: 10 } as const;

export interface MascotProps {
  /** Level hiện tại – quyết định phụ kiện được mở khoá. */
  level: number;
  streak?: number;
  /** Biểu cảm hiện tại của Cáo Công Nghệ. */
  mood: Mood;
  /** Bong bóng thoại; tự ẩn sau `messageDurationMs` và gọi `onMessageDone`. */
  message?: string;
  onMessageDone?: () => void;
  messageDurationMs?: number;
  /** Cạnh ngắn của khung vẽ (px). */
  size?: number;
  className?: string;
}

/** Phụ kiện nào đã mở khoá theo level hiện tại. */
export function unlockedAccessories(level: number) {
  return {
    headphones: level >= MASCOT_UNLOCK_LEVELS.headphones,
    lightningCape: level >= MASCOT_UNLOCK_LEVELS.lightningCape,
  };
}

const VIEWBOX = { width: 120, height: 132 };

/** 6 biểu cảm – mỗi mood một kiểu chuyển động thân hình riêng. */
const bodyVariants: Record<Mood, TargetAndTransition> = {
  missYou: { rotate: [-5, 0, -5], transition: { duration: 2.5, repeat: Infinity } },
  idle: { y: [0, -3.5, 0], x: 0, rotate: 0, transition: { duration: 2.4, repeat: Infinity, ease: "easeInOut" } },
  thinking: { rotate: [-4, 4, -4], y: 0, x: 0, transition: { duration: 1.8, repeat: Infinity, ease: "easeInOut" } },
  happy: { y: [0, -7, 0], rotate: 0, transition: { duration: 0.5 } },
  sad: { rotate: [-3, 3, -2, 0], y: 3, transition: { duration: 0.5 } },
  shocked: { x: [0, -4, 4, 0], transition: { duration: 0.35 } },
  urgent: { rotate: [-2, 2, -2], transition: { duration: 0.6, repeat: Infinity } },
  excited: { y: [0, -14, 0, -9, 0], rotate: [0, -5, 5, 0], x: 0, transition: { duration: 0.9, repeat: Infinity, repeatDelay: 0.15, ease: "easeOut" } },
};

/** Chớp mắt mỗi ~3.2 giây (mắt dẹt rồi mở lại). */
const blinkTransition: Transition = { duration: 3.2, repeat: Infinity, times: [0, 0.88, 0.93, 0.97, 1], ease: "easeInOut" };

export function Mascot({
  level,
  streak = 0,
  mood,
  message,
  onMessageDone,
  messageDurationMs = 2000,
  size: baseSize = 128,
  className,
}: MascotProps) {
  const { t } = useLanguage();
  const stage = academicRank(level, streak).evolutionStage;
  const size = baseSize * [0.76, 0.83, 0.91, 0.97, 1.04][stage - 1];
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const joyful = mood === "happy" || mood === "excited";
  const upset = mood === "missYou" || mood === "sad" || mood === "shocked";
  useEffect(() => {
    const element = root.current;
    if (!element || reduced || !window.matchMedia("(any-pointer: fine)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    function track(event: MouseEvent) {
      x = event.clientX;
      y = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const dx = Math.tanh((x - rect.left - rect.width / 2) / 160);
        const dy = Math.tanh((y - rect.top - rect.height / 2) / 160);
        element.style.setProperty("--gaze-x", dx * 2.2 + "px");
        element.style.setProperty("--gaze-y", dy * 1.7 + "px");
        element.style.setProperty("--tilt-x", -dy * 6 + "deg");
        element.style.setProperty("--tilt-y", dx * 9 + "deg");
      });
    }
    window.addEventListener("mousemove", track, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("mousemove", track); };
  }, [reduced]);
  const accessories = unlockedAccessories(level);

  // Tự ẩn bong bóng thoại sau messageDurationMs.
  useEffect(() => {
    if (!message || !onMessageDone) return;
    const timer = window.setTimeout(onMessageDone, messageDurationMs);
    return () => window.clearTimeout(timer);
  }, [message, messageDurationMs, onMessageDone]);

  return (
    <div
      ref={root}
      className={`mascot relative inline-flex select-none flex-col items-center ${className ?? ""}`}
      style={{ width: size, height: size * 1.03 }}
    >
      {/* Áo choàng tia chớp (Lv10+) – nằm sau thân */}
      {accessories.lightningCape && (
        <motion.div
          className="absolute left-[-6px] top-[42%] z-0"
          animate={reduced ? { rotate: 0 } : { rotate: [-6, 6, -6] }}
          transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
        >
          <svg width={size * 0.42} height={size * 0.36} viewBox="0 0 24 34" fill="none" aria-hidden="true">
            <defs>
              <linearGradient id="mascotCape" x1="10%" y1="0%" x2="90%" y2="100%">
                <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#ea580c" stopOpacity="0.7" />
              </linearGradient>
            </defs>
            <path
              d="M 13 1 L 3 15 L 10 15 L 4 33 L 21 11 L 13 11 Z"
              fill="url(#mascotCape)"
              stroke="#0369a1"
              strokeWidth="0.9"
              strokeLinejoin="round"
            />
          </svg>
        </motion.div>
      )}

      {/* Thân + đầu Cáo Công Nghệ */}
      <motion.div className="relative z-10" animate={reduced ? { rotate: 0, x: 0, y: 0 } : bodyVariants[mood]} style={{ width: size, height: size }}>
        <svg
          viewBox={`0 0 ${VIEWBOX.width} ${VIEWBOX.height}`}
          width={size}
          height={size}
          fill="none"
          role="img"
          aria-label={t("Linh vật Cáo Công Nghệ, level {0}, biểu cảm {1}", level, mood)}
        >
          {/* Bóng đổ dưới chân */}
          <ellipse cx="60" cy={VIEWBOX.height - 4} rx="36" ry="3" fill="rgba(15,23,42,0.07)" />

          {stage === 5 && <g className="motion-safe:animate-pulse" stroke="#2dd4bf" fill="none"><ellipse cx="60" cy="70" rx="55" ry="43" strokeDasharray="3 5"/><path d="M39 87Q8 77 3 40l26 19-7-17 24 27m34 18q31-10 36-47L91 59l7-17-24 27" fill="#fb923c" fillOpacity=".55"/></g>}
          {/* Đuôi cong phía sau */}
          <path d="M 82 76 Q 99 70 101 54 Q 102 40 93 34" stroke="#ea580c" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.85" />

          {/* Bàn chân */}
          <circle cx="46" cy="104" r="13" fill="#f97316" />
          <circle cx="74" cy="104" r="13" fill="#f97316" />
          <ellipse cx="46" cy="113" rx="9" ry="4" fill="#fef3c7" />
          <ellipse cx="74" cy="113" rx="9" ry="4" fill="#fef3c7" />

          {/* Thân + yếm trắng */}
          <ellipse cx="60" cy="74" rx="27" ry="31" fill="#f97316" />
          <ellipse cx="60" cy="82" rx="16" ry="20" fill="#fef3c7" />

          {/* Cánh tay */}
          <ellipse cx="33" cy="76" rx="6" ry="13" fill="#f97316" transform="rotate(-12 33 76)" />
          <motion.ellipse cx="87" cy={joyful ? 64 : 76} rx="6" ry="13" fill="#f97316" style={{ transformOrigin: "86px 73px" }} animate={{ rotate: joyful && !reduced ? [20, 48, 20] : 12 }} transition={{ duration: 0.8, repeat: Infinity }} />

          {/* Đầu */}
          <circle cx="60" cy="38" r="22" fill="#f97316" />

          {/* Tai ngoài + tai trong */}
          <g transform={upset ? "translate(0 9) scale(1 .64)" : mood === "thinking" ? "rotate(-4 60 22)" : undefined}>
          <path d="M 43 21 L 37 3 L 50 18 Z" fill="#f97316" stroke="#ea580c" strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M 77 21 L 83 3 L 70 18 Z" fill="#f97316" stroke="#ea580c" strokeWidth="0.7" strokeLinejoin="round" />
          <path d="M 44 19 L 40 8 L 48 17 Z" fill="#fda4af" opacity="0.75" />
          <path d="M 76 19 L 80 8 L 72 17 Z" fill="#fda4af" opacity="0.75" />

          </g>
          {/* Mõm + má + mũi */}
          <ellipse cx="60" cy="50" rx="14" ry="11" fill="#fef3c7" />
          <ellipse cx="41" cy="47" rx="6" ry="4" fill="#fda4af" opacity="0.4" />
          <ellipse cx="79" cy="47" rx="6" ry="4" fill="#fda4af" opacity="0.4" />
          <ellipse cx="60" cy="45" rx="2.4" ry="1.8" fill="#102638" />

          {[50, 70].map(cx => <g key={cx} transform={`translate(${cx} 37)`}>
            {joyful ? <path d="M-4 1 Q0 -6 4 1" stroke="#164052" strokeWidth="2.4" strokeLinecap="round" /> :
              mood === "shocked" ? <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#164052" strokeWidth="2.2" /> :
              <motion.g style={{ transformBox: "fill-box", transformOrigin: "center" }}
                animate={{ scaleY: reduced || mood === "urgent" ? 1 : [1, 1, 0.08, 1, 1] }} transition={blinkTransition}>
                <ellipse rx="5.7" ry={mood === "urgent" ? 7 : 5.8} fill="#fff" />
                <g className="mascot-pupil"><ellipse rx="3" ry="3.7" fill="#0b2333" /><circle cx="1" cy="-1.4" r="1" fill="#fff" /></g>
              </motion.g>}
          </g>)}
          {(upset || mood === "urgent") && <path d={upset ? "M73 43 q-6 8 0 8 q5 0 0 -8" : "M81 24 q-7 10 -1 11 q6 0 1 -11"} fill="#7dd3fc" />}
          {/* Miệng theo mood */}
          {upset || mood === "urgent" ? (
            <path d="M 54 55 Q 60 51 66 55" stroke="#102638" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          ) : joyful ? (
            <path d="M 50 54 Q 60 61 70 54" stroke="#102638" strokeWidth="2" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M 52 55 Q 60 58 68 55" stroke="#102638" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          )}

          {stage >= 2 && <path d="M41 59q18 9 37 0l-8 10-20-2-10 14 2-17z" fill={stage >= 3 ? "#0369a1" : "#f59e0b"}/>}
          {stage >= 3 && <path d="m61 60 5 6-5 8-5-8z" stroke="#99f6e4" fill="#0ea5e9"/>}
          {stage >= 4 && <path d="m46 17-3-12 10 6 7-10 7 10 10-6-3 12z" stroke="#b45309" fill="#fcd34d"/>}
          {/* Đồng hồ bấm giờ trước ngực */}
          <line x1="60" y1="64" x2="60" y2="73" stroke="#cbd5e1" strokeWidth="1.1" />
          <circle cx="60" cy="82" r="8.5" fill="white" stroke="#94a3b8" strokeWidth="1.3" />
          <circle cx="60" cy="82" r="7" fill="#f0f4f8" />
          <rect x="57.5" y="72" width="5" height="2" rx="1" fill="#94a3b8" />
          <line x1="60" y1="82" x2="60" y2="77" stroke="#ea580c" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="60" y1="82" x2="65" y2="82" stroke="#ea580c" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="60" cy="82" r="0.9" fill="#ea580c" />
        </svg>
      </motion.div>
      {/* Tai nghe (Lv6+) – phía trên đầu, nảy nhún */}
      {accessories.headphones && (
        <motion.div
          className="absolute left-1/2 top-[-8px] z-20 -translate-x-1/2"
          style={{ width: size * 0.72, height: size * 0.15 }}
          animate={{ y: [0, -2, 0] }}
          transition={{ duration: 1, repeat: Infinity, ease: "easeInOut" }}
        >
          <svg viewBox="0 0 60 14" width="100%" height="100%" fill="none" aria-hidden="true">
            <circle cx="13" cy="7" r="4.8" stroke="#fb923c" strokeWidth="1.6" />
            <path d="M 13 4 Q 16 0 30 0" stroke="#fb923c" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            <path d="M 30 0 Q 44 -1.5 46 6" stroke="#fb923c" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            <path d="M 46 6 Q 44 0 30 0" stroke="#fb923c" strokeWidth="1.2" fill="none" strokeLinecap="round" />
            <circle cx="47" cy="7" r="4.8" stroke="#fb923c" strokeWidth="1.6" />
            <circle cx="13" cy="7" r="2.8" fill="#2dd4bf" opacity="0.3" />
            <circle cx="47" cy="7" r="2.8" fill="#2dd4bf" opacity="0.3" />
          </svg>
        </motion.div>
      )}


      {/* Bong bóm thoại – hiện khi có message */}
      <AnimatePresence>
        {message && (
          <motion.div
            key={`msg-${message}`}
            initial={{ opacity: 0, scale: 0.5, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.5, y: -8 }}
            transition={{ duration: 0.15, type: "spring", stiffness: 200, damping: 14 }}
            className="absolute left-1/2 top-[-28px] z-40 -translate-x-1/2 whitespace-nowrap"
          >
            <div className="rounded-2xl border-2 border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-center text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-lg">
              {t(message)}
              <div className="absolute bottom-[-8px] left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}



