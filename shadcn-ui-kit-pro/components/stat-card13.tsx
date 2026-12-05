"use client";

import * as React from "react";
import {
  BellRing,
  Briefcase,
  Download,
  Handshake,
  MoreVertical,
  Pin,
  TrendingDown,
  TrendingUp,
  UserRoundSearch,
  Workflow,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Period = "7d" | "30d" | "90d";

const periodLabel: Record<Period, string> = {
  "7d": "previous 7 days",
  "30d": "previous 30 days",
  "90d": "previous quarter",
};

type Metric = {
  value: string;
  change: string;
  trend: "up" | "down" | "neutral";
  note: string;
};

const metrics: {
  key: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  data: Record<Period, Metric>;
}[] = [
  {
    key: "roles",
    title: "Open Roles",
    icon: Briefcase,
    data: {
      "7d": { value: "18", change: "+3", trend: "up", note: "5 urgent" },
      "30d": { value: "18", change: "+6", trend: "up", note: "5 urgent" },
      "90d": { value: "18", change: "-2", trend: "down", note: "5 urgent" },
    },
  },
  {
    key: "applicants",
    title: "Applicants",
    icon: UserRoundSearch,
    data: {
      "7d": { value: "1,148", change: "+9.2%", trend: "up", note: "64 per role" },
      "30d": { value: "4,906", change: "+17%", trend: "up", note: "272 per role" },
      "90d": { value: "13,420", change: "-4.1%", trend: "down", note: "745 per role" },
    },
  },
  {
    key: "acceptance",
    title: "Offer Acceptance",
    icon: Handshake,
    data: {
      "7d": { value: "86%", change: "+4.5%", trend: "up", note: "6 of 7 offers" },
      "30d": { value: "79%", change: "-2.8%", trend: "down", note: "19 of 24 offers" },
      "90d": { value: "82%", change: "+1.6%", trend: "up", note: "51 of 62 offers" },
    },
  },
  {
    key: "pipelines",
    title: "Active Pipelines",
    icon: Workflow,
    data: {
      "7d": { value: "14", change: "4 on hold", trend: "neutral", note: "of 18 roles" },
      "30d": { value: "14", change: "4 on hold", trend: "neutral", note: "of 18 roles" },
      "90d": { value: "14", change: "4 on hold", trend: "neutral", note: "of 18 roles" },
    },
  },
];

export default function StatCard13() {
  const [period, setPeriod] = React.useState<Period>("30d");

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-base font-semibold">Hiring overview</h2>
          <p className="text-muted-foreground text-sm">
            Compared with the {periodLabel[period]}
          </p>
        </div>
        <ToggleGroup
          variant="outline"
          size="sm"
          value={[period]}
          onValueChange={([v]) => v && setPeriod(v as Period)}
          aria-label="Comparison period"
        >
          <ToggleGroupItem value="7d">7 days</ToggleGroupItem>
          <ToggleGroupItem value="30d">30 days</ToggleGroupItem>
          <ToggleGroupItem value="90d">Quarter</ToggleGroupItem>
        </ToggleGroup>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => {
          const m = metric.data[period];
          const TrendIcon = m.trend === "down" ? TrendingDown : TrendingUp;
          return (
            <Card key={metric.key} className="gap-3 shadow-none">
              <CardHeader className="items-center">
                <CardTitle className="flex items-center gap-2.5 text-sm font-medium">
                  <span className="bg-muted flex size-8 items-center justify-center rounded-lg border">
                    <metric.icon className="text-foreground size-4" />
                  </span>
                  {metric.title}
                </CardTitle>
                <CardAction>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${metric.title} options`} />}><MoreVertical /></DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem>
                        <Pin /> Pin to overview
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <BellRing /> Set alert
                      </DropdownMenuItem>
                      <DropdownMenuItem>
                        <Download /> Export CSV
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardAction>
              </CardHeader>
              <CardContent>
                <div className="bg-muted/60 rounded-xl px-4 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-3xl font-semibold tracking-tight">
                      {m.value}
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "bg-background h-6 px-2",
                        m.trend === "up" && "text-green-600 dark:text-green-400",
                        m.trend === "down" && "text-rose-600 dark:text-rose-400",
                        m.trend === "neutral" && "text-muted-foreground",
                      )}
                    >
                      {m.trend !== "neutral" && <TrendIcon />}
                      {m.change}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">{m.note}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
