"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";
import { MOTION_TRANSITION } from "@/components/motion/config";

export default function AppTemplate({ children }: { children: ReactNode }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={MOTION_TRANSITION.fast}
    >
      {children}
    </m.div>
  );
}
