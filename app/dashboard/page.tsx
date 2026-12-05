import { BillsTable } from "@/components/admin/bills-table";
import { SummaryCards } from "@/components/admin/summary-cards";

export default function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">แดชบอร์ดจัดซื้อ</h1>
        <p className="text-muted-foreground text-sm">
          ภาพรวมการจัดซื้อและบิลคู่ค้า · ข้อมูลจาก Go API
        </p>
      </div>
      <SummaryCards />
      <BillsTable />
    </div>
  );
}
