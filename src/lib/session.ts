import { io } from "next/cache";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import {
  can,
  type PermissionAction,
  type PermissionResource,
  type UserRole,
} from "@/domain/permissions";
import { AppError } from "./errors";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export async function getOptionalUser(): Promise<SessionUser | null> {
  await io();
  const session = await auth();
  if (!session?.user?.id || !session.user.email) {
    return null;
  }
  return {
    id: session.user.id,
    name: session.user.name ?? session.user.email,
    email: session.user.email,
    role: session.user.role,
  };
}

export async function requireUser(): Promise<SessionUser> {
  const user = await getOptionalUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(
  ...allowed: UserRole[]
): Promise<SessionUser> {
  const user = await requireUser();
  if (!allowed.includes(user.role)) {
    redirect(user.role === "USER" ? "/tickets" : "/dashboard");
  }
  return user;
}

export async function requireActionUser(): Promise<SessionUser> {
  const user = await getOptionalUser();
  if (!user) {
    throw new AppError("Authentication required.", 401);
  }
  return user;
}

export async function requireActionPermission(
  action: PermissionAction,
  resource?: PermissionResource
): Promise<SessionUser> {
  const user = await requireActionUser();
  if (!can(user, action, resource)) {
    throw new AppError(
      "You do not have permission to perform this action.",
      403
    );
  }
  return user;
}
