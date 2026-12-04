from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from app.database.session import get_db
from app.models.models import Queue, Appointment, Doctor, User, RoleEnum
from app.schemas.schemas import QueueOut, QueuePriorityUpdate, ConsultationComplete
from app.api.deps import get_current_user, require_roles
from app.services.queue_service import QueueService

router = APIRouter()


@router.get("", response_model=List[QueueOut])
def get_queue(
    doctor_id: Optional[int] = None,
    target_date: Optional[date] = None,
    db: Session = Depends(get_db)
):
    """Retrieve queue list for a doctor and date."""
    query = db.query(Queue)
    if doctor_id:
        query = query.filter(Queue.doctor_id == doctor_id)
    if target_date:
        query = query.filter(Queue.appointment_date == target_date)
    else:
        query = query.filter(Queue.appointment_date == date.today())

    queues = query.order_by(Queue.queue_position.asc()).all()
    results = []
    for q in queues:
        results.append(QueueOut(
            queue_id=q.queue_id,
            appointment_id=q.appointment_id,
            doctor_id=q.doctor_id,
            doctor_name=q.doctor.user.name if q.doctor and q.doctor.user else "Doctor",
            patient_id=q.appointment.patient_id if q.appointment else 0,
            patient_name=q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
            appointment_date=q.appointment_date,
            appointment_time=q.appointment.appointment_time if q.appointment else q.appointment_date,
            token_number=q.token_number,
            queue_position=q.queue_position,
            priority_level=q.priority_level,
            queue_status=q.queue_status,
            estimated_waiting_time=q.estimated_waiting_time,
            called_at=q.called_at,
            completed_at=q.completed_at
        ))
    return results


@router.get("/{token_number}", response_model=QueueOut)
def get_queue_by_token(token_number: str, db: Session = Depends(get_db)):
    """Fetch live status of a token."""
    q = db.query(Queue).filter(Queue.token_number == token_number.upper()).first()
    if not q:
        raise HTTPException(status_code=404, detail="Token not found")

    return QueueOut(
        queue_id=q.queue_id,
        appointment_id=q.appointment_id,
        doctor_id=q.doctor_id,
        doctor_name=q.doctor.user.name if q.doctor and q.doctor.user else "Doctor",
        patient_id=q.appointment.patient_id if q.appointment else 0,
        patient_name=q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
        appointment_date=q.appointment_date,
        appointment_time=q.appointment.appointment_time if q.appointment else q.appointment_date,
        token_number=q.token_number,
        queue_position=q.queue_position,
        priority_level=q.priority_level,
        queue_status=q.queue_status,
        estimated_waiting_time=q.estimated_waiting_time,
        called_at=q.called_at,
        completed_at=q.completed_at
    )


@router.put("/{queue_id}/call", response_model=QueueOut)
async def call_patient(
    queue_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.DOCTOR.value, RoleEnum.ADMIN.value]))
):
    """Doctor/Admin calls the next patient."""
    try:
        q = await QueueService.call_next_patient(db, queue_id, calling_user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    return QueueOut(
        queue_id=q.queue_id,
        appointment_id=q.appointment_id,
        doctor_id=q.doctor_id,
        doctor_name=q.doctor.user.name if q.doctor and q.doctor.user else "Doctor",
        patient_id=q.appointment.patient_id if q.appointment else 0,
        patient_name=q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
        appointment_date=q.appointment_date,
        appointment_time=q.appointment.appointment_time if q.appointment else q.appointment_date,
        token_number=q.token_number,
        queue_position=q.queue_position,
        priority_level=q.priority_level,
        queue_status=q.queue_status,
        estimated_waiting_time=q.estimated_waiting_time,
        called_at=q.called_at,
        completed_at=q.completed_at
    )


@router.put("/{queue_id}/start", response_model=QueueOut)
async def start_consultation(
    queue_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.DOCTOR.value, RoleEnum.ADMIN.value]))
):
    """Doctor begins consultation."""
    try:
        q = await QueueService.start_consultation(db, queue_id, calling_user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    return QueueOut(
        queue_id=q.queue_id,
        appointment_id=q.appointment_id,
        doctor_id=q.doctor_id,
        doctor_name=q.doctor.user.name if q.doctor and q.doctor.user else "Doctor",
        patient_id=q.appointment.patient_id if q.appointment else 0,
        patient_name=q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
        appointment_date=q.appointment_date,
        appointment_time=q.appointment.appointment_time if q.appointment else q.appointment_date,
        token_number=q.token_number,
        queue_position=q.queue_position,
        priority_level=q.priority_level,
        queue_status=q.queue_status,
        estimated_waiting_time=q.estimated_waiting_time,
        called_at=q.called_at,
        completed_at=q.completed_at
    )


@router.put("/{queue_id}/complete", response_model=QueueOut)
async def complete_consultation(
    queue_id: int,
    payload: Optional[ConsultationComplete] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.DOCTOR.value, RoleEnum.ADMIN.value]))
):
    """Doctor marks consultation complete, advancing queue."""
    diag = payload.diagnosis if payload else None
    rx = payload.prescription if payload else None
    notes = payload.notes if payload else None

    try:
        q = await QueueService.complete_consultation(
            db, queue_id, calling_user_id=current_user.id,
            diagnosis=diag, prescription=rx, notes=notes
        )
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    return QueueOut(
        queue_id=q.queue_id,
        appointment_id=q.appointment_id,
        doctor_id=q.doctor_id,
        doctor_name=q.doctor.user.name if q.doctor and q.doctor.user else "Doctor",
        patient_id=q.appointment.patient_id if q.appointment else 0,
        patient_name=q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
        appointment_date=q.appointment_date,
        appointment_time=q.appointment.appointment_time if q.appointment else q.appointment_date,
        token_number=q.token_number,
        queue_position=q.queue_position,
        priority_level=q.priority_level,
        queue_status=q.queue_status,
        estimated_waiting_time=q.estimated_waiting_time,
        called_at=q.called_at,
        completed_at=q.completed_at
    )


@router.put("/{queue_id}/priority", response_model=QueueOut)
async def update_queue_priority(
    queue_id: int,
    payload: QueuePriorityUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.DOCTOR.value, RoleEnum.ADMIN.value]))
):
    """Authorized clinical priority update (Emergency, High, Normal)."""
    if payload.priority_level not in ["Emergency", "High Priority", "Normal Priority"]:
        raise HTTPException(status_code=400, detail="Invalid priority level")

    try:
        q = await QueueService.change_priority(db, queue_id, payload.priority_level, user_id=current_user.id)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))

    return QueueOut(
        queue_id=q.queue_id,
        appointment_id=q.appointment_id,
        doctor_id=q.doctor_id,
        doctor_name=q.doctor.user.name if q.doctor and q.doctor.user else "Doctor",
        patient_id=q.appointment.patient_id if q.appointment else 0,
        patient_name=q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
        appointment_date=q.appointment_date,
        appointment_time=q.appointment.appointment_time if q.appointment else q.appointment_date,
        token_number=q.token_number,
        queue_position=q.queue_position,
        priority_level=q.priority_level,
        queue_status=q.queue_status,
        estimated_waiting_time=q.estimated_waiting_time,
        called_at=q.called_at,
        completed_at=q.completed_at
    )
