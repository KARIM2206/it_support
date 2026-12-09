import { z } from "zod";

export const TICKET_KINDS = ["INCIDENT", "REQUEST"] as const;
export const REQUEST_TYPES = [
  "PASSWORD_RESET",
  "ACCOUNT_UNLOCK",
  "ACCESS_REQUEST",
  "SOFTWARE_INSTALL",
  "HARDWARE_REQUEST",
  "OTHER",
] as const;
export const CATEGORIES = [
  "NETWORK",
  "HARDWARE",
  "SOFTWARE",
  "ACCOUNT",
] as const;
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export const TICKET_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "ON_HOLD",
  "RESOLVED",
  "CLOSED",
] as const;
export const CHANNELS = ["PORTAL", "PHONE", "EMAIL", "WALK_IN"] as const;
export const SLA_STATES = ["ON_TRACK", "AT_RISK", "BREACHED", "MET"] as const;

export const createTicketSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(5, "Title must be at least 5 characters.")
      .max(140, "Title must be 140 characters or fewer."),
    description: z
      .string()
      .trim()
      .min(10, "Please describe the issue or request (at least 10 characters).")
      .max(5000, "Description must be 5,000 characters or fewer."),
    kind: z.enum(TICKET_KINDS),
    requestType: z
      .union([z.enum(REQUEST_TYPES), z.literal("")])
      .optional()
      .transform((v) => (v ? v : undefined)),
    category: z.enum(CATEGORIES),
    priority: z.enum(PRIORITIES),
    assetId: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : undefined)),
    requesterId: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : undefined)),
    channel: z.enum(CHANNELS).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.kind === "REQUEST" && !val.requestType) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["requestType"],
        message: "Select a service request type.",
      });
    }
  });

export const ticketFilterSchema = z.object({
  status: z.enum(TICKET_STATUSES).optional().catch(undefined),
  kind: z.enum(TICKET_KINDS).optional().catch(undefined),
  requestType: z.enum(REQUEST_TYPES).optional().catch(undefined),
  category: z.enum(CATEGORIES).optional().catch(undefined),
  priority: z.enum(PRIORITIES).optional().catch(undefined),
  sla: z.enum(SLA_STATES).optional().catch(undefined),
  channel: z.enum(CHANNELS).optional().catch(undefined),
  assignee: z.string().trim().optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});

export type TicketFilters = z.infer<typeof ticketFilterSchema>;

export const addCommentSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  body: z
    .string()
    .trim()
    .min(1, "Comment cannot be empty.")
    .max(4000, "Comment must be 4,000 characters or fewer."),
  isInternal: z.boolean().default(false),
});

export const changeStatusSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  to: z.enum(TICKET_STATUSES),
  resolutionNote: z
    .string()
    .trim()
    .max(4000, "Resolution note must be 4,000 characters or fewer.")
    .optional(),
});

export const changePrioritySchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  priority: z.enum(PRIORITIES),
});

export const assignTicketSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  technicianId: z
    .string()
    .trim()
    .nullable()
    .transform((v) => (v ? v : null)),
});

export const linkAssetSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  assetId: z
    .string()
    .trim()
    .nullable()
    .transform((v) => (v ? v : null)),
});
