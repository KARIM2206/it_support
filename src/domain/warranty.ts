export type WarrantyState = "NONE" | "OK" | "EXPIRING" | "EXPIRED";

const THIRTY_DAYS_MS = 30 * 86_400_000;

export function getWarrantyState(
  warrantyEnd: Date | null | undefined,
  now: Date = new Date()
): WarrantyState {
  if (!warrantyEnd) return "NONE";
  const diff = warrantyEnd.getTime() - now.getTime();
  if (diff < 0) return "EXPIRED";
  if (diff <= THIRTY_DAYS_MS) return "EXPIRING";
  return "OK";
}

export function decideAssetRemoval(
  linkedTicketCount: number
): "RETIRE" | "DELETE" {
  return linkedTicketCount > 0 ? "RETIRE" : "DELETE";
}
