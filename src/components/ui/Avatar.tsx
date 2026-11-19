"use client";

import { useLanguage } from "@/lib/i18n";

import { forwardRef, useState } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type AvatarSize = "sm" | "md" | "lg" | "xl";
export type AvatarStatus = "online" | "offline" | "warning" | "busy";

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  image?: string | null;
  name?: string | null;
  alt?: string;
  size?: AvatarSize;
  badge?: ReactNode;
  level?: number;
  status?: AvatarStatus;
}

const containerSizeClasses: Record<AvatarSize, string> = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
  xl: "size-16 text-xl",
};

const pixelSizes: Record<AvatarSize, string> = {
  sm: "32px",
  md: "40px",
  lg: "48px",
  xl: "64px",
};

const statusDotSizeClasses: Record<AvatarSize, string> = {
  sm: "size-2.5 border-[1.5px]",
  md: "size-3 border-2",
  lg: "size-3.5 border-2",
  xl: "size-4 border-2",
};

const statusColorClasses: Record<AvatarStatus, string> = {
  online: "bg-emerald-500",
  offline: "bg-slate-400",
  warning: "bg-amber-500",
  busy: "bg-red-500",
};

const statusLabels: Record<AvatarStatus, string> = {
  online: "Đang hoạt động",
  offline: "Ngoại tuyến",
  warning: "Tạm vắng",
  busy: "Bận",
};

export function getInitials(name?: string | null): string {
  const cleaned = name?.trim() ?? "";
  if (!cleaned) return "?";

  const words = cleaned.split(/\s+/).filter(Boolean);
  const firstChar = Array.from(words[0] ?? "")[0] ?? "?";

  if (words.length === 1) {
    return firstChar.toUpperCase();
  }

  const lastWord = words[words.length - 1] ?? "";
  const lastChar = Array.from(lastWord)[0] ?? "";
  return `${firstChar}${lastChar}`.toUpperCase();
}

export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(function Avatar(
  {
    image,
    name,
    alt,
    size = "md",
    badge,
    level,
    status,
    className,
    ...props
  },
  ref,
) {
  const { t } = useLanguage();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmedImage = image?.trim() ?? "";
  const showImage = trimmedImage.length > 0 && failedSrc !== trimmedImage;
  const initials = getInitials(name);
  const accessibleAlt = alt ?? (name?.trim() ? t("Ảnh đại diện của {0}", name.trim()) : t("Ảnh đại diện"));

  return (
    <div
      ref={ref}
      className={cn("relative inline-flex shrink-0 select-none", className)}
      {...props}
    >
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-full border border-slate-200/80 dark:border-slate-800/80 bg-primary-tint font-bold tracking-tight text-primary-hover",
          containerSizeClasses[size],
        )}
      >
        {showImage ? (
          <Image
            src={trimmedImage}
            alt={accessibleAlt}
            fill
            unoptimized
            sizes={pixelSizes[size]}
            className="object-cover"
            onError={() => setFailedSrc(trimmedImage)}
          />
        ) : (
          <span role="img" aria-label={accessibleAlt} className="leading-none">
            {initials}
          </span>
        )}
      </div>

      {badge ? (
        <span className="absolute -bottom-1 -right-1 z-10 inline-flex items-center justify-center">
          {badge}
        </span>
      ) : typeof level === "number" ? (
        <span
          aria-label={t("Cấp độ {0}", level)}
          className="absolute -bottom-1 -right-1 z-10 inline-flex items-center justify-center rounded-full border-2 border-surface bg-primary px-1.5 py-0.5 text-[10px] font-bold leading-none text-primary-foreground shadow-2xs"
        >
          Lv.{level}
        </span>
      ) : status ? (
        <span
          role="status"
          aria-label={t(statusLabels[status])}
          className={cn(
            "absolute bottom-0 right-0 z-10 rounded-full border-surface",
            statusDotSizeClasses[size],
            statusColorClasses[status],
          )}
        />
      ) : null}
    </div>
  );
});
