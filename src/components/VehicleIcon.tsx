import { Bike, Car, Truck } from "lucide-react";
import type { VehicleType } from "@/types";
import { cn } from "@/lib/utils";

export function VehicleIcon({ type, className }: { type: VehicleType; className?: string }) {
  const Icon = type === "Bike" ? Bike : type === "Truck" ? Truck : Car;
  return <Icon className={cn("h-5 w-5", className)} />;
}
