"use client";

import { createContext, startTransition, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { englishMessages } from "./messages";

type Language = "vi" | "en";
type Translate = (message: string, ...values: (string | number)[]) => string;
const LanguageContext = createContext<{
  language: Language;
  locale: string;
  setLanguage: (language: Language) => void;
  t: Translate;
} | null>(null);
const key = "reflex-language";

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, update] = useState<Language>("vi");
  useEffect(() => {
    const sync = () => {
      try {
        const language = localStorage.getItem(key) === "en" ? "en" : "vi";
        document.documentElement.lang = language;
        startTransition(() => update(language));
      } catch {}
    };
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const value = useMemo(() => ({
    language,
    locale: language === "vi" ? "vi-VN" : "en-US",
    setLanguage(next: Language) {
      update(next);
      document.documentElement.lang = next;
      try { localStorage.setItem(key, next); } catch {}
    },
    t(message: string, ...values: (string | number)[]) {
      const text = language === "en" ? englishMessages[message] ?? message : message;
      return values.length ? text.replace(/\{(\d+)\}/g, (key, index: string) => String(values[Number(index)] ?? key)) : text;
    },
  }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("LanguageProvider is required");
  return value;
}

export function T({ message }: { message: string }) {
  return useLanguage().t(message);
}
