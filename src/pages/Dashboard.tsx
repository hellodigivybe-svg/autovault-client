import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Car, FileText, AlertCircle, Clock, CheckCircle2, ArrowRight } from "lucide-react";
import { useVault } from "@/context/VaultContext";
import { getStatus, statusLabel } from "@/lib/expiry";
import { AddVehicleDialog } from "@/components/AddVehicleDialog";
import { EmptyState } from "@/components/EmptyState";
import { StatusBadge } from "@/components/StatusBadge";

export default function Dashboard() {
  const { vehicles, documents } = useVault();

  const stats = useMemo(() => {
    const tracked = documents.filter((d) => d.expiryDate);
    return {
      total: vehicles.length,
      docs: documents.length,
      expired: tracked.filter((d) => getStatus(d.expiryDate) === "expired").length,
      expiring: tracked.filter((d) => getStatus(d.expiryDate) === "expiring").length,
      valid: tracked.filter((d) => getStatus(d.expiryDate) === "valid").length,
    };
  }, [vehicles, documents]);

  const upcoming = useMemo(() => {
    return documents
      .filter((d) => d.expiryDate && getStatus(d.expiryDate) !== "valid" && getStatus(d.expiryDate) !== "unknown")
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
      .slice(0, 8);
  }, [documents]);

  const findVehicle = (id: string) => vehicles.find((v) => v.id === id);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Quick overview of your fleet and documents.</p>
        </div>
        <AddVehicleDialog />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Car} label="Vehicles" value={stats.total} tone="primary" />
        <StatCard icon={FileText} label="Documents" value={stats.docs} tone="primary" />
        <StatCard icon={AlertCircle} label="Expired" value={stats.expired} tone="danger" />
        <StatCard icon={Clock} label="Expiring soon" value={stats.expiring} tone="warning" />
      </div>

      <Card className="p-6 shadow-soft border-border/60">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-display font-semibold text-xl">Expiring soon</h2>
            <p className="text-sm text-muted-foreground">Insurance, FC and PUC needing attention.</p>
          </div>
          {stats.valid > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-success font-medium">
              <CheckCircle2 className="h-4 w-4" /> {stats.valid} valid
            </span>
          )}
        </div>

        {upcoming.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="You're all caught up"
            description="No expired or expiring documents. Add vehicles and upload docs to keep track of renewals."
          />
        ) : (
          <ul className="divide-y divide-border">
            {upcoming.map((doc) => {
              const v = findVehicle(doc.vehicleId);
              if (!v) return null;
              return (
                <li key={doc.id}>
                  <Link to={`/vehicles/${v.id}`} className="flex items-center gap-4 py-3 group hover:bg-muted/40 rounded-lg px-2 -mx-2 transition-colors">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent text-accent-foreground shrink-0">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{doc.type}</span>
                        <span className="text-xs text-muted-foreground">·</span>
                        <span className="text-xs text-muted-foreground font-mono">{v.number}</span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{v.name} — {statusLabel(doc.expiryDate)}</p>
                    </div>
                    <StatusBadge date={doc.expiryDate} />
                    <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all hidden sm:block" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }: { icon: any; label: string; value: number; tone: "primary" | "warning" | "danger" }) {
  const tones = {
    primary: "bg-gradient-primary text-primary-foreground shadow-glow",
    warning: "bg-warning-soft text-warning",
    danger: "bg-danger-soft text-destructive",
  };
  return (
    <Card className="p-5 shadow-soft border-border/60">
      <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-3">
        <div className="font-display text-3xl font-bold">{value}</div>
        <div className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wider">{label}</div>
      </div>
    </Card>
  );
}
