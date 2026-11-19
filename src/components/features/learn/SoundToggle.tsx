"use client";

import { useLanguage } from "@/lib/i18n";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { toggleMute, isMuted, MUTE_EVENT } from "@/lib/sound-fx";

const emptySubscribe = () => () => {};

function subscribeMute(onStoreChange: () => void): () => void {
  window.addEventListener(MUTE_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(MUTE_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

export function SoundToggle() {
  const { t } = useLanguage();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const muted = useSyncExternalStore(
    subscribeMute,
    () => isMuted(),
    () => true,
  );

  if (!mounted) return null;

  return (
    <button
      type="button"
      onClick={() => {
        toggleMute();
      }}
      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-orange-700 dark:hover:text-orange-300"
      aria-label={muted ? t("Bật âm thanh") : t("Tắt âm thanh")}
      title={muted ? t("Bật âm thanh") : t("Tắt âm thanh")}
    >
      {muted ? (
        <VolumeX size={18} aria-hidden="true" />
      ) : (
        <Volume2 size={18} aria-hidden="true" />
      )}
    </button>
  );
}
