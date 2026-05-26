import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { 
  Users, 
  Shield, 
  Activity, 
  Calendar, 
  Database, 
  Lock, 
  FolderHeart, 
  FileSpreadsheet, 
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import { format, subDays, startOfDay, endOfDay, eachDayOfInterval } from "date-fns";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/admin/dashboard")({
  component: AdminDashboard,
});

function StatCard({ icon: Icon, label, value, accent }: any) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 relative overflow-hidden group border border-slate-100 dark:border-slate-800 shadow-sm">
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full -z-10 opacity-5 transition-transform group-hover:scale-110 ${accent}`} />
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">{label}</p>
          <p className="text-3xl font-extrabold mt-1 text-slate-900 dark:text-white">{value ?? "—"}</p>
        </div>
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white ${accent} shadow-md`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();

  // 1. Fetch user role counts and appointment counts
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: async () => {
      const [usersCount, doctorsCount, nursesCount, patientsCount, apptsCount] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "doctor"),
        supabase.from("user_roles").select("id", { count: "exact", head: true }).eq("role", "nurse"),
        supabase.from("patients").select("id", { count: "exact", head: true }),
        supabase.from("appointments").select("id", { count: "exact", head: true }),
      ]);

      return {
        totalUsers: usersCount.count ?? 0,
        doctors: doctorsCount.count ?? 0,
        nurses: nursesCount.count ?? 0,
        patients: patientsCount.count ?? 0,
        appointments: apptsCount.count ?? 0,
      };
    },
  });

  // 2. Fetch recent audit logs
  const { data: auditLogs = [], isLoading: logsLoading } = useQuery({
    queryKey: ["admin-audit-logs"],
    queryFn: async () => {
      const { data: logsData, error: logsError } = await supabase
        .from("audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);

      if (logsError) throw logsError;

      if (logsData && logsData.length > 0) {
        const userIds = Array.from(new Set(logsData.map(l => l.user_id).filter((id): id is string => !!id)));
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", userIds);
        
        const profileMap = new Map(profilesData?.map(p => [p.id, p]));
        return logsData.map(l => ({
          ...l,
          profile: l.user_id ? profileMap.get(l.user_id) : null
        }));
      }

      return [];
    },
  });

  // 3. Fetch appointments trend (last 7 days)
  const { data: trendData = [] } = useQuery({
    queryKey: ["admin-appointments-trend"],
    queryFn: async () => {
      const end = new Date();
      const start = subDays(end, 6);
      const days = eachDayOfInterval({ start, end });

      const { data: appts } = await supabase
        .from("appointments")
        .select("scheduled_at")
        .gte("scheduled_at", startOfDay(start).toISOString())
        .lte("scheduled_at", endOfDay(end).toISOString());

      return days.map(day => {
        const dateStr = format(day, "yyyy-MM-dd");
        const count = appts?.filter(a => a.scheduled_at.startsWith(dateStr)).length || 0;
        return {
          name: format(day, "EEE"),
          appointments: count,
        };
      });
    },
  });

  const roleDistributionData = stats ? [
    { name: "Doctors", count: stats.doctors },
    { name: "Nurses", count: stats.nurses },
    { name: "Patients", count: stats.patients },
    { name: "Admins", count: Math.max(0, stats.totalUsers - stats.doctors - stats.nurses - stats.patients) }
  ] : [];

  const getActionBadgeColor = (action: string) => {
    if (action.includes("CREATE")) return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20";
    if (action.includes("UPDATE")) return "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20";
    if (action.includes("DELETE") || action.includes("CANCEL")) return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20";
    return "bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20";
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">System Administrator</h1>
          <p className="text-slate-500 mt-1">{user?.email} · Clinic Control Center</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild className="rounded-xl">
            <Link to="/admin/users">Manage Users</Link>
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Registered Users" value={stats?.totalUsers} accent="bg-indigo-500" />
        <StatCard icon={Shield} label="Clinic Doctors" value={stats?.doctors} accent="bg-blue-500" />
        <StatCard icon={Activity} label="Clinic Nurses" value={stats?.nurses} accent="bg-rose-500" />
        <StatCard icon={Calendar} label="Total Bookings" value={stats?.appointments} accent="bg-amber-500" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Appointments Trend Chart */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2">
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-6">Appointments Traffic (Last 7 Days)</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorAdminAppts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="appointments" stroke="#f59e0b" fillOpacity={1} fill="url(#colorAdminAppts)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* User Roles Distribution */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-6">User Roles</h3>
          <div className="h-[250px] w-full">
            {statsLoading ? (
              <div className="w-full h-full flex items-center justify-center text-slate-400">Loading chart...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roleDistributionData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "#f8fafc" }} />
                  <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* System Health */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm">
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-6">System Health</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3.5 border border-slate-100 dark:border-slate-850 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/20 text-indigo-600 flex items-center justify-center">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Database Service</p>
                  <p className="text-xs text-slate-400">PostgreSQL on Supabase</p>
                </div>
              </div>
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" title="Online" />
            </div>

            <div className="flex items-center justify-between p-3.5 border border-slate-100 dark:border-slate-850 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/20 text-blue-600 flex items-center justify-center">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Authentication Service</p>
                  <p className="text-xs text-slate-400">GoTrue Auth Provider</p>
                </div>
              </div>
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" title="Online" />
            </div>

            <div className="flex items-center justify-between p-3.5 border border-slate-100 dark:border-slate-850 rounded-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/20 text-rose-600 flex items-center justify-center">
                  <FolderHeart className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">Storage Buckets</p>
                  <p className="text-xs text-slate-400">Profile Avatars & Attachments</p>
                </div>
              </div>
              <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500" title="Online" />
            </div>
          </div>
        </div>

        {/* Audit Log Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2">
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-6">Recent System Activities (Audit Logs)</h3>
          {logsLoading ? (
            <div className="py-12 text-center text-slate-400 animate-pulse">Loading audit logs...</div>
          ) : auditLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-bold text-slate-400">
                    <th className="pb-3">Timestamp</th>
                    <th className="pb-3">User</th>
                    <th className="pb-3">Action</th>
                    <th className="pb-3">Table</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50 text-sm">
                  {auditLogs.map((log: any) => (
                    <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/30 transition-colors">
                      <td className="py-3 text-xs text-slate-400 whitespace-nowrap">
                        {format(new Date(log.created_at), "MMM d, h:mm a")}
                      </td>
                      <td className="py-3">
                        <div className="max-w-[150px] truncate">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {log.profile?.full_name || "System"}
                          </p>
                          <p className="text-xs text-slate-400 truncate">
                            {log.profile?.email || "internal@system"}
                          </p>
                        </div>
                      </td>
                      <td className="py-3">
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${getActionBadgeColor(log.action)}`}>
                          {log.action.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 text-xs text-slate-400 font-mono">
                        {log.table_name || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400">
              <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-25" />
              <p>No audit logs available.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
