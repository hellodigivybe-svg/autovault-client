import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { VehicleIcon } from "./VehicleIcon";
import type { VehicleItem } from "@/lib/api";
import { useVault } from "@/context/VaultContext";
import { getStatus } from "@/lib/expiry";
import { ChevronRight, FileText } from "lucide-react";

export function VehicleCard({ vehicle }: { vehicle: VehicleItem }) {
  const { getDocs } = useVault();
  const docs = getDocs(vehicle.id);
  const hasExpired = docs.some((d) => getStatus(d.expiryDate) === "expired");
  const hasExpiring = docs.some((d) => getStatus(d.expiryDate) === "expiring");

  const dot = hasExpired ? "bg-destructive" : hasExpiring ? "bg-warning" : "bg-success";
  const dotLabel = hasExpired
    ? "Action needed"
    : hasExpiring
    ? "Expiring soon"
    : docs.length
    ? "All valid"
    : "No docs";

  return (
    <Link to={`/vehicles/${vehicle.id}`}>
      <Card className="group p-5 shadow-soft hover:shadow-glow hover:-translate-y-0.5 transition-all border-border/60 cursor-pointer h-full">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
              <VehicleIcon type={vehicle.type} className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-base leading-tight">{vehicle.name}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {vehicle.type} · {vehicle.ownerName || "—"}
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
        </div>
        <div className="mt-4 flex items-center justify-between rounded-lg bg-muted/60 px-3 py-2.5">
          <span className="font-mono text-sm font-semibold tracking-wider">{vehicle.number}</span>
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <FileText className="h-3.5 w-3.5" /> {docs.length}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${dot}`} />
          <span className="text-xs text-muted-foreground">{dotLabel}</span>
        </div>
      </Card>
    </Link>
  );
}
