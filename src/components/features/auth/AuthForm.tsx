"use client";

import { useLanguage } from "@/lib/i18n";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authClient, signInWithGoogle } from "@/lib/auth-client";
import { getPostAuthPath } from "@/lib/auth-redirect";
import { loginSchema, registerSchema } from "@/lib/auth-validation";

const messages: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Email hoặc mật khẩu không đúng.",
  USER_ALREADY_EXISTS: "Email này đã được sử dụng. Vui lòng đăng nhập.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Email này đã được sử dụng. Vui lòng đăng nhập.",
  USER_BLOCKED: "Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.",
  TOO_MANY_REQUESTS: "Bạn đã thử quá nhiều lần. Vui lòng đợi một lát rồi thử lại.",
};

export function AuthForm({
  mode,
  next,
  blocked = false,
}: {
  mode: "login" | "register";
  next?: string;
  blocked?: boolean;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [error, setError] = useState(blocked ? messages.USER_BLOCKED : "");
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const isRegister = mode === "register";
  const [googlePending, setGooglePending] = useState(false);
  async function googleLogin() {
    setGooglePending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/providers", { cache: "no-store" });
      if (!response.ok) throw new Error();
      if (!(await response.json()).googleEnabled) {
        setError(t("Thêm GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET vào .env.local, rồi đăng ký http://localhost:3000/api/auth/callback/google trong Google Cloud Console."));
        return;
      }
      const result = await signInWithGoogle(getPostAuthPath(next, "STUDENT"));
      if (result.error) throw new Error();
    } catch {
      setError(t("Không thể hoàn tất yêu cầu. Vui lòng thử lại."));
    } finally {
      setGooglePending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || googlePending) return;
    setError("");
    const form = new FormData(event.currentTarget);
    const input = {
      email: form.get("email"),
      password: form.get("password"),
      name: form.get("name"),
    };
    const parsed = (isRegister ? registerSchema : loginSchema).safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? t("Vui lòng kiểm tra thông tin."));
      return;
    }

    setPending(true);
    try {
      const result = isRegister
        ? await authClient.signUp.email(registerSchema.parse(input))
        : await authClient.signIn.email(parsed.data);
      if (result.error) {
        setError(
          messages[result.error.code ?? ""] ??
            t("Không thể hoàn tất yêu cầu. Vui lòng thử lại."),
        );
        return;
      }
      if (!result.data) {
        setError(t("Không thể xác nhận phiên đăng nhập. Vui lòng thử lại."));
        return;
      }
      router.replace(getPostAuthPath(next, result.data.user.role));
      router.refresh();
    } catch {
      setError(t("Không thể kết nối. Vui lòng kiểm tra mạng và thử lại."));
    } finally {
      setPending(false);
    }
  }

  const alternateHref = `${isRegister ? "/login" : "/register"}${
    next ? `?next=${encodeURIComponent(next)}` : ""
  }`;

  return (
    <form
      onSubmit={(event) => void handleSubmit(event)}
      className="space-y-5"
      aria-busy={pending}
      aria-describedby={error ? "auth-error" : undefined}
    >
      <Button type="button" variant="secondary" fullWidth disabled={pending || googlePending} isLoading={googlePending} onClick={googleLogin}>
        <svg aria-hidden="true" viewBox="0 0 48 48" width="20" height="20"><path fill="#4285F4" d="M44 24.5q0-2-.4-4H24v8h11.2q-.8 4-4.3 6.3l6.6 5Q44 34 44 24.5Z"/><path fill="#34A853" d="M24 45q8.4 0 13.5-5.2l-6.6-5q-3 2-6.9 2-8.4 0-11.5-8l-6.8 5.1Q11.6 45 24 45Z"/><path fill="#FBBC05" d="M12.5 28.8q-1.7-4.8 0-9.6L5.7 14Q1 24 5.7 33.9Z"/><path fill="#EA4335" d="M24 11.2q4.6 0 8 3.2l6-6Q32.5 3 24 3 11.6 3 5.7 14l6.8 5.2q3.1-8 11.5-8Z"/></svg>
        {t("Tiếp tục với Google")}
      </Button>
      {isRegister && (
        <Input
          id="name"
          name="name"
          label={t("Tên của bạn")}
          autoComplete="name"
          placeholder={t("Nguyễn Minh Anh")}
          required
          minLength={2}
          maxLength={80}
          disabled={pending}
          leftIcon={<User size={17} />}
        />
      )}

      <Input
        id="email"
        name="email"
        type="email"
        label={t("Email")}
        autoComplete="username"
        placeholder="ban@example.com"
        required
        disabled={pending}
        leftIcon={<Mail size={17} />}
      />

      <Input
        id="password"
        name="password"
        type={showPassword ? "text" : "password"}
        label={t("Mật khẩu")}
        autoComplete={isRegister ? "new-password" : "current-password"}
        placeholder={isRegister ? t("Ít nhất 8 ký tự") : t("Nhập mật khẩu của bạn")}
        required
        minLength={isRegister ? 8 : 1}
        maxLength={128}
        disabled={pending}
        leftIcon={<Lock size={17} />}
        rightIcon={
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            disabled={pending}
            aria-label={showPassword ? t("Ẩn mật khẩu") : t("Hiện mật khẩu")}
            aria-pressed={showPassword}
            className="inline-flex size-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300"
          >
            {showPassword ? (
              <EyeOff size={17} aria-hidden="true" />
            ) : (
              <Eye size={17} aria-hidden="true" />
            )}
          </button>
        }
      />

      {error && (
        <div id="auth-error">
          <Alert
            tone="error"
            message={error}
            onDismiss={() => setError("")}
          />
        </div>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        isLoading={pending}
        disabled={googlePending}
        rightIcon={<ArrowRight size={18} />}
      >
        {pending ? t("Đang xử lý…") : isRegister ? t("Đăng ký") : t("Đăng nhập")}
      </Button>

      <p className="pt-1 text-center text-sm text-slate-500 dark:text-slate-400">
        {isRegister ? t("Đã có tài khoản?") : t("Chưa có tài khoản?")}{" "}
        <Link
          href={alternateHref}
          className="font-semibold text-primary hover:text-primary-hover"
        >
          {isRegister ? t("Đăng nhập") : t("Đăng ký")}
        </Link>
      </p>
    </form>
  );
}
