"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { CheckIcon } from "lucide-react"
import { motion } from "motion/react"

import { DURATION, EASE_OUT } from "@/components/motion/tokens"

/**
 * Callout in the respond.io DLS style: borderless tinted box, solid round
 * status mark, body text in the regular foreground colour (design.md §3.2).
 */
const alertVariants = cva(
  "relative flex w-full items-start gap-3 rounded-lg px-4 py-3 text-sm text-foreground",
  {
    variants: {
      tone: {
        neutral: "bg-(--status-neutral-bg)",
        info: "bg-(--status-info-bg)",
        success: "bg-(--status-success-bg)",
        warning: "bg-(--status-warning-bg)",
        danger: "bg-(--status-danger-bg)",
      },
    },
    defaultVariants: {
      tone: "info",
    },
  }
)

type AlertTone = NonNullable<VariantProps<typeof alertVariants>["tone"]>

const MARK_CLASS: Record<AlertTone, string> = {
  neutral: "bg-(--status-neutral-icon)",
  info: "bg-(--status-info-icon)",
  success: "bg-(--status-success-icon)",
  warning: "bg-(--status-warning-icon)",
  danger: "bg-(--status-danger-icon)",
}

interface AlertMarkProps {
  tone: AlertTone
}

function AlertMark({ tone }: AlertMarkProps) {
  return (
    <span
      aria-hidden
      data-slot="alert-mark"
      className={cn(
        "mt-px grid size-5 shrink-0 place-items-center rounded-full text-background",
        MARK_CLASS[tone]
      )}
    >
      {tone === "success" ? (
        <CheckIcon className="size-3.5" strokeWidth={3} />
      ) : (
        <span className="text-xs leading-none font-semibold">!</span>
      )}
    </span>
  )
}

/** DOM handlers whose names Motion reuses with different signatures. */
type MotionConflicts =
  "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"

interface AlertProps
  extends
    Omit<React.ComponentProps<"div">, MotionConflicts>,
    VariantProps<typeof alertVariants> {
  /** Drop the round status mark, e.g. for a very short inline note. */
  hideMark?: boolean
}

function Alert({
  className,
  tone,
  hideMark = false,
  children,
  ...props
}: AlertProps) {
  const resolved: AlertTone = tone ?? "info"
  return (
    <motion.div
      data-slot="alert"
      data-tone={resolved}
      role={resolved === "danger" ? "alert" : "status"}
      className={cn(alertVariants({ tone: resolved }), className)}
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.base, ease: EASE_OUT }}
      {...props}
    >
      {hideMark ? null : <AlertMark tone={resolved} />}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</div>
    </motion.div>
  )
}

function AlertTitle({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="alert-title"
      className={cn("font-medium", className)}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn("[&_a]:underline [&_a]:underline-offset-4", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, alertVariants, type AlertTone }
