"""
Object-Oriented Analysis and Design (OOAD) Architecture Engine
Course: CSA1111 – Object Oriented Analysis and Design
Institution: SIMATS / Saveetha School of Engineering
Guide: Alphonsa J

Demonstrates:
- Encapsulation & Abstraction
- Inheritance & Polymorphism
- Separation of Concerns & SOLID Principles
"""

from abc import ABC, abstractmethod
from datetime import datetime, date, time, timedelta
from typing import List, Dict, Optional, Any
import csv
import io


# ==========================================
# 1. USER INHERITANCE HIERARCHY (POLYMORPHISM)
# ==========================================

class OOADUser(ABC):
    """Abstract Base User Class demonstrating Encapsulation and Abstraction."""

    def __init__(self, user_id: int, name: str, email: str, phone: str, role: str, is_active: bool = True):
        self._user_id = user_id
        self._name = name
        self._email = email
        self._phone = phone
        self._role = role
        self._is_active = is_active

    @property
    def user_id(self) -> int:
        return self._user_id

    @property
    def name(self) -> str:
        return self._name

    @property
    def email(self) -> str:
        return self._email

    @property
    def phone(self) -> str:
        return self._phone

    @property
    def role(self) -> str:
        return self._role

    @property
    def is_active(self) -> bool:
        return self._is_active

    @abstractmethod
    def get_dashboard_permissions(self) -> List[str]:
        """Polymorphic method returning permissions for the specific user role."""
        pass


class OOADPatient(OOADUser):
    """Patient entity inheriting from OOADUser."""

    def __init__(
        self,
        user_id: int,
        name: str,
        email: str,
        phone: str,
        patient_id: int,
        gender: str,
        date_of_birth: Optional[date] = None,
        emergency_contact: Optional[str] = None
    ):
        super().__init__(user_id, name, email, phone, role="patient")
        self._patient_id = patient_id
        self._gender = gender
        self._date_of_birth = date_of_birth
        self._emergency_contact = emergency_contact

    @property
    def patient_id(self) -> int:
        return self._patient_id

    @property
    def gender(self) -> str:
        return self._gender

    @property
    def emergency_contact(self) -> Optional[str]:
        return self._emergency_contact

    def get_dashboard_permissions(self) -> List[str]:
        return [
            "view_doctors",
            "book_appointment",
            "view_own_appointments",
            "cancel_appointment",
            "track_own_token",
            "view_notifications"
        ]


class OOADDoctor(OOADUser):
    """Doctor entity inheriting from OOADUser."""

    def __init__(
        self,
        user_id: int,
        name: str,
        email: str,
        phone: str,
        doctor_id: int,
        specialization: str,
        qualification: str,
        consultation_duration: int = 15,
        max_daily_appointments: int = 20
    ):
        super().__init__(user_id, name, email, phone, role="doctor")
        self._doctor_id = doctor_id
        self._specialization = specialization
        self._qualification = qualification
        self._consultation_duration = consultation_duration
        self._max_daily_appointments = max_daily_appointments

    @property
    def doctor_id(self) -> int:
        return self._doctor_id

    @property
    def specialization(self) -> str:
        return self._specialization

    @property
    def consultation_duration(self) -> int:
        return self._consultation_duration

    @property
    def max_daily_appointments(self) -> int:
        return self._max_daily_appointments

    def get_dashboard_permissions(self) -> List[str]:
        return [
            "view_doctor_profile",
            "view_assigned_appointments",
            "view_patient_queue",
            "call_next_patient",
            "start_consultation",
            "complete_consultation",
            "update_consultation_status",
            "manage_availability"
        ]


class OOADAdmin(OOADUser):
    """Administrator entity inheriting from OOADUser."""

    def __init__(self, user_id: int, name: str, email: str, phone: str):
        super().__init__(user_id, name, email, phone, role="admin")

    def get_dashboard_permissions(self) -> List[str]:
        return [
            "manage_patients",
            "manage_doctors",
            "manage_specializations",
            "manage_appointments",
            "manage_queue",
            "override_priority",
            "view_analytics",
            "export_reports",
            "system_audit"
        ]


# ==========================================
# 2. SCHEDULER & CAPACITY VALIDATOR
# ==========================================

class AppointmentScheduler:
    """
    Encapsulates appointment scheduling validation rules and doctor capacity constraints.
    Enforces business logic before database persistence.
    """

    @staticmethod
    def validate_slot_availability(
        doctor_availabilities: List[Any],
        target_date: date,
        target_time: time
    ) -> bool:
        """Checks if doctor is scheduled to work on the requested date and time."""
        if not doctor_availabilities:
            # If no explicit availability record is set, default standard hours 09:00 - 17:00
            start_hour, end_hour = time(9, 0), time(17, 0)
            return start_hour <= target_time <= end_hour

        for avail in doctor_availabilities:
            if avail.available_date == target_date and avail.is_available:
                if avail.start_time <= target_time <= avail.end_time:
                    return True
        return False

    @staticmethod
    def check_capacity_and_conflicts(
        existing_appointments: List[Any],
        target_time: time,
        max_daily_capacity: int
    ) -> tuple[bool, Optional[str]]:
        """
        Validates:
        1. Max daily appointments not exceeded
        2. Double booking prevented for the exact time slot
        """
        active_appointments = [
            a for a in existing_appointments
            if a.appointment_status not in ["Cancelled", "No Show"]
        ]

        if len(active_appointments) >= max_daily_capacity:
            return False, f"Doctor has reached daily appointment limit ({max_daily_capacity})."

        for a in active_appointments:
            if a.appointment_time == target_time:
                return False, f"Time slot {target_time.strftime('%H:%M')} is already booked."

        return True, None


# ==========================================
# 3. TOKEN GENERATION ENGINE
# ==========================================

class TokenGenerator:
    """
    Generates deterministic, unique sequential token numbers per doctor and date.
    E.g., T001, T002, T003...
    """

    @staticmethod
    def generate_token_string(sequence_number: int) -> str:
        return f"T{sequence_number:03d}"

    @classmethod
    def get_next_token(cls, existing_tokens: List[str]) -> str:
        """Finds next available token number safely."""
        max_num = 0
        for token in existing_tokens:
            if token and token.startswith("T"):
                try:
                    num = int(token[1:])
                    if num > max_num:
                        max_num = num
                except ValueError:
                    continue
        return cls.generate_token_string(max_num + 1)


# ==========================================
# 4. QUEUE SCHEDULING ALGORITHMS (FCFS & PRIORITY QUEUE)
# ==========================================

class QueueItem:
    """Data container for an active queue entity."""

    def __init__(
        self,
        queue_id: int,
        appointment_id: int,
        patient_name: str,
        token_number: str,
        priority_level: str,
        appointment_time: time,
        queue_status: str,
        created_at: datetime
    ):
        self.queue_id = queue_id
        self.appointment_id = appointment_id
        self.patient_name = patient_name
        self.token_number = token_number
        self.priority_level = priority_level
        self.appointment_time = appointment_time
        self.queue_status = queue_status
        self.created_at = created_at
        self.position = 0
        self.estimated_wait_time = 0

    @property
    def priority_weight(self) -> int:
        """
        Priority Weight Mapping:
        1 - Emergency (Highest clinical triage priority)
        2 - High Priority
        3 - Normal Priority
        """
        mapping = {
            "Emergency": 1,
            "High Priority": 2,
            "Normal Priority": 3
        }
        return mapping.get(self.priority_level, 3)


class QueueManager:
    """Base Queue Scheduler implementing First-Come-First-Serve (FCFS)."""

    def __init__(self, avg_consultation_duration: int = 15):
        self.avg_consultation_duration = avg_consultation_duration

    def sort_queue_fcfs(self, items: List[QueueItem]) -> List[QueueItem]:
        """Sorts active queue items strictly by appointment time / token sequence (FIFO)."""
        active_items = [
            item for item in items
            if item.queue_status in ["Waiting", "Called", "In Consultation"]
        ]
        # FCFS sorting: appointment time then created_at
        sorted_items = sorted(active_items, key=lambda x: (x.appointment_time, x.created_at))
        return self._reassign_positions_and_wait_times(sorted_items)

    def _reassign_positions_and_wait_times(self, sorted_items: List[QueueItem]) -> List[QueueItem]:
        """Recalculates 1-based queue positions and estimated waiting time."""
        position = 1
        for idx, item in enumerate(sorted_items):
            item.position = position
            # Estimated Waiting Time = Patients ahead * avg_duration
            patients_ahead = max(0, position - 1)
            item.estimated_wait_time = patients_ahead * self.avg_consultation_duration
            position += 1
        return sorted_items


class PriorityQueueManager(QueueManager):
    """
    Intelligent Priority Queue Scheduler extending QueueManager.
    Orders patients by Priority Tier (Emergency -> High -> Normal).
    Within the same tier, strictly preserves First-Come-First-Serve (FCFS) order.
    """

    def sort_priority_queue(self, items: List[QueueItem]) -> List[QueueItem]:
        """
        Sorts active queue items:
        1. Emergency cases handled first
        2. High Priority cases handled second
        3. Normal Priority cases handled third
        4. FCFS tie-breaker for same priority based on appointment time & registration timestamp
        """
        active_items = [
            item for item in items
            if item.queue_status in ["Waiting", "Called", "In Consultation"]
        ]

        # Sorting tuple: (priority_weight, appointment_time, created_at)
        sorted_items = sorted(
            active_items,
            key=lambda x: (x.priority_weight, x.appointment_time, x.created_at)
        )
        return self._reassign_positions_and_wait_times(sorted_items)


# ==========================================
# 5. ESTIMATED WAITING TIME CALCULATOR
# ==========================================

class WaitingTimeEstimator:
    """
    Computes estimated waiting time based on:
    Number of eligible patients ahead * average consultation duration
    """

    @staticmethod
    def calculate(patients_ahead: int, avg_duration_minutes: int) -> int:
        return max(0, patients_ahead) * max(5, avg_duration_minutes)


# ==========================================
# 6. REPORT GENERATOR (CSV & PDF)
# ==========================================

class ReportGenerator:
    """Generates downloadable structured reports in CSV and PDF formats."""

    @staticmethod
    def generate_appointments_csv(appointments_data: List[Dict[str, Any]]) -> str:
        """Generates standard CSV content as string."""
        output = io.StringIO()
        fieldnames = [
            "Appointment ID",
            "Token",
            "Patient Name",
            "Doctor Name",
            "Date",
            "Time",
            "Priority",
            "Appointment Status",
            "Consultation Status"
        ]
        writer = csv.DictWriter(output, fieldnames=fieldnames)
        writer.writeheader()

        for a in appointments_data:
            writer.writerow({
                "Appointment ID": a.get("appointment_id"),
                "Token": a.get("token_number", "N/A"),
                "Patient Name": a.get("patient_name", "N/A"),
                "Doctor Name": a.get("doctor_name", "N/A"),
                "Date": str(a.get("appointment_date")),
                "Time": str(a.get("appointment_time")),
                "Priority": a.get("priority_level"),
                "Appointment Status": a.get("appointment_status"),
                "Consultation Status": a.get("consultation_status")
            })

        return output.getvalue()

    @staticmethod
    def generate_pdf_summary(title: str, records: List[Dict[str, Any]]) -> bytes:
        """Generates PDF binary stream using ReportLab."""
        try:
            from reportlab.lib.pagesizes import letter
            from reportlab.lib import colors
            from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle

            buffer = io.BytesIO()
            doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
            elements = []
            styles = getSampleStyleSheet()

            # Header Style
            header_style = ParagraphStyle(
                'HospitalHeader',
                parent=styles['Heading1'],
                fontSize=18,
                textColor=colors.HexColor('#0F2942'),
                spaceAfter=6
            )
            sub_style = ParagraphStyle(
                'HospitalSub',
                parent=styles['Normal'],
                fontSize=10,
                textColor=colors.HexColor('#4B5563'),
                spaceAfter=15
            )

            elements.append(Paragraph(f"<b>Hospital Appointment & Queue Management</b>", header_style))
            elements.append(Paragraph(f"Report: {title} | Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", sub_style))
            elements.append(Paragraph(f"Course: CSA1111 OOAD | SIMATS / Saveetha School of Engineering | Guide: Alphonsa J", sub_style))
            elements.append(Spacer(1, 10))

            if not records:
                elements.append(Paragraph("No records found for the requested criteria.", styles['Normal']))
            else:
                # Table Data
                keys = list(records[0].keys())
                table_data = [[k.replace("_", " ").title() for k in keys]]
                for rec in records:
                    row = [str(rec.get(k, "")) for k in keys]
                    table_data.append(row)

                t = Table(table_data)
                t.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0F2942')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                    ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 9),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 6),
                    ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F8FAFC')),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
                    ('FONTSIZE', (0, 1), (-1, -1), 8),
                ]))
                elements.append(t)

            doc.build(elements)
            buffer.seek(0)
            return buffer.getvalue()
        except Exception as e:
            # Fallback simple text bytes if reportlab has any issue
            return f"Hospital Report: {title}\nGenerated on {datetime.now().isoformat()}\nRecords: {len(records)}".encode("utf-8")
