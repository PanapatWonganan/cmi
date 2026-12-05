"use client";

import * as React from "react";

export type BillStatus = "draft" | "review" | "approved" | "paid";

export type Bill = {
  id: string;
  number: string;
  vendor: string;
  category: string;
  amount: number;
  date: string;
  owner: string;
  status: BillStatus;
};

export type Summary = {
  totalThisMonth: number;
  totalTrend: number;
  pendingCount: number;
  pendingAmount: number;
  paidThisMonth: number;
  paidCount: number;
  activeVendors: number;
  categories: { name: string; amount: number }[];
};

export const statusMeta: Record<
  BillStatus,
  { label: string; dot: string }
> = {
  draft: { label: "ฉบับร่าง", dot: "bg-muted-foreground" },
  review: { label: "รออนุมัติ", dot: "bg-amber-500" },
  approved: { label: "อนุมัติแล้ว", dot: "bg-primary" },
  paid: { label: "จ่ายแล้ว", dot: "bg-emerald-500" },
};

export const baht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});

export const thaiDate = (iso: string) =>
  new Date(iso + "T00:00:00").toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const DATA_CHANGED = "vendr:data-changed";

/** Tell every useApi() on the page to reload (e.g. after a mutation). */
export function notifyDataChanged() {
  window.dispatchEvent(new Event(DATA_CHANGED));
}

/** Small fetch hook: refetch() bumps a counter to reload; also reloads on notifyDataChanged(). */
export function useApi<T>(url: string) {
  const [data, setData] = React.useState<T | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [tick, setTick] = React.useState(0);

  React.useEffect(() => {
    const onChange = () => setTick((t) => t + 1);
    window.addEventListener(DATA_CHANGED, onChange);
    return () => window.removeEventListener(DATA_CHANGED, onChange);
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`API ${res.status}`);
        return res.json() as Promise<T>;
      })
      .then((json) => {
        setData(json);
        setError(null);
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== "AbortError")
          setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [url, tick]);

  const refetch = React.useCallback(() => setTick((t) => t + 1), []);
  return { data, error, loading, refetch };
}

export async function updateBillStatus(id: string, status: BillStatus) {
  const res = await fetch(`/api/bills/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()) as Bill;
}
