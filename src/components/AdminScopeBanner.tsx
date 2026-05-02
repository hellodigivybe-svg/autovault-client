import { useVault } from "@/context/VaultContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Eye, X } from "lucide-react";

export function AdminScopeBanner() {
  const { scopedUserId, setScopedUserId, allUsers } = useVault();
  const { role } = useAuth();

  if (!scopedUserId || role !== "admin") return null;

  const target = allUsers.find((u) => u.id === scopedUserId);
  const label = target?.fullName || target?.email || "user";

  return (
    <div className="bg-primary/10 border-b border-primary/20 text-primary px-4 py-2.5 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Eye className="h-4 w-4" />
        <span>
          Viewing data for <strong className="font-semibold">{label}</strong>
        </span>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="h-7 text-primary hover:text-primary"
        onClick={() => setScopedUserId(null)}
      >
        <X className="h-3.5 w-3.5 mr-1" /> Exit view
      </Button>
    </div>
  );
}
