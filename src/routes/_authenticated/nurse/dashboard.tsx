/**
 * @file dashboard.tsx
 * @project ClinicFlow - Nurse Portal Component
 * @description Main dashboard interface tailored for oncology/cardiology nurses.
 * @note Dynamic greeting logic, contextual empty states, and visual status badging.
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Calendar, Users, ArrowRight, Heart, Clock, AlertCircle, Plus } from "lucide-react";
import { format, startOfDay, endOfDay } from "date-fns";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

// Strict type interfaces for professional grade quality
interface PatientInfo {
  full_name: string;
  medical_record_number: string;
}

interface Appointment {
  id: string;
  scheduled_at: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  reason: string | null;
  patient_id: string;
  patients: PatientInfo | null;
}

export const Route = createFileRoute("/_authenticated/nurse/dashboard")({
  component: NurseDashboard,
});

/* ==========================================================================
   HUMAN TOUCH: Reusable Stat Card Component with Micro-interactions
   ========================================================================== */
function StatCard({ icon: Icon, label, value, accent, description }: any) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 relative overflow-hidden group border border-slate-100 dark:border-slate-800 shadow-sm transition-all duration-300 hover:shadow-md">
      <div className={`absolute top-0 right-0 w-32 h-32 rounded-bl-full -z-10 opacity-5 transition-transform duration-500 group-hover:scale-125 ${accent}`} />
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">{label}</p>
          <p className="text-4xl font-black text-slate-900 dark:text-white">{value ?? "—"}</p>
          <p className="text-[11px] text-slate-400 font-medium">{description}</p>
        </div>
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-white ${accent} shadow-lg shadow-current/10 transition-transform duration-300 group-hover:scale-110`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </div>
  );
}

function NurseDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();
  const nav = useNavigate();

  /* ==========================================================================
     HUMAN TOUCH: Time-Based Adaptive Greeting Generator
     ========================================================================== */
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  const nurseName = user?.email ? user.email.split("@")[0].replace(".", " ") : "Nurse";

  /* ==========================================================================
     DATA QUERIES (Optimized Supabase Connections)
     ========================================================================== */
  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ["nurse-dashboard-stats"],
    queryFn: async () => {
      const todayStart = startOfDay(new Date()).toISOString();
      const todayEnd = endOfDay(new Date()).toISOString();

      const [patientsCount, todayApptsCount] = await Promise.all([
        supabase.from("patients").select("id", { count: "exact", head: true }),
        supabase.from("appointments").select("id", { count: "exact", head: true })
          .gte("scheduled_at", todayStart).lte("scheduled_at", todayEnd),
      ]);
      return {
        patients: patientsCount.count ?? 0,
        todayAppts: todayApptsCount.count ?? 0,
      };
    },
  });

  const { data: upcoming = [], isLoading: loadingUpcoming } = useQuery<Appointment[]>({
    queryKey: ["nurse-upcoming-appts"],
    queryFn: async () => {
      const { data } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, reason, patient_id, patients(full_name, medical_record_number)")
        .gte("scheduled_at", new Date().toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(3); // Adjusted to 3 for cleaner grid symmetry
      return (data as unknown as Appointment[]) ?? [];
    },
  });

  const { data: todayAppts = [], isLoading: loadingToday } = useQuery<Appointment[]>({
    queryKey: ["nurse-today-appts"],
    queryFn: async () => {
      const todayStart = startOfDay(new Date()).toISOString();
      const todayEnd = endOfDay(new Date()).toISOString();
      const { data } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, reason, patient_id, patients(full_name, medical_record_number)")
        .gte("scheduled_at", todayStart)
        .lte("scheduled_at", todayEnd)
        .order("scheduled_at", { ascending: true });
      return (data as unknown as Appointment[]) ?? [];
    },
  });

  /* ==========================================================================
     HUMAN TOUCH: Contextual Status Badge Stylizer
     ========================================================================== */
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "confirmed":
        return "bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400";
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400";
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400";
      default:
        return "bg-slate-50 text-slate-700 border-slate-100 dark:bg-slate-800 dark:text-slate-300";
    }
  };

  return (
    <div className="space-y-8 animate-fade-in p-0.5">
      
      {/* Header Profile Summary */}
      <div className="flex items-center justify-between flex-wrap gap-4 py-2">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white capitalize">
            {getGreeting()}, <span className="text-primary font-black">{nurseName}</span> 👋
          </h1>
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Cairo Cardiology Unit</span>
            <span>•</span>
            <span>Shift Active</span>
          </div>
        </div>
        <Button asChild className="shadow-elegant rounded-2xl px-5 bg-primary hover:bg-primary/90 transition-all active:scale-95">
          <Link to="/appointments">
            <Plus className="w-4 h-4 mr-2 rtl:mr-0 rtl:ml-2" /> {t("dashboard.bookAppt")}
          </Link>
        </Button>
      </div>

      {/* Main Grid: Upcoming Actions Left / Today's Checklist Right */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Left: Prominent Upcoming Overview */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-4">
            <div>
              <h2 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" /> Next Upwards Queue
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Immediate triage and check-ins needed</p>
            </div>
           <Link 
  to="/appointments2" 
  className="text-xs text-primary font-bold hover:underline flex items-center gap-1"
>
  Full Schedule <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
</Link>
          </div>

          {loadingUpcoming ? (
            <div className="grid gap-4 sm:grid-cols-3 py-6">
              {[1, 2, 3].map((n) => <div key={n} className="h-32 bg-slate-50 dark:bg-slate-800 rounded-2xl animate-pulse" />)}
            </div>
          ) : upcoming.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-3">
              {upcoming.map((appt) => (
                <div
                  key={appt.id}
                  onClick={() => nav({ to: `/patients/${appt.patient_id}` as any })}
                  className="p-4 bg-slate-50/60 hover:bg-white dark:bg-slate-950 dark:hover:bg-slate-900/60 rounded-2xl border border-slate-100 dark:border-slate-800/80 cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-sm flex flex-col justify-between group"
                >
                  <div className="space-y-1">
                    <h3 className="font-bold text-slate-900 dark:text-white text-sm group-hover:text-primary transition-colors truncate">
                      {appt.patients?.full_name ?? "Unknown Record"}
                    </h3>
                    <p className="text-[10px] font-mono text-slate-400">MRN: {appt.patients?.medical_record_number || "—"}</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-2 pt-1 border-t border-slate-200/40">
                      {appt.reason || "General Checkup"}
                    </p>
                  </div>
                  <div className="mt-4 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-bold text-primary bg-primary/5 px-2 py-0.5 rounded-md">
                      {format(new Date(appt.scheduled_at), "h:mm a")}
                    </span>
                    <span className={`text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full border ${getStatusStyle(appt.status)}`}>
                      {appt.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <AlertCircle className="w-10 h-10 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-400">Clear queue. No pending slots remaining.</p>
            </div>
          )}
        </div>

        {/* Right: Quick Action Hub */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">{t("dashboard.quickActions")}</h3>
              <p className="text-xs text-slate-400 mt-0.5">Primary clinical utility access points</p>
            </div>
            <div className="space-y-2.5">
              <Link to="/appointments" className="flex items-center gap-3 p-3 rounded-2xl hover:bg-primary/5 transition border border-slate-50 dark:border-slate-800/60 hover:border-primary/10">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0"><Calendar className="w-5 h-5" /></div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{t("dashboard.bookAppt")}</p>
                  <p className="text-[11px] text-slate-400">Allocate calendar slots</p>
                </div>
              </Link>
              <Link to="/patients2" className="flex items-center gap-3 p-3 rounded-2xl hover:bg-blue-500/5 transition border border-slate-50 dark:border-slate-800/60 hover:border-blue-500/10">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 shrink-0"><Users className="w-5 h-5" /></div>
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{t("dashboard.managePatients")}</p>
                  <p className="text-[11px] text-slate-400">Lookup health registries</p>
                </div>
              </Link>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/60 flex items-center gap-2 text-slate-400 text-xs font-semibold">
            <Heart className="w-4 h-4 text-rose-500 animate-pulse" />
            <span>Station Connection Secured</span>
          </div>
        </div>
      </div>

      {/* Secondary Grid: Detailed Today's List Left / Stats Right */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Today's Appointments List */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-sm space-y-4">
          <div>
            <h2 className="font-bold text-lg text-slate-900 dark:text-white">{t("dashboard.todayAppts")}</h2>
            <p className="text-xs text-slate-400 mt-0.5">Master roster for the current active date cycle</p>
          </div>
          
          {loadingToday ? (
            <div className="space-y-2 py-4">
              <div className="h-12 bg-slate-50 dark:bg-slate-800 rounded-xl animate-pulse" />
              <div className="h-12 bg-slate-50 dark:bg-slate-800 rounded-xl animate-pulse" />
            </div>
          ) : todayAppts.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/40 max-h-80 overflow-y-auto pr-1">
              {todayAppts.map((appt) => (
                <li
                  key={appt.id}
                  onClick={() => nav({ to: `/patients/${appt.patient_id}` as any })}
                  className="py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-50/80 dark:hover:bg-slate-950 px-3 -mx-3 rounded-xl transition-all group"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-800 dark:text-slate-200 group-hover:text-primary transition-colors truncate">
                      {appt.patients?.full_name}
                    </p>
                    <p className="text-xs text-slate-400 truncate mt-0.5">
                      <span className="font-medium text-slate-500">{appt.reason || "Consultation"}</span> • MRN: {appt.patients?.medical_record_number}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{format(new Date(appt.scheduled_at), "p")}</p>
                    <span className={`text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 mt-1 inline-block rounded-md border ${getStatusStyle(appt.status)}`}>
                      {appt.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="py-10 text-center text-slate-400 border border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
              <Calendar className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm font-medium">No consultations on logs for today.</p>
            </div>
          )}
        </div>

        {/* Aggregated Analytics Widgets */}
        <div className="grid sm:grid-cols-1 gap-4">
          <StatCard icon={Users} label={t("dashboard.patients")} value={stats?.patients} accent="bg-blue-500" description="Total clinical linked entries" />
          <StatCard icon={Calendar} label={t("dashboard.todayAppts")} value={stats?.todayAppts} accent="bg-emerald-500" description="Slots designated for today" />
        </div>

      </div>
    </div>
  );
}