import {
  createContext,
  useContext,
  ReactNode,
  useCallback,
  useState,
  useEffect,
} from "react";
import { useAuth } from "./AuthContext";
import {
  vehicleApi,
  documentApi,
  adminApi,
  type VehicleItem,
  type DocItem,
  type UserSummaryItem,
} from "@/lib/api";
import type { VehicleType, DocumentType } from "@/types";

// ── Input shapes (matches existing component usage) ───────────────────────
interface AddVehicleInput {
  name: string;
  number: string;
  type: VehicleType;
  ownerName: string;
  purchaseDate: string;
}

interface AddDocumentInput {
  vehicleId: string;
  type: DocumentType;
  file: File;
  issueDate: string;
  expiryDate: string;
  notes?: string;
}

interface UpdateDocumentInput {
  type?: DocumentType;
  file?: File;
  issueDate?: string;
  expiryDate?: string;
  notes?: string;
}

// ── Context shape ─────────────────────────────────────────────────────────
interface VaultCtx {
  vehicles: VehicleItem[];
  documents: DocItem[];
  allVehicles: VehicleItem[];
  allDocuments: DocItem[];
  allUsers: UserSummaryItem[];
  loading: boolean;
  scopedUserId: string | null;
  setScopedUserId: (id: string | null) => void;
  refreshVehicles: () => Promise<void>;
  refreshDocuments: (vehicleId?: string) => Promise<void>;
  addVehicle: (v: AddVehicleInput) => Promise<VehicleItem | null>;
  updateVehicle: (id: string, patch: Partial<AddVehicleInput>) => Promise<void>;
  deleteVehicle: (id: string) => Promise<void>;
  addDocument: (d: AddDocumentInput) => Promise<void>;
  updateDocument: (id: string, d: UpdateDocumentInput) => Promise<void>;
  deleteDocument: (id: string) => Promise<void>;
  getVehicle: (id: string) => VehicleItem | undefined;
  getDocs: (vehicleId: string) => DocItem[];
}

const Ctx = createContext<VaultCtx | null>(null);

export function VaultProvider({ children }: { children: ReactNode }) {
  const { user, role } = useAuth();

  const [vehicles, setVehicles] = useState<VehicleItem[]>([]);
  const [documents, setDocuments] = useState<DocItem[]>([]);
  const [allUsers, setAllUsers] = useState<UserSummaryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [scopedUserId, setScopedUserId] = useState<string | null>(null);

  // ── Admin: All data for global counts ──────────────────────────────────
  const [adminVehicles, setAdminVehicles] = useState<VehicleItem[]>([]);
  const [adminDocuments, setAdminDocuments] = useState<DocItem[]>([]);

  // ── Load current user's vehicles ────────────────────────────────────────
  const refreshVehicles = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      // If admin has scoped to a different user, load that user's data
      if (role === "admin" && scopedUserId && scopedUserId !== user.id) {
        const vList = await adminApi.getUserVehicles(scopedUserId);
        setVehicles(vList);
      } else {
        const res = await vehicleApi.list({ limit: "100" });
        // Handle both array and paginated response shapes
        const list = Array.isArray(res) ? res : (res as any).data ?? [];
        setVehicles(list);
      }
    } catch {
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  }, [user, role, scopedUserId]);

  // ── Load documents (for current view) ───────────────────────────────────
  const refreshDocuments = useCallback(
    async (vehicleId?: string) => {
      if (!user) return;
      try {
        if (role === "admin" && scopedUserId && scopedUserId !== user.id) {
          const docs = await adminApi.getUserDocuments(scopedUserId);
          setDocuments(vehicleId ? docs.filter((d) => d.vehicleId === vehicleId) : docs);
        } else {
          const docs = await documentApi.list(vehicleId);
          setDocuments(docs);
        }
      } catch {
        setDocuments([]);
      }
    },
    [user, role, scopedUserId]
  );

  // ── Admin: Load all-platform data for stats ──────────────────────────────
  const refreshAdminData = useCallback(async () => {
    if (role !== "admin") return;
    try {
      const users = await adminApi.listUsers({ limit: "500" });
      const userList = Array.isArray(users) ? users : (users as any).data ?? [];
      setAllUsers(userList);

      // Aggregate vehicle + document counts from user summaries
      const fakeVehicles: VehicleItem[] = [];
      const fakeDocs: DocItem[] = [];
      userList.forEach((u: UserSummaryItem) => {
        for (let i = 0; i < u.vehicleCount; i++) {
          fakeVehicles.push({ id: `${u.id}-v${i}`, userId: u.id } as VehicleItem);
        }
        for (let i = 0; i < u.documentCount; i++) {
          fakeDocs.push({ id: `${u.id}-d${i}`, userId: u.id } as DocItem);
        }
      });
      setAdminVehicles(fakeVehicles);
      setAdminDocuments(fakeDocs);
    } catch {
      /* ignore */
    }
  }, [role]);

  // ── Bootstrap on user change / scope change ──────────────────────────────
  useEffect(() => {
    if (!user) {
      setVehicles([]);
      setDocuments([]);
      return;
    }
    refreshVehicles();
    refreshDocuments();
    if (role === "admin") refreshAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, scopedUserId]);

  // ── CRUD: Vehicles ────────────────────────────────────────────────────────
  const addVehicle = useCallback(
    async (v: AddVehicleInput): Promise<VehicleItem | null> => {
      if (!user) return null;
      const created = await vehicleApi.create({
        name: v.name,
        number: v.number,
        type: v.type,
        ownerName: v.ownerName,
        purchaseDate: v.purchaseDate,
      });
      setVehicles((prev) => [created, ...prev]);
      return created;
    },
    [user]
  );

  const updateVehicle = useCallback(
    async (id: string, patch: Partial<AddVehicleInput>) => {
      const updated = await vehicleApi.update(id, patch);
      setVehicles((prev) => prev.map((v) => (v.id === id ? updated : v)));
    },
    []
  );

  const deleteVehicle = useCallback(async (id: string) => {
    await vehicleApi.delete(id);
    setVehicles((prev) => prev.filter((v) => v.id !== id));
    setDocuments((prev) => prev.filter((d) => d.vehicleId !== id));
  }, []);

  // ── CRUD: Documents ────────────────────────────────────────────────────────
  const addDocument = useCallback(
    async ({ vehicleId, type, file, issueDate, expiryDate, notes }: AddDocumentInput) => {
      if (!user) throw new Error("Not signed in");
      const formData = new FormData();
      formData.append("file", file);
      formData.append("vehicleId", vehicleId);
      formData.append("type", type);
      if (issueDate) formData.append("issueDate", issueDate);
      if (expiryDate) formData.append("expiryDate", expiryDate);
      if (notes) formData.append("notes", notes);

      const doc = await documentApi.upload(formData);
      setDocuments((prev) => [doc, ...prev]);
    },
    [user]
  );

  const updateDocument = useCallback(
    async (id: string, { type, file, issueDate, expiryDate, notes }: UpdateDocumentInput) => {
      if (!user) throw new Error("Not signed in");
      
      let payload: FormData | any;
      
      if (file) {
        payload = new FormData();
        payload.append("file", file);
        if (type) payload.append("type", type);
        if (issueDate) payload.append("issueDate", issueDate);
        if (expiryDate) payload.append("expiryDate", expiryDate);
        if (notes !== undefined) payload.append("notes", notes);
      } else {
        payload = { type, issueDate, expiryDate, notes };
      }

      const doc = await documentApi.update(id, payload);
      setDocuments((prev) => prev.map((d) => (d.id === id ? doc : d)));
    },
    [user]
  );

  const deleteDocument = useCallback(async (id: string) => {
    await documentApi.delete(id);
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }, []);

  // ── Selectors ──────────────────────────────────────────────────────────────
  const getVehicle = useCallback(
    (id: string) => vehicles.find((v) => v.id === id),
    [vehicles]
  );

  const getDocs = useCallback(
    (vehicleId: string) => documents.filter((d) => d.vehicleId === vehicleId),
    [documents]
  );

  return (
    <Ctx.Provider
      value={{
        vehicles,
        documents,
        allVehicles: adminVehicles,
        allDocuments: adminDocuments,
        allUsers,
        loading,
        scopedUserId,
        setScopedUserId,
        refreshVehicles,
        refreshDocuments,
        addVehicle,
        updateVehicle,
        deleteVehicle,
        addDocument,
        updateDocument,
        deleteDocument,
        getVehicle,
        getDocs,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useVault() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useVault must be used within VaultProvider");
  return ctx;
}
