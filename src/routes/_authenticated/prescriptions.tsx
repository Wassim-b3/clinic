import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Pill, Trash2, Printer, Search, FileText, CheckCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";
import SignatureCanvas from "react-signature-canvas";

export const Route = createFileRoute("/_authenticated/prescriptions")({ 
  component: Prescriptions 
});

interface Medication { 
  name: string; 
  dosage: string; 
  frequency: string; 
  duration: string; 
}

function Prescriptions() {
  const { role, user } = useAuth();
  const queryClient = useQueryClient();
  const sigPad = useRef<any>(null);

  // States لفتح الديالوج وإدارة البيانات المدخلة
  const [rxOpen, setRxOpen] = useState(false);
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const [rxDiagnosis, setRxDiagnosis] = useState("");
  const [rxInstructions, setRxInstructions] = useState("");
  const [rxMeds, setRxMeds] = useState<Medication[]>([{ name: "", dosage: "", frequency: "", duration: "" }]);
  const [signatureDataUrl, setSignatureDataUrl] = useState<string | null>(null);

  // البحث والصفحات
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // 1. جلب قائمة المرضى الفعليين الذين يمتلكون سجل مريض حقيقي
  const { data: patients = [] } = useQuery({
    queryKey: ["patients-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("patients")
        .select("id, full_name, medical_record_number")
        // نضمن فقط جلب الأشخاص المسجلين كمرضى ولديهم ملفات طبية نشطة
        .not("medical_record_number", "is", null) 
        .order("full_name", { ascending: true });
        
      if (error) throw error;
      return data ?? [];
    },
    enabled: role !== "patient", // يجلب المرضى فقط إذا كان المستخدم طبيب أو ممرض
  });

  // 2. جلب الوصفات الطبية مع بيانات المريض المرتبطة بها
  const { data: prescriptions = [], isLoading } = useQuery({
    queryKey: ["prescriptions"],
    queryFn: async () => {
      let query = supabase
        .from("prescriptions")
        .select("*, patients(id, full_name, medical_record_number, user_id)")
        .eq("is_deleted", false)
        .order("issued_at", { ascending: false });

      if (role === "patient" && user) {
        query = query.eq("patients.user_id", user.id);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });

  // 3. Mutation لإنشاء وصفة طبية جديدة (حفظ البيانات والتوقيع)
  const createPrescription = useMutation({
    mutationFn: async (newRx: any) => {
      const { data, error } = await supabase
        .from("prescriptions")
        .insert([newRx])
        .select();
      
      if (error) throw error;
      
      if (data && data[0]) {
        await logAudit({ action: "PRESCRIPTION_CREATE", tableName: "prescriptions", recordId: data[0].id });
      }
      return data;
    },
    onSuccess: () => {
      toast.success("Prescription issued successfully");
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
      // تصفير الحقول وإغلاق النافذة وتنظيف لوحة التوقيع
      setRxOpen(false);
      setSelectedPatientId("");
      setRxDiagnosis("");
      setRxInstructions("");
      setRxMeds([{ name: "", dosage: "", frequency: "", duration: "" }]);
      setSignatureDataUrl(null);
      if (sigPad.current) sigPad.current.clear();
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to issue prescription");
    },
  });

  // 4. حذف الوصفة الطبية (Soft Delete)
  const deletePrescription = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("prescriptions")
        .update({ is_deleted: true, deleted_at: new Date().toISOString() })
        .eq("id", id);
        
      if (error) throw error;
      await logAudit({ action: "PRESCRIPTION_DELETE", tableName: "prescriptions", recordId: id });
    },
    onSuccess: () => {
      toast.success("Prescription removed successfully");
      queryClient.invalidateQueries({ queryKey: ["prescriptions"] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete prescription");
    },
  });

  // معالجة التوقيع الرقمي وإصلاح الحفظ والتصفير بالكامل
  const clearSignature = () => {
    if (sigPad.current) {
      sigPad.current.clear();
    }
    setSignatureDataUrl(null);
  };

  const saveSignature = () => {
    if (!sigPad.current || sigPad.current.isEmpty()) {
      toast.error("Please provide a signature first");
      return;
    }
    const base64Signature = sigPad.current.getTrimmedCanvas().toDataURL("image/png");
    setSignatureDataUrl(base64Signature);
    toast.success("Signature captured successfully!");
  };

  // إرسال الـ Form بالكامل للـ Supabase
  const handleCreatePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) {
      toast.error("Please select a patient");
      return;
    }
    if (!signatureDataUrl) {
      toast.error("Please draw and accept the physician signature");
      return;
    }

    createPrescription.mutate({
      patient_id: selectedPatientId,
      diagnosis: rxDiagnosis,
      instructions: rxInstructions,
      medications: rxMeds,
      signature: signatureDataUrl, // حفظ الـ base64 الخاص بالصورة مباشرة بالـ DB
      issued_at: new Date().toISOString(),
    });
  };

  // الفلترة في فرونت-إند بناءً على حقل البحث
  const filteredPrescriptions = prescriptions.filter((item: any) => {
    if (!searchQuery.trim()) return true;
    
    const patientName = item.patients?.full_name?.toLowerCase() || "";
    const mrn = item.patients?.medical_record_number?.toLowerCase() || "";
    const diagnosis = item.diagnosis?.toLowerCase() || "";
    const cleanQuery = searchQuery.toLowerCase();

    return patientName.includes(cleanQuery) || mrn.includes(cleanQuery) || diagnosis.includes(cleanQuery);
  });

  // نظام تقسيم الصفحات (Pagination)
  const totalPages = Math.ceil(filteredPrescriptions.length / itemsPerPage);
  const paginatedPrescriptions = filteredPrescriptions.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handlePrint = (record: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    
    printWindow.document.write(`
      <html>
        <head>
          <title>Prescription-${record.patients?.medical_record_number}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 40px; color: #1e293b; line-height: 1.6; }
            .header { text-align: center; border-bottom: 2px solid #2563eb; padding-bottom: 20px; margin-bottom: 30px; }
            .doctor-title { font-size: 24px; font-weight: 800; color: #1e3a8a; }
            .specialty { font-size: 13px; text-transform: uppercase; letter-spacing: 1.5px; color: #64748b; margin-top: 4px; }
            .clinic-info { font-size: 12px; color: #94a3b8; margin-top: 6px; }
            .meta-grid { display: grid; grid-template-cols: 1fr 1fr; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; font-size: 14px; margin-bottom: 30px; }
            .meta-right { text-align: right; }
            .section-title { color: #1e3a8a; font-size: 16px; font-weight: 700; margin-bottom: 15px; }
            .med-card { margin-bottom: 16px; padding: 16px; border-left: 4px solid #2563eb; background: #f8fafc; border-radius: 0 8px 8px 0; }
            .med-name { font-weight: 700; color: #0f172a; font-size: 15px; }
            .med-details { font-size: 13px; color: #64748b; margin-top: 4px; }
            .instructions { margin-top: 35px; font-style: italic; font-size: 14px; background: #fffbeb; padding: 12px; border-radius: 6px; border: 1px solid #fef3c7; }
            .signature-area { text-align: right; margin-top: 70px; page-break-inside: avoid; }
            .signature-label { font-size: 12px; color: #64748b; margin-bottom: 8px; }
            .signature-area img { max-height: 75px; border-bottom: 1px solid #cbd5e1; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="doctor-title">Dr. Mohamed Ahmed</div>
            <div class="specialty">Internal Medicine & Cardiology</div>
            <div class="clinic-info">Cairo Consultant Clinic · dr.mohamed@clinicflow.com</div>
          </div>
          <div class="meta-grid">
            <div>
              <strong>Patient Details:</strong><br>
              Name: ${record.patients?.full_name}<br>
              MRN: ${record.patients?.medical_record_number}
            </div>
            <div class="meta-right">
              <strong>Prescription Info:</strong><br>
              Date: ${format(new Date(record.issued_at), "PPP")}<br>
              Status: ${record.status || "Active"}
            </div>
          </div>
          <div>
            <div class="section-title">Diagnosis: ${record.diagnosis || "General Medical Evaluation"}</div>
            <div style="margin-top: 24px;">
              ${record.medications?.map((med: Medication) => `
                <div class="med-card">
                  <div class="med-name">${med.name} (${med.dosage})</div>
                  <div class="med-details">Frequency: ${med.frequency} &middot; Duration: ${med.duration}</div>
                </div>
              `).join("")}
            </div>
            ${record.instructions ? `<div class="instructions"><strong>Directives & Instructions:</strong> ${record.instructions}</div>` : ""}
          </div>
          <div class="signature-area">
            <div class="signature-label">Digital Verification Stamp</div>
            ${record.signature ? `<img src="${record.signature}" alt="Authorized Signature">` : "<p style='font-style: italic; font-weight: 600; color: #475569;'>Signed Digitally</p>"}
          </div>
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.print();
    logAudit({ action: "PRESCRIPTION_PRINT", tableName: "prescriptions", recordId: record.id });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="font-extrabold text-lg text-slate-900 dark:text-white flex items-center gap-2">
            <Pill className="w-5 h-5 text-amber-500" />
            Issued Prescriptions ({prescriptions.length})
          </h3>
          
          {/* السماح فقط للأدوار المصرح لها (باستثناء الممرضين والمرضى) بإنشاء الوصفات */}
          {role !== "nurse" && role !== "patient" && (
            <Dialog open={rxOpen} onOpenChange={setRxOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1"><Plus className="w-4 h-4" /> Issue Prescription</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl rounded-3xl overflow-y-auto max-h-[90vh]">
                <DialogHeader>
                  <DialogTitle>New Digital Prescription</DialogTitle>
                  <DialogDescription>Fill out patient fields and draw signature authorization.</DialogDescription>
                </DialogHeader>
                
                <form onSubmit={handleCreatePrescription} className="space-y-4 pt-4">
                  {/* تحديد مريض حقيقي من النظام */}
                  <div className="space-y-1">
                    <Label htmlFor="patientSelect">Select Patient *</Label>
                    <select
                      id="patientSelect"
                      required
                      className="w-full h-10 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      value={selectedPatientId}
                      onChange={(e) => setSelectedPatientId(e.target.value)}
                    >
                      <option value="">-- Search & Choose a patient --</option>
                      {patients.map((p: any) => (
                        <option key={p.id} value={p.id}>
                          {p.full_name} (MRN: {p.medical_record_number})
                        </option>
                      ))}
                    </select>
                  </div>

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

                  {/* قائمة بناء الأدوية الموصوفة */}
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

                  {/* لوحة رسم وتثبيت التوقيع الرقمي */}
                  <div className="border-t pt-4 space-y-2">
                    <Label className="font-bold text-sm block">Physician Authorization Signature</Label>
                    <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-2 bg-slate-50 dark:bg-slate-950 flex justify-center">
                      <SignatureCanvas
                        ref={sigPad}
                        canvasProps={{
                          className: "signature-canvas w-[500px] h-[150px] bg-white border border-slate-100 rounded-xl"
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
                    <Button type="submit" disabled={createPrescription.isPending}>
                      {createPrescription.isPending ? "Saving..." : "Save and Issue Prescription"}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        {/* شريط البحث المطور */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 p-4 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input 
              className="pl-11 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 focus-visible:ring-primary text-sm h-11" 
              placeholder="Search by patient name, MRN, or diagnosis..." 
              value={searchQuery} 
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }} 
            />
          </div>
        </div>

        {/* شبكة العرض الأساسية للبطاقات */}
        <div className="grid md:grid-cols-2 gap-6">
          {isLoading && (
            <>
              <div className="h-64 rounded-3xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
              <div className="h-64 rounded-3xl bg-slate-100 dark:bg-slate-800/50 animate-pulse" />
            </>
          )}
          
          {!isLoading && paginatedPrescriptions.length === 0 && (
            <div className="py-20 text-center text-slate-400 col-span-full border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-3xl bg-slate-50/30">
              <Pill className="w-12 h-12 mx-auto mb-4 opacity-30 text-slate-400" />
              <p className="font-medium text-slate-600 dark:text-slate-400">No prescriptions recorded</p>
              <p className="text-xs text-slate-400 mt-1">No matches were found for your current filter parameters.</p>
            </div>
          )}

          {!isLoading && paginatedPrescriptions.map((rx: any) => (
            <div 
              key={rx.id} 
              className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm relative group flex flex-col justify-between hover:shadow-md transition-all duration-200"
            >
              <div>
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 dark:text-white text-base leading-snug">{rx.patients?.full_name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5 font-medium">
                        MRN: <span className="font-mono text-slate-600 dark:text-slate-300">{rx.patients?.medical_record_number}</span> &middot; {format(new Date(rx.issued_at), "MMM dd, yyyy")}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1 opacity-90 group-hover:opacity-100 transition-opacity">
                    <Button 
                      type="button"
                      size="icon" 
                      variant="ghost" 
                      className="h-9 w-9 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800" 
                      onClick={() => handlePrint(rx)} 
                      title="Print Document"
                    >
                      <Printer className="w-4 h-4" />
                    </Button>
                    {role !== "patient" && (
                      <Button 
                        type="button"
                        size="icon" 
                        variant="ghost" 
                        className="h-9 w-9 rounded-xl text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30" 
                        onClick={() => { if (confirm("Are you sure you want to delete this prescription?")) deletePrescription.mutate(rx.id); }} 
                        title="Delete Entry"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>

                {rx.diagnosis && (
                  <div className="bg-slate-50 dark:bg-slate-800/40 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300 mt-3 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-400" />
                    <span>Diagnosis: {rx.diagnosis}</span>
                  </div>
                )}
                
                <ul className="text-sm space-y-2 border-t border-slate-100 dark:border-slate-800/80 pt-4 mt-4">
                  {(rx.medications as Medication[]).map((med, index) => (
                    <li key={index} className="flex justify-between items-start gap-2 text-slate-600 dark:text-slate-300 font-medium">
                      <span className="text-slate-900 dark:text-white font-semibold">{med.name}</span>
                      <span className="text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/60 px-2 py-0.5 rounded-md text-right shrink-0">
                        {[med.dosage, med.frequency, med.duration].filter(Boolean).join(" · ")}
                      </span>
                    </li>
                  ))}
                </ul>

                {rx.instructions && (
                  <div className="mt-4 text-xs text-slate-500 dark:text-slate-400 italic bg-amber-50/40 dark:bg-amber-950/10 border border-amber-100/50 dark:border-amber-900/30 rounded-xl p-3 leading-relaxed">
                    <strong>Notes:</strong> {rx.instructions}
                  </div>
                )}
              </div>

              {rx.signature && (
                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 mt-4 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                  <span>Authorized Digitally</span>
                  <img src={rx.signature} alt="Physician Stamp" className="max-h-8 bg-white border border-slate-100 rounded-lg p-1" />
                </div>
              )}
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-5">
            <p className="text-xs text-slate-400 font-semibold">Showing Page {currentPage} of {totalPages}</p>
            <div className="flex gap-2">
              <Button 
                size="sm" 
                variant="outline" 
                className="rounded-xl px-4" 
                onClick={() => setCurrentPage(p => Math.max(p - 1, 1))} 
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                className="rounded-xl px-4" 
                onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))} 
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div> 
          </div>
        )}
      </div>
    </div>
  );
}