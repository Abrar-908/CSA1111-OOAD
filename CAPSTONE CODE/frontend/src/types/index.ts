export type UserRole = 'patient' | 'doctor' | 'admin';

export type PriorityLevel = 'Emergency' | 'High Priority' | 'Normal Priority';

export type AppointmentStatus =
  | 'Pending'
  | 'Confirmed'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled'
  | 'No Show';

export type ConsultationStatus =
  | 'Waiting'
  | 'Called'
  | 'In Consultation'
  | 'Completed'
  | 'Skipped'
  | 'Cancelled';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  patient_id?: number;
  doctor_id?: number;
  gender?: string;
  date_of_birth?: string;
  address?: string;
  emergency_contact?: string;
  blood_group?: string;
  specialization_id?: number;
  specialization_name?: string;
  qualification?: string;
  experience?: number;
  consultation_duration?: number;
  max_daily_appointments?: number;
  availability_status?: string;
}

export interface Specialization {
  specialization_id: number;
  specialization_name: string;
  description?: string;
}

export interface Doctor {
  doctor_id: number;
  user_id: number;
  name: string;
  email: string;
  phone: string;
  specialization_id: number;
  specialization_name?: string;
  qualification: string;
  experience: number;
  consultation_duration: number;
  max_daily_appointments: number;
  availability_status: string;
  is_active: boolean;
}

export interface DoctorAvailability {
  availability_id: number;
  doctor_id: number;
  available_date: string;
  start_time: string;
  end_time: string;
  slot_duration: number;
  is_available: boolean;
}

export interface Patient {
  patient_id: number;
  user_id: number;
  name: string;
  email: string;
  phone: string;
  gender: string;
  date_of_birth?: string;
  address?: string;
  emergency_contact?: string;
  blood_group?: string;
  is_active: boolean;
  created_at: string;
}

export interface Appointment {
  appointment_id: number;
  patient_id: number;
  patient_name?: string;
  patient_phone?: string;
  doctor_id: number;
  doctor_name?: string;
  specialization_name?: string;
  appointment_date: string;
  appointment_time: string;
  priority_level: PriorityLevel;
  appointment_status: AppointmentStatus;
  consultation_status: ConsultationStatus;
  reason?: string;
  token_number?: string;
  queue_position?: number;
  created_at: string;
}

export interface QueueEntry {
  queue_id: number;
  appointment_id: number;
  doctor_id: number;
  doctor_name?: string;
  patient_id: number;
  patient_name?: string;
  appointment_date: string;
  appointment_time: string;
  token_number: string;
  queue_position: number;
  priority_level: PriorityLevel;
  queue_status: ConsultationStatus;
  estimated_waiting_time: number;
  called_at?: string;
  completed_at?: string;
}

export interface NotificationItem {
  notification_id: number;
  user_id: number;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

export interface DashboardOverview {
  total_patients: number;
  total_doctors: number;
  todays_appointments: number;
  completed_appointments: number;
  pending_appointments: number;
  cancelled_appointments: number;
  currently_waiting: number;
  avg_waiting_time: number;
  available_doctors: number;
}
