export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      appointments: {
        Row: {
          created_at: string
          created_by: string | null
          duration_minutes: number
          id: string
          notes: string | null
          patient_id: string
          reason: string | null
          scheduled_at: string
          status: string
          updated_at: string
          cancelled_at: string | null
          cancelled_reason: string | null
          checked_in_at: string | null
          started_at: string | null
          completed_at: string | null
          reminder_sent: boolean | null
          is_recurring: boolean | null
          recurring_pattern: string | null
          waiting_time_minutes: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          notes?: string | null
          patient_id: string
          reason?: string | null
          scheduled_at: string
          status?: string
          updated_at?: string
          cancelled_at?: string | null
          cancelled_reason?: string | null
          checked_in_at?: string | null
          started_at?: string | null
          completed_at?: string | null
          reminder_sent?: boolean | null
          is_recurring?: boolean | null
          recurring_pattern?: string | null
          waiting_time_minutes?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          duration_minutes?: number
          id?: string
          notes?: string | null
          patient_id?: string
          reason?: string | null
          scheduled_at?: string
          status?: string
          updated_at?: string
          cancelled_at?: string | null
          cancelled_reason?: string | null
          checked_in_at?: string | null
          started_at?: string | null
          completed_at?: string | null
          reminder_sent?: boolean | null
          is_recurring?: boolean | null
          recurring_pattern?: string | null
          waiting_time_minutes?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      medical_records: {
        Row: {
          appointment_id: string | null
          complaint: string | null
          created_at: string
          created_by: string | null
          diagnosis: string | null
          id: string
          notes: string | null
          patient_id: string
          treatment: string | null
          visit_date: string
          vital_signs: Json | null
          attachments: Json | null
          follow_up_date: string | null
          is_deleted: boolean | null
        }
        Insert: {
          appointment_id?: string | null
          complaint?: string | null
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          treatment?: string | null
          visit_date?: string
          vital_signs?: Json | null
          attachments?: Json | null
          follow_up_date?: string | null
          is_deleted?: boolean | null
        }
        Update: {
          appointment_id?: string | null
          complaint?: string | null
          created_at?: string
          created_by?: string | null
          diagnosis?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          treatment?: string | null
          visit_date?: string
          vital_signs?: Json | null
          attachments?: Json | null
          follow_up_date?: string | null
          is_deleted?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "medical_records_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "medical_records_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          allergies: string | null
          blood_type: string | null
          created_at: string
          created_by: string | null
          date_of_birth: string | null
          email: string | null
          emergency_contact: string | null
          full_name: string
          gender: string | null
          id: string
          medical_history: string | null
          medical_record_number: string
          phone: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string | null
          allergies?: string | null
          blood_type?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name: string
          gender?: string | null
          id?: string
          medical_history?: string | null
          medical_record_number?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string | null
          allergies?: string | null
          blood_type?: string | null
          created_at?: string
          created_by?: string | null
          date_of_birth?: string | null
          email?: string | null
          emergency_contact?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          medical_history?: string | null
          medical_record_number?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      patient_medical_history: {
        Row: {
          id: string
          patient_id: string
          blood_type: string | null
          allergies: string | null
          chronic_conditions: string | null
          medical_history: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relation: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          patient_id: string
          blood_type?: string | null
          allergies?: string | null
          chronic_conditions?: string | null
          medical_history?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          patient_id?: string
          blood_type?: string | null
          allergies?: string | null
          chronic_conditions?: string | null
          medical_history?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "patient_medical_history_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          }
        ]
      }
      prescriptions: {
        Row: {
          appointment_id: string | null
          diagnosis: string | null
          id: string
          instructions: string | null
          issued_at: string
          issued_by: string | null
          medications: Json
          patient_id: string
          status: string | null
          is_deleted: boolean | null
          deleted_at: string | null
          refill_count: number | null
          max_refills: number | null
        }
        Insert: {
          appointment_id?: string | null
          diagnosis?: string | null
          id?: string
          instructions?: string | null
          issued_at?: string
          issued_by?: string | null
          medications?: Json
          patient_id: string
          status?: string | null
          is_deleted?: boolean | null
          deleted_at?: string | null
          refill_count?: number | null
          max_refills?: number | null
        }
        Update: {
          appointment_id?: string | null
          diagnosis?: string | null
          id?: string
          instructions?: string | null
          issued_at?: string
          issued_by?: string | null
          medications?: Json
          patient_id?: string
          status?: string | null
          is_deleted?: boolean | null
          deleted_at?: string | null
          refill_count?: number | null
          max_refills?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          created_at: string
          date_of_birth: string | null
          full_name: string
          gender: string | null
          id: string
          phone: string | null
          updated_at: string
          email: string | null
          profile_picture_url: string | null
          blood_type: string | null
          allergies: Json | null
          chronic_conditions: Json | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relation: string | null
          specialty: string | null
          license_number: string | null
          years_of_experience: number | null
          education: Json | null
          consultation_fee: number | null
          working_hours: Json | null
          language_preference: string | null
          theme_preference: string | null
          notification_settings: Json | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string
          gender?: string | null
          id: string
          phone?: string | null
          updated_at?: string
          email?: string | null
          profile_picture_url?: string | null
          blood_type?: string | null
          allergies?: Json | null
          chronic_conditions?: Json | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          specialty?: string | null
          license_number?: string | null
          years_of_experience?: number | null
          education?: Json | null
          consultation_fee?: number | null
          working_hours?: Json | null
          language_preference?: string | null
          theme_preference?: string | null
          notification_settings?: Json | null
        }
        Update: {
          address?: string | null
          created_at?: string
          date_of_birth?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          email?: string | null
          profile_picture_url?: string | null
          blood_type?: string | null
          allergies?: Json | null
          chronic_conditions?: Json | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relation?: string | null
          specialty?: string | null
          license_number?: string | null
          years_of_experience?: number | null
          education?: Json | null
          consultation_fee?: number | null
          working_hours?: Json | null
          language_preference?: string | null
          theme_preference?: string | null
          notification_settings?: Json | null
        }
        Relationships: []
      }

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
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      app_role: "doctor" | "nurse" | "patient"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
  | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
  : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
    DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
  ? R
  : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
    DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] &
    DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
  ? R
  : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema["Tables"]
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Insert: infer I
  }
  ? I
  : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Insert: infer I
  }
  ? I
  : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
  | keyof DefaultSchema["Tables"]
  | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
    Update: infer U
  }
  ? U
  : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
    Update: infer U
  }
  ? U
  : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
  | keyof DefaultSchema["Enums"]
  | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
  | keyof DefaultSchema["CompositeTypes"]
  | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["doctor", "nurse", "patient"],
    },
  },
} as const
