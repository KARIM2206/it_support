import { z } from "zod";
import { CATEGORIES } from "./ticket";
import { ISSUE_TYPES } from "./troubleshooting";

export const kbCommandRowSchema = z.object({
  shell: z.enum(["CMD", "POWERSHELL"]),
  command: z.string().trim().min(1, "Command is required.").max(500),
  purpose: z.string().trim().min(2, "Purpose is required.").max(300),
});

export const kbArticleFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(5, "Article title must be at least 5 characters.")
    .max(160),
  category: z.enum(CATEGORIES),
  issueType: z.enum(ISSUE_TYPES),
  problem: z
    .string()
    .trim()
    .min(10, "Problem description must be at least 10 characters.")
    .max(3000),
  symptoms: z
    .string()
    .trim()
    .min(10, "Symptoms must be at least 10 characters.")
    .max(3000),
  possibleCauses: z
    .string()
    .trim()
    .min(10, "Possible causes must be at least 10 characters.")
    .max(3000),
  diagnosticSteps: z
    .string()
    .trim()
    .min(10, "Diagnostic steps must be at least 10 characters.")
    .max(20000),
  commands: z.array(kbCommandRowSchema).max(30).default([]),
  solution: z
    .string()
    .trim()
    .min(10, "Step-by-step solution must be at least 10 characters.")
    .max(20000),
  tagsInput: z
    .string()
    .optional()
    .default("")
    .transform((raw) => {
      const list = raw
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length >= 2 && t.length <= 32);
      return Array.from(new Set(list)).slice(0, 10);
    }),
  sourceCaseId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v ? v : null)),
});

export const kbFilterSchema = z.object({
  category: z.enum(CATEGORIES).optional().catch(undefined),
  issueType: z.enum(ISSUE_TYPES).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
});
