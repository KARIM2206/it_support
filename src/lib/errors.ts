import { ZodError } from "zod";

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    statusCode: number = 400,
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.fieldErrors = fieldErrors;
  }
}

export type ActionResult<T = void> =
  | (T extends void ? { ok: true } : { ok: true; data: T })
  | {
      ok: false;
      error: string;
      fieldErrors?: Record<string, string[]>;
    };

export function toActionError(err: unknown): {
  ok: false;
  error: string;
  fieldErrors?: Record<string, string[]>;
} {
  if (err instanceof AppError) {
    return {
      ok: false,
      error: err.message,
      fieldErrors: err.fieldErrors,
    };
  }

  if (err instanceof ZodError) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "form";
      if (!fieldErrors[key]) fieldErrors[key] = [];
      fieldErrors[key].push(issue.message);
    }
    return {
      ok: false,
      error: err.issues[0]?.message ?? "Please check the highlighted fields.",
      fieldErrors,
    };
  }

  console.error("Unhandled server action error:", err);
  return {
    ok: false,
    error: "An unexpected error occurred. Please try again.",
  };
}
