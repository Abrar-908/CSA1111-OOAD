# Hospital Appointment and Patient Queue Management System
### Capstone Academic Project for Course CSA1111 – Object Oriented Analysis and Design
**Institution:** Saveetha School of Engineering, SIMATS  
**Project Guide:** Alphonsa J  
**Developer:** Senior Full-Stack Engineering Demonstration  

---

## 1. Project Overview

The **Hospital Appointment and Patient Queue Management System** (**MediQueue Pro**) is a full-stack, responsive, database-driven enterprise web application designed to resolve outpatient wait-time bottlenecks in healthcare facilities.

The system replaces manual waiting tokens with an algorithmic queue scheduling engine supporting both **First-Come-First-Serve (FCFS)** and **Intelligent Priority Queue Scheduling** (triage tiers: `Emergency` > `High Priority` > `Normal Priority`), synchronized in real-time across Patient, Doctor, and Administrative consoles using **WebSockets**.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts, React Router v6, Axios |
| **Backend** | Python 3.13, FastAPI, Uvicorn, SQLAlchemy 2.0 ORM, Pydantic v2, WebSockets |
| **Security** | JSON Web Tokens (JWT HS256), Bcrypt 12-round password hashing, Role-Based Access Control (RBAC) |
| **Database** | PostgreSQL with zero-configuration SQLite development fallback |
| **Reporting** | ReportLab (PDF generation) & CSV export engine |
| **Testing** | Automated Pytest and scheduling algorithm test suites |

---

## 3. Core Modules & Features

### Module 1: Patient Registration and Smart Appointment Scheduling
- **Patient Registration & Authentication:** Secure demographic registration, automated Patient ID, age/DOB, gender, contact, emergency contact, and hashed passwords.
- **Doctor Roster & Specializations:** 8 clinical departments (General Medicine, Cardiology, Neurology, Orthopedics, Dermatology, Pediatrics, ENT, Gynecology) with doctor qualifications, experience, and consultation durations.
- **Smart Conflict Prevention:** Automatic validation ensuring appointments fall strictly within active working hours, preventing double-bookings, and enforcing daily capacity caps.
- **Appointment Status Lifecycles:** `Pending` → `Confirmed` → `In Progress` → `Completed` / `Cancelled` / `No Show`.

### Module 2: Intelligent Patient Queue Management & Token Allocation
- **Algorithmic Token Generation:** Generates deterministic sequential tokens (`T001`, `T002`, `T003`...) per doctor and appointment date.
- **FCFS Scheduling Engine:** Ensures FIFO order for standard routine appointments.
- **Priority Queue Scheduling Algorithm:** Triage tiers (`Emergency` = Tier 1, `High Priority` = Tier 2, `Normal Priority` = Tier 3). Emergency patients are immediately scheduled ahead of routine appointments. FCFS ordering is strictly preserved among patients of the same priority tier.
- **Audit Logging:** Priority overrides and status changes are permanently recorded in `audit_logs` for clinical accountability.
- **Consultation State Transitions:** `Waiting` → `Called` → `In Consultation` → `Completed` (recording diagnosis, prescription, and clinical notes).

### Module 3: Real-Time Appointment Tracking & Healthcare Analytics
- **Live WebSocket Synchronization:** Instant push updates to connected patients and doctors upon patient call or queue advancement—zero browser refresh required.
- **Estimated Waiting Time (EWT):** Formula: `EWT = (Eligible Patients Ahead) × (Average Consultation Duration)`.
- **In-App Notification Engine:** Real-time push updates for registration, booking confirmations, queue turn alerts, and consultation summaries.
- **Healthcare Analytics Dashboard:** Recharts visualizations including:
  1. Daily appointment statistics (Bar chart)
  2. Status distribution (Pie chart)
  3. Patient registration trends (Line chart)
  4. Doctor-wise workload distribution (Bar chart)
  5. Clinical priority breakdown (Pie chart)
- **Downloadable Audit Reports:** Direct export to CSV and professional PDF formats.

---

## 4. Default Demo Credentials

For academic examination and viva demonstration, pre-seeded accounts are provided:

| Role | Email Address | Password | Functionality |
| :--- | :--- | :--- | :--- |
| **Administrator** | `admin@hospital.com` | `Hospital@123` | Full system oversight, doctor management, queue overrides, analytics, reports |
| **Doctor** | `doctor@hospital.com` | `Hospital@123` | Doctor console, call next patient, clinical notes, availability settings |
| **Patient** | `patient@hospital.com` | `Hospital@123` | Appointment booking, token details, live queue tracking, health profile |

*Note: You can also register any new patient account or add doctors via the admin console.*

---

## 5. Quick Start & Execution Guide

### Prerequisites
- Python 3.10+ (Python 3.13 supported)
- Node.js 18+ and npm

### Step 1: Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create virtual environment (if not already created)
python -m venv venv

# Activate virtual environment
# On Windows PowerShell:
.\venv\Scripts\Activate.ps1
# On Linux / macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run database seeder (initializes 8 doctors, 15 patients, 25 appointments, queue entries)
python ..\scripts\seed_data.py

# Start FastAPI backend server (runs on http://127.0.0.1:8000)
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Interactive Swagger API Documentation is accessible at: `http://127.0.0.1:8000/docs`.

### Step 2: Frontend Setup
In a new terminal window:
```bash
# Navigate to frontend directory
cd frontend

# Install dependencies (already installed)
npm install

# Start Vite development server
npm run dev
```

Open your browser and navigate to: `http://localhost:5173`.

---

## 6. Running Automated Tests

To run the complete automated test suite (verifying FCFS ordering, Priority Queue scheduling, emergency precedence, token uniqueness, and capacity limits):

```bash
cd backend
.\venv\Scripts\python tests\run_tests.py
```

Output:
```
--- 1. Running OOAD & Scheduling Algorithms Unit Tests ---
PASS: Token Generator sequential uniqueness
PASS: FCFS scheduling order
PASS: Priority Queue (Emergency > High > Normal)
PASS: Priority Queue same-priority FCFS ordering
PASS: Waiting time estimator formula
PASS: Double booking prevention

--- 2. Running Database & Role Authentication Tests ---
PASS: Admin authentication & password verification
PASS: Doctor account & clinical profile linkage
PASS: Patient account & profile linkage
PASS: 8 Specializations present in DB
PASS: 25 Appointments and 25 Queue records present in DB
PASS: Analytics dashboard computation
PASS: CSV Report Generation
PASS: PDF Report Generation

ALL TEST SUITES EXECUTED SUCCESSFULLY (100% PASS)!
```

---

## 7. Firebase Hosting Deployment

The MediQueue Pro frontend is fully configured for continuous deployment on **Firebase Hosting**.

### Quick Deployment via Batch Script
Double-click `deploy_firebase.bat` in the project root directory.

### Manual Firebase Deployment Steps:
1. **Install Firebase CLI** (if not installed):
   ```bash
   npm install -g firebase-tools
   ```
2. **Authenticate with your Google/Firebase Account**:
   ```bash
   firebase login
   ```
3. **Select or Initialize your Firebase Project**:
   ```bash
   firebase use --add
   ```
4. **Build and Deploy**:
   ```bash
   cd frontend
   npm run build
   cd ..
   firebase deploy --only hosting
   ```

*Configuration files included:*
- `firebase.json`: Configured for SPA URL rewrites and performance caching headers.
- `.firebaserc`: Project mapping configuration.
- `frontend/src/vite-env.d.ts` & `frontend/.env.production.example`: Provides `VITE_API_BASE_URL` and `VITE_WS_URL` bindings.

---

## 8. Object-Oriented Analysis and Design (OOAD) UML Diagrams

PlantUML source files are available in `docs/uml_diagrams/`:
- `use_case_diagram.puml`: Comprehensive use case diagram covering Patient, Doctor, and Admin actors.
- `class_diagram.puml`: Object-oriented class hierarchy demonstrating Encapsulation, Abstraction, Inheritance, and Polymorphism.
- `activity_diagram.puml`: Appointment booking and queue resequencing activity workflow.
- `sequence_diagram.puml`: Real-time doctor consultation and WebSocket broadcast sequence.
- `component_diagram.puml`: Multi-tier component decomposition.
- `deployment_diagram.puml`: System deployment topology.

---

## 8. Academic Project Metadata
- **Course:** CSA1111 – Object Oriented Analysis and Design
- **Institution:** SIMATS / Saveetha School of Engineering
- **Guide:** Alphonsa J
- **Semester / Year:** 2026 Academic Capstone Project
