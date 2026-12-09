"use client";

import type { ReactNode } from "react";
import { AnimatePresence, m } from "motion/react";
import { MOTION_TRANSITION } from "./config";

export function Collapse({
  open,
  children,
  className,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <m.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={MOTION_TRANSITION.fast}
          className={className}
        >
          {children}
        </m.div>
      ) : null}
    </AnimatePresence>
  );
}
