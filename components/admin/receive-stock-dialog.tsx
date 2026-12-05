"use client";

import * as React from "react";
import { PackagePlusIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

import { baht, notifyDataChanged, receiveStock, type StockRow } from "./api";

export function ReceiveStockDialog({
  product,
  open,
  onOpenChange,
}: {
  product: StockRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [qty, setQty] = React.useState("");
  const [cost, setCost] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setQty("");
      setCost("");
    }
  }, [open]);

  async function submit() {
    if (!product) return;
    const nQty = parseInt(qty, 10);
    if (!Number.isFinite(nQty) || nQty <= 0) {
      toast.error("จำนวนรับเข้าต้องอย่างน้อย 1");
      return;
    }
    const nCost = cost.trim() === "" ? undefined : parseFloat(cost);
    if (nCost !== undefined && (!Number.isFinite(nCost) || nCost < 0)) {
      toast.error("ทุนไม่ถูกต้อง");
      return;
    }
    setBusy(true);
    try {
      const res = await receiveStock(product.id, nQty, nCost);
      toast.success(
        `รับ ${product.name} เข้า ${nQty} ชิ้น · คงเหลือ ${res.onHand}`,
      );
      notifyDataChanged();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        `บันทึกไม่สำเร็จ: ${err instanceof Error ? err.message : err}`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>รับของเข้าสต็อก</DialogTitle>
          <DialogDescription>
            {product?.name} · คงเหลือตอนนี้ {product?.onHand} ชิ้น
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rc-qty">จำนวนรับเข้า (ชิ้น)</Label>
            <Input
              id="rc-qty"
              type="number"
              min={1}
              placeholder="เช่น 50"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="rc-cost">
              ทุน/หน่วยล็อตนี้ (ไม่กรอก = คงเดิม{" "}
              {product ? baht.format(product.unitCost) : ""})
            </Label>
            <Input
              id="rc-cost"
              type="number"
              min={0}
              placeholder="กรอกเมื่อทุนเปลี่ยน"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? <Spinner /> : <PackagePlusIcon />}
            รับเข้า
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
