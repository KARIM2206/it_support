"use client";

import type { ReactNode } from "react";
import { m } from "motion/react";
import { MOTION_TRANSITION } from "./config";

export function StaggerList({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function StaggerItem({
  children,
  index = 0,
  animate = true,
  className,
}: {
  children: ReactNode;
  index?: number;
  animate?: boolean;
  className?: string;
}) {
  if (!animate || index >= 20) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        ...MOTION_TRANSITION.fast,
        delay: Math.min(index * 0.025, 0.35),
      }}
      className={className}
    >
      {children}
    </m.div>
  );
}
