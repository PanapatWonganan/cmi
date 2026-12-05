"use client";

import * as React from "react";
import {
  ArrowDownUp,
  Building2,
  Download,
  Gauge,
  MoreHorizontal,
  Package,
  Snowflake,
  Truck,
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
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type Period = "week" | "month";
type SortKey = "shipped" | "capacity" | "onTime";

type HubStats = { onTime: number; capacity: number; shipped: number; orders: number };

const hubs: {
  id: string;
  name: string;
  region: string;
  icon: React.ComponentType<{ className?: string }>;
  stats: Record<Period, HubStats>;
}[] = [
  {
    id: "denver",
    name: "Denver Crossdock",
    region: "Mountain",
    icon: Truck,
    stats: {
      week: { onTime: 96, capacity: 81, shipped: 18420, orders: 1240 },
      month: { onTime: 94, capacity: 77, shipped: 76310, orders: 5185 },
    },
  },
  {
    id: "memphis",
    name: "Memphis Cold Chain",
    region: "South",
    icon: Snowflake,
    stats: {
      week: { onTime: 89, capacity: 63, shipped: 15960, orders: 870 },
      month: { onTime: 91, capacity: 69, shipped: 64750, orders: 3602 },
    },
  },
  {
    id: "newark",
    name: "Newark Parcel Hub",
    region: "Northeast",
    icon: Package,
    stats: {
      week: { onTime: 78, capacity: 42, shipped: 11280, orders: 1530 },
      month: { onTime: 82, capacity: 51, shipped: 49905, orders: 6418 },
    },
  },
  {
    id: "fresno",
    name: "Fresno Bulk Yard",
    region: "West",
    icon: Building2,
    stats: {
      week: { onTime: 92, capacity: 34, shipped: 7340, orders: 310 },
      month: { onTime: 90, capacity: 38, shipped: 31120, orders: 1294 },
    },
  },
];

const sortLabels: Record<SortKey, string> = {
  shipped: "Value shipped",
  capacity: "Dock capacity",
  onTime: "On-time rate",
};

const TICKS = 24;

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function CapacityTicks({ value }: { value: number }) {
  const filled = Math.round((value / 100) * TICKS);
  return (
    <div className="flex h-7 flex-1 items-stretch gap-[3px]" aria-hidden>
      {Array.from({ length: TICKS }, (_, i) => (
        <span
          key={i}
          className={cn(
            "min-w-0 flex-1 rounded-full transition-colors duration-300",
            i < filled ? "bg-primary" : "bg-border",
          )}
        />
      ))}
    </div>
  );
}

export default function FulfillmentHubsCard() {
  const [period, setPeriod] = React.useState<Period>("week");
  const [sortBy, setSortBy] = React.useState<SortKey>("shipped");

  const rows = React.useMemo(
    () =>
      hubs
        .map((hub) => ({ ...hub, current: hub.stats[period] }))
        .sort((a, b) => b.current[sortBy] - a.current[sortBy]),
    [period, sortBy],
  );

  const totalShipped = rows.reduce((sum, row) => sum + row.current.shipped, 0);

  return (
    <Card className="mx-auto w-full max-w-3xl shadow-none">
      <CardHeader>
        <CardTitle>Fulfillment hubs</CardTitle>
        <CardDescription>
          {currency.format(totalShipped)} shipped this {period}, sorted by{" "}
          {sortLabels[sortBy].toLowerCase()}
        </CardDescription>
        <CardAction className="flex items-center gap-2">
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[period]}
            onValueChange={([value]) => value && setPeriod(value as Period)}
            aria-label="Reporting period"
            className="hidden sm:flex"
          >
            <ToggleGroupItem value="week" className="px-3">
              Week
            </ToggleGroupItem>
            <ToggleGroupItem value="month" className="px-3">
              Month
            </ToggleGroupItem>
          </ToggleGroup>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon-sm" aria-label="Hub options" />}><MoreHorizontal /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="sm:hidden">Period</DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={period}
                onValueChange={(value) => setPeriod(value as Period)}
                className="sm:hidden"
              >
                <DropdownMenuRadioItem value="week">This week</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="month">This month</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator className="sm:hidden" />
              <DropdownMenuLabel className="flex items-center gap-2">
                <ArrowDownUp className="size-3.5" />
                Sort by
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={sortBy}
                onValueChange={(value) => setSortBy(value as SortKey)}
              >
                {(Object.keys(sortLabels) as SortKey[]).map((key) => (
                  <DropdownMenuRadioItem key={key} value={key}>
                    {sortLabels[key]}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <Download />
                Export report
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>
      <CardContent>
        <TooltipProvider>
          <div className="text-muted-foreground mb-2 hidden grid-cols-[minmax(0,1.4fr)_5rem_minmax(0,2fr)_6.5rem] gap-4 px-3 text-xs font-medium md:grid">
            <span>Hub</span>
            <span>On time</span>
            <span>Dock capacity booked</span>
            <span className="text-right">Shipped</span>
          </div>
          <ul className="flex flex-col gap-2">
            {rows.map((row) => {
              const Icon = row.icon;
              return (
                <li
                  key={row.id}
                  className="bg-muted/40 hover:bg-muted grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 rounded-xl border p-3 transition-colors md:grid-cols-[minmax(0,1.4fr)_5rem_minmax(0,2fr)_6.5rem]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="bg-background flex size-9 shrink-0 items-center justify-center rounded-lg border">
                      <Icon className="text-foreground size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{row.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {row.region} region
                        <span className="md:hidden"> · {row.current.onTime}% on time</span>
                      </p>
                    </div>
                  </div>

                  <div className="hidden items-center gap-1.5 text-sm md:flex">
                    <Gauge className="text-muted-foreground size-4" />
                    <span
                      className={cn(
                        "font-medium tabular-nums",
                        row.current.onTime < 85 && "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {row.current.onTime}%
                    </span>
                  </div>

                  <Tooltip>
                    <TooltipTrigger render={<div tabIndex={0} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.current.capacity} aria-label={`${row.name} dock capacity booked`} className="focus-visible:ring-ring/50 flex min-w-0 items-center gap-3 rounded-md outline-none focus-visible:ring-3 max-md:order-3 max-md:col-span-2" />}><span className="text-muted-foreground w-9 shrink-0 text-xs tabular-nums">
                                                    {row.current.capacity}%
                                                  </span><CapacityTicks value={row.current.capacity} /></TooltipTrigger>
                    <TooltipContent>
                      {row.current.orders.toLocaleString("en-US")} orders across{" "}
                      {row.current.capacity}% of dock slots
                    </TooltipContent>
                  </Tooltip>

                  <p className="text-right text-base font-semibold max-md:order-2">
                    {currency.format(row.current.shipped)}
                  </p>
                </li>
              );
            })}
          </ul>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}
