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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";

import {
  baht,
  notifyDataChanged,
  recordSale,
  useApi,
  type CustomerRow,
  type StockRow,
} from "./api";

const NO_CUSTOMER = "__none__";
const NEW_CUSTOMER = "__new__";

export function SaleDialog({
  open,
  onOpenChange,
  prefill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  prefill?: { productId?: string; customerId?: string };
}) {
  const { data: products } = useApi<StockRow[]>("/api/stock");
  const { data: customers } = useApi<CustomerRow[]>("/api/crm/customers");

  const [productId, setProductId] = React.useState(prefill?.productId ?? "");
  const [qty, setQty] = React.useState("1");
  const [price, setPrice] = React.useState("");
  const [customer, setCustomer] = React.useState(
    prefill?.customerId ?? NO_CUSTOMER,
  );
  const [newName, setNewName] = React.useState("");
  const [newChannel, setNewChannel] = React.useState("LINE");
  const [newContact, setNewContact] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const product = products?.find((p) => p.id === productId);

  const productItems = (products ?? []).map((p) => ({
    value: p.id,
    label: `${p.name} (เหลือ ${p.onHand})`,
  }));
  const customerItems = [
    { value: NO_CUSTOMER, label: "ไม่ระบุ (ขายหน้าร้าน)" },
    { value: NEW_CUSTOMER, label: "➕ ลูกค้าใหม่" },
    ...(customers ?? []).map((c) => ({ value: c.id, label: c.name })),
  ];

  // เติมราคาตั้งเมื่อเลือกสินค้า (แก้ทับได้)
  React.useEffect(() => {
    if (product) setPrice(String(product.unitPrice));
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit() {
    const nQty = parseInt(qty, 10);
    const nPrice = parseFloat(price);
    if (!productId) {
      toast.error("เลือกสินค้าก่อน");
      return;
    }
    if (!Number.isFinite(nQty) || nQty <= 0) {
      toast.error("จำนวนต้องเป็นตัวเลขอย่างน้อย 1");
      return;
    }
    if (!Number.isFinite(nPrice) || nPrice < 0) {
      toast.error("ราคาไม่ถูกต้อง");
      return;
    }
    if (customer === NEW_CUSTOMER && !newName.trim()) {
      toast.error("กรอกชื่อลูกค้าใหม่ก่อน");
      return;
    }
    setBusy(true);
    try {
      const res = await recordSale({
        productId,
        qty: nQty,
        unitPrice: nPrice,
        customerId:
          customer !== NO_CUSTOMER && customer !== NEW_CUSTOMER
            ? customer
            : undefined,
        newCustomer:
          customer === NEW_CUSTOMER
            ? {
                name: newName.trim(),
                channel: newChannel,
                contact: newContact.trim(),
              }
            : undefined,
      });
      toast.success(
        `บันทึกขาย ${product?.name ?? ""} × ${res.qty} รวม ${baht.format(res.total)} · สต็อกเหลือ ${res.onHandLeft}`,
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

  const nQty = parseInt(qty, 10) || 0;
  const nPrice = parseFloat(price) || 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>บันทึกการขาย</DialogTitle>
          <DialogDescription>
            ตัดสต็อกและบันทึกประวัติลูกค้าอัตโนมัติ
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>สินค้า</Label>
            <Select
              items={productItems}
              value={productId}
              onValueChange={(v) => v !== null && setProductId(v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="เลือกสินค้า" />
              </SelectTrigger>
              <SelectContent>
                {productItems.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {product && product.onHand <= product.reorder && (
              <p className="text-xs text-amber-600">
                สินค้านี้ใกล้หมด (เหลือ {product.onHand} ชิ้น)
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sale-qty">จำนวน</Label>
              <Input
                id="sale-qty"
                type="number"
                min={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="sale-price">ราคาต่อหน่วย (บาท)</Label>
              <Input
                id="sale-price"
                type="number"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>ลูกค้า</Label>
            <Select
              items={customerItems}
              value={customer}
              onValueChange={(v) => v !== null && setCustomer(v)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {customerItems.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-muted-foreground text-xs">
              ระบุลูกค้าเพื่อให้ระบบติดตามรอบวิตามินหมดให้อัตโนมัติ
            </p>
          </div>

          {customer === NEW_CUSTOMER && (
            <div className="flex flex-col gap-3 rounded-lg border p-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-name">ชื่อลูกค้า</Label>
                <Input
                  id="new-name"
                  placeholder="เช่น คุณสมหญิง ใจดี"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>ช่องทาง</Label>
                  <Select
                    value={newChannel}
                    onValueChange={(v) => v !== null && setNewChannel(v)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LINE">LINE</SelectItem>
                      <SelectItem value="โทร">โทร</SelectItem>
                      <SelectItem value="หน้าร้าน">หน้าร้าน</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="new-contact">LINE ID / เบอร์โทร</Label>
                  <Input
                    id="new-contact"
                    placeholder="@line หรือ 08x-xxx-xxxx"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {product && nQty > 0 && (
            <div className="bg-muted/50 flex items-center justify-between rounded-lg px-3 py-2 text-sm">
              <span className="text-muted-foreground">ยอดรวม</span>
              <span className="font-semibold tabular-nums">
                {baht.format(nQty * nPrice)}
              </span>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button onClick={submit} disabled={busy || !productId}>
            {busy ? <Spinner /> : <CheckIcon />}
            บันทึกการขาย
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
