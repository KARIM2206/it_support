"use client";

import Link from "next/link";
import { useTransition } from "react";
import { BookOpen, Link2, Unlink } from "lucide-react";
import {
  linkKbToTicketAction,
  unlinkKbFromTicketAction,
} from "@/server/tickets/kb-links";
import { Button, Card } from "@/components/ui/primitives";
import { useToast } from "@/components/motion/Toaster";
import { useI18n } from "@/i18n/I18nProvider";

export function TicketKbPanel({
  ticketId,
  canManageLinks,
  linkedArticles,
  suggestedArticles,
}: {
  ticketId: number;
  canManageLinks: boolean;
  linkedArticles: Array<{
    id: string;
    title: string;
    category: string;
    issueType: string;
  }>;
  suggestedArticles: Array<{
    id: string;
    title: string;
    category: string;
    issueType: string;
  }>;
}) {
  const { toast } = useToast();
  const { t } = useI18n();
  const [isPending, startTransition] = useTransition();

  if (!canManageLinks && linkedArticles.length === 0) {
    return null;
  }

  const handleLink = (articleId: string) => {
    startTransition(async () => {
      const res = await linkKbToTicketAction({ ticketId, articleId });
      if (!res.ok) toast(res.error, "error");
      else toast("KB article linked to ticket.", "success");
    });
  };

  const handleUnlink = (articleId: string) => {
    startTransition(async () => {
      const res = await unlinkKbFromTicketAction({ ticketId, articleId });
      if (!res.ok) toast(res.error, "error");
      else toast("KB article unlinked.", "info");
    });
  };

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-blue-600" aria-hidden="true" />
        <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
          {canManageLinks ? t("nav.kb") : t("kb.helpful")}
        </h2>
      </div>

      {linkedArticles.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-zinc-500">
            {t("kb.linked")}
          </p>
          {linkedArticles.map((art) => (
            <div
              key={art.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-800/50"
            >
              <Link
                href={`/kb/${art.id}`}
                className="font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                {art.title}
              </Link>
              {canManageLinks ? (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleUnlink(art.id)}
                  title="Unlink article"
                  aria-label={`Unlink ${art.title}`}
                  className="shrink-0 rounded p-1 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-800 dark:hover:bg-zinc-700"
                >
                  <Unlink className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-zinc-500">{t("kb.noneLinked")}</p>
      )}

      {canManageLinks && suggestedArticles.length > 0 ? (
        <div className="space-y-1.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
          <p className="text-[11px] font-medium text-zinc-500">
            {t("kb.suggested")}
          </p>
          {suggestedArticles.map((art) => (
            <div
              key={art.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-dashed border-zinc-200 p-2.5 text-xs dark:border-zinc-800"
            >
              <Link
                href={`/kb/${art.id}`}
                dir="auto"
                className="text-zinc-800 hover:text-blue-600 dark:text-zinc-200"
              >
                {art.title}
              </Link>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => handleLink(art.id)}
                className="h-6 px-2 text-[11px]"
              >
                <Link2 className="h-3 w-3" aria-hidden="true" />
                {t("kb.link")}
              </Button>
            </div>
          ))}
        </div>
      ) : null}
    </Card>
  );
}
