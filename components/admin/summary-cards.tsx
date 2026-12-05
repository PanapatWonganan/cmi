"use client";

import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

import { baht, useApi, type Summary } from "./api";

const palette = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
];

export function SummaryCards() {
  const { data, loading, error } = useApi<Summary>("/api/summary");

  if (error) {
    return (
      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="text-sm">เชื่อมต่อ API ไม่ได้</CardTitle>
          <CardDescription>
            ตรวจสอบว่า Go server (server/) รันอยู่ที่พอร์ต 8080 — {error}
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

  const trendUp = data.totalTrend >= 0;
  const catTotal = data.categories.reduce((acc, c) => acc + c.amount, 0);

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>ยอดจัดซื้อเดือนนี้</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {baht.format(data.totalThisMonth)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-1 text-sm">
            {trendUp ? (
              <TrendingUpIcon className="size-4 text-emerald-600" />
            ) : (
              <TrendingDownIcon className="text-destructive size-4" />
            )}
            <span className={trendUp ? "text-emerald-600" : "text-destructive"}>
              {data.totalTrend.toFixed(1)}%
            </span>
            <span className="text-muted-foreground">จากเดือนก่อน</span>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>รออนุมัติ</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {data.pendingCount} รายการ
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            มูลค่ารวม{" "}
            <span className="text-foreground font-medium">
              {baht.format(data.pendingAmount)}
            </span>
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>จ่ายแล้ว (30 วัน)</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {baht.format(data.paidThisMonth)}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-sm">
            {data.paidCount} บิล · คู่ค้า active {data.activeVendors} ราย
          </p>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader>
          <CardDescription>สัดส่วนตามหมวด</CardDescription>
          <CardTitle className="text-2xl font-bold tabular-nums">
            {data.categories.length} หมวด
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex overflow-hidden rounded-md">
            {data.categories.map((c, i) => (
              <span
                key={c.name}
                className={`h-3 ${palette[i % palette.length]}`}
                style={{ width: `${(c.amount / catTotal) * 100}%` }}
                title={`${c.name} ${baht.format(c.amount)}`}
              />
            ))}
          </div>
          <div className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {data.categories.slice(0, 3).map((c, i) => (
              <span key={c.name} className="flex items-center gap-1">
                <span
                  className={`size-2 rounded-full ${palette[i % palette.length]}`}
                />
                {c.name}
              </span>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
