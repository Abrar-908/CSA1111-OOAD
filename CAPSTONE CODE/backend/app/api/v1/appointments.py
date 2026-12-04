from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from app.database.session import get_db
from app.models.models import Appointment, Patient, Doctor, User, RoleEnum, AppointmentStatusEnum
from app.schemas.schemas import AppointmentOut, AppointmentCreate, AppointmentUpdate
from app.api.deps import get_current_user, require_roles
from app.services.appointment_service import AppointmentService

router = APIRouter()


@router.get("", response_model=List[AppointmentOut])
def get_appointments(
    doctor_id: Optional[int] = None,
    patient_id: Optional[int] = None,
    appointment_date: Optional[date] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieve appointments with role-based filtering."""
    query = db.query(Appointment)

    # Role enforcement
    if current_user.role == RoleEnum.PATIENT.value:
        patient = current_user.patient_profile
        if not patient:
            return []
        query = query.filter(Appointment.patient_id == patient.patient_id)
    elif current_user.role == RoleEnum.DOCTOR.value:
        doctor = current_user.doctor_profile
        if not doctor:
            return []
        query = query.filter(Appointment.doctor_id == doctor.doctor_id)
    else:
        # Admin can filter arbitrarily
        if doctor_id:
            query = query.filter(Appointment.doctor_id == doctor_id)
        if patient_id:
            query = query.filter(Appointment.patient_id == patient_id)

    if appointment_date:
        query = query.filter(Appointment.appointment_date == appointment_date)
    if status_filter:
        query = query.filter(Appointment.appointment_status == status_filter)

    appointments = query.order_by(Appointment.appointment_date.desc(), Appointment.appointment_time.asc()).all()
    results = []
    for a in appointments:
        results.append(AppointmentOut(
            appointment_id=a.appointment_id,
            patient_id=a.patient_id,
            patient_name=a.patient.user.name if a.patient and a.patient.user else "Patient",
            patient_phone=a.patient.user.phone if a.patient and a.patient.user else "",
            doctor_id=a.doctor_id,
            doctor_name=a.doctor.user.name if a.doctor and a.doctor.user else "Doctor",
            specialization_name=a.doctor.specialization.specialization_name if a.doctor and a.doctor.specialization else "General",
            appointment_date=a.appointment_date,
            appointment_time=a.appointment_time,
            priority_level=a.priority_level,
            appointment_status=a.appointment_status,
            consultation_status=a.consultation_status,
            reason=a.reason,
            token_number=a.queue_entry.token_number if a.queue_entry else None,
            queue_position=a.queue_entry.queue_position if a.queue_entry else None,
            created_at=a.created_at
        ))
    return results


@router.post("", response_model=AppointmentOut)
async def create_appointment(
    payload: AppointmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Smart Appointment Booking with Doctor Availability check,
    Double-Booking Prevention, Capacity Verification, and Automatic Token Allocation.
    """
    # Identify target patient
    if current_user.role == RoleEnum.PATIENT.value:
        if not current_user.patient_profile:
            raise HTTPException(status_code=400, detail="Patient profile not found for user")
        patient_id = current_user.patient_profile.patient_id
    else:
        # Admin or Doctor booking on behalf of patient
        first_patient = db.query(Patient).first()
        patient_id = first_patient.patient_id if first_patient else 1

    appt = await AppointmentService.book_appointment(
        db=db,
        patient_id=patient_id,
        doctor_id=payload.doctor_id,
        appointment_date=payload.appointment_date,
        appointment_time=payload.appointment_time,
        priority_level=payload.priority_level or "Normal Priority",
        reason=payload.reason
    )

    return AppointmentOut(
        appointment_id=appt.appointment_id,
        patient_id=appt.patient_id,
        patient_name=appt.patient.user.name if appt.patient and appt.patient.user else "Patient",
        patient_phone=appt.patient.user.phone if appt.patient and appt.patient.user else "",
        doctor_id=appt.doctor_id,
        doctor_name=appt.doctor.user.name if appt.doctor and appt.doctor.user else "Doctor",
        specialization_name=appt.doctor.specialization.specialization_name if appt.doctor and appt.doctor.specialization else "General",
        appointment_date=appt.appointment_date,
        appointment_time=appt.appointment_time,
        priority_level=appt.priority_level,
        appointment_status=appt.appointment_status,
        consultation_status=appt.consultation_status,
        reason=appt.reason,
        token_number=appt.queue_entry.token_number if appt.queue_entry else None,
        queue_position=appt.queue_entry.queue_position if appt.queue_entry else None,
        created_at=appt.created_at
    )


@router.get("/{appointment_id}", response_model=AppointmentOut)
def get_appointment_by_id(
    appointment_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Fetch single appointment details."""
    a = db.query(Appointment).filter(Appointment.appointment_id == appointment_id).first()
    if not a:
        raise HTTPException(status_code=404, detail="Appointment not found")

    # Patient permission check
    if current_user.role == RoleEnum.PATIENT.value and a.patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Unauthorized")

    return AppointmentOut(
        appointment_id=a.appointment_id,
        patient_id=a.patient_id,
        patient_name=a.patient.user.name if a.patient and a.patient.user else "Patient",
        patient_phone=a.patient.user.phone if a.patient and a.patient.user else "",
        doctor_id=a.doctor_id,
        doctor_name=a.doctor.user.name if a.doctor and a.doctor.user else "Doctor",
        specialization_name=a.doctor.specialization.specialization_name if a.doctor and a.doctor.specialization else "General",
        appointment_date=a.appointment_date,
        appointment_time=a.appointment_time,
        priority_level=a.priority_level,
        appointment_status=a.appointment_status,
        consultation_status=a.consultation_status,
        reason=a.reason,
        token_number=a.queue_entry.token_number if a.queue_entry else None,
        queue_position=a.queue_entry.queue_position if a.queue_entry else None,
        created_at=a.created_at
    )


@router.delete("/{appointment_id}")
async def cancel_appointment(
    appointment_id: int,
    reason: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Cancel appointment according to hospital rules."""
    appt = db.query(Appointment).filter(Appointment.appointment_id == appointment_id).first()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")

    if current_user.role == RoleEnum.PATIENT.value and appt.patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Unauthorized to cancel this appointment")

    cancelled_appt = await AppointmentService.cancel_appointment(
        db=db,
        appointment_id=appointment_id,
        cancelling_user_id=current_user.id,
        reason=reason
    )
    return {"message": "Appointment cancelled successfully", "appointment_id": cancelled_appt.appointment_id}
