from sqlalchemy.orm import Session
from datetime import datetime, date
from typing import List, Optional
from app.models.models import (
    Queue, Appointment, Doctor, Consultation,
    PriorityEnum, ConsultationStatusEnum, AppointmentStatusEnum
)
from app.ooad.ooad_classes import TokenGenerator, PriorityQueueManager, QueueItem
from app.websocket.manager import ws_manager
from app.services.audit_service import log_audit_event
from app.services.notification_service import create_notification


class QueueService:
    """
    Intelligent Queue Scheduling & State Transition Service.
    Integrates OOAD PriorityQueueManager, TokenGenerator, and real-time WebSockets.
    """

    @staticmethod
    def get_active_queue_for_doctor(db: Session, doctor_id: int, target_date: date) -> List[Queue]:
        """Fetches active queue records for a doctor on a given date."""
        return (
            db.query(Queue)
            .filter(
                Queue.doctor_id == doctor_id,
                Queue.appointment_date == target_date,
                Queue.queue_status.in_([
                    ConsultationStatusEnum.WAITING.value,
                    ConsultationStatusEnum.CALLED.value,
                    ConsultationStatusEnum.IN_CONSULTATION.value
                ])
            )
            .all()
        )

    @classmethod
    def resequence_queue(cls, db: Session, doctor_id: int, target_date: date):
        """
        Applies Priority Queue Scheduling Algorithm (Emergency > High > Normal, FCFS within tier),
        recalculates 1-based positions and estimated waiting times, and updates the database.
        """
        doctor = db.query(Doctor).filter(Doctor.doctor_id == doctor_id).first()
        avg_duration = doctor.consultation_duration if doctor else 15

        active_queues = cls.get_active_queue_for_doctor(db, doctor_id, target_date)
        if not active_queues:
            return []

        # Convert to OOAD QueueItem domain objects
        queue_items = []
        for q in active_queues:
            appt = q.appointment
            patient_name = appt.patient.user.name if appt and appt.patient and appt.patient.user else "Patient"
            item = QueueItem(
                queue_id=q.queue_id,
                appointment_id=q.appointment_id,
                patient_name=patient_name,
                token_number=q.token_number,
                priority_level=q.priority_level,
                appointment_time=appt.appointment_time if appt else q.appointment_date,
                queue_status=q.queue_status,
                created_at=appt.created_at if appt else datetime.utcnow()
            )
            queue_items.append(item)

        # Run OOAD Priority Queue Scheduling Algorithm
        pq_manager = PriorityQueueManager(avg_consultation_duration=avg_duration)
        sorted_items = pq_manager.sort_priority_queue(queue_items)

        # Update database entities
        queue_dict = {q.queue_id: q for q in active_queues}
        for item in sorted_items:
            db_record = queue_dict.get(item.queue_id)
            if db_record:
                db_record.queue_position = item.position
                db_record.estimated_waiting_time = item.estimated_wait_time

        db.commit()
        return active_queues

    @classmethod
    def generate_and_enqueue_token(
        cls,
        db: Session,
        appointment: Appointment,
        doctor: Doctor
    ) -> Queue:
        """
        Allocates unique sequential token and enqueues patient using Priority Queue logic.
        """
        # Fetch existing tokens for doctor on that date
        existing_tokens = [
            q.token_number for q in
            db.query(Queue.token_number).filter(
                Queue.doctor_id == doctor.doctor_id,
                Queue.appointment_date == appointment.appointment_date
            ).all()
        ]

        next_token = TokenGenerator.get_next_token(existing_tokens)

        # Create queue entry
        queue_entry = Queue(
            appointment_id=appointment.appointment_id,
            doctor_id=doctor.doctor_id,
            appointment_date=appointment.appointment_date,
            token_number=next_token,
            queue_position=999,  # placeholder before resequencing
            priority_level=appointment.priority_level,
            queue_status=ConsultationStatusEnum.WAITING.value,
            estimated_waiting_time=0
        )
        db.add(queue_entry)
        db.commit()
        db.refresh(queue_entry)

        # Re-sequence queue positions
        cls.resequence_queue(db, doctor.doctor_id, appointment.appointment_date)
        db.refresh(queue_entry)
        return queue_entry

    @classmethod
    async def call_next_patient(
        cls,
        db: Session,
        queue_id: int,
        calling_user_id: int
    ) -> Queue:
        """Called by Doctor/Staff to call patient into consultation room."""
        queue_record = db.query(Queue).filter(Queue.queue_id == queue_id).first()
        if not queue_record:
            raise ValueError("Queue record not found")

        queue_record.queue_status = ConsultationStatusEnum.CALLED.value
        queue_record.called_at = datetime.utcnow()
        queue_record.appointment.consultation_status = ConsultationStatusEnum.CALLED.value
        queue_record.appointment.appointment_status = AppointmentStatusEnum.IN_PROGRESS.value

        # Consultation entry
        consultation = db.query(Consultation).filter(Consultation.appointment_id == queue_record.appointment_id).first()
        if not consultation:
            consultation = Consultation(
                appointment_id=queue_record.appointment_id,
                doctor_id=queue_record.doctor_id,
                consultation_status=ConsultationStatusEnum.CALLED.value
            )
            db.add(consultation)
        else:
            consultation.consultation_status = ConsultationStatusEnum.CALLED.value

        db.commit()
        db.refresh(queue_record)

        # Resequence remaining queue
        cls.resequence_queue(db, queue_record.doctor_id, queue_record.appointment_date)

        # Audit log
        log_audit_event(
            db,
            action="PATIENT_CALLED",
            entity_type="Queue",
            entity_id=queue_record.queue_id,
            user_id=calling_user_id,
            details=f"Token {queue_record.token_number} called for consultation."
        )

        # Notify Patient
        patient_user_id = queue_record.appointment.patient.user_id
        await create_notification(
            db=db,
            user_id=patient_user_id,
            title="It's Your Turn! Token Called",
            message=f"Token {queue_record.token_number} has been called by Dr. {queue_record.doctor.user.name}. Please proceed to the consultation room.",
            notification_type="turn_approaching"
        )

        # Broadcast live queue update via WebSockets
        await cls.broadcast_live_queue_update(db, queue_record.doctor_id, queue_record.appointment_date)

        return queue_record

    @classmethod
    async def start_consultation(
        cls,
        db: Session,
        queue_id: int,
        calling_user_id: int
    ) -> Queue:
        """Doctor begins the clinical consultation."""
        queue_record = db.query(Queue).filter(Queue.queue_id == queue_id).first()
        if not queue_record:
            raise ValueError("Queue record not found")

        queue_record.queue_status = ConsultationStatusEnum.IN_CONSULTATION.value
        queue_record.appointment.consultation_status = ConsultationStatusEnum.IN_CONSULTATION.value

        consultation = db.query(Consultation).filter(Consultation.appointment_id == queue_record.appointment_id).first()
        if not consultation:
            consultation = Consultation(
                appointment_id=queue_record.appointment_id,
                doctor_id=queue_record.doctor_id,
                consultation_status=ConsultationStatusEnum.IN_CONSULTATION.value,
                start_time=datetime.utcnow()
            )
            db.add(consultation)
        else:
            consultation.consultation_status = ConsultationStatusEnum.IN_CONSULTATION.value
            consultation.start_time = datetime.utcnow()

        db.commit()
        db.refresh(queue_record)

        log_audit_event(
            db,
            action="CONSULTATION_STARTED",
            entity_type="Queue",
            entity_id=queue_record.queue_id,
            user_id=calling_user_id,
            details=f"Consultation started for Token {queue_record.token_number}."
        )

        await cls.broadcast_live_queue_update(db, queue_record.doctor_id, queue_record.appointment_date)
        return queue_record

    @classmethod
    async def complete_consultation(
        cls,
        db: Session,
        queue_id: int,
        calling_user_id: int,
        diagnosis: Optional[str] = None,
        prescription: Optional[str] = None,
        notes: Optional[str] = None
    ) -> Queue:
        """Doctor completes consultation; queue automatically updates and next patient is advanced."""
        queue_record = db.query(Queue).filter(Queue.queue_id == queue_id).first()
        if not queue_record:
            raise ValueError("Queue record not found")

        queue_record.queue_status = ConsultationStatusEnum.COMPLETED.value
        queue_record.completed_at = datetime.utcnow()
        queue_record.appointment.consultation_status = ConsultationStatusEnum.COMPLETED.value
        queue_record.appointment.appointment_status = AppointmentStatusEnum.COMPLETED.value

        consultation = db.query(Consultation).filter(Consultation.appointment_id == queue_record.appointment_id).first()
        if consultation:
            consultation.consultation_status = ConsultationStatusEnum.COMPLETED.value
            consultation.end_time = datetime.utcnow()
            if diagnosis:
                consultation.diagnosis = diagnosis
            if prescription:
                consultation.prescription = prescription
            if notes:
                consultation.notes = notes

        db.commit()

        # Resequence queue
        cls.resequence_queue(db, queue_record.doctor_id, queue_record.appointment_date)

        log_audit_event(
            db,
            action="CONSULTATION_COMPLETED",
            entity_type="Queue",
            entity_id=queue_record.queue_id,
            user_id=calling_user_id,
            details=f"Token {queue_record.token_number} marked completed."
        )

        # Notify patient
        patient_user_id = queue_record.appointment.patient.user_id
        await create_notification(
            db=db,
            user_id=patient_user_id,
            title="Consultation Completed",
            message=f"Your consultation with Dr. {queue_record.doctor.user.name} is complete. Thank you!",
            notification_type="completed"
        )

        # Broadcast update
        await cls.broadcast_live_queue_update(db, queue_record.doctor_id, queue_record.appointment_date)
        return queue_record

    @classmethod
    async def change_priority(
        cls,
        db: Session,
        queue_id: int,
        new_priority: str,
        user_id: int
    ) -> Queue:
        """Allows authorized staff/doctor to adjust triage priority level."""
        queue_record = db.query(Queue).filter(Queue.queue_id == queue_id).first()
        if not queue_record:
            raise ValueError("Queue record not found")

        old_priority = queue_record.priority_level
        queue_record.priority_level = new_priority
        queue_record.appointment.priority_level = new_priority
        db.commit()

        # Re-sequence priority queue
        cls.resequence_queue(db, queue_record.doctor_id, queue_record.appointment_date)

        log_audit_event(
            db,
            action="PRIORITY_CHANGED",
            entity_type="Queue",
            entity_id=queue_record.queue_id,
            user_id=user_id,
            details=f"Priority changed from {old_priority} to {new_priority} for Token {queue_record.token_number}."
        )

        await cls.broadcast_live_queue_update(db, queue_record.doctor_id, queue_record.appointment_date)
        return queue_record

    @classmethod
    async def broadcast_live_queue_update(cls, db: Session, doctor_id: int, target_date: date):
        """Constructs live queue state and broadcasts to WebSocket clients."""
        active_items = (
            db.query(Queue)
            .filter(
                Queue.doctor_id == doctor_id,
                Queue.appointment_date == target_date
            )
            .order_by(Queue.queue_position.asc())
            .all()
        )

        # Find current token being served
        current_token = None
        for q in active_items:
            if q.queue_status in [ConsultationStatusEnum.CALLED.value, ConsultationStatusEnum.IN_CONSULTATION.value]:
                current_token = q.token_number
                break

        queue_payload = [
            {
                "queue_id": q.queue_id,
                "token_number": q.token_number,
                "appointment_id": q.appointment_id,
                "patient_name": q.appointment.patient.user.name if q.appointment and q.appointment.patient else "Patient",
                "queue_position": q.queue_position,
                "priority_level": q.priority_level,
                "queue_status": q.queue_status,
                "estimated_waiting_time": q.estimated_waiting_time,
                "appointment_time": q.appointment.appointment_time.strftime("%H:%M") if q.appointment else ""
            }
            for q in active_items
        ]

        event = {
            "type": "QUEUE_UPDATED",
            "doctor_id": doctor_id,
            "appointment_date": str(target_date),
            "current_token": current_token,
            "queue": queue_payload
        }

        # Broadcast to general room & doctor channel
        await ws_manager.broadcast_to_doctor_queue(doctor_id, event)
        await ws_manager.broadcast(event)
