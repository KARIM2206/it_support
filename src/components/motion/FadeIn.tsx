"use client";

import { m } from "motion/react";
import { fadeUp } from "./variants";

interface FadeInProps {
  children: React.ReactNode;
  className?: string;
}

export function FadeIn({ children, className }: FadeInProps) {
  return (
    <m.div
      initial="hidden"
      animate="visible"
      variants={fadeUp}
      className={className}
    >
      {children}
    </m.div>
  );
}
