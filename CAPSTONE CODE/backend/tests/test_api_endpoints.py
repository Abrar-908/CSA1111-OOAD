import pytest
from starlette.testclient import TestClient
from app.main import app

client = TestClient(app, raise_server_exceptions=True)


def test_health_check_endpoint():
    """Verify API root endpoint status."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "Online"
    assert "CSA1111" in data["course"]


def test_demo_logins():
    """Verify Admin, Doctor, and Patient logins with sample credentials."""
    # 1. Admin login
    admin_res = client.post("/api/auth/login", json={
        "email": "admin@hospital.com",
        "password": "Hospital@123"
    })
    assert admin_res.status_code == 200
    assert admin_res.json()["role"] == "admin"

    # 2. Doctor login
    doc_res = client.post("/api/auth/login", json={
        "email": "doctor@hospital.com",
        "password": "Hospital@123"
    })
    assert doc_res.status_code == 200
    assert doc_res.json()["role"] == "doctor"

    # 3. Patient login
    pat_res = client.post("/api/auth/login", json={
        "email": "patient@hospital.com",
        "password": "Hospital@123"
    })
    assert pat_res.status_code == 200
    assert pat_res.json()["role"] == "patient"


def test_get_doctors_and_specializations():
    """Verify doctor listing and specializations."""
    specs_res = client.get("/api/doctors/specializations")
    assert specs_res.status_code == 200
    specs = specs_res.json()
    assert len(specs) >= 8

    docs_res = client.get("/api/doctors")
    assert docs_res.status_code == 200
    docs = docs_res.json()
    assert len(docs) >= 8


def test_queue_and_token_retrieval():
    """Verify queue status and token query."""
    queue_res = client.get("/api/queue")
    assert queue_res.status_code == 200
    queue = queue_res.json()
    assert isinstance(queue, list)

    # Token T001 query
    token_res = client.get("/api/queue/T001")
    assert token_res.status_code == 200
    assert token_res.json()["token_number"] == "T001"


def test_admin_analytics_overview():
    """Verify admin analytics endpoint returns metrics."""
    login_res = client.post("/api/auth/login", json={
        "email": "admin@hospital.com",
        "password": "Hospital@123"
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    overview_res = client.get("/api/analytics/overview", headers=headers)
    assert overview_res.status_code == 200
    data = overview_res.json()
    assert data["total_patients"] >= 15
    assert data["total_doctors"] >= 8


def test_report_export_csv():
    """Verify CSV export functionality."""
    login_res = client.post("/api/auth/login", json={
        "email": "admin@hospital.com",
        "password": "Hospital@123"
    })
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    csv_res = client.get("/api/reports/export/csv", headers=headers)
    assert csv_res.status_code == 200
    assert "Appointment ID" in csv_res.text
