import Link from "next/link";
import { FadeIn } from "@/components/motion/FadeIn";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <FadeIn className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <p className="text-xs font-medium tracking-wider text-zinc-500 uppercase">
          Phase 0 · Foundations
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          IT Service Desk
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Internal ticketing, SLA tracking, troubleshooting documentation, IT
          asset inventory, and knowledge base.
        </p>
        <div className="mt-6 flex items-center gap-4 text-sm">
          <Link
            href="/api/health"
            className="inline-flex items-center rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Check API &amp; DB Health
          </Link>
        </div>
      </FadeIn>
    </main>
  );
}
