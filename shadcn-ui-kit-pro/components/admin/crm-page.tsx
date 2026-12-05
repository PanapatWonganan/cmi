"use client";

import * as React from "react";
import {
  MessageCircleIcon,
  PhoneIcon,
  SearchIcon,
  ShoppingBagIcon,
  StoreIcon,
  UserCheckIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  customerStatusMeta,
  markContacted,
  notifyDataChanged,
  thaiDate,
  useApi,
  type CRMSummary,
  type CustomerRow,
} from "./api";
import { SaleDialog } from "./sale-dialog";

const TABS = [
  { value: "all", label: "ทั้งหมด" },
  { value: "due", label: "ถึงรอบติดตาม" },
  { value: "risk", label: "เสี่ยงหาย" },
  { value: "contacted", label: "ติดตามแล้ว" },
];

const channelIcon: Record<string, React.ElementType> = {
  LINE: MessageCircleIcon,
  โทร: PhoneIcon,
  หน้าร้าน: StoreIcon,
};

function SummaryRow() {
  const { data, loading, error } = useApi<CRMSummary>("/api/crm/summary");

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
          <CardDescription>ลูกค้าทั้งหมด</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {data.customers} ราย
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            ซื้อซ้ำ{" "}
            <span className="text-foreground font-medium">
              {data.repeatPct.toFixed(0)}%
            </span>
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>ถึงรอบติดตาม</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums text-amber-600">
            {data.dueCount} ราย
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            วิตามินใกล้หมด/เพิ่งหมด ควรทักก่อนลูกค้าหาย
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>เสี่ยงหาย</CardDescription>
          <CardTitle className="text-destructive text-2xl font-bold tabular-nums">
            {data.riskCount} ราย
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            วิตามินหมดเกิน 3 สัปดาห์แล้วยังไม่กลับมาซื้อ
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>ติดตามแล้ว (14 วัน)</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {data.contacted7} ราย
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            กดปุ่ม &quot;ติดตามแล้ว&quot; ในตารางเพื่อบันทึก
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function daysLeftLabel(daysLeft: number) {
  if (daysLeft > 0) return `อีก ${daysLeft} วันหมด`;
  if (daysLeft === 0) return "หมดวันนี้";
  return `หมดไปแล้ว ${-daysLeft} วัน`;
}

function CustomersTable() {
  const [tab, setTab] = React.useState("all");

  // เปิดแท็บตามลิงก์จากหน้าภาพรวม (?status=due|risk)
  React.useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("status");
    if (s && TABS.some((t) => t.value === s)) setTab(s);
  }, []);
  const [q, setQ] = React.useState("");
  const query = new URLSearchParams();
  if (tab !== "all") query.set("status", tab);
  if (q.trim()) query.set("q", q.trim());
  const { data, loading, error } = useApi<CustomerRow[]>(
    `/api/crm/customers?${query.toString()}`,
  );
  const [salePrefill, setSalePrefill] = React.useState<{
    productId?: string;
    customerId?: string;
  } | null>(null);

  async function contact(row: CustomerRow) {
    try {
      await markContacted(row.id);
      toast.success(`บันทึกการติดตาม ${row.name} แล้ว`);
      notifyDataChanged();
    } catch (err) {
      toast.error(
        `ทำรายการไม่สำเร็จ: ${err instanceof Error ? err.message : err}`,
      );
    }
  }

  return (
    <Card className="gap-0 overflow-hidden p-0 shadow-none">
      <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-base font-semibold">ติดตามลูกค้าวิตามิน</h2>
          <p className="text-muted-foreground text-sm">
            ประเมินวันที่วิตามินจะหมดจากวันที่ซื้อ × ปริมาณ แล้วเรียงตามความเร่งด่วน
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <InputGroup className="sm:w-56">
            <InputGroupAddon>
              <SearchIcon className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="ค้นหาชื่อ / LINE / สินค้า"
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
            <EmptyTitle>ไม่พบลูกค้า</EmptyTitle>
            <EmptyDescription>ลองเปลี่ยนคำค้นหาหรือแท็บสถานะ</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader className="bg-table-header">
            <TableRow>
              <TableHead>ลูกค้า</TableHead>
              <TableHead className="hidden md:table-cell">ช่องทาง</TableHead>
              <TableHead>สินค้าล่าสุด</TableHead>
              <TableHead className="hidden lg:table-cell">ซื้อล่าสุด</TableHead>
              <TableHead>วิตามินหมด</TableHead>
              <TableHead className="hidden text-right xl:table-cell">
                ยอดสะสม
              </TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead className="w-56" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((row) => {
              const meta = customerStatusMeta[row.status];
              const ChannelIcon = channelIcon[row.channel] ?? MessageCircleIcon;
              return (
                <TableRow key={row.id}>
                  <TableCell>
                    <span className="flex items-center gap-2">
                      <Avatar className="size-7">
                        <AvatarFallback className="text-2xs">
                          {row.name.replace("คุณ", "").slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="flex flex-col">
                        <span className="font-medium">{row.name}</span>
                        <span className="text-muted-foreground text-xs">
                          ซื้อ {row.orders} ครั้ง
                        </span>
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">
                    <span className="text-muted-foreground flex items-center gap-1.5 text-sm">
                      <ChannelIcon className="size-3.5" />
                      {row.channel === "หน้าร้าน" ? row.channel : row.contact}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="flex flex-col">
                      <span className="text-sm">{row.productName}</span>
                      <span className="text-muted-foreground text-xs">
                        × {row.qty}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden lg:table-cell">
                    {thaiDate(row.lastOrder)}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        row.daysLeft <= 0
                          ? "text-destructive text-sm font-medium"
                          : row.daysLeft <= 7
                            ? "text-sm font-medium text-amber-600"
                            : "text-sm"
                      }
                    >
                      {daysLeftLabel(row.daysLeft)}
                    </span>
                    <span className="text-muted-foreground block text-xs">
                      ~{thaiDate(row.runOutDate)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums xl:table-cell">
                    {baht.format(row.totalSpent)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="gap-1.5">
                      <span className={`size-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setSalePrefill({
                            customerId: row.id,
                            productId: row.productId || undefined,
                          })
                        }
                      >
                        <ShoppingBagIcon />
                        ซื้อซ้ำ
                      </Button>
                      {row.status !== "contacted" && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => contact(row)}
                        >
                          <UserCheckIcon />
                          ติดตามแล้ว
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      {salePrefill !== null && (
        <SaleDialog
          open
          onOpenChange={(o) => {
            if (!o) setSalePrefill(null);
          }}
          prefill={salePrefill}
        />
      )}
    </Card>
  );
}

export function CRMPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          ลูกค้า (CRM)
        </h1>
        <p className="text-muted-foreground text-sm">
          ติดตามลูกค้าที่ซื้อวิตามิน — ระบบคำนวณวันที่วิตามินจะหมดและแจ้งว่าใครถึงรอบติดตาม
        </p>
      </div>
      <SummaryRow />
      <CustomersTable />
    </div>
  );
}
