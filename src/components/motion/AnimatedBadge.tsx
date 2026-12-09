"use client";

import type { ReactNode } from "react";
import { AnimatePresence, m, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";
import { MOTION_TRANSITION } from "./config";

export function AnimatedBadge({
  stateKey,
  pulse = false,
  className,
  children,
}: {
  stateKey: string;
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const reducedMotion = useReducedMotion();

  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.span
        key={stateKey}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={
          pulse && !reducedMotion
            ? {
                opacity: [1, 0.72, 1],
                scale: 1,
                transition: {
                  opacity: {
                    duration: 2.2,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  scale: MOTION_TRANSITION.fast,
                },
              }
            : { opacity: 1, scale: 1, transition: MOTION_TRANSITION.fast }
        }
        exit={{ opacity: 0, scale: 0.95, transition: MOTION_TRANSITION.fast }}
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
          className
        )}
      >
        {children}
      </m.span>
    </AnimatePresence>
  );
}
