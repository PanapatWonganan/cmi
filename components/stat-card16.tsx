"use client";

import * as React from "react";
import { TrendingDown, TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type CategoryKey = "compute" | "database" | "storage" | "network" | "other";

const categories: { key: CategoryKey; label: string; color: string }[] = [
  { key: "compute", label: "Compute", color: "bg-chart-5 dark:bg-chart-1" },
  {
    key: "database",
    label: "Managed databases",
    color: "bg-chart-4 dark:bg-chart-2",
  },
  {
    key: "storage",
    label: "Object storage",
    color: "bg-chart-3 dark:bg-chart-3",
  },
  {
    key: "network",
    label: "Network egress",
    color: "bg-chart-2 dark:bg-chart-4",
  },
  { key: "other", label: "Everything else", color: "bg-muted-foreground/30" },
];

const months = [
  {
    value: "2026-07",
    label: "July",
    spend: {
      compute: 4120,
      database: 1860,
      storage: 940,
      network: 610,
      other: 720,
    },
  },
  {
    value: "2026-08",
    label: "August",
    spend: {
      compute: 4380,
      database: 1910,
      storage: 1020,
      network: 740,
      other: 690,
    },
  },
  {
    value: "2026-09",
    label: "September",
    spend: {
      compute: 4615,
      database: 1985,
      storage: 1065,
      network: 525,
      other: 760,
    },
  },
] satisfies {
  value: string;
  label: string;
  spend: Record<CategoryKey, number>;
}[];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const sum = (spend: Record<CategoryKey, number>) =>
  Object.values(spend).reduce((total, value) => total + value, 0);

export default function CloudSpendCard() {
  const [month, setMonth] = React.useState("2026-09");
  const [active, setActive] = React.useState<CategoryKey | null>(null);

  const index = months.findIndex((m) => m.value === month);
  const current = months[index];
  const previous = index > 0 ? months[index - 1] : null;

  const total = sum(current.spend);
  const change = previous
    ? ((total - sum(previous.spend)) / sum(previous.spend)) * 100
    : null;
  const focus = active ? categories.find((c) => c.key === active) : null;

  return (
    <Card className="mx-auto w-full max-w-md shadow-none">
      <CardHeader>
        <CardTitle>Cloud spend</CardTitle>
        <CardDescription>Costs by service, billed monthly</CardDescription>
        <CardAction>
          <Select value={month} onValueChange={(v) => v && setMonth(v)}>
            <SelectTrigger size="sm" aria-label="Billing month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} align="end">
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label} 2026
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-1">
          <div className="flex items-end justify-between gap-3">
            <p className="font-heading text-3xl font-semibold">
              {currency.format(focus ? current.spend[focus.key] : total)}
            </p>
            {change !== null && !focus && (
              <span
                className={cn(
                  "mb-1 inline-flex items-center gap-1 text-xs font-medium",
                  change <= 0
                    ? "text-green-600 dark:text-green-400"
                    : "text-rose-600 dark:text-rose-400",
                )}
              >
                {change <= 0 ? (
                  <TrendingDown className="size-3.5" />
                ) : (
                  <TrendingUp className="size-3.5" />
                )}
                {change > 0 ? "+" : ""}
                {change.toFixed(1)}% vs {previous?.label}
              </span>
            )}
          </div>
          <p className="text-muted-foreground text-xs">
            {focus
              ? `${focus.label} in ${current.label}`
              : `Total billed in ${current.label}`}
          </p>
        </div>

        <div
          className="flex h-8 w-full gap-1"
          role="img"
          aria-label={`Spend split for ${current.label}: ${categories
            .map(
              (c) =>
                `${c.label} ${Math.round((current.spend[c.key] / total) * 100)}%`,
            )
            .join(", ")}`}
        >
          {categories.map((c) => (
            <div
              key={c.key}
              onMouseEnter={() => setActive(c.key)}
              onMouseLeave={() => setActive(null)}
              className={cn(
                "h-full min-w-1.5 rounded-md transition-[opacity,flex-grow] duration-300",
                c.color,
                active && active !== c.key && "opacity-30",
              )}
              style={{ flexGrow: current.spend[c.key] }}
            />
          ))}
        </div>

        <ul className="-mx-2 space-y-0.5">
          {categories.map((c) => {
            const value = current.spend[c.key];
            const share = (value / total) * 100;
            return (
              <li key={c.key}>
                <Button
                  variant="ghost"
                  onMouseEnter={() => setActive(c.key)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(c.key)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    "h-auto w-full justify-start gap-3 rounded-lg px-2 py-1.5 text-left font-normal transition-[background-color,opacity]",
                    active === c.key && "bg-muted",
                    active && active !== c.key && "opacity-50",
                  )}
                >
                  <span
                    className={cn("size-2.5 shrink-0 rounded-sm", c.color)}
                  />
                  <span className="flex-1 truncate">{c.label}</span>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {currency.format(value)}
                  </span>
                  <span className="w-10 text-right font-medium tabular-nums">
                    {Math.round(share)}%
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
