import Link from "next/link"

import { BlockBoundary } from "@/components/block-boundary"

import DeleteNoteAlertDialog from "@/components/dashboard-modal13"
import ReportQuestionDialog from "@/components/dashboard-modal14"
import QuickActionsCommandDialog from "@/components/dashboard-modal16"
import WorkspaceMembersDialog from "@/components/dashboard-modal17"
import WorkspaceSettingsForm from "@/components/form-layout15"
import WholesaleOrderForm from "@/components/form-layout8"
import ClientProjectForm from "@/components/form-layout9"
import CardStat from "@/components/stat-card1"
import StatCard13 from "@/components/stat-card13"
import StatCard14 from "@/components/stat-card14"
import CloudSpendCard from "@/components/stat-card16"
import TravelCardLimit from "@/components/stat-card17"
import FulfillmentHubsCard from "@/components/stat-card18"
import SalesByChannelCard from "@/components/stat-card21"
import CustomsFileCard from "@/components/stat-card31"
import Stats06 from "@/components/stat-card5"
import Stats10 from "@/components/stat-card8"
import RecentInvoicesTable from "@/components/tables1"
import VendorBillsTable from "@/components/tables11"
import ReceivablesTable from "@/components/tables12"
import ClientRequestsList from "@/components/tables14"
import PantryInventoryTable from "@/components/tables18"
import WholesaleOrdersTable from "@/components/tables20"
import BillingPaymentsTable from "@/components/tables22"
import IssueTrackerTable from "@/components/tables6"
import ExpenseClaimsTable from "@/components/tables7"

interface Block {
  name: string
  /** What it could become in VENDR. */
  fit: string
  Component: React.ComponentType
}

const GROUPS: { id: string; title: string; blocks: Block[] }[] = [
  {
    id: "tables",
    title: "ตาราง",
    blocks: [
      { name: "tables11", fit: "บิลจากคู่ค้า: แท็บสถานะ, กรองผู้รับผิดชอบ, ทำหลายรายการพร้อมกัน → ใบสั่งซื้อ / งวดจ่ายเงิน", Component: VendorBillsTable },
      { name: "tables7", fit: "เบิกค่าใช้จ่าย: เลือกหลายแถวแล้วอนุมัติทีเดียว → คิวอนุมัติ PR/PO", Component: ExpenseClaimsTable },
      { name: "tables20", fit: "คำสั่งซื้อที่กางดูรายการสินค้าได้ → ใบสั่งซื้อพร้อมรายการ", Component: WholesaleOrdersTable },
      { name: "tables22", fit: "การชำระเงินพร้อมดาวน์โหลดใบเสร็จ → งวดจ่ายเงิน", Component: BillingPaymentsTable },
      { name: "tables12", fit: "ลูกหนี้: การ์ดสรุป, ความคืบหน้าการเก็บเงิน, ส่งออก CSV", Component: ReceivablesTable },
      { name: "tables14", fit: "รายการคำขอ: แท็บสถานะ, ผู้รับผิดชอบ, ส่งออก CSV → ใบขอซื้อ", Component: ClientRequestsList },
      { name: "tables1", fit: "ใบแจ้งหนี้ล่าสุด: กรองสถานะ, เรียงยอดเงิน", Component: RecentInvoicesTable },
      { name: "tables6", fit: "ติดตามงาน: แท็บสถานะ, เปลี่ยนสถานะในแถว, แบ่งหน้า", Component: IssueTrackerTable },
      { name: "tables18", fit: "คลังสินค้า: เลือกจำนวนต่อหน้า, ส่งออก CSV, เพิ่ม/แก้ไขใน dialog", Component: PantryInventoryTable },
    ],
  },
  {
    id: "stats",
    title: "การ์ดตัวเลข",
    blocks: [
      { name: "stat-card17", fit: "วงเงินใช้จ่ายพร้อมเกณฑ์แจ้งเตือน → งบประมาณรายฝ่าย", Component: TravelCardLimit },
      { name: "stat-card18", fit: "อัตราส่งตรงเวลาต่อคลัง → คู่ค้าส่งของตรงเวลา", Component: FulfillmentHubsCard },
      { name: "stat-card31", fit: "สถานะเอกสารแบบหลายขั้น → ความคืบหน้า TOR / PR", Component: CustomsFileCard },
      { name: "stat-card16", fit: "แยกค่าใช้จ่ายเป็นแถบสัดส่วน + เลือกเดือน → ยอดสั่งซื้อตามหมวด", Component: CloudSpendCard },
      { name: "stat-card21", fit: "สัดส่วนยอดขายตามช่องทาง → ยอดสั่งซื้อตามวิธีจัดหา", Component: SalesByChannelCard },
      { name: "stat-card13", fit: "KPI พร้อมเปลี่ยนช่วงเวลา", Component: StatCard13 },
      { name: "stat-card14", fit: "ยอดเข้า-ออกรายวัน", Component: StatCard14 },
      { name: "stat-card1", fit: "การ์ดตัวเลขพื้นฐาน", Component: CardStat },
      { name: "stat-card5", fit: "ตัวเลขพร้อมกราฟเส้นเล็ก", Component: Stats06 },
      { name: "stat-card8", fit: "ตัวเลขพร้อมแนวโน้ม", Component: Stats10 },
    ],
  },
  {
    id: "forms",
    title: "ฟอร์ม",
    blocks: [
      { name: "form-layout8", fit: "ใบสั่งขาย: วันที่, สกุลเงิน, แปลงเป็นเงินบาท → ฟอร์มใบสั่งซื้อ", Component: WholesaleOrderForm },
      { name: "form-layout9", fit: "ตั้งค่าโครงการแบบ label ซ้าย", Component: ClientProjectForm },
      { name: "form-layout15", fit: "หน้าตั้งค่าพร้อมเมนูข้าง → บัญชีและแจ้งเตือน", Component: WorkspaceSettingsForm },
    ],
  },
  {
    id: "dialogs",
    title: "กล่องโต้ตอบ",
    blocks: [
      { name: "dashboard-modal14", fit: "เลือกเหตุผล + ความเห็น → ปฏิเสธเอกสาร", Component: ReportQuestionDialog },
      { name: "dashboard-modal13", fit: "ยืนยันการลบ", Component: DeleteNoteAlertDialog },
      { name: "dashboard-modal17", fit: "สมาชิกและบทบาท → กรรมการตรวจรับ", Component: WorkspaceMembersDialog },
      { name: "dashboard-modal16", fit: "Command palette", Component: QuickActionsCommandDialog },
    ],
  },
]

export default function Page() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 md:px-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Shadcn UI Kit Pro · ธีม VENDR</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          บล็อก Pro ที่โหลดผ่าน API key แล้วแปลงให้เข้ากับ Base UI (base-vega) ใช้ component, ฟอนต์ Noto Sans Thai และสีชุดเดียวกับ VENDR
        </p>
        <nav className="flex flex-wrap gap-2 text-sm">
          {GROUPS.map((group) => (
            <a key={group.id} href={`#${group.id}`} className="rounded-md border bg-card px-3 py-1.5 hover:bg-muted">
              {group.title} ({group.blocks.length})
            </a>
          ))}
          <Link href="/shell1" className="rounded-md border bg-card px-3 py-1.5 hover:bg-muted">
            โครงหน้า: dashboard-shell1
          </Link>
          <Link href="/layout1" className="rounded-md border bg-card px-3 py-1.5 hover:bg-muted">
            โครงหน้า: dashboard-page-layout1
          </Link>
        </nav>
      </header>
      {GROUPS.map((group) => (
        <section key={group.id} id={group.id} className="flex scroll-mt-6 flex-col gap-6">
          <h2 className="text-lg font-semibold">{group.title}</h2>
          {group.blocks.map(({ name, fit, Component }) => (
            <article key={name} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <code className="text-sm font-medium">{name}</code>
                <span className="text-sm text-muted-foreground">{fit}</span>
              </div>
              <div className="min-w-0">
                <BlockBoundary name={name}>
                  <Component />
                </BlockBoundary>
              </div>
            </article>
          ))}
        </section>
      ))}
    </main>
  )
}
