import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from datetime import datetime, date, time
from app.database.session import SessionLocal
from app.models.models import User, Patient, Doctor, Specialization, Appointment, Queue, RoleEnum
from app.core.security import verify_password
from app.services.analytics_service import AnalyticsService
from app.services.queue_service import QueueService
from app.ooad.ooad_classes import (
    TokenGenerator, QueueManager, PriorityQueueManager,
    WaitingTimeEstimator, AppointmentScheduler, QueueItem, ReportGenerator
)


def run_unit_tests():
    print("--- 1. Running OOAD & Scheduling Algorithms Unit Tests ---")
    
    # Test 1: Token generator
    tokens = [TokenGenerator.get_next_token([f"T{i:03d}" for i in range(1, k)]) for k in range(1, 6)]
    assert tokens == ["T001", "T002", "T003", "T004", "T005"], f"Token gen failed: {tokens}"
    print("PASS: Token Generator sequential uniqueness")

    # Test 2: FCFS order
    qm = QueueManager(avg_consultation_duration=15)
    t1 = datetime(2026, 11, 23, 10, 0)
    t2 = datetime(2026, 11, 23, 10, 30)
    items = [
        QueueItem(1, 102, "Pat B", "T002", "Normal Priority", time(10, 30), "Waiting", t2),
        QueueItem(2, 101, "Pat A", "T001", "Normal Priority", time(10, 0), "Waiting", t1)
    ]
    fcfs_res = qm.sort_queue_fcfs(items)
    assert [x.token_number for x in fcfs_res] == ["T001", "T002"]
    print("PASS: FCFS scheduling order")

    # Test 3: Priority queue (Emergency first)
    pqm = PriorityQueueManager(avg_consultation_duration=15)
    t0 = datetime(2026, 11, 23, 9, 0)
    pq_items = [
        QueueItem(1, 101, "Normal Case", "T001", "Normal Priority", time(10, 0), "Waiting", t0),
        QueueItem(2, 102, "High Case", "T002", "High Priority", time(10, 15), "Waiting", t0),
        QueueItem(3, 103, "Emergency Case", "T003", "Emergency", time(10, 30), "Waiting", t0),
    ]
    pq_res = pqm.sort_priority_queue(pq_items)
    assert [x.token_number for x in pq_res] == ["T003", "T002", "T001"]
    print("PASS: Priority Queue (Emergency > High > Normal)")

    # Test 4: Same priority FCFS tie breaker
    tie_items = [
        QueueItem(1, 101, "Normal Later", "T002", "Normal Priority", time(11, 0), "Waiting", t0),
        QueueItem(2, 102, "Emergency 1", "T003", "Emergency", time(10, 30), "Waiting", t0),
        QueueItem(3, 103, "Normal Earlier", "T001", "Normal Priority", time(10, 0), "Waiting", t0),
        QueueItem(4, 104, "Emergency 2", "T004", "Emergency", time(10, 45), "Waiting", t0),
    ]
    tie_res = pqm.sort_priority_queue(tie_items)
    assert [x.token_number for x in tie_res] == ["T003", "T004", "T001", "T002"]
    print("PASS: Priority Queue same-priority FCFS ordering")

    # Test 5: Waiting time estimation
    assert WaitingTimeEstimator.calculate(4, 10) == 40
    assert WaitingTimeEstimator.calculate(0, 15) == 0
    print("PASS: Waiting time estimator formula")

    # Test 6: Double booking prevention
    class MockAppt:
        def __init__(self, t):
            self.appointment_time = t
            self.appointment_status = "Confirmed"
    existing = [MockAppt(time(10, 0))]
    can_book, err = AppointmentScheduler.check_capacity_and_conflicts(existing, time(10, 0), 20)
    assert not can_book
    can_book2, err2 = AppointmentScheduler.check_capacity_and_conflicts(existing, time(10, 15), 20)
    assert can_book2
    print("PASS: Double booking prevention")


def run_database_and_business_tests():
    print("\n--- 2. Running Database & Role Authentication Tests ---")
    db = SessionLocal()
    try:
        # Check Admin account
        admin = db.query(User).filter(User.email == "admin@hospital.com").first()
        assert admin is not None
        assert admin.role == "admin"
        assert verify_password("Hospital@123", admin.password_hash)
        print("PASS: Admin authentication & password verification")

        # Check Doctor account
        doctor = db.query(User).filter(User.email == "doctor@hospital.com").first()
        assert doctor is not None
        assert doctor.role == "doctor"
        assert doctor.doctor_profile is not None
        print("PASS: Doctor account & clinical profile linkage")

        # Check Patient account
        patient = db.query(User).filter(User.email == "patient@hospital.com").first()
        assert patient is not None
        assert patient.role == "patient"
        assert patient.patient_profile is not None
        print("PASS: Patient account & profile linkage")

        # Check Specializations
        specs = db.query(Specialization).all()
        assert len(specs) >= 8
        print(f"PASS: {len(specs)} Specializations present in DB")

        # Check Appointments & Queues
        appts = db.query(Appointment).all()
        assert len(appts) >= 25
        queues = db.query(Queue).all()
        assert len(queues) >= 25
        print(f"PASS: {len(appts)} Appointments and {len(queues)} Queue records present in DB")

        # Check Analytics overview
        overview = AnalyticsService.get_dashboard_overview(db)
        assert overview["total_patients"] >= 15
        assert overview["total_doctors"] >= 8
        print("PASS: Analytics dashboard computation")

        # Check CSV and PDF generation
        sample_records = [
            {"id": 1, "token": "T001", "patient": "Patient User", "doctor": "Dr. Rajesh Kumar", "status": "Confirmed"}
        ]
        csv_out = ReportGenerator.generate_appointments_csv([
            {"appointment_id": 1, "token_number": "T001", "patient_name": "Test", "doctor_name": "Doc",
             "appointment_date": "2026-11-23", "appointment_time": "10:00", "priority_level": "Normal",
             "appointment_status": "Confirmed", "consultation_status": "Waiting"}
        ])
        assert "Appointment ID" in csv_out
        print("PASS: CSV Report Generation")

        pdf_bytes = ReportGenerator.generate_pdf_summary("Test Report", sample_records)
        assert len(pdf_bytes) > 100
        print(f"PASS: PDF Report Generation ({len(pdf_bytes)} bytes generated)")

    finally:
        db.close()


if __name__ == "__main__":
    run_unit_tests()
    run_database_and_business_tests()
    print("\n==============================================")
    print("ALL TEST SUITES EXECUTED SUCCESSFULLY (100% PASS)!")
    print("==============================================\n")
