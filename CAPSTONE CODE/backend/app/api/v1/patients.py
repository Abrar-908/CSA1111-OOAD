from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database.session import get_db
from app.models.models import Patient, User, RoleEnum
from app.schemas.schemas import PatientOut, PatientUpdate
from app.api.deps import get_current_user, require_admin, require_roles
from app.services.audit_service import log_audit_event

router = APIRouter()


@router.get("", response_model=List[PatientOut])
def get_patients(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles([RoleEnum.ADMIN.value, RoleEnum.DOCTOR.value]))
):
    """Retrieve list of patients (Admin/Doctor)."""
    query = db.query(Patient).join(User)
    if search:
        search_filter = f"%{search}%"
        query = query.filter((User.name.ilike(search_filter)) | (User.phone.ilike(search_filter)) | (User.email.ilike(search_filter)))

    patients = query.offset(skip).limit(limit).all()
    results = []
    for p in patients:
        results.append(PatientOut(
            patient_id=p.patient_id,
            user_id=p.user_id,
            name=p.user.name,
            email=p.user.email,
            phone=p.user.phone,
            gender=p.gender,
            date_of_birth=p.date_of_birth,
            address=p.address,
            emergency_contact=p.emergency_contact,
            blood_group=p.blood_group,
            is_active=p.user.is_active,
            created_at=p.user.created_at
        ))
    return results


@router.get("/{patient_id}", response_model=PatientOut)
def get_patient_by_id(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get single patient details."""
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    # Access control: only admin, doctors, or patient themselves can view
    if current_user.role == RoleEnum.PATIENT.value and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to view other patient's details")

    return PatientOut(
        patient_id=patient.patient_id,
        user_id=patient.user_id,
        name=patient.user.name,
        email=patient.user.email,
        phone=patient.user.phone,
        gender=patient.gender,
        date_of_birth=patient.date_of_birth,
        address=patient.address,
        emergency_contact=patient.emergency_contact,
        blood_group=patient.blood_group,
        is_active=patient.user.is_active,
        created_at=patient.user.created_at
    )


@router.put("/{patient_id}", response_model=PatientOut)
def update_patient(
    patient_id: int,
    payload: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update patient information."""
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    if current_user.role == RoleEnum.PATIENT.value and patient.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to edit other patient's profile")

    if payload.name:
        patient.user.name = payload.name
    if payload.phone:
        patient.user.phone = payload.phone
    if payload.gender:
        patient.gender = payload.gender
    if payload.date_of_birth:
        patient.date_of_birth = payload.date_of_birth
    if payload.address is not None:
        patient.address = payload.address
    if payload.emergency_contact is not None:
        patient.emergency_contact = payload.emergency_contact
    if payload.blood_group is not None:
        patient.blood_group = payload.blood_group

    db.commit()
    db.refresh(patient)

    log_audit_event(
        db,
        action="PATIENT_UPDATED",
        entity_type="Patient",
        entity_id=patient.patient_id,
        user_id=current_user.id,
        details="Patient profile updated."
    )

    return PatientOut(
        patient_id=patient.patient_id,
        user_id=patient.user_id,
        name=patient.user.name,
        email=patient.user.email,
        phone=patient.user.phone,
        gender=patient.gender,
        date_of_birth=patient.date_of_birth,
        address=patient.address,
        emergency_contact=patient.emergency_contact,
        blood_group=patient.blood_group,
        is_active=patient.user.is_active,
        created_at=patient.user.created_at
    )


@router.delete("/{patient_id}")
def deactivate_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin)
):
    """Deactivate patient account (Admin only)."""
    patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")

    patient.user.is_active = False
    db.commit()

    log_audit_event(
        db,
        action="PATIENT_DEACTIVATED",
        entity_type="Patient",
        entity_id=patient.patient_id,
        user_id=current_user.id,
        details="Patient deactivated by Admin."
    )
    return {"message": "Patient deactivated successfully"}
