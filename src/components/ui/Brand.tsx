"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";
import type { SiteSettings } from "@/types/student";

export const BRANDING_UPDATED_EVENT = "reflex-academy:branding-updated";

type CachedBranding = {
  siteName: string;
  logoUrl: string | null;
  tagline: string | null;
};

const DEFAULT_BRANDING: CachedBranding = {
  siteName: "Reflex Memory",
  logoUrl: null,
  tagline: "Học vững, phản xạ nhanh",
};

let cachedBranding: CachedBranding = DEFAULT_BRANDING;
let fetchStarted = false;
let fetchPromise: Promise<void> | null = null;

function ensureBrandingLoaded(): void {
  if (typeof window === "undefined" || fetchStarted) return;
  fetchStarted = true;
  fetchPromise = fetch("/api/admin/settings", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) return;
      const data = (await res.json()) as Partial<SiteSettings>;
      if (typeof data.siteName === "string" && data.siteName.trim().length > 0) {
        cachedBranding = {
          siteName: data.siteName.trim(),
          logoUrl: typeof data.logoUrl === "string" && data.logoUrl.trim() ? data.logoUrl.trim() : null,
          tagline: typeof data.tagline === "string" && data.tagline.trim() ? data.tagline.trim() : null,
        };
        window.dispatchEvent(new CustomEvent(BRANDING_UPDATED_EVENT));
      }
    })
    .catch(() => {
      // Giữ nguyên thương hiệu mặc định nếu mạng gián đoạn.
      fetchStarted = false;
    })
    .finally(() => {
      fetchPromise = null;
    });
  void fetchPromise;
}

export function notifyBrandingUpdated(settings: {
  siteName: string;
  logoUrl?: string | null;
  tagline?: string | null;
}): void {
  cachedBranding = {
    siteName: settings.siteName.trim() || DEFAULT_BRANDING.siteName,
    logoUrl: settings.logoUrl?.trim() ? settings.logoUrl.trim() : null,
    tagline: settings.tagline?.trim() ? settings.tagline.trim() : null,
  };
  fetchStarted = true;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BRANDING_UPDATED_EVENT));
  }
}

function subscribeBranding(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(BRANDING_UPDATED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener(BRANDING_UPDATED_EVENT, onStoreChange);
  };
}

function getBrandingSnapshot(): CachedBranding {
  return cachedBranding;
}

function getServerBrandingSnapshot(): CachedBranding {
  return DEFAULT_BRANDING;
}

export interface BrandProps {
  siteName?: string | null;
  logoUrl?: string | null;
  tagline?: string | null;
  href?: string;
  showTagline?: boolean;
  disableAutoFetch?: boolean;
  className?: string;
}

function renderSiteNameParts(siteName: string) {
  const cleaned = siteName.trim() || DEFAULT_BRANDING.siteName;
  if (cleaned.toLowerCase() === "reflex memory") {
    return (
      <>
        Reflex{" "}<span className="font-normal text-slate-500 dark:text-slate-400">Memory</span>
      </>
    );
  }

  const words = cleaned.split(/\s+/);
  if (words.length <= 1) {
    return <span>{cleaned}</span>;
  }

  const primaryPart = words.slice(0, -1).join(" ");
  const secondaryPart = words[words.length - 1];
  return (
    <>
      {primaryPart}{" "}
      <span className="font-normal text-slate-500 dark:text-slate-400">{secondaryPart}</span>
    </>
  );
}

export function Brand({
  siteName,
  logoUrl,
  tagline,
  href = "/",
  showTagline = false,
  disableAutoFetch = false,
  className,
}: BrandProps = {}) {
  const storeBranding = useSyncExternalStore(
    subscribeBranding,
    getBrandingSnapshot,
    getServerBrandingSnapshot,
  );
  const [failedLogoSrc, setFailedLogoSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!disableAutoFetch && siteName === undefined && logoUrl === undefined) {
      ensureBrandingLoaded();
    }
  }, [disableAutoFetch, siteName, logoUrl]);

  const storedName =
    (siteName !== undefined ? siteName?.trim() : storeBranding.siteName) ||
    DEFAULT_BRANDING.siteName;
  const resolvedName = /^reflex academy$/i.test(storedName) ? DEFAULT_BRANDING.siteName : storedName;
  const resolvedLogo =
    logoUrl !== undefined
      ? logoUrl?.trim() || null
      : storeBranding.logoUrl;
  const resolvedTagline =
    tagline !== undefined ? tagline?.trim() || null : storeBranding.tagline;

  const showCustomLogo = Boolean(resolvedLogo) && failedLogoSrc !== resolvedLogo;
  const gradient = useId();

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-bold tracking-tight text-foreground sm:text-lg",
        className,
      )}
    >
      {showCustomLogo && resolvedLogo ? (
        <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-900 shadow-2xs">
          <Image
            src={resolvedLogo}
            alt={resolvedName}
            fill
            unoptimized
            sizes="36px"
            className="object-contain p-0.5"
            onError={() => setFailedLogoSrc(resolvedLogo)}
          />
        </span>
      ) : (
        <svg viewBox="0 0 44 44" aria-hidden="true" className="size-10 shrink-0">
          <defs><linearGradient id={gradient} x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#f97316"/><stop offset="1" stopColor="#ea580c"/></linearGradient></defs>
          <rect width="44" height="44" rx="13" fill={`url(#${gradient})`}/>
          <path d="M17 12H9v8m0 5v7h8m11 0h7v-8m0-5v-7h-7" stroke="#ffedd5" strokeWidth="2" strokeLinecap="round" fill="none"/>
          <path d="M26 6 16 24h7l-4 14 13-22h-8z" fill="white"/><g fill="#fbbf24"><circle cx="16" cy="15" r="2"/><circle cx="28" cy="24" r="2"/><circle cx="11" cy="22" r="1.5"/></g>
        </svg>
      )}

      <span className="flex flex-col leading-tight">
        <span>{renderSiteNameParts(resolvedName)}</span>
        {showTagline && resolvedTagline && (
          <span className="mt-0.5 text-xs font-normal text-slate-500 dark:text-slate-400">
            {resolvedTagline}
          </span>
        )}
      </span>
    </Link>
  );
}
