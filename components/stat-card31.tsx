"use client";

import * as React from "react";
import {
  Check,
  Copy,
  Download,
  Eye,
  FileText,
  History,
  MoreHorizontal,
  Share2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type Stage = {
  name: string;
  done: number;
  total: number;
};

const stages: Stage[] = [
  { name: "Line parsing", done: 42, total: 42 },
  { name: "HS code mapping", done: 42, total: 42 },
  { name: "Duty calculation", done: 27, total: 42 },
  { name: "Broker sign-off", done: 0, total: 1 },
];

const details = [
  { label: "Received", value: "28 Sep 2026" },
  { label: "Owner", value: "Marco D., Freight lead" },
  { label: "Port of entry", value: "Rotterdam, NL" },
];

const totalChecks = stages.reduce((sum, s) => sum + s.total, 0);
const doneChecks = stages.reduce((sum, s) => sum + s.done, 0);
const percent = Math.round((doneChecks / totalChecks) * 100);
const currentIndex = stages.findIndex((s) => s.done < s.total);

const stageStateOf = (index: number) =>
  stages[index].done === stages[index].total
    ? "Complete"
    : index === currentIndex
      ? "In progress"
      : "Queued";

export default function CustomsFileCard() {
  const [selected, setSelected] = React.useState(currentIndex);

  return (
    <Card className="mx-auto w-full max-w-md shadow-none">
      <CardHeader>
        <CardTitle className="text-lg">Customs clearance</CardTitle>
        <CardDescription>Inbound shipment ROT-4471</CardDescription>
        <CardAction>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="File options" />}><MoreHorizontal /></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Share2 />
                Share with broker
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Copy />
                Copy reference
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>
                <History />
                Version history
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center gap-3 rounded-xl border p-3">
          <span className="bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-md border">
            <FileText className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">
              Bill_of_Lading_ROT-4471.pdf
            </div>
            <div className="text-muted-foreground text-xs">
              PDF, 2.4 MB, 6 pages
            </div>
          </div>
          <div className="flex shrink-0 items-center">
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Preview file" />}><Eye /></TooltipTrigger>
              <TooltipContent>Preview</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Download file" />}><Download /></TooltipTrigger>
              <TooltipContent>Download</TooltipContent>
            </Tooltip>
          </div>
        </div>

        <dl className="divide-y text-sm">
          {details.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-4 py-2.5"
            >
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className="truncate text-right font-medium">{row.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <span className="font-heading text-base font-medium">
              Compliance check
            </span>
            <span className="text-muted-foreground text-sm tabular-nums">
              {percent}% complete
            </span>
          </div>

          <Tabs
            value={String(selected)}
            onValueChange={(value) => setSelected(Number(value))}
            className="gap-3"
          >
            <TabsList
              variant="line"
              aria-label="Clearance stages"
              className="grid w-full grid-cols-4 gap-1.5 p-0 group-data-horizontal/tabs:h-auto"
            >
              {stages.map((s, i) => (
                <TabsTrigger
                  key={s.name}
                  value={String(i)}
                  aria-label={`${s.name}: ${s.done} of ${s.total}`}
                  onMouseEnter={() => setSelected(i)}
                  className="group/stage h-auto rounded-full px-0 py-1.5 after:hidden"
                >
                  <Progress
                    value={(s.done / s.total) * 100}
                    className="outline-ring h-2 outline-offset-2 transition-[outline] group-data-[state=active]/stage:outline-2"
                  />
                </TabsTrigger>
              ))}
            </TabsList>

            {stages.map((s, i) => {
              const state = stageStateOf(i);
              return (
                <TabsContent
                  key={s.name}
                  value={String(i)}
                  className="bg-muted/60 flex items-center gap-3 rounded-lg border px-3 py-2.5"
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border",
                      state === "Complete"
                        ? "bg-primary text-primary-foreground border-transparent"
                        : "bg-background",
                    )}
                  >
                    {state === "Complete" ? (
                      <Check className="size-3.5" />
                    ) : state === "In progress" ? (
                      <Spinner className="size-3.5" />
                    ) : (
                      <span className="text-muted-foreground text-xs font-medium">
                        {i + 1}
                      </span>
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">
                      Step {i + 1}: {s.name}
                    </div>
                    <div className="text-muted-foreground text-xs tabular-nums">
                      {s.total === 1
                        ? s.done === 1
                          ? "Approved"
                          : "Waiting for previous steps"
                        : `${s.done} of ${s.total} line items checked`}
                    </div>
                  </div>
                  <Badge variant="outline">{state}</Badge>
                </TabsContent>
              );
            })}
          </Tabs>
        </div>
      </CardContent>
    </Card>
  );
}
