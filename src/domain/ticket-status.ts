export type TicketStatusValue =
  | "OPEN"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "RESOLVED"
  | "CLOSED";

const TRANSITIONS: Record<TicketStatusValue, readonly TicketStatusValue[]> = {
  OPEN: ["IN_PROGRESS"],
  IN_PROGRESS: ["ON_HOLD", "RESOLVED"],
  ON_HOLD: ["IN_PROGRESS"],
  RESOLVED: ["CLOSED", "IN_PROGRESS"],
  CLOSED: [],
};

export function nextStatuses(
  from: TicketStatusValue
): readonly TicketStatusValue[] {
  return TRANSITIONS[from];
}

export function canTransition(
  from: TicketStatusValue,
  to: TicketStatusValue
): boolean {
  return TRANSITIONS[from].includes(to);
}

export type ValidationResult =
  | { ok: true }
  | { ok: false; reason: string };

export function validateTransition(
  from: TicketStatusValue,
  to: TicketStatusValue,
  resolutionNote?: string | null
): ValidationResult {
  if (from === to) {
    return { ok: false, reason: "Ticket is already in that status." };
  }

  if (!canTransition(from, to)) {
    return {
      ok: false,
      reason: `Invalid status transition from ${from} to ${to}.`,
    };
  }

  if (to === "RESOLVED") {
    const trimmed = resolutionNote?.trim() ?? "";
    if (!trimmed) {
      return {
        ok: false,
        reason: "A resolution note is required when resolving a ticket.",
      };
    }
  }

  return { ok: true };
}
