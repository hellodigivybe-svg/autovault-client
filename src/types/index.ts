export type VehicleType = "Bike" | "Car" | "Truck";
export type DocumentType = "RC Book" | "Insurance" | "PUC" | "FC";

// These now mirror the API types from @/lib/api
// Re-exported here so existing components importing from @/types continue to work.
export type { VehicleItem as Vehicle, DocItem as VehicleDocument } from "@/lib/api";

export type ExpiryStatus = "expired" | "expiring" | "valid" | "unknown";

export interface UserSummary {
  id: string;
  email: string | null;
  fullName: string | null;
  role: "admin" | "user";
  createdAt: string;
  vehicleCount: number;
  documentCount: number;
}
