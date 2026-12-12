import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTicketNumber(
  kind: "INCIDENT" | "REQUEST",
  id: number
): string {
  const prefix = kind === "INCIDENT" ? "INC" : "REQ";
  return `${prefix}-${String(id).padStart(6, "0")}`;
}

export function parseTicketSearchId(query: string): number | null {
  const trimmed = query.trim();
  const match = /^(?:(?:INC|REQ)-0*)?(\d+)$/i.exec(trimmed);
  if (!match?.[1]) return null;
  const num = Number(match[1]);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

const cairoFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const cairoDateOnlyFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function formatCairoDateTime(
  date: Date | string | null | undefined
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return cairoFormatter.format(d);
}

export function formatCairoDate(
  date: Date | string | null | undefined
): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return cairoDateOnlyFormatter.format(d);
}

export function formatRelativeTime(
  target: Date | string,
  now: Date = new Date()
): string {
  const targetMs = (
    typeof target === "string" ? new Date(target) : target
  ).getTime();
  const diffMin = Math.round((targetMs - now.getTime()) / 60_000);
  const absMin = Math.abs(diffMin);

  if (absMin < 1) return "just now";
  if (absMin < 60) {
    return diffMin > 0 ? `in ${absMin}m` : `${absMin}m ago`;
  }
  const hours = Math.floor(absMin / 60);
  const mins = absMin % 60;
  if (hours < 24) {
    const label = mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
    return diffMin > 0 ? `in ${label}` : `${label} ago`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  const label = remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
  return diffMin > 0 ? `in ${label}` : `${label} ago`;
}

export function formatIssueTypeLabel(issueType: string): string {
  return issueType.replace(/_/g, " ");
}
