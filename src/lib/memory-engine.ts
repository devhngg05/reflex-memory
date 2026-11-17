import { z } from "zod";

export function scoreReflex(isCorrect: boolean, seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) throw new Error("Invalid response time");
  if (!isCorrect) return seconds < 2.5 ? { rating: "GUESSED" as const, points: -1.5 } : { rating: "WEAK" as const, points: -1 };
  if (seconds <= 8) return { rating: "MASTERED" as const, points: 2 };
  if (seconds <= 12) return { rating: "GOOD" as const, points: 1 };
  return { rating: "SLOW_REFLEX" as const, points: 0.2 };
}

export function comboMultiplier(consecutiveCorrect: number) {
  return consecutiveCorrect >= 10 ? 5 : consecutiveCorrect >= 5 ? 3 : consecutiveCorrect >= 3 ? 2 : 1;
}

export function levelFromXp(xp: number) {
  if (xp < 100) return 1;
  if (xp < 300) return 2;
  if (xp < 600) return 3;
  if (xp < 1_000) return 4;
  return 5 + Math.floor((xp - 1_000) / 500);
}

export function xpForAnswer(correct: boolean, multiplier: number) { return correct ? 10 * multiplier : 0; }

export function dayInVietnam(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function updateStreak(state: { streakCount: number; streakFreezeCount: number; lastActiveDate: string | null }, today = dayInVietnam()) {
  if (state.lastActiveDate === today) return { streakCount: state.streakCount, streakFreezeCount: state.streakFreezeCount, lastActiveDate: today };
  const gap = state.lastActiveDate ? Math.round((Date.parse(today) - Date.parse(state.lastActiveDate)) / 86_400_000) : Infinity;
  const missedDays = Math.max(0, gap - 1);
  const covered = Number.isFinite(missedDays) && missedDays <= state.streakFreezeCount;
  return {
    streakCount: covered ? state.streakCount + 1 : 1,
    streakFreezeCount: Number.isFinite(missedDays) ? Math.max(0, state.streakFreezeCount - missedDays) : state.streakFreezeCount,
    lastActiveDate: today,
  };
}

export function buildRoadmapSchedule(durationDays: 7 | 30 | 60, startDate = dayInVietnam()) {
  const offsets = durationDays === 7 ? [0, 1, 3, 6] : durationDays === 30 ? [0, 1, 3, 7, 14, 21, 29] : [0, 1, 3, 7, 14, 21, 30, 45, 59];
  return offsets.map((offset) => new Date(Date.parse(startDate) + offset * 86_400_000).toISOString().slice(0, 10));
}

export function knowledgeGroup(score: number, attempts: number, avgSeconds: number) {
  if (attempts > 0 && score >= 6 && avgSeconds <= 12) return "MASTERED" as const;
  if (score > 0) return "DEVELOPING" as const;
  return "WEAK" as const;
}

const tokenPayload = z.object({
  version: z.literal(1), sessionId: z.string().uuid(), userId: z.string().min(1), setId: z.string().min(1),
  mode: z.enum(["daily", "arena"]), startedAt: z.number().int().positive(), expiresAt: z.number().int().positive(),
});
export type QuizTokenPayload = z.infer<typeof tokenPayload>;

function tokenSecret() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("BETTER_AUTH_SECRET must have at least 32 characters");
  return secret;
}
async function hmacKey() {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(tokenSecret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
function encode(bytes: Uint8Array) { return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""); }
function decode(text: string) {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new Error("Invalid token");
  return Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));
}

export async function createQuizSessionToken(payload: QuizTokenPayload) {
  const body = encode(new TextEncoder().encode(JSON.stringify(tokenPayload.parse(payload))));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(), new TextEncoder().encode(body));
  return `${body}.${encode(new Uint8Array(signature))}`;
}

export async function verifyQuizSessionToken(token: string, now = Date.now()) {
  if (token.length > 4096) throw new Error("Invalid token");
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) throw new Error("Invalid token");
  const valid = await crypto.subtle.verify("HMAC", await hmacKey(), decode(parts[1]), new TextEncoder().encode(parts[0]));
  if (!valid) throw new Error("Invalid signature");
  const payload = tokenPayload.parse(JSON.parse(new TextDecoder().decode(decode(parts[0]))) as unknown);
  if (payload.startedAt > now || payload.expiresAt <= now || payload.expiresAt <= payload.startedAt) throw new Error("Session expired");
  return payload;
}
