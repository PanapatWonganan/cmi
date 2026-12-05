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
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  Apple,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  CopyPlus,
  Croissant,
  CupSoda,
  Download,
  ListFilter,
  LucideIcon,
  Milk,
  MoreHorizontal,
  PackageSearch,
  Pencil,
  Plus,
  Search,
  Snowflake,
  Tag,
  Trash2,
  Wheat,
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
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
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
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Status = "active" | "on-sale" | "backorder" | "draft" | "inactive";
type Unit = "pcs" | "kg" | "L";
type Department =
  "Produce" | "Dairy" | "Bakery" | "Drinks" | "Grains" | "Frozen";

type Item = {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  unit: Unit;
  department: Department;
  status: Status;
};

const departments: Record<Department, { icon: LucideIcon; unit: Unit }> = {
  Produce: { icon: Apple, unit: "kg" },
  Dairy: { icon: Milk, unit: "L" },
  Bakery: { icon: Croissant, unit: "pcs" },
  Drinks: { icon: CupSoda, unit: "L" },
  Grains: { icon: Wheat, unit: "kg" },
  Frozen: { icon: Snowflake, unit: "pcs" },
};

const departmentNames = Object.keys(departments) as Department[];

const statusMeta: Record<Status, { label: string; dot: string }> = {
  active: { label: "Active", dot: "bg-green-600 dark:bg-green-400" },
  "on-sale": { label: "On sale", dot: "bg-chart-2" },
  backorder: { label: "Backorder", dot: "bg-rose-600 dark:bg-rose-400" },
  draft: { label: "Draft", dot: "bg-chart-4" },
  inactive: { label: "Inactive", dot: "bg-muted-foreground" },
};

const statuses = Object.keys(statusMeta) as Status[];

const catalog: { name: string; department: Department }[] = [
  { name: "Honeycrisp Apples", department: "Produce" },
  { name: "Oat Milk Barista", department: "Dairy" },
  { name: "Sourdough Loaf", department: "Bakery" },
  { name: "Sparkling Yuzu", department: "Drinks" },
  { name: "Arborio Rice", department: "Grains" },
  { name: "Mango Sorbet", department: "Frozen" },
  { name: "Heirloom Tomatoes", department: "Produce" },
  { name: "Greek Yogurt", department: "Dairy" },
  { name: "Butter Croissant", department: "Bakery" },
  { name: "Cold Brew Coffee", department: "Drinks" },
  { name: "Rolled Oats", department: "Grains" },
  { name: "Spinach Dumplings", department: "Frozen" },
  { name: "Baby Spinach", department: "Produce" },
  { name: "Aged Cheddar", department: "Dairy" },
  { name: "Seeded Rye", department: "Bakery" },
];

const regions = ["North", "West", "East"];
const statusCycle: Status[] = [
  "active",
  "active",
  "on-sale",
  "active",
  "draft",
  "backorder",
  "inactive",
];

const initialItems: Item[] = Array.from({ length: 45 }, (_, i) => {
  const base = catalog[i % catalog.length];
  const batch = Math.floor(i / catalog.length);
  return {
    id: `itm-${i + 1}`,
    name: batch === 0 ? base.name : `${base.name} ${regions[batch]}`,
    sku: `${base.department.slice(0, 3).toUpperCase()}-${(4100 + i * 53).toString()}`,
    price: Math.round((2.49 + ((i * 7.3) % 36)) * 100) / 100,
    stock:
      statusCycle[i % statusCycle.length] === "backorder"
        ? 0
        : 40 + ((i * 89) % 960),
    unit: departments[base.department].unit,
    department: base.department,
    status: statusCycle[i % statusCycle.length],
  };
});

const money = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});
const count = new Intl.NumberFormat("en-US");

function pageWindow(current: number, total: number): (number | "gap")[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, 4, "gap", total];
  if (current >= total - 2)
    return [1, "gap", total - 3, total - 2, total - 1, total];
  return [1, "gap", current - 1, current, current + 1, "gap", total];
}

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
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
      className={cn("-ml-3 h-8 gap-1.5", className)}
    >
      {label}
      <Icon className={cn("size-3.5", !sorted && "text-muted-foreground")} />
    </Button>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <Badge variant="outline" className="gap-1.5 font-normal">
      <span className={cn("size-1.5 rounded-full", statusMeta[status].dot)} />
      {statusMeta[status].label}
    </Badge>
  );
}

type FormState = {
  name: string;
  price: string;
  stock: string;
  department: Department;
};
const emptyForm: FormState = {
  name: "",
  price: "",
  stock: "",
  department: "Produce",
};

export default function PantryInventoryTable() {
  const [items, setItems] = React.useState<Item[]>(initialItems);
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<Status[]>([]);
  const [dialog, setDialog] = React.useState<
    { mode: "add" } | { mode: "edit"; id: string } | null
  >(null);
  const [form, setForm] = React.useState<FormState>(emptyForm);
  const nextId = React.useRef(initialItems.length + 1);

  const columnFilters = React.useMemo<ColumnFiltersState>(
    () => (statusFilter.length ? [{ id: "status", value: statusFilter }] : []),
    [statusFilter],
  );

  const openEdit = React.useCallback((item: Item) => {
    setForm({
      name: item.name,
      price: String(item.price),
      stock: String(item.stock),
      department: item.department,
    });
    setDialog({ mode: "edit", id: item.id });
  }, []);

  const duplicate = React.useCallback((id: string) => {
    setItems((prev) => {
      const index = prev.findIndex((p) => p.id === id);
      if (index === -1) return prev;
      const source = prev[index];
      const n = nextId.current++;
      const copy: Item = {
        ...source,
        id: `itm-${n}`,
        name: `${source.name} (copy)`,
        sku: `${source.sku}-C${n}`,
        status: "draft",
      };
      const next = [...prev];
      next.splice(index + 1, 0, copy);
      return next;
    });
  }, []);

  const remove = React.useCallback((id: string) => {
    setItems((prev) => prev.filter((p) => p.id !== id));
    setRowSelection((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const columns = React.useMemo<ColumnDef<Item>[]>(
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
            aria-label="Select all on this page"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label={`Select ${row.original.name}`}
          />
        ),
      },
      {
        accessorKey: "name",
        header: ({ column }) => (
          <SortHeader
            label="Item"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => {
          const Icon = departments[row.original.department].icon;
          return (
            <div className="flex items-center gap-3">
              <div className="bg-muted hidden size-9 shrink-0 items-center justify-center rounded-xl border sm:flex">
                <Icon className="text-foreground size-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-medium">{row.original.name}</div>
                <div className="text-muted-foreground flex items-center gap-1.5 text-xs md:hidden">
                  <span className="font-mono">{row.original.sku}</span>
                  <span
                    className={cn(
                      "size-1.5 rounded-full sm:hidden",
                      statusMeta[row.original.status].dot,
                    )}
                  />
                  <span className="sm:hidden">
                    {statusMeta[row.original.status].label}
                  </span>
                </div>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "sku",
        header: ({ column }) => (
          <SortHeader
            label="SKU"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground font-mono text-xs">
            {row.original.sku}
          </span>
        ),
      },
      {
        accessorKey: "department",
        header: ({ column }) => (
          <SortHeader
            label="Department"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground">
            {row.original.department}
          </span>
        ),
      },
      {
        accessorKey: "stock",
        header: ({ column }) => (
          <div className="flex justify-end">
            <SortHeader
              label="Stock"
              sorted={column.getIsSorted()}
              onClick={() =>
                column.toggleSorting(column.getIsSorted() === "asc")
              }
              className="-mr-3 ml-0"
            />
          </div>
        ),
        cell: ({ row }) => {
          const { stock, unit } = row.original;
          return (
            <div
              className={cn(
                "text-right tabular-nums",
                stock === 0
                  ? "text-rose-600 dark:text-rose-400"
                  : stock < 100
                    ? "font-medium"
                    : "text-muted-foreground",
              )}
            >
              {stock === 0 ? "Out" : `${count.format(stock)} ${unit}`}
            </div>
          );
        },
      },
      {
        accessorKey: "price",
        header: ({ column }) => (
          <div className="flex justify-end">
            <SortHeader
              label="Price"
              sorted={column.getIsSorted()}
              onClick={() =>
                column.toggleSorting(column.getIsSorted() === "asc")
              }
              className="-mr-3 ml-0"
            />
          </div>
        ),
        cell: ({ row }) => (
          <div className="text-right font-medium tabular-nums">
            {money.format(row.original.price)}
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
        filterFn: (row, _id, value: Status[]) =>
          value.includes(row.original.status),
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        enableSorting: false,
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <div className="flex justify-end">
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${row.original.name}`} />}><MoreHorizontal /></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem onSelect={() => openEdit(row.original)}>
                  <Pencil /> Edit
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => duplicate(row.original.id)}>
                  <CopyPlus /> Duplicate
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => remove(row.original.id)}
                >
                  <Trash2 /> Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [openEdit, duplicate, remove],
  );

  const table = useReactTable({
    data: items,
    columns,
    state: { sorting, rowSelection, columnFilters, globalFilter: query },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setQuery,
    globalFilterFn: (row, _id, value: string) => {
      const needle = value.trim().toLowerCase();
      if (!needle) return true;
      const { name, sku, department } = row.original;
      return [name, sku, department].some((f) =>
        f.toLowerCase().includes(needle),
      );
    },
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize: 10 } },
  });

  // Keep the page in range after filters or deletes shrink the list.
  const { pageIndex, pageSize } = table.getState().pagination;
  const pageCount = Math.max(table.getPageCount(), 1);
  React.useEffect(() => {
    if (pageIndex > pageCount - 1) table.setPageIndex(pageCount - 1);
  }, [pageIndex, pageCount, table]);
  React.useEffect(() => {
    table.setPageIndex(0);
  }, [query, statusFilter, sorting, table]);

  const rows = table.getRowModel().rows;
  const filteredRows = table.getFilteredRowModel().rows;
  const selectedIds = table.getFilteredSelectedRowModel().rows.map((r) => r.id);
  const hasFilters = Boolean(query || statusFilter.length);
  const firstRow = filteredRows.length ? pageIndex * pageSize + 1 : 0;
  const lastRow = Math.min((pageIndex + 1) * pageSize, filteredRows.length);

  const setSelectedStatus = (status: Status) => {
    setItems((prev) =>
      prev.map((p) => (selectedIds.includes(p.id) ? { ...p, status } : p)),
    );
    setRowSelection({});
  };

  const deleteSelected = () => {
    setItems((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
    setRowSelection({});
  };

  const clearFilters = () => {
    setQuery("");
    setStatusFilter([]);
  };

  const exportCsv = () => {
    const header = [
      "Item",
      "SKU",
      "Department",
      "Stock",
      "Unit",
      "Price",
      "Status",
    ];
    const lines = table
      .getSortedRowModel()
      .rows.map(({ original: p }) =>
        [
          p.name,
          p.sku,
          p.department,
          p.stock,
          p.unit,
          p.price.toFixed(2),
          statusMeta[p.status].label,
        ]
          .map(csvCell)
          .join(","),
      );
    const blob = new Blob([[header.join(","), ...lines].join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "pantry-inventory.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openAdd = () => {
    setForm(emptyForm);
    setDialog({ mode: "add" });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !dialog) return;
    const price = Math.max(0, Number(form.price) || 0);
    const stock = Math.max(0, Math.round(Number(form.stock) || 0));
    if (dialog.mode === "edit") {
      setItems((prev) =>
        prev.map((p) =>
          p.id === dialog.id
            ? {
                ...p,
                name: form.name.trim(),
                price,
                stock,
                department: form.department,
                unit: departments[form.department].unit,
              }
            : p,
        ),
      );
    } else {
      const n = nextId.current++;
      setItems((prev) => [
        {
          id: `itm-${n}`,
          name: form.name.trim(),
          sku: `${form.department.slice(0, 3).toUpperCase()}-${9000 + n}`,
          price,
          stock,
          unit: departments[form.department].unit,
          department: form.department,
          status: "draft",
        },
        ...prev,
      ]);
      setSorting([]);
      clearFilters();
    }
    setDialog(null);
  };

  return (
    <Card className="mx-auto w-full max-w-6xl gap-0 py-0 shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-5">
        <div className="space-y-1">
          <h2 className="leading-none font-semibold">Pantry inventory</h2>
          <p className="text-muted-foreground text-sm">
            {items.length} items across {departmentNames.length} departments
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={exportCsv}
            disabled={!filteredRows.length}
          >
            <Download />
            <span className="hidden sm:inline">Export CSV</span>
            <span className="sr-only sm:hidden">Export CSV</span>
          </Button>
          <Button onClick={openAdd}>
            <Plus /> Add item
          </Button>
        </div>
      </div>

      <div className="flex min-h-14 flex-col gap-2 border-b px-6 py-3 sm:flex-row sm:items-center">
        {selectedIds.length > 0 ? (
          <div className="flex w-full flex-wrap items-center gap-2">
            <span className="text-sm font-medium">
              {selectedIds.length} selected
            </span>
            <div className="ml-auto flex flex-wrap gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRowSelection({})}
              >
                <X /> Clear
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}><Tag />Set status
                                                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  {statuses.map((s) => (
                    <DropdownMenuItem
                      key={s}
                      onSelect={() => setSelectedStatus(s)}
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          statusMeta[s].dot,
                        )}
                      />
                      {statusMeta[s].label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="destructive" size="sm" onClick={deleteSelected}>
                <Trash2 /> Delete
              </Button>
            </div>
          </div>
        ) : (
          <>
            <InputGroup className="sm:max-w-72">
              <InputGroupAddon>
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search item, SKU, department"
                aria-label="Search inventory"
              />
            </InputGroup>
            <div className="flex items-center gap-2 sm:ml-auto">
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}><ListFilter />Status
                                                      {statusFilter.length > 0 && (
                                                        <Badge
                                                          variant="secondary"
                                                          className="px-1.5 tabular-nums"
                                                        >
                                                          {statusFilter.length}
                                                        </Badge>
                                                      )}</DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-44">
                  <DropdownMenuLabel>Filter by status</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {statuses.map((s) => (
                    <DropdownMenuCheckboxItem
                      key={s}
                      checked={statusFilter.includes(s)}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={() =>
                        setStatusFilter((prev) =>
                          prev.includes(s)
                            ? prev.filter((x) => x !== s)
                            : [...prev, s],
                        )
                      }
                    >
                      <span
                        className={cn(
                          "size-1.5 rounded-full",
                          statusMeta[s].dot,
                        )}
                      />
                      {statusMeta[s].label}
                    </DropdownMenuCheckboxItem>
                  ))}
                  {statusFilter.length > 0 && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onSelect={() => setStatusFilter([])}>
                        Clear status
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              {hasFilters && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  Reset
                </Button>
              )}
            </div>
          </>
        )}
      </div>

      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow key={group.id} className="hover:bg-transparent">
              {group.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={cn(
                    "text-muted-foreground first:w-10 first:pl-6 last:pr-6",
                    header.column.id === "sku" && "hidden md:table-cell",
                    header.column.id === "department" && "hidden lg:table-cell",
                    header.column.id === "stock" && "hidden sm:table-cell",
                    header.column.id === "status" && "hidden sm:table-cell",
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
                data-state={row.getIsSelected() && "selected"}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "py-3 first:pl-6 last:pr-6",
                      cell.column.id === "sku" && "hidden md:table-cell",
                      cell.column.id === "department" && "hidden lg:table-cell",
                      cell.column.id === "stock" && "hidden sm:table-cell",
                      cell.column.id === "status" && "hidden sm:table-cell",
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
                      <PackageSearch />
                    </EmptyMedia>
                    <EmptyTitle className="text-base">
                      No items found
                    </EmptyTitle>
                    <EmptyDescription>
                      {items.length
                        ? "Try a different search or status."
                        : "The inventory is empty."}
                    </EmptyDescription>
                  </EmptyHeader>
                  {hasFilters && (
                    <EmptyContent>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearFilters}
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

      <div className="flex flex-col gap-3 border-t px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-muted-foreground flex items-center gap-3 text-sm">
          <Select
            value={String(pageSize)}
            onValueChange={(v) => table.setPageSize(Number(v))}
          >
            <SelectTrigger
              size="sm"
              className="w-18"
              aria-label="Rows per page"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 20, 50].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="tabular-nums">
            {filteredRows.length
              ? `${firstRow}-${lastRow} of ${filteredRows.length}`
              : "No results"}
          </span>
        </div>
        <nav
          aria-label="Pagination"
          className="flex items-center justify-between gap-1"
        >
          <Button
            variant="ghost"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft /> <span className="hidden sm:inline">Previous</span>
            <span className="sr-only sm:hidden">Previous page</span>
          </Button>
          <div className="flex items-center gap-1">
            {pageWindow(pageIndex + 1, pageCount).map((page, i) =>
              page === "gap" ? (
                <span
                  key={`gap-${i}`}
                  className="text-muted-foreground w-6 text-center text-sm"
                >
                  ...
                </span>
              ) : (
                <Button
                  key={page}
                  variant={page === pageIndex + 1 ? "outline" : "ghost"}
                  size="icon-sm"
                  className="tabular-nums"
                  aria-current={page === pageIndex + 1 ? "page" : undefined}
                  onClick={() => table.setPageIndex(page - 1)}
                >
                  {page}
                </Button>
              ),
            )}
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <span className="hidden sm:inline">Next</span>
            <span className="sr-only sm:hidden">Next page</span>{" "}
            <ChevronRight />
          </Button>
        </nav>
      </div>

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => !open && setDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dialog?.mode === "edit" ? "Edit item" : "Add item"}
            </DialogTitle>
            <DialogDescription>
              {dialog?.mode === "edit"
                ? "Update the listing details and stock count."
                : "New items are saved as drafts until you publish them."}
            </DialogDescription>
          </DialogHeader>
          <form id="inventory-item" className="grid gap-4" onSubmit={submit}>
            <div className="grid gap-2">
              <Label htmlFor="inv-name">Item name</Label>
              <Input
                id="inv-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Wildflower Honey"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="inv-dept">Department</Label>
              <Select
                value={form.department}
                onValueChange={(v) =>
                  setForm({ ...form, department: v as Department })
                }
              >
                <SelectTrigger id="inv-dept" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {departmentNames.map((d) => {
                    const Icon = departments[d].icon;
                    return (
                      <SelectItem key={d} value={d}>
                        <Icon /> {d}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="inv-price">Price (USD)</Label>
                <Input
                  id="inv-price"
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="6.50"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="inv-stock">
                  Stock ({departments[form.department].unit})
                </Label>
                <Input
                  id="inv-stock"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  placeholder="120"
                />
              </div>
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="inventory-item"
              disabled={!form.name.trim()}
            >
              {dialog?.mode === "edit" ? "Save changes" : "Add item"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
