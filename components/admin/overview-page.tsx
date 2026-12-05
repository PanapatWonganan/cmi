"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  ArchiveIcon,
  BellRingIcon,
  ChevronRightIcon,
  PartyPopperIcon,
  UserXIcon,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";

import { baht, useApi } from "./api";

type DailySales = {
  date: string;
  revenue: number;
  profit: number;
  orders: number;
};

type Overview = {
  today: DailySales;
  revenue30: number;
  profit30: number;
  orders30: number;
  daily: DailySales[];
  lowCount: number;
  deadCount: number;
  deadValue: number;
  dueCount: number;
  riskCount: number;
  recentSales: {
    id: number;
    productName: string;
    customerName: string;
    qty: number;
    total: number;
    soldAt: string;
  }[];
};

const chartConfig = {
  revenue: { label: "ยอดขาย", color: "var(--chart-1)" },
  profit: { label: "กำไร", color: "var(--chart-2)" },
} satisfies ChartConfig;

const shortDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
  });

function Alerts({ data }: { data: Overview }) {
  const items = [
    {
      count: data.lowCount,
      label: "สินค้าใกล้หมด",
      detail: "รีบสั่งของเพิ่มก่อนขายไม่ได้",
      href: "/dashboard/stock?status=low",
      icon: AlertTriangleIcon,
      tone: "text-amber-600",
    },
    {
      count: data.deadCount,
      label: "Dead stock",
      detail: `ทุนจม ${baht.format(data.deadValue)}`,
      href: "/dashboard/stock?status=dead",
      icon: ArchiveIcon,
      tone: "text-destructive",
    },
    {
      count: data.dueCount,
      label: "ลูกค้าถึงรอบติดตาม",
      detail: "วิตามินใกล้หมด ควรทักวันนี้",
      href: "/dashboard/crm?status=due",
      icon: BellRingIcon,
      tone: "text-amber-600",
    },
    {
      count: data.riskCount,
      label: "ลูกค้าเสี่ยงหาย",
      detail: "หมดนานแล้วยังไม่กลับมาซื้อ",
      href: "/dashboard/crm?status=risk",
      icon: UserXIcon,
      tone: "text-destructive",
    },
  ].filter((i) => i.count > 0);

  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle className="text-base">ต้องจัดการวันนี้</CardTitle>
        <CardDescription>รวมแจ้งเตือนจากสต็อกและ CRM</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {items.length === 0 ? (
          <div className="text-muted-foreground flex items-center gap-2 py-4 text-sm">
            <PartyPopperIcon className="size-4 text-emerald-600" />
            ไม่มีเรื่องด่วนวันนี้
          </div>
        ) : (
          items.map((item) => (
            <Link
              key={item.label}
              href={item.href}
              className="hover:bg-muted/60 -mx-2 flex items-center gap-3 rounded-lg px-2 py-2 transition-colors"
            >
              <item.icon className={`size-4 shrink-0 ${item.tone}`} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">
                  {item.label}{" "}
                  <span className={`${item.tone} font-semibold`}>
                    {item.count} รายการ
                  </span>
                </span>
                <span className="text-muted-foreground truncate text-xs">
                  {item.detail}
                </span>
              </span>
              <ChevronRightIcon className="text-muted-foreground size-4" />
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function OverviewPage() {
  const { data, loading, error } = useApi<Overview>("/api/overview");

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">ภาพรวมร้าน</h1>
        <p className="text-muted-foreground text-sm">
          ยอดขาย กำไร และสิ่งที่ต้องจัดการวันนี้
        </p>
      </div>

      {error ? (
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-sm">เชื่อมต่อ API ไม่ได้</CardTitle>
            <CardDescription>
              ตรวจสอบว่า Go server รันอยู่ที่พอร์ต 8080 — {error}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : loading || !data ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
          <Skeleton className="h-72 rounded-xl" />
        </>
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <Card className="shadow-none">
              <CardHeader>
                <CardDescription>ยอดขายวันนี้</CardDescription>
                <CardTitle className="text-2xl font-bold tabular-nums">
                  {baht.format(data.today.revenue)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">
                  {data.today.orders} รายการขาย
                </p>
              </CardContent>
            </Card>
            <Card className="shadow-none">
              <CardHeader>
                <CardDescription>กำไรวันนี้</CardDescription>
                <CardTitle className="text-2xl font-bold tabular-nums text-emerald-600">
                  {baht.format(data.today.profit)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">
                  {data.today.revenue > 0
                    ? `margin ${((data.today.profit / data.today.revenue) * 100).toFixed(0)}%`
                    : "ยังไม่มียอดขายวันนี้"}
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
                  {data.orders30} รายการขาย
                </p>
              </CardContent>
            </Card>
            <Card className="shadow-none">
              <CardHeader>
                <CardDescription>กำไรขั้นต้น 30 วัน</CardDescription>
                <CardTitle className="text-2xl font-bold tabular-nums text-emerald-600">
                  {baht.format(data.profit30)}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-sm">
                  margin{" "}
                  {data.revenue30 > 0
                    ? ((data.profit30 / data.revenue30) * 100).toFixed(1)
                    : 0}
                  %
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="shadow-none xl:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">
                  ยอดขายรายวัน (30 วัน)
                </CardTitle>
                <CardDescription>
                  เส้นล่างคือกำไรขั้นต้นของแต่ละวัน
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={chartConfig}
                  className="h-64 w-full"
                >
                  <AreaChart data={data.daily} margin={{ left: 12, right: 12 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis
                      dataKey="date"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      minTickGap={28}
                      tickFormatter={shortDate}
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={52}
                      tickFormatter={(v: number) =>
                        v >= 1000 ? `${Math.round(v / 1000)}k` : String(v)
                      }
                    />
                    <ChartTooltip
                      content={
                        <ChartTooltipContent
                          labelFormatter={(value) => shortDate(String(value))}
                        />
                      }
                    />
                    <Area
                      dataKey="revenue"
                      type="monotone"
                      fill="var(--color-revenue)"
                      fillOpacity={0.15}
                      stroke="var(--color-revenue)"
                      strokeWidth={2}
                    />
                    <Area
                      dataKey="profit"
                      type="monotone"
                      fill="var(--color-profit)"
                      fillOpacity={0.15}
                      stroke="var(--color-profit)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ChartContainer>
              </CardContent>
            </Card>
            <Alerts data={data} />
          </div>

          <Card className="gap-0 overflow-hidden p-0 shadow-none">
            <div className="border-b p-4">
              <h2 className="text-base font-semibold">การขายล่าสุด</h2>
            </div>
            {data.recentSales.length === 0 ? (
              <p className="text-muted-foreground p-4 text-sm">
                ยังไม่มีการขาย — เริ่มที่หน้า{" "}
                <Link href="/dashboard/stock" className="text-primary-strong">
                  สต็อกสินค้า
                </Link>
              </p>
            ) : (
              <ul className="divide-y">
                {data.recentSales.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{s.productName}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        × {s.qty} · {s.customerName}
                      </span>
                    </span>
                    <span className="text-muted-foreground hidden sm:inline">
                      {shortDate(s.soldAt)}
                    </span>
                    <span className="font-medium tabular-nums">
                      {baht.format(s.total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
