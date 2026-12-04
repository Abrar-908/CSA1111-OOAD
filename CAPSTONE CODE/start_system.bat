@echo off
echo ======================================================================
echo MediQueue Pro - Hospital Appointment and Patient Queue Management System
echo Launching Backend and Frontend in separate windows...
echo ======================================================================

start "Hospital Queue Backend (FastAPI)" "%~dp0run_backend.bat"
timeout /t 3 /nobreak >nul
start "Hospital Queue Frontend (React)" "%~dp0run_frontend.bat"

echo.
echo Both servers are launching!
echo Backend:  http://127.0.0.1:8000  (Interactive Swagger Docs: http://127.0.0.1:8000/docs)
echo Frontend: http://localhost:5173
echo.
pause
