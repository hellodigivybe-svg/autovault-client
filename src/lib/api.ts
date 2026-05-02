/**
 * Centralized API client for the AutoVault backend.
 * Automatically attaches Bearer tokens and handles token refresh.
 */

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// ─── Token Storage ────────────────────────────────────────────────────────
const TOKEN_KEY = "av_access_token";
const REFRESH_KEY = "av_refresh_token";

export const tokenStore = {
  getAccess: () => localStorage.getItem(TOKEN_KEY),
  setAccess: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  setRefresh: (t: string) => localStorage.setItem(REFRESH_KEY, t),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ─── Core fetch wrapper ───────────────────────────────────────────────────
let isRefreshing = false;
let refreshQueue: Array<(token: string) => void> = [];

async function processRefresh(): Promise<string | null> {
  const refreshToken = tokenStore.getRefresh();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) {
      tokenStore.clear();
      return null;
    }
    const json = await res.json();
    const newToken = json.data?.accessToken;
    if (newToken) tokenStore.setAccess(newToken);
    return newToken;
  } catch {
    tokenStore.clear();
    return null;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {}
): Promise<T> {
  const { skipAuth = false, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    ...(fetchOptions.headers as Record<string, string>),
  };

  // Don't set Content-Type for FormData — browser does it with boundary
  if (!(fetchOptions.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (!skipAuth) {
    const token = tokenStore.getAccess();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...fetchOptions,
    headers,
  });

  // ── Auto token refresh on 401 ─────────────────────────────────────────
  if (response.status === 401 && !skipAuth) {
    if (!isRefreshing) {
      isRefreshing = true;
      const newToken = await processRefresh();
      isRefreshing = false;
      refreshQueue.forEach((cb) => newToken && cb(newToken));
      refreshQueue = [];

      if (!newToken) {
        throw new ApiError(401, "Session expired. Please log in again.");
      }

      // Retry original request with new token
      headers["Authorization"] = `Bearer ${newToken}`;
      const retried = await fetch(`${BASE_URL}${path}`, {
        ...fetchOptions,
        headers,
      });
      return handleResponse<T>(retried);
    } else {
      // Queue and wait for refresh
      return new Promise((resolve, reject) => {
        refreshQueue.push(async (token) => {
          headers["Authorization"] = `Bearer ${token}`;
          try {
            const retried = await fetch(`${BASE_URL}${path}`, {
              ...fetchOptions,
              headers,
            });
            resolve(handleResponse<T>(retried));
          } catch (err) {
            reject(err);
          }
        });
      });
    }
  }

  return handleResponse<T>(response);
}

async function handleResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("Content-Type") || "";
  const isJson = contentType.includes("application/json");
  const json = isJson ? await response.json() : null;

  if (!response.ok) {
    const message =
      json?.message || `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return (json?.data ?? json) as T;
}

// ─── Custom Error Class ───────────────────────────────────────────────────
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// ─── Typed API Methods ────────────────────────────────────────────────────

// Auth
export const authApi = {
  register: (body: { fullName: string; email: string; password: string }) =>
    apiFetch<{ message: string }>("/auth/register", { method: "POST", body: JSON.stringify(body), skipAuth: true }),

  login: (body: { email: string; password: string }) =>
    apiFetch<AuthPayload>("/auth/login", { method: "POST", body: JSON.stringify(body), skipAuth: true }),

  verifyOtp: (body: { email: string; otp: string }) =>
    apiFetch<AuthPayload>("/auth/verify-otp", { method: "POST", body: JSON.stringify(body), skipAuth: true }),

  resendOtp: (email: string) =>
    apiFetch<{ message: string }>("/auth/resend-otp", {
      method: "POST",
      body: JSON.stringify({ email }),
      skipAuth: true,
    }),

  refresh: (refreshToken: string) =>
    apiFetch<{ accessToken: string }>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
      skipAuth: true,
    }),

  logout: () => apiFetch<null>("/auth/logout", { method: "POST" }),

  me: () => apiFetch<UserProfile>("/auth/me"),

  updateMe: (body: { fullName?: string; email?: string }) =>
    apiFetch<UserProfile>("/auth/me", { method: "PATCH", body: JSON.stringify(body) }),

  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiFetch<AuthPayload>("/auth/change-password", { method: "POST", body: JSON.stringify(body) }),
};

// Vehicles
export const vehicleApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<VehicleListResponse>(`/vehicles${qs}`);
  },
  create: (body: CreateVehicleBody) =>
    apiFetch<VehicleItem>("/vehicles", { method: "POST", body: JSON.stringify(body) }),
  get: (id: string) => apiFetch<VehicleItem>(`/vehicles/${id}`),
  update: (id: string, body: Partial<CreateVehicleBody>) =>
    apiFetch<VehicleItem>(`/vehicles/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  delete: (id: string) => apiFetch<{ message: string }>(`/vehicles/${id}`, { method: "DELETE" }),
};

// Documents
export const documentApi = {
  list: (vehicleId?: string) => {
    const qs = vehicleId ? `?vehicleId=${vehicleId}` : "";
    return apiFetch<DocItem[]>(`/documents${qs}`);
  },
  upload: (formData: FormData) =>
    apiFetch<DocItem>("/documents", { method: "POST", body: formData }),
  get: (id: string) => apiFetch<DocItem>(`/documents/${id}`),
  update: (id: string, body: UpdateDocBody | FormData) =>
    apiFetch<DocItem>(`/documents/${id}`, { method: "PATCH", body: body instanceof FormData ? body : JSON.stringify(body) }),
  delete: (id: string) => apiFetch<{ message: string }>(`/documents/${id}`, { method: "DELETE" }),
  downloadUrl: (id: string) => `${BASE_URL}/documents/${id}/download`,
};

// Dashboard
export const dashboardApi = {
  get: () => apiFetch<DashboardResponse>("/dashboard"),
};

// Admin
export const adminApi = {
  stats: () => apiFetch<AdminStats>("/admin/stats"),
  listUsers: (params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return apiFetch<UserSummaryItem[]>(`/admin/users${qs}`);
  },
  setRole: (userId: string, role: "admin" | "user") =>
    apiFetch(`/admin/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),
  setActive: (userId: string, isActive: boolean) =>
    apiFetch(`/admin/users/${userId}/active`, { method: "PATCH", body: JSON.stringify({ isActive }) }),
  deleteUser: (userId: string) =>
    apiFetch(`/admin/users/${userId}`, { method: "DELETE" }),
  getUserVehicles: (userId: string) =>
    apiFetch<VehicleItem[]>(`/admin/users/${userId}/vehicles`),
  getUserDocuments: (userId: string) =>
    apiFetch<DocItem[]>(`/admin/users/${userId}/documents`),
};

// ─── Shared Types ─────────────────────────────────────────────────────────
export interface AuthPayload {
  accessToken: string;
  refreshToken: string;
  user: UserProfile;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "user";
  createdAt: string;
  lastLogin?: string;
  isVerified?: boolean;
}

export interface VehicleItem {
  id: string;
  userId: string;
  name: string;
  number: string;
  type: "Bike" | "Car" | "Truck";
  ownerName: string;
  purchaseDate: string;
  createdAt: string;
}

export interface VehicleListResponse {
  data: VehicleItem[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface DocItem {
  id: string;
  vehicleId: string;
  userId: string;
  type: "RC Book" | "Insurance" | "PUC" | "FC";
  fileName: string;
  fileType: string;
  fileData: string;
  storagePath: string;
  issueDate: string;
  expiryDate: string;
  notes: string;
  uploadedAt: string;
}

export interface CreateVehicleBody {
  name: string;
  number: string;
  type: "Bike" | "Car" | "Truck";
  ownerName?: string;
  purchaseDate?: string;
}

export interface UpdateDocBody {
  type?: string;
  issueDate?: string;
  expiryDate?: string;
  notes?: string;
}

export interface DashboardResponse {
  stats: {
    totalVehicles: number;
    totalDocuments: number;
    expired: number;
    expiring: number;
    valid: number;
    unknown: number;
  };
  upcoming: DocItem[];
  vehicles: VehicleItem[];
  documents: DocItem[];
}

export interface AdminStats {
  totalUsers: number;
  totalAdmins: number;
  totalVehicles: number;
  totalDocuments: number;
}

export interface UserSummaryItem {
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "user";
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
  vehicleCount: number;
  documentCount: number;
}
