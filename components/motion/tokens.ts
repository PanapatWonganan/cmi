import type { Transition, Variants } from "motion/react"

/** Fast out, gentle settle — the one curve the app uses (design.md §5). */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const

/** Seconds. Nothing in the app animates longer than `slow`. */
export const DURATION = { fast: 0.15, base: 0.24, slow: 0.36 } as const

/** Distance (px) things rise from when they enter. */
export const RISE = 8

/** Delay between siblings in a staggered list. */
export const STAGGER_STEP = 0.03

/** After this many items the rest share the last delay, so long lists never wait. */
export const MAX_STAGGERED = 12

/** Snappy spring for things that follow the pointer or the selection (sidebar pill, badges). */
export const SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 40,
  mass: 0.8,
}

export function staggerDelay(index: number): number {
  return Math.min(index, MAX_STAGGERED) * STAGGER_STEP
}

/** Item that fades in while rising; pair with `staggerContainer` on the parent. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: RISE },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: DURATION.base, ease: EASE_OUT },
  },
}

export function staggerContainer(step = 0.06, delay = 0): Variants {
  return {
    hidden: {},
    visible: { transition: { staggerChildren: step, delayChildren: delay } },
  }
}
