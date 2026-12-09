import { db } from "./db";
import {
  RATE_LIMIT_MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
  buildRateLimitKey,
  isRateLimited,
} from "@/domain/rate-limit";

export {
  RATE_LIMIT_MAX_ATTEMPTS,
  RATE_LIMIT_WINDOW_MS,
  buildRateLimitKey,
  isRateLimited,
};

export async function checkLoginRateLimit(
  key: string,
  now: Date = new Date()
): Promise<boolean> {
  const since = new Date(now.getTime() - RATE_LIMIT_WINDOW_MS);
  const recentFailures = await db.loginAttempt.findMany({
    where: {
      key,
      success: false,
      createdAt: { gte: since },
    },
    select: { createdAt: true },
    take: RATE_LIMIT_MAX_ATTEMPTS,
  });

  return isRateLimited(
    recentFailures.map((r) => r.createdAt),
    now
  );
}

export async function recordLoginAttempt(
  key: string,
  success: boolean
): Promise<void> {
  await db.loginAttempt.create({
    data: { key, success },
  });
}
