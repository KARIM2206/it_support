import type { Transition } from "motion/react";

export const MOTION_DURATION = {
  fast: 0.15,
  base: 0.25,
  slow: 0.35,
} as const;

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const MOTION_TRANSITION: Record<
  keyof typeof MOTION_DURATION,
  Transition
> = {
  fast: { duration: MOTION_DURATION.fast, ease: MOTION_EASE },
  base: { duration: MOTION_DURATION.base, ease: MOTION_EASE },
  slow: { duration: MOTION_DURATION.slow, ease: MOTION_EASE },
};
