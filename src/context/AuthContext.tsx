import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { authApi, tokenStore, type UserProfile, type ApiError } from "@/lib/api";

export type Role = "admin" | "user";

interface AuthCtx {
  user: UserProfile | null;
  role: Role | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (fullName: string, email: string, password: string) => Promise<{ error?: string; message?: string }>;
  verify: (email: string, otp: string) => Promise<{ error?: string }>;
  resend: (email: string) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (data: { fullName?: string; email?: string }) => Promise<{ error?: string }>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  // ── Bootstrap: restore session from stored access token ──────────────
  useEffect(() => {
    const restore = async () => {
      const token = tokenStore.getAccess();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const profile = await authApi.me();
        setUser(profile);
      } catch {
        // Token invalid/expired — clear and require re-login
        tokenStore.clear();
      } finally {
        setLoading(false);
      }
    };
    restore();
  }, []);

  // ── Sign In ────────────────────────────────────────────────────────────
  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      try {
        const payload = await authApi.login({ email, password });
        tokenStore.setAccess(payload.accessToken);
        tokenStore.setRefresh(payload.refreshToken);
        setUser(payload.user);
        return {};
      } catch (err: unknown) {
        return { error: (err as ApiError).message ?? "Login failed." };
      }
    },
    []
  );

  // ── Sign Up ────────────────────────────────────────────────────────────
  const signUp = useCallback(
    async (
      fullName: string,
      email: string,
      password: string
    ): Promise<{ error?: string; message?: string }> => {
      try {
        const res = await authApi.register({ fullName, email, password });
        return { message: res.message };
      } catch (err: unknown) {
        return { error: (err as ApiError).message ?? "Registration failed." };
      }
    },
    []
  );

  // ── Verify OTP ─────────────────────────────────────────────────────────
  const verify = useCallback(
    async (email: string, otp: string): Promise<{ error?: string }> => {
      try {
        const payload = await authApi.verifyOtp({ email, otp });
        tokenStore.setAccess(payload.accessToken);
        tokenStore.setRefresh(payload.refreshToken);
        setUser(payload.user);
        return {};
      } catch (err: unknown) {
        return { error: (err as ApiError).message ?? "Verification failed." };
      }
    },
    []
  );

  // ── Resend OTP ──────────────────────────────────────────────────────────
  const resend = useCallback(
    async (email: string): Promise<{ error?: string; message?: string }> => {
      try {
        const res = await authApi.resendOtp(email);
        return { message: res.message };
      } catch (err: unknown) {
        return { error: (err as ApiError).message ?? "Failed to resend OTP." };
      }
    },
    []
  );

  // ── Sign Out ───────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore — clear locally regardless
    } finally {
      tokenStore.clear();
      setUser(null);
    }
  }, []);

  // ── Update Profile ─────────────────────────────────────────────────────
  const updateProfile = useCallback(
    async (data: { fullName?: string; email?: string }): Promise<{ error?: string }> => {
      try {
        const updated = await authApi.updateMe(data);
        setUser((prev) => (prev ? { ...prev, ...updated } : updated));
        return {};
      } catch (err: unknown) {
        return { error: (err as ApiError).message ?? "Update failed." };
      }
    },
    []
  );

  return (
    <Ctx.Provider
      value={{
        user,
        role: user?.role ?? null,
        loading,
        signIn,
        signUp,
        verify,
        resend,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
