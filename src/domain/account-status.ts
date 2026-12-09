export type AccountStatusValue = "ACTIVE" | "DISABLED" | "LOCKED";

export const DEFAULT_LOCKOUT_THRESHOLD = 5;

export function canLogin(status: AccountStatusValue): boolean {
  return status === "ACTIVE";
}

export function shouldLock(
  failedLoginCount: number,
  threshold: number = DEFAULT_LOCKOUT_THRESHOLD
): boolean {
  return failedLoginCount >= threshold;
}
