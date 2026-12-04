from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from app.database.session import get_db
from app.models.models import Appointment, Queue, Doctor, User, Patient
from app.api.deps import require_admin
from app.ooad.ooad_classes import ReportGenerator

router = APIRouter()


@router.get("/appointments")
def get_appointment_report(
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    doctor_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Retrieve detailed appointment records for reporting."""
    query = db.query(Appointment)
    if start_date:
        query = query.filter(Appointment.appointment_date >= start_date)
    if end_date:
        query = query.filter(Appointment.appointment_date <= end_date)
    if doctor_id:
        query = query.filter(Appointment.doctor_id == doctor_id)
    if status_filter:
        query = query.filter(Appointment.appointment_status == status_filter)

    records = query.order_by(Appointment.appointment_date.desc()).all()
    data = []
    for a in records:
        data.append({
            "appointment_id": a.appointment_id,
            "token_number": a.queue_entry.token_number if a.queue_entry else "N/A",
            "patient_name": a.patient.user.name if a.patient and a.patient.user else "Patient",
            "doctor_name": a.doctor.user.name if a.doctor and a.doctor.user else "Doctor",
            "appointment_date": str(a.appointment_date),
            "appointment_time": a.appointment_time.strftime("%H:%M") if a.appointment_time else "",
            "priority_level": a.priority_level,
            "appointment_status": a.appointment_status,
            "consultation_status": a.consultation_status
        })
    return data


@router.get("/queue")
def get_queue_report(
    target_date: Optional[date] = None,
    doctor_id: Optional[int] = None,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Retrieve queue throughput and wait performance records."""
    query = db.query(Queue)
    if target_date:
        query = query.filter(Queue.appointment_date == target_date)
    if doctor_id:
        query = query.filter(Queue.doctor_id == doctor_id)

    queues = query.order_by(Queue.appointment_date.desc(), Queue.queue_position.asc()).all()
    return [
        {
            "queue_id": q.queue_id,
            "token_number": q.token_number,
            "doctor_name": q.doctor.user.name if q.doctor and q.doctor.user else "Doctor",
            "patient_name": q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
            "date": str(q.appointment_date),
            "position": q.queue_position,
            "priority": q.priority_level,
            "status": q.queue_status,
            "estimated_wait_time": q.estimated_waiting_time
        }
        for q in queues
    ]


@router.get("/doctors")
def get_doctor_performance_report(
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Doctor productivity and consultation metrics."""
    doctors = db.query(Doctor).all()
    return [
        {
            "doctor_id": d.doctor_id,
            "name": d.user.name,
            "specialization": d.specialization.specialization_name if d.specialization else "General",
            "qualification": d.qualification,
            "experience_years": d.experience,
            "daily_capacity": d.max_daily_appointments,
            "status": d.availability_status
        }
        for d in doctors
    ]


@router.get("/export/csv")
def export_csv_report(
    report_type: str = "appointments",
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Exports appointment report as CSV."""
    query = db.query(Appointment)
    if start_date:
        query = query.filter(Appointment.appointment_date >= start_date)
    if end_date:
        query = query.filter(Appointment.appointment_date <= end_date)

    appointments = query.all()
    appts_data = [
        {
            "appointment_id": a.appointment_id,
            "token_number": a.queue_entry.token_number if a.queue_entry else "N/A",
            "patient_name": a.patient.user.name if a.patient and a.patient.user else "Patient",
            "doctor_name": a.doctor.user.name if a.doctor and a.doctor.user else "Doctor",
            "appointment_date": a.appointment_date,
            "appointment_time": a.appointment_time.strftime("%H:%M") if a.appointment_time else "",
            "priority_level": a.priority_level,
            "appointment_status": a.appointment_status,
            "consultation_status": a.consultation_status
        }
        for a in appointments
    ]

    csv_content = ReportGenerator.generate_appointments_csv(appts_data)
    filename = f"hospital_appointments_report_{date.today().isoformat()}.csv"

    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/export/pdf")
def export_pdf_report(
    report_type: str = "appointments",
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin)
):
    """Exports summary report as professional PDF."""
    query = db.query(Appointment)
    if start_date:
        query = query.filter(Appointment.appointment_date >= start_date)
    if end_date:
        query = query.filter(Appointment.appointment_date <= end_date)

    appointments = query.limit(40).all()
    records = [
        {
            "ID": a.appointment_id,
            "Token": a.queue_entry.token_number if a.queue_entry else "N/A",
            "Patient": a.patient.user.name if a.patient and a.patient.user else "Patient",
            "Doctor": a.doctor.user.name if a.doctor and a.doctor.user else "Doctor",
            "Date": str(a.appointment_date),
            "Time": a.appointment_time.strftime("%H:%M") if a.appointment_time else "",
            "Priority": a.priority_level,
            "Status": a.appointment_status
        }
        for a in appointments
    ]

    pdf_bytes = ReportGenerator.generate_pdf_summary("Hospital Appointment Report", records)
    filename = f"hospital_report_{date.today().isoformat()}.pdf"

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
