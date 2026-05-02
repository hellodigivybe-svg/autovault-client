import { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useVault } from "@/context/VaultContext";
import { adminApi, type UserSummaryItem } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Users, Search, Car, FileText, ShieldAlert, Eye,
  ShieldPlus, ShieldOff, Trash2, RefreshCw,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

export default function Admin() {
  const { user } = useAuth();
  const { setScopedUserId } = useVault();

  const [users, setUsers] = useState<UserSummaryItem[]>([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalAdmins: 0, totalVehicles: 0, totalDocuments: 0 });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.title = "Admin — AutoVault";
    setScopedUserId(null);
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, statsRes] = await Promise.all([
        adminApi.listUsers({ limit: "200" }),
        adminApi.stats(),
      ]);
      const userList = Array.isArray(usersRes) ? usersRes : (usersRes as any).data ?? [];
      setUsers(userList);
      setStats(statsRes as any);
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.email.toLowerCase().includes(q) ||
        (u.fullName ?? "").toLowerCase().includes(q)
    );
  }, [users, query]);

  const handleRoleToggle = async (u: UserSummaryItem) => {
    const newRole = u.role === "admin" ? "user" : "admin";
    try {
      await adminApi.setRole(u.id, newRole);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role: newRole } : x)));
      toast.success(newRole === "admin" ? "User promoted to admin" : "Admin revoked");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to update role");
    }
  };

  const handleDelete = async (u: UserSummaryItem) => {
    try {
      await adminApi.deleteUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      toast.success("User deleted");
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to delete user");
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <div className="flex items-center gap-2 text-sm text-primary font-medium mb-1">
          <ShieldAlert className="h-4 w-4" /> Admin
        </div>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl md:text-4xl font-bold">User management</h1>
            <p className="text-muted-foreground mt-1">All registered users, their vehicles and documents.</p>
          </div>
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Users" value={stats.totalUsers} loading={loading} />
        <StatCard icon={ShieldAlert} label="Admins" value={stats.totalAdmins} loading={loading} />
        <StatCard icon={Car} label="Vehicles" value={stats.totalVehicles} loading={loading} />
        <StatCard icon={FileText} label="Documents" value={stats.totalDocuments} loading={loading} />
      </div>

      {/* User Table */}
      <Card className="p-6 shadow-soft border-border/60">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div>
            <h2 className="font-display text-xl font-semibold">All users</h2>
            <p className="text-sm text-muted-foreground">{filtered.length} of {users.length}</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search users…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-12">No users found.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Vehicles</TableHead>
                  <TableHead className="text-right">Documents</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="font-medium">{u.fullName || "—"}</div>
                      <div className="text-xs text-muted-foreground">{u.email}</div>
                      {u.id === user?.id && (
                        <span className="text-[10px] text-primary">You</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {u.role === "admin" ? (
                        <Badge className="bg-gradient-primary">Admin</Badge>
                      ) : (
                        <Badge variant="secondary">User</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono">{u.vehicleCount}</TableCell>
                    <TableCell className="text-right font-mono">{u.documentCount}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {u.createdAt ? format(new Date(u.createdAt), "MMM d, yyyy") : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* View data as this user */}
                        <Button
                          asChild
                          size="sm"
                          variant="outline"
                          onClick={() => setScopedUserId(u.id)}
                        >
                          <Link to="/vehicles">
                            <Eye className="h-3.5 w-3.5 mr-1.5" /> View data
                          </Link>
                        </Button>

                        {u.id !== user?.id && (
                          <>
                            {/* Role toggle */}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant={u.role === "admin" ? "outline" : "default"}
                                  className={u.role !== "admin" ? "bg-gradient-primary" : ""}
                                >
                                  {u.role === "admin" ? (
                                    <><ShieldOff className="h-3.5 w-3.5 mr-1.5" />Revoke</>
                                  ) : (
                                    <><ShieldPlus className="h-3.5 w-3.5 mr-1.5" />Make admin</>
                                  )}
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    {u.role === "admin" ? "Revoke admin access?" : "Promote to admin?"}
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {u.role === "admin"
                                      ? `${u.email} will become a regular user.`
                                      : `${u.email} will gain full admin access.`}
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => handleRoleToggle(u)}>
                                    Confirm
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>

                            {/* Delete */}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive hover:bg-danger-soft"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete this user?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This permanently removes {u.email} and all their vehicles and documents.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => handleDelete(u)}
                                  >
                                    Delete
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  loading,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  loading: boolean;
}) {
  return (
    <Card className="p-5 shadow-soft border-border/60">
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-3">
        {loading ? (
          <Skeleton className="h-8 w-12" />
        ) : (
          <div className="font-display text-3xl font-bold">{value}</div>
        )}
        <div className="text-xs text-muted-foreground mt-0.5 uppercase tracking-wider">{label}</div>
      </div>
    </Card>
  );
}
