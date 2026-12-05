"use client";

import * as React from "react";
import { CheckIcon } from "lucide-react";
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

import {
  createProduct,
  notifyDataChanged,
  updateProduct,
  type StockRow,
} from "./api";

/** product = null → เพิ่มสินค้าใหม่, มีค่า → แก้ไข */
export function ProductFormDialog({
  product,
  open,
  onOpenChange,
}: {
  product: StockRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const editing = product !== null;
  const [name, setName] = React.useState(product?.name ?? "");
  const [sku, setSku] = React.useState(product?.sku ?? "");
  const [category, setCategory] = React.useState(product?.category ?? "");
  const [cost, setCost] = React.useState(String(product?.unitCost ?? ""));
  const [price, setPrice] = React.useState(String(product?.unitPrice ?? ""));
  const [reorder, setReorder] = React.useState(String(product?.reorder ?? 10));
  const [supply, setSupply] = React.useState(
    String(product?.daysSupply ?? 30),
  );
  const [onHand, setOnHand] = React.useState("0");
  const [busy, setBusy] = React.useState(false);

  async function submit() {
    if (!name.trim() || !sku.trim()) {
      toast.error("กรอกชื่อสินค้าและ SKU ก่อน");
      return;
    }
    const nums = {
      unitCost: parseFloat(cost) || 0,
      unitPrice: parseFloat(price) || 0,
      reorder: parseInt(reorder, 10) || 0,
      daysSupply: parseInt(supply, 10) || 30,
    };
    if (nums.unitPrice < nums.unitCost) {
      toast.warning("ราคาขายต่ำกว่าทุน — บันทึกได้ แต่ขายแล้วขาดทุน");
    }
    setBusy(true);
    try {
      const input = {
        name: name.trim(),
        sku: sku.trim(),
        category: category.trim(),
        ...nums,
      };
      if (editing) {
        await updateProduct(product.id, input);
        toast.success(`แก้ไข ${input.name} แล้ว`);
      } else {
        await createProduct({
          ...input,
          onHand: parseInt(onHand, 10) || 0,
        });
        toast.success(`เพิ่มสินค้า ${input.name} แล้ว`);
      }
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? "แก้ไขสินค้า" : "เพิ่มสินค้าใหม่"}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? `${product.sku} · แก้จำนวนคงเหลือผ่าน "รับของเข้า" หรือ "บันทึกการขาย"`
              : "กรอกข้อมูลสินค้าและจำนวนเริ่มต้น"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pf-name">ชื่อสินค้า</Label>
            <Input
              id="pf-name"
              placeholder="เช่น Vitamin C 500 (30 เม็ด)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pf-sku">SKU</Label>
              <Input
                id="pf-sku"
                placeholder="VTC-30"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pf-cat">หมวด</Label>
              <Input
                id="pf-cat"
                placeholder="วิตามิน"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pf-cost">ทุน/หน่วย (บาท)</Label>
              <Input
                id="pf-cost"
                type="number"
                min={0}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pf-price">ราคาขาย (บาท)</Label>
              <Input
                id="pf-price"
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pf-reorder">จุดสั่งซื้อซ้ำ (ชิ้น)</Label>
              <Input
                id="pf-reorder"
                type="number"
                min={0}
                value={reorder}
                onChange={(e) => setReorder(e.target.value)}
              />
              <p className="text-muted-foreground text-xs">
                เหลือน้อยกว่านี้จะขึ้น &quot;ใกล้หมด&quot;
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pf-supply">กินได้กี่วัน/ชิ้น</Label>
              <Input
                id="pf-supply"
                type="number"
                min={1}
                value={supply}
                onChange={(e) => setSupply(e.target.value)}
              />
              <p className="text-muted-foreground text-xs">
                ใช้คำนวณรอบติดตามลูกค้า
              </p>
            </div>
          </div>
          {!editing && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pf-onhand">จำนวนเริ่มต้นในสต็อก</Label>
              <Input
                id="pf-onhand"
                type="number"
                min={0}
                value={onHand}
                onChange={(e) => setOnHand(e.target.value)}
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? <Spinner /> : <CheckIcon />}
            {editing ? "บันทึกการแก้ไข" : "เพิ่มสินค้า"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
