import pytest
from datetime import datetime, date, time
from app.ooad.ooad_classes import (
    TokenGenerator,
    QueueItem,
    QueueManager,
    PriorityQueueManager,
    WaitingTimeEstimator,
    AppointmentScheduler
)


def test_token_generator_sequential_and_unique():
    """Verify that TokenGenerator generates unique, sequential, standard tokens."""
    tokens = []
    for i in range(1, 6):
        t = TokenGenerator.get_next_token(tokens)
        tokens.append(t)
    assert tokens == ["T001", "T002", "T003", "T004", "T005"]


def test_fcfs_scheduling_order():
    """Verify that FCFS orders patients strictly by appointment time / arrival."""
    manager = QueueManager(avg_consultation_duration=15)
    t1 = datetime(2026, 11, 23, 10, 0)
    t2 = datetime(2026, 11, 23, 10, 30)
    t3 = datetime(2026, 11, 23, 11, 0)

    items = [
        QueueItem(1, 101, "Patient C", "T003", "Normal Priority", time(11, 0), "Waiting", t3),
        QueueItem(2, 102, "Patient A", "T001", "Normal Priority", time(10, 0), "Waiting", t1),
        QueueItem(3, 103, "Patient B", "T002", "Normal Priority", time(10, 30), "Waiting", t2),
    ]

    sorted_queue = manager.sort_queue_fcfs(items)
    assert [item.token_number for item in sorted_queue] == ["T001", "T002", "T003"]
    assert [item.position for item in sorted_queue] == [1, 2, 3]
    assert [item.estimated_wait_time for item in sorted_queue] == [0, 15, 30]


def test_priority_queue_scheduling_emergency_first():
    """Verify that Emergency patients jump ahead of Normal & High priority patients."""
    pq_manager = PriorityQueueManager(avg_consultation_duration=15)
    t0 = datetime(2026, 11, 23, 9, 0)

    items = [
        QueueItem(1, 101, "Normal Case", "T001", "Normal Priority", time(10, 0), "Waiting", t0),
        QueueItem(2, 102, "High Case", "T002", "High Priority", time(10, 15), "Waiting", t0),
        QueueItem(3, 103, "Emergency Case", "T003", "Emergency", time(10, 30), "Waiting", t0),
    ]

    sorted_queue = pq_manager.sort_priority_queue(items)
    # Expected order: Emergency (T003) -> High (T002) -> Normal (T001)
    assert [item.token_number for item in sorted_queue] == ["T003", "T002", "T001"]
    assert sorted_queue[0].position == 1
    assert sorted_queue[0].estimated_wait_time == 0
    assert sorted_queue[1].position == 2
    assert sorted_queue[1].estimated_wait_time == 15
    assert sorted_queue[2].position == 3
    assert sorted_queue[2].estimated_wait_time == 30


def test_priority_queue_same_priority_fcfs_tie_breaker():
    """Verify that when priority levels are identical, FCFS appointment time determines order."""
    pq_manager = PriorityQueueManager(avg_consultation_duration=20)
    t0 = datetime(2026, 11, 23, 9, 0)

    items = [
        QueueItem(1, 101, "Normal Later", "T002", "Normal Priority", time(11, 0), "Waiting", t0),
        QueueItem(2, 102, "Emergency 1", "T003", "Emergency", time(10, 30), "Waiting", t0),
        QueueItem(3, 103, "Normal Earlier", "T001", "Normal Priority", time(10, 0), "Waiting", t0),
        QueueItem(4, 104, "Emergency 2", "T004", "Emergency", time(10, 45), "Waiting", t0),
    ]

    sorted_queue = pq_manager.sort_priority_queue(items)
    # Both emergencies come first in time order (10:30 then 10:45), then normal cases in time order (10:00 then 11:00)
    assert [item.token_number for item in sorted_queue] == ["T003", "T004", "T001", "T002"]


def test_waiting_time_estimator():
    """Verify estimated waiting time = patients ahead * duration."""
    assert WaitingTimeEstimator.calculate(patients_ahead=0, avg_duration_minutes=15) == 0
    assert WaitingTimeEstimator.calculate(patients_ahead=4, avg_duration_minutes=10) == 40
    assert WaitingTimeEstimator.calculate(patients_ahead=3, avg_duration_minutes=20) == 60


def test_double_booking_prevention():
    """Verify AppointmentScheduler flags duplicate bookings for same slot."""
    class MockAppt:
        def __init__(self, t):
            self.appointment_time = t
            self.appointment_status = "Confirmed"

    existing = [MockAppt(time(10, 0))]
    can_book, err = AppointmentScheduler.check_capacity_and_conflicts(existing, time(10, 0), 20)
    assert can_book is False
    assert "already booked" in err

    can_book_free, err_free = AppointmentScheduler.check_capacity_and_conflicts(existing, time(10, 30), 20)
    assert can_book_free is True
    assert err_free is None
