import { can, type PermissionActor } from "./permissions";

export interface RawCommentItem {
  id: string;
  authorName: string;
  authorRole: "USER" | "TECHNICIAN" | "ADMIN";
  body: string;
  isInternal: boolean;
  createdAt: Date;
}

export interface RawAuditEventItem {
  id: string;
  actorName: string;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

export type TimelineEntry =
  | {
      kind: "comment";
      id: string;
      authorName: string;
      authorRole: "USER" | "TECHNICIAN" | "ADMIN";
      body: string;
      isInternal: boolean;
      createdAt: Date;
    }
  | {
      kind: "event";
      id: string;
      actorName: string;
      action: string;
      summary: string;
      isInternal: boolean;
      createdAt: Date;
    };

const INTERNAL_AUDIT_ACTIONS = new Set([
  "CASE_STARTED",
  "CASE_UPDATED",
  "CASE_SOLVED",
  "STEP_ADDED",
  "STEP_DELETED",
  "COMMENT_INTERNAL_ADDED",
]);

function summarizeAuditAction(
  action: string,
  meta: Record<string, unknown>
): string | null {
  switch (action) {
    case "TICKET_CREATED":
      return `Opened ticket via ${String(meta.channel ?? "PORTAL")}`;
    case "TICKET_ASSIGNED":
      return meta.technicianName
        ? `Assigned to ${String(meta.technicianName)}`
        : "Unassigned technician";
    case "STATUS_CHANGED":
      return `Changed status from ${String(meta.from ?? "?")} to ${String(meta.to ?? "?")}`;
    case "PRIORITY_CHANGED":
      return `Changed priority from ${String(meta.from ?? "?")} to ${String(meta.to ?? "?")}`;
    case "ASSET_LINKED":
      return meta.assetTag
        ? `Linked asset ${String(meta.assetTag)}`
        : "Unlinked asset";
    case "KB_LINKED":
      return `Linked KB article "${String(meta.title ?? "")}"`;
    case "KB_UNLINKED":
      return "Unlinked KB article";
    case "CASE_STARTED":
      return `Started troubleshooting case (${String(meta.issueType ?? "diagnostics")})`;
    case "STEP_ADDED":
      return `Recorded diagnostic step #${String(meta.order ?? "")}${meta.command ? `: ${String(meta.command)}` : ""}`;
    case "CASE_SOLVED":
      return "Marked troubleshooting case solved with root cause & solution";
    default:
      return null;
  }
}

export function buildTicketTimeline(
  actor: PermissionActor,
  comments: readonly RawCommentItem[],
  audits: readonly RawAuditEventItem[]
): TimelineEntry[] {
  const allowInternal = can(actor, "ticket.viewInternal");
  const entries: TimelineEntry[] = [];

  for (const c of comments) {
    if (c.isInternal && !allowInternal) continue;
    entries.push({
      kind: "comment",
      id: `comment-${c.id}`,
      authorName: c.authorName,
      authorRole: c.authorRole,
      body: c.body,
      isInternal: c.isInternal,
      createdAt: c.createdAt,
    });
  }

  for (const a of audits) {
    const isInternal = INTERNAL_AUDIT_ACTIONS.has(a.action);
    if (isInternal && !allowInternal) continue;
    const summary = summarizeAuditAction(a.action, a.metadata);
    if (!summary) continue;
    entries.push({
      kind: "event",
      id: `audit-${a.id}`,
      actorName: a.actorName,
      action: a.action,
      summary,
      isInternal,
      createdAt: a.createdAt,
    });
  }

  return entries.sort(
    (x, y) => x.createdAt.getTime() - y.createdAt.getTime()
  );
}

export function shouldSetFirstResponse(params: {
  actorRole: "USER" | "TECHNICIAN" | "ADMIN";
  isInternalComment: boolean;
  existingFirstResponseAt: Date | null;
}): boolean {
  if (params.existingFirstResponseAt) return false;
  if (params.actorRole === "USER") return false;
  if (params.isInternalComment) return false;
  return true;
}
