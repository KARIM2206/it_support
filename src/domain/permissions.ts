export type UserRole = "USER" | "TECHNICIAN" | "ADMIN";

export interface PermissionActor {
  id: string;
  role: UserRole;
}

export interface PermissionResource {
  requesterId?: string | null;
  assignedToId?: string | null;
  targetUserId?: string | null;
  targetRole?: UserRole | null;
}

export type PermissionAction =
  | "ticket.view"
  | "ticket.create"
  | "ticket.createOnBehalf"
  | "ticket.comment"
  | "ticket.commentInternal"
  | "ticket.viewInternal"
  | "ticket.assignSelf"
  | "ticket.assignAny"
  | "ticket.changeStatus"
  | "ticket.changePriority"
  | "ticket.linkAsset"
  | "ticket.linkKb"
  | "case.manage"
  | "asset.view"
  | "asset.viewInventory"
  | "asset.manage"
  | "asset.setMaintenance"
  | "kb.read"
  | "kb.write"
  | "kb.delete"
  | "user.viewDirectory"
  | "user.manage"
  | "user.resetOrUnlock"
  | "dashboard.view"
  | "dashboard.viewGlobalAudit"
  | "admin.sla"
  | "admin.audit"
  | "admin.departments";

export function can(
  actor: PermissionActor,
  action: PermissionAction,
  resource?: PermissionResource
): boolean {
  const isStaff = actor.role === "TECHNICIAN" || actor.role === "ADMIN";
  const isAdmin = actor.role === "ADMIN";

  switch (action) {
    case "ticket.create":
    case "kb.read":
      return true;

    case "ticket.view":
    case "ticket.comment":
      if (isStaff) return true;
      return Boolean(
        resource?.requesterId && resource.requesterId === actor.id
      );

    case "ticket.createOnBehalf":
    case "ticket.commentInternal":
    case "ticket.viewInternal":
    case "ticket.assignSelf":
    case "ticket.changeStatus":
    case "ticket.changePriority":
    case "ticket.linkAsset":
    case "ticket.linkKb":
    case "case.manage":
    case "asset.viewInventory":
    case "asset.setMaintenance":
    case "kb.write":
    case "user.viewDirectory":
    case "dashboard.view":
      return isStaff;

    case "asset.view":
      if (isStaff) return true;
      return Boolean(
        resource?.assignedToId && resource.assignedToId === actor.id
      );

    case "user.resetOrUnlock":
      if (!resource?.targetUserId || resource.targetUserId === actor.id) {
        return false;
      }
      if (isAdmin) return true;
      if (actor.role === "TECHNICIAN") {
        return resource.targetRole === "USER";
      }
      return false;

    case "ticket.assignAny":
    case "asset.manage":
    case "kb.delete":
    case "user.manage":
    case "dashboard.viewGlobalAudit":
    case "admin.sla":
    case "admin.audit":
    case "admin.departments":
      return isAdmin;
  }
}
