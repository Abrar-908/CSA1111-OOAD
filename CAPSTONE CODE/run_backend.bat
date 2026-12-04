@echo off
echo ======================================================================
echo Starting Hospital Appointment System - Backend Server (FastAPI)
echo Course: CSA1111 OOAD - SIMATS / Saveetha School of Engineering
echo Guide: Alphonsa J
echo ======================================================================
cd /d "%~dp0backend"
if not exist venv (
    echo Virtual environment not found. Creating venv...
    python -m venv venv
    call venv\Scripts\activate.bat
    pip install -r requirements.txt
    python ..\scripts\seed_data.py
)

if not exist hospital.db (
    echo Database file not found. Running seed_data.py...
    .\venv\Scripts\python.exe ..\scripts\seed_data.py
)

echo Starting Uvicorn server on http://127.0.0.1:8000 ...
.\venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
pause
