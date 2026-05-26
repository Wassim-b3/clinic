-- Phase 2 Feature Expansion Migration

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'admin';

-- Profiles: Add new fields
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS profile_picture_url TEXT,
ADD COLUMN IF NOT EXISTS language_preference TEXT DEFAULT 'en',
ADD COLUMN IF NOT EXISTS theme_preference TEXT DEFAULT 'system',
ADD COLUMN IF NOT EXISTS notification_settings JSONB DEFAULT '{"email": true, "sms": false, "in_app": true}'::jsonb,
ADD COLUMN IF NOT EXISTS specialty TEXT,
ADD COLUMN IF NOT EXISTS license_number TEXT,
ADD COLUMN IF NOT EXISTS years_of_experience INT,
ADD COLUMN IF NOT EXISTS education JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS consultation_fee NUMERIC,
ADD COLUMN IF NOT EXISTS working_hours JSONB DEFAULT '{}'::jsonb;

-- Patients: Add new fields
ALTER TABLE public.patients
ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT,
ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT,
ADD COLUMN IF NOT EXISTS emergency_contact_relation TEXT,
ADD COLUMN IF NOT EXISTS chronic_conditions TEXT[] DEFAULT '{}';

-- Prescriptions
ALTER TABLE public.prescriptions 
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active',
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS refill_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS max_refills INT DEFAULT 0;

-- Refill Requests
CREATE TABLE IF NOT EXISTS public.refill_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    prescription_id UUID REFERENCES public.prescriptions(id) ON DELETE CASCADE,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending',
    requested_at TIMESTAMPTZ DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.refill_requests ENABLE ROW LEVEL SECURITY;

-- Medical Records
ALTER TABLE public.medical_records 
ADD COLUMN IF NOT EXISTS vital_signs JSONB DEFAULT '{}'::jsonb,
ADD COLUMN IF NOT EXISTS attachments JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS follow_up_date DATE,
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE;

-- Medical Attachments
CREATE TABLE IF NOT EXISTS public.medical_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    record_id UUID REFERENCES public.medical_records(id) ON DELETE CASCADE,
    file_url TEXT NOT NULL,
    file_name TEXT,
    file_type TEXT,
    uploaded_by UUID REFERENCES auth.users(id),
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.medical_attachments ENABLE ROW LEVEL SECURITY;

-- Appointments
ALTER TABLE public.appointments 
ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS cancelled_reason TEXT,
ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS started_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS recurring_pattern TEXT,
ADD COLUMN IF NOT EXISTS waiting_time_minutes INT;

-- Appointment Logs
CREATE TABLE IF NOT EXISTS public.appointment_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE,
    changed_by UUID REFERENCES auth.users(id),
    old_status TEXT,
    new_status TEXT,
    note TEXT,
    changed_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.appointment_logs ENABLE ROW LEVEL SECURITY;

-- Notifications
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT CHECK (type IN ('appointment', 'prescription', 'reminder', 'system', 'message')),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    data JSONB,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    read_at TIMESTAMPTZ
);
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

-- Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    action TEXT NOT NULL,
    table_name TEXT,
    record_id UUID,
    old_data JSONB,
    new_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Enable Supabase Realtime for appointments (already exists, just making sure)
ALTER TABLE public.appointments REPLICA IDENTITY FULL;

-- Publications (for realtime)
DROP PUBLICATION IF EXISTS supabase_realtime CASCADE;
CREATE PUBLICATION supabase_realtime FOR TABLE public.notifications, public.appointments;

-- ----------------------------------------------------------------------------------
-- RLS POLICIES
-- ----------------------------------------------------------------------------------

-- Refill Requests
CREATE POLICY "Patients can view own refill requests" ON public.refill_requests FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.user_id = auth.uid()));
CREATE POLICY "Patients can create own refill requests" ON public.refill_requests FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.patients p WHERE p.id = patient_id AND p.user_id = auth.uid()));
CREATE POLICY "Staff can view all refill requests" ON public.refill_requests FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Doctors can manage refill requests" ON public.refill_requests FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'doctor')) WITH CHECK (public.has_role(auth.uid(), 'doctor'));

-- Medical Attachments
CREATE POLICY "Patients view own medical attachments" ON public.medical_attachments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.medical_records mr JOIN public.patients p ON p.id = mr.patient_id WHERE mr.id = record_id AND p.user_id = auth.uid()));
CREATE POLICY "Doctors view all medical attachments" ON public.medical_attachments FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'doctor') OR public.has_role(auth.uid(), 'nurse'));
CREATE POLICY "Doctors insert medical attachments" ON public.medical_attachments FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'doctor') OR public.has_role(auth.uid(), 'nurse'));
CREATE POLICY "Doctors update/delete medical attachments" ON public.medical_attachments FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'doctor') OR public.has_role(auth.uid(), 'nurse'));
CREATE POLICY "Doctors delete medical attachments" ON public.medical_attachments FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'doctor') OR public.has_role(auth.uid(), 'nurse'));

-- Appointment Logs
CREATE POLICY "Staff can view appointment logs" ON public.appointment_logs FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Staff can insert appointment logs" ON public.appointment_logs FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));

-- Notifications
CREATE POLICY "Users view own notifications" ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users update own notifications" ON public.notifications FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "System/staff can insert notifications" ON public.notifications FOR INSERT TO authenticated WITH CHECK (true); -- Anyone authenticated can potentially trigger a notification (e.g. patient booking appt triggers notif for doctor)

-- Audit Logs
CREATE POLICY "Admin can view audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'doctor'));
CREATE POLICY "Anyone can insert audit logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (true);

-- ----------------------------------------------------------------------------------
-- STORAGE BUCKETS
-- ----------------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public) VALUES ('medical_attachments', 'medical_attachments', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('profile_avatars', 'profile_avatars', true) ON CONFLICT (id) DO NOTHING;

-- Policies for medical_attachments
CREATE POLICY "Patients view own attachments" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'medical_attachments' AND (EXISTS (SELECT 1 FROM public.medical_attachments ma JOIN public.medical_records mr ON mr.id = ma.record_id JOIN public.patients p ON p.id = mr.patient_id WHERE p.user_id = auth.uid() AND ma.file_name = storage.objects.name)));
CREATE POLICY "Staff manage attachments" ON storage.objects FOR ALL TO authenticated USING (bucket_id = 'medical_attachments' AND public.is_staff(auth.uid())) WITH CHECK (bucket_id = 'medical_attachments' AND public.is_staff(auth.uid()));

-- Policies for profile_avatars (public read, own update)
CREATE POLICY "Avatars are publicly accessible" ON storage.objects FOR SELECT USING (bucket_id = 'profile_avatars');
CREATE POLICY "Users can upload their own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'profile_avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can update their own avatar" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'profile_avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Users can delete their own avatar" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'profile_avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
