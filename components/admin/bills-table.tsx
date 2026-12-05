"use client";

import * as React from "react";
import {
  CheckIcon,
  MoreHorizontalIcon,
  SearchIcon,
  SendIcon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  notifyDataChanged,
  statusMeta,
  thaiDate,
  updateBillStatus,
  useApi,
  type Bill,
  type BillStatus,
} from "./api";

const TABS: { value: string; label: string }[] = [
  { value: "all", label: "ทั้งหมด" },
  { value: "draft", label: "ฉบับร่าง" },
  { value: "review", label: "รออนุมัติ" },
  { value: "approved", label: "อนุมัติแล้ว" },
  { value: "paid", label: "จ่ายแล้ว" },
];

const nextActions: Partial<
  Record<BillStatus, { label: string; to: BillStatus; icon: React.ElementType }>
> = {
  draft: { label: "ส่งขออนุมัติ", to: "review", icon: SendIcon },
  review: { label: "อนุมัติ", to: "approved", icon: CheckIcon },
  approved: { label: "บันทึกจ่ายแล้ว", to: "paid", icon: WalletIcon },
};

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p.slice(0, 1))
    .slice(0, 2)
    .join("");
}

export function BillsTable() {
  const [tab, setTab] = React.useState("all");
  const [q, setQ] = React.useState("");
  const query = new URLSearchParams();
  if (tab !== "all") query.set("status", tab);
  if (q.trim()) query.set("q", q.trim());
  const { data, loading, error } = useApi<Bill[]>(
    `/api/bills?${query.toString()}`,
  );

  async function act(bill: Bill, to: BillStatus, label: string) {
    try {
      await updateBillStatus(bill.id, to);
      toast.success(`${label}: ${bill.number} สำเร็จ`);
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
          <h2 className="text-base font-semibold">บิลคู่ค้า</h2>
          <p className="text-muted-foreground text-sm">
            ข้อมูลสดจาก Go API — อนุมัติ/บันทึกจ่ายได้จากเมนูท้ายแถว
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <InputGroup className="sm:w-64">
            <InputGroupAddon>
              <SearchIcon className="size-4" />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="ค้นหาเลขที่ / คู่ค้า / ผู้รับผิดชอบ"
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
            <EmptyTitle>ไม่พบรายการ</EmptyTitle>
            <EmptyDescription>
              ลองเปลี่ยนคำค้นหาหรือแท็บสถานะ
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <Table>
          <TableHeader className="bg-table-header">
            <TableRow>
              <TableHead>เลขที่</TableHead>
              <TableHead>คู่ค้า</TableHead>
              <TableHead className="hidden md:table-cell">หมวด</TableHead>
              <TableHead className="hidden lg:table-cell">วันที่</TableHead>
              <TableHead className="hidden lg:table-cell">
                ผู้รับผิดชอบ
              </TableHead>
              <TableHead>สถานะ</TableHead>
              <TableHead className="text-right">ยอดเงิน</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((bill) => {
              const meta = statusMeta[bill.status];
              const action = nextActions[bill.status];
              return (
                <TableRow key={bill.id}>
                  <TableCell className="text-primary-strong font-medium">
                    {bill.number}
                  </TableCell>
                  <TableCell>{bill.vendor}</TableCell>
                  <TableCell className="hidden md:table-cell">
                    <Badge variant="secondary">{bill.category}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground hidden lg:table-cell">
                    {thaiDate(bill.date)}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <span className="flex items-center gap-2">
                      <Avatar className="size-6">
                        <AvatarFallback className="text-2xs">
                          {initials(bill.owner)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm">{bill.owner}</span>
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="gap-1.5">
                      <span className={`size-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">
                    {baht.format(bill.amount)}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="การทำรายการ"
                          />
                        }
                      >
                        <MoreHorizontalIcon />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel>{bill.number}</DropdownMenuLabel>
                        </DropdownMenuGroup>
                        <DropdownMenuSeparator />
                        {action ? (
                          <DropdownMenuItem
                            onClick={() => act(bill, action.to, action.label)}
                          >
                            <action.icon />
                            {action.label}
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem disabled>
                            ไม่มีการทำรายการต่อ
                          </DropdownMenuItem>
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
    </Card>
  );
}
