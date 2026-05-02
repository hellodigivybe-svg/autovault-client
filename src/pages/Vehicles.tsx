import { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Car, Search } from "lucide-react";
import { useVault } from "@/context/VaultContext";
import { VehicleCard } from "@/components/VehicleCard";
import { AddVehicleDialog } from "@/components/AddVehicleDialog";
import { EmptyState } from "@/components/EmptyState";
import { getStatus } from "@/lib/expiry";

type Filter = "all" | "expired" | "expiring";

export default function Vehicles() {
  const { vehicles, getDocs, scopedUserId } = useVault();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const readOnly = !!scopedUserId;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vehicles.filter((v) => {
      if (q && !v.name.toLowerCase().includes(q) && !v.number.toLowerCase().includes(q)) return false;
      if (filter === "all") return true;
      const docs = getDocs(v.id);
      const statuses = docs.map((d) => getStatus(d.expiryDate));
      if (filter === "expired") return statuses.includes("expired");
      if (filter === "expiring") return statuses.includes("expiring");
      return true;
    });
  }, [vehicles, query, filter, getDocs]);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold">Vehicles</h1>
          <p className="text-muted-foreground mt-1">{vehicles.length} {vehicles.length === 1 ? "vehicle" : "vehicles"} in your vault.</p>
        </div>
        {!readOnly && <AddVehicleDialog />}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9 bg-card" placeholder="Search by name or number…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="expiring">Expiring</TabsTrigger>
            <TabsTrigger value="expired">Expired</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {vehicles.length === 0 ? (
        <EmptyState
          icon={Car}
          title={readOnly ? "No vehicles" : "No vehicles yet"}
          description={readOnly ? "This user hasn't added any vehicles." : "Add your first vehicle to start tracking documents and renewal dates."}
          action={readOnly ? undefined : <AddVehicleDialog />}
        />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="No matches" description="Try adjusting your search or filter." />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((v) => <VehicleCard key={v.id} vehicle={v} />)}
        </div>
      )}
    </div>
  );
}
