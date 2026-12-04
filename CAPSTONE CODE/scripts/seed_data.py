"""
Database Seeder for Hospital Appointment and Patient Queue Management System
Seeds:
- 8 Specializations
- Demo Admin: admin@hospital.com
- Demo Doctor: doctor@hospital.com (+ 7 other doctors = 8 total)
- Demo Patient: patient@hospital.com (+ 14 other patients = 15 total)
- Availability slots for today and future days
- 25 Appointments with realistic dates, times, priority levels, queue entries, tokens, and statuses
- Sample notifications
- Demo Password: Hospital@123
"""

import sys
import os
from datetime import datetime, date, time, timedelta

# Ensure backend directory is in python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "backend")))

from app.database.session import Base, engine, SessionLocal
from app.core.security import get_password_hash
from app.models.models import (
    User, Patient, Doctor, Specialization, DoctorAvailability,
    Appointment, Queue, Consultation, Notification, AuditLog,
    RoleEnum, PriorityEnum, AppointmentStatusEnum, ConsultationStatusEnum
)
from app.ooad.ooad_classes import TokenGenerator, PriorityQueueManager, QueueItem

DEFAULT_PASSWORD = "Hospital@123"


def seed_database():
    print("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # Check if already seeded
        if db.query(User).filter(User.email == "admin@hospital.com").first():
            print("Database already contains seed data. Refreshing seed...")
            # We will clean and re-seed to ensure clean 15 patients / 8 doctors / 25 appts
            db.query(AuditLog).delete()
            db.query(Notification).delete()
            db.query(Consultation).delete()
            db.query(Queue).delete()
            db.query(Appointment).delete()
            db.query(DoctorAvailability).delete()
            db.query(Doctor).delete()
            db.query(Patient).delete()
            db.query(Specialization).delete()
            db.query(User).delete()
            db.commit()

        print("Seeding specializations...")
        specializations_data = [
            ("General Medicine", "Primary healthcare, preventive medicine, and diagnosis of common illnesses."),
            ("Cardiology", "Disorders of the heart and the cardiovascular circulatory system."),
            ("Neurology", "Disorders of the brain, spinal cord, and peripheral nervous system."),
            ("Orthopedics", "Conditions affecting bones, joints, ligaments, tendons, and muscles."),
            ("Dermatology", "Diagnosis and treatment of skin, hair, and nail conditions."),
            ("Pediatrics", "Medical care for infants, children, adolescents, and young adults."),
            ("ENT", "Otolaryngology - ear, nose, throat, head, and neck treatments."),
            ("Gynecology", "Female reproductive health, obstetrics, and maternal wellness.")
        ]
        spec_objs = []
        for name, desc in specializations_data:
            s = Specialization(specialization_name=name, description=desc)
            db.add(s)
            spec_objs.append(s)
        db.commit()
        for s in spec_objs:
            db.refresh(s)

        print("Seeding Admin user...")
        admin_user = User(
            name="Hospital Administrator",
            email="admin@hospital.com",
            password_hash=get_password_hash(DEFAULT_PASSWORD),
            role=RoleEnum.ADMIN.value,
            phone="+91 9876543210",
            is_active=True
        )
        db.add(admin_user)
        db.commit()

        print("Seeding 8 Doctors...")
        doctors_info = [
            ("Dr. Rajesh Kumar", "doctor@hospital.com", "+91 9876543211", 0, "MBBS, MD (General Medicine)", 12, 15, 20),
            ("Dr. Priya Sharma", "priya.sharma@hospital.com", "+91 9876543212", 1, "MBBS, MD, DM (Cardiology)", 15, 20, 15),
            ("Dr. Arun Venkat", "arun.venkat@hospital.com", "+91 9876543213", 2, "MBBS, MD, DM (Neurology)", 10, 20, 15),
            ("Dr. Ananya Nair", "ananya.nair@hospital.com", "+91 9876543214", 3, "MBBS, MS (Orthopedics)", 8, 15, 20),
            ("Dr. Vikram Singh", "vikram.singh@hospital.com", "+91 9876543215", 4, "MBBS, MD (Dermatology)", 9, 15, 25),
            ("Dr. Deepa Menon", "deepa.menon@hospital.com", "+91 9876543216", 5, "MBBS, MD (Pediatrics)", 11, 15, 20),
            ("Dr. Sanjay Rao", "sanjay.rao@hospital.com", "+91 9876543217", 6, "MBBS, MS (ENT)", 7, 15, 20),
            ("Dr. Kavitha Reddy", "kavitha.reddy@hospital.com", "+91 9876543218", 7, "MBBS, MS (Obstetrics & Gynecology)", 14, 20, 15)
        ]

        doc_objs = []
        for name, email, phone, spec_idx, qual, exp, dur, max_appts in doctors_info:
            u = User(
                name=name,
                email=email,
                password_hash=get_password_hash(DEFAULT_PASSWORD),
                role=RoleEnum.DOCTOR.value,
                phone=phone,
                is_active=True
            )
            db.add(u)
            db.commit()
            db.refresh(u)

            doc = Doctor(
                user_id=u.id,
                specialization_id=spec_objs[spec_idx].specialization_id,
                qualification=qual,
                experience=exp,
                consultation_duration=dur,
                max_daily_appointments=max_appts,
                availability_status="Available"
            )
            db.add(doc)
            db_doc = doc
            doc_objs.append(db_doc)

        db.commit()
        for d in doc_objs:
            db.refresh(d)

        print("Seeding Doctor Availability slots...")
        today = date.today()
        for doc in doc_objs:
            # Add availability for today and the next 6 days
            for d_offset in range(7):
                avail_date = today + timedelta(days=d_offset)
                avail = DoctorAvailability(
                    doctor_id=doc.doctor_id,
                    available_date=avail_date,
                    start_time=time(9, 0),
                    end_time=time(17, 0),
                    slot_duration=doc.consultation_duration,
                    is_available=True
                )
                db.add(avail)
        db.commit()

        print("Seeding 15 Patients...")
        patients_info = [
            ("Patient User", "patient@hospital.com", "+91 9123456700", "Male", date(1995, 4, 15), "12 Park Avenue, Chennai", "+91 9123456799", "O+"),
            ("Ramesh Chandran", "ramesh@gmail.com", "+91 9123456701", "Male", date(1982, 8, 20), "45 Beach Road, Chennai", "+91 9123456798", "A+"),
            ("Meenakshi Sundaram", "meenakshi@gmail.com", "+91 9123456702", "Female", date(1990, 11, 5), "78 Gandhi Street, Chennai", "+91 9123456797", "B+"),
            ("Karthik Subramanian", "karthik@gmail.com", "+91 9123456703", "Male", date(2001, 2, 14), "101 Anna Nagar, Chennai", "+91 9123456796", "O-"),
            ("Sneha Patel", "sneha@gmail.com", "+91 9123456704", "Female", date(1998, 7, 23), "23 Kilpauk, Chennai", "+91 9123456795", "AB+"),
            ("Divya Balan", "divya@gmail.com", "+91 9123456705", "Female", date(1988, 3, 30), "56 Mylapore, Chennai", "+91 9123456794", "B-"),
            ("Ganesh Murugan", "ganesh@gmail.com", "+91 9123456706", "Male", date(1975, 9, 12), "89 T. Nagar, Chennai", "+91 9123456793", "A-"),
            ("Harini Swaminathan", "harini@gmail.com", "+91 9123456707", "Female", date(1993, 12, 1), "14 Velachery, Chennai", "+91 9123456792", "O+"),
            ("Vignesh Anand", "vignesh@gmail.com", "+91 9123456708", "Male", date(2000, 5, 18), "32 Adyar, Chennai", "+91 9123456791", "B+"),
            ("Pooja Krishnan", "pooja@gmail.com", "+91 9123456709", "Female", date(1996, 10, 8), "67 Porur, Chennai", "+91 9123456790", "A+"),
            ("Surya Narayanan", "surya@gmail.com", "+91 9123456710", "Male", date(1984, 6, 25), "90 Guindy, Chennai", "+91 9123456789", "O+"),
            ("Lavanya Govind", "lavanya@gmail.com", "+91 9123456711", "Female", date(1992, 1, 19), "112 Tambaram, Chennai", "+91 9123456788", "AB-"),
            ("Manoj Prabhakar", "manoj@gmail.com", "+91 9123456712", "Male", date(1979, 4, 3), "34 Chromepet, Chennai", "+91 9123456787", "A+"),
            ("Swetha Rangarajan", "swetha@gmail.com", "+91 9123456713", "Female", date(2002, 9, 27), "78 Thiruvanmiyur, Chennai", "+91 9123456786", "B+"),
            ("Ashwin Ravichandran", "ashwin@gmail.com", "+91 9123456714", "Male", date(1991, 8, 11), "55 Besant Nagar, Chennai", "+91 9123456785", "O+")
        ]

        patient_objs = []
        for name, email, phone, gender, dob, address, emergency, blood in patients_info:
            u = User(
                name=name,
                email=email,
                password_hash=get_password_hash(DEFAULT_PASSWORD),
                role=RoleEnum.PATIENT.value,
                phone=phone,
                is_active=True
            )
            db.add(u)
            db.commit()
            db.refresh(u)

            p = Patient(
                user_id=u.id,
                gender=gender,
                date_of_birth=dob,
                address=address,
                emergency_contact=emergency,
                blood_group=blood
            )
            db.add(p)
            patient_objs.append(p)

        db.commit()
        for p in patient_objs:
            db.refresh(p)

        print("Seeding 25 Appointments with Tokens, Queue Entries, and Priority Schedules...")
        # We will create appointments for today and past/future
        # Let's create:
        # - 10 appointments for Today (spread across doctors, with Emergency, High, and Normal priorities)
        # - 8 appointments for Yesterday (Completed)
        # - 7 appointments for Tomorrow (Confirmed/Waiting)
        appointment_configs = [
            # Today's appointments for Dr. Rajesh Kumar (General Medicine)
            (0, 0, today, time(9, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "General health checkup"),
            (1, 0, today, time(10, 0), PriorityEnum.HIGH.value, AppointmentStatusEnum.IN_PROGRESS.value, ConsultationStatusEnum.IN_CONSULTATION.value, "High fever and persistent chills"),
            (2, 0, today, time(10, 30), PriorityEnum.EMERGENCY.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.CALLED.value, "Acute chest tightness and shortness of breath"),
            (3, 0, today, time(11, 0), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Routine blood pressure review"),
            (4, 0, today, time(11, 30), PriorityEnum.HIGH.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Severe migraine"),

            # Today's appointments for Dr. Priya Sharma (Cardiology)
            (5, 1, today, time(9, 30), PriorityEnum.EMERGENCY.value, AppointmentStatusEnum.IN_PROGRESS.value, ConsultationStatusEnum.CALLED.value, "Severe palpitations and dizziness"),
            (6, 1, today, time(10, 0), PriorityEnum.HIGH.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Post-op cardiac evaluation"),
            (7, 1, today, time(10, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Annual ECG follow-up"),

            # Today's appointments for Dr. Arun Venkat (Neurology)
            (8, 2, today, time(10, 0), PriorityEnum.HIGH.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Numbness in right arm"),
            (9, 2, today, time(10, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Chronic sleep disturbance"),

            # Yesterday's Completed appointments (today - 1 day)
            (10, 0, today - timedelta(days=1), time(9, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "Cough and cold"),
            (11, 1, today - timedelta(days=1), time(10, 0), PriorityEnum.HIGH.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "High BP follow-up"),
            (12, 2, today - timedelta(days=1), time(11, 0), PriorityEnum.NORMAL.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "Headache consultation"),
            (13, 3, today - timedelta(days=1), time(10, 30), PriorityEnum.HIGH.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "Knee ligament pain"),
            (14, 4, today - timedelta(days=1), time(14, 0), PriorityEnum.NORMAL.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "Skin rash evaluation"),
            (0, 5, today - timedelta(days=1), time(15, 0), PriorityEnum.NORMAL.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "Child immunization"),
            (1, 6, today - timedelta(days=1), time(15, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CANCELLED.value, ConsultationStatusEnum.CANCELLED.value, "Ear congestion"),
            (2, 7, today - timedelta(days=1), time(16, 0), PriorityEnum.NORMAL.value, AppointmentStatusEnum.COMPLETED.value, ConsultationStatusEnum.COMPLETED.value, "Routine prenatal checkup"),

            # Tomorrow's Scheduled appointments (today + 1 day)
            (3, 0, today + timedelta(days=1), time(9, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Diabetes follow-up"),
            (4, 1, today + timedelta(days=1), time(10, 0), PriorityEnum.HIGH.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Cardiac stress test review"),
            (5, 2, today + timedelta(days=1), time(10, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Memory assessment"),
            (6, 3, today + timedelta(days=1), time(11, 0), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Back pain therapy check"),
            (7, 4, today + timedelta(days=1), time(11, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Acne treatment"),
            (8, 5, today + timedelta(days=1), time(14, 0), PriorityEnum.HIGH.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Pediatric allergy consultation"),
            (9, 6, today + timedelta(days=1), time(14, 30), PriorityEnum.NORMAL.value, AppointmentStatusEnum.CONFIRMED.value, ConsultationStatusEnum.WAITING.value, "Tonsillitis follow-up")
        ]

        # Tracking doctor tokens per date
        doctor_date_tokens = {}

        for p_idx, d_idx, appt_date, appt_time, priority, appt_status, consult_status, reason in appointment_configs:
            pat = patient_objs[p_idx]
            doc = doc_objs[d_idx]

            appt = Appointment(
                patient_id=pat.patient_id,
                doctor_id=doc.doctor_id,
                appointment_date=appt_date,
                appointment_time=appt_time,
                priority_level=priority,
                appointment_status=appt_status,
                consultation_status=consult_status,
                reason=reason,
                created_at=datetime.utcnow() - timedelta(hours=2)
            )
            db.add(appt)
            db.commit()
            db.refresh(appt)

            # Generate sequential token
            key = (doc.doctor_id, appt_date)
            seq = doctor_date_tokens.get(key, 0) + 1
            doctor_date_tokens[key] = seq
            token_str = TokenGenerator.generate_token_string(seq)

            # Create Queue record
            q = Queue(
                appointment_id=appt.appointment_id,
                doctor_id=doc.doctor_id,
                appointment_date=appt_date,
                token_number=token_str,
                queue_position=seq,
                priority_level=priority,
                queue_status=consult_status,
                estimated_waiting_time=max(0, (seq - 1) * doc.consultation_duration)
            )
            db.add(q)
            db.commit()

            # Create Consultation record
            consult = Consultation(
                appointment_id=appt.appointment_id,
                doctor_id=doc.doctor_id,
                consultation_status=consult_status,
                diagnosis="Examined patient. Vitals stable." if consult_status == ConsultationStatusEnum.COMPLETED.value else None,
                prescription="Standard medication prescribed as per hospital protocol." if consult_status == ConsultationStatusEnum.COMPLETED.value else None,
                start_time=datetime.utcnow() - timedelta(minutes=45) if consult_status in [ConsultationStatusEnum.COMPLETED.value, ConsultationStatusEnum.IN_CONSULTATION.value] else None,
                end_time=datetime.utcnow() - timedelta(minutes=15) if consult_status == ConsultationStatusEnum.COMPLETED.value else None
            )
            db.add(consult)
            db.commit()

        # Resequence today's queues according to Priority Queue algorithm
        print("Running Priority Queue re-sequencing for today's active queues...")
        from app.services.queue_service import QueueService
        for doc in doc_objs:
            QueueService.resequence_queue(db, doc.doctor_id, today)

        print("Seeding sample Notifications...")
        sample_notifications = [
            (patient_objs[0].user_id, "Appointment Confirmed", f"Your appointment with Dr. Rajesh Kumar is confirmed for today at 09:30 AM. Token: T001.", "appointment_confirmed"),
            (patient_objs[0].user_id, "Consultation Completed", "Your consultation with Dr. Rajesh Kumar has been marked completed. Thank you!", "completed"),
            (patient_objs[1].user_id, "In Consultation", "You are currently in consultation with Dr. Rajesh Kumar.", "general"),
            (patient_objs[2].user_id, "Emergency Triage - Token Called", "Your Emergency token T003 has been prioritized and called by Dr. Rajesh Kumar.", "turn_approaching"),
            (doc_objs[0].user_id, "Emergency Patient In Queue", "An Emergency patient (Token T003) has been assigned to your queue.", "general"),
            (admin_user.id, "System Initialized", "Hospital Appointment and Patient Queue Management System initialized successfully.", "system")
        ]
        for u_id, title, msg, n_type in sample_notifications:
            notif = Notification(
                user_id=u_id,
                title=title,
                message=msg,
                notification_type=n_type,
                is_read=False,
                created_at=datetime.utcnow()
            )
            db.add(notif)
        db.commit()

        print("\n=======================================================")
        print("SEEDING COMPLETE!")
        print(f"Total Specializations : {db.query(Specialization).count()}")
        print(f"Total Doctors         : {db.query(Doctor).count()}")
        print(f"Total Patients        : {db.query(Patient).count()}")
        print(f"Total Appointments    : {db.query(Appointment).count()}")
        print(f"Total Queue Entries   : {db.query(Queue).count()}")
        print("-------------------------------------------------------")
        print("DEMO CREDENTIALS:")
        print(f"  Admin   : admin@hospital.com   / {DEFAULT_PASSWORD}")
        print(f"  Doctor  : doctor@hospital.com  / {DEFAULT_PASSWORD}")
        print(f"  Patient : patient@hospital.com / {DEFAULT_PASSWORD}")
        print("=======================================================\n")

    except Exception as e:
        db.rollback()
        print(f"Error during seeding: {e}")
        raise e
    finally:
        db.close()


if __name__ == "__main__":
    seed_database()
