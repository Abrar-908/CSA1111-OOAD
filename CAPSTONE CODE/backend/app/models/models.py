import enum
from datetime import datetime, date, time
from sqlalchemy import (
    Column, Integer, String, Text, Boolean, DateTime, Date, Time,
    ForeignKey, Enum, Float
)
from sqlalchemy.orm import relationship
from app.database.session import Base


class RoleEnum(str, enum.Enum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"


class PriorityEnum(str, enum.Enum):
    EMERGENCY = "Emergency"
    HIGH = "High Priority"
    NORMAL = "Normal Priority"


class AppointmentStatusEnum(str, enum.Enum):
    PENDING = "Pending"
    CONFIRMED = "Confirmed"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"
    CANCELLED = "Cancelled"
    NO_SHOW = "No Show"


class ConsultationStatusEnum(str, enum.Enum):
    WAITING = "Waiting"
    CALLED = "Called"
    IN_CONSULTATION = "In Consultation"
    COMPLETED = "Completed"
    SKIPPED = "Skipped"
    CANCELLED = "Cancelled"


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(120), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default=RoleEnum.PATIENT.value)
    phone = Column(String(25), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    patient_profile = relationship("Patient", back_populates="user", uselist=False, cascade="all, delete-orphan")
    doctor_profile = relationship("Doctor", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="user")


class Specialization(Base):
    __tablename__ = "specializations"

    specialization_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    specialization_name = Column(String(100), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)

    doctors = relationship("Doctor", back_populates="specialization")


class Patient(Base):
    __tablename__ = "patients"

    patient_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(20), nullable=False)
    address = Column(Text, nullable=True)
    emergency_contact = Column(String(30), nullable=True)
    blood_group = Column(String(10), nullable=True)

    user = relationship("User", back_populates="patient_profile")
    appointments = relationship("Appointment", back_populates="patient", cascade="all, delete-orphan")


class Doctor(Base):
    __tablename__ = "doctors"

    doctor_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    specialization_id = Column(Integer, ForeignKey("specializations.specialization_id"), nullable=False)
    qualification = Column(String(150), nullable=False)
    experience = Column(Integer, default=0, nullable=False)  # years
    consultation_duration = Column(Integer, default=15, nullable=False)  # minutes
    max_daily_appointments = Column(Integer, default=20, nullable=False)
    availability_status = Column(String(30), default="Available", nullable=False)

    user = relationship("User", back_populates="doctor_profile")
    specialization = relationship("Specialization", back_populates="doctors")
    availabilities = relationship("DoctorAvailability", back_populates="doctor", cascade="all, delete-orphan")
    appointments = relationship("Appointment", back_populates="doctor")
    queues = relationship("Queue", back_populates="doctor")
    consultations = relationship("Consultation", back_populates="doctor")


class DoctorAvailability(Base):
    __tablename__ = "doctor_availability"

    availability_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    doctor_id = Column(Integer, ForeignKey("doctors.doctor_id", ondelete="CASCADE"), nullable=False)
    available_date = Column(Date, nullable=False, index=True)
    start_time = Column(Time, nullable=False)
    end_time = Column(Time, nullable=False)
    slot_duration = Column(Integer, default=15, nullable=False)  # minutes
    is_available = Column(Boolean, default=True, nullable=False)

    doctor = relationship("Doctor", back_populates="availabilities")


class Appointment(Base):
    __tablename__ = "appointments"

    appointment_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    patient_id = Column(Integer, ForeignKey("patients.patient_id", ondelete="CASCADE"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctors.doctor_id", ondelete="CASCADE"), nullable=False)
    appointment_date = Column(Date, nullable=False, index=True)
    appointment_time = Column(Time, nullable=False)
    priority_level = Column(String(30), default=PriorityEnum.NORMAL.value, nullable=False)
    appointment_status = Column(String(30), default=AppointmentStatusEnum.PENDING.value, nullable=False)
    consultation_status = Column(String(30), default=ConsultationStatusEnum.WAITING.value, nullable=False)
    reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    patient = relationship("Patient", back_populates="appointments")
    doctor = relationship("Doctor", back_populates="appointments")
    queue_entry = relationship("Queue", back_populates="appointment", uselist=False, cascade="all, delete-orphan")
    consultation = relationship("Consultation", back_populates="appointment", uselist=False, cascade="all, delete-orphan")


class Queue(Base):
    __tablename__ = "queue"

    queue_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    appointment_id = Column(Integer, ForeignKey("appointments.appointment_id", ondelete="CASCADE"), nullable=False, unique=True)
    doctor_id = Column(Integer, ForeignKey("doctors.doctor_id", ondelete="CASCADE"), nullable=False)
    appointment_date = Column(Date, nullable=False, index=True)
    token_number = Column(String(20), nullable=False)
    queue_position = Column(Integer, nullable=False)
    priority_level = Column(String(30), default=PriorityEnum.NORMAL.value, nullable=False)
    queue_status = Column(String(30), default=ConsultationStatusEnum.WAITING.value, nullable=False)
    estimated_waiting_time = Column(Integer, default=0, nullable=False)  # in minutes
    called_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    appointment = relationship("Appointment", back_populates="queue_entry")
    doctor = relationship("Doctor", back_populates="queues")


class Consultation(Base):
    __tablename__ = "consultations"

    consultation_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    appointment_id = Column(Integer, ForeignKey("appointments.appointment_id", ondelete="CASCADE"), nullable=False, unique=True)
    doctor_id = Column(Integer, ForeignKey("doctors.doctor_id", ondelete="CASCADE"), nullable=False)
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    consultation_status = Column(String(30), default=ConsultationStatusEnum.WAITING.value, nullable=False)
    diagnosis = Column(Text, nullable=True)
    prescription = Column(Text, nullable=True)
    notes = Column(Text, nullable=True)

    appointment = relationship("Appointment", back_populates="consultation")
    doctor = relationship("Doctor", back_populates="consultations")


class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(150), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(String(50), nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    log_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    action = Column(String(100), nullable=False)
    entity_type = Column(String(50), nullable=False)
    entity_id = Column(Integer, nullable=False)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    user = relationship("User", back_populates="audit_logs")
