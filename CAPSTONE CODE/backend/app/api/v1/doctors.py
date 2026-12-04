from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.session import get_db
from app.core.security import get_password_hash
from app.models.models import Doctor, User, Specialization, RoleEnum
from app.schemas.schemas import DoctorOut, DoctorCreate, DoctorUpdate, SpecializationOut, SpecializationCreate
from app.api.deps import get_current_user, require_admin, require_roles
from app.services.audit_service import log_audit_event

router = APIRouter()


@router.get("", response_model=List[DoctorOut])
def get_doctors(
    specialization_id: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Retrieve list of doctors, optionally filtered by specialization or search."""
    query = db.query(Doctor).join(User).filter(User.is_active == True)
    if specialization_id:
        query = query.filter(Doctor.specialization_id == specialization_id)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            (User.name.ilike(search_filter)) |
            (Doctor.qualification.ilike(search_filter))
        )

    doctors = query.all()
    results = []
    for d in doctors:
        results.append(DoctorOut(
            doctor_id=d.doctor_id,
            user_id=d.user_id,
            name=d.user.name,
            email=d.user.email,
            phone=d.user.phone,
            specialization_id=d.specialization_id,
            specialization_name=d.specialization.specialization_name if d.specialization else "General",
            qualification=d.qualification,
            experience=d.experience,
            consultation_duration=d.consultation_duration,
            max_daily_appointments=d.max_daily_appointments,
            availability_status=d.availability_status,
            is_active=d.user.is_active
        ))
    return results


@router.get("/specializations", response_model=List[SpecializationOut])
def get_specializations(db: Session = Depends(get_db)):
    """List all medical specializations."""
    specs = db.query(Specialization).all()
    return specs


@router.post("/specializations", response_model=SpecializationOut)
def create_specialization(
    payload: SpecializationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Create a new specialization (Admin)."""
    existing = db.query(Specialization).filter(
        Specialization.specialization_name.ilike(payload.specialization_name)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Specialization already exists")

    spec = Specialization(
        specialization_name=payload.specialization_name,
        description=payload.description
    )
    db.add(spec)
    db.commit()
    db.refresh(spec)
    return spec


@router.get("/{doctor_id}", response_model=DoctorOut)
def get_doctor_by_id(doctor_id: int, db: Session = Depends(get_db)):
    """Retrieve doctor details."""
    d = db.query(Doctor).filter(Doctor.doctor_id == doctor_id).first()
    if not d:
        raise HTTPException(status_code=404, detail="Doctor not found")

    return DoctorOut(
        doctor_id=d.doctor_id,
        user_id=d.user_id,
        name=d.user.name,
        email=d.user.email,
        phone=d.user.phone,
        specialization_id=d.specialization_id,
        specialization_name=d.specialization.specialization_name if d.specialization else "General",
        qualification=d.qualification,
        experience=d.experience,
        consultation_duration=d.consultation_duration,
        max_daily_appointments=d.max_daily_appointments,
        availability_status=d.availability_status,
        is_active=d.user.is_active
    )


@router.post("", response_model=DoctorOut)
def create_doctor(
    payload: DoctorCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Add a new doctor (Admin)."""
    # Check duplicate email
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status_code=400, detail="User with this email already exists")

    # Check specialization
    spec = db.query(Specialization).filter(Specialization.specialization_id == payload.specialization_id).first()
    if not spec:
        raise HTTPException(status_code=400, detail="Specialization ID does not exist")

    user = User(
        name=payload.name,
        email=payload.email.lower(),
        password_hash=get_password_hash(payload.password),
        role=RoleEnum.DOCTOR.value,
        phone=payload.phone,
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    doctor = Doctor(
        user_id=user.id,
        specialization_id=payload.specialization_id,
        qualification=payload.qualification,
        experience=payload.experience,
        consultation_duration=payload.consultation_duration,
        max_daily_appointments=payload.max_daily_appointments,
        availability_status=payload.availability_status or "Available"
    )
    db.add(doctor)
    db.commit()
    db.refresh(doctor)

    log_audit_event(
        db,
        action="DOCTOR_CREATED",
        entity_type="Doctor",
        entity_id=doctor.doctor_id,
        user_id=current_user.id,
        details=f"Doctor {doctor.user.name} added by Admin."
    )

    return DoctorOut(
        doctor_id=doctor.doctor_id,
        user_id=doctor.user_id,
        name=doctor.user.name,
        email=doctor.user.email,
        phone=doctor.user.phone,
        specialization_id=doctor.specialization_id,
        specialization_name=spec.specialization_name,
        qualification=doctor.qualification,
        experience=doctor.experience,
        consultation_duration=doctor.consultation_duration,
        max_daily_appointments=doctor.max_daily_appointments,
        availability_status=doctor.availability_status,
        is_active=doctor.user.is_active
    )


@router.put("/{doctor_id}", response_model=DoctorOut)
def update_doctor(
    doctor_id: int,
    payload: DoctorUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.ADMIN.value, RoleEnum.DOCTOR.value]))
):
    """Update doctor information."""
    doctor = db.query(Doctor).filter(Doctor.doctor_id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    # If doctor is editing, must be themselves
    if current_user.role == RoleEnum.DOCTOR.value and doctor.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit other doctor's profile")

    if payload.name:
        doctor.user.name = payload.name
    if payload.phone:
        doctor.user.phone = payload.phone
    if payload.qualification:
        doctor.qualification = payload.qualification
    if payload.experience is not None:
        doctor.experience = payload.experience
    if payload.consultation_duration is not None:
        doctor.consultation_duration = payload.consultation_duration
    if payload.max_daily_appointments is not None:
        doctor.max_daily_appointments = payload.max_daily_appointments
    if payload.availability_status:
        doctor.availability_status = payload.availability_status
    if payload.specialization_id:
        doctor.specialization_id = payload.specialization_id
    if payload.is_active is not None and current_user.role == RoleEnum.ADMIN.value:
        doctor.user.is_active = payload.is_active

    db.commit()
    db.refresh(doctor)

    log_audit_event(
        db,
        action="DOCTOR_UPDATED",
        entity_type="Doctor",
        entity_id=doctor.doctor_id,
        user_id=current_user.id,
        details="Doctor profile updated."
    )

    return DoctorOut(
        doctor_id=doctor.doctor_id,
        user_id=doctor.user_id,
        name=doctor.user.name,
        email=doctor.user.email,
        phone=doctor.user.phone,
        specialization_id=doctor.specialization_id,
        specialization_name=doctor.specialization.specialization_name if doctor.specialization else "General",
        qualification=doctor.qualification,
        experience=doctor.experience,
        consultation_duration=doctor.consultation_duration,
        max_daily_appointments=doctor.max_daily_appointments,
        availability_status=doctor.availability_status,
        is_active=doctor.user.is_active
    )


@router.delete("/{doctor_id}")
def deactivate_doctor(
    doctor_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Deactivate doctor (Admin only)."""
    doctor = db.query(Doctor).filter(Doctor.doctor_id == doctor_id).first()
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")

    doctor.user.is_active = False
    doctor.availability_status = "Inactive"
    db.commit()

    log_audit_event(
        db,
        action="DOCTOR_DEACTIVATED",
        entity_type="Doctor",
        entity_id=doctor.doctor_id,
        user_id=current_user.id,
        details="Doctor deactivated by Admin."
    )
    return {"message": "Doctor deactivated successfully"}
