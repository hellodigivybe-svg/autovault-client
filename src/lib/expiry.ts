import type { ExpiryStatus } from "@/types";

export function daysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / 86400000);
}

export function getStatus(dateStr?: string): ExpiryStatus {
  const d = daysUntil(dateStr);
  if (d === null) return "unknown";
  if (d < 0) return "expired";
  if (d <= 7) return "expiring";
  return "valid";
}

export function statusLabel(dateStr?: string): string {
  const d = daysUntil(dateStr);
  if (d === null) return "No date";
  if (d < 0) return `Expired ${Math.abs(d)}d ago`;
  if (d === 0) return "Expires today";
  if (d <= 7) return `Expires in ${d}d`;
  return `Valid · ${d}d left`;
}
