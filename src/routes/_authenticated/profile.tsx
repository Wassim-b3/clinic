/**
 * @file profile.tsx
 * @project ClinicFlow - Patient & Practitioner Identity Hub
 * @description Refined user identity profile management dashboard with interactive UX.
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { logAudit } from "@/lib/audit";
import { User, Camera, ShieldCheck, Mail, Sliders, Briefcase, UserCheck, Loader2, Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/_authenticated/profile")({ component: Profile });

function Profile() {
  const { user, role } = useAuth();
  const { t } = useTranslation();
  const [profile, setProfile] = useState<any>(null);
  const [patientData, setPatientData] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Human Dynamic Touch: Interactive tab layout switcher
  const [activeTab, setActiveTab] = useState<"personal" | "professional" | "preferences">("personal");

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).single().then(({ data }) => setProfile(data ?? {}));
    
    if (role === "patient") {
      supabase.from("patients").select("*").eq("user_id", user.id).single().then(({ data }) => setPatientData(data ?? {}));
    }
  }, [user, role]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      if (!e.target.files || e.target.files.length === 0) return;
      const file = e.target.files[0];
      const fileExt = file.name.split(".").pop();
      const filePath = `${user?.id}/${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from("profile_avatars").upload(filePath, file);
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("profile_avatars").getPublicUrl(filePath);

      const { error: updateError } = await supabase.from("profiles").update({ profile_picture_url: publicUrl }).eq("id", user?.id || "");
      if (updateError) throw updateError;

      setProfile({ ...profile, profile_picture_url: publicUrl });
      toast.success("Avatar updated successfully");
      await logAudit({ action: "PROFILE_UPDATE", tableName: "profiles", recordId: user?.id || "" });
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const fd = new FormData(e.currentTarget);
    const obj: any = Object.fromEntries(fd.entries());
    Object.keys(obj).forEach((k) => { if (obj[k] === "") obj[k] = null; });
    
    const educationArray = obj.education 
      ? obj.education.split("\n").map((line: string) => line.trim()).filter(Boolean) 
      : null;

    const profileData = {
      full_name: obj.full_name,
      phone: obj.phone,
      date_of_birth: obj.date_of_birth,
      gender: obj.gender,
      address: obj.address,
      language_preference: obj.language_preference,
      theme_preference: obj.theme_preference,
      specialty: obj.specialty,
      license_number: obj.license_number,
      years_of_experience: obj.years_of_experience ? parseInt(obj.years_of_experience) : null,
      consultation_fee: obj.consultation_fee ? parseFloat(obj.consultation_fee) : null,
      education: educationArray,
      working_hours: obj.working_hours,
    };
    
    Object.keys(profileData).forEach(key => (profileData as any)[key] === undefined && delete (profileData as any)[key]);

    const { error } = await supabase.from("profiles").update(profileData).eq("id", user.id);
    if (error) { setSaving(false); return toast.error(error.message); }

    if (role === "patient" && patientData) {
      const pData = {
        full_name: obj.full_name,
        phone: obj.phone,
        date_of_birth: obj.date_of_birth,
        gender: obj.gender,
        address: obj.address,
      };
      
      const { error: pError } = await supabase.from("patients").update(pData).eq("id", patientData.id);
      if (pError) { setSaving(false); return toast.error(pError.message); }
    }

    setSaving(false);
    toast.success("Profile saved flawlessly");
    await logAudit({ action: "PROFILE_UPDATE", tableName: "profiles", recordId: user.id });
  };

  if (!profile) return (
    <div className="max-w-3xl mx-auto flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-slate-400 text-sm font-medium animate-pulse">Syncing credential identity matrix...</p>
      </div>
    </div>
  );

  const educationValue = Array.isArray(profile.education) 
    ? profile.education.join("\n") 
    : (profile.education ?? "");

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-12 p-1">
      
      {/* 1. Header Adaptive Profile Badge Board */}
      <div className="relative overflow-hidden bg-gradient-to-r from-primary/5 via-slate-50 to-background dark:from-slate-900/40 dark:via-slate-900 dark:to-background border border-slate-200/60 dark:border-slate-800/80 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6 shadow-sm">
        <div className="absolute top-0 right-0 p-8 text-primary/10 pointer-events-none hidden sm:block">
          <Sparkles className="w-24 h-24" />
        </div>
        
        {/* Profile picture component avatar handler */}
        <div className="relative group cursor-pointer" onClick={() => !uploading && fileInputRef.current?.click()}>
          <div className="w-28 h-28 rounded-full bg-white dark:bg-slate-800 overflow-hidden border-4 border-white dark:border-slate-800 shadow-xl flex items-center justify-center relative transition-transform duration-300 group-hover:scale-105">
            {uploading ? (
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : profile.profile_picture_url ? (
              <img src={profile.profile_picture_url} alt="Avatar image descriptor" className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-3xl text-primary font-black uppercase">
                {profile.full_name?.charAt(0) || <User className="w-8 h-8" />}
              </div>
            )}
            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-200 text-white rounded-full">
              <Camera className="w-5 h-5 mb-1" />
              <span className="text-[10px] font-bold uppercase tracking-wider">Update</span>
            </div>
          </div>
          <input type="file" ref={fileInputRef} className="hidden" accept="image/jpeg,image/png,image/webp" onChange={handleAvatarUpload} disabled={uploading} />
        </div>

        <div className="text-center sm:text-left space-y-1.5 max-w-md">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">{profile.full_name || "New Registry File"}</h1>
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary-foreground px-2.5 py-0.5 rounded-full capitalize">
              <ShieldCheck className="w-3 h-3" /> {role}
            </span>
          </div>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-medium flex items-center gap-1.5 justify-center sm:justify-start">
            <Mail className="w-3.5 h-3.5 text-slate-400" /> {user?.email}
          </p>
          {role === "doctor" && profile.specialty && (
            <p className="text-xs font-semibold text-slate-400 font-mono bg-slate-100 dark:bg-slate-800/80 px-2 py-1 rounded-lg inline-block">{profile.specialty}</p>
          )}
        </div>
      </div>

      {/* 2. Human Component: Smooth Tab Controls Switcher */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-1 overflow-x-auto pb-px">
        <button
          type="button"
          onClick={() => setActiveTab("personal")}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 transition-all shrink-0 ${activeTab === "personal" ? "border-primary text-primary" : "border-transparent text-slate-400 hover:text-slate-600"}`}
        >
          <UserCheck className="w-4 h-4" /> Personal info
        </button>
        {role === "doctor" && (
          <button
            type="button"
            onClick={() => setActiveTab("professional")}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold border-b-2 transition-all shrink-0 ${activeTab === "professional" ? "border-primary text-primary" : "border-transparent text-slate-400 hover:text-slate-600"}`}
          >
            <Briefcase className="w-4 h-4" /> Professional info
          </button>
        )}
       
      </div>

      {/* 3. Form Core Logic Container layout */}
      <form onSubmit={save} className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        
        {/* Tab 1: Personal Coordinates info matrix */}
        {activeTab === "personal" && (
          <div className="space-y-6 animate-in fade-in-40 duration-200">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Personal Credentials</h3>
              <p className="text-xs text-slate-400">Manage basic core records identity details.</p>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Full Legal Name *</Label>
                <Input name="full_name" defaultValue={profile.full_name ?? ""} required className="rounded-xl border-slate-200 dark:border-slate-800" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Active Phone Number</Label>
                <Input name="phone" placeholder="+1 (555) 000-0000" defaultValue={profile.phone ?? ""} className="rounded-xl border-slate-200 dark:border-slate-800" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Date of Birth</Label>
                <Input name="date_of_birth" type="date" defaultValue={profile.date_of_birth ?? ""} className="rounded-xl border-slate-200 dark:border-slate-800" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Gender Demographics</Label>
                <select name="gender" className="flex h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-background px-3 py-2 text-sm focus:ring-1 focus:ring-primary outline-none" defaultValue={profile.gender ?? ""}>
                  <option value="">Select gender parameters...</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Physical Address Location</Label>
              <Textarea name="address" placeholder="Street layout details, Postal indexing, State" defaultValue={profile.address ?? ""} rows={3} className="rounded-xl border-slate-200 dark:border-slate-800 resize-none" />
            </div>
          </div>
        )}

        {/* Tab 2: Professional Metadata credentials (Doctor Only) */}
        {activeTab === "professional" && role === "doctor" && (
          <div className="space-y-6 animate-in fade-in-40 duration-200">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Medical Qualifications</h3>
              <p className="text-xs text-slate-400">Setup your physical clinic parameters and license validation details.</p>
            </div>
            
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Clinical Specialty</Label>
                <Input name="specialty" placeholder="e.g. Pediatrics Neurology" defaultValue={profile.specialty ?? ""} className="rounded-xl border-slate-200 dark:border-slate-800" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Medical License ID</Label>
                <Input name="license_number" placeholder="LIC-9920391-USA" defaultValue={profile.license_number ?? ""} className="rounded-xl border-slate-200 dark:border-slate-800" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Years of Practice Experience</Label>
                <Input type="number" name="years_of_experience" placeholder="10" defaultValue={profile.years_of_experience ?? ""} className="rounded-xl border-slate-200 dark:border-slate-800" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Standard Consultation Fee ($)</Label>
                <Input type="number" name="consultation_fee" placeholder="150" defaultValue={profile.consultation_fee ?? ""} className="rounded-xl border-slate-200 dark:border-slate-800" />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Education & Academic Qualifications (one per line)</Label>
              <Textarea 
                name="education" 
                defaultValue={educationValue} 
                rows={4} 
                className="rounded-xl border-slate-200 dark:border-slate-800 font-mono text-xs p-3"
                placeholder="e.g. MD in Cardiology - Faculty of Medicine&#10;Fellowship in Cardiovascular Diseases"
              />
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold uppercase text-slate-400 tracking-wider">Weekly Working Hours Slots Template</Label>
              <Input 
                name="working_hours" 
                defaultValue={profile.working_hours ?? ""} 
                className="rounded-xl border-slate-200 dark:border-slate-800"
                placeholder="e.g. Mon-Fri 9AM-6PM, Sat 10AM-2PM"
              />
            </div>
          </div>
        )}

        {/* Tab 3: System localization preferences */}
       

        {/* Form Interactive Trigger footer action board */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
          <Button type="submit" disabled={saving} className="w-full sm:w-auto px-6 py-5 rounded-xl shadow-elegant font-bold text-sm bg-primary text-white transition-all hover:opacity-95">
            {saving ? (
              <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Committing Changes...</span>
            ) : "Save all changes"}
          </Button>
        </div>
      </form>
    </div>
  );
}