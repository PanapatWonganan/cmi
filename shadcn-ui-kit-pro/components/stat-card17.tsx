"use client";

import * as React from "react";
import { CircleAlert, CircleCheck, Pencil } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const SPENT = 6840;
const DAYS_ELAPSED = 22;
const DAYS_IN_CYCLE = 30;
const ALERT_AT = 0.8;
const MIN_LIMIT = 1000;
const MAX_LIMIT = 50000;

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export default function TravelCardLimit() {
  const [limit, setLimit] = React.useState(9000);
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(String(limit));

  const draftValue = Number(draft.replace(/[^0-9]/g, ""));
  const draftError =
    !draft.trim() || Number.isNaN(draftValue)
      ? "Enter an amount."
      : draftValue < MIN_LIMIT || draftValue > MAX_LIMIT
        ? `Choose between ${currency.format(MIN_LIMIT)} and ${currency.format(MAX_LIMIT)}.`
        : null;

  const used = SPENT / limit;
  const remaining = limit - SPENT;
  const dailyAverage = SPENT / DAYS_ELAPSED;
  const projected = Math.round(dailyAverage * DAYS_IN_CYCLE);
  const overPace = projected > limit;
  const status = used >= 1 ? "over" : used >= ALERT_AT ? "alert" : "ok";

  const handleOpenChange = (next: boolean) => {
    if (next) setDraft(String(limit));
    setOpen(next);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (draftError) return;
    setLimit(draftValue);
    setOpen(false);
  };

  return (
    <Card className="mx-auto w-full max-w-lg shadow-none">
      <CardHeader>
        <CardTitle>Travel card limit</CardTitle>
        <CardDescription>Shared by 6 people, resets on Oct 1</CardDescription>
        <CardAction>
          <Popover open={open} onOpenChange={handleOpenChange}>
            <Tooltip>
              <TooltipTrigger render={<PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Edit monthly limit" />} />}><Pencil /></TooltipTrigger>
              <TooltipContent>Edit limit</TooltipContent>
            </Tooltip>
            <PopoverContent align="end" className="w-72">
              <form onSubmit={handleSubmit} className="space-y-4">
                <PopoverHeader>
                  <PopoverTitle>Monthly limit</PopoverTitle>
                  <PopoverDescription>
                    Applies to all cardholders from today.
                  </PopoverDescription>
                </PopoverHeader>
                <Field data-invalid={!!draftError}>
                  <FieldLabel htmlFor="travel-limit" className="sr-only">
                    Limit amount
                  </FieldLabel>
                  <InputGroup>
                    <InputGroupAddon>
                      <InputGroupText>$</InputGroupText>
                    </InputGroupAddon>
                    <InputGroupInput
                      id="travel-limit"
                      inputMode="numeric"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      aria-invalid={!!draftError}
                      autoFocus
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupText>USD</InputGroupText>
                    </InputGroupAddon>
                  </InputGroup>
                  {draftError ? (
                    <FieldError>{draftError}</FieldError>
                  ) : (
                    <FieldDescription>
                      {currency.format(SPENT)} already spent this cycle.
                    </FieldDescription>
                  )}
                </Field>
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" disabled={!!draftError}>
                    Save limit
                  </Button>
                </div>
              </form>
            </PopoverContent>
          </Popover>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
          <p className="font-heading text-3xl font-semibold">
            {currency.format(SPENT)}
            <span className="text-muted-foreground ml-1.5 font-sans text-sm font-normal">
              of {currency.format(limit)}
            </span>
          </p>
          <p
            className={cn(
              "mb-1 flex items-center gap-1 text-sm font-medium",
              status !== "ok" && "text-rose-600 dark:text-rose-400",
            )}
          >
            {status !== "ok" && (
              <CircleAlert className="size-3.5" aria-hidden />
            )}
            {remaining >= 0
              ? `${currency.format(remaining)} left`
              : `${currency.format(-remaining)} over`}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="relative">
            <Progress
              value={Math.min(used, 1) * 100}
              aria-label="Limit used"
              aria-valuetext={`${Math.round(used * 100)}% of limit used`}
              className={cn(
                "h-3 [&>[data-slot=progress-indicator]]:duration-500",
                status === "over" &&
                  "[&>[data-slot=progress-indicator]]:bg-rose-600 dark:[&>[data-slot=progress-indicator]]:bg-rose-400",
              )}
            />
            <div
              className="bg-foreground/40 absolute -top-1 -bottom-1 w-0.5 rounded-full"
              style={{ left: `${ALERT_AT * 100}%` }}
              aria-hidden
            />
          </div>
          <div className="text-muted-foreground relative h-4 text-xs">
            <span>{Math.round(used * 100)}% used</span>
            <span
              className="absolute -translate-x-1/2 max-sm:hidden"
              style={{ left: `${ALERT_AT * 100}%` }}
            >
              Alert at {Math.round(ALERT_AT * 100)}%
            </span>
            <span className="absolute right-0">{currency.format(limit)}</span>
          </div>
        </div>
      </CardContent>
      <CardFooter className="grid grid-cols-3 gap-4 border-t text-sm">
        <div>
          <p className="text-muted-foreground text-xs">Daily average</p>
          <p className="font-medium tabular-nums">
            {currency.format(dailyAverage)}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Projected</p>
          <p className="flex items-center gap-1 font-medium tabular-nums">
            {currency.format(projected)}
            {overPace ? (
              <CircleAlert
                className="size-3.5 text-rose-600 dark:text-rose-400"
                aria-label="Above limit"
              />
            ) : (
              <CircleCheck
                className="size-3.5 text-green-600 dark:text-green-400"
                aria-label="Within limit"
              />
            )}
          </p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Days left</p>
          <p className="font-medium tabular-nums">
            {DAYS_IN_CYCLE - DAYS_ELAPSED} of {DAYS_IN_CYCLE}
          </p>
        </div>
      </CardFooter>
    </Card>
  );
}
