import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Calendar, Users, Pill, ArrowRight, Heart, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { format, subDays, startOfDay, endOfDay, eachDayOfInterval } from "date-fns";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useTranslation } from "react-i18next";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/doctor/dashboard")({
  component: DoctorDashboard,
});

function StatCard({ icon: Icon, label, value, bgAccent, textAccent }: any) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 relative overflow-hidden group border border-slate-100 dark:border-slate-800/80 shadow-sm transition-all duration-200 hover:shadow-md">
      <div className={`absolute -top-4 -right-4 w-24 h-24 rounded-full -z-10 opacity-10 transition-transform group-hover:scale-125 ${bgAccent}`} />
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
          <p className="text-3xl font-black text-slate-900 dark:text-white">{value ?? "—"}</p>
        </div>
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${bgAccent} ${textAccent} shadow-sm`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function DoctorDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();

  /* ==========================================================================
     HUMAN TOUCH: Time-Based Adaptive Greeting Generator & Doctor Name Highlight
     ========================================================================== */
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  // Fetch counts for cards
  const { data: stats, isLoading: isStatsLoading } = useQuery({
    queryKey: ["doctor-stats"],
    queryFn: async () => {
      const start = startOfDay(new Date()).toISOString();
      const end = endOfDay(new Date()).toISOString();

      const [patients, todayAppts, totalAppts, prescriptions] = await Promise.all([
        supabase.from("patients").select("id", { count: "exact", head: true }),
        supabase.from("appointments").select("id", { count: "exact", head: true }).gte("scheduled_at", start).lte("scheduled_at", end),
        supabase.from("appointments").select("id", { count: "exact", head: true }),
        supabase.from("prescriptions").select("id", { count: "exact", head: true }),
      ]);

      return {
        patients: patients.count ?? 0,
        todayAppts: todayAppts.count ?? 0,
        totalAppts: totalAppts.count ?? 0,
        rx: prescriptions.count ?? 0,
      };
    },
  });

  // Next 5 upcoming appointments
  const { data: upcomingAppts = [], isLoading: isUpcomingLoading } = useQuery({
    queryKey: ["doctor-upcoming"],
    queryFn: async () => {
      const { data } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, reason, patient_id, patients(full_name, medical_record_number)")
        .gte("scheduled_at", new Date().toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(5);
      return data ?? [];
    },
  });

  // Today's complete list schedule
  const { data: todayApptsList = [], isLoading: isTodayLoading } = useQuery({
    queryKey: ["doctor-today-list"],
    queryFn: async () => {
      const start = startOfDay(new Date()).toISOString();
      const end = endOfDay(new Date()).toISOString();
      const { data } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, reason, patient_id, patients(full_name, medical_record_number)")
        .gte("scheduled_at", start)
        .lte("scheduled_at", end)
        .order("scheduled_at", { ascending: true });
      return data ?? [];
    },
  });

  // Weekly analytics data
  const { data: chartData = [] } = useQuery({
    queryKey: ["doctor-analytics-chart"],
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

  // Helper helper to dynamic render semantic status badges
  const getStatusBadge = (status: string) => {
    const cleanStatus = status?.toLowerCase();
    if (cleanStatus === "confirmed" || cleanStatus === "completed") {
      return <span className="text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> {status}</span>;
    }
    if (cleanStatus === "pending") {
      return <span className="text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400 border border-amber-100/50 dark:border-amber-900/30 flex items-center gap-1"><Clock className="w-3 h-3" /> {status}</span>;
    }
    return <span className="text-[10px] uppercase font-extrabold px-2.5 py-1 rounded-xl bg-slate-50 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-100 dark:border-slate-700/50">{status}</span>;
  };

  return (
    <div className="space-y-8 animate-fade-in p-1">
      {/* Upper Navigation Welcoming - Styled identical to Nurse Dashboard */}
      <div className="flex items-center justify-between flex-wrap gap-4 py-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white capitalize">
            {getGreeting()}, <span className="text-primary font-black">Dr </span> 👋
          </h1>
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Cairo Cardiology Unit</span>
            <span>•</span>
            <span>Practitioner Session Active</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* Action buttons if needed can be placed here */}
        </div>
      </div>

      {/* Statistics Row Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {isStatsLoading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-24 bg-slate-100 dark:bg-slate-800/50 rounded-3xl animate-pulse" />
          ))
        ) : (
          <>
            <StatCard icon={Users} label={t("dashboard.patients")} value={stats?.patients} bgAccent="bg-blue-500/10" textAccent="text-blue-600 dark:text-blue-400" />
            <StatCard icon={Clock} label={t("dashboard.todayAppts")} value={stats?.todayAppts} bgAccent="bg-emerald-500/10" textAccent="text-emerald-600 dark:text-emerald-400" />
            <StatCard icon={Calendar} label={t("dashboard.totalAppts")} value={stats?.totalAppts} bgAccent="bg-indigo-500/10" textAccent="text-indigo-600 dark:text-indigo-400" />
            <StatCard icon={Pill} label={t("dashboard.prescriptions")} value={stats?.rx} bgAccent="bg-amber-500/10" textAccent="text-amber-600 dark:text-amber-400" />
          </>
        )}
      </div>

      {/* Main Grid: Live Feed & Operational Center */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Next Patients Queue List */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-primary animate-pulse" />
                {t("dashboard.upcomingAppts")}
              </h2>
              <Link to="/appointments" className="text-xs text-primary font-bold hover:underline flex items-center gap-1">
                View calendar <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </Link>
            </div>
            
            {isUpcomingLoading && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="h-32 bg-slate-50 dark:bg-slate-900 animate-pulse rounded-2xl" />
                <div className="h-32 bg-slate-50 dark:bg-slate-900 animate-pulse rounded-2xl" />
              </div>
            )}

            {!isUpcomingLoading && upcomingAppts.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {upcomingAppts.map((appt: any) => (
                  <div
                    key={appt.id}
                    onClick={() => navigate({ to: "/patients/$id", params: { id: appt.patient_id } })}
                    className="p-5 bg-slate-50/60 hover:bg-slate-100/60 dark:bg-slate-950 dark:hover:bg-slate-900/40 rounded-2xl border border-slate-100/80 dark:border-slate-800/80 cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-base truncate">
                        {appt.patients?.full_name ?? "Patient Profile"}
                      </h3>
                      <p className="text-[11px] font-bold text-slate-400 mt-0.5">
                        MRN: <span className="font-mono text-slate-600 dark:text-slate-300">{appt.patients?.medical_record_number || "—"}</span>
                      </p>
                      <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mt-2 line-clamp-2">
                        Reason: {appt.reason || "General Consultation Request"}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-2.5">
                      <span className="text-xs font-bold text-primary flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-primary/70" /> {format(new Date(appt.scheduled_at), "hh:mm a")}
                      </span>
                      {getStatusBadge(appt.status)}
                    </div>
                  </div>
                ))}
              </div>
            ) : !isUpcomingLoading && (
              <div className="py-16 text-center text-slate-400 border border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
                <Calendar className="w-10 h-10 mx-auto mb-3 opacity-25 text-slate-400" />
                <p className="text-sm font-medium">No upcoming appointments found</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Access Actions Sidebar Panel */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-4">
              {t("dashboard.quickActions")}
            </h3>
            <div className="space-y-3">
              <Link
                to="/appointments"
                className="flex items-center gap-3.5 p-4 rounded-2xl hover:bg-primary/5 transition border border-slate-100 dark:border-slate-800/80 hover:border-primary/20"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t("dashboard.bookAppt")}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Reserve a clinical time slot</p>
                </div>
              </Link>
              <Link
                to="/patients"
                className="flex items-center gap-3.5 p-4 rounded-2xl hover:bg-emerald-500/5 transition border border-slate-100 dark:border-slate-800/80 hover:border-emerald-500/20"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t("dashboard.managePatients")}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Browse master client indexes</p>
                </div>
              </Link>
              <Link
                to="/prescriptions"
                className="flex items-center gap-3.5 p-4 rounded-2xl hover:bg-amber-500/5 transition border border-slate-100 dark:border-slate-800/80 hover:border-amber-500/20"
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 shrink-0">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t("dashboard.issuePrescription")}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Draft new pharmacological order</p>
                </div>
              </Link>
            </div>
          </div>
          <div className="border-t border-slate-100 dark:border-slate-800 pt-4 flex items-center gap-2 text-slate-400 text-xs font-semibold mt-4">
            <Heart className="w-4 h-4 text-rose-500 animate-pulse" />
            <span>Secure Clinical Active Session</span>
          </div>
        </div>
      </div>

      {/* Today's Schedule Timeline & Flow View */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Today's Timeline Log */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-1">
          <h2 className="font-extrabold text-base text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-500" /> {t("dashboard.todayAppts")}
          </h2>
          
          {isTodayLoading && <div className="space-y-3 py-4"><div className="h-10 bg-slate-50 rounded-xl animate-pulse" /></div>}

          {!isTodayLoading && todayApptsList.length > 0 ? (
            <ul className="relative border-l border-slate-100 dark:border-slate-800 ml-2 space-y-4 py-2">
              {todayApptsList.map((appt: any) => (
                <li
                  key={appt.id}
                  onClick={() => navigate({ to: "/patients/$id", params: { id: appt.patient_id } })}
                  className="relative pl-5 group cursor-pointer"
                >
                  <div className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-slate-200 group-hover:bg-primary border-2 border-white dark:border-slate-900 transition-colors" />
                  <div className="p-3 rounded-2xl border border-slate-50 dark:border-slate-800/40 bg-slate-50/40 hover:bg-slate-50 dark:bg-slate-950/20 dark:hover:bg-slate-950/60 transition-all">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-primary transition-colors">{appt.patients?.full_name}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-[160px]">
                          {appt.reason || "Consultation"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{format(new Date(appt.scheduled_at), "p")}</p>
                        <div className="mt-1 flex justify-end">{getStatusBadge(appt.status)}</div>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : !isTodayLoading && (
            <div className="py-12 text-center text-slate-400">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-25" />
              <p className="text-xs">No entries configured for today.</p>
            </div>
          )}
        </div>

        {/* Appointment Trends Chart Performance Section */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm lg:col-span-2">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-4">
            {t("dashboard.appointmentsTrend")}
          </h3>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8', fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94a3b8' }} allowDecimals={false} />
                <Tooltip cursor={{ fill: "rgba(241, 245, 249, 0.4)" }} contentStyle={{ borderRadius: '16px', border: '1px solid #e2e8f0' }} />
                <Bar dataKey="appointments" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
}