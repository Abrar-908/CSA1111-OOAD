from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import date, time, timedelta
from app.database.session import get_db
from app.core.security import verify_password, get_password_hash, create_access_token
from app.models.models import User, Patient, Doctor, DoctorAvailability, Specialization, RoleEnum
from app.schemas.schemas import Token, UserLogin, PatientRegistration, UserOut
from app.api.deps import get_current_user
from app.services.notification_service import create_notification
from app.services.audit_service import log_audit_event

router = APIRouter()


@router.post("/register", response_model=Token)
async def register_user(payload: PatientRegistration, db: Session = Depends(get_db)):
    """Universal registration endpoint for Patient, Doctor, and Admin roles."""
    # Check duplicate email
    existing_user = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email address already exists."
        )

    # Check duplicate phone
    existing_phone = db.query(User).filter(User.phone == payload.phone).first()
    if existing_phone:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this phone number already exists."
        )

    assigned_role = payload.role if payload.role in [RoleEnum.PATIENT.value, RoleEnum.DOCTOR.value, RoleEnum.ADMIN.value] else RoleEnum.PATIENT.value

    try:
        # Create User
        user = User(
            name=payload.name,
            email=payload.email.lower(),
            password_hash=get_password_hash(payload.password),
            role=assigned_role,
            phone=payload.phone,
            is_active=True
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        if assigned_role == RoleEnum.DOCTOR.value:
            # Resolve specialization
            spec_id = payload.specialization_id
            if not spec_id:
                first_spec = db.query(Specialization).first()
                spec_id = first_spec.specialization_id if first_spec else 1

            doctor = Doctor(
                user_id=user.id,
                specialization_id=spec_id,
                qualification=payload.qualification or "MBBS, MD",
                experience=payload.experience or 5,
                consultation_duration=payload.consultation_duration or 15,
                max_daily_appointments=payload.max_daily_appointments or 20,
                availability_status="Available"
            )
            db.add(doctor)
            db.commit()
            db.refresh(doctor)

            # Seed initial availability for today and the next 6 days
            today = date.today()
            for i in range(7):
                avail = DoctorAvailability(
                    doctor_id=doctor.doctor_id,
                    available_date=today + timedelta(days=i),
                    start_time=time(9, 0),
                    end_time=time(17, 0),
                    slot_duration=doctor.consultation_duration,
                    is_available=True
                )
                db.add(avail)
            db.commit()

            try:
                log_audit_event(
                    db,
                    action="DOCTOR_REGISTERED",
                    entity_type="Doctor",
                    entity_id=doctor.doctor_id,
                    user_id=user.id,
                    details=f"Doctor registered with ID {doctor.doctor_id}"
                )
            except Exception as audit_err:
                pass

        elif assigned_role == RoleEnum.ADMIN.value:
            try:
                log_audit_event(
                    db,
                    action="ADMIN_REGISTERED",
                    entity_type="User",
                    entity_id=user.id,
                    user_id=user.id,
                    details=f"Administrator registered with ID {user.id}"
                )
            except Exception as audit_err:
                pass

        else:
            # Create Patient profile
            patient = Patient(
                user_id=user.id,
                gender=payload.gender or "Male",
                date_of_birth=payload.date_of_birth,
                address=payload.address,
                emergency_contact=payload.emergency_contact,
                blood_group=payload.blood_group
            )
            db.add(patient)
            db.commit()
            db.refresh(patient)

            try:
                log_audit_event(
                    db,
                    action="USER_REGISTERED",
                    entity_type="User",
                    entity_id=user.id,
                    user_id=user.id,
                    details=f"Patient registered with ID {patient.patient_id}"
                )
            except Exception as audit_err:
                pass

        # Send Welcome notification (non-blocking)
        try:
            welcome_title = (
                "Welcome Doctor" if assigned_role == RoleEnum.DOCTOR.value
                else "Welcome Administrator" if assigned_role == RoleEnum.ADMIN.value
                else "Welcome to Hospital Care"
            )
            welcome_msg = (
                "Your doctor account has been registered. You can now access your clinical queue." if assigned_role == RoleEnum.DOCTOR.value
                else "Administrator account setup complete." if assigned_role == RoleEnum.ADMIN.value
                else "Your registration is successful. You can now browse doctors and schedule appointments."
            )
            await create_notification(
                db=db,
                user_id=user.id,
                title=welcome_title,
                message=welcome_msg,
                notification_type="registration"
            )
        except Exception:
            pass

        access_token = create_access_token(subject=user.id, role=user.role)
        return Token(
            access_token=access_token,
            token_type="bearer",
            role=user.role,
            user_id=user.id,
            name=user.name,
            email=user.email
        )
    except HTTPException:
        db.rollback()
        raise
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {str(exc)}"
        )


@router.post("/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    """User authentication endpoint (Patient, Doctor, Admin)."""
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password."
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Please contact hospital administration."
        )

    access_token = create_access_token(subject=user.id, role=user.role)
    return Token(
        access_token=access_token,
        token_type="bearer",
        role=user.role,
        user_id=user.id,
        name=user.name,
        email=user.email
    )


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    """User logout endpoint."""
    return {"message": "Logged out successfully"}


@router.get("/me")
def get_current_user_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Returns profile data for the authenticated user."""
    profile_data = {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "phone": current_user.phone,
        "role": current_user.role,
        "is_active": current_user.is_active,
        "created_at": current_user.created_at
    }

    if current_user.role == RoleEnum.PATIENT.value and current_user.patient_profile:
        p = current_user.patient_profile
        profile_data["patient_id"] = p.patient_id
        profile_data["gender"] = p.gender
        profile_data["date_of_birth"] = p.date_of_birth
        profile_data["address"] = p.address
        profile_data["emergency_contact"] = p.emergency_contact
        profile_data["blood_group"] = p.blood_group

    elif current_user.role == RoleEnum.DOCTOR.value and current_user.doctor_profile:
        d = current_user.doctor_profile
        profile_data["doctor_id"] = d.doctor_id
        profile_data["specialization_id"] = d.specialization_id
        profile_data["specialization_name"] = d.specialization.specialization_name if d.specialization else ""
        profile_data["qualification"] = d.qualification
        profile_data["experience"] = d.experience
        profile_data["consultation_duration"] = d.consultation_duration
        profile_data["max_daily_appointments"] = d.max_daily_appointments
        profile_data["availability_status"] = d.availability_status

    return profile_data
