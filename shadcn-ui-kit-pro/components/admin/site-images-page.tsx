"use client";

import * as React from "react";
import { CheckIcon, ImageIcon, ImageUpIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";

import { notifyDataChanged, useApi } from "./api";

type SiteImage = {
  slot: string;
  label: string;
  detail: string;
  size: string;
  imageUrl?: string;
  updatedAt?: string;
};

const ACCEPT = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024;

function SlotUploadDialog({
  slot,
  open,
  onOpenChange,
}: {
  slot: SiteImage | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      setFile(null);
      setPreview((p) => {
        if (p) URL.revokeObjectURL(p);
        return null;
      });
    }
  }, [open]);

  function pick(f: File | undefined) {
    if (!f) return;
    if (!ACCEPT.includes(f.type)) {
      toast.error("รับเฉพาะไฟล์ JPG, PNG, WebP");
      return;
    }
    if (f.size > MAX_BYTES) {
      toast.error("ไฟล์ใหญ่เกิน 10 MB");
      return;
    }
    setFile(f);
    setPreview((p) => {
      if (p) URL.revokeObjectURL(p);
      return URL.createObjectURL(f);
    });
  }

  async function submit() {
    if (!slot || !file) return;
    setBusy(true);
    try {
      const form = new FormData();
      form.append("image", file);
      const res = await fetch(`/api/site-images/${slot.slot}`, {
        method: "POST",
        body: form,
      });
      const body = (await res.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!res.ok) throw new Error(body?.error ?? `API ${res.status}`);
      toast.success(`อัพเดต${slot.label}แล้ว — หน้าเว็บเปลี่ยนทันที`);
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
          <DialogTitle>เปลี่ยนรูป: {slot?.label}</DialogTitle>
          <DialogDescription>
            {slot?.detail} · ขนาดแนะนำ {slot?.size} · ระบบย่อและบีบอัดให้อัตโนมัติ
          </DialogDescription>
        </DialogHeader>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="border-input hover:bg-muted/50 flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-4 transition-colors"
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt="ตัวอย่างรูปที่เลือก"
              className="max-h-44 rounded-md object-contain"
            />
          ) : (
            <>
              <ImageUpIcon className="text-muted-foreground size-8" />
              <span className="text-sm font-medium">คลิกเพื่อเลือกรูป</span>
              <span className="text-muted-foreground text-xs">
                JPG / PNG / WebP · ไม่เกิน 10 MB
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

export function SiteImagesPage() {
  const { data, loading, error } = useApi<SiteImage[]>("/api/site-images");
  const [uploadFor, setUploadFor] = React.useState<SiteImage | null>(null);

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          รูปภาพหน้าเว็บ
        </h1>
        <p className="text-muted-foreground text-sm">
          เปลี่ยนรูปแต่ละตำแหน่งของหน้าร้าน cmmlife — อัพโหลดแล้วหน้าเว็บเปลี่ยนทันที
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
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.map((slot) => (
            <Card key={slot.slot} className="gap-0 overflow-hidden p-0 shadow-none">
              <button
                type="button"
                onClick={() => setUploadFor(slot)}
                className="bg-muted/40 hover:bg-muted/70 flex aspect-video w-full items-center justify-center overflow-hidden transition-colors"
                title="เปลี่ยนรูป"
              >
                {slot.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={slot.imageUrl}
                    alt={slot.label}
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="text-muted-foreground flex flex-col items-center gap-1 text-sm">
                    <ImageIcon className="size-7" />
                    ยังไม่มีรูป
                  </span>
                )}
              </button>
              <CardContent className="flex flex-col gap-1 p-4">
                <span className="font-medium">{slot.label}</span>
                <span className="text-muted-foreground text-sm">
                  {slot.detail}
                </span>
                <span className="text-muted-foreground text-xs">
                  ขนาดแนะนำ {slot.size}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-2 w-fit"
                  onClick={() => setUploadFor(slot)}
                >
                  <ImageUpIcon />
                  {slot.imageUrl ? "เปลี่ยนรูป" : "อัพโหลดรูป"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <SlotUploadDialog
        slot={uploadFor}
        open={uploadFor !== null}
        onOpenChange={(o) => {
          if (!o) setUploadFor(null);
        }}
      />
    </div>
  );
}
