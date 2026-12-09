export type SlaPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export type SlaTicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "RESOLVED"
  | "CLOSED";

export type SlaState = "ON_TRACK" | "AT_RISK" | "BREACHED" | "MET";

export interface SlaPolicyConfig {
  priority: SlaPriority;
  respondMinutes: number;
  resolveMinutes: number;
}

export const DEFAULT_SLA_POLICIES: Record<SlaPriority, SlaPolicyConfig> = {
  CRITICAL: { priority: "CRITICAL", respondMinutes: 60, resolveMinutes: 240 },
  HIGH: { priority: "HIGH", respondMinutes: 240, resolveMinutes: 480 },
  MEDIUM: { priority: "MEDIUM", respondMinutes: 480, resolveMinutes: 1440 },
  LOW: { priority: "LOW", respondMinutes: 1440, resolveMinutes: 4320 },
};

const MINUTE_MS = 60_000;
const AT_RISK_RATIO = 0.25;

export function computeDeadlines(
  createdAt: Date,
  policy: Pick<SlaPolicyConfig, "respondMinutes" | "resolveMinutes">
): { respondBy: Date; dueAt: Date } {
  const baseMs = createdAt.getTime();
  return {
    respondBy: new Date(baseMs + policy.respondMinutes * MINUTE_MS),
    dueAt: new Date(baseMs + policy.resolveMinutes * MINUTE_MS),
  };
}

export interface SlaTicketSnapshot {
  createdAt: Date;
  dueAt: Date;
  status: SlaTicketStatus;
  resolvedAt?: Date | null;
}

export function getSlaState(
  ticket: SlaTicketSnapshot,
  now: Date = new Date()
): SlaState {
  const dueMs = ticket.dueAt.getTime();

  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    const endMs = (ticket.resolvedAt ?? now).getTime();
    return endMs <= dueMs ? "MET" : "BREACHED";
  }

  const nowMs = now.getTime();
  if (nowMs > dueMs) {
    return "BREACHED";
  }

  const totalWindowMs = dueMs - ticket.createdAt.getTime();
  const remainingMs = dueMs - nowMs;

  if (totalWindowMs > 0 && remainingMs / totalWindowMs < AT_RISK_RATIO) {
    return "AT_RISK";
  }

  return "ON_TRACK";
}

export interface ResponseSlaSnapshot {
  respondBy: Date;
  firstResponseAt: Date | null;
  status: SlaTicketStatus;
  resolvedAt?: Date | null;
}

export function isResponseBreached(
  ticket: ResponseSlaSnapshot,
  now: Date = new Date()
): boolean {
  const respondByMs = ticket.respondBy.getTime();
  if (ticket.firstResponseAt) {
    return ticket.firstResponseAt.getTime() > respondByMs;
  }
  if (ticket.status === "RESOLVED" || ticket.status === "CLOSED") {
    return (ticket.resolvedAt ?? now).getTime() > respondByMs;
  }
  return now.getTime() > respondByMs;
}
