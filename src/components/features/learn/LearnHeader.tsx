"use client";

import { StreakNotificationPopover } from "./StreakNotificationPopover";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, ChartColumn, ChevronDown, Languages, Menu, Moon, PlusCircle, ShieldCheck, Sun, Trophy, Timer, User } from "lucide-react";
import { SignOutButton } from "@/components/features/auth/SignOutButton";
import { useTheme } from "@/components/providers/ThemeProvider";
import { Avatar } from "@/components/ui/Avatar";
import { Brand } from "@/components/ui/Brand";
import { useLanguage } from "@/lib/i18n";
import type { StudentProfile } from "@/types/student";
import { ShieldBadge } from "./ShieldBadge";
import { StreakBadge } from "./StreakBadge";
import { XPBar } from "./XPBar";
import { RankLadderModal } from "./RankLadderModal";

const navigation = [
  { href: "/learn", label: "Kho học liệu", icon: BookOpen },
  { href: "/learn/create", label: "Tạo bộ đề", icon: PlusCircle },
  { href: "/learn/arena", label: "Đấu trường 60s", icon: Timer },
  { href: "/learn/hall-of-fame", label: "Vinh danh", icon: Trophy },
];

function Stats({ profile, onShowRank, drawer = false }: { profile: StudentProfile; onShowRank: () => void; drawer?: boolean }) {
  return <div className={drawer ? "flex w-full flex-wrap items-center justify-center gap-2 rounded-xl bg-background px-2 py-2 font-mono text-xs" : "inline-flex shrink-0 items-center gap-2 rounded-full border border-border bg-background px-3 py-2 font-mono text-xs"}>
    <StreakBadge count={profile.streakCount} freezeCount={profile.streakFreezeCount} showShield={false} />
    <ShieldBadge count={profile.streakFreezeCount} />
    <XPBar compact xp={profile.xp} level={profile.level} onClick={onShowRank} className={drawer ? "min-w-0" : "border-l border-border pl-2"} />
  </div>;
}

export function LearnHeader({ profile }: { profile: StudentProfile }) {
  const pathname = usePathname();
  const [openPath, setOpenPath] = useState<string | null>(null);
  const [rankOpen, setRankOpen] = useState(false);
  const open = openPath === pathname;
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const { t, language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpenPath(null);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { setOpenPath(null); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const links = [
    { href: "/learn/profile", label: "Trang cá nhân của tôi", icon: User },
    ...navigation.map(item => item.href === "/learn/create" ? { ...item, label: "Tạo bộ đề mới" } : item),
    { href: "/learn/profile?view=stats#learning-stats", label: "Thống kê & Biểu đồ", icon: ChartColumn },
    ...(profile.role === "ADMIN" ? [{ href: "/admin", label: "Quản trị hệ thống", icon: ShieldCheck }] : []),
  ];
  return <header className="sticky top-0 z-50 min-w-0 w-full max-w-full border-b border-border bg-surface">
    <div className="mx-auto flex h-16 min-w-0 w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
      <Brand href="/learn" className="min-w-0 shrink gap-1.5 text-sm sm:gap-2.5 sm:text-lg [&>svg]:size-8 sm:[&>svg]:size-10 [&>span:last-child]:min-w-0 [&>span:last-child>span]:truncate" />
      <nav aria-label={t("Điều hướng học tập")} className="hidden shrink-0 gap-1 xl:flex">
        {navigation.map(({ href, label, icon: Icon }) => <Link key={href} href={href}
          aria-current={pathname === href ? "page" : undefined}
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-primary-tint aria-[current=page]:bg-primary-tint aria-[current=page]:text-primary">
          <Icon size={16} />{t(label)}
        </Link>)}
      </nav>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <div className="hidden md:block"><Stats profile={profile} onShowRank={() => setRankOpen(true)} /></div>
        <StreakNotificationPopover xp={profile.xp} level={profile.level} lastActiveDate={profile.lastActiveDate} streak={profile.streakCount}/>
        <button type="button" onClick={toggleTheme} aria-label={t(theme === "light" ? "Giao diện tối" : "Giao diện sáng")}
          className="grid size-10 place-items-center rounded-full border border-border hover:bg-primary-tint">
          {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <div ref={panel} className="relative" onBlur={e => {
          if (e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) setOpenPath(null);
        }}>
          <button ref={trigger} type="button" aria-controls="account-panel" aria-expanded={open} aria-label={t("Tùy chọn tài khoản")}
            onClick={() => setOpenPath(open ? null : pathname)}
            className="flex h-10 min-w-10 items-center justify-center gap-2 rounded-full border border-border px-2 hover:bg-primary-tint">
            <span className="hidden sm:block"><Avatar name={profile.name} image={profile.image} size="sm" /></span>
            <ChevronDown size={14} className="hidden lg:block" /><Menu size={16} className="lg:hidden" />
          </button>
          {open && (
            <div
              id="account-panel"
              className="fixed inset-x-3 top-16 z-50 mx-auto max-h-[calc(100dvh-5rem)] w-auto max-w-md overflow-y-auto overscroll-contain whitespace-normal rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-800 dark:bg-slate-900 lg:absolute lg:inset-x-auto lg:right-0 lg:top-12 lg:mx-0 lg:w-80 lg:max-w-none lg:origin-top-right"
            >
              {/* ── Account info ── Mobile: center / Desktop: right ── */}
              <div className="border-b border-border px-3 py-2.5
                flex flex-col items-center text-center
                lg:items-end lg:text-right">
                <p className="max-w-full truncate text-sm font-bold">{profile.name}</p>
                <p className="max-w-full truncate text-xs text-muted">{profile.email}</p>
              </div>

              {/* ── Quick stats (mobile only) — centered ── */}
              <div className="flex justify-center px-2 pt-2 md:hidden">
                <Stats drawer profile={profile} onShowRank={() => setRankOpen(true)} />
              </div>

              {/* ── Nav links — Mobile: centered / Desktop: right-aligned ── */}
              <nav aria-label={t("Tùy chọn tài khoản")} className="space-y-0.5 py-1.5">
                {links.map(({ href, label, icon: Icon }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpenPath(null)}
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm hover:bg-primary-tint
                      justify-center
                      lg:flex-row-reverse lg:justify-start lg:px-2.5 lg:py-1.5"
                  >
                    <Icon size={16} className="shrink-0" />
                    {t(label)}
                  </Link>
                ))}
              </nav>

              {/* ── Language switcher — Mobile: centered / Desktop: space-between ── */}
              <div className="flex items-center gap-2 border-y border-border px-3 py-2 text-xs
                justify-center
                flex-wrap lg:justify-between">
                <span className="flex items-center gap-1 text-muted">
                  <Languages size={15} />
                  {t("Ngôn ngữ")}: {language === "vi" ? "Tiếng Việt" : "English"}
                </span>
                <div className="flex rounded-full bg-background p-1">
                  {(["vi", "en"] as const).map((value) => (
                    <button
                      type="button"
                      key={value}
                      aria-pressed={value === language}
                      onClick={() => setLanguage(value)}
                      className="rounded-full px-2 py-1 font-bold uppercase aria-pressed:bg-primary aria-pressed:text-white"
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </div>

              {/* ── Sign out — always full-width ── */}
              <SignOutButton fullWidth className="mt-2" />
            </div>
          )}
        </div>
      </div>
    </div>
    <RankLadderModal open={rankOpen} onClose={() => setRankOpen(false)} xp={profile.xp} streak={profile.streakCount} />
  </header>;
}

export function LearnHeaderFallback() {
  return <header className="sticky top-0 z-50 min-w-0 w-full max-w-full border-b border-border bg-surface"><div className="mx-auto flex h-16 min-w-0 w-full max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
    <Brand href="/learn" className="min-w-0 shrink text-sm [&>svg]:size-8 [&>span:last-child]:min-w-0 [&>span:last-child>span]:truncate" /><div className="h-9 w-24 shrink-0 animate-pulse rounded-full bg-background" />
  </div></header>;
}
