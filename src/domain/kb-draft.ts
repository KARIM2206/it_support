import type { CommandIssueType } from "./commands";

export interface KbCommandRow {
  shell: "CMD" | "POWERSHELL";
  command: string;
  purpose: string;
}

export interface KbArticleDraft {
  title: string;
  category: "NETWORK" | "HARDWARE" | "SOFTWARE" | "ACCOUNT";
  issueType: CommandIssueType;
  problem: string;
  symptoms: string;
  possibleCauses: string;
  diagnosticSteps: string;
  commands: KbCommandRow[];
  solution: string;
  tags: string[];
  sourceCaseId: string;
}

export function caseToArticleDraft(source: {
  id: string;
  issueType: CommandIssueType;
  reportedIssue: string;
  symptoms: string;
  rootCause: string | null;
  solution: string | null;
  ticketCategory: "NETWORK" | "HARDWARE" | "SOFTWARE" | "ACCOUNT";
  steps: ReadonlyArray<{
    order: number;
    action: string;
    shell: "CMD" | "POWERSHELL" | "NONE";
    command: string | null;
    finding: string;
  }>;
}): KbArticleDraft {
  const diagnosticLines = source.steps.map((s) => {
    const cmdLine = s.command
      ? `\n   \`\`\`text\n   ${s.command}\n   \`\`\``
      : "";
    return `${s.order}. **${s.action}**${cmdLine}\n   - *Expected / observed:* ${s.finding}`;
  });

  const commands: KbCommandRow[] = [];
  const seen = new Set<string>();
  for (const s of source.steps) {
    if (s.command && (s.shell === "CMD" || s.shell === "POWERSHELL")) {
      const key = `${s.shell}:${s.command}`;
      if (!seen.has(key)) {
        seen.add(key);
        commands.push({
          shell: s.shell,
          command: s.command,
          purpose: s.action,
        });
      }
    }
  }

  const tagFromIssue = source.issueType.toLowerCase().replace(/_/g, "-");

  return {
    title: `Troubleshooting: ${source.reportedIssue}`.slice(0, 150),
    category: source.ticketCategory,
    issueType: source.issueType,
    problem: source.reportedIssue,
    symptoms: source.symptoms,
    possibleCauses:
      source.rootCause ??
      "Document primary root cause and common alternative causes.",
    diagnosticSteps:
      diagnosticLines.length > 0
        ? diagnosticLines.join("\n\n")
        : "1. Document step-by-step verification checks.",
    commands,
    solution:
      source.solution ??
      "1. Apply remediation.\n2. Confirm end-to-end user functionality.",
    tags: [tagFromIssue, source.ticketCategory.toLowerCase()],
    sourceCaseId: source.id,
  };
}
