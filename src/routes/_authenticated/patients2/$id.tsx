import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { ArrowLeft, Calendar, Pill, FileText, Edit2, ShieldAlert, Plus, Trash2, Printer, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import SignatureCanvas from "react-signature-canvas";

export const Route = createFileRoute("/_authenticated/patients2/$id")({ component: PatientDetail });

function PatientDetail() {
  const { id } = Route.useParams();
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("info");

  // Signature pad ref
  const sigPad = useRef<SignatureCanvas | null>(null);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string>("");

  // Prescription creation dialog
  const [rxOpen, setRxOpen] = useState(false);
  const [rxPending, setRxPending] = useState(false);
  const [rxDiagnosis, setRxDiagnosis] = useState("");
  const [rxInstructions, setRxInstructions] = useState("");
  const [rxMeds, setRxMeds] = useState<{ name: string; dosage: string; frequency: string; duration: string }[]>([
    { name: "", dosage: "", frequency: "", duration: "" }
  ]);

  // Medical Record creation dialog
  const [recordOpen, setRecordOpen] = useState(false);
  const [recordPending, setRecordPending] = useState(false);
  const [recordComplaint, setRecordComplaint] = useState("");
  const [recordDiagnosis, setRecordDiagnosis] = useState("");
  const [recordTreatment, setRecordTreatment] = useState("");
  const [recordNotes, setRecordNotes] = useState("");
  const [recordVitals, setRecordVitals] = useState({ bp: "", pulse: "", temp: "", weight: "" });

  // Fetch core patient info
  const { data: patient } = useQuery({
    queryKey: ["patient", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("patients").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  // Fetch patient medical history
  const { data: medicalHistory } = useQuery({
    queryKey: ["patient-medical-history", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patient_medical_history")
        .select("*")
        .eq("patient_id", id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  // Fetch appointments
  const { data: appts = [] } = useQuery({
    queryKey: ["patient-appts", id],
    queryFn: async () => {
      const { data } = await supabase.from("appointments").select("*").eq("patient_id", id).order("scheduled_at", { ascending: false });
      return data ?? [];
    },
  });

  // Fetch prescriptions
  const { data: rx = [] } = useQuery({
    queryKey: ["patient-rx", id],
    queryFn: async () => {
      const { data } = await supabase.from("prescriptions").select("*").eq("patient_id", id).eq("is_deleted", false).order("issued_at", { ascending: false });
      return data ?? [];
    },
  });

  // Fetch medical records
  const { data: records = [] } = useQuery({
    queryKey: ["patient-records", id],
    queryFn: async () => {
      const { data } = await supabase.from("medical_records").select("*").eq("patient_id", id).eq("is_deleted", false).order("visit_date", { ascending: false });
      return data ?? [];
    },
  });

  // Edit medical history state
  const [historyForm, setHistoryForm] = useState({
    blood_type: "",
    allergies: "",
    chronic_conditions: "",
    medical_history: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
    emergency_contact_relation: "",
  });
  const [savingHistory, setSavingHistory] = useState(false);

  useEffect(() => {
    if (medicalHistory) {
      setHistoryForm({
        blood_type: medicalHistory.blood_type || "",
        allergies: medicalHistory.allergies || "",
        chronic_conditions: Array.isArray(medicalHistory.chronic_conditions)
          ? medicalHistory.chronic_conditions.join(", ")
          : (medicalHistory.chronic_conditions || ""),
        medical_history: medicalHistory.medical_history || "",
        emergency_contact_name: medicalHistory.emergency_contact_name || "",
        emergency_contact_phone: medicalHistory.emergency_contact_phone || "",
        emergency_contact_relation: medicalHistory.emergency_contact_relation || "",
      });
    }
  }, [medicalHistory]);

  const handleSaveHistory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHistory(true);
    try {
      const formattedConditions = historyForm.chronic_conditions
        ? historyForm.chronic_conditions.split(",").map(c => c.trim()).filter(Boolean)
        : [];
      
      const payload = {
        blood_type: historyForm.blood_type,
        allergies: historyForm.allergies,
        chronic_conditions: formattedConditions as any,
        medical_history: historyForm.medical_history,
        emergency_contact_name: historyForm.emergency_contact_name,
        emergency_contact_phone: historyForm.emergency_contact_phone,
        emergency_contact_relation: historyForm.emergency_contact_relation,
      };

      if (medicalHistory?.id) {
        const { error } = await supabase
          .from("patient_medical_history")
          .update(payload as any)
          .eq("id", medicalHistory.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("patient_medical_history")
          .insert({ ...payload, patient_id: id } as any);
        if (error) throw error;
      }
      toast.success("Medical history saved successfully");
      queryClient.invalidateQueries({ queryKey: ["patient-medical-history", id] });
    } catch (err: any) {
      toast.error(err.message || "Failed to update medical history");
    } finally {
      setSavingHistory(false);
    }
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    setRxPending(true);
    try {
      const emptyMeds = rxMeds.filter(m => !m.name);
      if (emptyMeds.length === rxMeds.length) {
        throw new Error("Please add at least one medication details");
      }

      const { error } = await supabase.from("prescriptions").insert({
        patient_id: id,
        diagnosis: rxDiagnosis,
        medications: rxMeds.filter(m => m.name) as any,
        instructions: rxInstructions,
        signature: signatureDataUrl || null,
        status: "active"
      } as any);
      if (error) throw error;

      toast.success("Prescription issued successfully");
      queryClient.invalidateQueries({ queryKey: ["patient-rx", id] });
      setRxOpen(false);
      setRxDiagnosis("");
      setRxInstructions("");
      setSignatureDataUrl("");
      setRxMeds([{ name: "", dosage: "", frequency: "", duration: "" }]);
    } catch (err: any) {
      toast.error(err.message || "Failed to save prescription");
    } finally {
      setRxPending(false);
    }
  };

  const handleCreateMedicalRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecordPending(true);
    try {
      const { error } = await supabase.from("medical_records").insert({
        patient_id: id,
        complaint: recordComplaint,
        diagnosis: recordDiagnosis,
        treatment: recordTreatment,
        notes: recordNotes,
        vital_signs: recordVitals
      });
      if (error) throw error;

      toast.success("Medical record saved");
      queryClient.invalidateQueries({ queryKey: ["patient-records", id] });
      setRecordOpen(false);
      setRecordComplaint("");
      setRecordDiagnosis("");
      setRecordTreatment("");
      setRecordNotes("");
      setRecordVitals({ bp: "", pulse: "", temp: "", weight: "" });
    } catch (err: any) {
      toast.error(err.message || "Failed to save record");
    } finally {
      setRecordPending(false);
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (role === "nurse") {
      return toast.error("Nurses are not permitted to delete medical records");
    }
    if (!window.confirm("Are you sure you want to delete this medical record?")) return;
    try {
      const { error } = await supabase.from("medical_records").update({ is_deleted: true }).eq("id", recordId);
      if (error) throw error;
      toast.success("Record deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["patient-records", id] });
    } catch (err: any) {
      toast.error(err.message || "Failed to delete record");
    }
  };

  const handlePrint = (r: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Prescription Print - ClinicFlow</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 40px; color: #1e293b; line-height: 1.5; }
            .header { text-align: center; border-bottom: 2px solid #3b82f6; padding-bottom: 20px; }
            .doctor-name { font-size: 24px; font-weight: bold; color: #1e3a8a; }
            .specialty { font-size: 14px; text-transform: uppercase; letter-spacing: 1px; color: #64748b; }
            .meta { display: grid; grid-template-cols: 1fr 1fr; margin-top: 30px; border-bottom: 1px solid #e2e8f0; padding-bottom: 15px; font-size: 14px; }
            .content { margin-top: 40px; }
            .med-item { margin-bottom: 20px; padding: 15px; border-left: 4px solid #3b82f6; background: #f8fafc; }
            .signature { text-align: right; margin-top: 60px; }
            .signature img { max-height: 80px; border-bottom: 1px solid #cbd5e1; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="doctor-name">Dr. Mohamed Ahmed</div>
            <div class="specialty">Internal Medicine & Cardiology</div>
            <div style="font-size: 12px; color: #64748b; margin-top: 5px;">Cairo Clinic · dr.mohamed@clinicflow.com</div>
          </div>
          <div class="meta">
            <div>
              <strong>Patient:</strong> ${patient?.full_name}<br>
              <strong>MRN:</strong> ${patient?.medical_record_number}
            </div>
            <div style="text-align: right;">
              <strong>Date:</strong> ${format(new Date(r.issued_at), "PPP")}<br>
              <strong>Status:</strong> ${r.status}
            </div>
          </div>
          <div class="content">
            <h3 style="color: #1e3a8a;">Diagnosis: ${r.diagnosis || "General Issue"}</h3>
            <div style="margin-top: 20px;">
              ${r.medications?.map((m: any) => `
                <div class="med-item">
                  <strong>${m.name}</strong> (${m.dosage})<br>
                  <span style="font-size: 13px; color: #64748b;">Frequency: ${m.frequency} | Duration: ${m.duration}</span>
                </div>
              `).join("")}
            </div>
            ${r.instructions ? `<p style="margin-top: 30px; font-style: italic; font-size: 14px;"><strong>Instructions:</strong> ${r.instructions}</p>` : ""}
          </div>
          <div class="signature">
            <p style="font-size: 12px; color: #64748b; margin-bottom: 5px;">Digital Authorized Signature</p>
            ${r.signature ? `<img src="${r.signature}" alt="Doctor Signature">` : "<p style='font-style:italic;'>Dr. Mohamed Ahmed (Signed Digitally)</p>"}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const clearSignature = () => {
    if (sigPad.current) {
      sigPad.current.clear();
      setSignatureDataUrl("");
    }
  };

  const saveSignature = () => {
    if (sigPad.current) {
      setSignatureDataUrl(sigPad.current.getTrimmedCanvas().toDataURL("image/png"));
      toast.success("Signature captured successfully");
    }
  };

  if (!patient) return <p className="text-muted-foreground p-6">Loading patient details...</p>;

  return (
    <div className="space-y-6 animate-fade-in">
      <Link to="/patients" className="text-sm text-slate-500 hover:text-primary inline-flex items-center gap-1 font-semibold">
        <ArrowLeft className="w-4 h-4 rtl:rotate-180" /> Back to patients registry
      </Link>

      {/* Patient Header Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex items-start gap-6 flex-wrap">
          <div className="w-20 h-20 rounded-2xl bg-primary flex items-center justify-center text-white text-2xl font-bold shadow-md">
            {patient.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-[240px]">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">{patient.full_name}</h1>
              <p className="text-slate-500 font-mono text-xs mt-1">MRN: {patient.medical_record_number}</p>
            </div>

            <div className="grid sm:grid-cols-4 gap-4 mt-6 text-sm">
              <div><p className="text-xs text-slate-400 font-semibold">Email</p><p className="font-bold text-slate-700 dark:text-slate-300">{patient.email ?? "—"}</p></div>
              <div><p className="text-xs text-slate-400 font-semibold">Phone</p><p className="font-bold text-slate-700 dark:text-slate-300">{patient.phone ?? "—"}</p></div>
              <div><p className="text-xs text-slate-400 font-semibold">DOB</p><p className="font-bold text-slate-700 dark:text-slate-300">{patient.date_of_birth ?? "—"}</p></div>
              <div><p className="text-xs text-slate-400 font-semibold">Gender</p><p className="font-bold text-slate-700 dark:text-slate-300 capitalize">{patient.gender ?? "—"}</p></div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Selector Menu */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-6 flex-wrap">
        {[
          { key: "info", label: "Patient Info" },
          { key: "history", label: "Medical History (Radix)" },
          { key: "records", label: "Medical Records" },
          { key: "prescriptions", label: "Prescriptions" }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`pb-3 text-sm font-extrabold capitalize border-b-2 transition-all cursor-pointer ${
              activeTab === tab.key
                ? "border-primary text-primary"
                : "border-transparent text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="space-y-6">
        {/* Patient Info Tab */}
        {activeTab === "info" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-extrabold text-lg text-slate-900 dark:text-white border-b pb-2">Personal Details</h3>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-slate-400 font-semibold">Full Legal Name</Label>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{patient.full_name}</p>
              </div>
              <div>
                <Label className="text-slate-400 font-semibold">Medical Record Number (MRN)</Label>
                <p className="font-mono text-slate-800 dark:text-slate-200 mt-1 font-bold">{patient.medical_record_number}</p>
              </div>
              <div>
                <Label className="text-slate-400 font-semibold">Email Address</Label>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{patient.email || "—"}</p>
              </div>
              <div>
                <Label className="text-slate-400 font-semibold">Phone Number</Label>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{patient.phone || "—"}</p>
              </div>
              <div>
                <Label className="text-slate-400 font-semibold">Home Address</Label>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{patient.address || "—"}</p>
              </div>
              <div>
                <Label className="text-slate-400 font-semibold">Registered Date</Label>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{format(new Date(patient.created_at), "PPP")}</p>
              </div>
            </div>
          </div>
        )}

        {/* Medical History Tab */}
        {activeTab === "history" && (
          <form onSubmit={handleSaveHistory} className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white">Medical History & Vitals</h3>
              <Button type="submit" disabled={savingHistory} size="sm">
                {savingHistory ? "Saving..." : "Save History"}
              </Button>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="font-bold">Blood Type</Label>
                <select
                  className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3 py-2 text-sm mt-1"
                  value={historyForm.blood_type}
                  onChange={(e) => setHistoryForm({ ...historyForm, blood_type: e.target.value })}
                >
                  <option value="">Unknown</option>
                  {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map(bt => (
                    <option key={bt} value={bt}>{bt}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label className="font-bold">Allergies</Label>
                <Input
                  className="rounded-xl mt-1"
                  value={historyForm.allergies}
                  onChange={(e) => setHistoryForm({ ...historyForm, allergies: e.target.value })}
                  placeholder="e.g. Penicillin, Pollen"
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label className="font-bold">Chronic Conditions (comma separated)</Label>
                <Input
                  className="rounded-xl mt-1"
                  value={historyForm.chronic_conditions}
                  onChange={(e) => setHistoryForm({ ...historyForm, chronic_conditions: e.target.value })}
                  placeholder="e.g. Asthma, Hypertension, Diabetes"
                />
              </div>
              <div className="col-span-2 space-y-2">
                <Label className="font-bold">Detailed Medical History Notes</Label>
                <Textarea
                  className="rounded-xl mt-1"
                  value={historyForm.medical_history}
                  onChange={(e) => setHistoryForm({ ...historyForm, medical_history: e.target.value })}
                  rows={4}
                  placeholder="Surgical history, clinical remarks, hereditary trends..."
                />
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4">
              <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200 mb-3">Emergency Contact Details</h4>
              <div className="grid sm:grid-cols-3 gap-4">
                <div>
                  <Label>Name</Label>
                  <Input
                    className="rounded-xl mt-1"
                    value={historyForm.emergency_contact_name}
                    onChange={(e) => setHistoryForm({ ...historyForm, emergency_contact_name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    className="rounded-xl mt-1"
                    value={historyForm.emergency_contact_phone}
                    onChange={(e) => setHistoryForm({ ...historyForm, emergency_contact_phone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Relation</Label>
                  <Input
                    className="rounded-xl mt-1"
                    value={historyForm.emergency_contact_relation}
                    onChange={(e) => setHistoryForm({ ...historyForm, emergency_contact_relation: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Medical Records Tab */}
        {activeTab === "records" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-indigo-500" />
                Medical Visit Records ({records.length})
              </h3>
              <Dialog open={recordOpen} onOpenChange={setRecordOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> Add Record</Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg rounded-3xl">
                  <DialogHeader><DialogTitle>Add Clinical Record</DialogTitle></DialogHeader>
                  <form onSubmit={handleCreateMedicalRecord} className="space-y-4 pt-4">
                    <div>
                      <Label>Chief Complaint *</Label>
                      <Input required className="rounded-xl mt-1" value={recordComplaint} onChange={(e) => setRecordComplaint(e.target.value)} />
                    </div>
                    <div>
                      <Label>Clinical Diagnosis</Label>
                      <Input className="rounded-xl mt-1" value={recordDiagnosis} onChange={(e) => setRecordDiagnosis(e.target.value)} />
                    </div>
                    <div>
                      <Label>Treatment Plan</Label>
                      <Input className="rounded-xl mt-1" value={recordTreatment} onChange={(e) => setRecordTreatment(e.target.value)} />
                    </div>
                    <div>
                      <Label>Clinical Notes</Label>
                      <Textarea className="rounded-xl mt-1" value={recordNotes} onChange={(e) => setRecordNotes(e.target.value)} rows={3} />
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      <div><Label className="text-xs">BP</Label><Input className="rounded-lg mt-1" value={recordVitals.bp} onChange={(e) => setRecordVitals({ ...recordVitals, bp: e.target.value })} placeholder="120/80" /></div>
                      <div><Label className="text-xs">Pulse (BPM)</Label><Input className="rounded-lg mt-1" value={recordVitals.pulse} onChange={(e) => setRecordVitals({ ...recordVitals, pulse: e.target.value })} placeholder="72" /></div>
                      <div><Label className="text-xs">Temp (°C)</Label><Input className="rounded-lg mt-1" value={recordVitals.temp} onChange={(e) => setRecordVitals({ ...recordVitals, temp: e.target.value })} placeholder="36.8" /></div>
                      <div><Label className="text-xs">Weight (KG)</Label><Input className="rounded-lg mt-1" value={recordVitals.weight} onChange={(e) => setRecordVitals({ ...recordVitals, weight: e.target.value })} placeholder="70" /></div>
                    </div>
                    <DialogFooter className="pt-4">
                      <Button type="submit" disabled={recordPending}>{recordPending ? "Saving..." : "Save Record"}</Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {records.length > 0 ? (
              <div className="space-y-4">
                {records.map((m: any) => (
                  <div key={m.id} className="p-5 border rounded-2xl bg-slate-50/50 dark:bg-slate-900/30 space-y-3 relative group border-slate-200 dark:border-slate-800">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-md">{m.diagnosis || "No Diagnosis Recorded"}</h4>
                        <p className="text-xs text-slate-400 font-semibold">{format(new Date(m.visit_date), "PPP")}</p>
                      </div>

                      {role !== "nurse" && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-700 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleDeleteRecord(m.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4 text-xs">
                      <div>
                        <p className="font-semibold text-slate-400">Chief Complaint</p>
                        <p className="mt-0.5 font-bold text-slate-700 dark:text-slate-300">{m.complaint || "—"}</p>
                      </div>
                      <div>
                        <p className="font-semibold text-slate-400">Treatment Plan</p>
                        <p className="mt-0.5 font-bold text-slate-700 dark:text-slate-300">{m.treatment || "—"}</p>
                      </div>
                    </div>

                    {m.notes && (
                      <div>
                        <p className="text-xs font-semibold text-slate-400 font-bold">Notes</p>
                        <p className="text-xs text-slate-500 mt-0.5 whitespace-pre-line leading-relaxed">{m.notes}</p>
                      </div>
                    )}

                    {m.vital_signs && typeof m.vital_signs === "object" && Object.keys(m.vital_signs).length > 0 && (
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-3">
                        {Object.entries(m.vital_signs).map(([k, v]) => (
                          <span key={k} className="text-[10px] bg-white dark:bg-slate-850 px-2.5 py-1 border border-slate-200 dark:border-slate-800 rounded-lg capitalize font-semibold">
                            <span className="text-slate-400">{k.replace("_", " ")}:</span> {String(v)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-8 text-center">No medical records found.</p>
            )}
          </div>
        )}

        {/* Prescriptions Tab */}
        {activeTab === "prescriptions" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <Pill className="w-5 h-5 text-amber-500" />
                Issued Prescriptions ({rx.length})
              </h3>
              {role !== "nurse" && (
                <Dialog open={rxOpen} onOpenChange={setRxOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> Issue Prescription</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl rounded-3xl">
                    <DialogHeader><DialogTitle>New Digital Prescription</DialogTitle></DialogHeader>
                    <form onSubmit={handleCreatePrescription} className="space-y-4 pt-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div>
                          <Label>Diagnosis *</Label>
                          <Input required className="rounded-xl mt-1" value={rxDiagnosis} onChange={(e) => setRxDiagnosis(e.target.value)} placeholder="e.g. Severe Angina" />
                        </div>
                        <div>
                          <Label>General Instructions</Label>
                          <Input className="rounded-xl mt-1" value={rxInstructions} onChange={(e) => setRxInstructions(e.target.value)} placeholder="e.g. Take with warm food" />
                        </div>
                      </div>

                      {/* Medications lists builder */}
                      <div className="space-y-3 border-t pt-4">
                        <Label className="font-bold text-sm block">Prescribed Medications</Label>
                        {rxMeds.map((med, idx) => (
                          <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                            <Input placeholder="Med name" required value={med.name} onChange={(e) => {
                              const copy = [...rxMeds];
                              copy[idx].name = e.target.value;
                              setRxMeds(copy);
                            }} />
                            <Input placeholder="Dosage" value={med.dosage} onChange={(e) => {
                              const copy = [...rxMeds];
                              copy[idx].dosage = e.target.value;
                              setRxMeds(copy);
                            }} />
                            <Input placeholder="Frequency" value={med.frequency} onChange={(e) => {
                              const copy = [...rxMeds];
                              copy[idx].frequency = e.target.value;
                              setRxMeds(copy);
                            }} />
                            <div className="flex gap-1 items-center">
                              <Input placeholder="Duration" value={med.duration} onChange={(e) => {
                                const copy = [...rxMeds];
                                copy[idx].duration = e.target.value;
                                setRxMeds(copy);
                              }} />
                              {rxMeds.length > 1 && (
                                <Button type="button" variant="ghost" size="icon" className="text-red-500" onClick={() => setRxMeds(rxMeds.filter((_, x) => x !== idx))}>
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                        <Button type="button" variant="outline" size="sm" onClick={() => setRxMeds([...rxMeds, { name: "", dosage: "", frequency: "", duration: "" }])}>
                          + Add Medication
                        </Button>
                      </div>

                      {/* Drawing Digital Signature Canvas */}
                      <div className="border-t pt-4 space-y-2">
                        <Label className="font-bold text-sm block">Physician Authorization Signature (Mouse or Touch Pad)</Label>
                        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-2 bg-slate-50 dark:bg-slate-950 flex justify-center">
                          <SignatureCanvas
                            ref={sigPad}
                            canvasProps={{
                              className: "signature-canvas w-full h-[150px] bg-white border border-slate-100 rounded-xl"
                            }}
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="outline" size="sm" onClick={clearSignature}>Clear Signature</Button>
                          <Button type="button" size="sm" onClick={saveSignature}>Accept Signature</Button>
                        </div>
                        {signatureDataUrl && (
                          <div className="mt-2 text-center bg-emerald-50 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300 p-2 rounded-xl text-xs flex items-center justify-center gap-1.5 font-bold">
                            <CheckCircle className="w-4 h-4 text-emerald-500" />
                            <span>Digital Signature Captured and Linked successfully!</span>
                          </div>
                        )}
                      </div>

                      <DialogFooter className="pt-4">
                        <Button type="submit" disabled={rxPending}>{rxPending ? "Saving..." : "Save and Issue Prescription"}</Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>

            {rx.length > 0 ? (
              <div className="space-y-4">
                {rx.map((r: any) => (
                  <div key={r.id} className="p-5 border rounded-2xl bg-slate-50/50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex justify-between items-start flex-wrap gap-2">
                      <div>
                        <h4 className="font-extrabold text-slate-900 dark:text-white text-md">{r.diagnosis || "No Diagnosis Recorded"}</h4>
                        <p className="text-xs text-slate-400 font-semibold">{format(new Date(r.issued_at), "PPP")}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" variant="outline" className="gap-1.5" onClick={() => handlePrint(r)}>
                          <Printer className="w-4 h-4" /> Print Prescription
                        </Button>
                      </div>
                    </div>

                    {r.medications && Array.isArray(r.medications) && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-slate-400">Prescribed Drugs:</p>
                        <div className="flex flex-wrap gap-2">
                          {r.medications.map((m: any, idx: number) => (
                            <span key={idx} className="bg-white dark:bg-slate-850 px-3 py-1 text-xs border border-slate-200 dark:border-slate-800 rounded-xl font-bold">
                              {m.name} — {m.dosage} ({m.frequency} | {m.duration})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {r.instructions && (
                      <p className="text-xs text-slate-500 italic mt-2 leading-relaxed"><strong>Instructions:</strong> {r.instructions}</p>
                    )}
                    {r.signature && (
                      <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex justify-between items-center text-xs text-slate-400">
                        <span>Authorized Physician Digital Signature</span>
                        <img src={r.signature} alt="Doctor Signature" className="max-h-12 border bg-white rounded p-1" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 py-8 text-center">No prescriptions found.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
