"use client";

import * as React from "react";
import {
  type ColumnDef,
  type ExpandedState,
  type RowSelectionState,
  type SortingState,
  flexRender,
  getCoreRowModel,
  getExpandedRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Ban,
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Coffee,
  Copy,
  CupSoda,
  Leaf,
  Milk,
  MoreHorizontal,
  Package,
  PackageCheck,
  PackageSearch,
  Trash2,
  Truck,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Checkbox } from "@/components/ui/checkbox";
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
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

type Status = "processing" | "shipped" | "delivered" | "cancelled";
type ProductKind = "beans" | "milk" | "cups" | "tea" | "supplies";

type LineItem = {
  id: string;
  name: string;
  sku: string;
  kind: ProductKind;
  quantity: number;
  price: number;
};

type Order = {
  id: string;
  number: string;
  customer: string;
  city: string;
  email: string;
  placed: string;
  status: Status;
  carrier: string;
  shipping: number;
  items: LineItem[];
};

const initialOrders: Order[] = [
  {
    id: "o1",
    number: "WS-4418",
    customer: "Copper Kettle Cafe",
    city: "Boise, ID",
    email: "orders@copperkettle.co",
    placed: "2026-10-03",
    status: "processing",
    carrier: "Ground, 3-5 days",
    shipping: 18,
    items: [
      {
        id: "o1-1",
        name: "Guji Natural, whole bean 1 kg",
        sku: "BN-GUJ-1K",
        kind: "beans",
        quantity: 6,
        price: 31.5,
      },
      {
        id: "o1-2",
        name: "Barista oat drink, 6 pack",
        sku: "MK-OAT-6P",
        kind: "milk",
        quantity: 4,
        price: 17.4,
      },
      {
        id: "o1-3",
        name: "Double wall cup 12 oz, 500 ct",
        sku: "CP-DW12-500",
        kind: "cups",
        quantity: 2,
        price: 64,
      },
    ],
  },
  {
    id: "o2",
    number: "WS-4417",
    customer: "Harbor Light Roasters",
    city: "Tacoma, WA",
    email: "buying@harborlight.com",
    placed: "2026-10-02",
    status: "shipped",
    carrier: "Freight, ETA Oct 6",
    shipping: 42,
    items: [
      {
        id: "o2-1",
        name: "Huila Washed, whole bean 5 kg",
        sku: "BN-HUI-5K",
        kind: "beans",
        quantity: 3,
        price: 139,
      },
      {
        id: "o2-2",
        name: "Unbleached filter papers, 1000 ct",
        sku: "SP-FLT-1000",
        kind: "supplies",
        quantity: 2,
        price: 28.75,
      },
    ],
  },
  {
    id: "o3",
    number: "WS-4416",
    customer: "Fernleaf Bakery",
    city: "Missoula, MT",
    email: "hello@fernleafbakery.com",
    placed: "2026-10-01",
    status: "delivered",
    carrier: "Ground, delivered Oct 3",
    shipping: 12,
    items: [
      {
        id: "o3-1",
        name: "Ceremonial matcha tin, 250 g",
        sku: "TE-MAT-250",
        kind: "tea",
        quantity: 2,
        price: 46,
      },
      {
        id: "o3-2",
        name: "Decaf Sierra blend 1 kg",
        sku: "BN-DCF-1K",
        kind: "beans",
        quantity: 3,
        price: 27.9,
      },
      {
        id: "o3-3",
        name: "Almond barista drink, 6 pack",
        sku: "MK-ALM-6P",
        kind: "milk",
        quantity: 2,
        price: 19.2,
      },
      {
        id: "o3-4",
        name: "Compostable lids, 500 ct",
        sku: "CP-LID-500",
        kind: "cups",
        quantity: 1,
        price: 22.5,
      },
    ],
  },
  {
    id: "o4",
    number: "WS-4415",
    customer: "Northside Juice Co",
    city: "Spokane, WA",
    email: "ops@northsidejuice.com",
    placed: "2026-09-30",
    status: "processing",
    carrier: "Ground, 3-5 days",
    shipping: 9,
    items: [
      {
        id: "o4-1",
        name: "Cold brew pouches, 24 ct",
        sku: "SP-CBP-24",
        kind: "supplies",
        quantity: 5,
        price: 15.8,
      },
    ],
  },
  {
    id: "o5",
    number: "WS-4414",
    customer: "Lantern Street Diner",
    city: "Helena, MT",
    email: "manager@lanternstreet.net",
    placed: "2026-09-28",
    status: "cancelled",
    carrier: "Not shipped",
    shipping: 0,
    items: [
      {
        id: "o5-1",
        name: "House espresso blend 1 kg",
        sku: "BN-ESP-1K",
        kind: "beans",
        quantity: 8,
        price: 24.6,
      },
      {
        id: "o5-2",
        name: "Hot cup 8 oz, 1000 ct",
        sku: "CP-H8-1000",
        kind: "cups",
        quantity: 1,
        price: 71,
      },
    ],
  },
  {
    id: "o6",
    number: "WS-4413",
    customer: "Summit Coworking",
    city: "Bend, OR",
    email: "facilities@summitcowork.io",
    placed: "2026-09-27",
    status: "shipped",
    carrier: "Ground, ETA Oct 5",
    shipping: 15,
    items: [
      {
        id: "o6-1",
        name: "Breakfast blend, ground 1 kg",
        sku: "BN-BRK-1K",
        kind: "beans",
        quantity: 4,
        price: 22.4,
      },
      {
        id: "o6-2",
        name: "Earl grey loose leaf, 500 g",
        sku: "TE-EGR-500",
        kind: "tea",
        quantity: 2,
        price: 18.9,
      },
      {
        id: "o6-3",
        name: "Barista oat drink, 6 pack",
        sku: "MK-OAT-6P",
        kind: "milk",
        quantity: 3,
        price: 17.4,
      },
    ],
  },
  {
    id: "o7",
    number: "WS-4412",
    customer: "Willow & Stone Hotel",
    city: "Coeur d'Alene, ID",
    email: "fnb@willowstone.com",
    placed: "2026-09-25",
    status: "delivered",
    carrier: "Freight, delivered Sep 29",
    shipping: 38,
    items: [
      {
        id: "o7-1",
        name: "Guji Natural, whole bean 5 kg",
        sku: "BN-GUJ-5K",
        kind: "beans",
        quantity: 2,
        price: 148,
      },
      {
        id: "o7-2",
        name: "Chamomile sachets, 100 ct",
        sku: "TE-CHA-100",
        kind: "tea",
        quantity: 3,
        price: 21.5,
      },
    ],
  },
];

const statusMeta: Record<
  Status,
  { label: string; className: string; dot: string }
> = {
  processing: {
    label: "Processing",
    className: "text-foreground",
    dot: "bg-muted-foreground",
  },
  shipped: {
    label: "Shipped",
    className: "text-foreground",
    dot: "bg-primary",
  },
  delivered: {
    label: "Delivered",
    className: "text-green-600 dark:text-green-400",
    dot: "bg-green-600 dark:bg-green-400",
  },
  cancelled: {
    label: "Cancelled",
    className: "text-rose-600 dark:text-rose-400",
    dot: "bg-rose-600 dark:bg-rose-400",
  },
};

const kindIcon: Record<
  ProductKind,
  React.ComponentType<{ className?: string }>
> = {
  beans: Coffee,
  milk: Milk,
  cups: CupSoda,
  tea: Leaf,
  supplies: Package,
};

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

const formatDate = (value: string) =>
  new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

const subtotalOf = (order: Order) =>
  order.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
const unitsOf = (order: Order) =>
  order.items.reduce((sum, item) => sum + item.quantity, 0);
const totalOf = (order: Order) => subtotalOf(order) + order.shipping;

const initials = (name: string) =>
  name
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

type Filter = "all" | Status;
type ColumnMeta = { className?: string };

function SortButton({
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
    <Button
      variant="ghost"
      size="sm"
      className={cn(align === "right" ? "-mr-3 ml-auto flex" : "-ml-3")}
      onClick={onClick}
    >
      {label}
      <Icon className={cn(!sorted && "text-muted-foreground")} />
    </Button>
  );
}

function OrderDetails({ order }: { order: Order }) {
  const subtotal = subtotalOf(order);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
      <ul className="bg-background min-w-0 divide-y rounded-lg border">
        {order.items.map((item) => {
          const Icon = kindIcon[item.kind];
          return (
            <li key={item.id} className="flex items-center gap-3 p-3">
              <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-md border">
                <Icon className="text-foreground size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium sm:truncate">
                  {item.name}
                </p>
                <p className="text-muted-foreground text-xs">
                  {item.sku}
                  <span className="sm:hidden">
                    {" "}
                    &middot; {item.quantity} x {currency.format(item.price)}
                  </span>
                </p>
              </div>
              <span className="text-muted-foreground hidden text-sm tabular-nums sm:block">
                {item.quantity} x {currency.format(item.price)}
              </span>
              <span className="text-right text-sm font-medium tabular-nums sm:w-20">
                {currency.format(item.quantity * item.price)}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="bg-background flex flex-col gap-3 rounded-lg border p-4 text-sm">
        <div className="flex items-center gap-2">
          <Truck className="text-muted-foreground size-4" />
          <span className="text-muted-foreground">{order.carrier}</span>
        </div>
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 border-t pt-3 tabular-nums">
          <dt className="text-muted-foreground">
            Subtotal ({unitsOf(order)} units)
          </dt>
          <dd className="text-right">{currency.format(subtotal)}</dd>
          <dt className="text-muted-foreground">Shipping</dt>
          <dd className="text-right">
            {order.shipping ? currency.format(order.shipping) : "Free"}
          </dd>
          <dt className="font-medium">Total</dt>
          <dd className="text-right font-semibold">
            {currency.format(totalOf(order))}
          </dd>
        </dl>
      </div>
    </div>
  );
}

export default function WholesaleOrdersTable() {
  const [orders, setOrders] = React.useState<Order[]>(initialOrders);
  const [filter, setFilter] = React.useState<Filter>("all");
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({});
  const [expanded, setExpanded] = React.useState<ExpandedState>({ o1: true });

  const setStatus = React.useCallback((ids: string[], status: Status) => {
    setOrders((prev) =>
      prev.map((o) => (ids.includes(o.id) ? { ...o, status } : o)),
    );
  }, []);

  const removeOrders = React.useCallback((ids: string[]) => {
    setOrders((prev) => prev.filter((o) => !ids.includes(o.id)));
    setRowSelection((prev) => {
      const next = { ...prev };
      ids.forEach((id) => delete next[id]);
      return next;
    });
  }, []);

  const columns = React.useMemo<ColumnDef<Order>[]>(
    () => [
      {
        id: "select",
        meta: { className: "w-10" },
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllRowsSelected()}
            indeterminate={!table.getIsAllRowsSelected() && table.getIsSomeRowsSelected()}
            onCheckedChange={(value) => table.toggleAllRowsSelected(!!value)}
            aria-label="Select all orders"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            onClick={(event) => event.stopPropagation()}
            aria-label={`Select order ${row.original.number}`}
          />
        ),
      },
      {
        id: "expander",
        meta: { className: "w-10 pl-0" },
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-expanded={row.getIsExpanded()}
            aria-controls={`order-${row.id}-details`}
            aria-label={`${row.getIsExpanded() ? "Hide" : "Show"} items in ${row.original.number}`}
            onClick={(event) => {
              event.stopPropagation();
              row.toggleExpanded();
            }}
          >
            <ChevronDown
              className={cn(
                "text-muted-foreground transition-transform",
                row.getIsExpanded() && "rotate-180",
              )}
            />
          </Button>
        ),
      },
      {
        accessorKey: "number",
        header: "Order",
        cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-medium tabular-nums">
              {row.original.number}
            </span>
            <span className="text-muted-foreground text-xs sm:hidden">
              {formatDate(row.original.placed)}
            </span>
          </div>
        ),
      },
      {
        id: "customer",
        accessorFn: (row) => row.customer,
        header: "Customer",
        cell: ({ row }) => (
          <div className="flex min-w-44 items-center gap-3">
            <Avatar className="hidden size-8 sm:flex">
              <AvatarFallback className="text-xs font-medium">
                {initials(row.original.customer)}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-medium">
                {row.original.customer}
              </span>
              <span className="text-muted-foreground truncate text-xs">
                {row.original.city}
              </span>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "placed",
        meta: { className: "hidden sm:table-cell" },
        header: ({ column }) => (
          <SortButton
            label="Placed"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <span className="text-muted-foreground whitespace-nowrap">
            {formatDate(row.original.placed)}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        filterFn: "equals",
        cell: ({ row }) => {
          const meta = statusMeta[row.original.status];
          return (
            <Badge variant="outline" className={cn("gap-1.5", meta.className)}>
              <span
                className={cn("size-1.5 rounded-full", meta.dot)}
                aria-hidden
              />
              {meta.label}
            </Badge>
          );
        },
      },
      {
        id: "units",
        accessorFn: (row) => unitsOf(row),
        header: "Items",
        meta: { className: "hidden md:table-cell" },
        cell: ({ row }) => (
          <span className="text-muted-foreground whitespace-nowrap tabular-nums">
            {row.original.items.length}{" "}
            {row.original.items.length === 1 ? "product" : "products"},{" "}
            {unitsOf(row.original)} units
          </span>
        ),
      },
      {
        id: "total",
        accessorFn: (row) => totalOf(row),
        meta: { className: "text-right" },
        header: ({ column }) => (
          <SortButton
            label="Total"
            align="right"
            sorted={column.getIsSorted()}
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          />
        ),
        cell: ({ row }) => (
          <span className="font-medium tabular-nums">
            {currency.format(totalOf(row.original))}
          </span>
        ),
      },
      {
        id: "actions",
        meta: { className: "w-12 text-right" },
        cell: ({ row }) => {
          const order = row.original;
          return (
            <div onClick={(event) => event.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Actions for ${order.number}`} />}><MoreHorizontal /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel>{order.number}</DropdownMenuLabel>
                  <DropdownMenuItem
                    onSelect={() =>
                      navigator.clipboard
                        ?.writeText(order.number)
                        .catch(() => undefined)
                    }
                  >
                    <Copy />
                    Copy order number
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={order.status !== "processing"}
                    onSelect={() => setStatus([order.id], "shipped")}
                  >
                    <Truck />
                    Mark as shipped
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={order.status !== "shipped"}
                    onSelect={() => setStatus([order.id], "delivered")}
                  >
                    <PackageCheck />
                    Mark as delivered
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    disabled={
                      order.status === "cancelled" ||
                      order.status === "delivered"
                    }
                    onSelect={() => setStatus([order.id], "cancelled")}
                  >
                    <Ban />
                    Cancel order
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => removeOrders([order.id])}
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
    [setStatus, removeOrders],
  );

  const columnFilters = React.useMemo(
    () => (filter === "all" ? [] : [{ id: "status", value: filter }]),
    [filter],
  );

  const table = useReactTable({
    data: orders,
    columns,
    getRowId: (row) => row.id,
    state: { sorting, rowSelection, expanded, columnFilters },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    onExpandedChange: setExpanded,
    getRowCanExpand: () => true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getExpandedRowModel: getExpandedRowModel(),
  });

  const rows = table.getRowModel().rows;
  const selectedIds = Object.keys(rowSelection).filter(
    (id) => rowSelection[id],
  );
  const allExpanded =
    rows.length > 0 && rows.every((row) => row.getIsExpanded());
  const openValue = orders
    .filter((o) => o.status === "processing" || o.status === "shipped")
    .reduce((sum, o) => sum + totalOf(o), 0);
  const countFor = (value: Filter) =>
    value === "all"
      ? orders.length
      : orders.filter((o) => o.status === value).length;
  const colSpan = table.getVisibleLeafColumns().length;

  const toggleAll = () => {
    if (allExpanded) {
      setExpanded({});
    } else {
      setExpanded(Object.fromEntries(rows.map((row) => [row.id, true])));
    }
  };

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "processing", label: "Processing" },
    { value: "shipped", label: "Shipped" },
    { value: "delivered", label: "Delivered" },
    { value: "cancelled", label: "Cancelled" },
  ];

  return (
    <Card className="mx-auto w-full max-w-5xl shadow-none">
      <CardHeader>
        <CardTitle className="text-lg">Wholesale orders</CardTitle>
        <CardDescription>
          {orders.length} recent orders, {currency.format(openValue)} still in
          transit or packing
        </CardDescription>
        <CardAction>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleAll}
            disabled={rows.length === 0}
          >
            {allExpanded ? <ChevronsDownUp /> : <ChevronsUpDown />}
            <span className="hidden sm:inline">
              {allExpanded ? "Collapse all" : "Expand all"}
            </span>
            <span className="sr-only sm:hidden">
              {allExpanded ? "Collapse all" : "Expand all"}
            </span>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="-mx-1 overflow-x-auto px-1 pb-1">
          <ToggleGroup
            variant="outline"
            size="sm"
            spacing={0}
            value={[filter]}
            onValueChange={([value]) => {
              if (!value) return;
              setFilter(value as Filter);
              setRowSelection({});
            }}
            aria-label="Filter by status"
          >
            {filters.map((item) => (
              <ToggleGroupItem
                key={item.value}
                value={item.value}
                className="gap-1.5 px-3"
              >
                {item.label}
                <span className="text-muted-foreground text-xs tabular-nums">
                  {countFor(item.value)}
                </span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>

        {selectedIds.length > 0 && (
          <div className="bg-muted/50 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2">
            <span className="text-sm font-medium tabular-nums">
              {selectedIds.length}{" "}
              {selectedIds.length === 1 ? "order" : "orders"} selected
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatus(selectedIds, "shipped");
                  setRowSelection({});
                }}
              >
                <Truck />
                <span className="hidden sm:inline">Mark shipped</span>
                <span className="sr-only sm:hidden">Mark shipped</span>
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatus(selectedIds, "delivered");
                  setRowSelection({});
                }}
              >
                <PackageCheck />
                <span className="hidden sm:inline">Mark delivered</span>
                <span className="sr-only sm:hidden">Mark delivered</span>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => removeOrders(selectedIds)}
              >
                <Trash2 />
                Delete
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
          </div>
        )}

        <div className="@container overflow-hidden rounded-lg border">
          <Table>
            <TableHeader className="bg-muted/50">
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id} className="hover:bg-transparent">
                  {group.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className={cn(
                        "text-muted-foreground first:pl-4 last:pr-4",
                        (header.column.columnDef.meta as ColumnMeta | undefined)
                          ?.className,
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
                  <React.Fragment key={row.id}>
                    <TableRow
                      data-state={row.getIsSelected() ? "selected" : undefined}
                      className={cn(
                        "cursor-pointer",
                        row.getIsExpanded() && "border-b-0",
                      )}
                      onClick={() => row.toggleExpanded()}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell
                          key={cell.id}
                          onClick={
                            cell.column.id === "select"
                              ? (event) => event.stopPropagation()
                              : undefined
                          }
                          className={cn(
                            "py-3 first:pl-4 last:pr-4",
                            (
                              cell.column.columnDef.meta as
                                ColumnMeta | undefined
                            )?.className,
                          )}
                        >
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                    {row.getIsExpanded() && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell
                          id={`order-${row.id}-details`}
                          colSpan={colSpan}
                          className="bg-muted/30 p-0 whitespace-normal"
                        >
                          <div className="sticky left-0 w-[100cqw] p-3 sm:p-4">
                            <OrderDetails order={row.original} />
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                ))
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={colSpan} className="p-0">
                    <Empty className="py-10 whitespace-normal">
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <PackageSearch />
                        </EmptyMedia>
                        <EmptyTitle>No orders here</EmptyTitle>
                        <EmptyDescription>
                          There are no{" "}
                          {filter === "all"
                            ? ""
                            : `${statusMeta[filter as Status].label.toLowerCase()} `}
                          orders right now.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
