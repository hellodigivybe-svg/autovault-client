import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";

export function ProtectedRoute({
  children,
  adminOnly,
  userOnly,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
  userOnly?: boolean;
}) {
  const { user, role, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth" replace state={{ from: location }} />;
  if (adminOnly && role !== "admin") return <Navigate to="/" replace />;
  if (userOnly && role === "admin") return <Navigate to="/admin" replace />;
  return <>{children}</>;
}
