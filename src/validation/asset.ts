import { z } from "zod";
import { isValidIPv4, normalizeMac } from "@/domain/network";

export const ASSET_TYPES = [
  "LAPTOP",
  "DESKTOP",
  "PRINTER",
  "SWITCH",
  "ROUTER",
  "AP",
  "PHONE",
  "OTHER",
] as const;

export const ASSET_STATUSES = [
  "ACTIVE",
  "UNDER_MAINTENANCE",
  "RETIRED",
] as const;

export const COMPUTE_ASSET_TYPES = new Set<string>(["LAPTOP", "DESKTOP"]);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

const optionalPositiveInt = (max: number) =>
  z
    .union([z.string(), z.number(), z.null()])
    .optional()
    .transform((v) => {
      if (v === "" || v === null || v === undefined) return null;
      const n = Number(v);
      return Number.isInteger(n) ? n : Number.NaN;
    })
    .refine((n) => n === null || (n > 0 && n <= max), {
      message: `Enter a whole number between 1 and ${max}.`,
    });

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .transform((v) => {
    if (!v) return null;
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? ("INVALID" as const) : d;
  })
  .refine((v) => v !== "INVALID", { message: "Enter a valid date." });

export const assetFormSchema = z
  .object({
    assetTag: z
      .string()
      .transform((s) => s.trim().toUpperCase())
      .pipe(
        z
          .string()
          .regex(
            /^[A-Z]{2,4}-[A-Z]{2,5}-\d{4}$/,
            "Use format like IT-LAP-0009 or IT-PRN-0004."
          )
      ),
    name: z
      .string()
      .trim()
      .min(2, "Asset hostname/name must be at least 2 characters.")
      .max(120),
    type: z.enum(ASSET_TYPES),
    manufacturer: optionalText(100),
    model: optionalText(100),
    serial: z
      .string()
      .trim()
      .min(3, "Serial number must be at least 3 characters.")
      .max(100),
    osName: optionalText(100),
    osVersion: optionalText(100),
    cpu: optionalText(120),
    ramGb: optionalPositiveInt(4096),
    storageGb: optionalPositiveInt(65536),
    ipAddress: z
      .string()
      .trim()
      .optional()
      .transform((v) => (v ? v : null))
      .refine((v) => v === null || isValidIPv4(v), {
        message: "Enter a valid IPv4 address (e.g. 10.10.20.105).",
      }),
    macAddress: z
      .string()
      .trim()
      .optional()
      .transform((v) => {
        if (!v) return null;
        return normalizeMac(v) ?? ("INVALID" as const);
      })
      .refine((v) => v !== "INVALID", {
        message: "Enter a valid MAC address (e.g. 00:1A:2B:3C:4D:5E).",
      }),
    assignedToId: optionalText(64),
    departmentId: optionalText(64),
    location: optionalText(160),
    purchaseDate: optionalDateString,
    warrantyEnd: optionalDateString,
    status: z.enum(ASSET_STATUSES).default("ACTIVE"),
  })
  .superRefine((val, ctx) => {
    if (
      val.purchaseDate instanceof Date &&
      val.warrantyEnd instanceof Date &&
      val.warrantyEnd.getTime() < val.purchaseDate.getTime()
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["warrantyEnd"],
        message: "Warranty expiration cannot be earlier than purchase date.",
      });
    }
  });

export const assetFilterSchema = z.object({
  type: z.enum(ASSET_TYPES).optional().catch(undefined),
  status: z.enum(ASSET_STATUSES).optional().catch(undefined),
  departmentId: z.string().trim().optional().catch(undefined),
  warranty: z.enum(["expiring", "expired"]).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
  page: z.coerce.number().int().min(1).default(1).catch(1),
});
