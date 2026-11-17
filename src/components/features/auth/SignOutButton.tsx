"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function signOut() {
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError("Chưa thể đăng xuất. Vui lòng thử lại.");
        return;
      }
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Không thể kết nối. Vui lòng thử lại.");
    } finally {
      setPending(false);
    }
  }
  return <div className="text-right"><button onClick={signOut} disabled={pending} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium hover:text-violet-700 disabled:opacity-60">{pending ? "Đang đăng xuất…" : "Đăng xuất"}</button>{error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}</div>;
}
