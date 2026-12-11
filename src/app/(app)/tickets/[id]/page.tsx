import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, HardDrive, User as UserIcon } from "lucide-react";
import { can } from "@/domain/permissions";
import { canResolveWithCase } from "@/domain/troubleshooting";
import { requireUser } from "@/lib/session";
import { getServerI18n } from "@/i18n/server";
import { getTicketDetail } from "@/server/tickets/queries";
import { Card } from "@/components/ui/primitives";
import {
  KindBadge,
  PriorityBadge,
  SlaBadge,
  StatusBadge,
} from "@/components/tickets/badges";
import { TicketWorkflowControls } from "@/components/tickets/TicketWorkflowControls";
import { TicketTimeline } from "@/components/tickets/TicketTimeline";
import { TicketKbPanel } from "@/components/tickets/TicketKbPanel";
import { TroubleshootingPanel } from "@/components/troubleshooting/TroubleshootingPanel";
import { TableSkeleton } from "@/components/shared/feedback";
import {
  formatCairoDateTime,
  formatRelativeTime,
  formatTicketNumber,
} from "@/lib/utils";

async function TicketDetailContent({
  paramsPromise,
}: {
  paramsPromise: Promise<{ id: string }>;
}) {
  const [user, { id }, { t }] = await Promise.all([
    requireUser(),
    paramsPromise,
    getServerI18n(),
  ]);
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId) || numericId <= 0) {
    notFound();
  }

  const detail = await getTicketDetail(user, numericId);
  if (!detail) {
    notFound();
  }

  const {
    ticket,
    slaState,
    timeline,
    troubleshootingCase,
    selectableAssets,
    staffUsers,
    suggestedArticles,
  } = detail;

  const isStaff = can(user, "ticket.changeStatus");
  const canManageCase = can(user, "case.manage");
  const canManageKbLinks = can(user, "ticket.linkKb");

  const caseCheck = troubleshootingCase
    ? canResolveWithCase({
        stepCount: troubleshootingCase.steps.length,
        rootCause: troubleshootingCase.rootCause,
        solution: troubleshootingCase.solution,
      })
    : { ok: true as const };

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/tickets"
          className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 rtl:rotate-180"
            aria-hidden="true"
          />
          {t("tickets.back")}
        </Link>

        <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm font-bold text-blue-600 dark:text-blue-400">
                {formatTicketNumber(ticket.kind, ticket.id)}
              </span>
              <KindBadge kind={ticket.kind} requestType={ticket.requestType} />
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <SlaBadge state={slaState} />
            </div>
            <h1
              dir="auto"
              className="text-xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
            >
              {ticket.title}
            </h1>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-5 lg:col-span-2">
          <Card className="p-5">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {t("tickets.reportedDetails")}
            </h2>
            <p
              dir="auto"
              className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap text-zinc-800 dark:text-zinc-200"
            >
              {ticket.description}
            </p>

            {ticket.resolutionNote ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-800 dark:bg-emerald-950/30">
                <p className="text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                  {t("tickets.resolutionSummary")}
                </p>
                <p
                  dir="auto"
                  className="mt-1 text-sm whitespace-pre-wrap text-emerald-950 dark:text-emerald-100"
                >
                  {ticket.resolutionNote}
                </p>
              </div>
            ) : null}
          </Card>

          {canManageCase ? (
            <TroubleshootingPanel
              ticketId={ticket.id}
              defaultIssueTitle={ticket.title}
              defaultSymptoms={ticket.description}
              existingCase={troubleshootingCase}
            />
          ) : null}

          <TicketTimeline
            ticketId={ticket.id}
            entries={timeline}
            canPostInternal={can(user, "ticket.commentInternal")}
          />
        </div>

        {/* Sidebar Column */}
        <div className="space-y-4">
          {isStaff ? (
            <TicketWorkflowControls
              ticketId={ticket.id}
              status={ticket.status}
              priority={ticket.priority}
              technicianId={ticket.technicianId}
              assetId={ticket.assetId}
              currentUserId={user.id}
              isAdmin={user.role === "ADMIN"}
              defaultResolutionNote={troubleshootingCase?.solution}
              caseIncompleteReason={caseCheck.ok ? null : caseCheck.reason}
              selectableAssets={selectableAssets}
              staffUsers={staffUsers}
            />
          ) : null}

          {/* Metadata & SLA Card */}
          <Card className="space-y-3 p-4 text-xs">
            <h2 className="text-xs font-semibold tracking-wider text-zinc-500 uppercase">
              {t("tickets.metadataTitle")}
            </h2>

            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <UserIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <div>
                  <p className="font-medium text-zinc-900 dark:text-zinc-100">
                    {t("tickets.requester")}: {ticket.requester.name}
                  </p>
                  <p className="text-zinc-500">
                    {ticket.requester.jobTitle ?? ticket.requester.email}
                    {ticket.requester.department
                      ? ` · ${ticket.requester.department.name}`
                      : ""}
                  </p>
                  {ticket.createdBy.id !== ticket.requester.id ? (
                    <p className="mt-0.5 text-[11px] text-indigo-600 dark:text-indigo-400">
                      Logged by {ticket.createdBy.name} via {ticket.channel}
                    </p>
                  ) : (
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Channel: {ticket.channel} · Category: {ticket.category}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                <div className="space-y-1">
                  <p>
                    <span className="text-zinc-500">
                      {t("tickets.created")}:
                    </span>{" "}
                    {formatCairoDateTime(ticket.createdAt)}
                  </p>
                  <p>
                    <span className="text-zinc-500">
                      {t("tickets.respondBy")}:
                    </span>{" "}
                    {formatCairoDateTime(ticket.respondBy)}
                  </p>
                  <p>
                    <span className="text-zinc-500">
                      {t("tickets.firstResponse")}:
                    </span>{" "}
                    {ticket.firstResponseAt
                      ? formatCairoDateTime(ticket.firstResponseAt)
                      : t("tickets.pending")}
                  </p>
                  <p>
                    <span className="text-zinc-500">
                      {t("tickets.resolveDue")}:
                    </span>{" "}
                    <strong className="text-zinc-900 dark:text-zinc-100">
                      {formatCairoDateTime(ticket.dueAt)}
                    </strong>{" "}
                    ({formatRelativeTime(ticket.dueAt)})
                  </p>
                  {ticket.resolvedAt ? (
                    <p>
                      <span className="text-zinc-500">
                        {t("tickets.resolvedAt")}:
                      </span>{" "}
                      {formatCairoDateTime(ticket.resolvedAt)}
                    </p>
                  ) : null}
                </div>
              </div>

              {ticket.asset ? (
                <div className="flex items-start gap-2 border-t border-zinc-100 pt-2 dark:border-zinc-800">
                  <HardDrive className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  <div>
                    <Link
                      href={`/assets/${ticket.asset.id}`}
                      className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {ticket.asset.assetTag}
                    </Link>
                    <p className="text-zinc-600 dark:text-zinc-300">
                      {ticket.asset.name} ({ticket.asset.type})
                    </p>
                    {ticket.asset.ipAddress ? (
                      <p className="font-mono text-[11px] text-zinc-400">
                        IP: {ticket.asset.ipAddress}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </Card>

          <TicketKbPanel
            ticketId={ticket.id}
            canManageLinks={canManageKbLinks}
            linkedArticles={ticket.kbLinks.map((l) => l.article)}
            suggestedArticles={suggestedArticles}
          />
        </div>
      </div>
    </div>
  );
}

export default function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<TableSkeleton rows={7} />}>
      <TicketDetailContent paramsPromise={params} />
    </Suspense>
  );
}
