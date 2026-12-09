import type { PrismaClient } from "../../src/generated/prisma/client";

export const DEPARTMENT_NAMES = [
  "IT",
  "Finance",
  "HR",
  "Sales",
  "Operations",
  "Management",
] as const;

export type DepartmentName = (typeof DEPARTMENT_NAMES)[number];

export async function seedDepartments(
  db: PrismaClient
): Promise<Record<DepartmentName, string>> {
  const map = {} as Record<DepartmentName, string>;
  for (const name of DEPARTMENT_NAMES) {
    const dept = await db.department.create({ data: { name } });
    map[name] = dept.id;
  }
  return map;
}
