"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type Direction = "in" | "out";
type Filter = "all" | Direction;

const transfers: {
  id: string;
  name: string;
  direction: Direction;
  amount: number;
  time: string;
  method: string;
}[] = [
  {
    id: "t1",
    name: "Priya Raman",
    direction: "in",
    amount: 1280,
    time: "09:12",
    method: "Instant",
  },
  {
    id: "t2",
    name: "Northwind Rentals",
    direction: "out",
    amount: 2150,
    time: "11:40",
    method: "SEPA",
  },
  {
    id: "t3",
    name: "Lucas Moreau",
    direction: "in",
    amount: 345.5,
    time: "13:05",
    method: "Instant",
  },
  {
    id: "t4",
    name: "Harbor Utilities",
    direction: "out",
    amount: 186.2,
    time: "15:27",
    method: "Direct debit",
  },
  {
    id: "t5",
    name: "Sofia Lindqvist",
    direction: "in",
    amount: 920,
    time: "17:58",
    method: "Wire",
  },
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

export default function StatCard14() {
  const [filter, setFilter] = React.useState<Filter>("all");

  const visible = transfers.filter(
    (t) => filter === "all" || t.direction === filter,
  );
  const net = transfers.reduce(
    (sum, t) => sum + (t.direction === "in" ? t.amount : -t.amount),
    0,
  );
  const visibleTotal = visible.reduce(
    (sum, t) => sum + (t.direction === "in" ? t.amount : -t.amount),
    0,
  );

  return (
    <div className="flex w-full items-center justify-center p-4 sm:p-10">
      <Card className="mx-auto w-full max-w-md shadow-none">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">
            Today&apos;s Transfers
          </CardTitle>
          <CardDescription>
            Net flow{" "}
            <span
              className={cn(
                "font-medium",
                net >= 0
                  ? "text-green-600 dark:text-green-400"
                  : "text-rose-600 dark:text-rose-400",
              )}
            >
              {net >= 0 ? "+" : "-"}
              {currency.format(Math.abs(net))}
            </span>{" "}
            across {transfers.length} transfers
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
            <TabsList className="w-full">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="in">Received</TabsTrigger>
              <TabsTrigger value="out">Sent</TabsTrigger>
            </TabsList>
          </Tabs>
          <ul className="-mx-2 space-y-1" aria-live="polite">
            {visible.map((t) => {
              const incoming = t.direction === "in";
              return (
                <li key={t.id}>
                  <Button
                    variant="ghost"
                    className="h-auto w-full justify-start gap-3 rounded-xl px-2 py-2.5 text-left font-normal"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "h-10 w-1 shrink-0 rounded-full",
                        incoming
                          ? "bg-green-600 dark:bg-green-400"
                          : "bg-rose-600 dark:bg-rose-400",
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">
                        <span className="text-muted-foreground font-normal">
                          {incoming ? "From " : "To "}
                        </span>
                        {t.name}
                      </span>
                      <span className="text-muted-foreground block text-xs">
                        Today, {t.time} · {t.method}
                      </span>
                    </span>
                    <Badge
                      variant="outline"
                      className={cn(
                        "h-6 gap-1 px-2 tabular-nums",
                        incoming
                          ? "text-green-600 dark:text-green-400"
                          : "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {incoming ? <ArrowDownLeft /> : <ArrowUpRight />}
                      {incoming ? "+" : "-"}
                      {currency.format(t.amount)}
                    </Badge>
                  </Button>
                </li>
              );
            })}
          </ul>
        </CardContent>
        <CardFooter className="justify-between border-t text-sm">
          <span className="text-muted-foreground">
            {filter === "all" ? "Net" : filter === "in" ? "Received" : "Sent"}:{" "}
            <span className="text-foreground font-medium tabular-nums">
              {visibleTotal >= 0 ? "+" : "-"}
              {currency.format(Math.abs(visibleTotal))}
            </span>
          </span>
          <Button variant="ghost" size="sm" className="-mr-2">
            View all
            <ChevronRight />
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
