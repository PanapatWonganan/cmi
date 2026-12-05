"use client";

import * as React from "react";
import {
  ColumnDef,
  RowSelectionState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  MoreHorizontal,
  ReceiptText,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { Separator } from "@/components/ui/separator";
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
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type PaymentStatus = "paid" | "pending" | "failed";

type Payment = {
  id: string;
  item: string;
  invoice: string;
  method: string;
  amount: number;
  cycle: "Monthly" | "Annual" | "One-off";
  date: string;
  transactionId: string;
  customer: string;
  fee: number;
  status: PaymentStatus;
};

const initialPayments: Payment[] = [
  {
    id: "pm1",
    item: "Scale plan",
    invoice: "INV-30418",
    method: "Visa ending 7731",
    amount: 1188,
    cycle: "Annual",
    date: "2026-09-29",
    transactionId: "ch_4QhT2kLm9a",
    customer: "ops@harborlane.io",
    fee: 34.75,
    status: "paid",
  },
  {
    id: "pm2",
    item: "Growth plan",
    invoice: "INV-30417",
    method: "Mastercard ending 0264",
    amount: 79,
    cycle: "Monthly",
    date: "2026-09-28",
    transactionId: "ch_8RwN5pVc2d",
    customer: "billing@northpeak.co",
    fee: 2.59,
    status: "pending",
  },
  {
    id: "pm3",
    item: "Extra seats (x5)",
    invoice: "INV-30416",
    method: "ACH debit",
    amount: 150,
    cycle: "Monthly",
    date: "2026-09-27",
    transactionId: "ch_1KzB7eYq4f",
    customer: "finance@oakandiron.com",
    fee: 1.2,
    status: "paid",
  },
  {
    id: "pm4",
    item: "Scale plan",
    invoice: "INV-30415",
    method: "Amex ending 4002",
    amount: 1188,
    cycle: "Annual",
    date: "2026-09-26",
    transactionId: "ch_6MfC3gHr8s",
    customer: "admin@lumenworks.dev",
    fee: 34.75,
    status: "failed",
  },
  {
    id: "pm5",
    item: "Onboarding workshop",
    invoice: "INV-30414",
    method: "Wire transfer",
    amount: 640,
    cycle: "One-off",
    date: "2026-09-24",
    transactionId: "ch_9PxD4jSt1u",
    customer: "team@cobaltfield.org",
    fee: 0,
    status: "paid",
  },
  {
    id: "pm6",
    item: "Growth plan",
    invoice: "INV-30413",
    method: "Visa ending 1189",
    amount: 79,
    cycle: "Monthly",
    date: "2026-09-23",
    transactionId: "ch_2LvE8kUw6x",
    customer: "hello@saltmarsh.studio",
    fee: 2.59,
    status: "paid",
  },
  {
    id: "pm7",
    item: "Priority support",
    invoice: "INV-30412",
    method: "Mastercard ending 5520",
    amount: 240,
    cycle: "Annual",
    date: "2026-09-21",
    transactionId: "ch_7NtF1mXy3z",
    customer: "it@brightkite.net",
    fee: 7.26,
    status: "pending",
  },
  {
    id: "pm8",
    item: "Starter plan",
    invoice: "INV-30411",
    method: "PayPal",
    amount: 19,
    cycle: "Monthly",
    date: "2026-09-20",
    transactionId: "ch_3JsG6nZa5b",
    customer: "maya@quietorbit.app",
    fee: 0.85,
    status: "failed",
  },
  {
    id: "pm9",
    item: "Extra storage (500 GB)",
    invoice: "INV-30410",
    method: "Visa ending 8846",
    amount: 45,
    cycle: "Monthly",
    date: "2026-09-18",
    transactionId: "ch_5HrK2pBc7d",
    customer: "studio@fernhollow.design",
    fee: 1.61,
    status: "paid",
  },
];

const statusMeta: Record<
  PaymentStatus,
  { label: string; dot: string; text: string }
> = {
  paid: {
    label: "Paid",
    dot: "bg-green-600 dark:bg-green-400",
    text: "text-green-600 dark:text-green-400",
  },
  pending: {
    label: "Pending",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
  },
  failed: {
    label: "Failed",
    dot: "bg-rose-600 dark:bg-rose-400",
    text: "text-rose-600 dark:text-rose-400",
  },
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const formatDate = (iso: string) =>
  dateFormat.format(new Date(`${iso}T00:00:00Z`));

function StatusBadge({ status }: { status: PaymentStatus }) {
  const meta = statusMeta[status];
  return (
    <Badge variant="outline" className={cn("gap-1.5 font-medium", meta.text)}>
      <span className={cn("size-1.5 rounded-full", meta.dot)} aria-hidden />
      {meta.label}
    </Badge>
  );
}

function SortHeader({
  label,
  sorted,
  onClick,
  className,
}: {
  label: string;
  sorted: false | "asc" | "desc";
  onClick: () => void;
  className?: string;
}) {
  const Icon =
    sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      aria-label={`Sort by ${label}`}
      className={cn(
        "-ml-3 h-8 gap-1.5",
        sorted && "text-foreground",
        className,
      )}
    >
      {label}
      <Icon className={cn("size-3.5", !sorted && "text-muted-foreground")} />
    </Button>
  );
}

function downloadReceipt(payments: Payment[]) {
  const lines = payments.flatMap((p) => [
    `Invoice: ${p.invoice}`,
    `Item: ${p.item} (${p.cycle})`,
    `Customer: ${p.customer}`,
    `Date: ${formatDate(p.date)}`,
    `Method: ${p.method}`,
    `Amount: ${currency.format(p.amount)}`,
    `Processing fee: ${currency.format(p.fee)}`,
    `Net: ${currency.format(p.amount - p.fee)}`,
    `Status: ${statusMeta[p.status].label}`,
    `Transaction: ${p.transactionId}`,
    "",
  ]);
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download =
    payments.length === 1 ? `${payments[0].invoice}.txt` : "receipts.txt";
  link.click();
  URL.revokeObjectURL(url);
}

type StatusFilter = "all" | PaymentStatus;

export default function BillingPaymentsTable() {
  const [payments, setPayments] = React.useState<Payment[]>(initialPayments);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [detailsId, setDetailsId] = React.useState<string | null>(null);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const markPaid = React.useCallback((ids: string[]) => {
    setPayments((prev) =>
      prev.map((p) => (ids.includes(p.id) ? { ...p, status: "paid" } : p)),
    );
  }, []);

  const remove = React.useCallback((ids: string[]) => {
    setPayments((prev) => prev.filter((p) => !ids.includes(p.id)));
    setRowSelection((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
  }, []);

  const copyTransaction = React.useCallback((payment: Payment) => {
    navigator.clipboard
      ?.writeText(payment.transactionId)
      .catch(() => undefined);
    setCopiedId(payment.id);
    window.setTimeout(
      () => setCopiedId((current) => (current === payment.id ? null : current)),
      1500,
    );
  }, []);

  const columns = React.useMemo<ColumnDef<Payment>[]>(
    () => [
      {
        id: "select",
        enableSorting: false,
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={!table.getIsAllPageRowsSelected() && table.getIsSomePageRowsSelected()}
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(!!value)
            }
            disabled={!table.getRowModel().rows.length}
            aria-label="Select all payments on this page"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label={`Select ${row.original.invoice}`}
          />
        ),
      },
      {
        id: "item",
        accessorKey: "item",
        header: ({ column }) => (
          <SortHeader
            label="Payment"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full sm:hidden",
                  statusMeta[row.original.status].dot,
                )}
                aria-label={statusMeta[row.original.status].label}
              />
              <span className="truncate font-medium">{row.original.item}</span>
            </div>
            <div className="text-muted-foreground truncate text-xs">
              {row.original.invoice} · {row.original.method}
            </div>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: ({ column }) => (
          <SortHeader
            label="Status"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "customer",
        header: "Customer",
        cell: ({ row }) => (
          <span className="text-muted-foreground block max-w-56 truncate">
            {row.original.customer}
          </span>
        ),
      },
      {
        accessorKey: "date",
        header: ({ column }) => (
          <SortHeader
            label="Date"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground whitespace-nowrap">
            {formatDate(row.original.date)}
          </span>
        ),
      },
      {
        accessorKey: "amount",
        header: ({ column }) => (
          <div className="flex justify-end">
            <SortHeader
              label="Amount"
              sorted={column.getIsSorted()}
              onClick={() =>
                column.toggleSorting(column.getIsSorted() === "asc")
              }
              className="-mr-3 ml-0"
            />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right">
            <div className="font-medium tabular-nums">
              {currency.format(row.original.amount)}
            </div>
            <div className="text-muted-foreground text-xs">
              {row.original.cycle}
            </div>
          </div>
        ),
      },
      {
        id: "net",
        header: () => <div className="text-right">Net</div>,
        cell: ({ row }) => (
          <div className="text-right">
            <div className="tabular-nums">
              {currency.format(row.original.amount - row.original.fee)}
            </div>
            <div className="text-muted-foreground text-xs tabular-nums">
              fee {currency.format(row.original.fee)}
            </div>
          </div>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const payment = row.original;
          return (
            <div className="flex justify-end gap-0.5">
              <Tooltip>
                <TooltipTrigger render={<Button variant="ghost" size="icon-sm" className="hidden sm:inline-flex" onClick={() => setDetailsId(payment.id)} aria-label={`View ${payment.invoice}`} />}><ReceiptText /></TooltipTrigger>
                <TooltipContent>View payment</TooltipContent>
              </Tooltip>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`More actions for ${payment.invoice}`} />}><MoreHorizontal /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem onSelect={() => setDetailsId(payment.id)}>
                    <ReceiptText />
                    View payment
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => downloadReceipt([payment])}>
                    <Download />
                    Download receipt
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => copyTransaction(payment)}>
                    {copiedId === payment.id ? <Check /> : <Copy />}
                    {copiedId === payment.id ? "Copied" : "Copy transaction ID"}
                  </DropdownMenuItem>
                  {payment.status !== "paid" && (
                    <DropdownMenuItem onSelect={() => markPaid([payment.id])}>
                      <CheckCircle2 />
                      Mark as paid
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => remove([payment.id])}
                  >
                    <Trash2 />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [copiedId, copyTransaction, markPaid, remove],
  );

  const filtered = React.useMemo(
    () =>
      statusFilter === "all"
        ? payments
        : payments.filter((p) => p.status === statusFilter),
    [payments, statusFilter],
  );

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, rowSelection },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize: 5 } },
  });

  const { pageIndex, pageSize } = table.getState().pagination;
  const total = table.getFilteredRowModel().rows.length;
  const pageCount = table.getPageCount();
  React.useEffect(() => {
    if (pageIndex > 0 && pageIndex >= pageCount)
      table.setPageIndex(Math.max(pageCount - 1, 0));
  }, [pageIndex, pageCount, table]);

  const first = total === 0 ? 0 : pageIndex * pageSize + 1;
  const last = Math.min(total, (pageIndex + 1) * pageSize);

  const selected = payments.filter((p) => rowSelection[p.id]);
  const selectedIds = selected.map((p) => p.id);
  const unpaidSelected = selected
    .filter((p) => p.status !== "paid")
    .map((p) => p.id);

  const paidNet = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount - p.fee, 0);
  const outstanding = payments
    .filter((p) => p.status !== "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  const counts: Record<StatusFilter, number> = {
    all: payments.length,
    paid: payments.filter((p) => p.status === "paid").length,
    pending: payments.filter((p) => p.status === "pending").length,
    failed: payments.filter((p) => p.status === "failed").length,
  };

  const details = payments.find((p) => p.id === detailsId) ?? null;
  const hidden: Record<string, string> = {
    status: "hidden sm:table-cell",
    customer: "hidden lg:table-cell",
    date: "hidden md:table-cell",
    net: "hidden xl:table-cell",
  };

  return (
    <Card className="mx-auto w-full max-w-5xl gap-0 py-0 shadow-none">
      <CardHeader className="gap-4 border-b px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-1">
          <CardTitle>Billing activity</CardTitle>
          <CardDescription>
            {currency.format(paidNet)} settled after fees,{" "}
            {currency.format(outstanding)} still open
          </CardDescription>
        </div>
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-2">
          <ToggleGroup
            variant="outline"
            size="sm"
            value={[statusFilter]}
            onValueChange={([value]) => {
              if (!value) return;
              setStatusFilter(value as StatusFilter);
              table.setPageIndex(0);
            }}
            aria-label="Filter by status"
          >
            {(["all", "paid", "pending", "failed"] as const).map((value) => (
              <ToggleGroupItem
                key={value}
                value={value}
                className="gap-1.5 px-2.5 capitalize"
              >
                {value}
                <span className="text-muted-foreground text-xs tabular-nums">
                  {counts[value]}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>

          {selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-muted-foreground mr-1 text-sm">
                {selected.length} selected
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!unpaidSelected.length}
                aria-label="Mark selected as paid"
                onClick={() => {
                  markPaid(unpaidSelected);
                  setRowSelection({});
                }}
              >
                <CheckCircle2 />
                <span className="hidden sm:inline">Mark paid</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadReceipt(selected)}
                aria-label="Download selected receipts"
              >
                <Download />
                <span className="hidden sm:inline">Receipts</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => remove(selectedIds)}
                aria-label="Delete selected payments"
              >
                <Trash2 />
                <span className="hidden sm:inline">Delete</span>
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setRowSelection({})}
                aria-label="Clear selection"
              >
                <X />
              </Button>
            </div>
          )}
        </div>
      </CardHeader>

      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={cn(
                    "text-muted-foreground first:w-10 first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6",
                    hidden[header.column.id],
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
          {table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.getIsSelected() ? "selected" : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "py-3 first:pl-4 last:pr-4 sm:first:pl-6 sm:last:pr-6",
                      cell.column.id === "item" && "max-w-36 sm:max-w-64",
                      hidden[cell.column.id],
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="p-0">
                <Empty className="py-10 whitespace-normal">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <WalletCards />
                    </EmptyMedia>
                    <EmptyTitle className="text-base">
                      No payments here
                    </EmptyTitle>
                    <EmptyDescription>
                      {payments.length
                        ? "Nothing matches this status right now."
                        : "All payments were removed."}
                    </EmptyDescription>
                  </EmptyHeader>
                  {statusFilter !== "all" && (
                    <EmptyContent>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setStatusFilter("all")}
                      >
                        Show all payments
                      </Button>
                    </EmptyContent>
                  )}
                </Empty>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div className="flex items-center justify-between gap-3 border-t px-4 py-3 sm:px-6">
        <p className="text-muted-foreground text-sm">
          Showing{" "}
          <span className="text-foreground font-medium tabular-nums">
            {first}-{last}
          </span>{" "}
          of{" "}
          <span className="text-foreground font-medium tabular-nums">
            {total}
          </span>
        </p>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="Previous page"
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="Next page"
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <Sheet
        open={!!details}
        onOpenChange={(open) => !open && setDetailsId(null)}
      >
        <SheetContent className="w-full gap-0 sm:max-w-md">
          {details && (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>{details.invoice}</SheetTitle>
                <SheetDescription>
                  {details.item} for {details.customer}
                </SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-5 overflow-y-auto p-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="text-muted-foreground text-sm">
                      Amount charged
                    </div>
                    <div className="text-2xl font-semibold">
                      {currency.format(details.amount)}
                    </div>
                  </div>
                  <StatusBadge status={details.status} />
                </div>
                <Separator />
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
                  {[
                    ["Billing cycle", details.cycle],
                    ["Date", formatDate(details.date)],
                    ["Method", details.method],
                    ["Customer", details.customer],
                    ["Transaction", details.transactionId],
                  ].map(([label, value]) => (
                    <React.Fragment key={label}>
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd
                        className={cn(
                          "truncate text-right",
                          label === "Transaction" &&
                            "font-mono text-xs leading-5",
                        )}
                      >
                        {value}
                      </dd>
                    </React.Fragment>
                  ))}
                </dl>
                <div className="bg-muted/40 rounded-lg border p-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="tabular-nums">
                      {currency.format(details.amount)}
                    </span>
                  </div>
                  <div className="mt-2 flex justify-between">
                    <span className="text-muted-foreground">
                      Processing fee
                    </span>
                    <span className="tabular-nums">
                      -{currency.format(details.fee)}
                    </span>
                  </div>
                  <Separator className="my-3" />
                  <div className="flex justify-between font-medium">
                    <span>Net payout</span>
                    <span className="tabular-nums">
                      {currency.format(details.amount - details.fee)}
                    </span>
                  </div>
                </div>
              </div>
              <SheetFooter className="border-t sm:flex-row sm:justify-end">
                {details.status !== "paid" && (
                  <Button
                    variant="outline"
                    onClick={() => markPaid([details.id])}
                  >
                    <CheckCircle2 />
                    Mark as paid
                  </Button>
                )}
                <Button onClick={() => downloadReceipt([details])}>
                  <Download />
                  Download receipt
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>
    </Card>
  );
}
