import { cn } from "@/lib/utils";
import { getStatus, statusLabel } from "@/lib/expiry";
import { AlertCircle, CheckCircle2, Clock } from "lucide-react";

export function StatusBadge({ date, className }: { date?: string; className?: string }) {
  const status = getStatus(date);
  const label = statusLabel(date);

  const styles: Record<string, string> = {
    expired: "bg-danger-soft text-destructive border-destructive/20",
    expiring: "bg-warning-soft text-warning border-warning/30",
    valid: "bg-success-soft text-success border-success/20",
    unknown: "bg-muted text-muted-foreground border-border",
  };

  const Icon = status === "expired" ? AlertCircle : status === "expiring" ? Clock : CheckCircle2;

  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium", styles[status], className)}>
      <Icon className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
