import bcrypt from "bcryptjs";
import type { PrismaClient } from "../../src/generated/prisma/client";
import type { DepartmentName } from "./departments";

export const DEMO_PASSWORD = "Demo@12345";

export type SeedUserKey =
  | "admin"
  | "tech1"
  | "tech2"
  | "user1"
  | "user2"
  | "user3"
  | "user4"
  | "user5";

export interface SeededUser {
  id: string;
  email: string;
  name: string;
  role: "USER" | "TECHNICIAN" | "ADMIN";
}

export async function seedUsers(
  db: PrismaClient,
  departments: Record<DepartmentName, string>,
  now: Date
): Promise<Record<SeedUserKey, SeededUser>> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const specs: Array<{
    key: SeedUserKey;
    name: string;
    email: string;
    role: "USER" | "TECHNICIAN" | "ADMIN";
    dept: DepartmentName;
    jobTitle: string;
    status?: "ACTIVE" | "LOCKED" | "DISABLED";
    failedLoginCount?: number;
    lockedAt?: Date;
  }> = [
    {
      key: "admin",
      name: "Karim Hassan",
      email: "admin@example.com",
      role: "ADMIN",
      dept: "IT",
      jobTitle: "IT Service Desk Manager",
    },
    {
      key: "tech1",
      name: "Omar Tarek",
      email: "tech1@example.com",
      role: "TECHNICIAN",
      dept: "IT",
      jobTitle: "IT Help Desk Specialist (L1)",
    },
    {
      key: "tech2",
      name: "Sara Mahmoud",
      email: "tech2@example.com",
      role: "TECHNICIAN",
      dept: "IT",
      jobTitle: "Desktop & Network Support Technician",
    },
    {
      key: "user1",
      name: "Nadia Adel",
      email: "user1@example.com",
      role: "USER",
      dept: "Finance",
      jobTitle: "Senior Accountant",
    },
    {
      key: "user2",
      name: "Mona Ibrahim",
      email: "user2@example.com",
      role: "USER",
      dept: "HR",
      jobTitle: "HR Operations Coordinator",
    },
    {
      key: "user3",
      name: "Youssef Samir",
      email: "user3@example.com",
      role: "USER",
      dept: "Sales",
      jobTitle: "Account Executive",
    },
    {
      key: "user4",
      name: "Tarek Nabil",
      email: "user4@example.com",
      role: "USER",
      dept: "Operations",
      jobTitle: "Operations Analyst",
      status: "LOCKED",
      failedLoginCount: 5,
      lockedAt: new Date(now.getTime() - 35 * 60_000),
    },
    {
      key: "user5",
      name: "Hany Mostafa",
      email: "user5@example.com",
      role: "USER",
      dept: "Sales",
      jobTitle: "Sales Associate",
      status: "DISABLED",
    },
  ];

  const out = {} as Record<SeedUserKey, SeededUser>;
  for (const s of specs) {
    const created = await db.user.create({
      data: {
        name: s.name,
        email: s.email,
        passwordHash,
        role: s.role,
        departmentId: departments[s.dept],
        jobTitle: s.jobTitle,
        status: s.status ?? "ACTIVE",
        failedLoginCount: s.failedLoginCount ?? 0,
        lockedAt: s.lockedAt ?? null,
      },
    });
    out[s.key] = {
      id: created.id,
      email: created.email,
      name: created.name,
      role: created.role,
    };
  }
  return out;
}
