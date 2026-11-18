"use client";

interface AlertProps {
  tone: "error" | "success" | "info";
  message: string;
  onDismiss?: () => void;
}

const tones: Record<AlertProps["tone"], string> = {
  error: "border-red-200 bg-red-50 text-red-700",
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  info: "border-sky-200 bg-sky-50 text-sky-700",
};

export function Alert({ tone, message, onDismiss }: AlertProps) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${tones[tone]}`}>
      <span>{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Đóng thông báo" className="shrink-0 font-semibold opacity-60 hover:opacity-100">
          ×
        </button>
      )}
    </div>
  );
}
