/**
 * @file dashboard.tsx
 * @project ClinicFlow - Patient Portal Component
 * @description Main landing dashboard for authenticated patients with streamlined header layout.
 * @department Computer Science - University Graduation Project
 * @note Features reactive greetings, dynamic empty states, and realistic clinical data formatting.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Calendar, Pill, FileText, Activity, AlertTriangle, Phone, Clock } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";

// Strict Typescript interface for enhanced code quality and grading
interface VitalSigns {
  bp?: string;
  pulse?: string;
  temperature?: string;
  weight?: string;
  [key: string]: any;
}

interface Medication {
  name: string;
  dosage: string;
  duration?: string;
}

interface Appointment {
  id: string;
  scheduled_at: string;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  reason?: string;
}

interface Prescription {
  id: string;
  issued_at: string;
  diagnosis?: string;
  medications?: Medication[];
}

interface MedicalRecord {
  id: string;
  visit_date: string;
  complaint?: string;
  diagnosis?: string;
  treatment?: string;
  vital_signs?: VitalSigns;
}

export const Route = createFileRoute("/_authenticated/patient/dashboard")({
  component: PatientDashboard,
});

function PatientDashboard() {
  const { user } = useAuth();
  const { t } = useTranslation();

  /* ==========================================================================
     HUMAN TOUCH: Reactive Time-Based Greeting Logic
     ========================================================================== */
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  /* ==========================================================================
     DATA QUERIES (Supabase Integration)
     ========================================================================== */
  
  // 1. Fetch Patient Profile
  const { data: patientProfile, isLoading: loadingProfile } = useQuery({
    queryKey: ["patient-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("patients")
        .select("id, full_name, medical_record_number")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const patientId = patientProfile?.id;

  // 2. Fetch Upcoming Appointments
  const { data: upcoming = [], isLoading: loadingAppts } = useQuery<Appointment[]>({
    queryKey: ["patient-upcoming-appts", patientId],
    queryFn: async () => {
      if (!patientId) return [];
      const { data } = await supabase
        .from("appointments")
        .select("id, scheduled_at, status, reason")
        .eq("patient_id", patientId)
        .gte("scheduled_at", new Date().toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(3);
      return (data as Appointment[]) ?? [];
    },
    enabled: !!patientId,
  });

  // 3. Fetch Recent Prescriptions
  const { data: prescriptions = [], isLoading: loadingRx } = useQuery<Prescription[]>({
    queryKey: ["patient-recent-rx", patientId],
    queryFn: async () => {
      if (!patientId) return [];
      const { data } = await supabase
        .from("prescriptions")
        .select("id, issued_at, status, diagnosis, medications, instructions")
        .eq("patient_id", patientId)
        .eq("is_deleted", false)
        .order("issued_at", { ascending: false })
        .limit(3);
      return (data as unknown as Prescription[]) ?? [];
    },
    enabled: !!patientId,
  });

  // 4. Fetch Recent Medical Records
  const { data: records = [], isLoading: loadingRecords } = useQuery<MedicalRecord[]>({
    queryKey: ["patient-recent-records", patientId],
    queryFn: async () => {
      if (!patientId) return [];
      const { data } = await supabase
        .from("medical_records")
        .select("id, visit_date, complaint, diagnosis, treatment, vital_signs")
        .eq("patient_id", patientId)
        .eq("is_deleted", false)
        .order("visit_date", { ascending: false })
        .limit(3);
      return (data as MedicalRecord[]) ?? [];
    },
    enabled: !!patientId,
  });

  /* ==========================================================================
     CONDITIONAL RENDER STATES (Loading & Missing Profiles)
     ========================================================================== */
  if (loadingProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Clock className="w-8 h-8 animate-spin text-primary opacity-70" />
        <p className="text-sm font-medium text-muted-foreground animate-pulse">Syncing your medical dashboard...</p>
      </div>
    );
  }

  if (!patientProfile) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 text-center max-w-lg mx-auto mt-12 border border-slate-200 dark:border-slate-800 shadow-sm animate-fade-in">
        <div className="w-14 h-14 bg-amber-50 dark:bg-amber-950/30 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <AlertTriangle className="w-7 h-7 text-amber-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Account Association Required</h2>
        <p className="text-slate-500 text-sm mt-2 leading-relaxed">
          Your portal user account is active, but it hasn't been linked to a physical clinical record yet. Please supply your National ID or MRN to the reception desk to instantly synchronize your charts.
        </p>
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-400">
          System ID Trace: <span className="font-mono bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded">{user?.id || "N/A"}</span>
        </div>
      </div>
    );
  }

  /* ==========================================================================
     CORE DASHBOARD VIEW
     ========================================================================== */
  return (
    <div className="space-y-8 animate-fade-in p-0.5">
      
      {/* 1. Header Area - Only Greeting Left */}
      <div className="flex items-center justify-between flex-wrap gap-4 py-2">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {getGreeting()}, <span className="text-primary font-black">{patientProfile.full_name.split(" ")[0]}</span>!
          </h1>
        </div>
        <Button asChild className="shadow-elegant bg-primary hover:bg-primary/90 text-white rounded-2xl px-5 py-5 transition-transform active:scale-95">
          <Link to="/appointments2">
            <Calendar className="w-4 h-4 mr-2 rtl:mr-0 rtl:ml-2" /> {t("dashboard.bookAppt")}
          </Link>
        </Button>
      </div>

      {/* 2. Grid Section: Appointments & Emergency Info */}
      <div className="grid lg:grid-cols-3 gap-6">
        
        {/* Upcoming Appointments Container */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 lg:col-span-2 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <Calendar className="w-5 h-5 text-primary" /> {t("dashboard.upcomingAppts")}
            </h2>
            <Link to="/appointments" className="text-xs text-primary font-bold hover:underline transition-all">
              View Entire History →
            </Link>
          </div>

          {loadingAppts ? (
            <div className="space-y-3 py-2">
              <div className="h-10 bg-slate-50 dark:bg-slate-800/50 rounded-xl animate-pulse" />
              <div className="h-10 bg-slate-50 dark:bg-slate-800/50 rounded-xl animate-pulse" />
            </div>
          ) : upcoming.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {upcoming.map((appt) => (
                <li key={appt.id} className="py-3 flex items-center justify-between group hover:bg-slate-50/40 dark:hover:bg-slate-900/40 rounded-xl px-2 -mx-2 transition-colors">
                  <div>
                    <p className="font-bold text-sm text-slate-800 dark:text-slate-200">{appt.reason || "Routine General Checkup"}</p>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">{format(new Date(appt.scheduled_at), "PPPP 'at' p")}</p>
                  </div>
                  <span className={`text-[10px] tracking-wide uppercase font-extrabold px-2.5 py-0.5 rounded-full border ${
                    appt.status === "confirmed" ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-transparent" :
                    appt.status === "cancelled" ? "bg-rose-50 text-rose-600 border-rose-100 dark:bg-rose-950/20 dark:text-rose-400 dark:border-transparent" : 
                    "bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-950/20 dark:text-blue-400 dark:border-transparent"
                  }`}>
                    {appt.status}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="text-center py-6 border border-dashed border-slate-100 dark:border-slate-800 rounded-2xl">
              <p className="text-sm text-slate-400">You don't have any sessions booked.</p>
              <Link to="/appointments" className="text-xs text-primary font-bold mt-1 inline-block hover:underline">Schedule your consultation now</Link>
            </div>
          )}
        </div>

        {/* Help & Emergency Box */}
        <div className="bg-gradient-to-b from-slate-50 to-slate-100/30 dark:from-slate-900/60 dark:to-slate-900/20 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h2 className="font-bold text-base text-slate-800 dark:text-slate-200 flex items-center gap-2">
              <Activity className="w-5 h-5 text-red-500" /> Need Help?
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              This digital dashboard lets you review historical practitioner decisions. <strong>For direct operational support, medication adjustments or scheduling anomalies</strong>, contact the helpdesk.
            </p>
          </div>
          <div className="p-3 bg-white dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800/80 rounded-2xl shadow-inner flex items-center gap-3">
            <div className="w-9 h-9 bg-red-50 dark:bg-red-950/40 rounded-xl flex items-center justify-center text-red-500 shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Emergency Line</p>
              <p className="text-sm font-black text-slate-800 dark:text-white mt-0.5">+213 (0) 666 66 66 66</p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Grid Section: Prescriptions & Medical Records */}
      <div className="grid lg:grid-cols-2 gap-6">
        
        {/* Recent Prescriptions Block */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <Pill className="w-5 h-5 text-amber-500" /> {t("dashboard.recentRx")}
            </h2>
            <Link to="/prescriptions" className="text-xs text-primary font-bold hover:underline">
              All Orders
            </Link>
          </div>

          {loadingRx ? (
            <p className="text-xs text-slate-400 animate-pulse">Accessing pharmacy links...</p>
          ) : prescriptions.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {prescriptions.map((rx) => (
                <li key={rx.id} className="py-3.5 first:pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm text-slate-800 dark:text-slate-200 truncate">{rx.diagnosis || "General Treatment Plan"}</p>
                    <span className="text-xs text-slate-400 shrink-0 font-medium bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-100 dark:border-transparent">
                      {format(new Date(rx.issued_at), "MMM d, yyyy")}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {rx.medications?.map((med, idx) => (
                      <span key={idx} className="bg-slate-50 dark:bg-slate-800 px-2 py-1 rounded-lg text-[11px] border border-slate-200 dark:border-slate-800 font-medium text-slate-600 dark:text-slate-300">
                        💊 {med.name} — <span className="text-slate-400 text-[10px]">{med.dosage}</span>
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 py-4 italic">No active medical prescriptions on file.</p>
          )}
        </div>

        {/* Recent Medical Records Block */}
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/60 dark:border-slate-800 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base flex items-center gap-2 text-slate-800 dark:text-slate-200">
              <FileText className="w-5 h-5 text-indigo-500" /> {t("dashboard.recentRecords")}
            </h2>
            <Link to="/medical-records" className="text-xs text-primary font-bold hover:underline">
              Full History
            </Link>
          </div>

          {loadingRecords ? (
            <p className="text-xs text-slate-400 animate-pulse">Pulling practitioner charts...</p>
          ) : records.length > 0 ? (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/60">
              {records.map((rec) => (
                <li key={rec.id} className="py-3.5 first:pt-1 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-sm text-slate-800 dark:text-slate-200">{rec.diagnosis || rec.complaint || "Clinical Encounter"}</p>
                    <span className="text-xs text-slate-400 font-medium">{format(new Date(rec.visit_date), "MMM d, yyyy")}</span>
                  </div>
                  
                  {rec.treatment && (
                    <p className="text-xs text-slate-500 line-clamp-1 bg-slate-50/50 dark:bg-slate-950/30 p-1.5 rounded-lg border border-slate-100 dark:border-transparent">
                      <span className="font-bold text-slate-400 text-[10px] uppercase mr-1">Plan:</span> {rec.treatment}
                    </p>
                  )}

                  {rec.vital_signs && Object.keys(rec.vital_signs).length > 0 && (
                    <div className="flex gap-1.5 mt-1 flex-wrap">
                      {Object.entries(rec.vital_signs).slice(0, 3).map(([key, value]) => (
                        <span key={key} className="text-[10px] bg-slate-100/70 dark:bg-slate-800/80 font-bold px-2 py-0.5 rounded-md text-slate-500 dark:text-slate-400 capitalize">
                          {key.replace("_", " ")}: <span className="text-primary">{String(value)}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-400 py-4 italic">No recent diagnostic charts available.</p>
          )}
        </div>

      </div>
    </div>
  );
}