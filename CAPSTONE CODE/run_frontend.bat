@echo off
echo ======================================================================
echo Starting Hospital Appointment System - Frontend (React + Vite)
echo ======================================================================
cd /d "%~dp0frontend"
if not exist node_modules (
    echo Installing node modules...
    call npm install
)

echo Starting Vite development server on http://localhost:5173 ...
call npm run dev
pause
