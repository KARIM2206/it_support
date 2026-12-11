"use client";

import { m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { MOTION_EASE } from "./config";

export function AnimatedBar({
  percent,
  className,
}: {
  percent: number;
  className?: string;
}) {
  const reducedMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
      <m.div
        initial={reducedMotion ? { scaleX: clamped / 100 } : { scaleX: 0 }}
        whileInView={{ scaleX: clamped / 100 }}
        viewport={{ once: true }}
        transition={{ duration: 0.45, ease: MOTION_EASE }}
        className={cn(
          "h-full w-full origin-left rounded-full bg-blue-600 rtl:origin-right",
          className
        )}
      />
    </div>
  );
}
