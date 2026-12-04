# System Architecture Documentation

**Course:** CSA1111 – Object Oriented Analysis and Design  
**Institution:** SIMATS / Saveetha School of Engineering  
**Guide:** Alphonsa J  
**Project:** Hospital Appointment and Patient Queue Management System

---

## 1. Architectural Overview

The system is architected as a modular, full-stack, database-connected web application designed to solve outpatient queue congestion through automated token allocation and prioritized scheduling.

### High-Level Architectural Flow:

```
[PATIENT / DOCTOR / ADMIN]
            │
            ▼
┌─────────────────────────┐
│     REACT FRONTEND      │ (Vite, TypeScript, Tailwind CSS, Recharts)
└───────────┬─────────────┘
            │ HTTP REST / WebSocket Full-Duplex
            ▼
┌─────────────────────────┐
│     FASTAPI BACKEND     │ (Python 3.13, Uvicorn, Pydantic)
├─────────────────────────┤
│ • JWT Authentication    │ (Bcrypt, Role-Based Access Control)
│ • Module 1: Scheduling  │ (Availability, Capacity, Double-booking checks)
│ • Module 2: Queue Engine│ (Sequential Tokens, FCFS, Priority Triage)
│ • Module 3: Analytics   │ (WebSockets broadcast, Wait estimates, PDF/CSV)
└───────────┬─────────────┘
            │ SQLAlchemy 2.0 ORM
            ▼
┌─────────────────────────┐
│   RELATIONAL DATABASE   │ (PostgreSQL with automatic SQLite fallback)
└─────────────────────────┘
```

---

## 2. OOAD Design Principles Applied

1. **Encapsulation & Abstraction**:
   - `OOADUser` serves as an abstract base class encapsulating identity, credential hashing, and security permissions.
   - Clinical details are abstracted into `OOADPatient` and `OOADDoctor` subclasses.

2. **Polymorphism**:
   - `get_dashboard_permissions()` dynamically yields role-tailored capabilities without hardcoded switch-cases in business layers.

3. **Separation of Concerns & Single Responsibility (SOLID)**:
   - `AppointmentScheduler`: Dedicated solely to working-hour validation, capacity constraint enforcement, and conflict detection.
   - `TokenGenerator`: Isolated logic for deterministic sequential token generation (`T001`, `T002`...).
   - `QueueManager`: Pure FCFS queue scheduler.
   - `PriorityQueueManager`: Extends `QueueManager` to handle multi-tiered clinical priorities (`Emergency` > `High Priority` > `Normal Priority`) with stable FCFS tie-breaking.
   - `WaitingTimeEstimator`: Calculates non-binding estimated wait time based on active queue positions and historical average consultation durations.
   - `ReportGenerator`: Exports audit records to structured CSV and PDF documents.

---

## 3. Real-Time WebSocket Synchronization

The application establishes a bidirectional WebSocket channel (`/ws`) between connected clients and the FastAPI backend. Whenever a doctor calls a patient, begins a consultation, or changes a triage priority:
1. The database state updates inside a transaction.
2. The `PriorityQueueManager` recalculates all active queue positions.
3. The `ConnectionManager` broadcasts the fresh queue snapshot to all listeners.
4. Patients view their queue position and estimated wait time update live without refreshing the browser.
