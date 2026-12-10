"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  Terminal,
  Plus,
  Trash2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  BookPlus,
} from "lucide-react";
import {
  filterDiagnosticCommands,
  type CommandIssueType,
} from "@/domain/commands";
import {
  addDiagnosticStepAction,
  deleteDiagnosticStepAction,
  startCaseAction,
  updateCaseAction,
} from "@/server/troubleshooting/actions";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { Collapse } from "@/components/motion/Collapse";
import { useToast } from "@/components/motion/Toaster";
import { formatCairoDateTime } from "@/lib/utils";
import { formatIssueTypeLabel } from "@/components/tickets/badges";

export interface DiagnosticStepData {
  id: string;
  order: number;
  action: string;
  shell: "CMD" | "POWERSHELL" | "NONE";
  command: string | null;
  output: string | null;
  result: "PASS" | "FAIL" | "INFO";
  finding: string;
  performedAt: Date | string;
  author: { name: string };
}

export interface TroubleshootingCaseData {
  id: string;
  ticketId: number;
  issueType: CommandIssueType;
  reportedIssue: string;
  symptoms: string;
  rootCause: string | null;
  solution: string | null;
  resolutionNotes: string | null;
  solvedAt: Date | string | null;
  technician: { id: string; name: string };
  steps: DiagnosticStepData[];
}

function CommandOutputBlock({ output }: { output: string }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const lines = output.split(/\r?\n/);
  const isLong = lines.length > 10;
  const displayed =
    isLong && !expanded ? `${lines.slice(0, 10).join("\n")}\n...` : output;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mt-2 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100">
      <div className="flex items-center justify-between border-b border-zinc-800 px-3 py-1.5 text-[11px] text-zinc-400">
        <span>
          Diagnostic Output ({lines.length} lines · documentation only)
        </span>
        <div className="flex items-center gap-2">
          {isLong ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 hover:text-white"
            >
              {expanded ? (
                <>
                  <ChevronUp className="h-3 w-3" /> Collapse
                </>
              ) : (
                <>
                  <ChevronDown className="h-3 w-3" /> Show all
                </>
              )}
            </button>
          ) : null}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Copy
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
        {displayed}
      </pre>
    </div>
  );
}

export function TroubleshootingPanel({
  ticketId,
  defaultIssueTitle,
  defaultSymptoms,
  existingCase,
}: {
  ticketId: number;
  defaultIssueTitle: string;
  defaultSymptoms: string;
  existingCase: TroubleshootingCaseData | null;
}) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  // Start Case state
  const [showStartForm, setShowStartForm] = useState(false);
  const [issueType, setIssueType] = useState<CommandIssueType>(
    existingCase?.issueType ?? "DNS"
  );
  const [reportedIssue, setReportedIssue] = useState(
    existingCase?.reportedIssue ?? defaultIssueTitle
  );
  const [symptoms, setSymptoms] = useState(
    existingCase?.symptoms ?? defaultSymptoms
  );
  const [rootCause, setRootCause] = useState(existingCase?.rootCause ?? "");
  const [solution, setSolution] = useState(existingCase?.solution ?? "");
  const resolutionNotes = existingCase?.resolutionNotes ?? "";
  const [caseError, setCaseError] = useState<string | null>(null);

  // Add Diagnostic Step state
  const [showStepForm, setShowStepForm] = useState(false);
  const [catalogFilter, setCatalogFilter] = useState("");
  const [stepAction, setStepAction] = useState("");
  const [stepShell, setStepShell] = useState<"CMD" | "POWERSHELL" | "NONE">(
    "CMD"
  );
  const [stepCommand, setStepCommand] = useState("");
  const [stepOutput, setStepOutput] = useState("");
  const [stepResult, setStepResult] = useState<"PASS" | "FAIL" | "INFO">(
    "INFO"
  );
  const [stepFinding, setStepFinding] = useState("");
  const [selectedHint, setSelectedHint] = useState<string | null>(null);
  const [stepError, setStepError] = useState<string | null>(null);

  const matchingCommands = filterDiagnosticCommands({
    query: catalogFilter,
    issueType: catalogFilter ? "" : (existingCase?.issueType ?? issueType),
  }).slice(0, 10);

  const handleStartCase = (e: React.FormEvent) => {
    e.preventDefault();
    setCaseError(null);
    startTransition(async () => {
      const res = await startCaseAction({
        ticketId,
        issueType,
        reportedIssue,
        symptoms,
      });
      if (!res.ok) {
        setCaseError(res.error);
        toast(res.error, "error");
        return;
      }
      setShowStartForm(false);
      toast("Troubleshooting case started.", "success");
    });
  };

  const handleUpdateCase = (markSolved?: boolean) => {
    if (!existingCase) return;
    setCaseError(null);
    startTransition(async () => {
      const res = await updateCaseAction({
        caseId: existingCase.id,
        issueType,
        reportedIssue,
        symptoms,
        rootCause,
        solution,
        resolutionNotes,
        markSolved,
      });
      if (!res.ok) {
        setCaseError(res.error);
        toast(res.error, "error");
        return;
      }
      toast(
        markSolved
          ? "Case marked solved with root cause & solution."
          : "Troubleshooting case saved.",
        "success"
      );
    });
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!existingCase) return;
    setStepError(null);
    startTransition(async () => {
      const res = await addDiagnosticStepAction({
        caseId: existingCase.id,
        action: stepAction,
        shell: stepShell,
        command: stepCommand,
        output: stepOutput,
        result: stepResult,
        finding: stepFinding,
      });
      if (!res.ok) {
        setStepError(res.error);
        toast(res.error, "error");
        return;
      }
      setStepAction("");
      setStepCommand("");
      setStepOutput("");
      setStepFinding("");
      setSelectedHint(null);
      setShowStepForm(false);
      toast("Diagnostic step recorded.", "success");
    });
  };

  const handleDeleteStep = (stepId: string) => {
    startTransition(async () => {
      const res = await deleteDiagnosticStepAction(stepId);
      if (!res.ok) toast(res.error, "error");
      else toast("Diagnostic step removed.", "info");
    });
  };

  if (!existingCase) {
    return (
      <Card className="border-indigo-200/80 p-5 dark:border-indigo-900/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Terminal className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">
                Troubleshooting Case (Internal IT Documentation)
              </h2>
              <p className="text-xs text-zinc-500">
                Document diagnostic commands, outputs, root cause, and fix.
                Hidden from end users.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowStartForm((v) => !v)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showStartForm ? "Cancel" : "Start Troubleshooting"}
          </Button>
        </div>

        <Collapse open={showStartForm}>
          <form
            onSubmit={handleStartCase}
            className="mt-4 space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800"
          >
            <div>
              <Label htmlFor="start-issue-type">Diagnostic scenario</Label>
              <Select
                id="start-issue-type"
                value={issueType}
                onChange={(e) =>
                  setIssueType(e.target.value as CommandIssueType)
                }
                className="mt-1"
              >
                <option value="IP_CONFIGURATION">
                  IP Configuration Problem
                </option>
                <option value="DNS">DNS Resolution Failure</option>
                <option value="DHCP">DHCP / APIPA (169.254.x.x) Issue</option>
                <option value="DEFAULT_GATEWAY">
                  Default Gateway Unreachable
                </option>
                <option value="NETWORK_CONNECTIVITY">
                  Network Connectivity Failure
                </option>
                <option value="WINDOWS_PERFORMANCE">
                  Slow Windows Performance
                </option>
                <option value="PRINTER">Printer Connectivity / Spooler</option>
                <option value="ACCOUNT_ACCESS">
                  User Account / Access Issue
                </option>
                <option value="OTHER">Other Technical Investigation</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="start-reported">Reported problem</Label>
              <Input
                id="start-reported"
                dir="auto"
                value={reportedIssue}
                onChange={(e) => setReportedIssue(e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <Label htmlFor="start-symptoms">Observed symptoms</Label>
              <Textarea
                id="start-symptoms"
                dir="auto"
                rows={2}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="mt-1"
              />
            </div>
            <FieldError message={caseError} />
            <div className="flex justify-end">
              <Button type="submit" size="sm" loading={isPending}>
                Create Case
              </Button>
            </div>
          </form>
        </Collapse>
      </Card>
    );
  }

  return (
    <Card className="space-y-5 border-indigo-200/80 p-5 dark:border-indigo-900/60">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <Terminal className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold">Troubleshooting Case</h2>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {formatIssueTypeLabel(existingCase.issueType)}
              </span>
              {existingCase.solvedAt ? (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                  Solved
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                  In Investigation
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500">
              Lead technician: {existingCase.technician.name} ·{" "}
              <Link
                href={`/troubleshooting/${existingCase.id}`}
                className="text-blue-600 hover:underline dark:text-blue-400"
              >
                Open full case report
              </Link>
            </p>
          </div>
        </div>

        {existingCase.solvedAt ? (
          <Link
            href={`/kb/new?fromCase=${existingCase.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <BookPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Create KB Article from Case
          </Link>
        ) : null}
      </div>

      {/* Diagnostic Steps */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
            Diagnostic Steps &amp; Evidence ({existingCase.steps.length})
          </h3>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowStepForm((v) => !v)}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            {showStepForm ? "Close Step Form" : "Add Diagnostic Step"}
          </Button>
        </div>

        {existingCase.steps.length === 0 ? (
          <p className="rounded-lg border border-dashed border-zinc-300 p-4 text-center text-xs text-zinc-500 dark:border-zinc-700">
            No diagnostic steps recorded yet. Add at least one command or check
            before resolving.
          </p>
        ) : (
          <ol className="space-y-3">
            {existingCase.steps.map((step) => {
              const resultTone =
                step.result === "PASS"
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                  : step.result === "FAIL"
                    ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
                    : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300";

              return (
                <li
                  key={step.id}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 dark:border-zinc-800 dark:bg-zinc-800/40"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                        {step.order}
                      </span>
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {step.action}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${resultTone}`}
                      >
                        {step.result}
                      </span>
                      {step.shell !== "NONE" ? (
                        <span className="rounded bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] text-zinc-100 dark:bg-zinc-700">
                          {step.shell}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-500">
                      <span>{formatCairoDateTime(step.performedAt)}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteStep(step.id)}
                        disabled={isPending}
                        aria-label={`Delete step ${step.order}`}
                        className="rounded p-1 text-zinc-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {step.command ? (
                    <div className="mt-2 rounded-md bg-zinc-900 px-2.5 py-1.5 font-mono text-xs text-emerald-300">
                      &gt; {step.command}
                    </div>
                  ) : null}

                  {step.output ? (
                    <CommandOutputBlock output={step.output} />
                  ) : null}

                  <p
                    dir="auto"
                    className="mt-2 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <strong className="font-semibold">Finding:</strong>{" "}
                    {step.finding}
                  </p>
                </li>
              );
            })}
          </ol>
        )}

        {/* Add Step Form with Command Catalog Picker */}
        <Collapse open={showStepForm}>
          <form
            onSubmit={handleAddStep}
            className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 dark:border-indigo-900 dark:bg-indigo-950/20"
          >
            <div>
              <Label htmlFor="cmd-picker">
                Quick-pick from Windows CMD / PowerShell reference catalog
              </Label>
              <Input
                id="cmd-picker"
                value={catalogFilter}
                onChange={(e) => setCatalogFilter(e.target.value)}
                placeholder="Type ipconfig, nslookup, arp, Test-NetConnection, sfc..."
                className="mt-1"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {matchingCommands.map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => {
                      setStepShell(cmd.shell);
                      setStepCommand(cmd.syntax);
                      if (!stepAction) setStepAction(cmd.purpose);
                      setSelectedHint(cmd.whatToLookFor);
                    }}
                    className="rounded-md border border-zinc-300 bg-white px-2 py-1 font-mono text-[11px] text-zinc-800 hover:border-indigo-400 hover:bg-indigo-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    [{cmd.shell}] {cmd.syntax}
                  </button>
                ))}
              </div>
              {selectedHint ? (
                <p className="mt-1.5 text-[11px] text-indigo-700 dark:text-indigo-300">
                  <strong>What to look for:</strong> {selectedHint}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Label htmlFor="step-action">Diagnostic action</Label>
                <Input
                  id="step-action"
                  required
                  value={stepAction}
                  onChange={(e) => setStepAction(e.target.value)}
                  placeholder="e.g. Check adapter IPv4 lease and DNS servers"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="step-result">Outcome</Label>
                <Select
                  id="step-result"
                  value={stepResult}
                  onChange={(e) =>
                    setStepResult(e.target.value as "PASS" | "FAIL" | "INFO")
                  }
                  className="mt-1"
                >
                  <option value="INFO">INFO (Observation)</option>
                  <option value="FAIL">FAIL (Anomaly detected)</option>
                  <option value="PASS">PASS (Verified healthy)</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <Label htmlFor="step-shell">Shell</Label>
                <Select
                  id="step-shell"
                  value={stepShell}
                  onChange={(e) =>
                    setStepShell(
                      e.target.value as "CMD" | "POWERSHELL" | "NONE"
                    )
                  }
                  className="mt-1"
                >
                  <option value="CMD">Windows CMD</option>
                  <option value="POWERSHELL">PowerShell</option>
                  <option value="NONE">Physical / UI Check</option>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="step-command">
                  Command run (stored as documentation — never executed)
                </Label>
                <Input
                  id="step-command"
                  value={stepCommand}
                  onChange={(e) => setStepCommand(e.target.value)}
                  placeholder="e.g. ipconfig /all"
                  className="mt-1 font-mono text-xs"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="step-output">
                Pasted command output (redact real passwords/tokens)
              </Label>
              <Textarea
                id="step-output"
                rows={4}
                value={stepOutput}
                onChange={(e) => setStepOutput(e.target.value)}
                placeholder="Paste relevant console output as diagnostic evidence..."
                className="mt-1 font-mono text-xs"
              />
            </div>

            <div>
              <Label htmlFor="step-finding">Diagnostic finding</Label>
              <Input
                id="step-finding"
                required
                dir="auto"
                value={stepFinding}
                onChange={(e) => setStepFinding(e.target.value)}
                placeholder="e.g. Adapter received 169.254.48.112 APIPA address; DHCP server unreachable."
                className="mt-1"
              />
            </div>

            <FieldError message={stepError} />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowStepForm(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={isPending}>
                Save Step
              </Button>
            </div>
          </form>
        </Collapse>
      </div>

      {/* Root Cause & Solution */}
      <div className="space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="case-issue-type">Scenario classification</Label>
            <Select
              id="case-issue-type"
              value={issueType}
              onChange={(e) => setIssueType(e.target.value as CommandIssueType)}
              className="mt-1"
            >
              <option value="IP_CONFIGURATION">IP Configuration Problem</option>
              <option value="DNS">DNS Resolution Failure</option>
              <option value="DHCP">DHCP / APIPA (169.254.x.x) Issue</option>
              <option value="DEFAULT_GATEWAY">
                Default Gateway Unreachable
              </option>
              <option value="NETWORK_CONNECTIVITY">
                Network Connectivity Failure
              </option>
              <option value="WINDOWS_PERFORMANCE">
                Slow Windows Performance
              </option>
              <option value="PRINTER">Printer Connectivity / Spooler</option>
              <option value="ACCOUNT_ACCESS">
                User Account / Access Issue
              </option>
              <option value="OTHER">Other Technical Investigation</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="case-reported">Reported issue summary</Label>
            <Input
              id="case-reported"
              dir="auto"
              value={reportedIssue}
              onChange={(e) => setReportedIssue(e.target.value)}
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="case-root-cause">
            Identified Root Cause (required before ticket resolution)
          </Label>
          <Textarea
            id="case-root-cause"
            dir="auto"
            rows={2}
            value={rootCause}
            onChange={(e) => setRootCause(e.target.value)}
            placeholder="What underlying technical fault caused the symptoms?"
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="case-solution">
            Applied Solution &amp; Verification (required before ticket
            resolution)
          </Label>
          <Textarea
            id="case-solution"
            dir="auto"
            rows={3}
            value={solution}
            onChange={(e) => setSolution(e.target.value)}
            placeholder="Exact remediation steps performed and how fix was verified..."
            className="mt-1"
          />
        </div>

        <FieldError message={caseError} />

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={isPending}
            onClick={() => handleUpdateCase()}
          >
            Save Progress
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            loading={isPending}
            onClick={() => handleUpdateCase(true)}
          >
            Save &amp; Mark Case Solved
          </Button>
        </div>
      </div>
    </Card>
  );
}
