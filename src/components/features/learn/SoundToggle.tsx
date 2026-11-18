"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { toggleMute, isMuted } from "@/lib/sound-fx";

export function SoundToggle() {
  const [muted, setMuted] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setMuted(isMuted());

    const handleMuteChange = (e: Event) => {
      const event = e as CustomEvent<boolean>;
      setMuted(event.detail);
    };

    window.addEventListener("reflex-academy:sound-changed", handleMuteChange);
    return () => window.removeEventListener("reflex-academy:sound-changed", handleMuteChange);
  }, []);

  if (!mounted) return null;

  const handleToggle = () => {
    toggleMute();
    setMuted(!muted);
  };

  return (
    <button
      onClick={handleToggle}
      className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-slate-200 bg-white hover:border-violet-300 hover:text-violet-700 transition"
      aria-label={muted ? "Bật âm thanh" : "Tắt âm thanh"}
      title={muted ? "Bật âm thanh" : "Tắt âm thanh"}
    >
      {muted ? (
        <VolumeX size={18} aria-hidden="true" />
      ) : (
        <Volume2 size={18} aria-hidden="true" />
      )}
    </button>
  );
}
