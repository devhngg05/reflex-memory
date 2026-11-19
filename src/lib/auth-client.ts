"use client";

import { inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { getAuth } from "@/lib/auth";

export const authClient = createAuthClient({
  baseURL: typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_APP_URL,
  plugins: [inferAdditionalFields<Awaited<ReturnType<typeof getAuth>>>()],
});

export function signInWithGoogle(callbackURL = "/learn") {
  return authClient.signIn.social({ provider: "google", callbackURL });
}

export type AuthSession = typeof authClient.$Infer.Session;
export type AuthSessionUser = AuthSession["user"];
