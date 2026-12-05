"use client";

import * as React from "react";
import {
  Download,
  FileText,
  MoreHorizontal,
  TrendingDown,
  TrendingUp,
} from "lucide-react";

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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Period = "month" | "quarter";

type Channel = {
  key: string;
  label: string;
  fill: string;
  amount: Record<Period, number>;
  change: Record<Period, number>;
};

const channels: Channel[] = [
  {
    key: "online",
    label: "Online store",
    fill: "bg-primary",
    amount: { month: 54000, quarter: 151200 },
    change: { month: 8.4, quarter: 12.1 },
  },
  {
    key: "marketplaces",
    label: "Marketplaces",
    fill: "bg-primary/55",
    amount: { month: 38400, quarter: 118800 },
    change: { month: 3.2, quarter: 5.6 },
  },
  {
    key: "retail",
    label: "Retail stores",
    fill: "bg-primary/25",
    amount: { month: 16800, quarter: 54000 },
    change: { month: -2.7, quarter: -1.4 },
  },
  {
    key: "wholesale",
    label: "Wholesale",
    fill: "bg-muted bg-[repeating-linear-gradient(135deg,var(--border)_0_4px,transparent_4px_10px)] ring-1 ring-inset ring-border",
    amount: { month: 10800, quarter: 36000 },
    change: { month: 1.1, quarter: -0.6 },
  },
];

const periodLabel: Record<Period, string> = {
  month: "vs. last month",
  quarter: "vs. last quarter",
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function Change({ value, className }: { value: number; className?: string }) {
  const up = value >= 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-xs font-medium tabular-nums",
        up
          ? "text-green-600 dark:text-green-400"
          : "text-rose-600 dark:text-rose-400",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden />
      {up ? "+" : ""}
      {value.toFixed(1)}%
    </span>
  );
}

export default function SalesByChannelCard() {
  const [period, setPeriod] = React.useState<Period>("month");
  const [active, setActive] = React.useState<string | null>(null);

  const total = channels.reduce((sum, c) => sum + c.amount[period], 0);
  const rows = channels.map((c) => ({
    ...c,
    value: c.amount[period],
    share: (c.amount[period] / total) * 100,
  }));

  const columns = rows.map((r) => `minmax(5.75rem, ${r.share}fr)`).join(" ");

  return (
    <Card className="mx-auto w-full max-w-3xl shadow-none">
      <CardHeader>
        <CardTitle>Sales by channel</CardTitle>
        <CardDescription>
          <span className="text-foreground font-medium">
            {currency.format(total)}
          </span>{" "}
          gross sales this {period}
        </CardDescription>
        <CardAction className="flex items-center gap-2">
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[period]}
            onValueChange={([v]) => v && setPeriod(v as Period)}
            aria-label="Select period"
            className="hidden sm:flex"
          >
            <ToggleGroupItem value="month" className="px-3">
              Month
            </ToggleGroupItem>
            <ToggleGroupItem value="quarter" className="px-3">
              Quarter
            </ToggleGroupItem>
          </ToggleGroup>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon-sm" aria-label="More options" />}><MoreHorizontal /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <FileText />
                Open full report
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Download />
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-5">
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[period]}
          onValueChange={([v]) => v && setPeriod(v as Period)}
          aria-label="Select period"
          className="w-full sm:hidden"
        >
          <ToggleGroupItem value="month" className="flex-1">
            Month
          </ToggleGroupItem>
          <ToggleGroupItem value="quarter" className="flex-1">
            Quarter
          </ToggleGroupItem>
        </ToggleGroup>

        {/* Desktop: columns aligned with their bar segment */}
        <ul
          className="hidden gap-2 sm:grid"
          style={{ gridTemplateColumns: columns }}
          onMouseLeave={() => setActive(null)}
        >
          {rows.map((r) => {
            const dimmed = active !== null && active !== r.key;
            return (
              <li key={r.key} className="min-w-0">
                <Button
                  variant="ghost"
                  onMouseEnter={() => setActive(r.key)}
                  onFocus={() => setActive(r.key)}
                  onBlur={() => setActive(null)}
                  aria-label={`${r.label}: ${currency.format(r.value)}, ${Math.round(r.share)}% of sales`}
                  className={cn(
                    "group/col h-auto w-full flex-col items-stretch justify-start gap-0 rounded-2xl border-0 p-0 text-left font-normal whitespace-normal transition-opacity hover:bg-transparent dark:hover:bg-transparent",
                    dimmed && "opacity-40",
                  )}
                >
                  <span className="text-muted-foreground truncate text-sm">
                    {r.label}
                  </span>
                  <span className="mt-1 truncate text-lg font-semibold">
                    {currency.format(r.value)}
                  </span>
                  <span className="border-border mt-2 ml-px h-14 border-l border-dashed" />
                  <span
                    className={cn(
                      "h-14 w-full rounded-2xl transition-transform group-hover/col:scale-y-105",
                      r.fill,
                    )}
                  />
                  <span className="mt-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <span className="text-sm font-medium tabular-nums">
                      {Math.round(r.share)}%
                    </span>
                    <Change
                      value={r.change[period]}
                      className={cn(
                        "opacity-0 transition-opacity group-hover/col:opacity-100 group-focus-visible/col:opacity-100",
                        active === r.key && "opacity-100",
                      )}
                    />
                  </span>
                </Button>
              </li>
            );
          })}
        </ul>

        {/* Mobile: stacked bar plus legend list */}
        <div className="space-y-4 sm:hidden">
          <div className="flex h-10 gap-1">
            {rows.map((r) => (
              <span
                key={r.key}
                className={cn("h-full rounded-lg", r.fill)}
                style={{ width: `${r.share}%` }}
              />
            ))}
          </div>
          <ul className="divide-y">
            {rows.map((r) => (
              <li key={r.key} className="flex items-center gap-3 py-2.5">
                <span className={cn("size-3 shrink-0 rounded-sm", r.fill)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{r.label}</span>
                  <Change value={r.change[period]} />
                </span>
                <span className="text-right">
                  <span className="block text-sm font-semibold tabular-nums">
                    {currency.format(r.value)}
                  </span>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {Math.round(r.share)}%
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-muted-foreground hidden text-xs sm:block">
          Hover a channel to see its change {periodLabel[period]}.
        </p>
      </CardContent>
    </Card>
  );
}
