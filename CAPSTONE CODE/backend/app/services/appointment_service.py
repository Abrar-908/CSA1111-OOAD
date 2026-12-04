from sqlalchemy.orm import Session
from datetime import datetime, date, time
from typing import List, Optional, Tuple
from fastapi import HTTPException, status
from app.models.models import (
    Appointment, Patient, Doctor, DoctorAvailability, Queue,
    AppointmentStatusEnum, ConsultationStatusEnum, PriorityEnum
)
from app.ooad.ooad_classes import AppointmentScheduler
from app.services.queue_service import QueueService
from app.services.notification_service import create_notification
from app.services.audit_service import log_audit_event


class AppointmentService:
    """
    Coordinates Appointment Booking, Availability Checking,
    Capacity Constraints, and Token Generation within Database Transactions.
    """

    @classmethod
    async def book_appointment(
        cls,
        db: Session,
        patient_id: int,
        doctor_id: int,
        appointment_date: date,
        appointment_time: time,
        priority_level: str = PriorityEnum.NORMAL.value,
        reason: Optional[str] = None
    ) -> Appointment:
        # 1. Fetch Doctor and Patient
        doctor = db.query(Doctor).filter(Doctor.doctor_id == doctor_id).first()
        if not doctor:
            raise HTTPException(status_code=404, detail="Doctor not found")

        patient = db.query(Patient).filter(Patient.patient_id == patient_id).first()
        if not patient:
            raise HTTPException(status_code=404, detail="Patient profile not found")

        # 2. Check Doctor Availability slots
        availabilities = db.query(DoctorAvailability).filter(
            DoctorAvailability.doctor_id == doctor_id,
            DoctorAvailability.available_date == appointment_date
        ).all()

        is_slot_valid = AppointmentScheduler.validate_slot_availability(
            availabilities, appointment_date, appointment_time
        )
        if not is_slot_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Doctor is not available at {appointment_time.strftime('%H:%M')} on {appointment_date}."
            )

        # 3. Check Capacity and Double Booking
        existing_appointments = db.query(Appointment).filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date == appointment_date
        ).all()

        can_book, error_msg = AppointmentScheduler.check_capacity_and_conflicts(
            existing_appointments, appointment_time, doctor.max_daily_appointments
        )
        if not can_book:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=error_msg
            )

        # 4. Check if patient already booked with this doctor on the same date/time
        patient_conflict = db.query(Appointment).filter(
            Appointment.patient_id == patient_id,
            Appointment.appointment_date == appointment_date,
            Appointment.appointment_time == appointment_time,
            Appointment.appointment_status.notin_(["Cancelled", "No Show"])
        ).first()
        if patient_conflict:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You already have an appointment booked at this exact time."
            )

        # 5. Create Appointment
        appointment = Appointment(
            patient_id=patient_id,
            doctor_id=doctor_id,
            appointment_date=appointment_date,
            appointment_time=appointment_time,
            priority_level=priority_level,
            appointment_status=AppointmentStatusEnum.CONFIRMED.value,
            consultation_status=ConsultationStatusEnum.WAITING.value,
            reason=reason,
            created_at=datetime.utcnow()
        )
        db.add(appointment)
        db.commit()
        db.refresh(appointment)

        # 6. Automatic Token Generation and Queue Enqueueing
        queue_entry = QueueService.generate_and_enqueue_token(
            db=db,
            appointment=appointment,
            doctor=doctor
        )

        # 7. Audit Log
        log_audit_event(
            db=db,
            action="APPOINTMENT_BOOKED",
            entity_type="Appointment",
            entity_id=appointment.appointment_id,
            user_id=patient.user_id,
            details=f"Booked with Dr. {doctor.user.name} for {appointment_date} at {appointment_time}. Token: {queue_entry.token_number}"
        )

        # 8. Notifications
        await create_notification(
            db=db,
            user_id=patient.user_id,
            title="Appointment Confirmed",
            message=f"Appointment with Dr. {doctor.user.name} confirmed for {appointment_date} at {appointment_time.strftime('%H:%M')}. Your Token is {queue_entry.token_number} (Position: {queue_entry.queue_position}).",
            notification_type="appointment_confirmed"
        )

        await create_notification(
            db=db,
            user_id=doctor.user_id,
            title="New Patient Appointment",
            message=f"Patient {patient.user.name} booked an appointment for {appointment_date} at {appointment_time.strftime('%H:%M')}. Token: {queue_entry.token_number}.",
            notification_type="appointment_booked"
        )

        # Broadcast live queue update
        await QueueService.broadcast_live_queue_update(db, doctor_id, appointment_date)

        return appointment

    @classmethod
    async def cancel_appointment(
        cls,
        db: Session,
        appointment_id: int,
        cancelling_user_id: int,
        reason: Optional[str] = None
    ) -> Appointment:
        appointment = db.query(Appointment).filter(Appointment.appointment_id == appointment_id).first()
        if not appointment:
            raise HTTPException(status_code=404, detail="Appointment not found")

        if appointment.appointment_status in [AppointmentStatusEnum.COMPLETED.value, AppointmentStatusEnum.CANCELLED.value]:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot cancel appointment with status '{appointment.appointment_status}'."
            )

        appointment.appointment_status = AppointmentStatusEnum.CANCELLED.value
        appointment.consultation_status = ConsultationStatusEnum.CANCELLED.value

        # Update queue entry
        if appointment.queue_entry:
            appointment.queue_entry.queue_status = ConsultationStatusEnum.CANCELLED.value

        db.commit()

        # Resequence remaining queue
        QueueService.resequence_queue(db, appointment.doctor_id, appointment.appointment_date)

        log_audit_event(
            db=db,
            action="APPOINTMENT_CANCELLED",
            entity_type="Appointment",
            entity_id=appointment.appointment_id,
            user_id=cancelling_user_id,
            details=f"Appointment cancelled. Reason: {reason or 'No reason provided'}"
        )

        # Notify Patient
        await create_notification(
            db=db,
            user_id=appointment.patient.user_id,
            title="Appointment Cancelled",
            message=f"Your appointment with Dr. {appointment.doctor.user.name} on {appointment.appointment_date} was cancelled.",
            notification_type="cancelled"
        )

        # Broadcast live queue update
        await QueueService.broadcast_live_queue_update(db, appointment.doctor_id, appointment.appointment_date)

        return appointment
