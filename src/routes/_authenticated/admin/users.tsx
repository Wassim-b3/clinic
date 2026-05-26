import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Search, Plus, Trash2, UserCog, AlertTriangle, Key } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { createServerFn } from "@tanstack/react-start";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { logAudit } from "@/lib/audit";

// Server Function: Create User safely bypassing client-side limitations
export const adminCreateUser = createServerFn({ method: "POST" })
  .handler(async (ctx: { data: { email: string; password?: string; full_name: string; role: string } }) => {
    const { data } = ctx;
    // Create the user in Auth
    const { data: userData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password || "ClinicFlowP@ssw0rd!",
      email_confirm: true,
      user_metadata: {
        full_name: data.full_name,
      }
    });

    if (createError) {
      throw new Error(createError.message);
    }

    const userId = userData.user.id;

    // Delete default role created by DB triggers, and assign requested role
    await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", userId);

    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert({
        user_id: userId,
        role: data.role as any,
      });

    if (roleError) {
      throw new Error(roleError.message);
    }

    return { success: true, userId };
  });

// Server Function: Delete User safely from Auth
export const adminDeleteUser = createServerFn({ method: "POST" })
  .handler(async (ctx: { data: { userId: string } }) => {
    const { data } = ctx;
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) {
      throw new Error(error.message);
    }
    return { success: true };
  });

export const Route = createFileRoute("/_authenticated/admin/users")({
  component: AdminUsers,
});

function AdminUsers() {
  const { user: currentUser } = useAuth();
  const qc = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  
  // Modals state
  const [createOpen, setCreateOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  
  // Selected user state for modals
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedRole, setSelectedRole] = useState("");

  // 1. Fetch profiles and role maps
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users-list"],
    queryFn: async () => {
      const [profilesRes, rolesRes] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("*"),
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (rolesRes.error) throw rolesRes.error;

      const rolesMap = new Map<string, string[]>();
      rolesRes.data?.forEach(r => {
        const list = rolesMap.get(r.user_id) || [];
        list.push(r.role);
        rolesMap.set(r.user_id, list);
      });

      return profilesRes.data?.map(p => {
        const roles = rolesMap.get(p.id) || [];
        let primaryRole = "patient";
        if (roles.includes("admin")) primaryRole = "admin";
        else if (roles.includes("doctor")) primaryRole = "doctor";
        else if (roles.includes("nurse")) primaryRole = "nurse";

        return {
          ...p,
          roles,
          primaryRole
        };
      }) || [];
    }
  });

  // 2. Mutations
  const createUserMutation = useMutation({
    mutationFn: async (form: any) => {
      const res = await adminCreateUser({ data: form });
      await logAudit({ action: "PROFILE_UPDATE", tableName: "profiles", recordId: res.userId });
      return res;
    },
    onSuccess: () => {
      toast.success("User account created successfully");
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
      setCreateOpen(false);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to create user");
    }
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      await adminDeleteUser({ data: { userId } });
      await logAudit({ action: "PROFILE_UPDATE", tableName: "profiles", recordId: userId });
    },
    onSuccess: () => {
      toast.success("User account deleted successfully");
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
      setDeleteOpen(false);
      setSelectedUser(null);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to delete user");
    }
  });

  const changeRoleMutation = useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string; newRole: string }) => {
      // Delete existing roles
      await supabase.from("user_roles").delete().eq("user_id", userId);
      // Insert new role
      const { error } = await supabase.from("user_roles").insert({
        user_id: userId,
        role: newRole as any
      });
      if (error) throw error;
      await logAudit({ action: "PROFILE_UPDATE", tableName: "user_roles", recordId: userId });
    },
    onSuccess: () => {
      toast.success("User role updated successfully");
      qc.invalidateQueries({ queryKey: ["admin-users-list"] });
      setRoleOpen(false);
      setSelectedUser(null);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update role");
    }
  });

  // 3. Handlers
  const handleCreateSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const obj = Object.fromEntries(fd.entries()) as any;
    createUserMutation.mutate(obj);
  };

  const handleChangeRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUser && selectedRole) {
      changeRoleMutation.mutate({
        userId: selectedUser.id,
        newRole: selectedRole
      });
    }
  };

  const handleDeleteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUser) {
      deleteUserMutation.mutate(selectedUser.id);
    }
  };

  // 4. Filtering
  const filteredUsers = users.filter((u: any) => {
    const matchesSearch = 
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.phone?.includes(searchQuery);
    
    const matchesRole = roleFilter === "all" || u.primaryRole === roleFilter;

    return matchesSearch && matchesRole;
  });

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20";
      case "doctor":
        return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20";
      case "nurse":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20";
      default:
        return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Users Directory</h1>
          <p className="text-slate-500 mt-1">Manage and provision doctor, nurse, patient, and administrator accounts.</p>
        </div>
        
        {/* Create User Dialog */}
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-elegant"><Plus className="w-4 h-4 mr-2" /> Create account</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md rounded-3xl">
            <DialogHeader>
              <DialogTitle>Provision User Account</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateSubmit} className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Full name *</Label>
                <Input name="full_name" required className="rounded-xl mt-1" placeholder="Dr. John Doe" />
              </div>
              <div className="space-y-2">
                <Label>Email address *</Label>
                <Input name="email" type="email" required className="rounded-xl mt-1" placeholder="john.doe@clinic.com" />
              </div>
              <div className="space-y-2">
                <Label>Temporary Password *</Label>
                <Input name="password" type="password" required className="rounded-xl mt-1" defaultValue="ClinicFlowP@ssw0rd!" placeholder="••••••••" />
                <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-1">
                  <Key className="w-3 h-3" /> Minimum 8 characters. Defaults to ClinicFlowP@ssw0rd!
                </p>
              </div>
              <div className="space-y-2">
                <Label>Role Access *</Label>
                <select name="role" required className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3 py-2 text-sm mt-1">
                  <option value="doctor">Doctor</option>
                  <option value="nurse">Nurse</option>
                  <option value="admin">Administrator</option>
                  <option value="patient">Patient</option>
                </select>
              </div>
              <DialogFooter className="pt-4">
                <Button type="submit" disabled={createUserMutation.isPending} className="w-full sm:w-auto">
                  {createUserMutation.isPending ? "Creating…" : "Confirm & Save"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Role Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input 
            className="pl-10 rounded-2xl" 
            placeholder="Search users by name or email…" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
          {(["all", "admin", "doctor", "nurse", "patient"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold capitalize transition-all ${
                roleFilter === r
                  ? "bg-white dark:bg-slate-700 text-primary shadow-sm"
                  : "text-slate-500 hover:text-slate-900 dark:hover:text-slate-300"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {/* Users List Table */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm">
        {isLoading ? (
          <div className="py-12 text-center text-slate-400 animate-pulse">Loading directory...</div>
        ) : (
          <div className="overflow-x-auto border border-slate-100 dark:border-slate-800 rounded-2xl">
            <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
              <thead className="text-xs uppercase bg-slate-50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-4 font-semibold">User</th>
                  <th className="px-6 py-4 font-semibold">System Role</th>
                  <th className="px-6 py-4 font-semibold">Phone</th>
                  <th className="px-6 py-4 font-semibold">Date Registered</th>
                  <th className="px-6 py-4"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u: any) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-primary border border-slate-200 dark:border-slate-700">
                          {u.full_name?.charAt(0) || "U"}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{u.full_name || "—"}</p>
                          <p className="text-xs text-slate-400 mt-0.5">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full ${getRoleBadgeColor(u.primaryRole)}`}>
                        {u.primaryRole}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-medium">{u.phone || "—"}</td>
                    <td className="px-6 py-4 text-xs font-semibold">
                      {u.created_at ? format(new Date(u.created_at), "yyyy-MM-dd") : "—"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => { setSelectedUser(u); setSelectedRole(u.primaryRole); setRoleOpen(true); }}
                          title="Change User Role"
                          className="rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <UserCog className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          disabled={u.id === currentUser?.id}
                          onClick={() => { setSelectedUser(u); setDeleteOpen(true); }}
                          title="Delete User"
                          className="rounded-xl hover:bg-rose-50 dark:hover:bg-rose-955 text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center py-12 text-slate-400">
                      No accounts matched your search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Change Role Modal */}
      <Dialog open={roleOpen} onOpenChange={(v) => !v && setRoleOpen(false)}>
        <DialogContent className="rounded-3xl max-w-sm">
          <DialogHeader>
            <DialogTitle>Update User Role</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleChangeRoleSubmit} className="space-y-4 pt-3">
            <div>
              <p className="text-sm text-slate-500 mb-4">
                Update credentials and access levels for <span className="font-bold text-slate-900 dark:text-white">{selectedUser?.full_name}</span>.
              </p>
              <Label>System Role</Label>
              <select 
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3 py-2 text-sm mt-1.5"
              >
                <option value="doctor">Doctor</option>
                <option value="nurse">Nurse</option>
                <option value="admin">Administrator</option>
                <option value="patient">Patient</option>
              </select>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setRoleOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={changeRoleMutation.isPending}>
                {changeRoleMutation.isPending ? "Updating…" : "Confirm Role"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete User Modal */}
      <Dialog open={deleteOpen} onOpenChange={(v) => !v && setDeleteOpen(false)}>
        <DialogContent className="rounded-3xl max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600">
              <AlertTriangle className="w-5 h-5" /> Delete User Account
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleDeleteSubmit} className="space-y-4 pt-3">
            <p className="text-sm text-slate-500 leading-relaxed">
              Are you sure you want to delete <span className="font-bold text-slate-900 dark:text-white">{selectedUser?.full_name}</span> ({selectedUser?.email})? 
              This action is permanent and will delete their profile, roles, and related data cascadingly.
            </p>
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
              <Button type="submit" variant="destructive" disabled={deleteUserMutation.isPending}>
                {deleteUserMutation.isPending ? "Deleting…" : "Delete Account"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
