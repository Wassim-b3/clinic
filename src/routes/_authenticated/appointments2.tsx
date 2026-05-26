/**
 * @file appointments.tsx
 * @project ClinicFlow - Appointment Management & Scheduling
 * @description Advanced calendar & table view for handling clinical bookings.
 * @department Computer Science - Human-Centered UX Revision
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Calendar as CalendarIcon, XCircle, Clock, Search, Table, Grid, User, Info, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { AppointmentTable, type Appointment } from "@/components/AppointmentTable";
import { AppointmentCalendar } from "@/components/AppointmentCalendar";

export const Route = createFileRoute("/_authenticated/appointments2")({ component: Appointments });

function Appointments() {
  const { role, user } = useAuth();
  const qc = useQueryClient();
  const [viewMode, setViewMode] = useState<"calendar" | "table">("calendar");
  const [open, setOpen] = useState(false);
  const [cancelModal, setCancelModal] = useState<string | null>(null);
  const [rescheduleModal, setRescheduleModal] = useState<any | null>(null);

  // Patient search state for the booking modal
  const [patientSearch, setPatientSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  // Filters state
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("");

  /* ==========================================================================
     1. DATA FETCHING & QUERY SYNC
     ========================================================================== */
  const { data: patients = [] } = useQuery({
    queryKey: ["patients-list-appt", patientSearch],
    queryFn: async () => {
      let q = supabase.from("patients").select("id, full_name, medical_record_number, user_id").order("full_name");
      if (patientSearch) {
        q = q.or(`full_name.ilike.%${patientSearch}%,medical_record_number.ilike.%${patientSearch}%`);
      }
      const { data } = await q.limit(20);
      return data ?? [];
    },
  });

  const { data: rawAppts = [] } = useQuery({
    queryKey: ["appointments"],
    queryFn: async () => {
      let q = supabase
        .from("appointments")
        .select("*, patients(id, full_name, medical_record_number, user_id)")
        .order("scheduled_at", { ascending: false });

      if (role === 'patient' && user) {
        q = q.eq("patients.user_id", user.id);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  // Map to unified Appointment format
  const appts: Appointment[] = rawAppts.map((a: any) => ({
    id: a.id,
    scheduled_at: a.scheduled_at,
    reason: a.reason || "",
    status: a.status,
    duration_minutes: a.duration_minutes,
    patient_id: a.patient_id,
    patient: a.patients ? {
      id: a.patients.id,
      full_name: a.patients.full_name
    } : undefined
  }));

  // Apply filters locally for dynamic UX
  const filteredAppts = appts.filter((a) => {
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (dateFilter && !a.scheduled_at.startsWith(dateFilter)) return false;
    return true;
  });

  /* ==========================================================================
     HUMAN UX TOUCH: Auto-select the patient's own profile silently
     ========================================================================== */
  const patientChoices = role === "patient"
    ? patients.filter((p: any) => p.user_id === user?.id)
    : patients;

  // Real-time automatic link if it's a single patient logging in
  const currentPatientSelf = role === "patient" ? patientChoices[0] : null;

  /* ==========================================================================
     2. MUTATIONS (Create, Cancel, Reschedule)
     ========================================================================== */
  const create = useMutation({
    mutationFn: async (form: any) => {
      const { error, data } = await supabase.from("appointments").insert(form).select().single();
      if (error) throw error;

      const p = patients.find((pat: any) => pat.id === form.patient_id);
      if (p) {
        await createNotification({
          userId: p.user_id || p.id,
          type: 'appointment',
          title: 'Appointment Booked',
          body: `Your appointment is confirmed for ${format(new Date(form.scheduled_at), "MMM d, yyyy h:mm a")}.`,
        });
      }
      await logAudit({ action: 'APPOINTMENT_CREATE', tableName: 'appointments', recordId: data?.id });
    },
    onSuccess: () => {
      toast.success("Appointment booked successfully");
      qc.invalidateQueries({ queryKey: ["appointments"] });
      setOpen(false);
      setSelectedPatient(null);
      setPatientSearch("");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const cancelAppt = useMutation({
    mutationFn: async ({ id, reason, patientId }: { id: string; reason: string; patientId: string }) => {
      const { error } = await supabase.from("appointments").update({
        status: "cancelled",
        cancelled_at: new Date().toISOString(),
        cancelled_reason: reason
      }).eq("id", id);
      if (error) throw error;

      await createNotification({
        userId: patientId,
        type: 'appointment',
        title: 'Appointment Cancelled',
        body: `Your appointment has been cancelled. Reason: ${reason}`,
      });
      await logAudit({ action: 'APPOINTMENT_CANCEL', tableName: 'appointments', recordId: id });
    },
    onSuccess: () => {
      toast.success("Appointment cancelled successfully");
      qc.invalidateQueries({ queryKey: ["appointments"] });
      setCancelModal(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const rescheduleAppt = useMutation({
    mutationFn: async ({ id, newDate }: { id: string; newDate: string }) => {
      const { error } = await supabase.from("appointments").update({
        scheduled_at: newDate,
        status: "scheduled"
      }).eq("id", id);
      if (error) throw error;
      await logAudit({ action: 'APPOINTMENT_RESCHEDULE', tableName: 'appointments', recordId: id });
    },
    onSuccess: () => {
      toast.success("Appointment rescheduled successfully");
      qc.invalidateQueries({ queryKey: ["appointments"] });
      setRescheduleModal(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const handleStatusUpdate = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "completed" | "cancelled" | "no-show" }) => {
      const updates: any = { status };
      if (status === "completed") updates.completed_at = new Date().toISOString();
      const { error } = await supabase.from("appointments").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Status updated");
      qc.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (e: any) => toast.error(e.message)
  });

  /* ==========================================================================
     3. FORM SUBMISSION HANDLERS
     ========================================================================== */
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const obj: any = Object.fromEntries(fd.entries());

    // If patient is scheduling, assign their auto-detected id cleanly
    if (role === "patient" && currentPatientSelf) {
      obj.patient_id = currentPatientSelf.id;
    } else if (selectedPatient && role !== "patient") {
      obj.patient_id = selectedPatient.id;
    }

    if (!obj.patient_id) {
      return toast.error("Please explicitly bind a patient profile to this record.");
    }

    obj.scheduled_at = new Date(obj.scheduled_at).toISOString();
    obj.duration_minutes = Number(obj.duration_minutes || 30);
    create.mutate(obj);
  };

  const handleCancelSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const reason = fd.get('reason') as string;
    const matched = rawAppts.find((a: any) => a.id === cancelModal);
    const patientId = matched?.patients?.user_id || matched?.patient_id || "";
    cancelAppt.mutate({ id: cancelModal!, reason, patientId });
  };

  const handleRescheduleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const newDate = new Date(fd.get('scheduled_at') as string).toISOString();
    rescheduleAppt.mutate({ id: rescheduleModal.id, newDate });
  };

  return (
    <div className="space-y-8 animate-fade-in p-1">
      
      {/* Dynamic Header Row */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Appointments</h1>
          <p className="text-slate-500 text-sm mt-1">
            {role === "patient" ? "Track your upcoming clinical schedules and checkups" : "Manage clinic bookings, time slots and check statuses"}
          </p>
        </div>
        
        {/* Core Booking Trigger Dialog Modal */}
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setSelectedPatient(null); setPatientSearch(""); } }}>
          <DialogTrigger asChild>
            <Button className="shadow-elegant bg-primary text-white rounded-2xl hover:bg-primary/95 transition-all">
              <Plus className="w-4 h-4 mr-2" /> Book appointment
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-slate-950 dark:text-white">New appointment</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={submit} className="space-y-4 pt-3">
              
              {/* ==========================================================================
                  HUMAN INTELLIGENCE CONDITION: Completely streamlined view for Patients
                  ========================================================================== */}
              {role === "patient" ? (
                /* Hidden technical fallback to seamlessly satisfy Supabase Schema definitions safely */
                <div>
                  <input type="hidden" name="patient_id" value={currentPatientSelf?.id || ""} />
                  <div className="flex items-center gap-3 p-4 bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800/80 rounded-2xl">
                    <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      <User className="w-5 h-5" />
                    </div>
                    <div className="truncate">
                      <p className="text-xs text-slate-400 font-medium">Booking Account Profile</p>
                      <p className="font-bold text-slate-900 dark:text-white text-sm truncate">
                        {currentPatientSelf ? currentPatientSelf.full_name : "Detecting file profile..."}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Admin/Doctor advanced interactive search engine grid */
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Patient Selection *</Label>
                  {selectedPatient ? (
                    <div className="flex items-center justify-between p-3.5 border border-slate-200 dark:border-slate-800 rounded-2xl bg-primary/5">
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">{selectedPatient.full_name}</p>
                        <p className="text-xs text-slate-400 font-mono mt-0.5">{selectedPatient.medical_record_number}</p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" className="rounded-xl hover:bg-slate-100" onClick={() => { setSelectedPatient(null); setPatientSearch(""); }}>
                        Change File
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          className="pl-9 rounded-xl border-slate-200"
                          placeholder="Search clinic registry by name or MRN…"
                          value={patientSearch}
                          onChange={(e) => setPatientSearch(e.target.value)}
                        />
                      </div>
                      {patientSearch && patientChoices.length > 0 && (
                        <div className="border border-slate-100 dark:border-slate-800 rounded-2xl max-h-40 overflow-y-auto divide-y bg-card shadow-lg animate-in fade-in-50 duration-100">
                          {patientChoices.map((p: any) => (
                            <button
                              key={p.id}
                              type="button"
                              className="w-full text-left px-4 py-3 hover:bg-slate-50/80 dark:hover:bg-slate-900 transition flex items-center justify-between"
                              onClick={() => { setSelectedPatient(p); setPatientSearch(""); }}
                            >
                              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{p.full_name}</span>
                              <span className="text-xs font-mono text-slate-400 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded">{p.medical_record_number}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* General inputs shared fields */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-400 uppercase">Date & time *</Label>
                  <Input name="scheduled_at" type="datetime-local" required className="rounded-xl" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-slate-400 uppercase">Duration (min)</Label>
                  <Input name="duration_minutes" type="number" defaultValue={30} min={5} max={240} className="rounded-xl" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-400 uppercase">Reason for session</Label>
                <Input name="reason" placeholder="Consultation, follow-up control…" className="rounded-xl" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-400 uppercase">Supplementary Notes</Label>
                <Textarea name="notes" rows={2} placeholder="Any specific historical parameters or symptoms to announce..." className="rounded-xl resize-none" />
              </div>
              
              <DialogFooter className="pt-3">
                <Button type="submit" disabled={create.isPending} className="w-full rounded-xl py-5">
                  {create.isPending ? (
                    <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Transmitting...</span>
                  ) : "Confirm Appointment"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Cancel Confirmation Modal */}
      <Dialog open={!!cancelModal} onOpenChange={(v) => !v && setCancelModal(null)}>
        <DialogContent className="rounded-3xl max-w-sm p-6">
          <DialogHeader><DialogTitle className="font-bold text-lg text-slate-900">Cancel Appointment</DialogTitle></DialogHeader>
          <form onSubmit={handleCancelSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-400 uppercase">Reason for cancellation</Label>
              <Textarea name="reason" required placeholder="Provide clinical or personal cancellation justification..." className="rounded-xl resize-none" />
            </div>
            <DialogFooter className="flex gap-2">
              <Button type="button" variant="outline" className="rounded-xl w-full" onClick={() => setCancelModal(null)}>Abort</Button>
              <Button type="submit" variant="destructive" className="rounded-xl w-full" disabled={cancelAppt.isPending}>Confirm Cancel</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reschedule Matrix Modal */}
      <Dialog open={!!rescheduleModal} onOpenChange={(v) => !v && setRescheduleModal(null)}>
        <DialogContent className="rounded-3xl max-w-sm p-6">
          <DialogHeader><DialogTitle className="font-bold text-lg">Reschedule Appointment</DialogTitle></DialogHeader>
          <form onSubmit={handleRescheduleSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-400 uppercase">New Target Date & Time</Label>
              <Input name="scheduled_at" type="datetime-local" required className="rounded-xl" />
            </div>
            <DialogFooter className="flex gap-2">
              <Button type="button" variant="outline" className="rounded-xl w-full" onClick={() => setRescheduleModal(null)}>Back</Button>
              <Button type="submit" className="rounded-xl w-full" disabled={rescheduleAppt.isPending}>Update Calendar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Global Parameter Control Filter Panel */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col">
            <Label className="text-[10px] uppercase text-slate-400 font-extrabold tracking-wider mb-1">State Status</Label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3 text-xs font-medium focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="all">All Records</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no-show">No-Show</option>
            </select>
          </div>
          <div className="flex flex-col">
            <Label className="text-[10px] uppercase text-slate-400 font-extrabold tracking-wider mb-1">Target Date</Label>
            <Input
              type="date"
              className="h-9 text-xs rounded-xl border-slate-200 font-medium"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
            />
          </div>
        </div>

        {/* Layout Engine Toggler View Swapper */}
        <div className="flex bg-slate-100 dark:bg-slate-800/80 rounded-xl p-1">
          <button
            onClick={() => setViewMode("calendar")}
            className={`p-1.5 rounded-lg transition-all ${viewMode === "calendar" ? "bg-white dark:bg-slate-700 text-primary shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
            title="Calendar Grid View"
          >
            <Grid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`p-1.5 rounded-lg transition-all ${viewMode === "table" ? "bg-white dark:bg-slate-700 text-primary shadow-sm" : "text-slate-400 hover:text-slate-600"}`}
            title="Tabular Row View"
          >
            <Table className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Render Active Filter View Output Component */}
      <div className="animate-in fade-in-50 duration-200">
        {viewMode === "calendar" ? (
          <AppointmentCalendar appointments={filteredAppts} role={role} />
        ) : (
          <AppointmentTable
            appointments={filteredAppts}
            role={role}
            onEdit={(appt) => setRescheduleModal(appt)}
            onCancel={(id) => setCancelModal(id)}
            onComplete={(id) => handleStatusUpdate.mutate({ id, status: "completed" })}
            onNoShow={(id) => handleStatusUpdate.mutate({ id, status: "no-show" })}
          />
        )}
      </div>
    </div>
  );
}