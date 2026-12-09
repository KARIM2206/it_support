import { z } from "zod";

export const ISSUE_TYPES = [
  "IP_CONFIGURATION",
  "DNS",
  "DHCP",
  "DEFAULT_GATEWAY",
  "NETWORK_CONNECTIVITY",
  "WINDOWS_PERFORMANCE",
  "PRINTER",
  "ACCOUNT_ACCESS",
  "OTHER",
] as const;

export const SHELLS = ["CMD", "POWERSHELL", "NONE"] as const;
export const STEP_RESULTS = ["PASS", "FAIL", "INFO"] as const;

export const startCaseSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  issueType: z.enum(ISSUE_TYPES),
  reportedIssue: z
    .string()
    .trim()
    .min(5, "Reported issue summary must be at least 5 characters.")
    .max(500),
  symptoms: z
    .string()
    .trim()
    .min(5, "Describe observed symptoms (at least 5 characters).")
    .max(3000),
});

export const updateCaseSchema = z.object({
  caseId: z.string().trim().min(1),
  issueType: z.enum(ISSUE_TYPES),
  reportedIssue: z.string().trim().min(5).max(500),
  symptoms: z.string().trim().min(5).max(3000),
  rootCause: z
    .string()
    .trim()
    .max(3000)
    .optional()
    .transform((v) => (v ? v : null)),
  solution: z
    .string()
    .trim()
    .max(5000)
    .optional()
    .transform((v) => (v ? v : null)),
  resolutionNotes: z
    .string()
    .trim()
    .max(3000)
    .optional()
    .transform((v) => (v ? v : null)),
  markSolved: z.boolean().optional(),
});

export const diagnosticStepSchema = z.object({
  caseId: z.string().trim().min(1),
  action: z
    .string()
    .trim()
    .min(3, "Describe the diagnostic step performed.")
    .max(500),
  shell: z.enum(SHELLS).default("CMD"),
  command: z
    .string()
    .trim()
    .max(500, "Command must be 500 characters or fewer.")
    .optional()
    .transform((v) => (v ? v : null)),
  output: z
    .string()
    .max(20000, "Command output is capped at 20,000 characters.")
    .optional()
    .transform((v) => (v && v.trim() ? v : null)),
  result: z.enum(STEP_RESULTS).default("INFO"),
  finding: z
    .string()
    .trim()
    .min(3, "Record your diagnostic finding from this step.")
    .max(2000),
});

export const caseFilterSchema = z.object({
  issueType: z.enum(ISSUE_TYPES).optional().catch(undefined),
  technicianId: z.string().trim().optional().catch(undefined),
  state: z.enum(["open", "solved"]).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
});
