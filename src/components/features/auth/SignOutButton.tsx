"use client";

import { useLanguage } from "@/lib/i18n";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

export function useSignOut() {
  const { t } = useLanguage();
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function signOut() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError(t("Chưa thể đăng xuất. Vui lòng thử lại."));
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setError(t("Không thể kết nối. Vui lòng thử lại."));
    } finally {
      setPending(false);
    }
  }

  return { signOut, pending, error };
}

export function SignOutButton({
  compact = false,
  fullWidth = false,
  className,
}: {
  compact?: boolean;
  fullWidth?: boolean;
  className?: string;
}) {
  const { t } = useLanguage();
  const { signOut, pending, error } = useSignOut();

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={pending}
        title={t("Đăng xuất")}
        aria-label={t("Đăng xuất")}
        className={cn(
          "inline-flex size-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 transition hover:border-orange-300 dark:hover:border-orange-800 hover:text-orange-700 dark:hover:text-orange-300 disabled:opacity-60",
          className,
        )}
      >
        <LogOut size={17} aria-hidden="true" />
      </button>
    );
  }

  return (
    <div className={cn("text-right", fullWidth && "w-full", className)}>
      <button
        type="button"
        onClick={() => void signOut()}
        disabled={pending}
        className={cn("inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm transition disabled:opacity-60", fullWidth ? "w-full justify-center font-semibold bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-950/60" : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 font-medium text-slate-700 dark:text-slate-300 hover:border-orange-300 dark:hover:border-orange-800 hover:text-orange-700 dark:hover:text-orange-300")}
      >
        <LogOut size={16} aria-hidden="true" />
        {pending ? t("Đang đăng xuất…") : t("Đăng xuất")}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
