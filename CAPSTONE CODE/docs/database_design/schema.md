# Database Design Documentation

**Course:** CSA1111 – Object Oriented Analysis and Design  
**Institution:** SIMATS / Saveetha School of Engineering  
**Guide:** Alphonsa J  
**Project:** Hospital Appointment and Patient Queue Management System

---

## 1. Entity-Relationship Schema

The database follows a 3rd Normal Form (3NF) relational design.

```
       ┌───────────────┐
       │     USERS     │
       └───────┬───────┘
               │ 1:1
       ┌───────┴───────┐
       │               │
       ▼               ▼
┌─────────────┐ ┌─────────────┐
│  PATIENTS   │ │   DOCTORS   │◄──────┐
└──────┬──────┘ └──────┬──────┘       │ 1:N
       │               │              │
       │ 1:N           │ 1:N          │
       │         ┌─────┴──────────────┴────┐
       │         │   DOCTOR_AVAILABILITY   │
       │         └─────────────────────────┘
       ▼
┌─────────────────────────┐
│       APPOINTMENTS      │
└────────────┬────────────┘
             │ 1:1
       ┌─────┴─────┐
       │           │
       ▼           ▼
┌─────────────┐ ┌─────────────┐
│    QUEUE    │ │CONSULTATIONS│
└─────────────┘ └─────────────┘
```

---

## 2. Table Specifications

### 1. `users`
- `id` (INT, PK, Auto-increment)
- `name` (VARCHAR(120), NOT NULL)
- `email` (VARCHAR(150), UNIQUE, NOT NULL, INDEX)
- `password_hash` (VARCHAR(255), NOT NULL)
- `role` (VARCHAR(20), NOT NULL, 'patient' | 'doctor' | 'admin')
- `phone` (VARCHAR(25), NOT NULL)
- `is_active` (BOOLEAN, DEFAULT TRUE)
- `created_at` (DATETIME, NOT NULL)

### 2. `specializations`
- `specialization_id` (INT, PK, Auto-increment)
- `specialization_name` (VARCHAR(100), UNIQUE, NOT NULL)
- `description` (TEXT)

### 3. `patients`
- `patient_id` (INT, PK, Auto-increment)
- `user_id` (INT, FK -> users.id, UNIQUE, ON DELETE CASCADE)
- `date_of_birth` (DATE)
- `gender` (VARCHAR(20), NOT NULL)
- `address` (TEXT)
- `emergency_contact` (VARCHAR(30))
- `blood_group` (VARCHAR(10))

### 4. `doctors`
- `doctor_id` (INT, PK, Auto-increment)
- `user_id` (INT, FK -> users.id, UNIQUE, ON DELETE CASCADE)
- `specialization_id` (INT, FK -> specializations.specialization_id)
- `qualification` (VARCHAR(150), NOT NULL)
- `experience` (INT, DEFAULT 0)
- `consultation_duration` (INT, DEFAULT 15)
- `max_daily_appointments` (INT, DEFAULT 20)
- `availability_status` (VARCHAR(30), DEFAULT 'Available')

### 5. `doctor_availability`
- `availability_id` (INT, PK, Auto-increment)
- `doctor_id` (INT, FK -> doctors.doctor_id, ON DELETE CASCADE)
- `available_date` (DATE, NOT NULL, INDEX)
- `start_time` (TIME, NOT NULL)
- `end_time` (TIME, NOT NULL)
- `slot_duration` (INT, DEFAULT 15)
- `is_available` (BOOLEAN, DEFAULT TRUE)

### 6. `appointments`
- `appointment_id` (INT, PK, Auto-increment)
- `patient_id` (INT, FK -> patients.patient_id, ON DELETE CASCADE)
- `doctor_id` (INT, FK -> doctors.doctor_id, ON DELETE CASCADE)
- `appointment_date` (DATE, NOT NULL, INDEX)
- `appointment_time` (TIME, NOT NULL)
- `priority_level` (VARCHAR(30), 'Emergency' | 'High Priority' | 'Normal Priority')
- `appointment_status` (VARCHAR(30), 'Pending' | 'Confirmed' | 'In Progress' | 'Completed' | 'Cancelled' | 'No Show')
- `consultation_status` (VARCHAR(30), 'Waiting' | 'Called' | 'In Consultation' | 'Completed' | 'Skipped' | 'Cancelled')
- `reason` (TEXT)
- `created_at` (DATETIME, NOT NULL)

### 7. `queue`
- `queue_id` (INT, PK, Auto-increment)
- `appointment_id` (INT, FK -> appointments.appointment_id, UNIQUE, ON DELETE CASCADE)
- `doctor_id` (INT, FK -> doctors.doctor_id, ON DELETE CASCADE)
- `appointment_date` (DATE, NOT NULL, INDEX)
- `token_number` (VARCHAR(20), NOT NULL)
- `queue_position` (INT, NOT NULL)
- `priority_level` (VARCHAR(30), NOT NULL)
- `queue_status` (VARCHAR(30), NOT NULL)
- `estimated_waiting_time` (INT, DEFAULT 0)
- `called_at` (DATETIME, NULLABLE)
- `completed_at` (DATETIME, NULLABLE)

### 8. `consultations`
- `consultation_id` (INT, PK, Auto-increment)
- `appointment_id` (INT, FK -> appointments.appointment_id, UNIQUE, ON DELETE CASCADE)
- `doctor_id` (INT, FK -> doctors.doctor_id, ON DELETE CASCADE)
- `start_time` (DATETIME, NULLABLE)
- `end_time` (DATETIME, NULLABLE)
- `consultation_status` (VARCHAR(30), NOT NULL)
- `diagnosis` (TEXT)
- `prescription` (TEXT)
- `notes` (TEXT)

### 9. `notifications`
- `notification_id` (INT, PK, Auto-increment)
- `user_id` (INT, FK -> users.id, ON DELETE CASCADE, INDEX)
- `title` (VARCHAR(150), NOT NULL)
- `message` (TEXT, NOT NULL)
- `notification_type` (VARCHAR(50), NOT NULL)
- `is_read` (BOOLEAN, DEFAULT FALSE)
- `created_at` (DATETIME, NOT NULL)

### 10. `audit_logs`
- `log_id` (INT, PK, Auto-increment)
- `user_id` (INT, FK -> users.id, NULLABLE)
- `action` (VARCHAR(100), NOT NULL)
- `entity_type` (VARCHAR(50), NOT NULL)
- `entity_id` (INT, NOT NULL)
- `details` (TEXT)
- `created_at` (DATETIME, NOT NULL)
