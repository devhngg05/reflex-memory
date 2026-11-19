"use client";

import { useLanguage } from "@/lib/i18n";

import { useEffect, useId, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Camera, Loader2, Upload } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ApiClientError, toErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import type { UploadAssetType, UploadResponse } from "@/types/student";

const ACCEPTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const MAX_RAW_FILE_BYTES = 20 * 1024 * 1024;
const MAX_SERVER_FILE_BYTES = 5 * 1024 * 1024;

const TARGET_DIMENSIONS: Record<
  UploadAssetType,
  { maxWidth: number; maxHeight: number; quality: number }
> = {
  avatar: { maxWidth: 512, maxHeight: 512, quality: 0.86 },
  cover: { maxWidth: 1600, maxHeight: 900, quality: 0.86 },
  logo: { maxWidth: 512, maxHeight: 512, quality: 0.92 },
};

async function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Không thể đọc tệp ảnh đã chọn."));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function compressImageOnClient(file: File, type: UploadAssetType): Promise<File> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const { maxWidth, maxHeight, quality } = TARGET_DIMENSIONS[type];

    let targetWidth = img.naturalWidth || img.width;
    let targetHeight = img.naturalHeight || img.height;

    if (targetWidth <= 0 || targetHeight <= 0) {
      throw new Error("Kích thước ảnh không hợp lệ.");
    }

    const scale = Math.min(1, maxWidth / targetWidth, maxHeight / targetHeight);
    targetWidth = Math.max(1, Math.round(targetWidth * scale));
    targetHeight = Math.max(1, Math.round(targetHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const preferredMime = "image/webp";
    let blob = await canvasToBlob(canvas, preferredMime, quality);

    if (!blob || blob.type !== preferredMime) {
      const fallbackMime = file.type === "image/png" ? "image/png" : "image/jpeg";
      blob = await canvasToBlob(canvas, fallbackMime, quality);
    }

    if (!blob) {
      return file;
    }

    const ext =
      blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    return new File([blob], `${type}-${Date.now()}.${ext}`, {
      type: blob.type,
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function uploadFormData(file: File, type: UploadAssetType): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("type", type);

  let response: Response;
  try {
    response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
      cache: "no-store",
    });
  } catch {
    throw new ApiClientError(0, "NETWORK_ERROR", "Không thể kết nối máy chủ để tải ảnh lên.");
  }

  const rawText = await response.text();
  let parsed: unknown = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errObj =
      typeof parsed === "object" && parsed !== null
        ? (parsed as Record<string, unknown>)
        : null;
    const code = typeof errObj?.error === "string" ? errObj.error : "UPLOAD_FAILED";
    const message =
      typeof errObj?.message === "string"
        ? errObj.message
        : "Không thể tải ảnh lên. Vui lòng thử lại.";
    throw new ApiClientError(response.status, code, message);
  }

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    typeof (parsed as { url?: unknown }).url === "string"
  ) {
    return { url: (parsed as { url: string }).url };
  }

  throw new ApiClientError(500, "INVALID_RESPONSE", "Phản hồi tải ảnh không hợp lệ.");
}

export interface ImageUploadTriggerProps {
  uploadType: UploadAssetType;
  variant?: "camera-icon" | "cover-button" | "outline";
  label?: string;
  disabled?: boolean;
  className?: string;
  onPreviewChange?: (previewUrl: string | null) => void;
  onUploaded: (url: string) => void | Promise<void>;
  onError?: (message: string) => void;
}

export function ImageUploadTrigger({
  uploadType,
  variant = "outline",
  label,
  disabled = false,
  className,
  onPreviewChange,
  onUploaded,
  onError,
}: ImageUploadTriggerProps) {
  const { t } = useLanguage();
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewObjectUrlRef = useRef<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    return () => {
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
      }
    };
  }, []);

  const reportError = (message: string) => {
    if (onError) {
      onError(message);
    } else {
      setLocalError(message);
    }
  };

  const clearError = () => {
    setLocalError("");
    if (onError) onError("");
  };

  const openPicker = () => {
    if (disabled || uploading) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    clearError();

    if (
      !ACCEPTED_MIME_TYPES.includes(
        selectedFile.type as (typeof ACCEPTED_MIME_TYPES)[number],
      )
    ) {
      event.target.value = "";
      reportError(t("Chỉ hỗ trợ ảnh định dạng JPEG, PNG hoặc WebP."));
      return;
    }

    if (selectedFile.size > MAX_RAW_FILE_BYTES) {
      event.target.value = "";
      reportError(t("Ảnh gốc quá lớn (tối đa 20MB). Vui lòng chọn ảnh nhẹ hơn."));
      return;
    }

    if (previewObjectUrlRef.current) {
      URL.revokeObjectURL(previewObjectUrlRef.current);
    }
    const instantPreviewUrl = URL.createObjectURL(selectedFile);
    previewObjectUrlRef.current = instantPreviewUrl;
    onPreviewChange?.(instantPreviewUrl);

    setUploading(true);
    try {
      const compressed = await compressImageOnClient(selectedFile, uploadType);
      if (compressed.size > MAX_SERVER_FILE_BYTES) {
        throw new Error(t("Ảnh sau khi nén vẫn vượt quá 5MB. Vui lòng chọn ảnh khác."));
      }

      const { url } = await uploadFormData(compressed, uploadType);
      await onUploaded(url);

      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
        previewObjectUrlRef.current = null;
      }
      onPreviewChange?.(null);
    } catch (err) {
      if (previewObjectUrlRef.current) {
        URL.revokeObjectURL(previewObjectUrlRef.current);
        previewObjectUrlRef.current = null;
      }
      onPreviewChange?.(null);
      reportError(toErrorMessage(err, t("Không thể tải ảnh lên. Vui lòng thử lại.")));
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const resolvedLabel =
    label ??
    (uploadType === "cover"
      ? t("Chỉnh sửa ảnh bìa")
      : uploadType === "avatar"
        ? t("Đổi ảnh đại diện")
        : t("Tải logo lên"));

  return (
    <div className={cn("inline-flex flex-col items-start", className)}>
      <input
        ref={fileInputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled || uploading}
        onChange={(event) => void handleFileChange(event)}
        className="sr-only"
      />

      {variant === "camera-icon" ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled || uploading}
          aria-label={uploading ? t("Đang tải ảnh lên…") : resolvedLabel}
          title={resolvedLabel}
          className="inline-flex size-9 items-center justify-center rounded-full border-2 border-white bg-slate-900/85 text-white shadow-md transition hover:bg-primary disabled:cursor-wait disabled:opacity-75 sm:size-10"
        >
          {uploading ? (
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <Camera size={17} aria-hidden="true" />
          )}
        </button>
      ) : variant === "cover-button" ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled || uploading}
          aria-busy={uploading || undefined}
          className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-white/40 bg-white/90 dark:bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-sm backdrop-blur-md transition hover:bg-white dark:hover:bg-slate-900 disabled:cursor-wait disabled:opacity-75 sm:text-sm"
        >
          {uploading ? (
            <>
              <Loader2 size={15} className="animate-spin text-primary" aria-hidden="true" />
              <span>{t("Đang tải ảnh bìa…")}</span>
            </>
          ) : (
            <>
              <Camera size={16} className="text-slate-700 dark:text-slate-300" aria-hidden="true" />
              <span>{resolvedLabel}</span>
            </>
          )}
        </button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={uploading}
          disabled={disabled}
          leftIcon={<Upload size={15} />}
          onClick={openPicker}
        >
          {uploading ? t("Đang tải lên…") : resolvedLabel}
        </Button>
      )}

      {!onError && localError && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {t(localError)}
        </p>
      )}
    </div>
  );
}
