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

// ---- Stock ----

export type StockStatus = "ok" | "low" | "dead";

export type StockRow = {
  id: string;
  sku: string;
  name: string;
  category: string;
  imageUrl?: string;
  unitCost: number;
  unitPrice: number;
  onHand: number;
  reorder: number;
  daysSupply: number;
  sold30: number;
  lastSale: string;
  stockValue: number;
  marginPct: number;
  revenue30: number;
  profit30: number;
  daysSinceSale: number;
  coverDays: number;
  status: StockStatus;
};

export type StockSummary = {
  stockValue: number;
  revenue30: number;
  cogs30: number;
  grossProfit30: number;
  marginPct: number;
  deadCount: number;
  deadValue: number;
  lowCount: number;
  skuCount: number;
};

export const stockStatusMeta: Record<
  StockStatus,
  { label: string; dot: string }
> = {
  ok: { label: "ปกติ", dot: "bg-emerald-500" },
  low: { label: "ใกล้หมด", dot: "bg-amber-500" },
  dead: { label: "Dead stock", dot: "bg-destructive" },
};

// ---- CRM ----

export type CustomerStatus = "ok" | "due" | "risk" | "contacted";

export type CustomerRow = {
  id: string;
  name: string;
  channel: string;
  contact: string;
  productId: string;
  productName: string;
  qty: number;
  lastOrder: string;
  orders: number;
  totalSpent: number;
  contactedAt?: string;
  runOutDate: string;
  daysLeft: number;
  status: CustomerStatus;
};

export type CRMSummary = {
  customers: number;
  repeatPct: number;
  dueCount: number;
  riskCount: number;
  contacted7: number;
};

export const customerStatusMeta: Record<
  CustomerStatus,
  { label: string; dot: string }
> = {
  ok: { label: "ปกติ", dot: "bg-emerald-500" },
  due: { label: "ถึงรอบติดตาม", dot: "bg-amber-500" },
  risk: { label: "เสี่ยงหาย", dot: "bg-destructive" },
  contacted: { label: "ติดตามแล้ว", dot: "bg-primary" },
};

function redirectToLogin() {
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

async function apiJSON<T>(
  url: string,
  method: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && !url.startsWith("/api/auth/")) {
    redirectToLogin();
  }
  const data = (await res.json().catch(() => null)) as
    | (T & { error?: string })
    | null;
  if (!res.ok) throw new Error(data?.error ?? `API ${res.status}`);
  return data as T;
}

// ---- Auth ----

export type AuthUser = {
  id: string;
  username: string;
  name: string;
  role: "owner" | "staff";
};

export const login = (username: string, password: string) =>
  apiJSON<AuthUser>("/api/auth/login", "POST", { username, password });

export const logout = () =>
  apiJSON<{ status: string }>("/api/auth/logout", "POST");

export const changePassword = (oldPassword: string, newPassword: string) =>
  apiJSON<{ status: string }>("/api/auth/password", "POST", {
    oldPassword,
    newPassword,
  });

export async function fetchMe(): Promise<AuthUser | null> {
  const res = await fetch("/api/auth/me");
  if (!res.ok) return null;
  return (await res.json()) as AuthUser;
}

export type ProductInput = {
  sku?: string;
  name?: string;
  category?: string;
  unitCost?: number;
  unitPrice?: number;
  reorder?: number;
  daysSupply?: number;
  onHand?: number;
};

export const createProduct = (input: ProductInput) =>
  apiJSON<{ id: string }>("/api/products", "POST", input);

export const updateProduct = (id: string, input: ProductInput) =>
  apiJSON<{ id: string }>(`/api/products/${id}`, "PATCH", input);

export const receiveStock = (id: string, qty: number, unitCost?: number) =>
  apiJSON<{ id: string; onHand: number }>(
    `/api/products/${id}/receive`,
    "POST",
    { qty, unitCost },
  );

export const deleteProduct = (id: string) =>
  apiJSON<{ id: string }>(`/api/products/${id}`, "DELETE");

export async function uploadProductImage(id: string, file: File) {
  const form = new FormData();
  form.append("image", file);
  const res = await fetch(`/api/products/${id}/image`, {
    method: "POST",
    body: form,
  });
  const body = (await res.json().catch(() => null)) as
    | { imageUrl?: string; error?: string }
    | null;
  if (!res.ok) throw new Error(body?.error ?? `API ${res.status}`);
  return body!.imageUrl!;
}

export type SaleRequest = {
  productId: string;
  qty: number;
  unitPrice?: number;
  customerId?: string;
  newCustomer?: { name: string; channel: string; contact: string };
};

export type SaleResponse = {
  saleId: number;
  productId: string;
  customerId?: string;
  qty: number;
  total: number;
  onHandLeft: number;
};

export async function recordSale(req: SaleRequest) {
  const res = await fetch("/api/sales", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  const body = (await res.json().catch(() => null)) as
    | (SaleResponse & { error?: string })
    | null;
  if (!res.ok) throw new Error(body?.error ?? `API ${res.status}`);
  return body!;
}

export async function markContacted(id: string) {
  const res = await fetch(`/api/crm/customers/${id}/contact`, {
    method: "POST",
  });
  if (!res.ok) throw new Error(`API ${res.status}`);
  return (await res.json()) as CustomerRow;
}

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
        if (res.status === 401) redirectToLogin();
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
