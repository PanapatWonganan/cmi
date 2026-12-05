"use client";

import * as React from "react";
import {
  ImageUpIcon,
  MoreHorizontalIcon,
  PackageIcon,
  PackagePlusIcon,
  PackageSearchIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ShoppingCartIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

import {
  baht,
  deleteProduct,
  notifyDataChanged,
  stockStatusMeta,
  thaiDate,
  useApi,
  type StockRow,
  type StockSummary,
} from "./api";
import { useAuth } from "./auth";
import { ProductFormDialog } from "./product-form-dialog";
import { ReceiveStockDialog } from "./receive-stock-dialog";
import { SaleDialog } from "./sale-dialog";
import { UploadImageDialog } from "./upload-image-dialog";

const TABS = [
  { value: "all", label: "ทั้งหมด" },
  { value: "low", label: "ใกล้หมด" },
  { value: "dead", label: "Dead stock" },
];

function SummaryRow() {
  const { data, loading, error } = useApi<StockSummary>("/api/stock/summary");

  if (error) {
    return (
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-sm">เชื่อมต่อ API ไม่ได้</CardTitle>
          <CardDescription>
            ตรวจสอบว่า Go server รันอยู่ที่พอร์ต 8080 — {error}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  if (loading || !data) {
    return (
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>มูลค่าสต็อกคงเหลือ (ทุน)</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {baht.format(data.stockValue)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            {data.skuCount} SKU · ใกล้หมด {data.lowCount} รายการ
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>ยอดขาย 30 วัน</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {baht.format(data.revenue30)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            ต้นทุนขาย (COGS){" "}
            <span className="text-foreground font-medium">
              {baht.format(data.cogs30)}
            </span>
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>กำไรขั้นต้น 30 วัน</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums text-emerald-600">
            {baht.format(data.grossProfit30)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            อัตรากำไรขั้นต้น{" "}
            <span className="text-foreground font-medium">
              {data.marginPct.toFixed(1)}%
            </span>
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>Dead stock (ไม่ขยับ ≥ 60 วัน)</CardDescription>
          <CardTitle className="text-destructive text-2xl font-bold tabular-nums">
            {data.deadCount} SKU
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            ทุนจมอยู่{" "}
            <span className="text-foreground font-medium">
              {baht.format(data.deadValue)}
            </span>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function StockTable() {
  const isOwner = useAuth()?.role === "owner";
  const [tab, setTab] = React.useState("all");

  // เปิดแท็บตามลิงก์จากหน้าภาพรวม (?status=low|dead)
  React.useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("status");
    if (s && TABS.some((t) => t.value === s)) setTab(s);
  }, []);
  const [q, setQ] = React.useState("");
  const [uploadFor, setUploadFor] = React.useState<StockRow | null>(null);
  const [salePrefill, setSalePrefill] = React.useState<{
    productId?: string;
  } | null>(null);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editFor, setEditFor] = React.useState<StockRow | null>(null);
  const [receiveFor, setReceiveFor] = React.useState<StockRow | null>(null);
  const [deleteFor, setDeleteFor] = React.useState<StockRow | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  async function confirmDelete() {
    if (!deleteFor) return;
    setDeleting(true);
    try {
      await deleteProduct(deleteFor.id);
      toast.success(`ลบ ${deleteFor.name} แล้ว`);
      notifyDataChanged();
      setDeleteFor(null);
    } catch (err) {
      toast.error(
        `ลบไม่สำเร็จ: ${err instanceof Error ? err.message : err}`,
      );
    } finally {
      setDeleting(false);
    }
  }
  const query = new URLSearchParams();
  if (tab !== "all") query.set("status", tab);
  if (q.trim()) query.set("q", q.trim());
  const { data, loading, error } = useApi<StockRow[]>(
    `/api/stock?${query.toString()}`,
  );

  return (
    <Card className="gap-0 overflow-hidden p-0 shadow-none">
      <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-semibold">สต็อกสินค้า</h2>
          <p className="text-muted-foreground text-sm">
            ต้นทุน กำไรต่อหน่วย ยอดขาย 30 วัน และสถานะการหมุนของสต็อก
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <InputGroup className="sm:w-56">
            <InputGroupAddon>
              <SearchIcon className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="ค้นหา SKU / ชื่อสินค้า"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </InputGroup>
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList>
              {TABS.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
          {isOwner && (
            <Button variant="outline" onClick={() => setCreateOpen(true)}>
              <PlusIcon />
              เพิ่มสินค้า
            </Button>
          )}
          <Button onClick={() => setSalePrefill({})}>
            <ShoppingCartIcon />
            บันทึกการขาย
          </Button>
        </div>
      </div>

      {error ? (
        <Empty className="py-12">
          <EmptyHeader>
            <EmptyTitle>เชื่อมต่อ API ไม่ได้</EmptyTitle>
            <EmptyDescription>
              ตรวจสอบว่า Go server รันอยู่ ({error})
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : loading && !data ? (
        <div className="space-y-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : !data || data.length === 0 ? (
        <Empty className="py-12">
          <EmptyHeader>
            <PackageSearchIcon className="text-muted-foreground mx-auto size-8" />
            <EmptyTitle>ไม่พบสินค้า</EmptyTitle>
            <EmptyDescription>ลองเปลี่ยนคำค้นหาหรือแท็บสถานะ</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader className="bg-table-header">
            <TableRow>
              <TableHead className="w-14">รูป</TableHead>
              <TableHead>สินค้า</TableHead>
              <TableHead className="text-right">คงเหลือ</TableHead>
              <TableHead className="hidden text-right md:table-cell">
                ทุน/หน่วย
              </TableHead>
              <TableHead className="hidden text-right md:table-cell">
                ราคาขาย
              </TableHead>
              <TableHead className="hidden text-right lg:table-cell">
                Margin
              </TableHead>
              <TableHead className="text-right">ขาย 30 วัน</TableHead>
              <TableHead className="hidden text-right xl:table-cell">
                กำไร 30 วัน
              </TableHead>
              <TableHead className="hidden lg:table-cell">
                ขายล่าสุด
              </TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => {
              const meta = stockStatusMeta[row.status];
              return (
                <TableRow key={row.id}>
                  <TableCell>
                    <button
                      type="button"
                      onClick={() => setUploadFor(row)}
                      title="อัพโหลด/เปลี่ยนรูปสินค้า"
                      className="border-input hover:border-primary group flex size-10 items-center justify-center overflow-hidden rounded-md border transition-colors"
                    >
                      {row.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={row.imageUrl}
                          alt={row.name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <PackageIcon className="text-muted-foreground group-hover:text-primary size-4" />
                      )}
                    </button>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{row.name}</span>
                      <span className="text-muted-foreground text-xs">
                        {row.sku} · {row.category}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    <div className="flex flex-col items-end">
                      <span
                        className={
                          row.onHand <= row.reorder
                            ? "text-destructive font-medium"
                            : "font-medium"
                        }
                      >
                        {row.onHand}
                      </span>
                      {row.coverDays >= 0 && (
                        <span className="text-muted-foreground text-xs">
                          พอขาย ~{row.coverDays} วัน
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">
                    {baht.format(row.unitCost)}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums md:table-cell">
                    {baht.format(row.unitPrice)}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums lg:table-cell">
                    {row.marginPct.toFixed(0)}%
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.sold30}
                  </TableCell>
                  <TableCell className="hidden text-right font-medium tabular-nums text-emerald-600 xl:table-cell">
                    {baht.format(row.profit30)}
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden lg:table-cell">
                    {thaiDate(row.lastSale)}
                    <span className="text-muted-foreground/70 block text-xs">
                      {row.daysSinceSale} วันก่อน
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="gap-1.5">
                      <span className={`size-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`เมนู ${row.name}`}
                          />
                        }
                      >
                        <MoreHorizontalIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() =>
                            setSalePrefill({ productId: row.id })
                          }
                        >
                          <ShoppingCartIcon />
                          บันทึกการขาย
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setReceiveFor(row)}>
                          <PackagePlusIcon />
                          รับของเข้า
                        </DropdownMenuItem>
                        {isOwner && (
                          <DropdownMenuItem onClick={() => setEditFor(row)}>
                            <PencilIcon />
                            แก้ไขสินค้า
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => setUploadFor(row)}>
                          <ImageUpIcon />
                          อัพโหลดรูป
                        </DropdownMenuItem>
                        {isOwner && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => setDeleteFor(row)}
                            >
                              <Trash2Icon />
                              ลบสินค้า
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      <UploadImageDialog
        product={uploadFor}
        open={uploadFor !== null}
        onOpenChange={(o) => {
          if (!o) setUploadFor(null);
        }}
      />
      {salePrefill !== null && (
        <SaleDialog
          open
          onOpenChange={(o) => {
            if (!o) setSalePrefill(null);
          }}
          prefill={salePrefill}
        />
      )}
      {createOpen && (
        <ProductFormDialog
          product={null}
          open
          onOpenChange={(o) => {
            if (!o) setCreateOpen(false);
          }}
        />
      )}
      {editFor !== null && (
        <ProductFormDialog
          product={editFor}
          open
          onOpenChange={(o) => {
            if (!o) setEditFor(null);
          }}
        />
      )}
      <ReceiveStockDialog
        product={receiveFor}
        open={receiveFor !== null}
        onOpenChange={(o) => {
          if (!o) setReceiveFor(null);
        }}
      />
      <AlertDialog
        open={deleteFor !== null}
        onOpenChange={(o) => {
          if (!o) setDeleteFor(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>ลบสินค้า?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteFor?.name} ({deleteFor?.sku}) จะถูกลบถาวร
              สินค้าที่มีประวัติขายแล้วระบบจะไม่ยอมลบ
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>ยกเลิก</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
              disabled={deleting}
            >
              ลบสินค้า
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

export function StockPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">สต็อกสินค้า</h1>
        <p className="text-muted-foreground text-sm">
          มูลค่าสต็อก ต้นทุนขาย กำไรขั้นต้น และ dead stock · ข้อมูลจาก Go API
        </p>
      </div>
      <SummaryRow />
      <StockTable />
    </div>
  );
}
