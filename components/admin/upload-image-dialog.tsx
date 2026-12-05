"use client";

import * as React from "react";
import { CheckIcon, ImageUpIcon, TriangleAlertIcon } from "lucide-react";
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
import { Spinner } from "@/components/ui/spinner";

import { notifyDataChanged, uploadProductImage, type StockRow } from "./api";

const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPT = ["image/jpeg", "image/png", "image/webp"];

type Dim = { w: number; h: number };

function readDimensions(file: File): Promise<Dim> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ w: img.naturalWidth, h: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("อ่านไฟล์รูปไม่ได้"));
    };
    img.src = url;
  });
}

/** คำเตือนเชิงแนะนำ (ไม่บล็อกการอัพโหลด) */
function adviseOn(file: File, dim: Dim): string[] {
  const warns: string[] = [];
  if (dim.w < 800 || dim.h < 800)
    warns.push(
      `รูปเล็กไป (${dim.w}×${dim.h}px) — แนะนำอย่างน้อย 1200×1200px จะได้คมบนจอ Retina`,
    );
  const ratio = dim.w / dim.h;
  if (ratio < 0.95 || ratio > 1.05)
    warns.push(
      `รูปไม่ใช่สี่เหลี่ยมจัตุรัส (${dim.w}×${dim.h}) — รูปสินค้าแนะนำ 1:1 เพื่อให้การ์ดสินค้าเรียงสวย`,
    );
  if (file.size > 500 * 1024)
    warns.push(
      `ไฟล์ ${(file.size / 1024 / 1024).toFixed(1)} MB — แนะนำบีบอัดให้ต่ำกว่า 500 KB (WebP ช่วยได้มาก) เพื่อให้หน้าเว็บโหลดเร็ว`,
    );
  if (file.type === "image/png" && file.size > 300 * 1024)
    warns.push(
      "PNG เหมาะกับรูปที่ต้องการพื้นหลังโปร่งใสเท่านั้น — รูปถ่ายสินค้าใช้ JPG/WebP จะเล็กกว่ามาก",
    );
  return warns;
}

export function UploadImageDialog({
  product,
  open,
  onOpenChange,
}: {
  product: StockRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [warns, setWarns] = React.useState<string[]>([]);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setFile(null);
      setWarns([]);
      setPreview((p) => {
        if (p) URL.revokeObjectURL(p);
        return null;
      });
    }
  }, [open]);

  async function pick(f: File | undefined) {
    if (!f) return;
    if (!ACCEPT.includes(f.type)) {
      toast.error("รับเฉพาะไฟล์ JPG, PNG, WebP");
      return;
    }
    if (f.size > MAX_BYTES) {
      toast.error("ไฟล์ใหญ่เกิน 5 MB — กรุณาบีบอัดก่อน");
      return;
    }
    try {
      const dim = await readDimensions(f);
      setWarns(adviseOn(f, dim));
    } catch {
      setWarns([]);
    }
    setFile(f);
    setPreview((p) => {
      if (p) URL.revokeObjectURL(p);
      return URL.createObjectURL(f);
    });
  }

  async function submit() {
    if (!product || !file) return;
    setBusy(true);
    try {
      await uploadProductImage(product.id, file);
      toast.success(`อัพโหลดรูป ${product.name} สำเร็จ`);
      notifyDataChanged();
      onOpenChange(false);
    } catch (err) {
      toast.error(
        `อัพโหลดไม่สำเร็จ: ${err instanceof Error ? err.message : err}`,
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>อัพโหลดรูปสินค้า</DialogTitle>
          <DialogDescription>{product?.name}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="border-input hover:bg-muted/50 flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 transition-colors"
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={preview}
                alt="ตัวอย่างรูปที่เลือก"
                className="max-h-48 rounded-md object-contain"
              />
            ) : (
              <>
                <ImageUpIcon className="text-muted-foreground size-8" />
                <span className="text-sm font-medium">
                  คลิกเพื่อเลือกรูป
                </span>
                <span className="text-muted-foreground text-xs">
                  JPG / PNG / WebP · ไม่เกิน 5 MB
                </span>
              </>
            )}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT.join(",")}
            className="hidden"
            onChange={(e) => pick(e.target.files?.[0])}
          />

          {warns.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-lg bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
              {warns.map((w) => (
                <span key={w} className="flex gap-2">
                  <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" />
                  {w}
                </span>
              ))}
              <span className="text-muted-foreground text-xs">
                อัพโหลดต่อได้ แต่แนะนำให้ปรับตามนี้เพื่อคุณภาพที่ดีที่สุด
              </span>
            </div>
          )}

          <div className="text-muted-foreground rounded-lg border p-3 text-xs leading-relaxed">
            <p className="text-foreground mb-1 font-medium">
              ขนาดรูปที่แนะนำ
            </p>
            <ul className="list-inside list-disc space-y-0.5">
              <li>
                รูปสินค้า: <b>1200×1200px (1:1)</b> — เว็บแสดง ~600px
                เผื่อจอ Retina 2 เท่า
              </li>
              <li>
                สกุลไฟล์: <b>WebP</b> (เล็กสุด) หรือ JPG · PNG
                เฉพาะพื้นหลังโปร่งใส
              </li>
              <li>
                น้ำหนักไฟล์: <b>&lt; 500 KB</b> ต่อรูป เพื่อให้หน้าร้านโหลดไว
              </li>
              <li>พื้นหลังขาว/ครีมโทนเดียวกันทุก SKU จะเรียงสวยที่สุด</li>
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            ยกเลิก
          </Button>
          <Button onClick={submit} disabled={!file || busy}>
            {busy ? <Spinner /> : <CheckIcon />}
            อัพโหลด
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
