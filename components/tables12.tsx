"use client";

import * as React from "react";
import {
  ColumnDef,
  RowSelectionState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Ban,
  CircleCheck,
  Download,
  FileText,
  ListFilter,
  MoreHorizontal,
  Plus,
  Printer,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Status = "paid" | "overdue" | "partial" | "open" | "void";

type Invoice = {
  id: string;
  number: string;
  customer: string;
  email: string;
  plan: string;
  issued: string;
  due: string;
  amount: number;
  paid: number;
  voided: boolean;
};

// Fixed reference date so due labels render the same on server and client.
const TODAY = "2026-10-04";
const DAY_MS = 86_400_000;

const statusOptions: { value: Status; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "partial", label: "Partially paid" },
  { value: "overdue", label: "Overdue" },
  { value: "paid", label: "Paid" },
  { value: "void", label: "Void" },
];

const initialInvoices: Invoice[] = [
  {
    id: "i1",
    number: "INV-30418",
    customer: "Quillfeather Studio",
    email: "accounts@quillfeather.co",
    plan: "Team, annual",
    issued: "2026-09-02",
    due: "2026-09-16",
    amount: 1188,
    paid: 1188,
    voided: false,
  },
  {
    id: "i2",
    number: "INV-30422",
    customer: "Orbital Bakery",
    email: "hello@orbitalbakery.com",
    plan: "Starter, monthly",
    issued: "2026-09-10",
    due: "2026-09-24",
    amount: 49,
    paid: 0,
    voided: false,
  },
  {
    id: "i3",
    number: "INV-30427",
    customer: "Kestrel Robotics",
    email: "finance@kestrel.io",
    plan: "Scale, monthly",
    issued: "2026-09-18",
    due: "2026-10-02",
    amount: 640,
    paid: 320,
    voided: false,
  },
  {
    id: "i4",
    number: "INV-30431",
    customer: "Marlow & Finch",
    email: "billing@marlowfinch.com",
    plan: "Team, monthly",
    issued: "2026-09-22",
    due: "2026-10-06",
    amount: 228,
    paid: 120,
    voided: false,
  },
  {
    id: "i5",
    number: "INV-30435",
    customer: "Driftwood Games",
    email: "ops@driftwood.gg",
    plan: "Scale, annual",
    issued: "2026-09-25",
    due: "2026-10-09",
    amount: 6720,
    paid: 0,
    voided: false,
  },
  {
    id: "i6",
    number: "INV-30438",
    customer: "Saffron Health",
    email: "ap@saffronhealth.org",
    plan: "Team, monthly",
    issued: "2026-09-26",
    due: "2026-10-10",
    amount: 228,
    paid: 228,
    voided: false,
  },
  {
    id: "i7",
    number: "INV-30440",
    customer: "Bluegate Realty",
    email: "invoices@bluegate.com",
    plan: "Starter, annual",
    issued: "2026-09-28",
    due: "2026-10-12",
    amount: 470,
    paid: 0,
    voided: false,
  },
  {
    id: "i8",
    number: "INV-30443",
    customer: "Tidewater Labs",
    email: "finance@tidewater.dev",
    plan: "Team, monthly",
    issued: "2026-09-30",
    due: "2026-10-14",
    amount: 228,
    paid: 0,
    voided: true,
  },
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function toTime(value: string) {
  return new Date(`${value}T00:00:00Z`).getTime();
}

function addDays(value: string, days: number) {
  return new Date(toTime(value) + days * DAY_MS).toISOString().slice(0, 10);
}

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00Z`));
}

function getStatus(invoice: Invoice): Status {
  if (invoice.voided) return "void";
  if (invoice.paid >= invoice.amount) return "paid";
  if (toTime(invoice.due) < toTime(TODAY)) return "overdue";
  if (invoice.paid > 0) return "partial";
  return "open";
}

function dueNote(invoice: Invoice) {
  const status = getStatus(invoice);
  if (status === "paid" || status === "void") return null;
  const days = Math.round((toTime(invoice.due) - toTime(TODAY)) / DAY_MS);
  if (days < 0)
    return {
      text: `${-days} ${days === -1 ? "day" : "days"} late`,
      late: true,
    };
  if (days === 0) return { text: "Due today", late: false };
  if (days <= 7)
    return { text: `In ${days} ${days === 1 ? "day" : "days"}`, late: false };
  return null;
}

function StatusBadge({
  status,
  className,
}: {
  status: Status;
  className?: string;
}) {
  const label = statusOptions.find((option) => option.value === status)?.label;
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1.5",
        status === "paid" &&
          "border-green-600/20 text-green-700 dark:border-green-400/20 dark:text-green-400",
        status === "overdue" &&
          "border-rose-600/20 text-rose-700 dark:border-rose-400/20 dark:text-rose-400",
        status === "void" && "text-muted-foreground",
        className,
      )}
    >
      {status === "partial" && (
        <span className="bg-chart-3 size-1.5 rounded-full" />
      )}
      {status === "open" && (
        <span className="bg-muted-foreground size-1.5 rounded-full" />
      )}
      {label}
    </Badge>
  );
}

type NewInvoice = {
  customer: string;
  email: string;
  amount: string;
  terms: string;
};
const emptyDraft: NewInvoice = {
  customer: "",
  email: "",
  amount: "",
  terms: "14",
};

export default function ReceivablesTable() {
  const [invoices, setInvoices] = React.useState<Invoice[]>(initialInvoices);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<Status[]>([]);
  const [viewingId, setViewingId] = React.useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<NewInvoice>(emptyDraft);

  const viewing = invoices.find((invoice) => invoice.id === viewingId) ?? null;

  const markPaid = React.useCallback((ids: string[]) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        ids.includes(inv.id) && !inv.voided
          ? { ...inv, paid: inv.amount }
          : inv,
      ),
    );
  }, []);

  const voidInvoices = React.useCallback((ids: string[]) => {
    setInvoices((prev) =>
      prev.map((inv) =>
        ids.includes(inv.id) && inv.paid < inv.amount
          ? { ...inv, voided: true }
          : inv,
      ),
    );
  }, []);

  const removeInvoices = (ids: string[]) => {
    setInvoices((prev) => prev.filter((inv) => !ids.includes(inv.id)));
    setRowSelection({});
  };

  const toggleStatus = (status: Status) =>
    setStatusFilter((prev) =>
      prev.includes(status)
        ? prev.filter((s) => s !== status)
        : [...prev, status],
    );

  const columns = React.useMemo<ColumnDef<Invoice>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            indeterminate={!table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()}
            onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
            aria-label="Select all invoices"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label={`Select ${row.original.number}`}
          />
        ),
      },
      {
        id: "customer",
        accessorFn: (row) => row.customer,
        header: "Customer",
        cell: ({ row }) => (
          <div className="max-w-52 min-w-0">
            <Button
              variant="link"
              onClick={() => {
                setViewingId(row.original.id);
                setSheetOpen(true);
              }}
              className="text-foreground flex h-auto max-w-full justify-start rounded-sm border-0 p-0 font-medium"
            >
              <span className="truncate">{row.original.customer}</span>
            </Button>
            <div className="text-muted-foreground truncate text-xs">
              {row.original.email}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "number",
        header: "Invoice",
        cell: ({ row }) => (
          <span
            className={cn(
              "font-mono text-xs",
              row.original.voided && "text-muted-foreground line-through",
            )}
          >
            {row.original.number}
          </span>
        ),
      },
      {
        id: "due",
        header: "Due",
        cell: ({ row }) => {
          const note = dueNote(row.original);
          return (
            <div className="whitespace-nowrap">
              <div
                className={cn(
                  "tabular-nums",
                  row.original.voided && "text-muted-foreground",
                )}
              >
                {formatDate(row.original.due)}
              </div>
              {note && (
                <div
                  className={cn(
                    "text-xs",
                    note.late
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-muted-foreground",
                  )}
                >
                  {note.text}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "collected",
        header: "Collected",
        cell: ({ row }) => {
          const { paid, amount, voided } = row.original;
          if (voided) return <span className="text-muted-foreground">-</span>;
          return (
            <div className="flex w-36 flex-col gap-1.5 whitespace-nowrap">
              <span className="text-muted-foreground text-xs tabular-nums">
                {currency.format(paid)} of {currency.format(amount)}
              </span>
              <Progress
                value={(paid / amount) * 100}
                className="h-1.5"
                aria-label="Collected"
              />
            </div>
          );
        },
      },
      {
        id: "balance",
        header: () => <div className="text-right">Balance</div>,
        cell: ({ row }) => {
          const { paid, amount, voided } = row.original;
          return (
            <div className="flex flex-col items-end gap-1">
              <span
                className={cn(
                  "font-medium tabular-nums",
                  voided && "text-muted-foreground font-normal line-through",
                )}
              >
                {currency.format(voided ? amount : amount - paid)}
              </span>
              <StatusBadge
                status={getStatus(row.original)}
                className="sm:hidden"
              />
            </div>
          );
        },
      },
      {
        id: "status",
        accessorFn: (row) => getStatus(row),
        header: "Status",
        filterFn: (row, _columnId, value: Status[]) =>
          value.includes(getStatus(row.original)),
        cell: ({ row }) => <StatusBadge status={getStatus(row.original)} />,
      },
      {
        id: "view",
        header: () => <span className="sr-only">Open</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setViewingId(row.original.id);
                setSheetOpen(true);
              }}
              aria-label={`View ${row.original.number}`}
            >
              View
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  const table = useReactTable({
    data: invoices,
    columns,
    state: {
      rowSelection,
      globalFilter: query,
      columnFilters: statusFilter.length
        ? [{ id: "status", value: statusFilter }]
        : [],
    },
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setQuery,
    globalFilterFn: (row, _columnId, value: string) => {
      const needle = value.trim().toLowerCase();
      if (!needle) return true;
      const { customer, email, number } = row.original;
      return [customer, email, number].some((field) =>
        field.toLowerCase().includes(needle),
      );
    },
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const selectedIds = Object.keys(rowSelection).filter(
    (id) => rowSelection[id],
  );
  const rows = table.getRowModel().rows;
  const live = invoices.filter((inv) => !inv.voided);
  const outstanding = live.reduce(
    (sum, inv) => sum + (inv.amount - inv.paid),
    0,
  );
  const overdue = live
    .filter((inv) => getStatus(inv) === "overdue")
    .reduce((sum, inv) => sum + (inv.amount - inv.paid), 0);
  const collected = live.reduce((sum, inv) => sum + inv.paid, 0);
  const hasFilters = query !== "" || statusFilter.length > 0;

  const hideCell = (id: string) =>
    cn(
      id === "collected" && "hidden lg:table-cell",
      id === "number" && "hidden md:table-cell",
      id === "due" && "hidden sm:table-cell",
      id === "status" && "hidden sm:table-cell",
      id === "view" && "hidden sm:table-cell",
    );

  const exportCsv = () => {
    const header = [
      "Invoice",
      "Customer",
      "Email",
      "Issued",
      "Due",
      "Amount",
      "Paid",
      "Status",
    ];
    const lines = rows.map(({ original: inv }) =>
      [
        inv.number,
        inv.customer,
        inv.email,
        inv.issued,
        inv.due,
        inv.amount,
        inv.paid,
        getStatus(inv),
      ]
        .map((value) => `"${String(value).replace(/"/g, '""')}"`)
        .join(","),
    );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "receivables.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const draftAmount = Number(draft.amount);
  const draftValid =
    draft.customer.trim().length > 1 &&
    /^\S+@\S+\.\S+$/.test(draft.email.trim()) &&
    Number.isFinite(draftAmount) &&
    draftAmount > 0;

  const createInvoice = (event: React.FormEvent) => {
    event.preventDefault();
    if (!draftValid) return;
    setInvoices((prev) => {
      const highest = Math.max(
        30400,
        ...prev.map((inv) => Number(inv.number.slice(4))),
      );
      return [
        ...prev,
        {
          id: `new-${highest + 1}`,
          number: `INV-${highest + 1}`,
          customer: draft.customer.trim(),
          email: draft.email.trim(),
          plan: "Custom",
          issued: TODAY,
          due: addDays(TODAY, Number(draft.terms)),
          amount: Math.round(draftAmount * 100) / 100,
          paid: 0,
          voided: false,
        },
      ];
    });
    setDraft(emptyDraft);
    setCreateOpen(false);
  };

  const summary = [
    { label: "Outstanding", value: outstanding },
    { label: "Overdue", value: overdue, tone: overdue > 0 },
    { label: "Collected", value: collected },
  ];

  return (
    <>
      <Card className="mx-auto w-full max-w-6xl gap-0 py-0 shadow-none">
        <div className="flex flex-col gap-4 border-b px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="space-y-1">
            <h2 className="font-heading text-base leading-snug font-medium">
              Receivables
            </h2>
            <p className="text-muted-foreground text-sm">
              Subscription invoices for the current billing cycle.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setCreateOpen(true)}
              className="flex-1 sm:flex-none"
            >
              <Plus />
              New invoice
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" size="icon" aria-label="More options" />}><MoreHorizontal /></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem
                  onSelect={exportCsv}
                  disabled={rows.length === 0}
                >
                  <Download />
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => window.print()}>
                  <Printer />
                  Print list
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <dl className="grid grid-cols-3 divide-x border-b">
          {summary.map((item) => (
            <div key={item.label} className="min-w-0 px-4 py-3 sm:px-6 sm:py-4">
              <dt className="text-muted-foreground truncate text-xs sm:text-sm">
                {item.label}
              </dt>
              <dd
                className={cn(
                  "font-heading mt-1 truncate text-sm font-semibold sm:text-xl",
                  item.tone && "text-rose-600 dark:text-rose-400",
                )}
              >
                {currency.format(item.value)}
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:px-6">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" />}><ListFilter />Status
                                      {statusFilter.length > 0 && (
                                        <Badge
                                          variant="secondary"
                                          className="h-5 min-w-5 px-1.5 tabular-nums"
                                        >
                                          {statusFilter.length}
                                        </Badge>
                                      )}</DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuLabel>Filter by status</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {statusOptions.map((option) => (
                <DropdownMenuCheckboxItem
                  key={option.value}
                  checked={statusFilter.includes(option.value)}
                  onCheckedChange={() => toggleStatus(option.value)}
                  onSelect={(event) => event.preventDefault()}
                >
                  {option.label}
                  <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                    {
                      invoices.filter((inv) => getStatus(inv) === option.value)
                        .length
                    }
                  </span>
                </DropdownMenuCheckboxItem>
              ))}
              {statusFilter.length > 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setStatusFilter([])}>
                    Clear filter
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
          <InputGroup className="min-w-0 flex-1 sm:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search customer or invoice"
              aria-label="Search invoices"
            />
          </InputGroup>
        </div>

        {selectedIds.length > 0 && (
          <div className="bg-muted/40 flex flex-wrap items-center gap-2 border-b px-4 py-2.5 sm:px-6">
            <span className="mr-auto text-sm font-medium">
              {selectedIds.length} selected
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                markPaid(selectedIds);
                setRowSelection({});
              }}
            >
              <CircleCheck />
              Mark paid
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                voidInvoices(selectedIds);
                setRowSelection({});
              }}
            >
              <Ban />
              Void
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => removeInvoices(selectedIds)}
            >
              <Trash2 />
              Delete
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Clear selection"
              onClick={() => setRowSelection({})}
            >
              <X />
            </Button>
          </div>
        )}

        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className={cn(
                      "text-muted-foreground first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6",
                      header.column.id === "select" && "w-10",
                      hideCell(header.column.id),
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  className={cn(row.original.voided && "text-muted-foreground")}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "py-3 first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6",
                        hideCell(cell.column.id),
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="p-0 whitespace-normal"
                >
                  <Empty className="py-10">
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <FileText />
                      </EmptyMedia>
                      <EmptyTitle>No invoices found</EmptyTitle>
                      <EmptyDescription>
                        {hasFilters
                          ? "Try another status or search term."
                          : "Create an invoice to start billing."}
                      </EmptyDescription>
                    </EmptyHeader>
                    {hasFilters && (
                      <EmptyContent>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setQuery("");
                            setStatusFilter([]);
                          }}
                        >
                          Reset filters
                        </Button>
                      </EmptyContent>
                    )}
                  </Empty>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Card>

      <Sheet open={sheetOpen && viewing !== null} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-md">
          {viewing && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>{viewing.number}</SheetTitle>
                <SheetDescription>
                  {viewing.customer}, {viewing.plan}
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-1 flex-col gap-6 overflow-y-auto p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-muted-foreground text-sm">
                      Balance due
                    </div>
                    <div className="font-heading text-2xl font-semibold">
                      {currency.format(
                        viewing.voided ? 0 : viewing.amount - viewing.paid,
                      )}
                    </div>
                  </div>
                  <StatusBadge status={getStatus(viewing)} />
                </div>
                {!viewing.voided && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Collected</span>
                      <span className="tabular-nums">
                        {currency.format(viewing.paid)} of{" "}
                        {currency.format(viewing.amount)}
                      </span>
                    </div>
                    <Progress
                      value={(viewing.paid / viewing.amount) * 100}
                      aria-label="Collected"
                    />
                  </div>
                )}
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-3 rounded-xl border p-4 text-sm">
                  <dt className="text-muted-foreground">Billed to</dt>
                  <dd className="text-right break-all">{viewing.email}</dd>
                  <dt className="text-muted-foreground">Issued</dt>
                  <dd className="text-right tabular-nums">
                    {formatDate(viewing.issued)}
                  </dd>
                  <dt className="text-muted-foreground">Due</dt>
                  <dd className="text-right tabular-nums">
                    {formatDate(viewing.due)}
                  </dd>
                  <dt className="text-muted-foreground">Total</dt>
                  <dd className="text-right tabular-nums">
                    {currency.format(viewing.amount)}
                  </dd>
                </dl>
              </div>
              {getStatus(viewing) !== "paid" && !viewing.voided && (
                <SheetFooter className="border-t sm:flex-row sm:justify-end">
                  <Button
                    variant="outline"
                    onClick={() => voidInvoices([viewing.id])}
                  >
                    <Ban />
                    Void invoice
                  </Button>
                  <Button onClick={() => markPaid([viewing.id])}>
                    <CircleCheck />
                    Mark as paid
                  </Button>
                </SheetFooter>
              )}
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open);
          if (!open) setDraft(emptyDraft);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <form onSubmit={createInvoice} className="grid gap-6">
            <DialogHeader>
              <DialogTitle>New invoice</DialogTitle>
              <DialogDescription>
                Issued today and added to the receivables list.
              </DialogDescription>
            </DialogHeader>
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel htmlFor="invoice-customer">Customer</FieldLabel>
                <Input
                  id="invoice-customer"
                  value={draft.customer}
                  onChange={(event) =>
                    setDraft({ ...draft, customer: event.target.value })
                  }
                  placeholder="Harbor Lane Coffee"
                  autoComplete="off"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="invoice-email">Billing email</FieldLabel>
                <Input
                  id="invoice-email"
                  type="email"
                  value={draft.email}
                  onChange={(event) =>
                    setDraft({ ...draft, email: event.target.value })
                  }
                  placeholder="billing@harborlane.com"
                  autoComplete="off"
                />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="invoice-amount">Amount (USD)</FieldLabel>
                  <Input
                    id="invoice-amount"
                    type="number"
                    min="0"
                    step="0.01"
                    inputMode="decimal"
                    value={draft.amount}
                    onChange={(event) =>
                      setDraft({ ...draft, amount: event.target.value })
                    }
                    placeholder="240.00"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="invoice-terms">Payment terms</FieldLabel>
                  <Select
                    value={draft.terms}
                    onValueChange={(terms) => terms && setDraft({ ...draft, terms })}
                  >
                    <SelectTrigger id="invoice-terms" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">Net 7</SelectItem>
                      <SelectItem value="14">Net 14</SelectItem>
                      <SelectItem value="30">Net 30</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
            </FieldGroup>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!draftValid}>
                Create invoice
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
