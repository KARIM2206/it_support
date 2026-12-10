import { Suspense } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Inbox,
  PauseCircle,
  Timer,
} from "lucide-react";
import { formatDurationMinutes } from "@/domain/metrics";
import { requireRole } from "@/lib/session";
import { getDashboardData } from "@/server/dashboard/queries";
import { Card } from "@/components/ui/primitives";
import { AnimatedBar } from "@/components/motion/AnimatedBar";
import { CountUp } from "@/components/motion/CountUp";
import { formatCairoDate, formatCairoDateTime } from "@/lib/utils";
import DashboardLoading from "./loading";

function BarGroup({
  title,
  items,
  barColor,
}: {
  title: string;
  items: Array<{ label: string; count: number }>;
  barColor?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));

  return (
    <Card className="space-y-3 p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <div className="space-y-2.5">
        {items.map((item) => (
          <div key={item.label} className="space-y-1 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {item.label}
              </span>
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                {item.count}
              </span>
            </div>
            <AnimatedBar
              percent={Math.round((item.count / max) * 100)}
              className={barColor}
            />
          </div>
        ))}
      </div>
    </Card>
  );
}

async function DashboardContent() {
  const user = await requireRole("TECHNICIAN", "ADMIN");
  const data = await getDashboardData(user);

  const kpiCards = [
    {
      label: "Total Tickets",
      value: data.kpis.totalTickets,
      href: "/tickets",
      icon: Inbox,
      tone: "text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-300",
    },
    {
      label: "Open & In Progress",
      value: data.kpis.openCount,
      href: "/tickets?status=IN_PROGRESS",
      icon: Clock,
      tone: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-300",
    },
    {
      label: "Pending (On Hold)",
      value: data.kpis.pendingCount,
      href: "/tickets?status=ON_HOLD",
      icon: PauseCircle,
      tone: "text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-300",
    },
    {
      label: "Resolved & Closed",
      value: data.kpis.resolvedCount,
      href: "/tickets?status=RESOLVED",
      icon: CheckCircle2,
      tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-300",
    },
    {
      label: "SLA Breaches",
      value: data.kpis.slaBreachesCount,
      href: "/tickets?sla=BREACHED",
      icon: AlertOctagon,
      tone: "text-red-600 bg-red-50 dark:bg-red-950/60 dark:text-red-300",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">
          IT Support Operational Dashboard
        </h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Live ticket volumes, SLA compliance ({data.kpis.atRiskCount} currently
          at risk), technician workload, and hardware inventory health.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} href={k.href}>
              <Card className="h-full p-4 transition-colors hover:border-blue-400 dark:hover:border-blue-700">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                    {k.label}
                  </span>
                  <span className={`rounded-lg p-1.5 ${k.tone}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                </div>
                <p className="mt-2 text-2xl font-bold tracking-tight">
                  <CountUp value={k.value} />
                </p>
              </Card>
            </Link>
          );
        })}

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Avg Resolution (30d)
            </span>
            <span className="rounded-lg bg-violet-50 p-1.5 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300">
              <Timer className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight">
            {formatDurationMinutes(data.kpis.avgResolutionMins)}
          </p>
        </Card>
      </div>

      {/* Distribution Bars */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <BarGroup
          title="Active Tickets by Priority"
          items={data.byPriority}
          barColor="bg-orange-500"
        />
        <BarGroup
          title="Active Tickets by Category"
          items={data.byCategory}
          barColor="bg-blue-600"
        />
        <BarGroup
          title="IT Assets by Device Type"
          items={data.assetsByType}
          barColor="bg-indigo-600"
        />
        <BarGroup
          title="IT Assets by Operational Status"
          items={data.assetsByStatus}
          barColor="bg-emerald-600"
        />
      </div>

      {/* Workload + Warranty + Audit */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Technician Workload</h2>
          <table className="mt-3 w-full text-left text-xs">
            <thead className="border-b border-zinc-200 text-zinc-500 dark:border-zinc-800">
              <tr>
                <th className="py-2">Technician</th>
                <th className="py-2 text-right">Active</th>
                <th className="py-2 text-right">Resolved (30d)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {data.workload.map((w) => (
                <tr key={w.id}>
                  <td className="py-2.5 font-medium text-zinc-900 dark:text-zinc-100">
                    <Link
                      href={`/tickets?assignee=${w.id}`}
                      className="hover:text-blue-600 hover:underline"
                    >
                      {w.name}
                    </Link>
                  </td>
                  <td className="py-2.5 text-right font-mono font-semibold">
                    {w.activeCount}
                  </td>
                  <td className="py-2.5 text-right font-mono text-emerald-700 dark:text-emerald-400">
                    {w.resolved30dCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Warranties Expiring ≤ 30 Days
            </h2>
            <Link
              href="/assets?warranty=expiring"
              className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
            >
              View all
            </Link>
          </div>
          {data.expiringAssets.length === 0 ? (
            <p className="mt-3 text-xs text-zinc-500">
              No active asset warranties expiring in the next 30 days.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
              {data.expiringAssets.map((a) => (
                <li
                  key={a.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <div>
                    <Link
                      href={`/assets/${a.id}`}
                      className="font-mono font-semibold text-blue-600 hover:underline dark:text-blue-400"
                    >
                      {a.assetTag}
                    </Link>
                    <p className="text-zinc-600 dark:text-zinc-400">{a.name}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                    {formatCairoDate(a.warrantyEnd)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {data.showGlobalAudit
                ? "Recent Audit Trail"
                : "My Recent Activity"}
            </h2>
            {data.showGlobalAudit ? (
              <Link
                href="/admin/audit"
                className="text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Full log
              </Link>
            ) : null}
          </div>
          <ul className="mt-3 divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
            {data.recentAudits.map((a) => (
              <li key={a.id} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-zinc-800 dark:text-zinc-200">
                    {a.action}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {formatCairoDateTime(a.createdAt)}
                  </span>
                </div>
                <p className="text-zinc-500">
                  {a.user?.name ?? "System"} · {a.entity} #{a.entityId}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent />
    </Suspense>
  );
}
