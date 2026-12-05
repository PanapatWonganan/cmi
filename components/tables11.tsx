"use client";

import * as React from "react";
import {
  ColumnDef,
  ColumnFiltersState,
  RowSelectionState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  Copy,
  CopyPlus,
  Eye,
  FileSearch,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type BillStatus = "draft" | "review" | "paid";

type Bill = {
  id: string;
  number: string;
  vendor: string;
  category: string;
  amount: number;
  date: string;
  owner: string;
  status: BillStatus;
};

const statusMeta: Record<BillStatus, { label: string; tab: string }> = {
  draft: { label: "Draft", tab: "Drafts" },
  review: { label: "In review", tab: "In review" },
  paid: { label: "Paid", tab: "Paid" },
};

const initialBills: Bill[] = [
  {
    id: "b1",
    number: "VB-1042",
    vendor: "Northwind Freight",
    category: "Logistics",
    amount: 18450,
    date: "2026-09-29",
    owner: "Imogen Clarke",
    status: "review",
  },
  {
    id: "b2",
    number: "VB-1041",
    vendor: "Halcyon Cloud",
    category: "Infrastructure",
    amount: 7320.5,
    date: "2026-09-27",
    owner: "Rafael Ortiz",
    status: "paid",
  },
  {
    id: "b3",
    number: "VB-1040",
    vendor: "Copperleaf Print",
    category: "Marketing",
    amount: 2890,
    date: "2026-09-25",
    owner: "Sana Mirza",
    status: "draft",
  },
  {
    id: "b4",
    number: "VB-1039",
    vendor: "Atlas Legal LLP",
    category: "Professional",
    amount: 12600,
    date: "2026-09-22",
    owner: "Imogen Clarke",
    status: "paid",
  },
  {
    id: "b5",
    number: "VB-1038",
    vendor: "Brightdesk Supplies",
    category: "Office",
    amount: 964.2,
    date: "2026-09-19",
    owner: "Dmitri Volkov",
    status: "review",
  },
  {
    id: "b6",
    number: "VB-1037",
    vendor: "Pinecrest Catering",
    category: "Events",
    amount: 4175,
    date: "2026-09-16",
    owner: "Sana Mirza",
    status: "draft",
  },
  {
    id: "b7",
    number: "VB-1036",
    vendor: "Halcyon Cloud",
    category: "Infrastructure",
    amount: 7104.75,
    date: "2026-09-12",
    owner: "Rafael Ortiz",
    status: "paid",
  },
  {
    id: "b8",
    number: "VB-1035",
    vendor: "Meridian Recruiting",
    category: "People",
    amount: 21300,
    date: "2026-09-08",
    owner: "Dmitri Volkov",
    status: "review",
  },
  {
    id: "b9",
    number: "VB-1034",
    vendor: "Northwind Freight",
    category: "Logistics",
    amount: 15980,
    date: "2026-09-03",
    owner: "Imogen Clarke",
    status: "paid",
  },
  {
    id: "b10",
    number: "VB-1033",
    vendor: "Lumen Analytics",
    category: "Software",
    amount: 3480,
    date: "2026-08-30",
    owner: "Rafael Ortiz",
    status: "draft",
  },
];

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00Z`));
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

function StatusBadge({
  status,
  className,
}: {
  status: BillStatus;
  className?: string;
}) {
  const Icon =
    status === "paid" ? CircleCheck : status === "review" ? Clock : null;
  return (
    <Badge
      variant="outline"
      className={cn(
        status === "paid" &&
          "border-green-600/20 text-green-700 dark:border-green-400/20 dark:text-green-400",
        status === "draft" && "text-muted-foreground border-dashed",
        className,
      )}
    >
      {Icon && <Icon />}
      {statusMeta[status].label}
    </Badge>
  );
}

function SortHeader({
  label,
  sorted,
  onClick,
  align = "left",
}: {
  label: string;
  sorted: false | "asc" | "desc";
  onClick: () => void;
  align?: "left" | "right";
}) {
  const Icon =
    sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  return (
    <div className={cn("flex", align === "right" && "justify-end")}>
      <Button
        variant="ghost"
        size="sm"
        onClick={onClick}
        aria-label={`Sort by ${label}`}
        className={cn("h-8 gap-1.5", align === "right" ? "-mr-3" : "-ml-3")}
      >
        {label}
        <Icon className={cn("size-3.5", !sorted && "text-muted-foreground")} />
      </Button>
    </div>
  );
}

export default function VendorBillsTable() {
  const [bills, setBills] = React.useState<Bill[]>(initialBills);
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "date", desc: true },
  ]);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [query, setQuery] = React.useState("");
  const [tab, setTab] = React.useState<"all" | BillStatus>("all");
  const [owner, setOwner] = React.useState("all");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [viewing, setViewing] = React.useState<Bill | null>(null);
  const [viewOpen, setViewOpen] = React.useState(false);
  const openView = React.useCallback((bill: Bill) => {
    setViewing(bill);
    setViewOpen(true);
  }, []);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const owners = React.useMemo(
    () => Array.from(new Set(initialBills.map((bill) => bill.owner))).sort(),
    [],
  );

  const columnFilters = React.useMemo<ColumnFiltersState>(() => {
    const filters: ColumnFiltersState = [];
    if (tab !== "all") filters.push({ id: "status", value: tab });
    if (owner !== "all") filters.push({ id: "owner", value: owner });
    return filters;
  }, [tab, owner]);

  const updateStatus = React.useCallback(
    (ids: string[], status: BillStatus) => {
      setBills((prev) =>
        prev.map((bill) =>
          ids.includes(bill.id) ? { ...bill, status } : bill,
        ),
      );
    },
    [],
  );

  const removeBills = React.useCallback((ids: string[]) => {
    setBills((prev) => prev.filter((bill) => !ids.includes(bill.id)));
    setRowSelection((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
  }, []);

  const duplicate = React.useCallback((bill: Bill) => {
    setBills((prev) => {
      const highest = Math.max(
        ...prev.map((b) => Number(b.number.replace("VB-", ""))),
      );
      const clone: Bill = {
        ...bill,
        id: `${bill.id}-dup-${highest + 1}`,
        number: `VB-${highest + 1}`,
        status: "draft",
      };
      const index = prev.findIndex((b) => b.id === bill.id);
      const next = [...prev];
      next.splice(index + 1, 0, clone);
      return next;
    });
  }, []);

  const copyNumber = React.useCallback((bill: Bill) => {
    navigator.clipboard?.writeText(bill.number).catch(() => undefined);
    setCopiedId(bill.id);
    window.setTimeout(
      () => setCopiedId((current) => (current === bill.id ? null : current)),
      1500,
    );
  }, []);

  const columns = React.useMemo<ColumnDef<Bill>[]>(
    () => [
      {
        id: "select",
        enableSorting: false,
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            indeterminate={!table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()}
            onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
            aria-label="Select all bills"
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
        accessorKey: "vendor",
        header: ({ column }) => (
          <SortHeader
            label="Vendor"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <div className="min-w-0">
            <Button
              variant="link"
              onClick={() => openView(row.original)}
              className="text-foreground h-auto max-w-full justify-start rounded-sm border-0 p-0 font-medium"
            >
              <span className="truncate">{row.original.vendor}</span>
            </Button>
            <div className="flex items-center gap-2">
              <div className="text-muted-foreground font-mono text-xs">
                {row.original.number}
              </div>
              <StatusBadge status={row.original.status} className="sm:hidden" />
            </div>
          </div>
        ),
      },
      {
        accessorKey: "category",
        header: "Category",
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.category}</span>
        ),
      },
      {
        accessorKey: "date",
        header: ({ column }) => (
          <SortHeader
            label="Received"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground whitespace-nowrap tabular-nums">
            {formatDate(row.original.date)}
          </span>
        ),
      },
      {
        accessorKey: "owner",
        header: "Owner",
        filterFn: "equals",
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Avatar className="size-7 border">
              <AvatarFallback className="bg-muted text-foreground text-[10px] font-medium">
                {initials(row.original.owner)}
              </AvatarFallback>
            </Avatar>
            <span className="whitespace-nowrap">{row.original.owner}</span>
          </div>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        filterFn: "equals",
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "amount",
        header: ({ column }) => (
          <SortHeader
            label="Amount"
            align="right"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <div className="text-right font-medium tabular-nums">
            {currency.format(row.original.amount)}
          </div>
        ),
      },
      {
        id: "actions",
        enableSorting: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const bill = row.original;
          return (
            <div className="flex justify-end">
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${bill.number}`} />}><MoreHorizontal /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem onSelect={() => openView(bill)}>
                    <Eye />
                    View details
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => copyNumber(bill)}>
                    {copiedId === bill.id ? <Check /> : <Copy />}
                    {copiedId === bill.id
                      ? "Number copied"
                      : "Copy bill number"}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => duplicate(bill)}>
                    <CopyPlus />
                    Duplicate as draft
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => removeBills([bill.id])}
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
    [copiedId, copyNumber, duplicate, openView, removeBills],
  );

  const table = useReactTable({
    data: bills,
    columns,
    state: { sorting, rowSelection, globalFilter: query, columnFilters },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setQuery,
    globalFilterFn: (row, _columnId, value: string) => {
      const needle = value.trim().toLowerCase();
      if (!needle) return true;
      const { vendor, number, category } = row.original;
      return [vendor, number, category].some((field) =>
        field.toLowerCase().includes(needle),
      );
    },
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const selectedIds = Object.keys(rowSelection).filter(
    (id) => rowSelection[id],
  );
  const rows = table.getRowModel().rows;
  const visibleTotal = rows.reduce((sum, row) => sum + row.original.amount, 0);
  const counts = {
    all: bills.length,
    draft: bills.filter((b) => b.status === "draft").length,
    review: bills.filter((b) => b.status === "review").length,
    paid: bills.filter((b) => b.status === "paid").length,
  };
  const hasFilters = query !== "" || owner !== "all";
  const filterCount = owner !== "all" ? 1 : 0;

  const hideCell = (id: string) =>
    cn(
      id === "category" && "hidden lg:table-cell",
      id === "owner" && "hidden md:table-cell",
      id === "date" && "hidden sm:table-cell",
      id === "status" && "hidden sm:table-cell",
    );

  return (
    <>
      <Card className="mx-auto w-full max-w-5xl gap-0 py-0 shadow-none">
        <div className="flex flex-col gap-1 px-4 pt-5 sm:px-6">
          <h2 className="font-heading text-base leading-snug font-medium">
            Vendor bills
          </h2>
          <p className="text-muted-foreground text-sm">
            Track what suppliers have billed and what still needs approval.
          </p>
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as typeof tab);
            setRowSelection({});
          }}
          className="mt-3 border-b px-4 sm:px-6"
        >
          <div>
            <TabsList variant="line">
              {(["all", "draft", "review", "paid"] as const).map((key) => (
                <TabsTrigger key={key} value={key} className="gap-2">
                  {key === "all" ? "All" : statusMeta[key].tab}
                  <Badge
                    variant="secondary"
                    className="hidden h-5 min-w-5 px-1.5 tabular-nums sm:inline-flex"
                  >
                    {counts[key]}
                  </Badge>
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3 sm:px-6">
          <InputGroup className="min-w-0 flex-1 sm:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search vendor, number, category"
              aria-label="Search bills"
            />
          </InputGroup>
          <Button
            variant="outline"
            size="icon"
            className={cn("sm:hidden", filtersOpen && "bg-muted")}
            aria-expanded={filtersOpen}
            aria-label="Toggle filters"
            onClick={() => setFiltersOpen((prev) => !prev)}
          >
            <SlidersHorizontal />
            {filterCount > 0 && (
              <span className="sr-only">{filterCount} active</span>
            )}
          </Button>
          <div
            className={cn(
              "w-full items-center gap-2 sm:flex sm:w-auto",
              filtersOpen ? "flex" : "hidden",
            )}
          >
            <Select value={owner} onValueChange={(v) => v && setOwner(v)}>
              <SelectTrigger
                className="w-full sm:w-44"
                aria-label="Filter by owner"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All owners</SelectItem>
                {owners.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedIds.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" className="ml-auto" />}>{selectedIds.length}selected
                                            <ChevronDown /></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Bulk actions</DropdownMenuLabel>
                <DropdownMenuItem
                  onSelect={() => {
                    updateStatus(selectedIds, "paid");
                    setRowSelection({});
                  }}
                >
                  <CircleCheck />
                  Mark as paid
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => {
                    updateStatus(selectedIds, "review");
                    setRowSelection({});
                  }}
                >
                  <Clock />
                  Send to review
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => removeBills(selectedIds)}
                >
                  <Trash2 />
                  Delete {selectedIds.length}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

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
                      header.column.id === "actions" && "w-12",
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
                        <FileSearch />
                      </EmptyMedia>
                      <EmptyTitle>No bills here</EmptyTitle>
                      <EmptyDescription>
                        {hasFilters
                          ? "Nothing matches the current search or owner."
                          : "Bills in this stage will show up here."}
                      </EmptyDescription>
                    </EmptyHeader>
                    {hasFilters && (
                      <EmptyContent>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setQuery("");
                            setOwner("all");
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
          {rows.length > 0 && (
            <TableFooter className="bg-transparent">
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={columns.length}
                  className="px-4 py-3 sm:px-6"
                >
                  <div className="flex items-center justify-between gap-4 text-sm">
                    <span className="text-muted-foreground font-normal">
                      {rows.length} {rows.length === 1 ? "bill" : "bills"}
                    </span>
                    <span className="tabular-nums">
                      <span className="text-muted-foreground mr-2 font-normal">
                        Total
                      </span>
                      {currency.format(visibleTotal)}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </Card>

      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="sm:max-w-md">
          {viewing && (
            <>
              <DialogHeader>
                <DialogTitle>{viewing.vendor}</DialogTitle>
                <DialogDescription className="font-mono">
                  {viewing.number}
                </DialogDescription>
              </DialogHeader>
              <div className="bg-muted/40 rounded-xl border p-4">
                <div className="text-muted-foreground text-sm">Amount due</div>
                <div className="font-heading text-2xl font-semibold">
                  {currency.format(viewing.amount)}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <dt className="text-muted-foreground">Status</dt>
                <dd className="justify-self-end">
                  <StatusBadge
                    status={
                      bills.find((b) => b.id === viewing.id)?.status ??
                      viewing.status
                    }
                  />
                </dd>
                <dt className="text-muted-foreground">Category</dt>
                <dd className="justify-self-end">{viewing.category}</dd>
                <dt className="text-muted-foreground">Received</dt>
                <dd className="justify-self-end tabular-nums">
                  {formatDate(viewing.date)}
                </dd>
                <dt className="text-muted-foreground">Owner</dt>
                <dd className="justify-self-end">{viewing.owner}</dd>
              </dl>
              <DialogFooter>
                <Button variant="outline" onClick={() => setViewOpen(false)}>
                  Close
                </Button>
                {(bills.find((b) => b.id === viewing.id)?.status ??
                  viewing.status) !== "paid" && (
                  <Button
                    onClick={() => {
                      updateStatus([viewing.id], "paid");
                      setViewOpen(false);
                    }}
                  >
                    <CircleCheck />
                    Mark as paid
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
