import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useVault } from "@/context/VaultContext";
import type { VehicleType } from "@/types";
import { toast } from "sonner";

export function AddVehicleDialog({ trigger }: { trigger?: React.ReactNode }) {
  const { addVehicle } = useVault();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [type, setType] = useState<VehicleType>("Car");
  const [ownerName, setOwnerName] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");

  const reset = () => { setName(""); setNumber(""); setType("Car"); setOwnerName(""); setPurchaseDate(""); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !number) return toast.error("Name and number are required");
    try {
      await addVehicle({ name, number: number.toUpperCase(), type, ownerName, purchaseDate });
      toast.success("Vehicle added");
      reset();
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to add vehicle");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button className="bg-gradient-primary hover:opacity-90 shadow-glow">
            <Plus className="h-4 w-4 mr-1.5" /> Add Vehicle
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display">Add new vehicle</DialogTitle>
          <DialogDescription>Enter your vehicle's basic information.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name">Vehicle Name</Label>
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="My Honda City" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="number">Vehicle Number</Label>
              <Input id="number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="KA01AB1234" />
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={type} onValueChange={(v) => setType(v as VehicleType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Bike">Bike</SelectItem>
                  <SelectItem value="Car">Car</SelectItem>
                  <SelectItem value="Truck">Truck</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="owner">Owner Name</Label>
            <Input id="owner" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="John Doe" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pd">Purchase Date</Label>
            <Input id="pd" type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" className="bg-gradient-primary">Add Vehicle</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
