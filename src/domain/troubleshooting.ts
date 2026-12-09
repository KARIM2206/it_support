export interface CaseCompletenessSnapshot {
  stepCount: number;
  rootCause?: string | null;
  solution?: string | null;
}

export type CaseGuardResult =
  | { ok: true }
  | { ok: false; reason: string };

export function canResolveWithCase(
  caseOrNull: CaseCompletenessSnapshot | null | undefined
): CaseGuardResult {
  if (!caseOrNull) {
    return { ok: true };
  }

  if (caseOrNull.stepCount < 1) {
    return {
      ok: false,
      reason:
        "Troubleshooting case must have at least one diagnostic step before resolving.",
    };
  }

  if (!caseOrNull.rootCause?.trim()) {
    return {
      ok: false,
      reason:
        "Troubleshooting case requires a documented root cause before resolving.",
    };
  }

  if (!caseOrNull.solution?.trim()) {
    return {
      ok: false,
      reason:
        "Troubleshooting case requires a documented solution before resolving.",
    };
  }

  return { ok: true };
}
