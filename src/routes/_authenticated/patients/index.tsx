import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Plus, Search, ArrowRight, UserCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Patient {
  id: string;
  full_name: string;
  medical_record_number: string;
  phone?: string;
  email?: string;
  date_of_birth?: string;
  gender: "male" | "female";
  address?: string;
  created_at: string;
}

export const Route = createFileRoute("/_authenticated/patients/")({ 
  component: Patients 
});

function Patients() {
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);

  // Get patients list with optional search filter
  const { data: patients = [], isLoading } = useQuery<Patient[]>({
    queryKey: ["patients", searchQuery],
    queryFn: async () => {
      let query = supabase
        .from("patients")
        .select("*")
        .order("created_at", { ascending: false });

      if (searchQuery.trim()) {
        query = query.or(
          `full_name.ilike.%${searchQuery}%,medical_record_number.ilike.%${searchQuery}%,email.ilike.%${searchQuery}%,phone.ilike.%${searchQuery}%`
        );
      }

      const { data, error } = await query;
      if (error) {
        console.error("Failed to fetch patients:", error.message);
        throw error;
      }
      return (data as Patient[]) ?? [];
    },
  });

  // Register mutation
  const createPatientMutation = useMutation({
    mutationFn: async (payload: Omit<Patient, "id" | "created_at" | "medical_record_number">) => {
      const { error } = await supabase.from("patients").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Patient registered successfully");
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      setIsDialogOpen(false);
    },
    onError: (err: Error) => {
      toast.error(`Error: ${err.message}`);
    },
  });

  // RBAC check
  if (role === "patient") {
    return (
      <div className="flex items-center justify-center h-[50vh] p-6 text-center">
        <div className="text-muted-foreground bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-4 rounded-2xl max-w-sm">
          ⚠️ <strong>Access Denied:</strong> You don't have permission to view the medical registry.
        </div>
      </div>
    );
  }

  const handleRegisterSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const fields = Object.fromEntries(formData.entries());
    
    // Remove empty fields to clean payload before sending
    Object.keys(fields).forEach((key) => {
      if (fields[key] === "") {
        delete fields[key];
      }
    });

    createPatientMutation.mutate(fields as any);
  };

  return (
    <div className="space-y-8 animate-fade-in p-1">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Patients Registry</h1>
          <p className="text-slate-500 text-sm mt-1">Manage and access all clinic patient details in one view.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="shadow-elegant bg-primary hover:bg-primary/90 rounded-2xl transition-all">
              <Plus className="w-4 h-4 mr-2 rtl:mr-0 rtl:ml-2" /> Add patient
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">Register New Patient</DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleRegisterSubmit} className="space-y-5 pt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Full name *</Label>
                  <Input name="full_name" required className="rounded-xl" placeholder="John Doe" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Phone</Label>
                  <Input name="phone" type="tel" className="rounded-xl" placeholder="+213 XX XX XX XX" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Email</Label>
                  <Input name="email" type="email" className="rounded-xl" placeholder="example@clinic.com" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Date of birth</Label>
                  <Input name="date_of_birth" type="date" className="rounded-xl" />
                </div>
                <div className="col-span-2 space-y-1.5">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Gender *</Label>
                  <select 
                    name="gender" 
                    required 
                    className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">Select gender...</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Address</Label>
                <Input name="address" className="rounded-xl" placeholder="123 Main Street, City" />
              </div>
              <DialogFooter className="pt-4 flex sm:justify-end gap-2">
                <Button 
                  type="submit" 
                  disabled={createPatientMutation.isPending} 
                  className="w-full sm:w-auto px-6 rounded-xl"
                >
                  {createPatientMutation.isPending ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Saving…
                    </span>
                  ) : "Save Patient"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input 
            className="pl-11 pr-4 py-6 rounded-2xl bg-slate-50/50 dark:bg-slate-900/50 border-slate-200 focus-visible:ring-primary text-sm shadow-inner" 
            placeholder="Search by name, MRN, email or phone…" 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
          />
        </div>

        <div className="overflow-x-auto border border-slate-100 dark:border-slate-800/80 rounded-2xl">
          <table className="w-full text-sm text-left rtl:text-right text-slate-500 dark:text-slate-400">
            <thead className="text-xs uppercase bg-slate-50/70 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold tracking-wider">Patient Details</th>
                <th scope="col" className="px-6 py-4 font-semibold tracking-wider">MRN (Record No.)</th>
                <th scope="col" className="px-6 py-4 font-semibold tracking-wider">Phone</th>
                <th scope="col" className="px-6 py-4 font-semibold tracking-wider">Gender</th>
                <th scope="col" className="px-6 py-4 font-semibold tracking-wider">DOB</th>
                <th scope="col" className="px-6 py-4"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2 text-primary" />
                    Loading registry files...
                  </td>
                </tr>
              ) : (
                patients.map((patient) => (
                  <tr key={patient.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/30 transition-colors duration-150">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900 dark:text-white text-base">{patient.full_name}</p>
                      <p className="text-xs text-slate-400 font-medium mt-0.5">{patient.email ?? "No email provided"}</p>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs font-bold text-slate-700 dark:text-slate-300 tracking-tight">
                      <span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">{patient.medical_record_number}</span>
                    </td>
                    <td className="px-6 py-4 font-medium">{patient.phone ?? "—"}</td>
                    <td className="px-6 py-4 capitalize font-medium">
                      <span className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                        patient.gender === "male" 
                          ? "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400" 
                          : "bg-pink-50 text-pink-600 dark:bg-pink-950/40 dark:text-pink-400"
                      }`}>
                        {patient.gender}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-slate-600 dark:text-slate-400">{patient.date_of_birth ?? "—"}</td>
                    <td className="px-6 py-4 text-right rtl:text-left">
                      <Link 
                        to="/patients/$id" 
                        params={{ id: patient.id }} 
                        className="text-primary inline-flex items-center gap-1 text-sm font-bold hover:underline group"
                      >
                        View details 
                        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1 rtl:group-hover:-translate-x-1 rtl:rotate-180" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
              
              {!isLoading && patients.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center py-16 text-slate-400">
                    <UserCheck className="w-10 h-10 mx-auto mb-3 text-slate-300 dark:text-slate-700" />
                    <p className="font-medium text-slate-600 dark:text-slate-400">No patients registered yet</p>
                    <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or register a new patient profile.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}