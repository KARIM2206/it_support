export const RATE_LIMIT_MAX_ATTEMPTS = 5;
export const RATE_LIMIT_WINDOW_MS = 15 * 60_000;

export function buildRateLimitKey(email: string, ip: string): string {
  return `${email.trim().toLowerCase()}|${ip.trim() || "unknown"}`;
}

export function isRateLimited(
  attemptDates: readonly Date[],
  now: Date = new Date(),
  maxAttempts: number = RATE_LIMIT_MAX_ATTEMPTS,
  windowMs: number = RATE_LIMIT_WINDOW_MS
): boolean {
  const cutoff = now.getTime() - windowMs;
  let recentCount = 0;
  for (const d of attemptDates) {
    if (d.getTime() >= cutoff) {
      recentCount++;
      if (recentCount >= maxAttempts) return true;
    }
  }
  return false;
}
