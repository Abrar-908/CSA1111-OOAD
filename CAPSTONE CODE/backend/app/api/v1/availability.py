from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date
from app.database.session import get_db
from app.models.models import DoctorAvailability, Doctor, User, RoleEnum
from app.schemas.schemas import DoctorAvailabilityCreate, DoctorAvailabilityOut
from app.api.deps import get_current_user, require_roles

router = APIRouter()


@router.get("/{doctor_id}", response_model=List[DoctorAvailabilityOut])
def get_doctor_availability(
    doctor_id: int,
    start_date: Optional[date] = None,
    db: Session = Depends(get_db)
):
    """Fetch availability slots for a doctor."""
    query = db.query(DoctorAvailability).filter(DoctorAvailability.doctor_id == doctor_id)
    if start_date:
        query = query.filter(DoctorAvailability.available_date >= start_date)

    slots = query.order_by(DoctorAvailability.available_date.asc(), DoctorAvailability.start_time.asc()).all()
    return slots


@router.post("", response_model=DoctorAvailabilityOut)
def create_doctor_availability(
    payload: DoctorAvailabilityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.ADMIN.value, RoleEnum.DOCTOR.value]))
):
    """Set availability slot for a doctor (Doctor/Admin)."""
    doctor = db.query(Doctor).filter(Doctor.doctor_id == payload.doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    if current_user.role == RoleEnum.DOCTOR.value and doctor.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to set availability for other doctors")

    avail = DoctorAvailability(
        doctor_id=payload.doctor_id,
        available_date=payload.available_date,
        start_time=payload.start_time,
        end_time=payload.end_time,
        slot_duration=payload.slot_duration or doctor.consultation_duration,
        is_available=payload.is_available if payload.is_available is not None else True
    )
    db.add(avail)
    db.commit()
    db.refresh(avail)
    return avail


@router.put("/{availability_id}", response_model=DoctorAvailabilityOut)
def update_availability(
    availability_id: int,
    is_available: bool,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.ADMIN.value, RoleEnum.DOCTOR.value]))
):
    """Update availability status (open/close slot)."""
    avail = db.query(DoctorAvailability).filter(DoctorAvailability.availability_id == availability_id).first()
    if not avail:
        raise HTTPException(status_code=404, detail="Availability slot not found")

    avail.is_available = is_available
    db.commit()
    db.refresh(avail)
    return avail
