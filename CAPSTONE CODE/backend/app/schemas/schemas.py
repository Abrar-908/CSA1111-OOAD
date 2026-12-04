from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List, Any
from datetime import datetime, date, time
from app.models.models import RoleEnum, PriorityEnum, AppointmentStatusEnum, ConsultationStatusEnum


# --- Auth & User Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    user_id: int
    name: str
    email: str


class TokenData(BaseModel):
    sub: Optional[str] = None
    role: Optional[str] = None


class UserBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    phone: str = Field(..., min_length=7, max_length=20)


class UserCreate(UserBase):
    password: str = Field(..., min_length=6)
    role: Optional[str] = RoleEnum.PATIENT.value


class UserLogin(BaseModel):
    email: str = Field(..., min_length=3, max_length=150)
    password: str


class UserOut(UserBase):
    id: int
    role: str
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Patient & User Registration Schemas ---
class PatientRegistration(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6)
    phone: str = Field(..., min_length=7, max_length=20)
    role: Optional[str] = RoleEnum.PATIENT.value

    # Patient details
    gender: Optional[str] = "Male"
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    emergency_contact: Optional[str] = None
    blood_group: Optional[str] = None

    # Doctor details (when role == 'doctor')
    specialization_id: Optional[int] = None
    qualification: Optional[str] = None
    experience: Optional[int] = 0
    consultation_duration: Optional[int] = 15
    max_daily_appointments: Optional[int] = 20


class PatientUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    gender: Optional[str] = None
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    emergency_contact: Optional[str] = None
    blood_group: Optional[str] = None


class PatientOut(BaseModel):
    patient_id: int
    user_id: int
    name: str
    email: str
    phone: str
    gender: str
    date_of_birth: Optional[date] = None
    address: Optional[str] = None
    emergency_contact: Optional[str] = None
    blood_group: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Specialization Schemas ---
class SpecializationCreate(BaseModel):
    specialization_name: str
    description: Optional[str] = None


class SpecializationOut(BaseModel):
    specialization_id: int
    specialization_name: str
    description: Optional[str] = None

    class Config:
        from_attributes = True


# --- Doctor Schemas ---
class DoctorCreate(BaseModel):
    name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=5, max_length=150)
    password: str = Field(..., min_length=6)
    phone: str
    specialization_id: int
    qualification: str
    experience: int = Field(0, ge=0)
    consultation_duration: int = Field(15, ge=5, le=120)
    max_daily_appointments: int = Field(20, ge=1, le=100)
    availability_status: Optional[str] = "Available"


class DoctorUpdate(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    specialization_id: Optional[int] = None
    qualification: Optional[str] = None
    experience: Optional[int] = None
    consultation_duration: Optional[int] = None
    max_daily_appointments: Optional[int] = None
    availability_status: Optional[str] = None
    is_active: Optional[bool] = None


class DoctorOut(BaseModel):
    doctor_id: int
    user_id: int
    name: str
    email: str
    phone: str
    specialization_id: int
    specialization_name: Optional[str] = None
    qualification: str
    experience: int
    consultation_duration: int
    max_daily_appointments: int
    availability_status: str
    is_active: bool

    class Config:
        from_attributes = True


# --- Doctor Availability Schemas ---
class DoctorAvailabilityCreate(BaseModel):
    doctor_id: int
    available_date: date
    start_time: time
    end_time: time
    slot_duration: Optional[int] = 15
    is_available: Optional[bool] = True


class DoctorAvailabilityOut(BaseModel):
    availability_id: int
    doctor_id: int
    available_date: date
    start_time: time
    end_time: time
    slot_duration: int
    is_available: bool

    class Config:
        from_attributes = True


# --- Appointment Schemas ---
class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_date: date
    appointment_time: time
    priority_level: Optional[str] = PriorityEnum.NORMAL.value
    reason: Optional[str] = None


class AppointmentUpdate(BaseModel):
    priority_level: Optional[str] = None
    appointment_status: Optional[str] = None
    consultation_status: Optional[str] = None
    appointment_date: Optional[date] = None
    appointment_time: Optional[time] = None
    reason: Optional[str] = None


class AppointmentOut(BaseModel):
    appointment_id: int
    patient_id: int
    patient_name: Optional[str] = None
    patient_phone: Optional[str] = None
    doctor_id: int
    doctor_name: Optional[str] = None
    specialization_name: Optional[str] = None
    appointment_date: date
    appointment_time: time
    priority_level: str
    appointment_status: str
    consultation_status: str
    reason: Optional[str] = None
    token_number: Optional[str] = None
    queue_position: Optional[int] = None
    created_at: datetime

    class Config:
        from_attributes = True


# --- Queue Schemas ---
class QueueOut(BaseModel):
    queue_id: int
    appointment_id: int
    doctor_id: int
    doctor_name: Optional[str] = None
    patient_id: int
    patient_name: Optional[str] = None
    appointment_date: date
    appointment_time: time
    token_number: str
    queue_position: int
    priority_level: str
    queue_status: str
    estimated_waiting_time: int
    called_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class QueuePriorityUpdate(BaseModel):
    priority_level: str


# --- Consultation Schemas ---
class ConsultationStart(BaseModel):
    appointment_id: int


class ConsultationComplete(BaseModel):
    diagnosis: Optional[str] = None
    prescription: Optional[str] = None
    notes: Optional[str] = None


class ConsultationOut(BaseModel):
    consultation_id: int
    appointment_id: int
    doctor_id: int
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    consultation_status: str
    diagnosis: Optional[str] = None
    prescription: Optional[str] = None
    notes: Optional[str] = None

    class Config:
        from_attributes = True


# --- Notification Schemas ---
class NotificationOut(BaseModel):
    notification_id: int
    user_id: int
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


# --- Analytics & Overview Schemas ---
class DashboardOverview(BaseModel):
    total_patients: int
    total_doctors: int
    todays_appointments: int
    completed_appointments: int
    pending_appointments: int
    cancelled_appointments: int
    currently_waiting: int
    avg_waiting_time: float
    available_doctors: int
