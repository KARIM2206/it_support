"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, m } from "motion/react";
import {
  LayoutDashboard,
  Ticket,
  Terminal,
  HardDrive,
  BookOpen,
  Users,
  Sliders,
  FileSearch,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  PlusCircle,
} from "lucide-react";
import type { SessionUser } from "@/lib/session";
import { logoutAction } from "@/server/auth/actions";
import { cn } from "@/lib/utils";
import { MOTION_TRANSITION } from "@/components/motion/config";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Ticket;
  roles: Array<SessionUser["role"]>;
}

const MAIN_NAV: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["TECHNICIAN", "ADMIN"],
  },
  {
    href: "/tickets",
    label: "Tickets",
    icon: Ticket,
    roles: ["USER", "TECHNICIAN", "ADMIN"],
  },
  {
    href: "/troubleshooting",
    label: "Troubleshooting",
    icon: Terminal,
    roles: ["TECHNICIAN", "ADMIN"],
  },
  {
    href: "/assets",
    label: "IT Assets",
    icon: HardDrive,
    roles: ["USER", "TECHNICIAN", "ADMIN"],
  },
  {
    href: "/kb",
    label: "Knowledge Base",
    icon: BookOpen,
    roles: ["USER", "TECHNICIAN", "ADMIN"],
  },
  {
    href: "/users",
    label: "Users & Access",
    icon: Users,
    roles: ["TECHNICIAN", "ADMIN"],
  },
];

const ADMIN_NAV: NavItem[] = [
  {
    href: "/admin/sla",
    label: "SLA Policies",
    icon: Sliders,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/audit",
    label: "Audit Log",
    icon: FileSearch,
    roles: ["ADMIN"],
  },
];

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleMain = MAIN_NAV.filter((item) =>
    item.roles.includes(user.role)
  ).map((item) =>
    item.href === "/assets" && user.role === "USER"
      ? { ...item, label: "My Devices" }
      : item
  );
  const visibleAdmin = ADMIN_NAV.filter((item) =>
    item.roles.includes(user.role)
  );

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="flex flex-1 flex-col justify-between">
      <div className="space-y-6">
        <div className="px-3">
          <Link
            href="/tickets/new"
            onClick={onNavigate}
            className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white shadow-xs transition-colors hover:bg-blue-700"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>New Ticket</span>
          </Link>
        </div>

        <nav aria-label="Main navigation" className="space-y-1 px-2">
          {visibleMain.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {visibleAdmin.length > 0 ? (
          <div className="space-y-1 px-2">
            <p className="px-3 text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
              Administration
            </p>
            <nav aria-label="Admin navigation" className="space-y-1">
              {visibleAdmin.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300"
                        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-zinc-100"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        ) : null}
      </div>

      <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-800/60">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
              {user.role}
            </p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Sign out"
              aria-label="Sign out"
              className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-200 hover:text-zinc-900 focus:ring-2 focus:ring-blue-500 focus:outline-none dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-zinc-200 bg-white lg:flex dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex h-14 items-center gap-2.5 border-b border-zinc-200 px-4 dark:border-zinc-800">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            IT Service Desk
          </span>
        </div>
        <div className="flex flex-1 flex-col pt-4">{renderNavLinks()}</div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden">
            <m.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={MOTION_TRANSITION.fast}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-black/45"
            />
            <m.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={MOTION_TRANSITION.base}
              className="fixed inset-y-0 left-0 z-10 flex w-64 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex h-14 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-sm font-semibold">IT Service Desk</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex flex-1 flex-col pt-4">
                {renderNavLinks(() => setMobileOpen(false))}
              </div>
            </m.aside>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b border-zinc-200 bg-white px-4 lg:hidden dark:border-zinc-800 dark:bg-zinc-900">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-semibold">IT Service Desk</span>
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
            {user.role}
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
