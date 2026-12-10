import { z } from "zod";
import { PRIORITIES } from "./ticket";

export const slaPolicySchema = z
  .object({
    priority: z.enum(PRIORITIES),
    respondMinutes: z.coerce
      .number()
      .int("Must be a whole number of minutes.")
      .min(5, "Respond target must be at least 5 minutes.")
      .max(43200, "Respond target cannot exceed 30 days."),
    resolveMinutes: z.coerce
      .number()
      .int("Must be a whole number of minutes.")
      .min(10, "Resolve target must be at least 10 minutes.")
      .max(43200, "Resolve target cannot exceed 30 days."),
  })
  .refine((v) => v.respondMinutes <= v.resolveMinutes, {
    path: ["respondMinutes"],
    message: "First-response target cannot exceed total resolution target.",
  });

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid work email."),
  password: z
    .string()
    .min(8, "Initial password must be at least 8 characters.")
    .max(72),
  role: z.enum(["USER", "TECHNICIAN", "ADMIN"]),
  departmentId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null)),
  jobTitle: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v ? v : null)),
});

export const auditFilterSchema = z.object({
  userId: z.string().trim().optional().catch(undefined),
  action: z.string().trim().max(80).optional().catch(undefined),
  entity: z.string().trim().max(60).optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

export const userDirectoryFilterSchema = z.object({
  role: z.enum(["USER", "TECHNICIAN", "ADMIN"]).optional().catch(undefined),
  status: z.enum(["ACTIVE", "LOCKED", "DISABLED"]).optional().catch(undefined),
  departmentId: z.string().trim().optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
});
