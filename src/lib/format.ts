export function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatIdrCompact(amount: number): string {
  if (amount >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toFixed(1).replace(".", ",")}M`;
  }
  if (amount >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toFixed(1).replace(".", ",")}jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)}rb`;
  }
  return `Rp ${amount}`;
}

export function formatPad(num: number, len = 3): string {
  return String(Math.max(0, Math.round(num))).padStart(len, "0");
}

export function formatDurationMMSS(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function formatDateId(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTimeId(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatHeroDateId(date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(date);
}

export const ORDER_STATUS_META: Record<
  string,
  { label: string; badgeClass: string; stepIndex: number }
> = {
  pending: {
    label: "Menunggu Konfirmasi",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    stepIndex: 0,
  },
  packed: {
    label: "Dikemas",
    badgeClass: "bg-sky-100 text-sky-800 border-sky-200",
    stepIndex: 1,
  },
  shipped: {
    label: "Dalam Pengiriman",
    badgeClass: "bg-orange-100 text-orange-800 border-orange-200",
    stepIndex: 2,
  },
  delivered: {
    label: "Selesai",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    stepIndex: 3,
  },
  exchange_requested: {
    label: "Tukar Size",
    badgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    stepIndex: 2,
  },
  cancelled: {
    label: "Dibatalkan",
    badgeClass: "bg-zinc-200 text-zinc-700 border-zinc-300",
    stepIndex: -1,
  },
};

export const THREAD_STATUS_META: Record<
  string,
  { label: string; pillClass: string }
> = {
  waiting: {
    label: "Waiting",
    pillClass: "bg-rose-50 text-rose-700 border border-rose-200/80",
  },
  in_progress: {
    label: "In progress",
    pillClass: "bg-amber-50 text-amber-700 border border-amber-200/80",
  },
  approved: {
    label: "Approved",
    pillClass: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
  },
  resolved: {
    label: "Resolved",
    pillClass: "bg-zinc-100 text-zinc-600 border border-zinc-200",
  },
};
