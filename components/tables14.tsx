"use client";

import * as React from "react";
import {
  type ColumnDef,
  type RowSelectionState,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDownUp,
  Ban,
  CheckCheck,
  Download,
  Inbox,
  ListChecks,
  ListFilter,
  MessageSquare,
  MoreHorizontal,
  Repeat,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarGroup } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type Status = "queued" | "review" | "progress" | "delivered" | "cancelled";
type Billing = "recurring" | "paused" | "one-off";

type Request = {
  id: string;
  client: string;
  service: string;
  value: number;
  created: string;
  due?: string;
  status: Status;
  note?: { author: string; text: string; at: string };
  assignees: string[];
  tasks: number;
  comments: number;
  billing: Billing;
  retainer: boolean;
};

const team: Record<string, { name: string; initials: string }> = {
  ev: { name: "Elif Varol", initials: "EV" },
  mk: { name: "Marcus Kent", initials: "MK" },
  sn: { name: "Sofia Nunes", initials: "SN" },
  dt: { name: "Dev Thakur", initials: "DT" },
};

const initialRequests: Request[] = [
  {
    id: "REQ-318",
    client: "Lantern Bakery",
    service: "Seasonal menu illustrations",
    value: 680,
    created: "2026-09-29",
    due: "2026-10-14",
    status: "queued",
    note: {
      author: "Oona P.",
      text: "Could we add a pumpkin bread card as well?",
      at: "2026-10-02T15:10:00Z",
    },
    assignees: ["ev", "sn"],
    tasks: 4,
    comments: 3,
    billing: "recurring",
    retainer: true,
  },
  {
    id: "REQ-317",
    client: "Vector Freight",
    service: "Investor deck refresh",
    value: 1450,
    created: "2026-09-27",
    status: "queued",
    note: {
      author: "Hugo L.",
      text: "Q3 numbers are in the shared folder now.",
      at: "2026-10-01T09:40:00Z",
    },
    assignees: [],
    tasks: 11,
    comments: 2,
    billing: "one-off",
    retainer: false,
  },
  {
    id: "REQ-316",
    client: "Moss & Mortar",
    service: "Weekly newsletter copy",
    value: 220,
    created: "2026-09-25",
    due: "2026-10-09",
    status: "queued",
    assignees: ["mk"],
    tasks: 2,
    comments: 0,
    billing: "recurring",
    retainer: true,
  },
  {
    id: "REQ-315",
    client: "Polar Kitchenware",
    service: "Product page rewrite (6 SKUs)",
    value: 540,
    created: "2026-09-22",
    status: "queued",
    note: {
      author: "Oona P.",
      text: "Please keep the tone playful but short.",
      at: "2026-09-30T13:25:00Z",
    },
    assignees: [],
    tasks: 6,
    comments: 5,
    billing: "paused",
    retainer: false,
  },
  {
    id: "REQ-314",
    client: "Quarry Climbing Gym",
    service: "Membership launch video",
    value: 2300,
    created: "2026-09-18",
    due: "2026-10-20",
    status: "review",
    note: {
      author: "Ines R.",
      text: "Second cut looks great, minor music tweak.",
      at: "2026-10-03T11:05:00Z",
    },
    assignees: ["dt", "ev"],
    tasks: 9,
    comments: 8,
    billing: "one-off",
    retainer: false,
  },
  {
    id: "REQ-313",
    client: "Northgate Dental",
    service: "Google Ads copy set",
    value: 310,
    created: "2026-09-15",
    status: "review",
    assignees: ["sn"],
    tasks: 3,
    comments: 1,
    billing: "recurring",
    retainer: true,
  },
  {
    id: "REQ-312",
    client: "Atelier Rhone",
    service: "Brand identity system",
    value: 4200,
    created: "2026-09-10",
    due: "2026-11-02",
    status: "progress",
    note: {
      author: "Ines R.",
      text: "We prefer the serif direction from round two.",
      at: "2026-10-02T17:50:00Z",
    },
    assignees: ["ev", "mk", "dt"],
    tasks: 14,
    comments: 12,
    billing: "one-off",
    retainer: true,
  },
  {
    id: "REQ-311",
    client: "Kettle Coffee Co",
    service: "Social calendar (October)",
    value: 390,
    created: "2026-09-08",
    status: "progress",
    assignees: ["sn"],
    tasks: 7,
    comments: 4,
    billing: "recurring",
    retainer: true,
  },
  {
    id: "REQ-310",
    client: "Brightside Clinic",
    service: "Patient onboarding emails",
    value: 820,
    created: "2026-09-01",
    status: "delivered",
    assignees: ["mk"],
    tasks: 5,
    comments: 6,
    billing: "one-off",
    retainer: false,
  },
  {
    id: "REQ-309",
    client: "Harbor Yoga",
    service: "Studio photography",
    value: 560,
    created: "2026-08-26",
    status: "cancelled",
    assignees: [],
    tasks: 1,
    comments: 0,
    billing: "paused",
    retainer: false,
  },
];

const statusMeta: Record<
  Status,
  { label: string; dot: string; className?: string }
> = {
  queued: { label: "Queued", dot: "bg-muted-foreground" },
  review: { label: "In review", dot: "bg-chart-2" },
  progress: { label: "In progress", dot: "bg-primary" },
  delivered: {
    label: "Delivered",
    dot: "bg-green-600 dark:bg-green-400",
    className: "text-green-600 dark:text-green-400",
  },
  cancelled: {
    label: "Cancelled",
    dot: "bg-rose-600 dark:bg-rose-400",
    className: "text-rose-600 dark:text-rose-400",
  },
};

const statuses: Status[] = [
  "queued",
  "review",
  "progress",
  "delivered",
  "cancelled",
];

const billingLabel: Record<Billing, string> = {
  recurring: "Recurring",
  paused: "Recurring paused",
  "one-off": "One-off",
};

type Tab = Status | "all";
type SortKey = "newest" | "oldest" | "value" | "tasks";

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "value", label: "Highest value" },
  { value: "tasks", label: "Most open tasks" },
];

const sortState: Record<SortKey, { id: string; desc: boolean }> = {
  newest: { id: "created", desc: true },
  oldest: { id: "created", desc: false },
  value: { id: "value", desc: true },
  tasks: { id: "tasks", desc: true },
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

const formatStamp = (value: string) =>
  new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

const columns: ColumnDef<Request>[] = [
  { accessorKey: "status", filterFn: "equals" },
  { accessorKey: "created" },
  { accessorKey: "value" },
  { accessorKey: "tasks" },
  { accessorKey: "billing" },
  { id: "unassigned", accessorFn: (row) => row.assignees.length === 0 },
];

function Meta({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-1.5">{children}</span>;
}

export default function ClientRequestsList() {
  const [requests, setRequests] = React.useState(initialRequests);
  const [tab, setTab] = React.useState<Tab>("queued");
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [query, setQuery] = React.useState("");
  const [billingFilter, setBillingFilter] = React.useState<Billing[]>([]);
  const [unassignedOnly, setUnassignedOnly] = React.useState(false);
  const [sortKey, setSortKey] = React.useState<SortKey>("newest");

  const globalFilter = React.useMemo(
    () => ({ query, billing: billingFilter }),
    [query, billingFilter],
  );
  const sorting = React.useMemo(() => [sortState[sortKey]], [sortKey]);

  const columnFilters = React.useMemo(() => {
    const filters: { id: string; value: unknown }[] = [];
    if (tab !== "all") filters.push({ id: "status", value: tab });
    if (unassignedOnly) filters.push({ id: "unassigned", value: true });
    return filters;
  }, [tab, unassignedOnly]);

  const table = useReactTable({
    data: requests,
    columns,
    state: {
      rowSelection,
      columnFilters,
      globalFilter,
      sorting,
    },
    getRowId: (row) => row.id,
    onRowSelectionChange: setRowSelection,
    globalFilterFn: (
      row,
      _id,
      value: { query: string; billing: Billing[] },
    ) => {
      const r = row.original;
      if (value.billing.length && !value.billing.includes(r.billing))
        return false;
      const needle = value.query.trim().toLowerCase();
      if (!needle) return true;
      return [r.client, r.service, r.id].some((field) =>
        field.toLowerCase().includes(needle),
      );
    },
    getColumnCanGlobalFilter: () => true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const selectedIds = Object.keys(rowSelection);
  const activeFilterCount = billingFilter.length + (unassignedOnly ? 1 : 0);
  const openValue = requests
    .filter((r) => r.status !== "delivered" && r.status !== "cancelled")
    .reduce((sum, r) => sum + r.value, 0);

  const countFor = (value: Tab) =>
    value === "all"
      ? requests.length
      : requests.filter((r) => r.status === value).length;

  const updateStatus = (ids: string[], status: Status) => {
    setRequests((prev) =>
      prev.map((r) => (ids.includes(r.id) ? { ...r, status } : r)),
    );
    setRowSelection({});
  };

  const remove = (ids: string[]) => {
    setRequests((prev) => prev.filter((r) => !ids.includes(r.id)));
    setRowSelection({});
  };

  const toggleAssignee = (id: string, member: string) =>
    setRequests((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              assignees: r.assignees.includes(member)
                ? r.assignees.filter((m) => m !== member)
                : [...r.assignees, member],
            }
          : r,
      ),
    );

  const toggleBilling = (billing: Billing) =>
    setBillingFilter((prev) =>
      prev.includes(billing)
        ? prev.filter((b) => b !== billing)
        : [...prev, billing],
    );

  const resetFilters = () => {
    setQuery("");
    setBillingFilter([]);
    setUnassignedOnly(false);
  };

  const exportCsv = () => {
    const header = [
      "id",
      "client",
      "service",
      "value",
      "status",
      "created",
      "due",
      "assignees",
    ];
    const lines = rows.map(({ original: r }) =>
      [
        r.id,
        r.client,
        r.service,
        r.value,
        statusMeta[r.status].label,
        r.created,
        r.due ?? "",
        r.assignees.map((m) => team[m].name).join("; "),
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `requests-${tab}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="mx-auto w-full max-w-5xl gap-0 py-0 shadow-none">
      <CardHeader className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle>Client requests</CardTitle>
          <CardDescription>
            {currency.format(openValue)} in open work across{" "}
            {countFor("queued") + countFor("review") + countFor("progress")}{" "}
            requests
          </CardDescription>
        </div>
        <CardAction className="flex w-full items-center gap-2 sm:w-auto">
          <InputGroup className="sm:w-56">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search client or service"
              aria-label="Search requests"
            />
          </InputGroup>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon" className="relative shrink-0" aria-label="Filters" />}><ListFilter />{activeFilterCount > 0 && (
                                        <Badge className="absolute -top-1.5 -right-1.5 size-5 rounded-full px-0 tabular-nums">
                                          {activeFilterCount}
                                        </Badge>
                                      )}</DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Billing</DropdownMenuLabel>
              {(Object.keys(billingLabel) as Billing[]).map((billing) => (
                <DropdownMenuCheckboxItem
                  key={billing}
                  checked={billingFilter.includes(billing)}
                  onCheckedChange={() => toggleBilling(billing)}
                  onSelect={(event) => event.preventDefault()}
                >
                  {billingLabel[billing]}
                </DropdownMenuCheckboxItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Team</DropdownMenuLabel>
              <DropdownMenuCheckboxItem
                checked={unassignedOnly}
                onCheckedChange={(value) => setUnassignedOnly(!!value)}
                onSelect={(event) => event.preventDefault()}
              >
                Unassigned only
              </DropdownMenuCheckboxItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                disabled={!activeFilterCount}
                onSelect={resetFilters}
              >
                <RotateCcw />
                Reset filters
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" size="icon" className="shrink-0" aria-label="Sort and export" />}><MoreHorizontal /></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel className="flex items-center gap-2">
                <ArrowDownUp className="size-3.5" />
                Sort by
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={sortKey}
                onValueChange={(value) => setSortKey(value as SortKey)}
              >
                {sortOptions.map((option) => (
                  <DropdownMenuRadioItem
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled={!rows.length} onSelect={exportCsv}>
                <Download />
                Export view as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardAction>
      </CardHeader>

      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as Tab);
          setRowSelection({});
        }}
      >
        <div className="[scrollbar-width:none] overflow-x-auto border-b px-4 sm:px-6">
          <TabsList variant="line" className="gap-1">
            {(
              [
                "queued",
                "review",
                "progress",
                "delivered",
                "cancelled",
                "all",
              ] as Tab[]
            ).map((value) => (
              <TabsTrigger key={value} value={value} className="gap-1.5">
                {value === "all" ? "All" : statusMeta[value].label}
                <Badge
                  variant={tab === value ? "default" : "secondary"}
                  className="h-4.5 min-w-4.5 px-1 tabular-nums"
                >
                  {countFor(value)}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </Tabs>

      <div className="bg-muted/40 flex min-h-12 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 sm:px-6">
        <Checkbox
          checked={table.getIsAllRowsSelected()}
            indeterminate={!table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()}
          onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
          disabled={!rows.length}
          aria-label="Select all requests in view"
        />
        {selectedIds.length ? (
          <>
            <span className="mr-auto text-sm font-medium tabular-nums">
              {selectedIds.length} selected
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateStatus(selectedIds, "delivered")}
            >
              <CheckCheck />
              <span className="hidden sm:inline">Mark delivered</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateStatus(selectedIds, "cancelled")}
            >
              <Ban />
              <span className="hidden sm:inline">Cancel</span>
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => remove(selectedIds)}
            >
              <Trash2 />
              <span className="hidden sm:inline">Delete</span>
            </Button>
          </>
        ) : (
          <span className="text-muted-foreground text-sm">
            {rows.length} {rows.length === 1 ? "request" : "requests"}
            {activeFilterCount || query
              ? ` ${rows.length === 1 ? "matches" : "match"} your filters`
              : ""}
          </span>
        )}
      </div>

      <ul className="divide-y">
        {rows.length ? (
          rows.map((row) => {
            const r = row.original;
            const status = statusMeta[r.status];
            return (
              <li
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
                className="hover:bg-muted/40 data-[state=selected]:bg-muted/60 flex gap-3 px-4 py-4 transition-colors sm:px-6"
              >
                <Checkbox
                  className="mt-0.5"
                  checked={row.getIsSelected()}
                  onCheckedChange={(value) => row.toggleSelected(!!value)}
                  aria-label={`Select ${r.client}`}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium">{r.client}</span>
                      <span className="text-muted-foreground font-mono text-xs">
                        {r.id}
                      </span>
                    </div>
                    <p className="text-sm">{r.service}</p>
                    <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="text-foreground font-medium tabular-nums">
                        {currency.format(r.value)}
                      </span>
                      <Separator
                        orientation="vertical"
                        className="data-vertical:h-3.5 data-vertical:self-center"
                      />
                      <span>Opened {formatDate(r.created)}</span>
                      {r.due && (
                        <>
                          <Separator
                            orientation="vertical"
                            className="data-vertical:h-3.5 data-vertical:self-center"
                          />
                          <span>Due {formatDate(r.due)}</span>
                        </>
                      )}
                    </div>
                    {r.note && (
                      <p className="text-muted-foreground max-w-xl border-l-2 pl-3 text-sm">
                        <span className="text-foreground font-medium">
                          {r.note.author}
                        </span>{" "}
                        <span className="italic">
                          &ldquo;{r.note.text}&rdquo;
                        </span>{" "}
                        <span className="text-xs whitespace-nowrap">
                          {formatStamp(r.note.at)}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1">
                      {r.assignees.length > 0 && (
                        <AvatarGroup>
                          {r.assignees.map((member) => (
                            <Tooltip key={member}>
                              <TooltipTrigger render={<Avatar tabIndex={0} aria-label={team[member].name} className="ring-background focus-visible:ring-ring ring-2 outline-none" />}><AvatarFallback className="text-foreground text-xs font-medium">
                                                                      {team[member].initials}
                                                                    </AvatarFallback></TooltipTrigger>
                              <TooltipContent>
                                {team[member].name}
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </AvatarGroup>
                      )}
                      <DropdownMenu>
                        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-xs" aria-label={`Assign team to ${r.client}`} />}><UserPlus /></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuLabel>Assign</DropdownMenuLabel>
                          {Object.entries(team).map(([key, member]) => (
                            <DropdownMenuCheckboxItem
                              key={key}
                              checked={r.assignees.includes(key)}
                              onCheckedChange={() => toggleAssignee(r.id, key)}
                              onSelect={(event) => event.preventDefault()}
                            >
                              {member.name}
                            </DropdownMenuCheckboxItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <Tooltip>
                      <TooltipTrigger render={<Badge variant="outline" tabIndex={0} className="h-6 gap-1 tabular-nums" />}><ListChecks />{r.tasks}</TooltipTrigger>
                      <TooltipContent>{r.tasks} open tasks</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger render={<Badge variant="outline" tabIndex={0} className="h-6 gap-1 tabular-nums" />}><MessageSquare />{r.comments}</TooltipTrigger>
                      <TooltipContent>{r.comments} comments</TooltipContent>
                    </Tooltip>
                    <Badge
                      variant="secondary"
                      className="h-6 gap-1 font-normal"
                    >
                      {r.billing !== "one-off" && <Repeat />}
                      {billingLabel[r.billing]}
                    </Badge>
                    {r.retainer && (
                      <Badge variant="secondary" className="h-6 font-normal">
                        Retainer
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className={cn("h-6 gap-1.5", status.className)}
                    >
                      <span
                        aria-hidden
                        className={cn("size-1.5 rounded-full", status.dot)}
                      />
                      {status.label}
                    </Badge>
                  </div>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" className="-mt-1 shrink-0" aria-label={`Actions for ${r.client}`} />}><MoreHorizontal /></DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuLabel>{r.id}</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-muted-foreground text-xs font-normal">
                      Set status
                    </DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={r.status}
                      onValueChange={(value) =>
                        updateStatus([r.id], value as Status)
                      }
                    >
                      {statuses.map((value) => (
                        <DropdownMenuRadioItem key={value} value={value}>
                          {statusMeta[value].label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => remove([r.id])}
                    >
                      <Trash2 />
                      Delete request
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            );
          })
        ) : (
          <li>
            <Empty className="py-14">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Inbox />
                </EmptyMedia>
                <EmptyTitle>Nothing here</EmptyTitle>
                <EmptyDescription>
                  {activeFilterCount || query
                    ? "No requests in this tab match your filters."
                    : "There are no requests with this status yet."}
                </EmptyDescription>
              </EmptyHeader>
              {(activeFilterCount > 0 || query) && (
                <EmptyContent>
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset filters
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          </li>
        )}
      </ul>
    </Card>
  );
}
