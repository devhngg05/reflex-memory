"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, ArrowRight, LoaderCircle } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { getPostAuthPath } from "@/lib/auth-redirect";
import { loginSchema, registerSchema } from "@/lib/auth-validation";

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email hoặc mật khẩu không đúng.",
  USER_ALREADY_EXISTS: "Email này đã được sử dụng. Vui lòng đăng nhập.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email này đã được sử dụng. Vui lòng đăng nhập.",
  USER_BLOCKED: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
  TOO_MANY_REQUESTS: "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.",
};

export function AuthForm({ mode, next, blocked = false }: {
  mode: "login" | "register";
  next?: string;
  blocked?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState(blocked ? messages.USER_BLOCKED : "");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isRegister = mode === "register";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const input = { email: form.get("email"), password: form.get("password"), name: form.get("name") };
    const parsed = (isRegister ? registerSchema : loginSchema).safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Vui lòng kiểm tra thông tin.");
      return;
    }

    setPending(true);
    try {
      const result = isRegister
        ? await authClient.signUp.email(registerSchema.parse(input))
        : await authClient.signIn.email(parsed.data);
      if (result.error) {
        setError(messages[result.error.code ?? ""] ?? "Không thể hoàn tất yêu cầu. Vui lòng thử lại.");
        return;
      }
      if (!result.data) {
        setError("Không thể xác nhận phiên đăng nhập. Vui lòng thử lại.");
        return;
      }
      router.replace(getPostAuthPath(next, result.data.user.role));
      router.refresh();
    } catch {
      setError("Không thể kết nối. Vui lòng kiểm tra mạng và thử lại.");
    } finally {
      setPending(false);
    }
  }

  const alternateHref = `${isRegister ? "/login" : "/register"}${next ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-5" aria-busy={pending} aria-describedby={error ? "auth-error" : undefined}>
      {isRegister && <div>
        <label htmlFor="name" className="form-label">Tên của bạn</label>
        <input id="name" name="name" autoComplete="name" placeholder="Nguyễn Minh Anh" required minLength={2} maxLength={80} disabled={pending} className="form-input" />
      </div>}
      <div>
        <label htmlFor="email" className="form-label">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" placeholder="ban@example.com" required disabled={pending} className="form-input" />
      </div>
      <div>
        <label htmlFor="password" className="form-label">Mật khẩu</label>
        <div className="relative">
          <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete={isRegister ? "new-password" : "current-password"} placeholder={isRegister ? "Ít nhất 8 ký tự" : "Nhập mật khẩu của bạn"} required minLength={isRegister ? 8 : 1} maxLength={128} disabled={pending} className="form-input pr-12" />
          <button type="button" onClick={() => setShowPassword(!showPassword)} disabled={pending} aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"} aria-pressed={showPassword} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-slate-400 hover:text-slate-700">
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>
      {error && <p id="auth-error" role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">{error}</p>}
      <button type="submit" disabled={pending} className="button-primary w-full">
        {pending ? <><LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> Đang xử lý…</> : <>{isRegister ? "Tạo tài khoản" : "Đăng nhập"}<ArrowRight size={18} aria-hidden="true" /></>}
      </button>
      <p className="pt-2 text-center text-sm text-slate-500">{isRegister ? "Đã có tài khoản?" : "Chưa có tài khoản?"} <Link href={alternateHref} className="font-semibold text-violet-600 hover:text-violet-800">{isRegister ? "Đăng nhập" : "Đăng ký ngay"}</Link></p>
    </form>
  );
}
