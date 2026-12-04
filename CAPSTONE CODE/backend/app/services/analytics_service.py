from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, date, timedelta
from typing import Dict, Any, List
from app.models.models import (
    Appointment, Doctor, Patient, User, Queue, Specialization,
    AppointmentStatusEnum, ConsultationStatusEnum, PriorityEnum
)


class AnalyticsService:
    """
    Computes statistical metrics, waiting time trends, doctor performance,
    and report aggregations for the Healthcare Analytics Dashboard.
    """

    @staticmethod
    def get_dashboard_overview(db: Session) -> Dict[str, Any]:
        today = date.today()

        total_patients = db.query(Patient).count()
        total_doctors = db.query(Doctor).count()

        todays_appointments = db.query(Appointment).filter(
            Appointment.appointment_date == today
        ).count()

        completed_appointments = db.query(Appointment).filter(
            Appointment.appointment_date == today,
            Appointment.appointment_status == AppointmentStatusEnum.COMPLETED.value
        ).count()

        pending_appointments = db.query(Appointment).filter(
            Appointment.appointment_date == today,
            Appointment.appointment_status.in_([
                AppointmentStatusEnum.PENDING.value,
                AppointmentStatusEnum.CONFIRMED.value
            ])
        ).count()

        cancelled_appointments = db.query(Appointment).filter(
            Appointment.appointment_date == today,
            Appointment.appointment_status == AppointmentStatusEnum.CANCELLED.value
        ).count()

        currently_waiting = db.query(Queue).filter(
            Queue.appointment_date == today,
            Queue.queue_status.in_([
                ConsultationStatusEnum.WAITING.value,
                ConsultationStatusEnum.CALLED.value
            ])
        ).count()

        # Average waiting time of active queue
        avg_wait = db.query(func.avg(Queue.estimated_waiting_time)).filter(
            Queue.appointment_date == today,
            Queue.queue_status == ConsultationStatusEnum.WAITING.value
        ).scalar() or 0.0

        available_doctors = db.query(Doctor).filter(
            Doctor.availability_status == "Available"
        ).count()

        return {
            "total_patients": total_patients,
            "total_doctors": total_doctors,
            "todays_appointments": todays_appointments,
            "completed_appointments": completed_appointments,
            "pending_appointments": pending_appointments,
            "cancelled_appointments": cancelled_appointments,
            "currently_waiting": currently_waiting,
            "avg_waiting_time": round(float(avg_wait), 1),
            "available_doctors": available_doctors
        }

    @staticmethod
    def get_daily_appointment_trends(db: Session, days: int = 7) -> List[Dict[str, Any]]:
        """Returns appointment counts per day over the past `days` days."""
        result = []
        today = date.today()
        for i in range(days - 1, -1, -1):
            day = today - timedelta(days=i)
            total = db.query(Appointment).filter(Appointment.appointment_date == day).count()
            completed = db.query(Appointment).filter(
                Appointment.appointment_date == day,
                Appointment.appointment_status == AppointmentStatusEnum.COMPLETED.value
            ).count()
            cancelled = db.query(Appointment).filter(
                Appointment.appointment_date == day,
                Appointment.appointment_status == AppointmentStatusEnum.CANCELLED.value
            ).count()
            result.append({
                "date": day.strftime("%b %d"),
                "total": total,
                "completed": completed,
                "cancelled": cancelled
            })
        return result

    @staticmethod
    def get_status_distribution(db: Session) -> List[Dict[str, Any]]:
        """Returns distribution of appointments across statuses."""
        rows = db.query(
            Appointment.appointment_status, func.count(Appointment.appointment_id)
        ).group_by(Appointment.appointment_status).all()

        return [{"status": status, "count": count} for status, count in rows]

    @staticmethod
    def get_priority_distribution(db: Session) -> List[Dict[str, Any]]:
        """Returns distribution of appointments across priority levels."""
        rows = db.query(
            Appointment.priority_level, func.count(Appointment.appointment_id)
        ).group_by(Appointment.priority_level).all()

        return [{"priority": p, "count": count} for p, count in rows]

    @staticmethod
    def get_doctor_performance(db: Session) -> List[Dict[str, Any]]:
        """Returns appointments count, completed count, and avg wait time per doctor."""
        doctors = db.query(Doctor).all()
        result = []
        for doc in doctors:
            name = doc.user.name if doc.user else f"Doctor {doc.doctor_id}"
            spec = doc.specialization.specialization_name if doc.specialization else "General"
            total = db.query(Appointment).filter(Appointment.doctor_id == doc.doctor_id).count()
            completed = db.query(Appointment).filter(
                Appointment.doctor_id == doc.doctor_id,
                Appointment.appointment_status == AppointmentStatusEnum.COMPLETED.value
            ).count()
            active_queue = db.query(Queue).filter(
                Queue.doctor_id == doc.doctor_id,
                Queue.queue_status == ConsultationStatusEnum.WAITING.value
            ).count()

            result.append({
                "doctor_id": doc.doctor_id,
                "doctor_name": name,
                "specialization": spec,
                "total_appointments": total,
                "completed_appointments": completed,
                "active_queue": active_queue,
                "consultation_duration": doc.consultation_duration
            })
        return result

    @staticmethod
    def get_registration_trends(db: Session, days: int = 7) -> List[Dict[str, Any]]:
        """Returns daily patient registrations trend."""
        today = date.today()
        result = []
        for i in range(days - 1, -1, -1):
            day = today - timedelta(days=i)
            # Count users created on day
            count = db.query(User).filter(
                User.role == "patient",
                func.date(User.created_at) == day
            ).count()
            result.append({
                "date": day.strftime("%b %d"),
                "registrations": count
            })
        return result
