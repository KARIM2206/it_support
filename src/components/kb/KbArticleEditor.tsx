"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import {
  filterDiagnosticCommands,
  type CommandIssueType,
} from "@/domain/commands";
import type { KbCommandRow } from "@/domain/kb-draft";
import {
  createKbArticleAction,
  deleteKbArticleAction,
  updateKbArticleAction,
} from "@/server/kb/actions";
import {
  Button,
  Card,
  FieldError,
  Input,
  Label,
  Select,
  Textarea,
} from "@/components/ui/primitives";
import { SafeMarkdown } from "@/components/kb/SafeMarkdown";
import { Collapse } from "@/components/motion/Collapse";
import { Modal } from "@/components/motion/Modal";
import { SuccessCheck } from "@/components/motion/SuccessCheck";
import { useToast } from "@/components/motion/Toaster";

export interface KbEditorInitialData {
  id?: string;
  title: string;
  category: string;
  issueType: CommandIssueType;
  problem: string;
  symptoms: string;
  possibleCauses: string;
  diagnosticSteps: string;
  commands: KbCommandRow[];
  solution: string;
  tags: string[];
  sourceCaseId?: string | null;
}

export function KbArticleEditor({
  initial,
  canDelete = false,
}: {
  initial?: KbEditorInitialData;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [tab, setTab] = useState<"write" | "preview">("write");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [category, setCategory] = useState(initial?.category ?? "NETWORK");
  const [issueType, setIssueType] = useState<CommandIssueType>(
    initial?.issueType ?? "DNS"
  );
  const [problem, setProblem] = useState(initial?.problem ?? "");
  const [symptoms, setSymptoms] = useState(initial?.symptoms ?? "");
  const [possibleCauses, setPossibleCauses] = useState(
    initial?.possibleCauses ?? ""
  );
  const [diagnosticSteps, setDiagnosticSteps] = useState(
    initial?.diagnosticSteps ?? ""
  );
  const [commands, setCommands] = useState<KbCommandRow[]>(
    initial?.commands ?? []
  );
  const [solution, setSolution] = useState(initial?.solution ?? "");
  const [tagsInput, setTagsInput] = useState(
    initial?.tags ? initial.tags.join(", ") : ""
  );

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [saved, setSaved] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const catalogSuggestions = filterDiagnosticCommands({ issueType }).slice(
    0,
    6
  );

  const addCommandRow = (row?: KbCommandRow) => {
    setCommands((prev) => [
      ...prev,
      row ?? { shell: "CMD", command: "", purpose: "" },
    ]);
  };

  const updateCommandRow = (idx: number, patch: Partial<KbCommandRow>) => {
    setCommands((prev) =>
      prev.map((c, i) => (i === idx ? { ...c, ...patch } : c))
    );
  };

  const removeCommandRow = (idx: number) => {
    setCommands((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const payload = {
      title,
      category,
      issueType,
      problem,
      symptoms,
      possibleCauses,
      diagnosticSteps,
      commands: commands.filter((c) => c.command.trim() && c.purpose.trim()),
      solution,
      tagsInput,
      sourceCaseId: initial?.sourceCaseId ?? undefined,
    };

    startTransition(async () => {
      const res = initial?.id
        ? await updateKbArticleAction(initial.id, payload)
        : await createKbArticleAction(payload);

      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }

      setSaved(true);
      toast(
        initial?.id ? "KB article updated." : "KB playbook published.",
        "success"
      );
      window.setTimeout(() => {
        router.push(`/kb/${res.data.id}`);
      }, 300);
    });
  };

  const handleDelete = () => {
    if (!initial?.id) return;
    startTransition(async () => {
      const res = await deleteKbArticleAction(initial.id!);
      if (!res.ok) {
        toast(res.error, "error");
        return;
      }
      setDeleteOpen(false);
      toast("KB article deleted.", "info");
      router.push("/kb");
    });
  };

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-center justify-between border-b border-zinc-200 pb-3 dark:border-zinc-800">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("write")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === "write"
                ? "bg-blue-600 text-white"
                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            Edit Playbook
          </button>
          <button
            type="button"
            onClick={() => setTab("preview")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              tab === "preview"
                ? "bg-blue-600 text-white"
                : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
            }`}
          >
            Sanitized Markdown Preview
          </button>
        </div>

        {canDelete && initial?.id ? (
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Article
          </Button>
        ) : null}
      </div>

      {tab === "preview" ? (
        <div className="space-y-4">
          <h2 dir="auto" className="text-lg font-semibold">
            {title || "Untitled Article"}
          </h2>
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase">
              Diagnostic Steps
            </p>
            <SafeMarkdown content={diagnosticSteps || "_Nothing yet_"} />
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase">
              Solution
            </p>
            <SafeMarkdown content={solution || "_Nothing yet_"} />
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <Label htmlFor="kb-category">Category</Label>
              <Select
                id="kb-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1"
              >
                <option value="NETWORK">Network</option>
                <option value="HARDWARE">Hardware</option>
                <option value="SOFTWARE">Software</option>
                <option value="ACCOUNT">Account</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="kb-issue">Troubleshooting Scenario</Label>
              <Select
                id="kb-issue"
                value={issueType}
                onChange={(e) =>
                  setIssueType(e.target.value as CommandIssueType)
                }
                className="mt-1"
              >
                <option value="DHCP">DHCP / APIPA (169.254.x.x)</option>
                <option value="DNS">DNS Resolution Failure</option>
                <option value="IP_CONFIGURATION">
                  IP Configuration / Conflict
                </option>
                <option value="DEFAULT_GATEWAY">
                  Default Gateway Connectivity
                </option>
                <option value="NETWORK_CONNECTIVITY">
                  Network Connectivity / RDP / SMB
                </option>
                <option value="WINDOWS_PERFORMANCE">
                  Slow Windows Performance
                </option>
                <option value="PRINTER">
                  Printer Connectivity &amp; Spooler
                </option>
                <option value="ACCOUNT_ACCESS">
                  Account Lockout &amp; Permissions
                </option>
                <option value="OTHER">Other</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="kb-title">Article Title</Label>
            <Input
              id="kb-title"
              dir="auto"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. PC gets a 169.254.x.x address (DHCP failure / APIPA)"
              className="mt-1"
            />
            <FieldError message={fieldErrors.title?.[0]} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="kb-problem">Problem Description</Label>
              <Textarea
                id="kb-problem"
                dir="auto"
                rows={3}
                value={problem}
                onChange={(e) => setProblem(e.target.value)}
                className="mt-1"
              />
              <FieldError message={fieldErrors.problem?.[0]} />
            </div>
            <div>
              <Label htmlFor="kb-symptoms">Symptoms</Label>
              <Textarea
                id="kb-symptoms"
                dir="auto"
                rows={3}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                className="mt-1"
              />
              <FieldError message={fieldErrors.symptoms?.[0]} />
            </div>
          </div>

          <div>
            <Label htmlFor="kb-causes">Possible Causes</Label>
            <Textarea
              id="kb-causes"
              dir="auto"
              rows={2}
              value={possibleCauses}
              onChange={(e) => setPossibleCauses(e.target.value)}
              className="mt-1"
            />
            <FieldError message={fieldErrors.possibleCauses?.[0]} />
          </div>

          <div>
            <Label htmlFor="kb-steps">Diagnostic Steps (Markdown)</Label>
            <Textarea
              id="kb-steps"
              dir="auto"
              rows={5}
              value={diagnosticSteps}
              onChange={(e) => setDiagnosticSteps(e.target.value)}
              className="mt-1 font-mono text-xs"
            />
            <FieldError message={fieldErrors.diagnosticSteps?.[0]} />
          </div>

          {/* Commands Reference Table */}
          <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-zinc-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Commands Used</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addCommandRow()}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Custom Command
              </Button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {catalogSuggestions.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() =>
                    addCommandRow({
                      shell: c.shell,
                      command: c.syntax,
                      purpose: c.purpose,
                    })
                  }
                  className="rounded border border-zinc-300 bg-white px-2 py-0.5 font-mono text-[11px] hover:border-blue-400 dark:border-zinc-700 dark:bg-zinc-900"
                >
                  + [{c.shell}] {c.syntax}
                </button>
              ))}
            </div>

            {commands.map((row, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-7"
              >
                <Select
                  value={row.shell}
                  onChange={(e) =>
                    updateCommandRow(idx, {
                      shell: e.target.value as "CMD" | "POWERSHELL",
                    })
                  }
                >
                  <option value="CMD">CMD</option>
                  <option value="POWERSHELL">PowerShell</option>
                </Select>
                <Input
                  value={row.command}
                  onChange={(e) =>
                    updateCommandRow(idx, { command: e.target.value })
                  }
                  placeholder="Command syntax"
                  className="font-mono text-xs sm:col-span-3"
                />
                <div className="flex gap-1.5 sm:col-span-3">
                  <Input
                    value={row.purpose}
                    onChange={(e) =>
                      updateCommandRow(idx, { purpose: e.target.value })
                    }
                    placeholder="Purpose"
                    className="text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => removeCommandRow(idx)}
                    aria-label="Remove command row"
                    className="rounded p-1.5 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div>
            <Label htmlFor="kb-solution">
              Step-by-Step Solution (Markdown)
            </Label>
            <Textarea
              id="kb-solution"
              dir="auto"
              rows={5}
              value={solution}
              onChange={(e) => setSolution(e.target.value)}
              className="mt-1 font-mono text-xs"
            />
            <FieldError message={fieldErrors.solution?.[0]} />
          </div>

          <div>
            <Label htmlFor="kb-tags">Tags (comma-separated)</Label>
            <Input
              id="kb-tags"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="dhcp, apipa, 169.254, ipconfig"
              className="mt-1"
            />
          </div>

          <Collapse open={Boolean(error)}>
            {error ? (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200"
              >
                {error}
              </p>
            ) : null}
          </Collapse>

          <div className="flex items-center justify-between pt-2">
            <div>{saved ? <SuccessCheck label="Playbook saved" /> : null}</div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
              >
                Cancel
              </Button>
              <Button type="submit" loading={isPending}>
                {initial?.id ? "Save Changes" : "Publish Playbook"}
              </Button>
            </div>
          </div>
        </form>
      )}

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Knowledge Base Article"
        description="This permanently deletes the article and unlinks it from any tickets."
      >
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeleteOpen(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={isPending}
            onClick={handleDelete}
          >
            Confirm Delete
          </Button>
        </div>
      </Modal>
    </Card>
  );
}
