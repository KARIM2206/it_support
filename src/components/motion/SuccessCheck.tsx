"use client";

import { m } from "motion/react";
import { Check } from "lucide-react";
import { MOTION_TRANSITION } from "./config";

export function SuccessCheck({ label = "Saved" }: { label?: string }) {
  return (
    <m.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={MOTION_TRANSITION.fast}
      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
    >
      <Check className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </m.div>
  );
}
