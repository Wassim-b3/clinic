export type WorkingHours = {
  [day: string]: { start: string; end: string; isOpen: boolean };
};

export type NotificationSettings = {
  email: boolean;
  sms: boolean;
  in_app: boolean;
};

export interface CompleteProfile {
  // Personal Info
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string | Date;
  gender: 'male' | 'female' | 'other' | string;
  address: string;
  profile_picture_url: string;

  // Medical (Patient only)
  blood_type: 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-' | string;
  allergies: string[];
  chronic_conditions: string[];
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relation: string;

  // Professional (Doctor only)
  specialty: string;
  license_number: string;
  years_of_experience: number;
  education: string[];
  consultation_fee: number;
  working_hours: WorkingHours;

  // System
  language_preference: string;
  theme_preference: 'light' | 'dark' | 'system';
  notification_settings: NotificationSettings;
}

export interface AdminDashFeatures {
  // We will define specific props when using recharts
  revenue_chart: any; // Real data
  appointments_trend: any;
  patient_growth: any;
  doctor_workload: any;

  // Reports
  generate_report(params: ReportParams): Promise<Report>;
  export_to_csv(table_name: string): void;
  export_to_pdf(report_id: string): void;

  // System
  view_audit_logs(filters: LogFilters): Log[];
  manage_backups(): Backup[];
  system_health_check(): HealthStatus;
}

export type ReportParams = {
  startDate: string;
  endDate: string;
  type: string;
};

export type Report = {
  id: string;
  url: string;
};

export type LogFilters = {
  action?: string;
  userId?: string;
  startDate?: string;
  endDate?: string;
};

export type Log = {
  id: string;
  message: string;
  timestamp: string;
};

export type Backup = {
  id: string;
  date: string;
  size: string;
  status: string;
};

export type HealthStatus = {
  status: 'healthy' | 'degraded' | 'down';
  components: Record<string, string>;
};

export type AuditAction =
  | 'PRESCRIPTION_CREATE'
  | 'PRESCRIPTION_UPDATE'
  | 'PRESCRIPTION_DELETE'
  | 'PRESCRIPTION_VIEW'
  | 'PRESCRIPTION_PRINT'
  | 'PRESCRIPTION_RENEW'
  | 'MEDICAL_RECORD_CREATE'
  | 'MEDICAL_RECORD_UPDATE'
  | 'MEDICAL_RECORD_DELETE'
  | 'MEDICAL_RECORD_VIEW'
  | 'MEDICAL_RECORD_PRINT'
  | 'APPOINTMENT_CREATE'
  | 'APPOINTMENT_UPDATE'
  | 'APPOINTMENT_CANCEL'
  | 'APPOINTMENT_RESCHEDULE'
  | 'APPOINTMENT_CHECKIN'
  | 'PATIENT_VIEW'
  | 'PATIENT_SEARCH'
  | 'PROFILE_UPDATE'
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'EXPORT_DATA'
  | 'PRINT_DOCUMENT';

export const UPLOAD_CONSTRAINTS = {
  medical_attachments: {
    maxSize: 10 * 1024 * 1024, // 10MB
    allowedTypes: [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    maxFiles: 20,
  },
  profile_avatars: {
    maxSize: 2 * 1024 * 1024, // 2MB
    allowedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    dimensions: { width: 200, height: 200 },
  },
};

export type VitalSignName =
  | 'blood_pressure_systolic'
  | 'blood_pressure_diastolic'
  | 'heart_rate'
  | 'temperature_f'
  | 'temperature_c'
  | 'respiratory_rate'
  | 'spo2'
  | 'bmi';
