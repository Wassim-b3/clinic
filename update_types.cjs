const fs = require('fs');
let content = fs.readFileSync('src/integrations/supabase/types.ts', 'utf8');

content = content.replace(
  'duration_minutes: number\n          id: string\n          notes: string | null\n          patient_id: string\n          reason: string | null\n          scheduled_at: string\n          status: string\n          updated_at: string\n        }',
  'duration_minutes: number\n          id: string\n          notes: string | null\n          patient_id: string\n          reason: string | null\n          scheduled_at: string\n          status: string\n          updated_at: string\n          cancelled_at: string | null\n          cancelled_reason: string | null\n          checked_in_at: string | null\n          started_at: string | null\n          completed_at: string | null\n          reminder_sent: boolean | null\n          is_recurring: boolean | null\n          recurring_pattern: string | null\n          waiting_time_minutes: number | null\n        }'
);

content = content.replace(
  'duration_minutes?: number\n          id?: string\n          notes?: string | null\n          patient_id: string\n          reason?: string | null\n          scheduled_at: string\n          status?: string\n          updated_at?: string\n        }',
  'duration_minutes?: number\n          id?: string\n          notes?: string | null\n          patient_id: string\n          reason?: string | null\n          scheduled_at: string\n          status?: string\n          updated_at?: string\n          cancelled_at?: string | null\n          cancelled_reason?: string | null\n          checked_in_at?: string | null\n          started_at?: string | null\n          completed_at?: string | null\n          reminder_sent?: boolean | null\n          is_recurring?: boolean | null\n          recurring_pattern?: string | null\n          waiting_time_minutes?: number | null\n        }'
);

content = content.replace(
  'duration_minutes?: number\n          id?: string\n          notes?: string | null\n          patient_id?: string\n          reason?: string | null\n          scheduled_at?: string\n          status?: string\n          updated_at?: string\n        }',
  'duration_minutes?: number\n          id?: string\n          notes?: string | null\n          patient_id?: string\n          reason?: string | null\n          scheduled_at?: string\n          status?: string\n          updated_at?: string\n          cancelled_at?: string | null\n          cancelled_reason?: string | null\n          checked_in_at?: string | null\n          started_at?: string | null\n          completed_at?: string | null\n          reminder_sent?: boolean | null\n          is_recurring?: boolean | null\n          recurring_pattern?: string | null\n          waiting_time_minutes?: number | null\n        }'
);

content = content.replace(
  'treatment: string | null\n          visit_date: string\n        }',
  'treatment: string | null\n          visit_date: string\n          vital_signs: Json | null\n          attachments: Json | null\n          follow_up_date: string | null\n          is_deleted: boolean | null\n        }'
);
content = content.replace(
  'treatment?: string | null\n          visit_date?: string\n        }',
  'treatment?: string | null\n          visit_date?: string\n          vital_signs?: Json | null\n          attachments?: Json | null\n          follow_up_date?: string | null\n          is_deleted?: boolean | null\n        }'
);
content = content.replace(
  'treatment?: string | null\n          visit_date?: string\n        }',
  'treatment?: string | null\n          visit_date?: string\n          vital_signs?: Json | null\n          attachments?: Json | null\n          follow_up_date?: string | null\n          is_deleted?: boolean | null\n        }'
);

content = content.replace(
  'medications: Json\n          patient_id: string\n        }',
  'medications: Json\n          patient_id: string\n          status: string | null\n          is_deleted: boolean | null\n          deleted_at: string | null\n          refill_count: number | null\n          max_refills: number | null\n        }'
);
content = content.replace(
  'medications?: Json\n          patient_id: string\n        }',
  'medications?: Json\n          patient_id: string\n          status?: string | null\n          is_deleted?: boolean | null\n          deleted_at?: string | null\n          refill_count?: number | null\n          max_refills?: number | null\n        }'
);
content = content.replace(
  'medications?: Json\n          patient_id?: string\n        }',
  'medications?: Json\n          patient_id?: string\n          status?: string | null\n          is_deleted?: boolean | null\n          deleted_at?: string | null\n          refill_count?: number | null\n          max_refills?: number | null\n        }'
);

content = content.replace(
  'phone: string | null\n          updated_at: string\n        }',
  'phone: string | null\n          updated_at: string\n          email: string | null\n          profile_picture_url: string | null\n          blood_type: string | null\n          allergies: Json | null\n          chronic_conditions: Json | null\n          emergency_contact_name: string | null\n          emergency_contact_phone: string | null\n          emergency_contact_relation: string | null\n          specialty: string | null\n          license_number: string | null\n          years_of_experience: number | null\n          education: Json | null\n          consultation_fee: number | null\n          working_hours: Json | null\n          language_preference: string | null\n          theme_preference: string | null\n          notification_settings: Json | null\n        }'
);
content = content.replace(
  'phone?: string | null\n          updated_at?: string\n        }',
  'phone?: string | null\n          updated_at?: string\n          email?: string | null\n          profile_picture_url?: string | null\n          blood_type?: string | null\n          allergies?: Json | null\n          chronic_conditions?: Json | null\n          emergency_contact_name?: string | null\n          emergency_contact_phone?: string | null\n          emergency_contact_relation?: string | null\n          specialty?: string | null\n          license_number?: string | null\n          years_of_experience?: number | null\n          education?: Json | null\n          consultation_fee?: number | null\n          working_hours?: Json | null\n          language_preference?: string | null\n          theme_preference?: string | null\n          notification_settings?: Json | null\n        }'
);
content = content.replace(
  'phone?: string | null\n          updated_at?: string\n        }',
  'phone?: string | null\n          updated_at?: string\n          email?: string | null\n          profile_picture_url?: string | null\n          blood_type?: string | null\n          allergies?: Json | null\n          chronic_conditions?: Json | null\n          emergency_contact_name?: string | null\n          emergency_contact_phone?: string | null\n          emergency_contact_relation?: string | null\n          specialty?: string | null\n          license_number?: string | null\n          years_of_experience?: number | null\n          education?: Json | null\n          consultation_fee?: number | null\n          working_hours?: Json | null\n          language_preference?: string | null\n          theme_preference?: string | null\n          notification_settings?: Json | null\n        }'
);

const newTables = `
      refill_requests: {
        Row: {
          id: string
          prescription_id: string | null
          patient_id: string | null
          status: string | null
          requested_at: string | null
          processed_at: string | null
          notes: string | null
        }
        Insert: {
          id?: string
          prescription_id?: string | null
          patient_id?: string | null
          status?: string | null
          requested_at?: string | null
          processed_at?: string | null
          notes?: string | null
        }
        Update: {
          id?: string
          prescription_id?: string | null
          patient_id?: string | null
          status?: string | null
          requested_at?: string | null
          processed_at?: string | null
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "refill_requests_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refill_requests_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          }
        ]
      }
      medical_attachments: {
        Row: {
          id: string
          record_id: string | null
          file_url: string
          file_name: string | null
          file_type: string | null
          uploaded_by: string | null
          uploaded_at: string | null
        }
        Insert: {
          id?: string
          record_id?: string | null
          file_url: string
          file_name?: string | null
          file_type?: string | null
          uploaded_by?: string | null
          uploaded_at?: string | null
        }
        Update: {
          id?: string
          record_id?: string | null
          file_url?: string
          file_name?: string | null
          file_type?: string | null
          uploaded_by?: string | null
          uploaded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "medical_attachments_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "medical_records"
            referencedColumns: ["id"]
          }
        ]
      }
      appointment_logs: {
        Row: {
          id: string
          appointment_id: string | null
          changed_by: string | null
          old_status: string | null
          new_status: string | null
          note: string | null
          changed_at: string | null
        }
        Insert: {
          id?: string
          appointment_id?: string | null
          changed_by?: string | null
          old_status?: string | null
          new_status?: string | null
          note?: string | null
          changed_at?: string | null
        }
        Update: {
          id?: string
          appointment_id?: string | null
          changed_by?: string | null
          old_status?: string | null
          new_status?: string | null
          note?: string | null
          changed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "appointment_logs_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          }
        ]
      }
      notifications: {
        Row: {
          id: string
          user_id: string | null
          type: string | null
          title: string
          body: string
          data: Json | null
          is_read: boolean | null
          created_at: string | null
          read_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          type?: string | null
          title: string
          body: string
          data?: Json | null
          is_read?: boolean | null
          created_at?: string | null
          read_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string | null
          type?: string | null
          title?: string
          body?: string
          data?: Json | null
          is_read?: boolean | null
          created_at?: string | null
          read_at?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          id: string
          user_id: string | null
          action: string
          table_name: string | null
          record_id: string | null
          old_data: Json | null
          new_data: Json | null
          ip_address: string | null
          user_agent: string | null
          created_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          action: string
          table_name?: string | null
          record_id?: string | null
          old_data?: Json | null
          new_data?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string | null
          action?: string
          table_name?: string | null
          record_id?: string | null
          old_data?: Json | null
          new_data?: Json | null
          ip_address?: string | null
          user_agent?: string | null
          created_at?: string | null
        }
        Relationships: []
      }`;

content = content.replace('user_roles: {', newTables + '\\n      user_roles: {');

fs.writeFileSync('src/integrations/supabase/types.ts', content);
console.log('Types updated successfully');
