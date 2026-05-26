import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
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
import { 
  Plus, FileText, Trash2, Edit2, Printer, Search, 
  Activity, Heart, Thermometer, Scale, Calendar, ClipboardList 
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";

export const Route = createFileRoute("/_authenticated/medical-records")({ 
  component: MedicalRecords 
});

interface VitalSigns {
  bp: string;
  pulse: string;
  temp: string;
  weight: string;
}

function MedicalRecords() {
  const { role, user } = useAuth();
  const queryClient = useQueryClient();

  // Search & Pagination states
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // New/Edit Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [vitals, setVitals] = useState<VitalSigns>({ bp: "", pulse: "", temp: "", weight: "" });

  // Fetch medical records
  const { data: records = [], isLoading } = useQuery({
    queryKey: ["records"],
    queryFn: async () => {
      let query = supabase
        .from("medical_records")
        .select("*, patients(id, full_name, medical_record_number, user_id)")
        .eq("is_deleted", false)
        .order("visit_date", { ascending: false });

      if (role === "patient" && user) {
        query = query.eq("patients.user_id", user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  // Fetch patients list for the dropdown selection
  const { data: patients = [] } = useQuery({
    queryKey: ["patients-list-rec"],
    queryFn: async () => (await supabase.from("patients").select("id, full_name").order("full_name")).data ?? [],
    enabled: role !== "patient",
  });

  // Create or Update mutation
  const saveRecordMutation = useMutation({
    mutationFn: async (formData: any) => {
      if (editingRecordId) {
        const { error } = await supabase.from("medical_records").update(formData).eq("id", editingRecordId);
        if (error) throw error;
        await logAudit({ action: "MEDICAL_RECORD_UPDATE", tableName: "medical_records", recordId: editingRecordId });
      } else {
        const { error, data } = await supabase.from("medical_records").insert(formData).select().single();
        if (error) throw error;
        await logAudit({ action: "MEDICAL_RECORD_CREATE", tableName: "medical_records", recordId: data?.id });
      }
    },
    onSuccess: () => {
      toast.success(editingRecordId ? "Medical record updated successfully" : "New medical record saved successfully");
      queryClient.invalidateQueries({ queryKey: ["records"] });
      setIsModalOpen(false);
      resetForm();
    },
    onError: (error: any) => toast.error(error.message || "An error occurred while saving"),
  });

  // Soft delete mutation
  const deleteRecordMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("medical_records").update({ is_deleted: true }).eq("id", id);
      if (error) throw error;
      await logAudit({ action: "MEDICAL_RECORD_DELETE", tableName: "medical_records", recordId: id });
    },
    onSuccess: () => {
      toast.success("Medical record archived successfully");
      queryClient.invalidateQueries({ queryKey: ["records"] });
    },
    onError: (error: any) => toast.error(error.message || "Failed to delete record"),
  });

  const resetForm = () => {
    setEditingRecordId(null);
    setVitals({ bp: "", pulse: "", temp: "", weight: "" });
  };

  const openEditModal = (record: any) => {
    setEditingRecordId(record.id);
    setVitals(record.vital_signs || { bp: "", pulse: "", temp: "", weight: "" });
    setIsModalOpen(true);
  };

  // Client side filtering logic
  const filteredRecords = records.filter((record: any) => {
    if (!searchQuery.trim()) return true;
    const name = record.patients?.full_name?.toLowerCase() || "";
    const mrn = record.patients?.medical_record_number?.toLowerCase() || "";
    const diagnosis = record.diagnosis?.toLowerCase() || "";
    const cleanQuery = searchQuery.toLowerCase();

    return name.includes(cleanQuery) || mrn.includes(cleanQuery) || diagnosis.includes(cleanQuery);
  });

  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage);
  const paginatedRecords = filteredRecords.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handlePrint = (record: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Medical-Record-${record.patients?.medical_record_number}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
            .header { text-align: center; border-bottom: 2px solid #1e3a8a; padding-bottom: 20px; margin-bottom: 25px; }
            .doctor-name { font-size: 24px; font-weight: 800; color: #1e3a8a; }
            .specialty { font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; margin-top: 4px; }
            .meta-grid { display: grid; grid-template-cols: 1fr 1fr; margin-top: 25px; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; font-size: 14px; }
            .text-right { text-align: right; }
            .content { margin-top: 30px; }
            .section { margin-bottom: 24px; page-break-inside: avoid; }
            .section h4 { color: #1e3a8a; font-size: 15px; margin: 0 0 8px 0; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }
            .section p { margin: 0; color: #334155; font-size: 14px; }
            .vitals-box { display: grid; grid-template-cols: repeat(4, 1fr); gap: 12px; bg: #f8fafc; background: #f8fafc; padding: 16px; border-radius: 12px; border: 1px solid #e2e8f0; }
            .vital-item { font-size: 13px; color: #475569; }
            .vital-item strong { color: #0f172a; display: block; font-size: 14px; margin-top: 2px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="doctor-name">Dr. Mohamed Ahmed</div>
            <div class="specialty">Internal Medicine & Cardiology</div>
            <div style="font-size: 12px; color: #64748b; margin-top: 6px;">Cairo Clinic &middot; dr.mohamed@clinicflow.com</div>
          </div>
          <div class="meta-grid">
            <div>
              <strong>Patient Information:</strong><br>
              Name: ${record.patients?.full_name}<br>
              MRN: ${record.patients?.medical_record_number}
            </div>
            <div class="text-right">
              <strong>Clinical Session File:</strong><br>
              Visit Date: ${format(new Date(record.visit_date), "PPP")}<br>
              ${record.follow_up_date ? `Next Follow-up: ${format(new Date(record.follow_up_date), "PPP")}` : ""}
            </div>
          </div>
          <div class="content">
            ${record.complaint ? `<div class="section"><h4>Chief Complaint</h4><p>${record.complaint}</p></div>` : ""}
            ${record.diagnosis ? `<div class="section"><h4>Diagnosis & Assessment</h4><p>${record.diagnosis}</p></div>` : ""}
            ${record.treatment ? `<div class="section"><h4>Treatment & Action Plan</h4><p>${record.treatment}</p></div>` : ""}
            
            ${record.vital_signs && Object.keys(record.vital_signs).length > 0 ? `
              <div class="section">
                <h4>Registered Vital Signs</h4>
                <div class="vitals-box">
                  <div class="vital-item">Blood Pressure: <strong>${record.vital_signs.bp || "—"}</strong></div>
                  <div class="vital-item">Pulse Rate: <strong>${record.vital_signs.pulse ? `${record.vital_signs.pulse} BPM` : "—"}</strong></div>
                  <div class="vital-item">Temperature: <strong>${record.vital_signs.temp ? `${record.vital_signs.temp} °C` : "—"}</strong></div>
                  <div class="vital-item">Patient Weight: <strong>${record.vital_signs.weight ? `${record.vital_signs.weight} KG` : "—"}</strong></div>
                </div>
              </div>
            ` : ""}
            
            ${record.notes ? `<div class="section"><h4>Clinical Practitioner Remarks</h4><p>${record.notes}</p></div>` : ""}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
    logAudit({ action: "MEDICAL_RECORD_PRINT", tableName: "medical_records", recordId: record.id });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const formObject: any = Object.fromEntries(formData.entries());
    
    // Clean empty values
    Object.keys(formObject).forEach((key) => { 
      if (formObject[key] === "") delete formObject[key]; 
    });

    formObject.vital_signs = vitals;

    if (!editingRecordId && !formObject.patient_id) {
      toast.error("Please select a valid patient profile");
      return;
    }
    saveRecordMutation.mutate(formObject);
  };

  return (
    <div className="space-y-8 animate-fade-in p-1">
      {/* Header Utilities */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Medical Records</h1>
          <p className="text-slate-500 mt-1 text-sm">
            {role === "patient" ? "Track your complete history of clinical visits and vitals." : "Registry of all clinical visits, patient vitals & practitioner observations."}
          </p>
        </div>
        {role !== "patient" && (
          <Dialog open={isModalOpen} onOpenChange={(isOpen) => { setIsModalOpen(isOpen); if (!isOpen) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="shadow-elegant bg-primary hover:bg-primary/90 text-white rounded-2xl transition-all" onClick={resetForm}>
                <Plus className="w-4 h-4 mr-2" /> New Consultation File
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl p-6">
              <DialogHeader>
                <DialogTitle className="text-xl font-bold">{editingRecordId ? "Modify Consultation Record" : "Open New Medical Consultation"}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-5 pt-3">
                {!editingRecordId && (
                  <div className="space-y-1.5">
                    <Label className="font-semibold text-slate-700 dark:text-slate-300">Assign Patient Profile *</Label>
                    <select name="patient_id" required className="flex h-11 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3 py-2 text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all">
                      <option value="">Select Patient...</option>
                      {patients.map((patient: any) => <option key={patient.id} value={patient.id}>{patient.full_name}</option>)}
                    </select>
                  </div>
                )}

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="font-semibold text-slate-700 dark:text-slate-300">Session Visit Date *</Label>
                    <Input name="visit_date" type="date" defaultValue={editingRecordId ? (records.find((r: any) => r.id === editingRecordId)?.visit_date ?? new Date().toISOString().slice(0, 10)) : new Date().toISOString().slice(0, 10)} required className="rounded-xl h-11" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="font-semibold text-slate-700 dark:text-slate-300">Scheduled Follow-up Date</Label>
                    <Input name="follow_up_date" type="date" defaultValue={editingRecordId ? (records.find((r: any) => r.id === editingRecordId)?.follow_up_date ?? "") : ""} className="rounded-xl h-11" />
                  </div>
                </div>

                <div className="space-y-3 bg-slate-50 dark:bg-slate-900/60 p-4 border rounded-2xl border-slate-100 dark:border-slate-800">
                  <Label className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                    <Activity className="w-4 h-4 text-primary" /> Metrics & Vital Signs
                  </Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <Label className="text-xs font-medium text-slate-400">B. Pressure</Label>
                      <Input className="rounded-xl h-10 mt-1 bg-white dark:bg-slate-950" value={vitals.bp} onChange={(e) => setVitals({ ...vitals, bp: e.target.value })} placeholder="120/80" />
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-slate-400">Pulse (BPM)</Label>
                      <Input className="rounded-xl h-10 mt-1 bg-white dark:bg-slate-950" value={vitals.pulse} onChange={(e) => setVitals({ ...vitals, pulse: e.target.value })} placeholder="72" />
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-slate-400">Temp (°C)</Label>
                      <Input className="rounded-xl h-10 mt-1 bg-white dark:bg-slate-950" value={vitals.temp} onChange={(e) => setVitals({ ...vitals, temp: e.target.value })} placeholder="36.8" />
                    </div>
                    <div>
                      <Label className="text-xs font-medium text-slate-400">Weight (KG)</Label>
                      <Input className="rounded-xl h-10 mt-1 bg-white dark:bg-slate-950" value={vitals.weight} onChange={(e) => setVitals({ ...vitals, weight: e.target.value })} placeholder="70" />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5"><Label className="font-semibold text-slate-700 dark:text-slate-300">Chief Complaint</Label><Textarea name="complaint" rows={2} defaultValue={editingRecordId ? (records.find((r: any) => r.id === editingRecordId)?.complaint ?? "") : ""} className="rounded-xl resize-none" /></div>
                  <div className="space-y-1.5"><Label className="font-semibold text-slate-700 dark:text-slate-300">Diagnosis Description</Label><Textarea name="diagnosis" rows={2} defaultValue={editingRecordId ? (records.find((r: any) => r.id === editingRecordId)?.diagnosis ?? "") : ""} className="rounded-xl resize-none" /></div>
                  <div className="space-y-1.5"><Label className="font-semibold text-slate-700 dark:text-slate-300">Treatment Plan</Label><Textarea name="treatment" rows={2} defaultValue={editingRecordId ? (records.find((r: any) => r.id === editingRecordId)?.treatment ?? "") : ""} className="rounded-xl resize-none" /></div>
                  <div className="space-y-1.5"><Label className="font-semibold text-slate-700 dark:text-slate-300">Clinical Observations & Notes</Label><Textarea name="notes" rows={2} defaultValue={editingRecordId ? (records.find((r: any) => r.id === editingRecordId)?.notes ?? "") : ""} className="rounded-xl resize-none" /></div>
                </div>

                <DialogFooter className="pt-2">
                  <Button type="submit" className="w-full sm:w-auto px-6 rounded-xl" disabled={saveRecordMutation.isPending}>
                    {saveRecordMutation.isPending ? "Commiting entry..." : "Save Medical Record"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input 
            className="pl-11 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 focus-visible:ring-primary text-sm h-11" 
            placeholder="Filter records by name, MRN, or clinical data..." 
            value={searchQuery} 
            onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
          />
        </div>
      </div>

      {/* Main Records List Stack */}
      <div className="space-y-5">
        {isLoading && (
          <div className="space-y-4">
            <div className="h-44 bg-slate-100 dark:bg-slate-800/60 rounded-3xl animate-pulse" />
            <div className="h-44 bg-slate-100 dark:bg-slate-800/60 rounded-3xl animate-pulse" />
          </div>
        )}
        
        {!isLoading && paginatedRecords.length === 0 && (
          <div className="py-20 text-center text-slate-400 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-3xl bg-slate-50/20">
            <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-25" />
            <p className="font-medium text-slate-600 dark:text-slate-400">No medical files recorded</p>
            <p className="text-xs text-slate-400 mt-1">There are no records matching your active filter keywords.</p>
          </div>
        )}

        {!isLoading && paginatedRecords.map((record: any) => (
          <div 
            key={record.id} 
            className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm relative group flex flex-col justify-between hover:shadow-md transition-all duration-200"
          >
            <div>
              <div className="flex justify-between items-start flex-wrap gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">{record.patients?.full_name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">
                      MRN: <span className="font-mono text-slate-600 dark:text-slate-300">{record.patients?.medical_record_number}</span> &middot; {format(new Date(record.visit_date), "MMM dd, yyyy")}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                  <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => handlePrint(record)} title="Print File">
                    <Printer className="w-4 h-4" />
                  </Button>
                  {role !== "patient" && (
                    <>
                      <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800" onClick={() => openEditModal(record)} title="Edit Document">
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30" onClick={() => { if (confirm("Archive this medical session file?")) deleteRecordMutation.mutate(record.id); }} title="Archive Entry">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Clinical Description Blocks */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 text-sm mt-5 bg-slate-50/50 dark:bg-slate-900/30 p-4 rounded-2xl border border-slate-100/70 dark:border-slate-800/40">
                {record.complaint && <div><p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Chief Complaint</p><p className="font-semibold text-slate-800 dark:text-slate-200 mt-1">{record.complaint}</p></div>}
                {record.diagnosis && <div><p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Diagnosis</p><p className="font-semibold text-slate-800 dark:text-slate-200 mt-1">{record.diagnosis}</p></div>}
                {record.treatment && <div><p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Treatment Plan</p><p className="font-semibold text-slate-800 dark:text-slate-200 mt-1">{record.treatment}</p></div>}
                {record.notes && <div><p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Clinical Remarks</p><p className="font-medium text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{record.notes}</p></div>}
              </div>

              {/* Vitals Signs Badge Grid */}
              {record.vital_signs && typeof record.vital_signs === "object" && Object.keys(record.vital_signs).length > 0 && (
                <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex flex-wrap gap-2.5">
                    {record.vital_signs.bp && (
                      <div className="flex items-center gap-1.5 bg-rose-50/60 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 border border-rose-100/50 dark:border-rose-900/30 px-3 py-1.5 rounded-xl text-xs font-semibold">
                        <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" /> BP: <span className="font-bold font-mono">{record.vital_signs.bp}</span>
                      </div>
                    )}
                    {record.vital_signs.pulse && (
                      <div className="flex items-center gap-1.5 bg-blue-50/60 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 border border-blue-100/50 dark:border-blue-900/30 px-3 py-1.5 rounded-xl text-xs font-semibold">
                        <Activity className="w-3.5 h-3.5 text-blue-500 shrink-0" /> Pulse: <span className="font-bold font-mono">{record.vital_signs.pulse} BPM</span>
                      </div>
                    )}
                    {record.vital_signs.temp && (
                      <div className="flex items-center gap-1.5 bg-amber-50/60 dark:bg-amber-950/20 text-amber-700 dark:text-amber-300 border border-amber-100/50 dark:border-amber-900/30 px-3 py-1.5 rounded-xl text-xs font-semibold">
                        <Thermometer className="w-3.5 h-3.5 text-amber-500 shrink-0" /> Temp: <span className="font-bold font-mono">{record.vital_signs.temp} °C</span>
                      </div>
                    )}
                    {record.vital_signs.weight && (
                      <div className="flex items-center gap-1.5 bg-emerald-50/60 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border border-emerald-100/50 dark:border-emerald-900/30 px-3 py-1.5 rounded-xl text-xs font-semibold">
                        <Scale className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Weight: <span className="font-bold font-mono">{record.vital_signs.weight} KG</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {record.follow_up_date && (
                <div className="mt-4 flex items-center gap-2 text-xs font-bold text-primary bg-primary/5 w-fit px-3 py-1.5 rounded-full border border-primary/10">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Next Routine Follow-up: {format(new Date(record.follow_up_date), "MMM dd, yyyy")}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Pagination View Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-5">
          <p className="text-xs text-slate-400 font-semibold">Showing Page {currentPage} of {totalPages}</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="rounded-xl px-4" onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} disabled={currentPage === 1}>
              Previous
            </Button>
            <Button size="sm" variant="outline" className="rounded-xl px-4" onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} disabled={currentPage === totalPages}>
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}