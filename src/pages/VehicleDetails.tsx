import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, FileText, Pencil, Save, Trash2, X } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useVault } from "@/context/VaultContext";
import { VehicleIcon } from "@/components/VehicleIcon";
import { UploadDocumentDialog } from "@/components/UploadDocumentDialog";
import { DocumentCard } from "@/components/DocumentCard";
import { EmptyState } from "@/components/EmptyState";
import type { VehicleType } from "@/types";
import { toast } from "sonner";

export default function VehicleDetails() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { getVehicle, getDocs, updateVehicle, deleteVehicle, scopedUserId } = useVault();
  const vehicle = getVehicle(id);
  const readOnly = !!scopedUserId;
  const [editing, setEditing] = useState(false);

  const [draft, setDraft] = useState(vehicle);

  if (!vehicle) {
    return (
      <div className="max-w-2xl mx-auto">
        <EmptyState icon={FileText} title="Vehicle not found" description="It may have been deleted."
          action={<Button asChild><Link to="/vehicles">Back to vehicles</Link></Button>} />
      </div>
    );
  }

  const docs = getDocs(vehicle.id);

  const startEdit = () => { setDraft(vehicle); setEditing(true); };
  const save = async () => {
    if (!draft) return;
    try {
      await updateVehicle(vehicle.id, draft);
      toast.success("Vehicle updated");
      setEditing(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to update");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Link to="/vehicles" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="h-4 w-4" /> Back to vehicles
      </Link>

      <Card className="p-6 md:p-8 shadow-soft border-border/60">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-primary text-primary-foreground shadow-glow">
              <VehicleIcon type={vehicle.type} className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-display text-2xl md:text-3xl font-bold">{vehicle.name}</h1>
              <p className="text-muted-foreground font-mono text-sm mt-0.5">{vehicle.number}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {!readOnly && !editing && (
              <Button variant="outline" onClick={startEdit}><Pencil className="h-4 w-4 mr-1.5" /> Edit</Button>
            )}
            {!readOnly && editing && (
              <>
                <Button variant="ghost" onClick={() => setEditing(false)}><X className="h-4 w-4 mr-1.5" /> Cancel</Button>
                <Button className="bg-gradient-primary" onClick={save}><Save className="h-4 w-4 mr-1.5" /> Save</Button>
              </>
            )}
            {!readOnly && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" className="text-destructive hover:text-destructive hover:bg-danger-soft">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this vehicle?</AlertDialogTitle>
                    <AlertDialogDescription>This will also remove all {docs.length} associated document(s).</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={async () => { await deleteVehicle(vehicle.id); toast.success("Vehicle deleted"); navigate("/vehicles"); }}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <div className="mt-6 grid sm:grid-cols-2 gap-4">
          <Field label="Vehicle name">
            {editing ? <Input value={draft?.name ?? ""} onChange={(e) => setDraft({ ...draft!, name: e.target.value })} /> : <p className="font-medium">{vehicle.name}</p>}
          </Field>
          <Field label="Vehicle number">
            {editing ? <Input value={draft?.number ?? ""} onChange={(e) => setDraft({ ...draft!, number: e.target.value.toUpperCase() })} /> : <p className="font-medium font-mono">{vehicle.number}</p>}
          </Field>
          <Field label="Type">
            {editing ? (
              <Select value={draft?.type} onValueChange={(v) => setDraft({ ...draft!, type: v as VehicleType })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bike">Bike</SelectItem>
                  <SelectItem value="Car">Car</SelectItem>
                  <SelectItem value="Truck">Truck</SelectItem>
                </SelectContent>
              </Select>
            ) : <p className="font-medium">{vehicle.type}</p>}
          </Field>
          <Field label="Owner">
            {editing ? <Input value={draft?.ownerName ?? ""} onChange={(e) => setDraft({ ...draft!, ownerName: e.target.value })} /> : <p className="font-medium">{vehicle.ownerName || "—"}</p>}
          </Field>
          <Field label="Purchase date">
            {editing ? <Input type="date" value={draft?.purchaseDate ?? ""} onChange={(e) => setDraft({ ...draft!, purchaseDate: e.target.value })} /> : <p className="font-medium">{vehicle.purchaseDate || "—"}</p>}
          </Field>
        </div>
      </Card>

      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-xl font-semibold">Documents</h2>
            <p className="text-sm text-muted-foreground">{docs.length} uploaded</p>
          </div>
          {!readOnly && <UploadDocumentDialog vehicleId={vehicle.id} />}
        </div>

        {docs.length === 0 ? (
          <EmptyState icon={FileText} title="No documents yet" description={readOnly ? "This user hasn't uploaded any documents." : "Upload RC Book, Insurance, PUC or FC to keep them safe and track their expiry."} />
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {docs.map((d) => <DocumentCard key={d.id} doc={d} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}
