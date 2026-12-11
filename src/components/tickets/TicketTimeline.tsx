"use client";

import { useState, useTransition } from "react";
import { AnimatePresence, m } from "motion/react";
import { Lock, MessageSquare, Activity } from "lucide-react";
import type { TimelineEntry } from "@/domain/timeline";
import { addCommentAction } from "@/server/tickets/actions";
import { Button, Card, FieldError, Textarea } from "@/components/ui/primitives";
import { MOTION_TRANSITION } from "@/components/motion/config";
import { useToast } from "@/components/motion/Toaster";
import { useI18n } from "@/i18n/I18nProvider";
import { formatCairoDateTime } from "@/lib/utils";

export function TicketTimeline({
  ticketId,
  entries,
  canPostInternal,
}: {
  ticketId: number;
  entries: TimelineEntry[];
  canPostInternal: boolean;
}) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [body, setBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const res = await addCommentAction({
        ticketId,
        body,
        isInternal: canPostInternal ? isInternal : false,
      });
      if (!res.ok) {
        setError(res.error);
        toast(res.error, "error");
        return;
      }
      setBody("");
      toast(isInternal ? "Internal note added." : "Reply posted.", "success");
    });
  };

  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
        {t("tickets.timelineTitle")}
      </h2>

      <ol className="mt-4 space-y-3">
        <AnimatePresence initial={false}>
          {entries.map((entry) => {
            if (entry.kind === "event") {
              return (
                <m.li
                  key={entry.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={MOTION_TRANSITION.fast}
                  className="flex items-start gap-2.5 text-xs text-zinc-500 dark:text-zinc-400"
                >
                  <Activity
                    aria-hidden="true"
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong className="font-medium text-zinc-700 dark:text-zinc-300">
                      {entry.actorName}
                    </strong>
                    <span>{entry.summary}</span>
                    {entry.isInternal ? (
                      <span className="py-0.2 inline-flex items-center gap-0.5 rounded bg-amber-100 px-1.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        <Lock className="h-2.5 w-2.5" /> Internal
                      </span>
                    ) : null}
                    <span className="text-zinc-400">
                      · {formatCairoDateTime(entry.createdAt)}
                    </span>
                  </div>
                </m.li>
              );
            }

            return (
              <m.li
                key={entry.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={MOTION_TRANSITION.fast}
                className={`rounded-xl border p-3.5 ${
                  entry.isInternal
                    ? "border-amber-200 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/30"
                    : "border-zinc-200 bg-zinc-50/60 dark:border-zinc-800 dark:bg-zinc-800/40"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <MessageSquare
                      aria-hidden="true"
                      className="h-3.5 w-3.5 text-zinc-400"
                    />
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {entry.authorName}
                    </span>
                    <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-medium text-zinc-700 dark:bg-zinc-700 dark:text-zinc-300">
                      {entry.authorRole}
                    </span>
                    {entry.isInternal ? (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-900 dark:text-amber-100">
                        <Lock className="h-2.5 w-2.5" />{" "}
                        {t("tickets.internalOnly")}
                      </span>
                    ) : null}
                  </div>
                  <span className="text-zinc-500">
                    {formatCairoDateTime(entry.createdAt)}
                  </span>
                </div>
                <p
                  dir="auto"
                  className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-zinc-800 dark:text-zinc-200"
                >
                  {entry.body}
                </p>
              </m.li>
            );
          })}
        </AnimatePresence>
      </ol>

      {/* Add Comment / Internal Note */}
      <form
        onSubmit={handleSubmit}
        className="mt-5 space-y-3 border-t border-zinc-200 pt-4 dark:border-zinc-800"
      >
        {canPostInternal ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsInternal(false)}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                !isInternal
                  ? "bg-blue-600 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
              }`}
            >
              {t("tickets.publicReply")}
            </button>
            <button
              type="button"
              onClick={() => setIsInternal(true)}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                isInternal
                  ? "bg-amber-500 text-amber-950"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300"
              }`}
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              {t("tickets.internalNote")}
            </button>
          </div>
        ) : null}

        <Textarea
          dir="auto"
          rows={3}
          aria-label={
            isInternal ? t("tickets.internalNote") : t("tickets.publicReply")
          }
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={
            isInternal
              ? t("tickets.internalPlaceholder")
              : t("tickets.replyPlaceholder")
          }
          className={
            isInternal
              ? "border-amber-300 bg-amber-50/40 dark:border-amber-800 dark:bg-amber-950/20"
              : undefined
          }
        />
        <FieldError message={error} />

        <div className="flex justify-end">
          <Button type="submit" size="sm" loading={isPending}>
            {isInternal ? t("tickets.saveInternal") : t("tickets.postReply")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
